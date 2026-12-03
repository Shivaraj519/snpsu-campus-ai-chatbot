import sqlite3
import os
import json
from datetime import datetime
from typing import List, Dict, Any, Optional

DB_PATH = os.path.join(os.path.dirname(__file__), "college_chatbot.db")

def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_connection()
    cursor = conn.cursor()
    
    # Conversations table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS conversations (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)
    
    # Messages table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        conversation_id TEXT NOT NULL,
        sender TEXT NOT NULL,
        content TEXT NOT NULL,
        sources TEXT,
        confidence REAL,
        helpful INTEGER DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
    )
    """)
    
    # Knowledge Documents table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS knowledge_docs (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        source_type TEXT NOT NULL,
        source_url TEXT,
        chunk_count INTEGER DEFAULT 0,
        content_length INTEGER DEFAULT 0,
        added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)

    # Knowledge Chunks table (for fast vector & text retrieval)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS knowledge_chunks (
        id TEXT PRIMARY KEY,
        doc_id TEXT NOT NULL,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        category TEXT DEFAULT 'General',
        source_url TEXT,
        metadata TEXT,
        embedding TEXT,
        FOREIGN KEY (doc_id) REFERENCES knowledge_docs(id) ON DELETE CASCADE
    )
    """)

    # Unanswered queries table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS unanswered_queries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        query TEXT NOT NULL,
        asked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        status TEXT DEFAULT 'pending',
        resolved_answer TEXT
    )
    """)

    # Analytics logs table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS analytics_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_type TEXT NOT NULL,
        category TEXT,
        details TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)

    # AI Self-Trained / Reinforced Knowledge table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS learned_knowledge (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        query_pattern TEXT NOT NULL,
        learned_answer TEXT NOT NULL,
        category TEXT DEFAULT 'Reinforced FAQ',
        upvotes INTEGER DEFAULT 1,
        source_url TEXT DEFAULT 'https://snpsu.edu.in/',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_reinforced TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)

    # Admin Settings table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS admin_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
    )
    """)

    conn.commit()
    conn.close()

# Helper DB methods
def get_conversations() -> List[Dict[str, Any]]:
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, title, created_at, updated_at FROM conversations ORDER BY updated_at DESC")
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return rows

def get_conversation_messages(conversation_id: str) -> List[Dict[str, Any]]:
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT id, conversation_id, sender, content, sources, confidence, helpful, created_at 
        FROM messages 
        WHERE conversation_id = ? 
        ORDER BY created_at ASC
    """, (conversation_id,))
    messages = []
    for r in cursor.fetchall():
        item = dict(r)
        if item.get("sources"):
            try:
                item["sources"] = json.loads(item["sources"])
            except Exception:
                item["sources"] = []
        else:
            item["sources"] = []
        messages.append(item)
    conn.close()
    return messages

def create_or_update_conversation(conversation_id: str, title: str):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO conversations (id, title, updated_at) 
        VALUES (?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(id) DO UPDATE SET title = excluded.title, updated_at = CURRENT_TIMESTAMP
    """, (conversation_id, title))
    conn.commit()
    conn.close()

def save_message(msg_id: str, conversation_id: str, sender: str, content: str, sources: Optional[List[Dict[str, Any]]] = None, confidence: float = 1.0):
    conn = get_connection()
    cursor = conn.cursor()
    sources_json = json.dumps(sources) if sources else "[]"
    cursor.execute("""
        INSERT INTO messages (id, conversation_id, sender, content, sources, confidence) 
        VALUES (?, ?, ?, ?, ?, ?)
    """, (msg_id, conversation_id, sender, content, sources_json, confidence))
    cursor.execute("UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?", (conversation_id,))
    conn.commit()
    conn.close()

def delete_conversation(conversation_id: str):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM messages WHERE conversation_id = ?", (conversation_id,))
    cursor.execute("DELETE FROM conversations WHERE id = ?", (conversation_id,))
    conn.commit()
    conn.close()

def log_feedback(message_id: str, helpful: int):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE messages SET helpful = ? WHERE id = ?", (helpful, message_id))
    
    # Self-Training: When a message gets a thumbs up (helpful = 1), find the preceding user query and reinforce it!
    if helpful == 1:
        cursor.execute("SELECT conversation_id, content, sources FROM messages WHERE id = ?", (message_id,))
        row = cursor.fetchone()
        if row:
            conv_id = row["conversation_id"]
            ai_content = row["content"]
            cursor.execute("SELECT content FROM messages WHERE conversation_id = ? AND sender = 'user' ORDER BY created_at DESC LIMIT 1", (conv_id,))
            user_row = cursor.fetchone()
            if user_row:
                q_text = user_row["content"]
                # Save into learned_knowledge
                cursor.execute("""
                    INSERT INTO learned_knowledge (query_pattern, learned_answer, upvotes, last_reinforced)
                    VALUES (?, ?, 1, CURRENT_TIMESTAMP)
                """, (q_text, ai_content))

    conn.commit()
    conn.close()

def get_learned_knowledge() -> List[Dict[str, Any]]:
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, query_pattern, learned_answer, category, upvotes, source_url, created_at FROM learned_knowledge ORDER BY upvotes DESC, last_reinforced DESC")
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return rows

def get_unanswered_queries() -> List[Dict[str, Any]]:
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, query, asked_at, status, resolved_answer FROM unanswered_queries ORDER BY asked_at DESC")
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return rows

def log_unanswered(query: str):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("INSERT INTO unanswered_queries (query) VALUES (?)", (query,))
    conn.commit()
    conn.close()

def log_event(event_type: str, category: str = "", details: str = ""):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("INSERT INTO analytics_events (event_type, category, details) VALUES (?, ?, ?)", (event_type, category, details))
    conn.commit()
    conn.close()

def get_setting(key: str, default: str = "") -> str:
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT value FROM admin_settings WHERE key = ?", (key,))
    row = cursor.fetchone()
    conn.close()
    return row["value"] if row else default

def set_setting(key: str, value: str):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("INSERT INTO admin_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", (key, value))
    conn.commit()
    conn.close()
