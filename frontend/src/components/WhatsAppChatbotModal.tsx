import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { 
  X, 
  Send, 
  Phone, 
  Video, 
  MoreVertical, 
  Paperclip, 
  Mic, 
  Smile, 
  CheckCheck, 
  ExternalLink, 
  Volume2, 
  VolumeX, 
  Sparkles,
  ShieldCheck,
  Share2,
  RotateCcw
} from 'lucide-react';
import { generateClientRAGResponse } from '../clientRAG';
import { sanitizeText } from '../utils/sanitizer';

interface WhatsAppChatbotModalProps {
  isOpen: boolean;
  onClose: () => void;
  language?: string;
  initialTopic?: string;
}

interface WAMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  time: string;
}

export const WhatsAppChatbotModal: React.FC<WhatsAppChatbotModalProps> = ({
  isOpen,
  onClose,
  language = 'en',
  initialTopic
}) => {
  const [messages, setMessages] = useState<WAMessage[]>([]);
  const [inputText, setInputText] = useState<string>('');
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const [isSpeakingId, setIsSpeakingId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize with official welcome message
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const welcomeText = language === 'kn'
        ? `*ನಮಸ್ಕಾರ!* ಸಪ್ತಗಿರಿ ಎನ್‌ಪಿಎಸ್ ವಿಶ್ವವಿದ್ಯಾಲಯದ (SNPSU) ಅಧಿಕೃತ WhatsApp AI ಸಹಾಯವಾಣಿಗೆ ಸುಸ್ವಾಗತ 🎓\n\nನಾನು ನಿಮ್ಮ ಅಧಿಕೃತ ಕ್ಯಾಂಪಸ್ ಸಹಾಯಕ. B.Tech ಕೋರ್ಸ್‌ಗಳು, ಪ್ರವೇಶ 2026-2027, ಶುಲ್ಕ, ಹಾಸ್ಟೆಲ್ ಅಥವಾ ಪ್ಲೇಸ್‌ಮೆಂಟ್‌ಗಳ ಬಗ್ಗೆ ಯಾವುದೇ ಪ್ರಶ್ನೆಯನ್ನು ಕೇಳಿ!`
        : language === 'hi'
        ? `*नमस्कार!* सप्तगिरि एनपीएस विश्वविद्यालय (SNPSU) की आधिकारिक WhatsApp AI हेल्पलाइन में आपका स्वागत है 🎓\n\nमैं आपका आधिकारिक कैंपस सहायक हूँ। B.Tech पाठ्यक्रम, प्रवेश 2026-2027, फीस, हॉस्टल या प्लेसमेंट के बारे में कुछ भी पूछें!`
        : `*Namaskara!* Welcome to the Official Sapthagiri NPS University (SNPSU) WhatsApp AI Helpline 🎓\n\nI am your verified campus assistant. Feel free to ask about B.Tech admissions 2026-2027, eligibility, fees, hostels, or placements!`;

      setMessages([
        {
          id: 'welcome',
          sender: 'bot',
          text: welcomeText,
          time: now
        }
      ]);

      if (initialTopic) {
        handleSend(initialTopic);
      }
    }
  }, [isOpen, language, initialTopic]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  if (!isOpen) return null;

  const handleSend = async (queryText?: string) => {
    const text = (queryText || inputText).trim();
    if (!text || isTyping) return;

    const userTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: WAMessage = {
      id: `usr_${Date.now()}`,
      sender: 'user',
      text,
      time: userTime
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);
    const sendStartTime = Date.now();

    try {
      // 1. Try local API if available
      let answerText = '';
      try {
        const res = await fetch('/api/whatsapp/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: text, language })
        });
        if (res.ok) {
          const data = await res.json();
          answerText = data.reply;
        } else {
          throw new Error();
        }
      } catch {
        // Fallback to client-side RAG
        const ragRes = generateClientRAGResponse(text, language);
        answerText = ragRes.content;
      }

      // Sanitize any phone number from output
      answerText = sanitizeText(answerText);

      // Realistic typing indicator duration so user clearly sees typing dots
      const elapsed = Date.now() - sendStartTime;
      if (elapsed < 800) {
        await new Promise(resolve => setTimeout(resolve, 800 - elapsed));
      }

      const botTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setMessages(prev => [
        ...prev,
        {
          id: `bot_${Date.now()}`,
          sender: 'bot',
          text: answerText,
          time: botTime
        }
      ]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          id: `bot_err_${Date.now()}`,
          sender: 'bot',
          text: "I couldn't verify this information directly in SNPSU records. Please visit the official admissions portal at https://admission.snpsu.edu.in/ for verification.",
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const speakText = (text: string, id: string) => {
    if (!('speechSynthesis' in window)) return;
    if (isSpeakingId === id) {
      window.speechSynthesis.cancel();
      setIsSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();

    const clean = text.replace(/[*#_`>]/g, '').replace(/https?:\/\/\S+/g, '');
    const utter = new SpeechSynthesisUtterance(clean);
    utter.rate = 1.0;
    utter.onend = () => setIsSpeakingId(null);
    utter.onerror = () => setIsSpeakingId(null);
    setIsSpeakingId(id);
    window.speechSynthesis.speak(utter);
  };

  const quickPills = [
    { label: "🎓 B.Tech Programmes", query: "What are the B.Tech specializations offered at SNPSU?" },
    { label: "📋 Admission Eligibility", query: "What are the admission requirements for B.Tech CSE?" },
    { label: "💰 KCET & COMEDK Fees", query: "What is the fee structure for KCET and COMEDK quotas?" },
    { label: "🏢 Hostels & Dining", query: "Tell me about the hostel rooms, mess dining, and curfew timings" },
    { label: "💼 ₹28 LPA Placements", query: "What are the highest and average placement packages?" },
    { label: "📍 Campus Location", query: "Where is the campus located and how to reach by metro?" }
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      {/* WhatsApp Modal Window */}
      <div className="w-full max-w-lg h-[650px] max-h-[92vh] bg-[#EFEAE2] rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-[#D1D7DB] relative font-sans">
        
        {/* WhatsApp Top Green Header */}
        <div className="bg-[#075E54] text-white px-4 py-3 flex items-center justify-between shadow-md shrink-0">
          <div className="flex items-center gap-3">
            <button 
              onClick={onClose}
              className="p-1 hover:bg-white/10 rounded-full transition-colors cursor-pointer text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="relative">
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#D97745] to-[#B95F38] border-2 border-white flex items-center justify-center text-white font-bold text-sm shadow-xs">
                S
              </div>
              <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#075E54]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-bold text-sm leading-tight text-white">
                  Sapthagiri NPS University
                </h3>
                <span className="w-3.5 h-3.5 rounded-full bg-[#25D366] text-white flex items-center justify-center text-[9px] font-bold" title="Verified University Account">
                  ✓
                </span>
              </div>
              <p className="text-[11px] text-white/80">
                {isTyping ? 'typing...' : 'Official AI Helpline • online'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                setMessages([
                  {
                    id: `welcome_${Date.now()}`,
                    sender: 'bot',
                    text: language === 'kn'
                      ? "*ನಮಸ್ಕಾರ!* ಸಪ್ತಗಿರಿ ಎನ್‌ಪಿಎಸ್ ವಿಶ್ವವಿದ್ಯಾಲಯದ (SNPSU) ಅಧಿಕೃತ WhatsApp AI ಸಹಾಯವಾಣಿಗೆ ಸುಸ್ವಾಗತ 🎓\n\nನಾನು ನಿಮ್ಮ ಅಧಿಕೃತ ಕ್ಯಾಂಪಸ್ ಸಹಾಯಕ. B.Tech ಕೋರ್ಸ್‌ಗಳು, ಪ್ರವೇಶ 2026-2027, ಶುಲ್ಕ, ಹಾಸ್ಟೆಲ್ ಅಥವಾ ಪ್ಲೇಸ್‌ಮೆಂಟ್‌ಗಳ ಬಗ್ಗೆ ಯಾವುದೇ ಪ್ರಶ್ನೆಯನ್ನು ಕೇಳಿ!"
                      : language === 'hi'
                      ? "*नमस्कार!* सप्तगिरि एनपीएस विश्वविद्यालय (SNPSU) की आधिकारिक WhatsApp AI हेल्पलाइन में आपका स्वागत है 🎓\n\nमैं आपका आधिकारिक कैंपस सहायक हूँ। B.Tech पाठ्यक्रम, प्रवेश 2026-2027, फीस, हॉस्टल या प्लेसमेंट के बारे में कुछ भी पूछें!"
                      : "*Namaskara!* Welcome to the Official Sapthagiri NPS University (SNPSU) WhatsApp AI Helpline 🎓\n\nI am your verified campus assistant. Feel free to ask about B.Tech admissions 2026-2027, eligibility, fees, hostels, or placements!",
                    time: now
                  }
                ]);
              }}
              className="p-1.5 hover:bg-white/10 rounded-full transition-colors text-white cursor-pointer"
              title="Reset Chat"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-white/10 rounded-full transition-colors text-white cursor-pointer"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* WhatsApp Security Encryption Pill */}
        <div className="bg-[#FCF4CB] border border-[#F3E29D] text-[#54656F] text-[10px] text-center py-1.5 px-3 mx-4 mt-2 rounded-lg shadow-xs flex items-center justify-center gap-1.5 shrink-0">
          <ShieldCheck className="w-3.5 h-3.5 text-[#075E54]" />
          <span>Messages are grounded in verified records from <strong>snpsu.edu.in</strong></span>
        </div>

        {/* WhatsApp Chat Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#EFEAE2] bg-opacity-95"
             style={{
               backgroundImage: `radial-gradient(#d4cdc3 1px, transparent 1px)`,
               backgroundSize: '16px 16px'
             }}>
          
          {messages.map((msg) => (
            <div 
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div 
                className={`max-w-[85%] sm:max-w-[80%] rounded-2xl px-3.5 py-2.5 shadow-sm text-xs relative space-y-1.5 ${
                  msg.sender === 'user' 
                    ? 'bg-[#D9FDD3] text-[#111B21] rounded-tr-xs' 
                    : 'bg-[#FFFFFF] text-[#111B21] rounded-tl-xs'
                }`}
              >
                {msg.sender === 'bot' && (
                  <div className="flex items-center justify-between text-[10px] font-semibold text-[#075E54] pb-1 border-b border-[#E8DCCD]/50">
                    <span className="flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-[#D97745]" />
                      <span>SNPSU Official Assistant</span>
                    </span>
                    <button
                      onClick={() => speakText(msg.text, msg.id)}
                      className="p-1 hover:bg-[#EFE3D3] rounded-md transition-colors text-[#54656F] cursor-pointer"
                      title="Listen as Voice Note"
                    >
                      {isSpeakingId === msg.id ? <VolumeX className="w-3.5 h-3.5 text-[#D97745]" /> : <Volume2 className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                )}

                <div className="prose prose-xs max-w-none leading-relaxed text-[#111B21]">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {msg.text}
                  </ReactMarkdown>
                </div>

                <div className="flex items-center justify-end gap-1 text-[10px] text-[#667781] pt-0.5">
                  <span>{msg.time}</span>
                  {msg.sender === 'user' && (
                    <CheckCheck className="w-3.5 h-3.5 text-[#53BDEB]" />
                  )}
                </div>
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="flex items-start animate-fade-in">
              <div className="bg-white rounded-2xl px-4 py-3 shadow-sm rounded-tl-xs flex items-center gap-2.5 border border-[#E9EDEF]">
                <span className="text-[11px] text-[#54656F] font-medium flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#25D366] animate-pulse" />
                  SNPSU AI is typing
                </span>
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#25D366] animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 rounded-full bg-[#25D366] animate-bounce" style={{ animationDelay: '180ms' }} />
                  <span className="w-2 h-2 rounded-full bg-[#25D366] animate-bounce" style={{ animationDelay: '360ms' }} />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Question Chips */}
        <div className="px-3 py-2 bg-[#F0F2F5] border-t border-[#E9EDEF] flex gap-2 overflow-x-auto shrink-0 scrollbar-none">
          {quickPills.map((pill, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(pill.query)}
              className="px-3 py-1.5 rounded-full bg-white text-[#111B21] border border-[#D1D7DB] hover:bg-[#EFE3D3] hover:border-[#25D366] text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer shadow-2xs"
            >
              {pill.label}
            </button>
          ))}
        </div>

        {/* WhatsApp Bottom Input Bar */}
        <div className="p-2.5 bg-[#F0F2F5] border-t border-[#E9EDEF] flex items-center gap-2 shrink-0">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Type a university question..."
            className="flex-1 py-2.5 px-4 rounded-xl bg-white border border-[#D1D7DB] text-xs text-[#111B21] placeholder-[#667781] focus:outline-none focus:border-[#25D366]"
          />

          <button
            onClick={() => handleSend()}
            disabled={!inputText.trim() || isTyping}
            className={`p-2.5 rounded-full transition-all cursor-pointer ${
              inputText.trim() && !isTyping
                ? 'bg-[#25D366] text-white shadow-md hover:bg-[#1EBE5D]'
                : 'bg-[#D1D7DB] text-[#667781] cursor-not-allowed'
            }`}
            title="Send"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>

        {/* Virtual WhatsApp Status Footer */}
        <div className="bg-[#128C7E] text-white py-2 px-4 flex items-center justify-between text-[11px] font-medium shrink-0">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
            <span>Virtual WhatsApp AI • Grounded in snpsu.edu.in</span>
          </span>
          <span className="text-white/80 text-[10px]">
            Official Admissions AI Helpline
          </span>
        </div>
      </div>
    </div>
  );
};
