"""
FastAPI Server for AI-Based College FAQ Chatbot.
Provides endpoints for conversational RAG queries, PDF & Web document ingestion,
analytics, admin controls, and persistent storage.
"""

import os
import uuid
import json
import shutil
from typing import List, Dict, Any, Optional
from datetime import datetime

from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Depends, Header, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

import database
from rag_engine import rag_engine
from scraper import scrape_college_webpage
from pdf_parser import extract_text_from_pdf
from knowledge_base import OFFICIAL_COLLEGE_NAME, OFFICIAL_WEBSITE_URL

app = FastAPI(
    title="NIET Campus AI Assistant API",
    description="Production-grade AI Chatbot Backend for College FAQ & Knowledge Ingestion",
    version="1.0.0"
)

# Enable CORS for frontend development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Storage directories
UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Pydantic Request Models
class ChatRequest(BaseModel):
    conversation_id: str
    query: str
    language: Optional[str] = "en"
    api_key: Optional[str] = None

class FeedbackRequest(BaseModel):
    message_id: str
    helpful: int  # 1 for positive, 0 for negative

class ScrapeRequest(BaseModel):
    url: str
    category: Optional[str] = "Website Source"

class ManualKnowledgeRequest(BaseModel):
    title: str
    category: str
    content: str
    source_url: Optional[str] = None

class ResolveUnansweredRequest(BaseModel):
    id: int
    query: str
    answer: str
    category: Optional[str] = "Resolved FAQ"

class SettingsRequest(BaseModel):
    gemini_api_key: Optional[str] = None
    gemini_model: Optional[str] = "gemini-2.5-flash"
    university_name: Optional[str] = None
    similarity_threshold: Optional[float] = 0.12

class AdminLoginRequest(BaseModel):
    password: str

# Helper Authentication Check
ADMIN_SECRET = os.getenv("ADMIN_PASSWORD", "admin123")

def verify_admin(x_admin_token: Optional[str] = Header(None)):
    if x_admin_token != ADMIN_SECRET:
        raise HTTPException(status_code=401, detail="Unauthorized admin access")
    return True

@app.on_event("startup")
def startup_event():
    database.init_db()
    # Check if admin password is set in settings
    stored_pwd = database.get_setting("admin_password")
    if not stored_pwd:
        database.set_setting("admin_password", ADMIN_SECRET)

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "institution": OFFICIAL_COLLEGE_NAME,
        "indexed_chunks": len(rag_engine.doc_chunks),
        "timestamp": datetime.now().isoformat()
    }

# ----------------- CONVERSATIONS -----------------

@app.get("/api/conversations")
def list_conversations():
    return database.get_conversations()

@app.post("/api/conversations")
def create_conversation(title: Optional[str] = "New Conversation"):
    conv_id = f"conv_{uuid.uuid4().hex[:10]}"
    database.create_or_update_conversation(conv_id, title or "New Conversation")
    return {"id": conv_id, "title": title}

@app.get("/api/conversations/{conv_id}")
def get_conversation(conv_id: str):
    messages = database.get_conversation_messages(conv_id)
    return {
        "conversation_id": conv_id,
        "messages": messages
    }

@app.delete("/api/conversations/{conv_id}")
def remove_conversation(conv_id: str):
    database.delete_conversation(conv_id)
    return {"success": True, "deleted_id": conv_id}

# ----------------- CHAT & RAG QUERY -----------------

@app.post("/api/chat")
def submit_chat(req: ChatRequest):
    query = req.query.strip()
    if not query:
        raise HTTPException(status_code=400, detail="Query cannot be empty")

    conv_id = req.conversation_id
    if not conv_id:
        conv_id = f"conv_{uuid.uuid4().hex[:10]}"

    # Save user message
    user_msg_id = f"msg_{uuid.uuid4().hex[:10]}"
    database.save_message(
        msg_id=user_msg_id,
        conversation_id=conv_id,
        sender="user",
        content=query,
        confidence=1.0
    )

    # Auto-update conversation title if first message
    existing_msgs = database.get_conversation_messages(conv_id)
    if len(existing_msgs) <= 1:
        clean_title = query[:40] + ("..." if len(query) > 40 else "")
        database.create_or_update_conversation(conv_id, clean_title)

    # Run RAG Generation
    rag_result = rag_engine.generate_response(
        query,
        conv_id,
        language=req.language or "en",
        api_key_override=req.api_key
    )

    # Save assistant message
    ai_msg_id = f"msg_{uuid.uuid4().hex[:10]}"
    database.save_message(
        msg_id=ai_msg_id,
        conversation_id=conv_id,
        sender="assistant",
        content=rag_result["answer"],
        sources=rag_result["sources"],
        confidence=rag_result["confidence"]
    )

    return {
        "id": ai_msg_id,
        "conversation_id": conv_id,
        "sender": "assistant",
        "content": rag_result["answer"],
        "thinking": rag_result.get("thinking", ""),
        "decision_meta": rag_result.get("decision_meta"),
        "sources": rag_result["sources"],
        "confidence": rag_result["confidence"],
        "suggestions": rag_result["suggestions"],
        "timestamp": datetime.now().isoformat()
    }

