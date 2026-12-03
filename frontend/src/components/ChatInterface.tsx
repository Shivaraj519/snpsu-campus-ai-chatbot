import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { 
  Sparkles, 
  Send, 
  Mic, 
  MicOff, 
  Paperclip, 
  Volume2, 
  VolumeX, 
  Copy, 
  Check, 
  ThumbsUp, 
  ThumbsDown, 
  RotateCcw, 
  Plus, 
  Trash2, 
  Search, 
  ExternalLink, 
  FileText, 
  X, 
  Menu, 
  Shield, 
  ChevronRight,
  GraduationCap,
  BookOpen,
  DollarSign,
  Building2,
  Calendar,
  Award,
  Users,
  Clock,
  ArrowRight,
  Compass,
  MessageCircle,
  Brain,
  Globe,
  ChevronDown,
  KeyRound
} from 'lucide-react';
import confetti from 'canvas-confetti';
import type { ChatMessage, Conversation, SourceCitation } from '../types';
import { 
  fetchConversations, 
  createNewConversation, 
  fetchConversationMessages, 
  deleteConversationApi, 
  sendChatMessage, 
  sendFeedback,
  uploadPdfDocument,
  getStoredGeminiKey,
  setStoredGeminiKey
} from '../api';
import { generateAutonomousClientResponse } from '../clientRAG';
import { sanitizeText } from '../utils/sanitizer';

