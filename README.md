# 🎓 SNPSU AI Campus Assistant — Sapthagiri NPS University, Bengaluru

> **A production-quality, commercial-grade AI Campus Assistant for Sapthagiri NPS University (SNPSU), Bengaluru, powered by Retrieval-Augmented Generation (RAG) directly grounded in official website records: [https://snpsu.edu.in/](https://snpsu.edu.in/).**

---

## 🌟 Executive Summary

**SNPSU AI Campus Assistant** is an intelligent university platform built specifically for Sapthagiri NPS University students, prospective applicants, faculty, parents, and visitors. 

Established by the Government of Karnataka under **Karnataka Act No. 17 of 2024** and sponsored by Sri Srinivasa Educational & Charitable Trust (formerly Sapthagiri College of Engineering, est. 2001, and Sapthagiri Institute of Medical Sciences & Research Centre), the university spans multidisciplinary schools in Engineering & Technology, Management Studies, Applied Sciences, and Medicine.

The chatbot provides **verifiable, citation-backed answers** directly extracted and synchronized with official university resources from `https://snpsu.edu.in/`.

---

## 🎨 1. Design & Visual Identity

The interface follows a warm orange/beige aesthetic:

- **Primary Background**: Warm cream `#F8F1E7`
- **Secondary Background**: Soft beige `#EFE3D3`
- **Card Background**: Off-white cream `#FFFCF7` / `#FFFDF9`
- **Primary Accent**: Burnt orange `#D97745`
- **Secondary Accent**: Deep terracotta `#B95F38`
- **Typography Dark**: Deep charcoal `#29241F`
- **Typography Muted**: Muted stone `#81766B`
- **Border**: Warm stone border `#E8DCCD`
- **Typography Hierarchy**:
  - Headings & Editorial Display: *DM Serif Display* & *Playfair Display*
  - Body, Forms & Controls: *Inter* & *Manrope*

---

## 🏛️ 2. Core Modules & Capabilities

### ⚡ Cinematic Landing Page
- **Hero Headline**:
  > *"Your University. One Conversation Away."*
- **Supporting Subtitle**:
  > *"Meet your intelligent campus companion. Explore academic programmes, discover university information, get admission guidance, and find answers to everything about campus life."*
- **Buttons**:
  - `Start Conversation`
  - `Explore University`
- **3D Particle Canvas**: Live interactive particle network with glowing terracotta nodes, delicate connection lines, and cursor-reactive repulsion.
- **Floating Interactive Preview**: Demonstrates verified RAG grounding and instant query launching.
- **9 Comprehensive Landing Sections**:
  1. *Hero Canvas & Live Preview*
  2. *About SNPSU & AI Assistant (RAG Grounding & Zero Hallucination)*
  3. *What Can You Ask? (Interactive filterable inquiry explorer)*
  4. *Schools & Academic Programmes (School of Engineering & Technology, Management with Drucker School collaboration, Applied Sciences, Medicine)*
  5. *Admissions 2026-2027 & Fees (KCET, COMEDK, Quotas, WhatsApp Helpline +91 9900072632)*
  6. *Campus Facilities & Hostels (On-campus hostels, dining, library, Sapthagiri hospital)*
  7. *Examination & Results (Registrar Evaluation Dr. A. M. Nagaraja, 10-Point CGPA Scale, CIE vs SEE)*
  8. *Placements & HRD (₹28 LPA highest offer, Tier-1 recruiters)*
  9. *RAG Architecture Workflow & Final Cinematic CTA*

---

### 💬 Conversational RAG Chatbot Interface
- **Left Sidebar**:
  - SNPSU AI branding with Karnataka Act 17 badge.
  - Searchable conversation history with instant creation, deletion, and persistent SQLite storage.
  - Academic domain shortcuts.
  - **Voice Auto-Read Toggle**: Spoken audio playback of responses via Web SpeechSynthesis.
  - Language switcher (**English**, **ಕನ್ನಡ (Kannada)**, **हिन्दी (Hindi)**).
- **Welcome Experience**:
  - Animated assistant orb with glowing pulse.
  - **Official Welcome Message**:
    > *"Namaskara! Welcome to your SNPSU AI Campus Assistant."*
    > *"How can I help you explore your university today?"*
  - **8 Clickable Suggestion Cards**:
    - 🎓 Explore Engineering Programmes
    - 📚 Admission Requirements
    - 💰 Fee Structure
    - 🏆 Scholarship Information
    - 📅 Examination Updates
    - 👨‍🏫 Faculty & Departments
    - 🏫 Hostel & Campus Facilities
    - 💼 Placement Information
- **Message Area**:
  - Structured Markdown rendering (bold highlights, bullet lists, markdown tables, callout quotes).
  - **Source Verification Badges**: Every answer shows source documents, match confidence percentage, and clickable modal with verbatim indexed excerpts from `https://snpsu.edu.in/`.
  - Audio Listen button (Web SpeechSynthesis).
  - Copy response button with visual confirmation.
  - Regenerate answer button.
  - Helpful / Not Helpful feedback thumbs with celebration confetti on positive rating.
- **Floating Input Bar**:
  - Auto-resizing textarea with `Enter` to send and `Shift + Enter` for new lines.
  - **Speech-to-Text Microphone**: Real-time voice transcription via Web SpeechRecognition API with glowing recording indicator.
  - **PDF Attachment Uploader**: Allows uploading and querying custom PDFs directly from chat.
- **Strict Anti-Hallucination Guard**:
  If the knowledge base cannot verify the answer, it returns:
  > *"I couldn't find verified information about this in the available SNPSU resources. Please contact the university administration for confirmation."*

---

### 🌐 Multilingual Support
Native support across 3 languages:
- **English (EN)**
- **Kannada (ಕನ್ನಡ)**
- **Hindi (हिन्दी)**

---

### 🛡️ Administrative Control & Knowledge Hub
Password-protected portal (`default password: admin123`):
- **Telemetry & Analytics**: Total queries answered, active vector chunks, student satisfaction rate %, query volume by academic domain, and top recurring questions.
- **Knowledge Ingestion Tools**:
  - **Website Crawler**: Live URL scraper using `BeautifulSoup4` to crawl `https://snpsu.edu.in/` pages and index them into vector memory.
  - **PDF Parser**: Extract, section-chunk, and vector-index college handbooks, circulars, and brochures with `pypdf`.
  - **Manual FAQ Publisher**: Publish immediate notices or circulars into vector memory.
  - **Vector Asset Browser**: View and manage all active system and custom indexed chunks.
- **Unanswered Inquiry Queue**:
  - Logs all student questions that didn't meet the similarity confidence threshold.
  - One-click **"Resolve & Index"** modal: Admin types the official answer, which is immediately embedded and saved for future students!
- **AI Model Settings**:
  - Configurable Google Gemini API key and model selection (`gemini-2.5-flash`, `gemini-1.5-flash`, `gemini-1.5-pro`).
  - Dynamic vector similarity threshold slider.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Framer Motion, React-Markdown, Remark-GFM, Canvas-Confetti |
| **Backend** | Python 3.13, FastAPI, Uvicorn, SQLite3, Scikit-Learn (TF-IDF & Cosine Similarity Vector Space) |
| **AI & RAG** | Google Gemini API integration, deterministic grounded semantic synthesis fallback, PyPDF parser, BeautifulSoup4 scraper |
| **Audio/Voice** | Web Speech API (SpeechRecognition + SpeechSynthesis) |
| **Official Source** | Grounded in [https://snpsu.edu.in/](https://snpsu.edu.in/) |

---

## 🚀 Running the Application Locally

### 1. Start Fullstack System (Single Command)
Run `start.bat` on Windows or `start.ps1` in PowerShell:
```powershell
./start.ps1
```
Or start manually:
```bash
# Terminal 1: Backend & Fullstack Production Server
cd backend
python -m uvicorn main:app --host 127.0.0.1 --port 8000

# Terminal 2: (Optional) Frontend Vite Dev Server with HMR
cd frontend
npm run dev
```

- **Fullstack App**: `http://localhost:8000`
- **Vite Dev Server**: `http://localhost:5173`
- **Admin Password**: `admin123`