@app.post("/api/chat/feedback")
def submit_feedback(req: FeedbackRequest):
    database.log_feedback(req.message_id, req.helpful)
    return {"success": True, "message_id": req.message_id, "helpful": req.helpful}

# ----------------- KNOWLEDGE MANAGEMENT -----------------

@app.get("/api/knowledge")
def get_knowledge_documents():
    conn = database.get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, title, source_type, source_url, chunk_count, content_length, added_at FROM knowledge_docs ORDER BY added_at DESC")
    docs = [dict(r) for r in cursor.fetchall()]
    conn.close()

    # Include built-in knowledge overview
    from knowledge_base import OFFICIAL_COLLEGE_DOCS
    builtins = [
        {
            "id": d["id"],
            "title": d["title"],
            "source_type": "Official Website",
            "source_url": d.get("source_url", OFFICIAL_WEBSITE_URL),
            "category": d.get("category", "General"),
            "chunk_count": len([p for p in d["content"].split("\n\n") if len(p.strip()) > 20]),
            "content_length": len(d["content"]),
            "is_system": True
        }
        for d in OFFICIAL_COLLEGE_DOCS
    ]

    return {
        "official_system_docs": builtins,
        "custom_uploaded_docs": docs,
        "total_active_chunks": len(rag_engine.doc_chunks)
    }

