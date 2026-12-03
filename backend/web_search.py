"""
Live Internet Search & Web Grounding Module for SNPSU Campus AI.
Searches the web in real time for up-to-date information about Sapthagiri NPS University (SNPSU)
using Bing Search RSS, Google News RSS, Wikipedia API, and live webpage extraction.
"""

import re
import urllib.parse
import xml.etree.ElementTree as ET
from typing import List, Dict, Any
import requests
from bs4 import BeautifulSoup

USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/124.0.0.0 Safari/537.36"
)


def _clean_text(text: str) -> str:
    text = re.sub(r"\r\n|\r", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    text = re.sub(r"[ \t]{2,}", " ", text)
    return text.strip()


def _extract_page_excerpt(url: str, timeout: int = 5, max_chars: int = 2200) -> str:
    """Fetches a webpage and extracts its main readable text."""
    try:
        resp = requests.get(
            url,
            headers={"User-Agent": USER_AGENT},
            timeout=timeout,
            allow_redirects=True,
        )
        if resp.status_code != 200 or "text/html" not in resp.headers.get("content-type", ""):
            return ""
        soup = BeautifulSoup(resp.text, "html.parser")
        for tag in soup(["script", "style", "nav", "footer", "header", "noscript", "svg", "form", "aside"]):
            tag.decompose()
        main = soup.find("main") or soup.find("article") or soup.body
        if not main:
            return ""
        text = _clean_text(main.get_text(separator="\n"))
        return text[:max_chars]
    except Exception:
        return ""


def _build_college_search_query(user_query: str) -> str:
    """Ensures the internet search stays strictly focused on Sapthagiri NPS University."""
    cleaned = re.sub(r"[^\w\s&\-]", " ", user_query).strip()
    q_lower = cleaned.lower()
    if "sapthagiri" in q_lower:
        return cleaned
    # Remove standalone 'snpsu' so we can anchor with exact quoted university name
    cleaned_no_acronym = re.sub(r"\bsnpsu\b", "", cleaned, flags=re.IGNORECASE).strip()
    return f'"Sapthagiri NPS University" {cleaned_no_acronym}'.strip()


def _is_relevant_college_result(title: str, url: str, snippet: str, content: str) -> bool:
    """Filters out unrelated/spam web results that are not genuinely about SNPSU."""
    combined = f"{title} {url} {snippet} {content[:600]}".lower()
    college_signals = [
        "sapthagiri",
        "snpsu",
        "hesaraghatta",
        "chikkasandra",
        "snpsu.edu.in",
    ]
    return any(sig in combined for sig in college_signals)


def search_bing_rss(query: str, max_results: int = 5, fetch_pages: bool = True) -> List[Dict[str, Any]]:
    """Performs a live Bing RSS web search and fetches top result pages for deeper grounding."""
    search_query = _build_college_search_query(query)
    url = f"https://www.bing.com/search?q={urllib.parse.quote(search_query)}&format=rss"
    results: List[Dict[str, Any]] = []

    try:
        resp = requests.get(url, headers={"User-Agent": USER_AGENT}, timeout=7)
        resp.raise_for_status()
        root = ET.fromstring(resp.text)
        items = root.findall("./channel/item")

        for item in items[:max_results]:
            title = (item.findtext("title") or "").strip()
            link = (item.findtext("link") or "").strip()
            desc = (item.findtext("description") or "").strip()
            if desc:
                desc = BeautifulSoup(desc, "html.parser").get_text(" ", strip=True)
            if not link or not link.startswith("http"):
                continue
            if not _is_relevant_college_result(title, link, desc, desc):
                continue

            results.append({
                "title": title or link,
                "url": link,
                "snippet": desc,
                "content": desc,
                "source_type": "Live Internet Search",
            })
    except Exception as e:
        print(f"[Bing RSS Search Warning]: {e}")

    # Fetch full readable text from top 2 relevant pages (prioritizing snpsu.edu.in)
    if fetch_pages and results:
        prioritized = sorted(
            results,
            key=lambda r: (0 if "snpsu.edu.in" in r["url"].lower() else 1),
        )
        for res in prioritized[:2]:
            excerpt = _extract_page_excerpt(res["url"], timeout=5, max_chars=2200)
            if excerpt and len(excerpt) > len(res["snippet"]):
                res["content"] = excerpt

    return results


def search_google_news_rss(query: str, max_results: int = 3) -> List[Dict[str, Any]]:
    """Queries Google News RSS for recent news/events about Sapthagiri NPS University."""
    search_query = _build_college_search_query(query)
    url = f"https://news.google.com/rss/search?q={urllib.parse.quote(search_query)}&hl=en-IN&gl=IN&ceid=IN:en"
    results: List[Dict[str, Any]] = []
    try:
        resp = requests.get(url, headers={"User-Agent": USER_AGENT}, timeout=6)
        resp.raise_for_status()
        root = ET.fromstring(resp.text)
        for item in root.findall("./channel/item")[:max_results]:
            title = (item.findtext("title") or "").strip()
            link = (item.findtext("link") or "").strip()
            pub_date = (item.findtext("pubDate") or "").strip()
            if link and link.startswith("http") and _is_relevant_college_result(title, link, title, title):
                results.append({
                    "title": title,
                    "url": link,
                    "snippet": f"{title} ({pub_date})" if pub_date else title,
                    "content": f"{title} ({pub_date})" if pub_date else title,
                    "source_type": "Google News",
                })
    except Exception:
        pass
    return results


def search_wikipedia(query: str) -> List[Dict[str, Any]]:
    """Queries Wikipedia API as a supplementary factual source."""
    search_query = _build_college_search_query(query)
    try:
        api_url = "https://en.wikipedia.org/w/api.php"
        params = {
            "action": "query",
            "list": "search",
            "srsearch": search_query,
            "format": "json",
            "srlimit": 2,
        }
        resp = requests.get(api_url, params=params, headers={"User-Agent": USER_AGENT}, timeout=5)
        resp.raise_for_status()
        data = resp.json()
        hits = data.get("query", {}).get("search", [])
        results = []
        for h in hits:
            title = h.get("title", "")
            snippet = BeautifulSoup(h.get("snippet", ""), "html.parser").get_text(" ", strip=True)
            page_url = f"https://en.wikipedia.org/wiki/{urllib.parse.quote(title.replace(' ', '_'))}"
            results.append({
                "title": f"Wikipedia: {title}",
                "url": page_url,
                "snippet": snippet,
                "content": snippet,
                "source_type": "Wikipedia",
            })
        return results
    except Exception:
        return []


def live_internet_search(query: str, max_results: int = 5) -> Dict[str, Any]:
    """
    Runs live internet search for the user's query about SNPSU / Sapthagiri NPS University.
    Returns search_query used and combined web results.
    """
    effective_query = _build_college_search_query(query)
    bing_results = search_bing_rss(query, max_results=max_results, fetch_pages=True)

    seen_urls = set()
    combined: List[Dict[str, Any]] = []
    for r in bing_results:
        if r["url"] not in seen_urls:
            seen_urls.add(r["url"])
            combined.append(r)

    if len(combined) < 3:
        for r in search_google_news_rss(query, max_results=2):
            if r["url"] not in seen_urls:
                seen_urls.add(r["url"])
                combined.append(r)

    if len(combined) < 2:
        for r in search_wikipedia(query):
            if r["url"] not in seen_urls:
                seen_urls.add(r["url"])
                combined.append(r)

    return {
        "search_query": effective_query,
        "results": combined[:max_results],
    }