interface ChatInterfaceProps {
  initialQuery?: string;
  onNavigateHome: () => void;
  onNavigateAdmin: () => void;
  onNavigateStudio?: () => void;
  onOpenWhatsApp?: (topic?: string) => void;
  language: string;
  onLanguageChange: (lang: string) => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  initialQuery,
  onNavigateHome,
  onNavigateAdmin,
  onNavigateStudio,
  onOpenWhatsApp,
  language,
  onLanguageChange
}) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputQuery, setInputQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [searchFilter, setSearchFilter] = useState<string>('');
  
  // UI states
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeSourceModal, setActiveSourceModal] = useState<SourceCitation | null>(null);
  const [isVoiceActive, setIsVoiceActive] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [voicePlaybackEnabled, setVoicePlaybackEnabled] = useState<boolean>(false);
  const [uploadLoading, setUploadLoading] = useState<boolean>(false);
  const [expandedThinkingId, setExpandedThinkingId] = useState<string | null>(null);
  const [isAiBrainModalOpen, setIsAiBrainModalOpen] = useState<boolean>(false);
  const [geminiKeyInput, setGeminiKeyInput] = useState<string>(() => getStoredGeminiKey());
  const [hasClientKey, setHasClientKey] = useState<boolean>(() => Boolean(getStoredGeminiKey()));

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  // Initialize Speech Recognition if supported
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = language === 'kn' ? 'kn-IN' : language === 'hi' ? 'hi-IN' : 'en-US';

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputQuery(prev => (prev ? prev + ' ' : '') + transcript);
        setIsVoiceActive(false);
      };

      recognition.onerror = () => {
        setIsVoiceActive(false);
      };

      recognition.onend = () => {
        setIsVoiceActive(false);
      };

      recognitionRef.current = recognition;
    }
  }, [language]);

  // Load conversations on mount
  useEffect(() => {
    loadConversations();
  }, []);

  const loadConversations = async () => {
    try {
      const list = await fetchConversations();
      setConversations(list);
      if (list.length > 0) {
        selectConversation(list[0].id);
      } else {
        startNewChat();
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (initialQuery && initialQuery.trim()) {
      startNewChat(initialQuery.trim());
    }
  }, [initialQuery]);

  const startNewChat = async (promptToSend?: string) => {
    try {
      const newConv = await createNewConversation(promptToSend ? promptToSend.slice(0, 30) : 'New Conversation');
      setConversations(prev => [newConv, ...prev.filter(c => c.id !== newConv.id)]);
      setActiveConvId(newConv.id);
      setMessages([]);
      if (promptToSend) {
        handleSendMessage(promptToSend, newConv.id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const selectConversation = async (convId: string) => {
    setActiveConvId(convId);
    setSidebarOpen(false);
    try {
      const msgs = await fetchConversationMessages(convId);
      setMessages(msgs);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteConversation = async (convId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await deleteConversationApi(convId);
      const remaining = conversations.filter(c => c.id !== convId);
      setConversations(remaining);
      if (activeConvId === convId) {
        if (remaining.length > 0) {
          selectConversation(remaining[0].id);
        } else {
          startNewChat();
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSendMessage = async (queryText?: string, convIdToUse?: string) => {
    const text = (queryText || inputQuery).trim();
    if (!text || isLoading) return;

    const targetConvId = convIdToUse || activeConvId;
    if (!targetConvId) return;

    const userMsg: ChatMessage = {
      id: `usr_${Date.now()}`,
      conversation_id: targetConvId,
      sender: 'user',
      content: text,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputQuery('');
    setIsLoading(true);
    const sendStartTime = Date.now();

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    try {
      const data = await sendChatMessage(targetConvId, text, language);

      // Ensure smooth processing visibility of typing dots
      const elapsed = Date.now() - sendStartTime;
      if (elapsed < 650) {
        await new Promise(resolve => setTimeout(resolve, 650 - elapsed));
      }
      
      const sanitizedContent = sanitizeText(data.content || '');

      const assistantMsg: ChatMessage = {
        id: data.id,
        conversation_id: targetConvId,
        sender: 'assistant',
        content: sanitizedContent,
        thinking: data.thinking,
        decision_meta: data.decision_meta,
        sources: data.sources,
        confidence: data.confidence,
        suggestions: data.suggestions,
        timestamp: data.timestamp
      };

      setMessages(prev => [...prev, assistantMsg]);

      if (voicePlaybackEnabled) {
        speakResponse(sanitizedContent);
      }

      const updatedList = await fetchConversations();
      setConversations(updatedList);
    } catch (error: any) {
      console.warn("Chat submission fallback:", error);
      const fallbackResult = await generateAutonomousClientResponse(text, language, messages, getStoredGeminiKey());
      const sanitizedFallback = sanitizeText(fallbackResult.content || '');
      const errMsg: ChatMessage = {
        id: `fb_${Date.now()}`,
        conversation_id: targetConvId,
        sender: 'assistant',
        content: sanitizedFallback,
        thinking: fallbackResult.thinking,
        decision_meta: fallbackResult.decision_meta,
        sources: fallbackResult.sources,
        confidence: fallbackResult.confidence,
        suggestions: fallbackResult.suggestions,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, errMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleTextareaInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputQuery(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 180)}px`;
  };

  const toggleVoiceRecording = () => {
    if (!recognitionRef.current) {
      alert("Speech recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge.");
      return;
    }

    if (isVoiceActive) {
      recognitionRef.current.stop();
      setIsVoiceActive(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsVoiceActive(true);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const speakResponse = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const cleanText = text
      .replace(/[*#_`>]/g, '')
      .replace(/\[.*?\]\(.*?\)/g, '')
      .replace(/https?:\/\/\S+/g, '');

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleFeedback = async (messageId: string, helpful: number) => {
    try {
      await sendFeedback(messageId, helpful);
      setMessages(prev => prev.map(m => m.id === messageId ? { ...m, helpful } : m));
      if (helpful === 1) {
        confetti({
          particleCount: 25,
          spread: 60,
          origin: { y: 0.8 },
          colors: ['#D97745', '#B95F38', '#EFE3D3']
        });
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      alert('Only PDF documents are supported currently.');
      return;
    }

    setUploadLoading(true);
    try {
      await uploadPdfDocument(file, 'Chat Attached Document');
      await handleSendMessage(`I uploaded the university document "${file.name}". Please summarize its key highlights and answer queries based on it.`);
    } catch (err: any) {
      alert(err.message || 'Failed to upload document');
    } finally {
      setUploadLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const filteredConversations = conversations.filter(c => 
    c.title.toLowerCase().includes(searchFilter.toLowerCase())
  );

  // Multilingual suggested question cards
  const welcomeSuggestions = language === 'kn' ? [
    { title: "ಇಂಜಿನಿಯರಿಂಗ್ ವಿಭಾಗಗಳು", desc: "B.Tech in CSE, AI & ML, ಡೇಟಾ ಸೈನ್ಸ್, ECE, EEE", query: "ಸಪ್ತಗಿರಿ ಎನ್‌ಪಿಎಸ್ ವಿಶ್ವವಿದ್ಯಾಲಯದಲ್ಲಿ ಯಾವ ಇಂಜಿನಿಯರಿಂಗ್ ಕೋರ್ಸ್‌ಗಳು ಲಭ್ಯವಿವೆ?", icon: GraduationCap },
    { title: "ಪ್ರವೇಶ ನಿಯಮಗಳು ಮತ್ತು ಅರ್ಹತೆ", desc: "10+2 ಅಂಕಗಳು, KCET & COMEDK ಮಾರ್ಗಗಳು, WhatsApp ಸಹಾಯವಾಣಿ", query: "B.Tech ಪ್ರವೇಶ ಪಡೆಯಲು ಅರ್ಹತಾ ಮಾನದಂಡಗಳು ಮತ್ತು ದಾಖಲೆಗಳು ಯಾವುವು?", icon: BookOpen },
    { title: "ಶುಲ್ಕ ರಚನೆ (Fees)", desc: "KCET, COMEDK ಮತ್ತು ಮ್ಯಾನೇಜ್‌ಮೆಂಟ್ ಕೋಟಾ ಶುಲ್ಕ ಮಾರ್ಗಸೂಚಿಗಳು", query: "ಇಂಜಿನಿಯರಿಂಗ್ ಕೋರ್ಸ್‌ಗಳ ವಾರ್ಷಿಕ ಶುಲ್ಕ ರಚನೆ ತಿಳಿಸಿ", icon: DollarSign },
    { title: "ವಿದ್ಯಾರ್ಥಿವೇತನ (SSP)", desc: "ಕರ್ನಾಟಕ ರಾಜ್ಯ ವಿದ್ಯಾರ್ಥಿವೇತನ (SSP) ಮತ್ತು ಟ್ರಸ್ಟ್ ರಿಯಾಯಿತಿಗಳು", query: "ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಯಾವ ವಿದ್ಯಾರ್ಥಿವೇತನಗಳು ಮತ್ತು ಶುಲ್ಕ ರಿಯಾಯಿತಿಗಳು ಲಭ್ಯವಿವೆ?", icon: Award },
    { title: "ಪರೀಕ್ಷಾ ನಿಯಮಾವಳಿಗಳು", desc: "CIE ಆಂತರಿಕ ಮೌಲ್ಯಮಾಪನ, ಸೆಮಿಸ್ಟರ್ ಪರೀಕ್ಷೆಗಳು, 75% ಹಾಜರಾತಿ", query: "ಪರೀಕ್ಷಾ ವ್ಯವಸ್ಥೆ, ಮೌಲ್ಯಮಾಪನ ಮತ್ತು ಹಾಜರಾತಿ ನಿಯಮಗಳು ಯಾವುವು?", icon: Calendar },
    { title: "ಕ್ಯಾಂಪಸ್ ಸ್ಥಳ ಮತ್ತು ವಿಳಾಸ", desc: "#14/5, ಚಿಕ್ಕಸಂದ್ರ, ಹೆಸರಘಟ್ಟ ಮುಖ್ಯ ರಸ್ತೆ, ನಮ್ಮ ಮೆಟ್ರೋ ಸಂಪರ್ಕ", query: "ಕ್ಯಾಂಪಸ್ ಎಲ್ಲಿದೆ ಮತ್ತು ತಲುಪಲು ಮೆಟ್ರೋ/ಬಸ್ ಮಾರ್ಗಗಳು ಯಾವುವು?", icon: Users },
    { title: "ಹಾಸ್ಟೆಲ್ ಮತ್ತು ಸೌಲಭ್ಯಗಳು", desc: "ಹುಡುಗರು/ಹುಡುಗಿಯರ ಹಾಸ್ಟೆಲ್, 4-ಬಾರಿ ಊಟ, ಸಪ್ತಗಿರಿ ಆಸ್ಪತ್ರೆ", query: "ಹಾಸ್ಟೆಲ್ ಕೊಠಡಿಗಳು, ಊಟದ ವ್ಯವಸ್ಥೆ ಮತ್ತು ಕ್ಯಾಂಪಸ್ ಸೌಲಭ್ಯಗಳು ಯಾವುವು?", icon: Building2 },
    { title: "ಪ್ಲೇಸ್‌ಮೆಂಟ್ ಅಂಕಿ-ಅಂಶಗಳು", desc: "₹28 LPA ಗರಿಷ್ಠ ಪ್ಯಾಕೇಜ್, 100+ ಕಂಪನಿಗಳು, HRD ತರಬೇತಿ", query: "ಕ್ಯಾಂಪಸ್ ಪ್ಲೇಸ್‌ಮೆಂಟ್‌ನಲ್ಲಿ ಗರಿಷ್ಠ ಪ್ಯಾಕೇಜ್ ಮತ್ತು ಪ್ರಮುಖ ನೇಮಕಾತಿ ಕಂಪನಿಗಳು ಯಾವುವು?", icon: Clock }
  ] : language === 'hi' ? [
    { title: "इंजीनियरिंग पाठ्यक्रम", desc: "B.Tech in CSE, AI & ML, डेटा साइंस, ECE, EEE", query: "सप्तगिरि एनपीएस विश्वविद्यालय में कौन-कौन से बी.टेक इंजीनियरिंग पाठ्यक्रम हैं?", icon: GraduationCap },
    { title: "प्रवेश नियम और पात्रता", desc: "10+2 अंक, KCET एवं COMEDK कोटा, WhatsApp हेल्पलाइन", query: "B.Tech में प्रवेश के लिए पात्रता और ऑनलाइन प्रक्रिया क्या है?", icon: BookOpen },
    { title: "शुल्क संरचना (Fees)", desc: "KCET, COMEDK और प्रबंधन श्रेणी शुल्क विवरण", query: "इंजीनियरिंग शाखाओं के लिए वार्षिक ट्यूशन फीस कितनी है?", icon: DollarSign },
    { title: "छात्रवृत्ति (SSP)", desc: "कर्नाटक राज्य छात्रवृत्ति (SSP) और ट्रस्ट रियायतें", query: "छात्रों के लिए सरकारी और संस्थानिक छात्रवृत्तियां कौन सी हैं?", icon: Award },
    { title: "परीक्षा और मूल्यांकन", desc: "CIE आंतरिक अंक, सेमेस्टर एंड परीक्षा, 75% उपस्थिति", query: "परीक्षा प्रणाली और न्यूनतम उपस्थिति आवश्यकता क्या है?", icon: Calendar },
    { title: "कैंपस का पता और मार्ग", desc: "#14/5, चिक्कासन्द्रा, हेसरघट्टा मेन रोड, मेट्रो कनेक्टिविटी", query: "विश्वविद्यालय का परिसर कहाँ स्थित है और कैसे पहुंचे?", icon: Users },
    { title: "हॉस्टल एवं भोजन सुविधा", desc: "छात्र/छात्रा हॉस्टल, 4-समय का भोजन, अस्पताल", query: "हॉस्टल की कमरे की व्यवस्था और मेस के नियम क्या हैं?", icon: Building2 },
    { title: "कैंपस प्लेसमेंट", desc: "₹28 LPA उच्चतम पैकेज, 100+ भर्ती कंपनियाँ, HRD सेल", query: "विश्वविद्यालय का प्लेसमेंट रिकॉर्ड और उच्चतम पैकेज क्या रहा है?", icon: Clock }
  ] : [
    { title: "Explore Engineering Programmes", desc: "B.Tech in CSE, AI & ML, Data Science, ECE, EEE", query: "What engineering programmes and B.Tech specializations are offered at SNPSU?", icon: GraduationCap },
    { title: "Admission Requirements", desc: "10+2 marks, KCET & COMEDK pathways, WhatsApp helpline", query: "What are the admission requirements and enrollment steps for B.Tech?", icon: BookOpen },
    { title: "Fee Structure", desc: "KCET, COMEDK, and Management category fee guidelines", query: "What is the annual fee structure for engineering programmes?", icon: DollarSign },
    { title: "Scholarship Information", desc: "Karnataka State Scholarship Portal (SSP), trust aid", query: "What scholarships and fee concessions are available for students?", icon: Award },
    { title: "Examination Updates", desc: "CIE internal assessment, semester exams, Registrar Evaluation", query: "What is the examination structure and evaluation system at SNPSU?", icon: Calendar },
    { title: "Faculty & Departments", desc: "School of Engineering, Management, Science, Medicine", query: "Who are the key university officers and department heads?", icon: Users },
    { title: "Hostel & Campus Facilities", desc: "Boys/Girls hostels, 4-meal mess, library, hospital", query: "What are the hostel room categories and campus facilities available?", icon: Building2 },
    { title: "Placement Information", desc: "₹28 LPA highest package, HRD training, recruiting MNCs", query: "What are the placement statistics and top recruiting companies at SNPSU?", icon: Clock }
  ];

  return (
    <div className="relative w-full h-[calc(100vh-80px)] flex bg-[#F8F1E7] overflow-hidden">
      {/* ---------------- LEFT SIDEBAR ---------------- */}
      <aside 
        className={`fixed md:relative z-40 inset-y-0 left-0 w-80 bg-[#FFFDF9] border-r border-[#E8DCCD] flex flex-col justify-between transition-transform duration-300 md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="p-4 space-y-3.5 border-b border-[#E8DCCD]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-serif-display font-bold text-lg text-[#29241F]">
                SNPSU Chats
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-[#EFE3D3] text-[#B95F38] font-bold">
                {conversations.length}
              </span>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="md:hidden p-1.5 rounded-lg text-[#81766B] hover:text-[#29241F] hover:bg-[#EFE3D3]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <button
            onClick={() => startNewChat()}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-[#D97745] to-[#B95F38] text-[#FFFDF9] text-sm font-semibold shadow-md hover:shadow-lg hover:from-[#c86938] hover:to-[#a7522d] transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Conversation</span>
          </button>

          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#81766B]" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-[#F8F1E7] border border-[#E8DCCD] text-[#29241F] placeholder-[#81766B] focus:outline-none focus:border-[#D97745]"
            />
          </div>
        </div>

        {/* Scrollable Conversation List */}
        <div className="flex-1 overflow-y-auto px-2 py-3 space-y-1">
          {filteredConversations.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#81766B]">
              No conversations found.
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const isActive = conv.id === activeConvId;
              return (
                <div
                  key={conv.id}
                  onClick={() => selectConversation(conv.id)}
                  className={`group relative flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium cursor-pointer transition-all ${
                    isActive
                      ? 'bg-[#EFE3D3] text-[#29241F] font-semibold border border-[#E8DCCD]'
                      : 'text-[#81766B] hover:bg-[#F8F1E7] hover:text-[#29241F]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate max-w-[82%]">
                    <Sparkles className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#D97745]' : 'text-[#81766B]'}`} />
                    <span className="truncate">{conv.title}</span>
                  </div>

                  <button
                    onClick={(e) => handleDeleteConversation(conv.id, e)}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-[#81766B] hover:text-red-600 hover:bg-red-50 transition-opacity"
                    title="Delete Chat"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-[#E8DCCD] bg-[#FFFDF9] space-y-3">
          <div className="flex items-center justify-between text-xs font-medium text-[#29241F]">
            <span className="flex items-center gap-1.5 text-[#81766B]">
              {voicePlaybackEnabled ? <Volume2 className="w-4 h-4 text-[#D97745]" /> : <VolumeX className="w-4 h-4" />}
              <span>Voice Auto-Read</span>
            </span>
            <button
              onClick={() => setVoicePlaybackEnabled(!voicePlaybackEnabled)}
              className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                voicePlaybackEnabled ? 'bg-[#D97745]' : 'bg-[#E8DCCD]'
              }`}
            >
              <div className={`w-4 h-4 rounded-full bg-white transition-transform ${voicePlaybackEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
            </button>
          </div>

          {/* AI Continuous Self-Training Active Indicator */}
          <div className="p-3 rounded-2xl bg-[#EFE3D3]/60 border border-[#E8DCCD] space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#29241F] flex items-center gap-1.5 text-[11px]">
                <Sparkles className="w-3.5 h-3.5 text-[#D97745]" />
                <span>AI Self-Training</span>
              </span>
              <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Active
              </span>
            </div>
            <p className="text-[11px] text-[#81766B] leading-relaxed">
              Every student question & helpful feedback (👍) trains and expands the campus AI knowledge model.
            </p>
          </div>

          {onNavigateStudio && (
            <button
              onClick={onNavigateStudio}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#D97745]/15 to-[#B95F38]/10 hover:from-[#D97745]/25 hover:to-[#B95F38]/20 text-[#29241F] text-xs font-semibold border border-[#D97745]/30 transition-all cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#D97745]" />
                <span>Decision Studio (ROI & Cutoffs)</span>
              </span>
              <span className="px-1.5 py-0.2 rounded-md bg-[#D97745] text-white text-[9px] font-bold">
                NEW
              </span>
            </button>
          )}

          {onOpenWhatsApp && (
            <button
              onClick={() => onOpenWhatsApp()}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-semibold border border-emerald-300 transition-all cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-[#25D366]" />
                <span>Virtual WhatsApp AI</span>
              </span>
              <span className="w-2 h-2 rounded-full bg-[#25D366] animate-pulse" />
            </button>
          )}

          <button
            onClick={onNavigateAdmin}
            className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#EFE3D3]/70 hover:bg-[#EFE3D3] text-[#29241F] text-xs font-semibold border border-[#E8DCCD] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Shield className="w-3.5 h-3.5 text-[#B95F38]" />
              <span>Admin Knowledge Hub</span>
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-[#81766B]" />
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div 
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/30 z-30 md:hidden backdrop-blur-xs"
        />
      )}

      {/* ---------------- MAIN CHAT CANVAS ---------------- */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        <div className="h-14 px-4 sm:px-6 flex items-center justify-between border-b border-[#E8DCCD] bg-[#FFFDF9]/90 backdrop-blur-sm z-10">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-xl bg-[#EFE3D3] text-[#29241F]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <h2 className="text-sm font-bold text-[#29241F] truncate max-w-xs sm:max-w-md">
                {conversations.find(c => c.id === activeConvId)?.title || "SNPSU Campus AI Assistant"}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* AI Brain / Live Google Search Config Button */}
            <button
              onClick={() => setIsAiBrainModalOpen(true)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                hasClientKey
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-[#EFE3D3] text-[#B95F38] border-[#E8DCCD] hover:border-[#D97745]'
              }`}
              title="Configure AI Brain & Live Internet Search"
            >
              <Brain className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{hasClientKey ? 'AI Brain Active' : 'AI Brain'}</span>
              <span className={`w-1.5 h-1.5 rounded-full ${hasClientKey ? 'bg-emerald-500 animate-pulse' : 'bg-[#D97745]'}`} />
            </button>

            {/* Direct Language Switcher Inside Chat Header */}
            <div className="flex items-center bg-[#EFE3D3] rounded-xl border border-[#E8DCCD] p-1 text-xs font-semibold">
              <button
                onClick={() => onLanguageChange('en')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  language === 'en' ? 'bg-[#D97745] text-white shadow-xs' : 'text-[#81766B] hover:text-[#29241F]'
                }`}
                title="Switch to English"
              >
                EN
              </button>
              <button
                onClick={() => onLanguageChange('kn')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  language === 'kn' ? 'bg-[#D97745] text-white shadow-xs' : 'text-[#81766B] hover:text-[#29241F]'
                }`}
                title="ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಿ"
              >
                ಕನ್ನಡ
              </button>
              <button
                onClick={() => onLanguageChange('hi')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  language === 'hi' ? 'bg-[#D97745] text-white shadow-xs' : 'text-[#81766B] hover:text-[#29241F]'
                }`}
                title="हिन्दी में बदलें"
              >
                हिन्दी
              </button>
            </div>

            {isSpeaking && (
              <button
                onClick={stopSpeaking}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D97745]/15 text-[#D97745] text-xs font-semibold animate-pulse"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Speaking...</span>
              </button>
            )}

            <button
              onClick={onNavigateHome}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-[#81766B] hover:text-[#29241F] hover:bg-[#EFE3D3] transition-colors"
            >
              Back to Overview
            </button>
          </div>
        </div>

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6">
          {messages.length === 0 ? (
            /* Welcome Screen matching Section 5 */
            <div className="max-w-4xl mx-auto py-8 space-y-8 animate-fade-in">
              <div className="text-center space-y-4">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#D97745] to-[#B95F38] text-white shadow-xl glow-orange">
                  <Sparkles className="w-8 h-8" />
                </div>
                <h1 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#29241F]">
                  {language === 'kn'
                    ? "ನಮಸ್ಕಾರ! ಸಪ್ತಗಿರಿ ಎನ್‌ಪಿಎಸ್ ವಿಶ್ವವಿದ್ಯಾಲಯದ (SNPSU) AI ಸಹಾಯಕಕ್ಕೆ ಸುಸ್ವಾಗತ."
                    : language === 'hi'
                    ? "नमस्कार! सप्तगिरि एनपीएस विश्वविद्यालय (SNPSU) के AI कैंपस असिस्टेंट में आपका स्वागत है।"
                    : "Namaskara! Welcome to your SNPSU AI Campus Assistant."}
                </h1>
                <p className="text-base text-[#81766B] max-w-xl mx-auto">
                  {language === 'kn'
                    ? "ಇಂದು ನೀವು ವಿಶ್ವವಿದ್ಯಾಲಯದ ಬಗ್ಗೆ ಏನನ್ನು ತಿಳಿಯಲು ಬಯಸುತ್ತೀರಿ? ಇಂಜಿನಿಯರಿಂಗ್ ವಿಭಾಗಗಳು, ಪ್ರವೇಶ 2026-2027, ಶುಲ್ಕ, ಹಾಸ್ಟೆಲ್ ಅಥವಾ ಪ್ಲೇಸ್‌ಮೆಂಟ್‌ಗಳ ಬಗ್ಗೆ ಕೇಳಿ."
                    : language === 'hi'
                    ? "आज आप विश्वविद्यालय के बारे में क्या जानना चाहते हैं? इंजीनियरिंग पाठ्यक्रम, प्रवेश 2026-2027, फीस, हॉस्टल या प्लेसमेंट के बारे में पूछें।"
                    : "How can I help you explore your university today? Explore engineering programmes, admissions, fees, faculty, exams, hostels, or placements."}
                </p>
              </div>

              {/* 8 Clickable Suggestion Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {welcomeSuggestions.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={idx}
                      onClick={() => handleSendMessage(item.query)}
                      className="p-5 rounded-2xl bg-[#FFFDF9] border border-[#E8DCCD] shadow-xs hover:shadow-lg hover:border-[#D97745]/60 hover:-translate-y-1 transition-all duration-300 cursor-pointer group flex flex-col justify-between space-y-3"
                    >
                      <div className="space-y-2">
                        <div className="w-9 h-9 rounded-xl bg-[#EFE3D3] flex items-center justify-center text-[#D97745] group-hover:scale-105 transition-transform">
                          <Icon className="w-5 h-5" />
                        </div>
                        <h4 className="font-serif-display font-bold text-base text-[#29241F] group-hover:text-[#D97745] transition-colors">
                          {item.title}
                        </h4>
                        <p className="text-xs text-[#81766B] leading-relaxed">
                          {item.desc}
                        </p>
                      </div>

                      <div className="pt-2 flex items-center justify-between text-[11px] font-semibold text-[#B95F38]">
                        <span>Ask now</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Active Messages Feed */
            <div className="max-w-4xl mx-auto space-y-6">
              {messages.map((msg) => {
                const isUser = msg.sender === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'} animate-fade-in`}
                  >
                    {isUser ? (
                      <div className="max-w-[85%] sm:max-w-[70%] bg-gradient-to-r from-[#D97745] to-[#B95F38] text-white px-5 py-3.5 rounded-3xl rounded-tr-xs shadow-md">
                        <p className="text-sm font-medium leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                      </div>
                    ) : (
                      <div className="w-full max-w-[92%] sm:max-w-[88%] bg-[#FFFDF9] border border-[#E8DCCD] rounded-3xl rounded-tl-xs p-5 sm:p-7 shadow-xs space-y-4">
                        <div className="flex items-center justify-between border-b border-[#E8DCCD]/70 pb-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-[#D97745] to-[#B95F38] flex items-center justify-center text-white text-xs shadow-xs">
                              <Sparkles className="w-4 h-4" />
                            </div>
                            <div>
                              <span className="text-xs font-bold text-[#29241F]">SNPSU Campus Assistant</span>
                              <span className="text-[10px] text-[#81766B] block">Grounded in snpsu.edu.in</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {msg.decision_meta?.used_web_search && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-50 text-sky-700 border border-sky-200">
                                <Globe className="w-3 h-3" />
                                <span>Live Web</span>
                              </span>
                            )}
                            {msg.confidence !== undefined && msg.confidence > 0 && (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#EFE3D3] text-[#B95F38] border border-[#E8DCCD]">
                                {Math.round(msg.confidence * 100)}% Verified
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Collapsible AI Thinking & Decision-Making Process */}
                        {(msg.thinking || msg.decision_meta) && (
                          <div className="rounded-2xl bg-[#F8F1E7]/90 border border-[#E8DCCD] overflow-hidden">
                            <button
                              onClick={() => setExpandedThinkingId(expandedThinkingId === msg.id ? null : msg.id)}
                              className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold text-[#6E5F52] hover:bg-[#EFE3D3]/60 transition-colors cursor-pointer"
                            >
                              <span className="flex items-center gap-2">
                                <Brain className="w-3.5 h-3.5 text-[#D97745]" />
                                <span>AI Thinking &amp; Decision Process</span>
                                {msg.decision_meta?.strategy && (
                                  <span className="px-2 py-0.5 rounded-md bg-white/80 border border-[#E8DCCD] text-[10px] text-[#B95F38]">
                                    {msg.decision_meta.strategy}
                                  </span>
                                )}
                              </span>
                              <ChevronDown
                                className={`w-3.5 h-3.5 transition-transform ${
                                  expandedThinkingId === msg.id ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                            {expandedThinkingId === msg.id && (
                              <div className="px-3.5 pb-3 pt-1 border-t border-[#E8DCCD]/70 text-xs text-[#5E5248] prose-warm max-h-60 overflow-y-auto">
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                  {msg.thinking || ''}
                                </ReactMarkdown>
                              </div>
                            )}
                          </div>
                        )}

                        <div className="prose-warm text-sm text-[#29241F]">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {msg.content}
                          </ReactMarkdown>
                        </div>

                        {/* Source Citations */}
                        {msg.sources && msg.sources.length > 0 && (
                          <div className="pt-3 border-t border-[#E8DCCD]/80 space-y-2">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#81766B]">
                              <FileText className="w-3.5 h-3.5 text-[#D97745]" />
                              <span>Official SNPSU Sources ({msg.sources.length}):</span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {msg.sources.map((src, sIdx) => (
                                <button
                                  key={sIdx}
                                  onClick={() => setActiveSourceModal(src)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F8F1E7] border border-[#E8DCCD] text-xs font-medium text-[#29241F] hover:bg-[#EFE3D3] hover:border-[#D97745] transition-all cursor-pointer"
                                >
                                  <span className="font-semibold text-[#D97745]">[{sIdx + 1}]</span>
                                  <span className="truncate max-w-[200px]">{src.title}</span>
                                  <ExternalLink className="w-3 h-3 text-[#81766B]" />
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Smart Follow-up Suggestions */}
                        {msg.suggestions && msg.suggestions.length > 0 && (
                          <div className="pt-2 flex flex-wrap gap-1.5 items-center">
                            <span className="text-[11px] font-semibold text-[#81766B] mr-1">Suggested questions:</span>
                            {msg.suggestions.map((s, idx) => (
                              <button
                                key={idx}
                                onClick={() => handleSendMessage(s)}
                                className="px-2.5 py-1 rounded-lg bg-[#EFE3D3]/70 hover:bg-[#EFE3D3] text-[#29241F] border border-[#E8DCCD] text-xs font-medium transition-colors hover:border-[#D97745] cursor-pointer"
                              >
                                {s} &rarr;
                              </button>
                            ))}
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-3 border-t border-[#E8DCCD]/60 text-xs text-[#81766B]">
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => speakResponse(msg.content)}
                              className="p-1.5 rounded-lg hover:bg-[#EFE3D3] hover:text-[#29241F] transition-colors"
                              title="Listen to response"
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => handleCopy(msg.content, msg.id)}
                              className="p-1.5 rounded-lg hover:bg-[#EFE3D3] hover:text-[#29241F] transition-colors"
                              title="Copy response"
                            >
                              {copiedId === msg.id ? (
                                <Check className="w-4 h-4 text-emerald-600" />
                              ) : (
                                <Copy className="w-4 h-4" />
                              )}
                            </button>

                            <button
                              onClick={() => {
                                const lastUserMsg = [...messages].reverse().find(m => m.sender === 'user');
                                if (lastUserMsg) handleSendMessage(lastUserMsg.content);
                              }}
                              className="p-1.5 rounded-lg hover:bg-[#EFE3D3] hover:text-[#29241F] transition-colors"
                              title="Regenerate answer"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-[#81766B]">Helpful?</span>
                            <button
                              onClick={() => handleFeedback(msg.id, 1)}
                              className={`p-1.5 rounded-lg transition-colors ${
                                msg.helpful === 1 ? 'bg-emerald-100 text-emerald-700' : 'hover:bg-[#EFE3D3]'
                              }`}
                            >
                              <ThumbsUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleFeedback(msg.id, 0)}
                              className={`p-1.5 rounded-lg transition-colors ${
                                msg.helpful === 0 ? 'bg-red-100 text-red-700' : 'hover:bg-[#EFE3D3]'
                              }`}
                            >
                              <ThumbsDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex justify-start animate-fade-in">
                  <div className="bg-[#FFFDF9] border border-[#E8DCCD] rounded-2xl p-4 shadow-xs flex items-center gap-3">
                    <div className="w-5 h-5 rounded-md bg-[#D97745] flex items-center justify-center text-white">
                      <Sparkles className="w-3 h-3 animate-spin" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#D97745] animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2 h-2 rounded-full bg-[#D97745] animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2 h-2 rounded-full bg-[#D97745] animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                    <span className="text-xs font-medium text-[#81766B]">Retrieving verified SNPSU records from snpsu.edu.in...</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* ---------------- FLOATING INPUT BAR ---------------- */}
        <div className="p-4 sm:p-6 bg-gradient-to-t from-[#F8F1E7] via-[#F8F1E7]/90 to-transparent">
          <div className="max-w-4xl mx-auto">
            <div className="relative glass-panel rounded-2xl shadow-xl border border-[#E8DCCD] p-2 flex items-end gap-2 focus-within:border-[#D97745] focus-within:ring-2 focus-within:ring-[#D97745]/20 transition-all">
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                accept=".pdf" 
                className="hidden" 
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadLoading}
                className="p-3 rounded-xl text-[#81766B] hover:text-[#29241F] hover:bg-[#EFE3D3] transition-colors cursor-pointer"
                title="Attach PDF Document"
              >
                <Paperclip className="w-5 h-5" />
              </button>

              <textarea
                ref={textareaRef}
                value={inputQuery}
                onChange={handleTextareaInput}
                onKeyDown={handleKeyDown}
                placeholder={
                  isVoiceActive
                    ? "Listening... speak your university question now..."
                    : language === 'kn'
                    ? "SNPSU ಬಗ್ಗೆ ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಇಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ..."
                    : language === 'hi'
                    ? "SNPSU के बारे में अपना प्रश्न यहाँ लिखें..."
                    : "Ask anything about programmes, admissions, fees, hostels, or exams... (Enter to send)"
                }
                rows={1}
                className="flex-1 max-h-44 py-3 px-2 bg-transparent resize-none text-sm text-[#29241F] placeholder-[#81766B] focus:outline-none"
              />

              <button
                type="button"
                onClick={toggleVoiceRecording}
                className={`p-3 rounded-xl transition-all cursor-pointer ${
                  isVoiceActive
                    ? 'bg-red-500 text-white animate-pulse'
                    : 'text-[#81766B] hover:text-[#29241F] hover:bg-[#EFE3D3]'
                }`}
                title="Voice Input (Speech-to-Text)"
              >
                {isVoiceActive ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              <button
                type="button"
                onClick={() => handleSendMessage()}
                disabled={isLoading || !inputQuery.trim()}
                className={`p-3 rounded-xl transition-all cursor-pointer ${
                  inputQuery.trim() && !isLoading
                    ? 'bg-gradient-to-r from-[#D97745] to-[#B95F38] text-white shadow-md hover:scale-105 active:scale-95'
                    : 'bg-[#EFE3D3] text-[#81766B] cursor-not-allowed'
                }`}
                title="Send Message"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center justify-between px-2 pt-2 text-[11px] text-[#81766B]">
              <span>Press <strong>Enter</strong> to send, <strong>Shift + Enter</strong> for new line</span>
              <span>Primary Source: <strong>https://snpsu.edu.in/</strong></span>
            </div>
          </div>
        </div>
      </main>

      {/* ---------------- SOURCE MODAL ---------------- */}
      {activeSourceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-xl bg-[#FFFDF9] rounded-3xl border border-[#E8DCCD] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8DCCD]">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#D97745]" />
                <h3 className="font-serif-display font-bold text-lg text-[#29241F]">
                  Official SNPSU Source Verification
                </h3>
              </div>
              <button
                onClick={() => setActiveSourceModal(null)}
                className="p-1 rounded-lg text-[#81766B] hover:text-[#29241F] hover:bg-[#EFE3D3]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <p className="font-bold text-sm text-[#29241F]">{activeSourceModal.title}</p>
                <p className="text-[#81766B] mt-0.5">Category: {activeSourceModal.category}</p>
              </div>

              <div className="p-4 rounded-xl bg-[#F8F1E7] border border-[#E8DCCD] space-y-2">
                <p className="font-semibold text-[#B95F38] uppercase tracking-wider text-[10px]">
                  Verbatim Indexed Excerpt from snpsu.edu.in:
                </p>
                <p className="text-[#29241F] leading-relaxed italic whitespace-pre-wrap">
                  "{activeSourceModal.snippet}"
                </p>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-[#81766B]">
                  Relevance Score: <strong>{activeSourceModal.score}</strong>
                </span>
                <a
                  href={activeSourceModal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D97745] text-white font-semibold hover:bg-[#c86938] transition-colors"
                >
                  <span>Open Source Link</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- AI BRAIN SETTINGS MODAL ---------------- */}
      {isAiBrainModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-lg bg-[#FFFDF9] rounded-3xl border border-[#E8DCCD] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8DCCD]">
              <div className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-[#D97745]" />
                <h3 className="font-serif-display font-bold text-lg text-[#29241F]">
                  Autonomous AI Brain &amp; Live Internet Search
                </h3>
              </div>
              <button
                onClick={() => setIsAiBrainModalOpen(false)}
                className="p-1 rounded-lg text-[#81766B] hover:text-[#29241F] hover:bg-[#EFE3D3]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-[#5E5248] leading-relaxed">
              <p>
                Connect a <strong>Google Gemini API Key</strong> to give SNPSU CampusAI full autonomous reasoning,
                step-by-step thinking, and <strong>live Google Search Grounding</strong> so it can answer{' '}
                <em>any</em> question about Sapthagiri NPS University from the internet without relying on fixed FAQs.
              </p>

              <div className="space-y-1.5">
                <label className="font-semibold text-[#29241F] flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-[#D97745]" />
                  <span>Gemini API Key (stored locally in your browser)</span>
                </label>
                <input
                  type="password"
                  value={geminiKeyInput}
                  onChange={(e) => setGeminiKeyInput(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E7] border border-[#E8DCCD] text-[#29241F] text-xs focus:outline-none focus:border-[#D97745]"
                />
                <p className="text-[11px] text-[#81766B]">
                  Get a free key from{' '}
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#D97745] underline font-semibold"
                  >
                    Google AI Studio
                  </a>
                  . Your key stays in your browser&apos;s localStorage.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              {hasClientKey && (
                <button
                  onClick={() => {
                    setStoredGeminiKey('');
                    setGeminiKeyInput('');
                    setHasClientKey(false);
                    setIsAiBrainModalOpen(false);
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  Clear Key
                </button>
              )}
              <button
                onClick={() => {
                  setStoredGeminiKey(geminiKeyInput);
                  setHasClientKey(Boolean(geminiKeyInput.trim()));
                  setIsAiBrainModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-[#D97745] text-white text-xs font-semibold hover:bg-[#c86938] transition-colors cursor-pointer"
              >
                Save &amp; Activate AI Brain
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