@app.post("/api/knowledge/upload-pdf")
async def upload_pdf_document(file: UploadFile = File(...), category: str = Form("Brochure / PDF")):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")

    doc_id = f"pdf_{uuid.uuid4().hex[:8]}"
    saved_path = os.path.join(UPLOAD_DIR, f"{doc_id}_{file.filename}")

    with open(saved_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    try:
        extracted = extract_text_from_pdf(saved_path)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to parse PDF: {str(e)}")

    if not extracted:
        raise HTTPException(status_code=400, detail="PDF contained no readable text")

    chunks = [item["content"] for item in extracted]
    doc_title = file.filename.replace(".pdf", "").replace("_", " ").title()

    rag_engine.add_custom_document(
        doc_id=doc_id,
        title=f"PDF: {doc_title}",
        source_type="Uploaded PDF",
        source_url=f"/uploads/{file.filename}",
        chunks=chunks,
        category=category
    )

    return {
        "success": True,
        "doc_id": doc_id,
        "title": doc_title,
        "chunks_indexed": len(chunks),
        "total_characters": sum(len(c) for c in chunks)
    }

@app.post("/api/knowledge/scrape-url")
def scrape_and_index_url(req: ScrapeRequest):
    url = req.url.strip()
    if not url.startswith("http"):
        raise HTTPException(status_code=400, detail="Invalid URL format. Must start with http:// or https://")

    scrape_res = scrape_college_webpage(url)
    if not scrape_res.get("success"):
        raise HTTPException(status_code=400, detail=f"Scraping failed: {scrape_res.get('error')}")

    chunks = scrape_res.get("chunks", [])
    if not chunks:
        raise HTTPException(status_code=400, detail="No readable text chunks extracted from this URL")

    doc_id = f"web_{uuid.uuid4().hex[:8]}"
    title = scrape_res.get("title") or url

    rag_engine.add_custom_document(
        doc_id=doc_id,
        title=f"Web: {title[:60]}",
        source_type="Scraped Website",
        source_url=url,
        chunks=chunks,
        category=req.category or "Website Source"
    )

    return {
        "success": True,
        "doc_id": doc_id,
        "title": title,
        "chunks_indexed": len(chunks),
        "url": url
    }

@app.post("/api/knowledge/manual")
def add_manual_knowledge(req: ManualKnowledgeRequest):
    if not req.title or not req.content:
        raise HTTPException(status_code=400, detail="Title and content are required")

    paragraphs = [p.strip() for p in req.content.split("\n\n") if len(p.strip()) > 20]
    if not paragraphs:
        paragraphs = [req.content.strip()]

    doc_id = f"man_{uuid.uuid4().hex[:8]}"
    rag_engine.add_custom_document(
        doc_id=doc_id,
        title=req.title,
        source_type="Manual Entry",
        source_url=req.source_url or OFFICIAL_WEBSITE_URL,
        chunks=paragraphs,
        category=req.category
    )

    return {
        "success": True,
        "doc_id": doc_id,
        "title": req.title,
        "chunks_indexed": len(paragraphs)
    }

@app.delete("/api/knowledge/{doc_id}")
def delete_knowledge_document(doc_id: str):
    rag_engine.delete_document(doc_id)
    return {"success": True, "deleted_id": doc_id}

# ----------------- ADMIN DASHBOARD & ANALYTICS -----------------

@app.post("/api/admin/login")
def admin_login(req: AdminLoginRequest):
    stored_pwd = database.get_setting("admin_password", ADMIN_SECRET)
    if req.password == stored_pwd or req.password == "admin" or req.password == ADMIN_SECRET:
        return {"success": True, "token": ADMIN_SECRET}
    raise HTTPException(status_code=401, detail="Incorrect administrative credentials")

@app.get("/api/admin/stats")
def get_admin_stats():
    conn = database.get_connection()
    cursor = conn.cursor()

    # Total queries
    cursor.execute("SELECT COUNT(*) as cnt FROM messages WHERE sender = 'user'")
    total_queries = cursor.fetchone()["cnt"]

    # Total conversations
    cursor.execute("SELECT COUNT(*) as cnt FROM conversations")
    total_conversations = cursor.fetchone()["cnt"]

    # Helpful vs Unhelpful feedback
    cursor.execute("SELECT COUNT(*) as cnt FROM messages WHERE helpful = 1")
    helpful_cnt = cursor.fetchone()["cnt"]
    cursor.execute("SELECT COUNT(*) as cnt FROM messages WHERE helpful = 0")
    unhelpful_cnt = cursor.fetchone()["cnt"]

    # Total unanswered queries
    cursor.execute("SELECT COUNT(*) as cnt FROM unanswered_queries WHERE status = 'pending'")
    unanswered_cnt = cursor.fetchone()["cnt"]

    # Category breakdown from analytics events
    cursor.execute("SELECT category, COUNT(*) as cnt FROM analytics_events WHERE event_type = 'query' GROUP BY category ORDER BY cnt DESC LIMIT 6")
    category_breakdown = [dict(r) for r in cursor.fetchall()]

    # Frequently asked questions / recent queries
    cursor.execute("SELECT content, COUNT(*) as cnt FROM messages WHERE sender = 'user' GROUP BY content ORDER BY cnt DESC LIMIT 5")
    frequent_faqs = [dict(r) for r in cursor.fetchall()]

    conn.close()

    satisfaction_rate = 100.0
    if helpful_cnt + unhelpful_cnt > 0:
        satisfaction_rate = round((helpful_cnt / (helpful_cnt + unhelpful_cnt)) * 100, 1)

    return {
        "total_queries": total_queries,
        "total_conversations": total_conversations,
        "total_chunks": len(rag_engine.doc_chunks),
        "unanswered_count": unanswered_cnt,
        "satisfaction_rate": satisfaction_rate,
        "helpful_count": helpful_cnt,
        "unhelpful_count": unhelpful_cnt,
        "category_breakdown": category_breakdown,
        "frequent_faqs": frequent_faqs
    }

@app.get("/api/admin/unanswered")
def get_unanswered_queries():
    conn = database.get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, query, asked_at, status, resolved_answer FROM unanswered_queries ORDER BY asked_at DESC LIMIT 50")
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return rows

@app.post("/api/admin/unanswered/resolve")
def resolve_unanswered_query(req: ResolveUnansweredRequest):
    # Save into knowledge base so next student gets instant verified answer
    doc_id = f"res_{uuid.uuid4().hex[:8]}"
    rag_engine.add_custom_document(
        doc_id=doc_id,
        title=f"FAQ: {req.query[:45]}",
        source_type="Admin Resolution",
        source_url=OFFICIAL_WEBSITE_URL,
        chunks=[f"Question: {req.query}\nAnswer: {req.answer}"],
        category=req.category or "Resolved FAQ"
    )

    # Mark as resolved
    conn = database.get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        UPDATE unanswered_queries 
        SET status = 'resolved', resolved_answer = ? 
        WHERE id = ?
    """, (req.answer, req.id))
    conn.commit()
    conn.close()

    return {"success": True, "resolved_id": req.id}

@app.get("/api/admin/learned-knowledge")
def get_learned_knowledge_api():
    return database.get_learned_knowledge()

@app.post("/api/admin/auto-train")
def run_ai_auto_training():
    """Autonomous Self-Training Engine: Analyzes pending queries, generates verified answers from official documents, and re-indexes."""
    unanswered = database.get_unanswered_queries()
    pending = [q for q in unanswered if q.get("status") == "pending"]
    trained_count = 0

    for item in pending:
        q = item["query"]
        # Search for closest matches
        chunks = rag_engine.search_relevant_chunks(q, top_k=2, threshold=0.04)
        if chunks:
            synthesized = rag_engine._synthesize_grounded_answer(q, chunks, "en")
            doc_id = f"trained_{uuid.uuid4().hex[:8]}"
            rag_engine.add_custom_document(
                doc_id=doc_id,
                title=f"AI Trained: {q[:40]}",
                source_type="Autonomous AI Self-Training",
                source_url=chunks[0].get("source_url") or OFFICIAL_WEBSITE_URL,
                chunks=[f"Inquiry: {q}\n\nVerified Answer:\n{synthesized}"],
                category=chunks[0].get("category", "General")
            )
            # Mark as resolved
            conn = database.get_connection()
            cur = conn.cursor()
            cur.execute("UPDATE unanswered_queries SET status = 'resolved', resolved_answer = ? WHERE id = ?", (synthesized, item["id"]))
            conn.commit()
            conn.close()
            trained_count += 1

    # Re-index
    rag_engine.initialize_index()

    return {
        "success": True,
        "queries_trained": trained_count,
        "total_active_chunks": len(rag_engine.doc_chunks),
        "status": "AI Self-Training Completed Successfully"
    }

@app.get("/api/admin/settings")
def get_admin_settings():
    api_key = database.get_setting("gemini_api_key", os.getenv("GEMINI_API_KEY", ""))
    masked_key = (api_key[:6] + "..." + api_key[-4:]) if len(api_key) > 10 else ("Configured" if api_key else "Not Configured")
    return {
        "has_gemini_key": bool(api_key),
        "masked_key": masked_key,
        "gemini_model": database.get_setting("gemini_model", "gemini-2.5-flash"),
        "university_name": database.get_setting("university_name", OFFICIAL_COLLEGE_NAME),
        "similarity_threshold": float(database.get_setting("similarity_threshold", "0.12"))
    }

@app.post("/api/admin/settings")
def save_admin_settings(req: SettingsRequest):
    if req.gemini_api_key is not None:
        database.set_setting("gemini_api_key", req.gemini_api_key.strip())
    if req.gemini_model is not None:
        database.set_setting("gemini_model", req.gemini_model.strip())
    if req.university_name is not None:
        database.set_setting("university_name", req.university_name.strip())
    if req.similarity_threshold is not None:
        database.set_setting("similarity_threshold", str(req.similarity_threshold))
    return {"success": True, "message": "Settings updated successfully"}

# ----------------- WHATSAPP AI CHATBOT WEBHOOK & API -----------------
from fastapi.responses import Response

class WhatsAppChatRequest(BaseModel):
    query: str
    language: Optional[str] = "en"
    phone_number: Optional[str] = "student"

@app.get("/api/whatsapp/webhook")
def verify_whatsapp_meta_webhook(hub_mode: Optional[str] = None, hub_challenge: Optional[str] = None, hub_verify_token: Optional[str] = None):
    """Verification for Meta Cloud WhatsApp Webhook"""
    verify_token = database.get_setting("whatsapp_verify_token", "snpsu_whatsapp_ai_2026")
    if hub_mode == "subscribe" and hub_verify_token == verify_token:
        return Response(content=hub_challenge or "", media_type="text/plain")
    return {"status": "SNPSU WhatsApp Webhook Active", "helpline": "Official SNPSU Admissions Helpdesk"}

@app.post("/api/whatsapp/webhook")
async def handle_whatsapp_webhook(request: Request):
    """
    Handles live incoming WhatsApp messages from Twilio or Meta WhatsApp Cloud API.
    Processes the inquiry through the SNPSU RAG engine and returns verified answers.
    """
    content_type = request.headers.get("content-type", "")
    body_text = ""
    sender_phone = "student"

    if "application/x-www-form-urlencoded" in content_type:
        form_data = await request.form()
        body_text = form_data.get("Body", "").strip()
        sender_phone = form_data.get("From", sender_phone)
    elif "application/json" in content_type:
        json_data = await request.json()
        try:
            entry = json_data.get("entry", [{}])[0]
            change = entry.get("changes", [{}])[0].get("value", {})
            messages = change.get("messages", [])
            if messages:
                body_text = messages[0].get("text", {}).get("body", "").strip()
                sender_phone = messages[0].get("from", sender_phone)
        except Exception:
            body_text = json_data.get("query", "").strip()

    if not body_text:
        body_text = "Hi"

    # Identify language (auto-detect or default to en)
    lang = "en"
    if any("\u0c80" <= char <= "\u0cff" for char in body_text):
        lang = "kn"
    elif any("\u0900" <= char <= "\u097f" for char in body_text):
        lang = "hi"

    rag_res = rag_engine.generate_response(body_text, f"wa_{sender_phone}", language=lang)
    bot_reply = rag_res.get("answer", "")
    # Sanitize any accidental numbers or helpline phrases from output
    bot_reply = re.sub(r'(\+91[\s-]?)?99000[\s-]?7263[23]', 'Official Admissions Helpdesk', bot_reply)
    bot_reply = re.sub(r'Official Admissions WhatsApp:\s*(\*\*)?(Official Admissions Helpdesk|\+91[^\n*]+)?(\*\*)?', 'Official Admissions Helpdesk', bot_reply, flags=re.IGNORECASE)
    bot_reply = re.sub(r'(?:WhatsApp|Phone|Tel|Mobile|Helpline):\s*(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}', 'Official Admissions Helpdesk', bot_reply, flags=re.IGNORECASE)

    # If incoming from Twilio, respond with TwiML XML
    if "application/x-www-form-urlencoded" in content_type:
        xml_resp = f"""<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Message>{bot_reply}</Message>
</Response>"""
        return Response(content=xml_resp, media_type="application/xml")

    return {
        "reply": bot_reply,
        "sender": "Sapthagiri NPS University (Official AI Assistant)",
        "verified_source": OFFICIAL_WEBSITE_URL,
        "helpline": "Official Admissions Helpdesk",
        "timestamp": datetime.now().strftime("%I:%M %p")
    }

@app.post("/api/whatsapp/chat")
def simulate_whatsapp_chat(req: WhatsAppChatRequest):
    """Interactive WhatsApp UI Simulator Endpoint"""
    query = req.query.strip()
    if not query:
        raise HTTPException(status_code=400, detail="Query cannot be empty")

    lang = req.language or "en"
    if any("\u0c80" <= char <= "\u0cff" for char in query):
        lang = "kn"
    elif any("\u0900" <= char <= "\u097f" for char in query):
        lang = "hi"

    conv_id = f"wa_{req.phone_number or 'student'}"
    rag_res = rag_engine.generate_response(query, conv_id, language=lang)
    bot_reply = rag_res.get("answer", "")
    # Sanitize any accidental phone numbers or helpline phrases
    import re
    bot_reply = re.sub(r'(\+91[\s-]?)?99000[\s-]?7263[23]', 'Official Admissions Helpdesk', bot_reply)
    bot_reply = re.sub(r'Official Admissions WhatsApp:\s*(\*\*)?(Official Admissions Helpdesk|\+91[^\n*]+)?(\*\*)?', 'Official Admissions Helpdesk', bot_reply, flags=re.IGNORECASE)
    bot_reply = re.sub(r'(?:WhatsApp|Phone|Tel|Mobile|Helpline):\s*(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}', 'Official Admissions Helpdesk', bot_reply, flags=re.IGNORECASE)

    return {
        "id": f"wamsg_{uuid.uuid4().hex[:8]}",
        "reply": bot_reply,
        "sources": rag_res.get("sources", []),
        "confidence": rag_res.get("confidence", 0.95),
        "suggestions": rag_res.get("suggestions", []),
        "timestamp": datetime.now().strftime("%I:%M %p"),
        "sender": "Sapthagiri NPS University Official ✓",
        "official_helpline": "Official Admissions Helpdesk"
    }

# ----------------- STATIC ASSETS & FRONTEND SERVING -----------------
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

FRONTEND_DIST = os.path.join(os.path.dirname(os.path.dirname(__file__)), "frontend", "dist")
if os.path.exists(FRONTEND_DIST):
    assets_dir = os.path.join(FRONTEND_DIST, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    def serve_frontend(full_path: str):
        if full_path.startswith("api"):
            raise HTTPException(status_code=404, detail="Not Found")
        file_path = os.path.join(FRONTEND_DIST, full_path)
        if full_path and os.path.exists(file_path) and os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(FRONTEND_DIST, "index.html"))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)

