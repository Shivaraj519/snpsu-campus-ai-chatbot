"""
Web scraping module for crawling and indexing college website pages.
"""

import re
import urllib.parse
from typing import List, Dict, Any, Optional
import requests
from bs4 import BeautifulSoup

def clean_extracted_text(text: str) -> str:
    # Remove excessive blank lines and spaces
    text = re.sub(r'\r\n|\r', '\n', text)
    text = re.sub(r'\n{3,}', '\n\n', text)
    text = re.sub(r'[ \t]{2,}', ' ', text)
    return text.strip()

def scrape_college_webpage(url: str, timeout: int = 10) -> Dict[str, Any]:
    """
    Scrapes an official college web page, removing navigational boilerplate,
    scripts, and styles, and extracting meaningful semantic content.
    """
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 NIETCampusAIAssistant/1.0"
    }
    
    try:
        response = requests.get(url, headers=headers, timeout=timeout)
        response.raise_for_status()
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "url": url,
            "title": "",
            "content": "",
            "chunks": []
        }
        
    soup = BeautifulSoup(response.text, "html.parser")
    
    # Remove script, style, header, footer, nav, noscript tags
    for tag in soup(["script", "style", "nav", "footer", "header", "noscript", "svg", "form"]):
        tag.decompose()
        
    page_title = ""
    if soup.title and soup.title.string:
        page_title = soup.title.string.strip()
    elif soup.find("h1"):
        page_title = soup.find("h1").get_text(strip=True)
    else:
        page_title = url
        
    # Find main content container if available
    main_content = soup.find("main") or soup.find("article") or soup.find(id=re.compile(r'content|main|article', re.I)) or soup.body
    
    if not main_content:
        return {
            "success": False,
            "error": "No content container detected",
            "url": url,
            "title": page_title,
            "content": "",
            "chunks": []
        }
        
    raw_text = main_content.get_text(separator="\n")
    cleaned_text = clean_extracted_text(raw_text)
    
    # Split into logical chunks of ~800 - 1200 characters
    paragraphs = [p.strip() for p in cleaned_text.split("\n\n") if len(p.strip()) > 30]
    chunks = []
    current_chunk = ""
    
    for p in paragraphs:
        if len(current_chunk) + len(p) < 1000:
            current_chunk += ("\n\n" if current_chunk else "") + p
        else:
            if current_chunk:
                chunks.append(current_chunk)
            current_chunk = p
    if current_chunk:
        chunks.append(current_chunk)
        
    return {
        "success": True,
        "url": url,
        "title": page_title,
        "content": cleaned_text,
        "chunks": chunks
    }
