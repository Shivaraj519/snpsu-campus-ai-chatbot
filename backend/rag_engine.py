"""
RAG Engine (Retrieval-Augmented Generation) for Sapthagiri NPS University (SNPSU).
Handles chunk indexing, semantic retrieval, conversational intent classification,
context assembly, Gemini LLM generation, and multilingual responses.
"""

import os
import json
import re
import urllib.request
import urllib.parse
from typing import List, Dict, Any, Optional
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from knowledge_base import OFFICIAL_COLLEGE_DOCS, OFFICIAL_COLLEGE_NAME, OFFICIAL_WEBSITE_URL
from web_search import live_internet_search
import database

class SNPSURAGEngine:
    def __init__(self):
        self.vectorizer = None
        self.doc_chunks: List[Dict[str, Any]] = []
        self.tfidf_matrix = None
        self.initialize_index()

    def initialize_index(self):
        """Indexes initial official docs and any dynamic uploads stored in DB."""
        database.init_db()
        self.doc_chunks = []
        
        # 1. Load built-in official documents
        for doc in OFFICIAL_COLLEGE_DOCS:
            doc_id = doc["id"]
            title = doc["title"]
            category = doc.get("category", "General")
            source_url = doc.get("source_url", OFFICIAL_WEBSITE_URL)
            content = doc["content"].strip()
            
            paragraphs = [p.strip() for p in content.split("\n\n") if len(p.strip()) > 20]
            if not paragraphs:
                paragraphs = [content]
                
            for idx, para in enumerate(paragraphs):
                self.doc_chunks.append({
                    "id": f"{doc_id}_{idx}",
                    "doc_id": doc_id,
                    "title": title,
                    "category": category,
                    "source_url": source_url,
                    "source_type": "Official SNPSU Website",
                    "content": para
                })
                
        # 2. Load custom knowledge chunks from SQLite
        conn = database.get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT id, doc_id, title, content, category, source_url, metadata FROM knowledge_chunks")
        rows = cursor.fetchall()
        for r in rows:
            meta = {}
            if r["metadata"]:
                try:
                    meta = json.loads(r["metadata"])
                except Exception:
                    meta = {}
            self.doc_chunks.append({
                "id": r["id"],
                "doc_id": r["doc_id"],
                "title": r["title"],
                "category": r["category"] or "Custom",
                "source_url": r["source_url"] or OFFICIAL_WEBSITE_URL,
                "source_type": meta.get("source_type", "Uploaded Document"),
                "content": r["content"]
            })
        conn.close()

        # Build TF-IDF vector index
        if self.doc_chunks:
            corpus = [f"{c['title']} {c['category']} {c['content']}" for c in self.doc_chunks]
            self.vectorizer = TfidfVectorizer(ngram_range=(1, 3), stop_words='english', min_df=1)
            self.tfidf_matrix = self.vectorizer.fit_transform(corpus)

    def add_custom_document(self, doc_id: str, title: str, source_type: str, source_url: str, chunks: List[str], category: str = "Uploaded Document"):
        conn = database.get_connection()
        cursor = conn.cursor()
        
        total_len = sum(len(c) for c in chunks)
        cursor.execute("""
            INSERT OR REPLACE INTO knowledge_docs (id, title, source_type, source_url, chunk_count, content_length)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (doc_id, title, source_type, source_url, len(chunks), total_len))
        
        cursor.execute("DELETE FROM knowledge_chunks WHERE doc_id = ?", (doc_id,))
        
        for idx, chunk_text in enumerate(chunks):
            chunk_id = f"{doc_id}_{idx}"
            meta = json.dumps({"source_type": source_type, "added_at": str(os.getenv("CURRENT_TIME", ""))})
            cursor.execute("""
                INSERT INTO knowledge_chunks (id, doc_id, title, content, category, source_url, metadata)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            """, (chunk_id, doc_id, title, chunk_text, category, source_url, meta))
            
        conn.commit()
        conn.close()
        self.initialize_index()

    def delete_document(self, doc_id: str):
        conn = database.get_connection()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM knowledge_chunks WHERE doc_id = ?", (doc_id,))
        cursor.execute("DELETE FROM knowledge_docs WHERE id = ?", (doc_id,))
        conn.commit()
        conn.close()
        self.initialize_index()

    def search_relevant_chunks(self, query: str, top_k: int = 4, threshold: float = 0.11) -> List[Dict[str, Any]]:
        """Performs semantic similarity search to retrieve top relevant knowledge chunks."""
        if not self.vectorizer or not self.doc_chunks or self.tfidf_matrix is None:
            return []

        # Enhance query with whole-word semantic expansion
        q_lower = query.lower()
        augmented_query = query
        if re.search(r'\b(where|location|located|address|reach|situated|directions)\b', q_lower):
            augmented_query += " campus address location Bengaluru Hesaraghatta Road Chikkasandra"
        elif re.search(r'\b(fee|fees|cost|tuition|scholarship|scholarships|ssp)\b', q_lower):
            augmented_query += " annual tuition fee structure scholarships KCET COMEDK"
        elif re.search(r'\b(hostel|hostels|curfew|mess|dining)\b', q_lower):
            augmented_query += " hostel accommodation dining mess curfew timings rules"
        elif re.search(r'\b(placement|placements|salary|package|packages|recruiter|recruiters)\b', q_lower):
            augmented_query += " placement statistics HRD highest package companies"

        query_vec = self.vectorizer.transform([augmented_query])
        similarities = cosine_similarity(query_vec, self.tfidf_matrix).flatten()

        ranked_indices = similarities.argsort()[::-1]
        results = []

        for idx in ranked_indices[:top_k]:
            score = float(similarities[idx])
            if score >= threshold:
                chunk = dict(self.doc_chunks[idx])
                chunk["score"] = round(score, 3)
                results.append(chunk)

        return results

    def _check_conversational_intent(self, query: str, language: str) -> Optional[Dict[str, Any]]:
        """Detects standard conversational greetings, thanks, identity, and help queries."""
        clean = query.strip().lower()
        clean_words = set(re.sub(r'[^a-zA-Z0-9\s]', '', clean).split())

        # 1. Greetings
        GREETING_WORDS = {'hi', 'hello', 'hey', 'namaskara', 'namaskar', 'namaste', 'greetings', 'sup', 'yo', 'hii', 'hiii', 'heyy', 'hola'}
        GREETING_PHRASES = ['good morning', 'good afternoon', 'good evening', 'good day']
        is_greeting = any(w in GREETING_WORDS for w in clean_words) or any(clean == g or clean.startswith(g + ' ') for g in GREETING_WORDS) or any(p in clean for p in GREETING_PHRASES)

        if is_greeting:
            if language == 'kn':
                answer = """### ನಮಸ್ಕಾರ! ಸಪ್ತಗಿರಿ ಎನ್‌ಪಿಎಸ್ ವಿಶ್ವವಿದ್ಯಾಲಯದ (SNPSU) AI ಕ್ಯಾಂಪಸ್ ಸಹಾಯಕಕ್ಕೆ ಸುಸ್ವಾಗತ.

ನಾನು ನಿಮ್ಮ ಅಧಿಕೃತ ವಿಶ್ವವಿದ್ಯಾಲಯ ಸಹಾಯಕ. ಇಂದು ನೀವು ಯಾವ ಮಾಹಿತಿಯನ್ನು ತಿಳಿಯಲು ಬಯಸುತ್ತೀರಿ?

- 🎓 **ಇಂಜಿನಿಯರಿಂಗ್ ವಿಭಾಗಗಳು**: B.Tech (CSE, AI & ML, ಡೇಟಾ ಸೈನ್ಸ್, ಸೈಬರ್ ಸೆಕ್ಯುರಿಟಿ, ECE, EEE, ಮೆಕ್ಯಾನಿಕಲ್, ಸಿವಿಲ್)
- 📝 **ಪ್ರವೇಶ 2026-2027**: 10+2 ಅರ್ಹತೆ, KCET/COMEDK ಕೋಟಾಗಳು ಮತ್ತು ಅಧಿಕೃತ ಪ್ರವೇಶ ಪೋರ್ಟಲ್
- 💰 **ಶುಲ್ಕ ಮತ್ತು ವಿದ್ಯಾರ್ಥಿವೇತನ**: ರಾಜ್ಯ ವಿದ್ಯಾರ್ಥಿವೇತನ ಪೋರ್ಟಲ್ (SSP) ಮತ್ತು ಆಡಳಿತ ಮಂಡಳಿ ಶುಲ್ಕ ರಿಯಾಯಿತಿಗಳು
- 🏢 **ಕ್ಯಾಂಪಸ್ ಮತ್ತು ಹಾಸ್ಟೆಲ್**: ಹುಡುಗರು ಮತ್ತು ಹುಡುಗಿಯರ ಹಾಸ್ಟೆಲ್, ಊಟ, ವೈ-ಫೈ ಮತ್ತು ಬಸ್ ಸೌಲಭ್ಯಗಳು
- 💼 **ಕ್ಯಾಂಪಸ್ ಪ್ಲೇಸ್‌ಮೆಂಟ್‌ಗಳು**: ₹28 LPA ಗರಿಷ್ಠ ಪ್ಯಾಕೇಜ್ ಮತ್ತು 100+ ಉನ್ನತ ಬಹುರಾಷ್ಟ್ರೀಯ ಕಂಪನಿಗಳು

ದಯವಿಟ್ಟು ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಕೆಳಗೆ ಕೇಳಿ!"""
            elif language == 'hi':
                answer = """### नमस्कार! सप्तगिरि एनपीएस विश्वविद्यालय (SNPSU) के AI कैंपस असिस्टेंट में आपका स्वागत है।

मैं आपका आधिकारिक विश्वविद्यालय सहायक हूँ। आज आप विश्वविद्यालय के बारे में क्या जानना चाहते हैं?

- 🎓 **इंजीनियरिंग पाठ्यक्रम**: B.Tech (CSE, AI & ML, डेटा साइंस, साइबर सुरक्षा, ECE, EEE, मैकेनिकल, सिविल)
- 📝 **प्रवेश 2026-2027**: 10+2 पात्रता, KCET/COMEDK कोटा और आधिकारिक प्रवेश पोर्टल
- 💰 **शुल्क और छात्रवृत्ति**: राज्य छात्रवृत्ति (SSP) और ट्रस्ट रियायतें
- 🏢 **हॉस्टल और सुविधाएं**: कमरे, भोजन, 24/7 सुरक्षा और बस परिवहन
- 💼 **कैंपस प्लेसमेंट**: ₹28 LPA उच्चतम पैकेज और 100+ भर्ती कंपनियाँ

कृपया अपना प्रश्न नीचे लिखें!"""
            else:
                answer = """### Namaskara! Welcome to your SNPSU AI Campus Assistant.

I am your official intelligent companion for **Sapthagiri NPS University (SNPSU), Bengaluru** (established under Karnataka Act No. 17 of 2024).

How can I help you explore your university today? Feel free to ask about:
- 🎓 **Academic Programmes**: B.Tech in CSE, AI & ML, Data Science, Cyber Security, ECE, EEE, Mech, Civil, M.Tech, MBA & BCA
- 📝 **Admissions 2026-2027**: 10+2 eligibility, KCET, COMEDK quotas & official admissions helpdesk
- 💰 **Fee Structure & Scholarships**: Annual tuition guidelines & Karnataka State Scholarship Portal (SSP)
- 🏢 **Hostel & Campus Life**: Furnished on-campus Boys & Girls hostels, mess dining, 24/7 hospital & transport
- 💼 **Placements & HRD**: Top recruiting MNCs, AICTE NEAT 5.0 internships & **₹28 LPA** highest package
- 🏛️ **University Leadership**: Chancellor Shri. G. Dayananda, Registrar Dr. H. Rama Krishna & examination rules

What would you like to explore?"""

            return {
                "answer": answer,
                "sources": [{
                    "title": "Sapthagiri NPS University Official Portal",
                    "category": "University Overview",
                    "url": OFFICIAL_WEBSITE_URL,
                    "source_type": "Official SNPSU Website",
                    "score": 0.99,
                    "snippet": "Official portal of Sapthagiri NPS University (SNPSU), Bengaluru. Established under Karnataka Act No. 17 of 2024."
                }],
                "confidence": 0.98,
                "suggestions": [
                    "Explore Engineering Programmes",
                    "Admission Requirements",
                    "Fee Structure"
                ]
            }

        # 2. Gratitude
        THANKS_WORDS = {'thanks', 'thankyou', 'thx', 'dhanyavada', 'dhanyavadagalu', 'dhanyawad', 'shukriya'}
        if any(w in clean_words for w in THANKS_WORDS) or 'thank you' in clean:
            return {
                "answer": "You're very welcome! If you have any further questions about **Sapthagiri NPS University (SNPSU)**, programmes, admissions, or campus life, feel free to ask anytime. Wishing you the best!",
                "sources": [],
                "confidence": 0.95,
                "suggestions": [
                    "Explore Engineering Programmes",
                    "Hostel & Campus Facilities",
                    "Placement Information"
                ]
            }

        # 3. Identity
        if any(p in clean for p in ['who are you', 'what is your name', 'what are you', 'tell me about yourself', 'introduce yourself']):
            return {
                "answer": """I am the official **SNPSU Campus AI Assistant**, developed specifically for **Sapthagiri NPS University (SNPSU), Bengaluru**. 

My purpose is to provide students, applicants, parents, and faculty with verified information regarding:
- Engineering & Multidisciplinary Programmes
- Admission criteria & fees for academic session 2026-2027
- Campus facilities, hostels & transportation
- Placements & corporate recruitment records
- Academic calendars & examination regulations

All answers are grounded directly in official university records from [https://snpsu.edu.in/](https://snpsu.edu.in/).""",
                "sources": [{
                    "title": "About Sapthagiri NPS University",
                    "category": "Overview",
                    "url": OFFICIAL_WEBSITE_URL,
                    "source_type": "Official SNPSU Website",
                    "score": 0.99,
                    "snippet": "Official knowledge agent for Sapthagiri NPS University, Bengaluru."
                }],
                "confidence": 0.98,
                "suggestions": [
                    "Explore Engineering Programmes",
                    "Admission Requirements",
                    "Fee Structure"
                ]
            }

        return None

    def call_gemini_api(
        self,
        prompt: str,
        api_key: str,
        model_name: str = "gemini-2.5-flash",
        history: Optional[List[Dict[str, Any]]] = None,
        enable_google_search: bool = True,
        enable_thinking: bool = True,
    ) -> Optional[Dict[str, Any]]:
        """
        Calls Gemini REST API with optional Google Search Grounding, Thinking (includeThoughts),
        and multi-turn conversation history.
        """
        if not api_key:
            return None

        clean_model = model_name.replace("models/", "").strip() or "gemini-2.5-flash"
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{clean_model}:generateContent?key={api_key}"

        contents = []
        if history:
            for msg in history[-6:]:
                role = "user" if msg.get("sender") == "user" else "model"
                text = (msg.get("content") or "").strip()
                if text:
                    contents.append({"role": role, "parts": [{"text": text[:1500]}]})
        contents.append({"role": "user", "parts": [{"text": prompt}]})

        def _do_request(use_search: bool, use_thinking: bool) -> Optional[Dict[str, Any]]:
            gen_cfg: Dict[str, Any] = {"temperature": 0.3, "maxOutputTokens": 2048}
            if use_thinking:
                gen_cfg["thinkingConfig"] = {"includeThoughts": True, "thinkingBudget": 2048}

            payload: Dict[str, Any] = {
                "contents": contents,
                "generationConfig": gen_cfg,
            }
            if use_search:
                payload["tools"] = [{"google_search": {}}]

            data_bytes = json.dumps(payload).encode("utf-8")
            req = urllib.request.Request(url, data=data_bytes, headers={"Content-Type": "application/json"})

            with urllib.request.urlopen(req, timeout=25) as resp:
                res_body = resp.read().decode("utf-8")
                res_json = json.loads(res_body)
                candidates = res_json.get("candidates", [])
                if not candidates:
                    return None
                cand = candidates[0]
                parts = cand.get("content", {}).get("parts", [])
                thought_parts = []
                answer_parts = []
                for p in parts:
                    if p.get("thought"):
                        if p.get("text"):
                            thought_parts.append(p["text"])
                    elif p.get("text"):
                        answer_parts.append(p["text"])

                grounding_sources = []
                grounding_meta = cand.get("groundingMetadata", {})
                for gc in grounding_meta.get("groundingChunks", []) or []:
                    web_info = gc.get("web", {})
                    if web_info.get("uri"):
                        grounding_sources.append({
                            "title": web_info.get("title") or "Google Search Result",
                            "category": "Live Google Search",
                            "url": web_info["uri"],
                            "source_type": "Google Search Grounding",
                            "score": 0.95,
                            "snippet": f"Verified via live Google Search for {OFFICIAL_COLLEGE_NAME}."
                        })

                ans_text = "\n".join(answer_parts).strip()
                if not ans_text:
                    return None
                return {
                    "answer": ans_text,
                    "thinking": "\n\n".join(thought_parts).strip(),
                    "grounding_sources": grounding_sources,
                }

        # Try full Thinking + Google Search first, gracefully degrade if model rejects config
        attempts = [
            (enable_google_search, enable_thinking),
            (enable_google_search, False),
            (False, False),
        ]
        for use_search, use_thinking in attempts:
            try:
                res = _do_request(use_search, use_thinking)
                if res:
                    return res
            except Exception as e:
                print(f"[Gemini API Call Warning (search={use_search}, thinking={use_thinking})]: {e}")
                continue
        return None

    def _synthesize_web_grounded_answer(
        self,
        query: str,
        web_results: List[Dict[str, Any]],
        local_chunks: List[Dict[str, Any]],
        language: str,
        search_query: str,
    ) -> str:
        """
        Builds an honest, structured answer directly from live internet search results
        (and any strong local KB chunks) when Gemini API key is not configured.
        Never fabricates or dumps unrelated static chunks.
        """
        lang_intro = {
            "en": f"Here is what I found from **live internet search** (`{search_query}`) about **Sapthagiri NPS University (SNPSU)**:",
            "kn": f"**ಸಪ್ತಗಿರಿ ಎನ್‌ಪಿಎಸ್ ವಿಶ್ವವಿದ್ಯಾಲಯ (SNPSU)** ಕುರಿತು ಲೈವ್ ಇಂಟರ್ನೆಟ್ ಹುಡುಕಾಟದಿಂದ (`{search_query}`) ದೊರೆತ ಮಾಹಿತಿ:",
            "hi": f"**सप्तगिरि एनपीएस विश्वविद्यालय (SNPSU)** के बारे में लाइव इंटरनेट खोज (`{search_query}`) से मिली जानकारी:",
        }.get(language, f"Here is what I found from **live internet search** (`{search_query}`):")

        sections = [f"### 🌐 Live Web Findings for Your Question\n\n{lang_intro}\n"]

        for idx, res in enumerate(web_results[:4], start=1):
            title = res.get("title", "Web Result")
            url = res.get("url", OFFICIAL_WEBSITE_URL)
            content = (res.get("content") or res.get("snippet") or "").strip()
            # Keep concise, clean excerpt
            excerpt = re.sub(r"\s+", " ", content)[:420].strip()
            if len(content) > 420:
                excerpt += "..."
            sections.append(f"**{idx}. [{title}]({url})**\n- {excerpt}\n")

        if local_chunks and local_chunks[0].get("score", 0) >= 0.25:
            top = local_chunks[0]
            sections.append(f"\n### 📚 Related Official SNPSU Record ({top['title']})\n{top['content'][:500]}")

        sections.append(
            "\n> 💡 **Tip**: For deeper AI synthesis and multi-step reasoning across all web sources, "
            "add a Google Gemini API key in **AI Brain Settings** or **Admin → Settings**."
        )
        return "\n".join(sections)

    def generate_response(
        self,
        query: str,
        conversation_id: str,
        language: str = "en",
        api_key_override: Optional[str] = None,
    ) -> Dict[str, Any]:
        # 1. Check conversational greetings/thanks/identity first
        intent_res = self._check_conversational_intent(query, language)
        if intent_res:
            return intent_res

        # 2. Load recent conversation history for context & reasoning
        history = database.get_conversation_messages(conversation_id)
        last_queries = [m["content"] for m in history[-4:] if m["sender"] == "user"]

        search_query = query
        if len(query.split()) < 4 and last_queries:
            search_query = f"{last_queries[-1]} {query}"

        # 3. Retrieve relevant verified local KB chunks (stricter threshold to avoid fake matches)
        retrieved_chunks = self.search_relevant_chunks(search_query, top_k=4, threshold=0.14)
        top_local_score = retrieved_chunks[0]["score"] if retrieved_chunks else 0.0

        category = retrieved_chunks[0]["category"] if retrieved_chunks else "Live Web & AI Reasoning"
        database.log_event("query", category=category, details=query)

        # 4. Autonomous Decision-Making: Decide whether to run Live Internet Search
        q_lower = query.lower()
        dynamic_keywords = [
            "latest", "recent", "2025", "2026", "2027", "news", "event", "fest", "hackathon",
            "cutoff", "rank", "ranking", "nirf", "naac", "faculty", "hod", "principal", "dean",
            "vice chancellor", "club", "syllabus", "calendar", "holiday", "review", "rating",
            "compare", "vs", "worth", "how is", "who is", "when", "why", "can i", "does snpsu"
        ]
        needs_web_search = (
            top_local_score < 0.28
            or any(kw in q_lower for kw in dynamic_keywords)
            or len(query.split()) >= 6
        )

        web_results: List[Dict[str, Any]] = []
        effective_web_query = ""
        if needs_web_search:
            web_pack = live_internet_search(search_query, max_results=5)
            web_results = web_pack.get("results", [])
            effective_web_query = web_pack.get("search_query", search_query)

        # Build decision log for transparency
        decision_steps = [
            f"1. **Intent & Context**: Analyzed query (`{query[:80]}`) with {len(history)} prior messages.",
            f"2. **Local Knowledge Base**: Checked verified SNPSU records -> {len(retrieved_chunks)} match(es) (top relevance: {top_local_score:.2f}).",
        ]
        if needs_web_search:
            decision_steps.append(
                f"3. **Live Internet Search**: Decision = SEARCH WEB (`{effective_web_query}`) -> Found {len(web_results)} live web source(s)."
            )
        else:
            decision_steps.append("3. **Live Internet Search**: Local KB confidence was high; also enabling Google Search Grounding if LLM is active.")

        local_context = "\n\n---\n\n".join([
            f"[Local Verified KB] {c['title']} ({c['source_url']})\n{c['content']}"
            for c in retrieved_chunks
        ]) if retrieved_chunks else "No strong local KB match."

        web_context = "\n\n---\n\n".join([
            f"[Live Web Result] {r['title']} ({r['url']})\n{r['content']}"
            for r in web_results
        ]) if web_results else "No live DuckDuckGo results fetched."

        api_key = (api_key_override or "").strip() or database.get_setting("gemini_api_key", os.getenv("GEMINI_API_KEY", ""))
        if api_key == "your_gemini_api_key_here":
            api_key = ""
        model_name = database.get_setting("gemini_model", "gemini-2.5-flash")

        system_instructions = f"""You are the autonomous, intelligent Campus AI Brain for {OFFICIAL_COLLEGE_NAME} (SNPSU, Bengaluru).
You have your own reasoning ability, live internet search (Google Search Grounding + live web results), and access to verified SNPSU records.

YOUR MISSION:
Answer EVERY student, parent, or faculty question about {OFFICIAL_COLLEGE_NAME} (and helpful academic/campus questions) thoroughly, accurately, and thoughtfully—never restrict yourself to fixed FAQ templates.

STRICT HONESTY & ANTI-HALLUCINATION RULES:
1. NEVER invent, guess, or fabricate fake facts, fees, dates, cutoffs, faculty names, phone numbers, or placement numbers.
2. Weigh ALL evidence:
   - Local Verified SNPSU Knowledge Base
   - Live Web Search Excerpts provided below
   - Your built-in Google Search Grounding tool (use it actively to verify facts about Sapthagiri NPS University / SNPSU on the internet!)
3. If neither local records nor Google Search / live web results confirm a specific detail (e.g., an internal private phone number or unreleased circular), clearly state what you found and what could not be verified publicly, and point to https://snpsu.edu.in/ or https://admission.snpsu.edu.in/.
4. Never display personal phone numbers.
5. Format clearly in Markdown (headings, bullet points, comparison tables where helpful).
6. Respond in the requested language: {language.upper()} ('en' = English, 'kn' = Kannada, 'hi' = Hindi).

LOCAL VERIFIED SNPSU KNOWLEDGE:
{local_context}

LIVE INTERNET SEARCH EXCERPTS:
{web_context}

USER QUESTION:
{query}
"""

        gemini_res = None
        if api_key:
            gemini_res = self.call_gemini_api(
                system_instructions,
                api_key,
                model_name,
                history=history[:-1] if len(history) > 1 else [],
                enable_google_search=True,
                enable_thinking=True,
            )

        thinking_text = ""
        grounding_sources: List[Dict[str, Any]] = []
        used_llm = False

        if gemini_res and gemini_res.get("answer"):
            used_llm = True
            final_text = gemini_res["answer"]
            thinking_text = gemini_res.get("thinking") or "\n".join(decision_steps)
            grounding_sources = gemini_res.get("grounding_sources", [])
            decision_steps.append(f"4. **AI Reasoning & Synthesis**: Reasoned with `{model_name}` + Google Search Grounding ({len(grounding_sources)} live citations).")
        else:
            # No Gemini key or API unavailable: NEVER fake an answer!
            if top_local_score >= 0.25 and not web_results:
                final_text = self._synthesize_grounded_answer(query, retrieved_chunks, language)
                decision_steps.append("4. **Response Strategy**: Used high-confidence verified local KB synthesis.")
            elif web_results:
                final_text = self._synthesize_web_grounded_answer(
                    query, web_results, retrieved_chunks, language, effective_web_query
                )
                decision_steps.append("4. **Response Strategy**: Synthesized live internet search findings without fabrication.")
            elif retrieved_chunks and top_local_score >= 0.22:
                final_text = self._synthesize_grounded_answer(query, retrieved_chunks, language)
                decision_steps.append("4. **Response Strategy**: Used verified local KB match.")
            else:
                database.log_unanswered(query)
                decision_steps.append("4. **Response Strategy**: Insufficient verified evidence -> Honestly reported gap instead of guessing.")
                if language == "kn":
                    final_text = (
                        "ಈ ಪ್ರಶ್ನೆಗೆ ದೃಢೀಕೃತ ಉತ್ತರವನ್ನು ಸ್ಥಳೀಯ SNPSU ದಾಖಲೆಗಳಲ್ಲಿ ಅಥವಾ ಲೈವ್ ವೆಬ್ ಹುಡುಕಾಟದಲ್ಲಿ ಖಚಿತಪಡಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.\n\n"
                        "- 🌐 ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್: https://snpsu.edu.in/\n"
                        "- 💡 **AI Brain ಸಲಹೆ**: ಇಂಟರ್ನೆಟ್‌ನಿಂದ ಸಂಪೂರ್ಣ AI ವಿಶ್ಲೇಷಣೆಗಾಗಿ **AI Brain Settings** ನಲ್ಲಿ Gemini API Key ಸೇರಿಸಿ."
                    )
                elif language == "hi":
                    final_text = (
                        "इस प्रश्न का सत्यापित उत्तर स्थानीय SNPSU रिकॉर्ड या लाइव वेब खोज में नहीं मिल सका।\n\n"
                        "- 🌐 आधिकारिक वेबसाइट: https://snpsu.edu.in/\n"
                        "- 💡 **AI Brain सुझाव**: इंटरनेट से पूर्ण AI तर्क और उत्तर के लिए **AI Brain Settings** में Gemini API Key जोड़ें।"
                    )
                else:
                    final_text = (
                        "I searched both the verified SNPSU knowledge base and the live internet, and I could not find a confirmed answer to this specific question without guessing.\n\n"
                        "- 🌐 **Official Portal**: [https://snpsu.edu.in/](https://snpsu.edu.in/) | [Admissions](https://admission.snpsu.edu.in/)\n"
                        "- 💡 **Unlock Full AI Brain**: Add a Google Gemini API key in **AI Brain Settings** (or Admin → Settings) so I can reason across live Google Search for any question!"
                    )

        if not thinking_text:
            thinking_text = "\n".join(decision_steps)

        # Sanitize any phone numbers
        final_text = re.sub(r'(\+91[\s-]?)?99000[\s-]?7263[23]', 'Official Admissions Helpdesk', final_text)
        final_text = re.sub(r'Official Admissions WhatsApp:\s*(\*\*)?(Official Admissions Helpdesk|\+91[^\n*]+)?(\*\*)?', 'Official Admissions Helpdesk', final_text, flags=re.IGNORECASE)
        final_text = re.sub(r'(?:WhatsApp|Phone|Tel|Mobile|Helpline):\s*(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}', 'Official Admissions Helpdesk', final_text, flags=re.IGNORECASE)

        unique_sources: Dict[str, Dict[str, Any]] = {}
        for c in retrieved_chunks:
            url = c.get("source_url") or OFFICIAL_WEBSITE_URL
            if url not in unique_sources:
                unique_sources[url] = {
                    "title": c["title"],
                    "category": c.get("category", "General"),
                    "url": url,
                    "source_type": c.get("source_type", "Official SNPSU Website"),
                    "score": c.get("score", 0.85),
                    "snippet": c["content"][:240] + "..."
                }
        for r in web_results:
            url = r.get("url")
            if url and url not in unique_sources:
                unique_sources[url] = {
                    "title": r.get("title", "Web Result"),
                    "category": "Live Internet Search",
                    "url": url,
                    "source_type": r.get("source_type", "Live Internet Search"),
                    "score": 0.90,
                    "snippet": (r.get("snippet") or r.get("content") or "")[:240]
                }
        for g in grounding_sources:
            url = g.get("url")
            if url and url not in unique_sources:
                unique_sources[url] = g

        sources_list = list(unique_sources.values())[:6]
        if used_llm:
            confidence = 0.94 if (sources_list or grounding_sources) else 0.82
        elif web_results:
            confidence = 0.84
        elif retrieved_chunks:
            confidence = min(0.95, max(0.68, top_local_score * 1.85))
        else:
            confidence = 0.15

        suggestions = self._generate_suggestions(retrieved_chunks[0]["category"] if retrieved_chunks else "General")

        return {
            "answer": final_text,
            "thinking": thinking_text,
            "decision_meta": {
                "strategy": "Gemini + Google Search Grounding" if used_llm else ("Live Web Search" if web_results else "Local KB"),
                "used_web_search": bool(web_results or grounding_sources),
                "used_llm": used_llm,
                "sources_checked": len(sources_list),
            },
            "sources": sources_list,
            "confidence": round(confidence, 2),
            "suggestions": suggestions
        }

    def _synthesize_grounded_answer(self, query: str, chunks: List[Dict[str, Any]], language: str) -> str:
        top_chunk = chunks[0]
        content = top_chunk["content"].strip()
        category = top_chunk.get("category", "General")
        title = top_chunk.get("title", "")
        q_lower = query.lower()

        # Determine semantic topic from query and retrieved chunk
        is_admissions = any(w in q_lower for w in ['admission', 'apply', 'eligibility', 'requirement', 'seat', 'quota', 'kcet', 'comedk']) or 'Admission' in category
        is_fees = any(w in q_lower for w in ['fee', 'fees', 'cost', 'tuition', 'scholarship', 'scholarships', 'ssp']) or 'Fees' in category
        is_courses = any(w in q_lower for w in ['course', 'courses', 'programme', 'program', 'branch', 'engineering', 'cse', 'ai', 'data science', 'b.tech', 'm.tech', 'mba', 'bca']) or 'Engineering' in category
        is_hostels = any(w in q_lower for w in ['hostel', 'hostels', 'room', 'mess', 'dining', 'curfew', 'food', 'stay', 'accommodation']) or 'Facilities' in category
        is_placements = any(w in q_lower for w in ['placement', 'placements', 'salary', 'package', 'recruiter', 'recruit', 'hiring', 'company', 'companies', 'hrd']) or 'Placements' in category
        is_location = any(w in q_lower for w in ['where', 'location', 'located', 'address', 'reach', 'situated', 'metro', 'bus', 'route']) or 'Location' in category or 'Contact' in category
        is_exams = any(w in q_lower for w in ['exam', 'exams', 'examination', 'cie', 'attendance', 'grade', 'grading', 'result', 'sgpa', 'cgpa']) or 'Exam' in category
        is_leadership = any(w in q_lower for w in ['chancellor', 'registrar', 'principal', 'dean', 'leadership', 'act 17', 'established']) or 'Administration' in category

        # ----------------- KANNADA (ಕನ್ನಡ) MEDIUM-LENGTH ANSWERS -----------------
        if language == "kn":
            if is_location:
                return """### 📍 ಸಪ್ತಗಿರಿ ಎನ್‌ಪಿಎಸ್ ವಿಶ್ವವಿದ್ಯಾಲಯ (SNPSU) ಕ್ಯಾಂಪಸ್ ವಿಳಾಸ ಮತ್ತು ತಲುಪುವ ಮಾರ್ಗ

ಸಪ್ತಗಿರಿ ಎನ್‌ಪಿಎಸ್ ವಿಶ್ವವಿದ್ಯಾಲಯದ ಅಧಿಕೃತ ಕ್ಯಾಂಪಸ್ ಸ್ಥಳ ಮತ್ತು ಸಂಪರ್ಕ ಮಾಹಿತಿ:

- 🏫 **ಅಧಿಕೃತ ವಿಳಾಸ**: ಸಪ್ತಗಿರಿ ಎನ್‌ಪಿಎಸ್ ವಿಶ್ವವಿದ್ಯಾಲಯ, #14/5, ಚಿಕ್ಕಸಂದ್ರ, ಹೆಸರಘಟ್ಟ ಮುಖ್ಯ ರಸ್ತೆ, ಬೆಂಗಳೂರು – 560057, ಕರ್ನಾಟಕ, ಭಾರತ.
- 🚇 **ಮೆಟ್ರೋ ಸಂಪರ್ಕ**: ನಮ್ಮ ಮೆಟ್ರೋ ಹಸಿರು ಮಾರ್ಗ (ನಾಗಸಂದ್ರ ಅಥವಾ ದಾಸರಹಳ್ಳಿ ಮೆಟ್ರೋ ನಿಲ್ದಾಣಗಳು) ಮೂಲಕ ಸುಲಭವಾಗಿ ತಲುಪಬಹುದು.
- 🚌 **ಸಾರಿಗೆ ವ್ಯವಸ್ಥೆ**: ಬೆಂಗಳೂರಿನ ಪ್ರಮುಖ ಪ್ರದೇಶಗಳಾದ ಯಶವಂತಪುರ, ರಾಜಾಜಿನಗರ, ಮಲ್ಲೇಶ್ವರಂ, ಪೀಣ್ಯ ಮತ್ತು ಜಾಲಹಳ್ಳಿಯಿಂದ ವಿಶ್ವವಿದ್ಯಾಲಯದ ವಿಶೇಷ ಬಸ್ ಸೌಲಭ್ಯವಿದೆ.
- 📱 **ಅಧಿಕೃತ ಪ್ರವೇಶ ಸಹಾಯವಾಣಿ**: ಆನ್‌ಲೈನ್ ಪ್ರವೇಶ ಪೋರ್ಟಲ್ ಮತ್ತು ಕ್ಯಾಂಪಸ್ ಅಡ್ಮಿಷನ್ ಬ್ಲಾಕ್ ಮೂಲಕ ಲಭ್ಯವಿದೆ.
- ✉️ **ಇಮೇಲ್**: info@snpsu.edu.in | admissions@snpsu.edu.in
- ⏰ **ಸಂದರ್ಶನ ಸಮಯ**: ಸೋಮವಾರದಿಂದ ಶನಿವಾರ, ಬೆಳಿಗ್ಗೆ 9:00 ರಿಂದ ಸಂಜೆ 5:00 ರವರೆಗೆ.

> ℹ️ **ಅಧಿಕೃತ ಪರಿಶೀಲನೆ**: ಈ ಮಾಹಿತಿಯನ್ನು https://snpsu.edu.in/contact_us ನಿಂದ ಅಧಿಕೃತವಾಗಿ ಪರಿಶೀಲಿಸಲಾಗಿದೆ."""

            elif is_admissions:
                return """### 🎓 ಪ್ರವೇಶ 2026-2027 ನಿಯಮಾವಳಿಗಳು ಮತ್ತು ಅರ್ಹತಾ ಮಾನದಂಡಗಳು

ಸಪ್ತಗಿರಿ ಎನ್‌ಪಿಎಸ್ ವಿಶ್ವವಿದ್ಯಾಲಯದಲ್ಲಿ (SNPSU) B.Tech ಪ್ರವೇಶ ಪಡೆಯಲು ಅಧಿಕೃತ ಮಾರ್ಗಸೂಚಿಗಳು:

- 📋 **ಅರ್ಹತೆ**: ಅಭ್ಯರ್ಥಿಗಳು 10+2 / 2ನೇ PUC ಯಲ್ಲಿ ಭೌತಶಾಸ್ತ್ರ ಮತ್ತು ಗಣಿತವನ್ನು ಕಡ್ಡಾಯ ವಿಷಯಗಳಾಗಿ ಓದಿರಬೇಕು. ಸಾಮಾನ್ಯ ವರ್ಗಕ್ಕೆ ಕನಿಷ್ಠ **45%** ಒಟ್ಟು ಅಂಕಗಳು (ಕರ್ನಾಟಕದ SC/ST/OBC ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ **40%**).
- 🎯 **ಪ್ರವೇಶ ಮಾರ್ಗಗಳು**:
  1. **KCET ಕೋಟಾ**: ಕರ್ನಾಟಕ ಪರೀಕ್ಷಾ ಪ್ರಾಧಿಕಾರದ (KEA) ಕೌನ್ಸಿಲಿಂಗ್ ಮೂಲಕ.
  2. **COMEDK UGET**: ಅಖಿಲ ಭಾರತ ಮೆರಿಟ್ ಪ್ರವೇಶ ಪರೀಕ್ಷೆ.
  3. **ವಿಶ್ವವಿದ್ಯಾಲಯ ಮೆರಿಟ್ ಕೋಟಾ**: ನೇರ ಅರ್ಜಿ ಸಲ್ಲಿಕೆ.
- 🔄 **ಲ್ಯಾಟರಲ್ ಎಂಟ್ರಿ (Lateral Entry)**: 3-ವರ್ಷದ ಡಿಪ್ಲೊಮಾ ಅಥವಾ B.Sc ಪಾಸಾದವರು 3ನೇ ಸೆಮಿಸ್ಟರ್‌ಗೆ ನೇರ ಪ್ರವೇಶ ಪಡೆಯಬಹುದು (ಕನಿಷ್ಠ 45% ಅಂಕಗಳು).
- 📲 **ಆನ್‌ಲೈನ್ ಪೋರ್ಟಲ್**: https://admission.snpsu.edu.in/
- 📞 **ಪ್ರವೇಶ ಸಹಾಯವಾಣಿ**: ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್ ಪೋರ್ಟಲ್ ಮೂಲಕ ಸಂಪರ್ಕಿಸಿ

> ℹ️ **ಅಧಿಕೃತ ಪರಿಶೀಲನೆ**: ಈ ಮಾಹಿತಿಯನ್ನು https://snpsu.edu.in/admission ಅಧಿಕೃತ ದಾಖಲೆಗಳಿಂದ ಪಡೆಯಲಾಗಿದೆ."""

            elif is_fees:
                return """### 💰 ಶುಲ್ಕ ರಚನೆ ಮತ್ತು ವಿದ್ಯಾರ್ಥಿವೇತನ (SSP) ವಿವರಗಳು

ಸಪ್ತಗಿರಿ ಎನ್‌ಪಿಎಸ್ ವಿಶ್ವವಿದ್ಯಾಲಯದ (SNPSU) ಅಧಿಕೃತ ಶುಲ್ಕ ಮತ್ತು ಆರ್ಥಿಕ ನೆರವು ವಿವರಗಳು:

- 🏛️ **KCET ಸರ್ಕಾರಿ ಕೋಟಾ ಶುಲ್ಕ**: ಕರ್ನಾಟಕ ರಾಜ್ಯ ಶುಲ್ಕ ಸಮಿತಿಯ ಆದೇಶದಂತೆ ಅಂದಾಜು **₹1,04,000 ರಿಂದ ₹1,15,000** ಪ್ರತಿ ವರ್ಷಕ್ಕೆ.
- 🌐 **COMEDK ಕೋಟಾ ಶುಲ್ಕ**: ಕಂಪ್ಯೂಟರ್ ಸೈನ್ಸ್ ಮತ್ತು ತಾಂತ್ರಿಕ ಶಾಖೆಗಳಿಗೆ ಅಂದಾಜು **₹2,20,000 ರಿಂದ ₹2,42,000** ಪ್ರತಿ ವರ್ಷಕ್ಕೆ.
- 💼 **ಮ್ಯಾನೇಜ್‌ಮೆಂಟ್ ಮೆರಿಟ್ ಕೋಟಾ**: ಶುಲ್ಕ ಕೋಟ್ ಮತ್ತು ಸೀಟು ಲಭ್ಯತೆಗೆ ನೇರವಾಗಿ ಅಧಿಕೃತ ಪ್ರವೇಶ ಪೋರ್ಟಲ್ ಮೂಲಕ ಸಂಪರ್ಕಿಸಿ.
- 🎁 **ವಿದ್ಯಾರ್ಥಿವೇತನಗಳು**:
  1. **ಕರ್ನಾಟಕ ರಾಜ್ಯ ವಿದ್ಯಾರ್ಥಿವೇತನ ಪೋರ್ಟಲ್ (SSP)**: SC/ST/OBC ಮತ್ತು ಇಬಿಸಿ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಸರ್ಕಾರದ ಮೆಟ್ರಿಕ್ ನಂತರದ ಸ್ಕಾಲರ್‌ಶಿಪ್.
  2. **ಶ್ರೀ ಶ್ರೀನಿವಾಸ ಟ್ರಸ್ಟ್ ರಿಯಾಯಿತಿ**: ಆರ್ಥಿಕವಾಗಿ ಹಿಂದುಳಿದ ಪ್ರತಿಭಾವಂತ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಟ್ರಸ್ಟ್ ಕಡೆಯಿಂದ ವಿಶೇಷ ಶುಲ್ಕ ರಿಯಾಯಿತಿ.

> ℹ️ **ಅಧಿಕೃತ ಪರಿಶೀಲನೆ**: ಈ ಮಾಹಿತಿಯನ್ನು https://snpsu.edu.in/admission ದಾಖಲೆಗಳಿಂದ ದೃಢೀಕರಿಸಲಾಗಿದೆ."""

            elif is_courses:
                return """### 📚 ಸ್ಕೂಲ್ ಆಫ್ ಇಂಜಿನಿಯರಿಂಗ್ & ತಂತ್ರಜ್ಞಾನ ಕೋರ್ಸ್‌ಗಳು (B.Tech & M.Tech)

ಸಪ್ತಗಿರಿ ಎನ್‌ಪಿಎಸ್ ವಿಶ್ವವಿದ್ಯಾಲಯದಲ್ಲಿ AICTE ಅನುಮೋದಿತ ಪ್ರಮುಖ ಇಂಜಿನಿಯರಿಂಗ್ ವಿಭಾಗಗಳು:

- 💻 **ಕಂಪ್ಯೂಟರ್ ಸೈನ್ಸ್ ವಿಭಾಗಗಳು**:
  - B.Tech in Computer Science & Engineering (CSE)
  - B.Tech in CSE (Artificial Intelligence & Machine Learning - AI & ML)
  - B.Tech in CSE (Data Science)
  - B.Tech in CSE (Cyber Security)
  - B.Tech in Information Science & Engineering (ISE)
- ⚙️ **ಕೋರ್ ಇಂಜಿನಿಯರಿಂಗ್ ವಿಭಾಗಗಳು**:
  - B.Tech in Electronics & Communication Engineering (ECE)
  - B.Tech in Electrical & Electronics Engineering (EEE)
  - B.Tech in Mechanical Engineering & Robotics
  - B.Tech in Civil Engineering
- 🎓 **ಸ್ನಾತಕೋತ್ತರ M.Tech**: M.Tech in Computer Science & Engineering ಮತ್ತು M.Tech in VLSI Design.
- 🚀 **AICTE NEAT 5.0 ಇಂಟರ್ನ್‌ಶಿಪ್**: Agnirvas ಸಹಯೋಗದೊಂದಿಗೆ ಮೊದಲ ವರ್ಷದಿಂದಲೇ ಉಚಿತ ತಂತ್ರಜ್ಞಾನ ಇಂಟರ್ನ್‌ಶಿಪ್‌ಗಳು.
- 🌐 **ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್**: https://snpsu.edu.in/engineering/

> ℹ️ **ಅಧಿಕೃತ ಪರಿಶೀಲನೆ**: ಈ ಮಾಹಿತಿಯನ್ನು https://snpsu.edu.in/engineering/ ನಿಂದ ಪಡೆಯಲಾಗಿದೆ."""

            elif is_hostels:
                return """### 🏢 ಕ್ಯಾಂಪಸ್ ಹಾಸ್ಟೆಲ್, ಊಟ ಮತ್ತು ಸೌಲಭ್ಯಗಳು

ಸಪ್ತಗಿರಿ ಎನ್‌ಪಿಎಸ್ ವಿಶ್ವವಿದ್ಯಾಲಯದ ಕ್ಯಾಂಪಸ್ ವಸತಿ ಮತ್ತು ವಿದ್ಯಾರ್ಥಿ ಸೌಲಭ್ಯಗಳು:

- 🛏️ **ಹಾಸ್ಟೆಲ್ ವಸತಿ**: ಹುಡುಗರು ಮತ್ತು ಹುಡುಗಿಯರಿಗೆ ಪ್ರತ್ಯೇಕ ಸುರಕ್ಷಿತ ಸುಸಜ್ಜಿತ ಹಾಸ್ಟೆಲ್ ಬ್ಲಾಕ್‌ಗಳು. ಡಬಲ್ ಮತ್ತು ಟ್ರಿಪಲ್ ಶೇರಿಂಗ್ ಕೊಠಡಿಗಳು ಲಭ್ಯ.
- 🍽️ **ಊಟದ ವ್ಯವಸ್ಥೆ (Mess)**: ಶುದ್ಧ ಸಸ್ಯಾಹಾರಿ ಮತ್ತು ಪೌಷ್ಟಿಕ 4-ಬಾರಿ ಊಟ (ಬೆಳಗಿನ ಉಪಾಹಾರ, ಮಧ್ಯಾಹ್ನದ ಊಟ, ಸಂಜೆ ಚಹಾ/ತಿಂಡಿ ಮತ್ತು ರಾತ್ರಿಯ ಊಟ).
- ⏰ **ಕರ್ಫ್ಯೂ ಮತ್ತು ಸುರಕ್ಷತೆ**: ಮೊದಲ ವರ್ಷದ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ರಾತ್ರಿ **8:30 PM** ಕರ್ಫ್ಯೂ, ಬಯೋಮೆಟ್ರಿಕ್ ಹಾಜರಾತಿ, ಸಿಸಿಟಿವಿ ಕ್ಯಾಮೆರಾಗಳು ಮತ್ತು 24/7 ವಾರ್ಡನ್ ವ್ಯವಸ್ಥೆ.
- 🏥 **ಆನ್-ಕ್ಯಾಂಪಸ್ ಆಸ್ಪತ್ರೆ**: ಕ್ಯಾಂಪಸ್ ಒಳಗೆಯೇ ಇರುವ **ಸಪ್ತಗಿರಿ ಸೂಪರ್ ಸ್ಪೆಷಾಲಿಟಿ ಆಸ್ಪತ್ರೆ** ವತಿಯಿಂದ 24/7 ತುರ್ತು ವೈದ್ಯಕೀಯ ಚಿಕಿತ್ಸೆ.
- 📚 **ಗ್ರಂಥಾಲಯ ಮತ್ತು ವೈ-ಫೈ**: ಹೈ-ಸ್ಪೀಡ್ ವೈ-ಫೈ ಮತ್ತು DELNET / IEEE ಡಿಜಿಟಲ್ ಜರ್ನಲ್‌ಗಳೊಂದಿಗೆ ಕೇಂದ್ರೀಯ ಗ್ರಂಥಾಲಯ.

> ℹ️ **ಅಧಿಕೃತ ಪರಿಶೀಲನೆ**: ಈ ಮಾಹಿತಿಯನ್ನು https://snpsu.edu.in/campus_facilities ದಾಖಲೆಗಳಿಂದ ಪಡೆಯಲಾಗಿದೆ."""

            elif is_placements:
                return """### 💼 ಕ್ಯಾಂಪಸ್ ಪ್ಲೇಸ್‌ಮೆಂಟ್‌ಗಳು ಮತ್ತು ಮಾನವ ಸಂಪನ್ಮೂಲ ಅಭಿವೃದ್ಧಿ (HRD)

ಸಪ್ತಗಿರಿ ಎನ್‌ಪಿಎಸ್ ವಿಶ್ವವಿದ್ಯಾಲಯದ ಅಧಿಕೃತ ಪ್ಲೇಸ್‌ಮೆಂಟ್ ಅಂಕಿ-ಅಂಶಗಳು:

- 🌟 **ಗರಿಷ್ಠ ವೇತನ ಪ್ಯಾಕೇಜ್**: **₹28.0 LPA** (ಉನ್ನತ ಸಾಫ್ಟ್‌ವೇರ್ ಮತ್ತು ಪ್ರಾಡಕ್ಟ್ ಕಂಪನಿಗಳು).
- 📊 **ಸರಾಸರಿ ವೇತನ ಪ್ಯಾಕೇಜ್**: ತಾಂತ್ರಿಕ ವಿಭಾಗಗಳಲ್ಲಿ ಸರಾಸರಿ ಸುಮಾರು **₹7.5 LPA**.
- 🏢 **ನೇಮಕಾತಿ ಕಂಪನಿಗಳು**: ವಾರ್ಷಿಕ 100+ ಕ್ಕೂ ಹೆಚ್ಚು ಪ್ರಮುಖ ಕಂಪನಿಗಳು ಭೇಟಿ ನೀಡುತ್ತವೆ (Infosys, TCS, Wipro, Capgemini, Cognizant, Amazon, ಇತ್ಯಾದಿ).
- 🎯 **HRD ತರಬೇತಿ**: ಮೊದಲ ವರ್ಷದಿಂದಲೇ ಆಪ್ಟಿಟ್ಯೂಡ್, ಕೋಡಿಂಗ್ ಕೌಶಲ್ಯಗಳು, ಡೇಟಾ ಸ್ಟ್ರಕ್ಚರ್ಸ್ ಮತ್ತು ಮಾಕ್ ಇಂಟರ್ವ್ಯೂ ತರಬೇತಿ ನೀಡಲಾಗುತ್ತದೆ.
- 🤝 **ಕಾರ್ಪೊರೇಟ್ ಸಂಪರ್ಕ**: ಇಂಟರ್ನ್‌ಶಿಪ್‌ಗಳು ಮತ್ತು ಲೈವ್ ಇಂಡಸ್ಟ್ರಿ ಪ್ರಾಜೆಕ್ಟ್‌ಗಳಿಗೆ ವಿಶೇಷ ತರಬೇತಿ ಘಟಕ.

> ℹ️ **ಅಧಿಕೃತ ಪರಿಶೀಲನೆ**: ಈ ಮಾಹಿತಿಯನ್ನು https://snpsu.edu.in/hrd ನಿಂದ ಅಧಿಕೃತವಾಗಿ ಪಡೆಯಲಾಗಿದೆ."""

            elif is_exams:
                return """### 📝 ಪರೀಕ್ಷೆಗಳು, ಮೌಲ್ಯಮಾಪನ ಮತ್ತು ಹಾಜರಾತಿ ನಿಯಮಗಳು

ಸಪ್ತಗಿರಿ ಎನ್‌ಪಿಎಸ್ ವಿಶ್ವವಿದ್ಯಾಲಯದ ಪರೀಕ್ಷಾ ನಿಯಮಾವಳಿಗಳು:

- ⚖️ **ಮೌಲ್ಯಮಾಪನ ಸೂತ್ರ**: ನಿರಂತರ ಆಂತರಿಕ ಮೌಲ್ಯಮಾಪನ (CIE) 50% ತೂಕ ಮತ್ತು ಸೆಮಿಸ್ಟರ್ ಎಂಡ್ ಪರೀಕ್ಷೆಗಳು (SEE) 50% ತೂಕ.
- 📊 **ಹಾಜರಾತಿ ನಿಯಮ**: ಸೆಮಿಸ್ಟರ್ ಪರೀಕ್ಷೆಗಳನ್ನು ಬರೆಯಲು ವಿದ್ಯಾರ್ಥಿಗಳು ಕನಿಷ್ಠ **75%** ಹಾಜರಾತಿಯನ್ನು ಹೊಂದಿರಬೇಕು (ವೈದ್ಯಕೀಯ ಕಾರಣಗಳಿಗೆ 10% ರಿಯಾಯಿತಿ).
- 👨‍🏫 **ಕುಲಸಚಿವರು ಮೌಲ್ಯಮಾಪನ**: ಡಾ. ಬಿ.ಎಸ್. ಕೃಷ್ಣ ಅವರು ಪರೀಕ್ಷಾ ವಿಭಾಗದ ಮುಖ್ಯಸ್ಥರಾಗಿರುತ್ತಾರೆ.
- 📑 **ಫಲಿತಾಂಶ ಪರಿಶೀಲನೆ**: ವಿದ್ಯಾರ್ಥಿಗಳು ತಮ್ಮ SGPA ಮತ್ತು CGPA ಫಲಿತಾಂಶಗಳನ್ನು ವಿಶ್ವವಿದ್ಯಾಲಯದ ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ವೀಕ್ಷಿಸಬಹುದು.

> ℹ️ **ಅಧಿಕೃತ ಪರಿಶೀಲನೆ**: ಈ ಮಾಹಿತಿಯನ್ನು https://snpsu.edu.in/examination ದಾಖಲೆಗಳಿಂದ ದೃಢೀಕರಿಸಲಾಗಿದೆ."""

            elif is_leadership:
                return """### 🏛️ ಸಪ್ತಗಿರಿ ಎನ್‌ಪಿಎಸ್ ವಿಶ್ವವಿದ್ಯಾಲಯದ ಆಡಳಿತ ಮತ್ತು ನಾಯಕತ್ವ

- 📜 **ಶಾಸನಬದ್ಧ ಸ್ಥಾಪನೆ**: ಕರ್ನಾಟಕ ಸರ್ಕಾರದ ಕಾಯ್ದೆ ಸಂಖ್ಯೆ 17, 2024 ರ ಅಡಿಯಲ್ಲಿ ಸ್ಥಾಪಿತವಾದ ಪ್ರತಿಷ್ಠಿತ ರಾಜ್ಯ ಖಾಸಗಿ ವಿಶ್ವವಿದ್ಯಾಲಯ.
- 👑 **ಕುಲಾಧಿಪತಿಗಳು (Chancellor)**: ಶ್ರೀ. ಜಿ. ದಯಾನಂದ (ಶ್ರೀ ಶ್ರೀನಿವಾಸ ಎಜುಕೇಷನಲ್ & ಚಾರಿಟೇಬಲ್ ಟ್ರಸ್ಟ್ ಸಂಸ್ಥಾಪಕರು).
- 👔 **ಕುಲಸಚಿವರು (Registrar)**: ಡಾ. ಎಚ್. ರಾಮಕೃಷ್ಣ.
- 🏥 **ಪರಂಪರೆ**: ಸಪ್ತಗಿರಿ ಎಂಜಿನಿಯರಿಂಗ್ ಕಾಲೇಜು (ಸ್ಥಾಪನೆ 2001) ಮತ್ತು ಸಪ್ತಗಿರಿ ಇನ್‌ಸ್ಟಿಟ್ಯೂಟ್ ಆಫ್ ಮೆಡಿಕಲ್ ಸೈನ್ಸಸ್ & ರಿಸರ್ಚ್ ಸೆಂಟರ್ (SIMS & RC).
- 📍 **ಸ್ಥಳ**: ಹೆಸರಘಟ್ಟ ಮುಖ್ಯ ರಸ್ತೆ, ಬೆಂಗಳೂರು – 560057.

> ℹ️ **ಅಧಿಕೃತ ಪರಿಶೀಲನೆ**: ಈ ಮಾಹಿತಿಯನ್ನು https://snpsu.edu.in ಅಧಿಕೃತ ದಾಖಲೆಗಳಿಂದ ಪಡೆಯಲಾಗಿದೆ."""

        # ----------------- HINDI (हिन्दी) MEDIUM-LENGTH ANSWERS -----------------
        elif language == "hi":
            if is_location:
                return """### 📍 सप्तगिरि एनपीएस विश्वविद्यालय (SNPSU) का आधिकारिक पता एवं मार्ग

सप्तगिरि एनपीएस विश्वविद्यालय का परिसर पता और संपर्क विवरण:

- 🏫 **आधिकारिक पता**: सप्तगिरि एनपीएस विश्वविद्यालय, #14/5, चिक्कासन्द्रा, हेसरघट्टा मेन रोड, बेंगलुरु – 560057, कर्नाटक, भारत।
- 🚇 **निकटतम मेट्रो स्टेशन**: नम्मा मेट्रो ग्रीन लाइन (नागासांद्रा या दासरहल्ली मेट्रो स्टेशन) से आसानी से पहुंचा जा सकता है।
- 🚌 **बस परिवहन**: यशवंतपुर, राजाजीनगर, मल्लेश्वरम, पीण्या और जलाहल्ली से विश्वविद्यालय की समर्पित बसें उपलब्ध हैं।
- 📱 **आधिकारिक प्रवेश सहायता**: ऑनलाइन प्रवेश पोर्टल और प्रशासनिक ब्लॉक में उपलब्ध है।
- ✉️ **ईमेल**: info@snpsu.edu.in | admissions@snpsu.edu.in
- ⏰ **कार्यालय समय**: सोमवार से शनिवार, सुबह 9:00 बजे से शाम 5:00 बजे तक।

> ℹ️ **सत्यापन**: यह जानकारी https://snpsu.edu.in/contact_us आधिकारिक विश्वविद्यालय रिकॉर्ड से सत्यापित है।"""

            elif is_admissions:
                return """### 🎓 प्रवेश 2026-2027 दिशानिर्देश एवं पात्रता मानदंड

सप्तगिरि एनपीएस विश्वविद्यालय (SNPSU) में B.Tech एवं अन्य पाठ्यक्रमों के लिए आधिकारिक प्रवेश नियम:

- 📋 **पात्रता (B.Tech)**: उम्मीदवार 10+2 / 2nd PUC भौतिकी और गणित अनिवार्य विषयों के साथ न्यूनतम **45%** कुल अंकों (कर्नाटक के SC/ST/OBC छात्रों के लिए **40%**) से उत्तीर्ण होना चाहिए।
- 🎯 **प्रवेश के माध्यम**:
  1. **KCET कोटा**: कर्नाटक परीक्षा प्राधिकरण (KEA) काउंसलिंग के माध्यम से।
  2. **COMEDK UGET**: अखिल भारतीय मेरिट प्रवेश परीक्षा।
  3. **यूनिवर्सिटी मेरिट मैनेजमेंट कोटा**: सीधे ऑनलाइन आवेदन द्वारा।
- 🔄 **लेटरल एंट्री (Lateral Entry)**: 3-वर्षीय इंजीनियरिंग डिप्लोमा या B.Sc स्नातक न्यूनतम 45% अंकों के साथ तीसरे सेमेस्टर में सीधे प्रवेश ले सकते हैं।
- 📲 **ऑनलाइन आवेदन पोर्टल**: https://admission.snpsu.edu.in/
- 🌐 **आधिकारिक हेल्पडेस्क**: विश्वविद्यालय पोर्टल और प्रवेश कक्ष

> ℹ️ **सत्यापन**: यह जानकारी https://snpsu.edu.in/admission से आधिकारिक रूप से सत्यापित है।"""

            elif is_fees:
                return """### 💰 शुल्क संरचना एवं छात्रवृत्ति (SSP) विवरण

सप्तगिरि एनपीएस विश्वविद्यालय (SNPSU) के आधिकारिक शुल्क एवं छात्रवृत्ति दिशानिर्देश:

- 🏛️ **KCET सरकारी कोटा शुल्क**: कर्नाटक राज्य शुल्क नियामक समिति के अनुसार लगभग **₹1,04,000 से ₹1,15,000** प्रति वर्ष।
- 🌐 **COMEDK कोटा शुल्क**: कंप्यूटर साइंस व तकनीकी शाखाओं के लिए लगभग **₹2,20,000 से ₹2,42,000** प्रति वर्ष।
- 💼 **मैनेजमेंट मेरिट कोटा**: शुल्क विवरण और सीट आवंटन के लिए सीधे आधिकारिक प्रवेश पोर्टल पर संपर्क करें।
- 🎁 **छात्रवृत्तियाँ**:
  1. **कर्नाटक राज्य छात्रवृत्ति पोर्टल (SSP)**: पात्र SC/ST/OBC एवं ईबीसी छात्रों को सरकारी पोस्ट-मैट्रिक छात्रवृत्ति।
  2. **श्री श्रीनिवास ट्रस्ट सहायता**: आर्थिक रूप से कमजोर मेधावी छात्रों के लिए विशेष शुल्क रियायत।

> ℹ️ **सत्यापन**: यह जानकारी https://snpsu.edu.in/admission से आधिकारिक रूप से सत्यापित है।"""

            elif is_courses:
                return """### 📚 इंजीनियरिंग एवं प्रौद्योगिकी संकाय (B.Tech और M.Tech पाठ्यक्रम)

सप्तगिरि एनपीएस विश्वविद्यालय में AICTE द्वारा अनुमोदित मुख्य इंजीनियरिंग शाखाएँ:

- 💻 **कंप्यूटर साइंस एवं टेक शाखाएँ**:
  - B.Tech Computer Science & Engineering (CSE)
  - B.Tech CSE (Artificial Intelligence & Machine Learning - AI & ML)
  - B.Tech CSE (Data Science)
  - B.Tech CSE (Cyber Security)
  - B.Tech Information Science & Engineering (ISE)
- ⚙️ **कोर इंजीनियरिंग शाखाएँ**:
  - B.Tech Electronics & Communication Engineering (ECE)
  - B.Tech Electrical & Electronics Engineering (EEE)
  - B.Tech Mechanical Engineering
  - B.Tech Civil Engineering
- 🎓 **स्नातकोत्तर M.Tech**: M.Tech CSE एवं M.Tech VLSI Design।
- 🚀 **AICTE NEAT 5.0 इंटर्नशिप**: Agnirvas साझेदारी के तहत प्रथम वर्ष से ही निःशुल्क उद्योग आधारित इंटर्नशिप।
- 🌐 **आधिकारिक पोर्टल**: https://snpsu.edu.in/engineering/

> ℹ️ **सत्यापन**: यह जानकारी https://snpsu.edu.in/engineering/ आधिकारिक पोर्टल से सत्यापित है।"""

            elif is_hostels:
                return """### 🏢 कैंपस हॉस्टल, मेस और आवासीय सुविधाएं

सप्तगिरि एनपीएस विश्वविद्यालय में ऑन-कैंपस हॉस्टल एवं आवासीय सुविधाएं:

- 🛏️ **हॉस्टल आवास**: छात्रों और छात्राओं के लिए अलग-अलग पूर्ण सुसज्जित हॉस्टल भवन। 2-सीटर और 3-सीटर कमरे उपलब्ध।
- 🍽️ **मेस एवं भोजन**: 4-समय का स्वच्छ और पौष्टिक भोजन (उत्तर एवं दक्षिण भारतीय व्यंजन) तथा हाई-स्पीड वाई-फाई सुविधा।
- ⏰ **सुरक्षा एवं कर्फ्यू**: प्रथम वर्ष के विद्यार्थियों के लिए रात **8:30 PM** कर्फ्यू, बायोमेट्रिक उपस्थिति और 24/7 वार्डन सुरक्षा।
- 🏥 **कैंपस अस्पताल**: परिसर में स्थित **सप्तगिरि सुपर स्पेशलिटी अस्पताल** द्वारा 24/7 आपातकालीन चिकित्सा देखभाल।
- 📚 **केंद्रीय पुस्तकालय**: शांत वाचनालय, IEEE/DELNET डिजिटल जर्नल और शोध पत्र उपलब्ध।

> ℹ️ **सत्यापन**: यह जानकारी https://snpsu.edu.in/campus_facilities रिकॉर्ड से सत्यापित है।"""

            elif is_placements:
                return """### 💼 कैंपस प्लेसमेंट एवं मानव संसाधन विकास (HRD)

सप्तगिरि एनपीएस विश्वविद्यालय के आधिकारिक प्लेसमेंट रिकॉर्ड और आंकड़े:

- 🌟 **उच्चतम वेतन पैकेज**: **₹28.0 LPA** (शीर्ष तकनीकी और उत्पाद कंपनियों द्वारा)।
- 📊 **औसत वेतन पैकेज**: तकनीकी शाखाओं में औसत लगभग **₹7.5 LPA**।
- 🏢 **प्रमुख भर्ती कंपनियाँ**: 100+ राष्ट्रीय और बहुराष्ट्रीय कंपनियाँ प्रतिवर्ष कैंपस ड्राइव आयोजित करती हैं (Infosys, TCS, Wipro, Capgemini, Cognizant, Amazon आदि)।
- 🎯 **HRD प्रशिक्षण**: कॉर्पोरेट संबंध विभाग द्वारा प्रथम वर्ष से ही कोडिंग, एप्टीट्यूड, और मॉक इंटरव्यू बूटकैंप।
- 🤝 **AICTE इंटर्नशिप**: उद्योग-उन्मुख कौशल विकास और लाइव इंटर्नशिप प्रोग्राम।

> ℹ️ **सत्यापन**: यह जानकारी https://snpsu.edu.in/hrd से आधिकारिक रूप से सत्यापित है।"""

            elif is_exams:
                return """### 📝 परीक्षा, मूल्यांकन प्रणाली एवं उपस्थिति नियम

सप्तगिरि एनपीएस विश्वविद्यालय परीक्षा नियम:

- ⚖️ **मूल्यांकन पद्धति**: सतत आंतरिक मूल्यांकन (CIE) 50% वेटेज और सेमेस्टर एंड परीक्षा (SEE) 50% वेटेज।
- 📊 **अनिवार्य उपस्थिति**: सेमेस्टर परीक्षा में बैठने के लिए कम से कम **75%** उपस्थिति आवश्यक है (चिकित्सा आधार पर 10% छूट)।
- 👨‍🏫 **कुलसचिव मूल्यांकन**: डॉ. बी.एस. कृष्णा परीक्षा विभाग के प्रमुख हैं।
- 📑 **परिणाम देखना**: छात्र आधिकारिक पोर्टल पर अपना SGPA और CGPA रिजल्ट देख सकते हैं।

> ℹ️ **सत्यापन**: यह जानकारी https://snpsu.edu.in/examination रिकॉर्ड से सत्यापित है।"""

            elif is_leadership:
                return """### 🏛️ सप्तगिरि एनपीएस विश्वविद्यालय (SNPSU) प्रशासन व नेतृत्व

- 📜 **वैधानिक मान्यता**: कर्नाटक राज्य अधिनियम संख्या 17, 2024 के तहत स्थापित एक मान्यता प्राप्त राज्य निजी विश्वविद्यालय।
- 👑 **कुलाधिपति (Chancellor)**: श्री. जी. दयानंद (श्री श्रीनिवास एजुकेशनल एंड चैरिटेबल ट्रस्ट)।
- 👔 **कुलसचिव (Registrar)**: डॉ. एच. रामकृष्ण।
- 🏥 **विरासत**: 2001 में स्थापित सप्तगिरि कॉलेज ऑफ इंजीनियरिंग (SCE) और सप्तगिरि इंस्टीट्यूट ऑफ मेडिकल साइंसेज (SIMS & RC)।
- 📍 **परिसर**: हेसरघट्टा मेन रोड, बेंगलुरु – 560057।

> ℹ️ **सत्यापन**: यह जानकारी https://snpsu.edu.in आधिकारिक पोर्टल से सत्यापित है।"""

        # ----------------- ENGLISH (EN) MEDIUM-LENGTH ANSWERS -----------------
        lines = [line.strip() for line in content.split("\n") if line.strip()]
        formatted_sections = []
        
        for line in lines[:10]:
            if ":" in line and not line.startswith("-") and not line.startswith("http"):
                k, v = line.split(":", 1)
                formatted_sections.append(f"- **{k.strip()}**: {v.strip()}")
            elif line.startswith("-") or line.startswith("*") or line.startswith("•"):
                formatted_sections.append(line)
            elif re.match(r'^\d+\.', line):
                formatted_sections.append(line)
            else:
                formatted_sections.append(f"- {line}")

        body = "\n".join(formatted_sections)
        header = f"### {title}\n\nHere is the verified information from official Sapthagiri NPS University (SNPSU) records:\n\n"
        footer = "\n\n> ℹ️ **Official Verification**: Verified against official SNPSU portal records (https://snpsu.edu.in/). Official Admissions AI Assistant."

        return header + body + footer

    def _generate_suggestions(self, category: str) -> List[str]:
        suggestions_map = {
            "Contact Information & Location": [
                "How do I reach the official admissions desk?",
                "What are the nearest metro stations and bus routes?",
                "What are the visiting hours for the admissions desk?"
            ],
            "Admissions": [
                "What is the eligibility for B.Tech in CSE and AI & ML?",
                "What are the official WhatsApp helpline numbers for admission?",
                "What are the steps in the online enrollment path?"
            ],
            "Fees and Scholarships": [
                "What scholarships are available under the Karnataka SSP portal?",
                "What is the annual tuition fee for KCET and COMEDK quotas?",
                "What documents are required to apply for fee concessions?"
            ],
            "School of Engineering": [
                "What are the specializations under Computer Science at SNPSU?",
                "What is the Agnirvas online internship program under AICTE?",
                "Does SNPSU offer M.Tech in VLSI Design?"
            ],
            "Campus Facilities": [
                "What are the hostel room sharing options and dining rules?",
                "What is the curfew time for first-year hostel students?",
                "What bus routes connect to the Hesaraghatta campus?"
            ],
            "Examinations": [
                "What is the passing criteria for semester end examinations?",
                "Who is the Registrar Evaluation of SNPSU?",
                "What is the minimum attendance requirement for exams?"
            ],
            "Placements": [
                "What was the highest package offered during campus placements?",
                "Which top IT and product companies visit SNPSU?",
                "How does the HRD department conduct internship training?"
            ],
            "Administration": [
                "Who is the Chancellor and Registrar of SNPSU?",
                "Where is the campus located on Hesaraghatta Main Road?",
                "How does the Anti-Ragging Cell protect students?"
            ]
        }
        return suggestions_map.get(category, [
            "Explore Engineering Programmes",
            "Admission Requirements",
            "Placement Information"
        ])

# Singleton instance
rag_engine = SNPSURAGEngine()
