import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Navbar } from './components/Navbar';
import { LandingPage } from './components/LandingPage';
import { ChatInterface } from './components/ChatInterface';
import { AdminDashboard } from './components/AdminDashboard';
import { DecisionStudio } from './components/DecisionStudio';
import { WhatsAppChatbotModal } from './components/WhatsAppChatbotModal';
import { CustomCursor } from './components/CustomCursor';
import { MessageCircle } from 'lucide-react';

export function App() {
  const [currentTab, setCurrentTab] = useState<'landing' | 'chat' | 'studio' | 'admin'>('landing');
  const [language, setLanguage] = useState<string>('en');
  const [pendingChatQuery, setPendingChatQuery] = useState<string | undefined>(undefined);
  const [isWhatsAppOpen, setIsWhatsAppOpen] = useState<boolean>(false);
  const [whatsAppTopic, setWhatsAppTopic] = useState<string | undefined>(undefined);

  const handleStartChat = (query?: string) => {
    setPendingChatQuery(query);
    setCurrentTab('chat');
  };

  const handleOpenWhatsApp = (topic?: string) => {
    setWhatsAppTopic(topic);
    setIsWhatsAppOpen(true);
  };

  const handleExploreCampus = () => {
    setCurrentTab('landing');
    setTimeout(() => {
      document.getElementById('explore-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  return (
    <div className="min-h-screen bg-[#F8F1E7] text-[#29241F] flex flex-col font-sans selection:bg-[#D97745]/20 selection:text-[#B95F38] relative overflow-x-hidden">
      {/* Next-Gen Interactive Custom Cursor */}
      <CustomCursor />

      {/* Persistent Editorial Header */}
      <Navbar
        currentTab={currentTab}
        onNavigate={(tab) => {
          if (tab !== 'chat') setPendingChatQuery(undefined);
          setCurrentTab(tab);
        }}
        language={language}
        onLanguageChange={setLanguage}
      />

      {/* Main View Router with Cinematic Transitions */}
      <main className="flex-1 w-full relative">
        <AnimatePresence mode="wait">
          {currentTab === 'landing' && (
            <motion.div
              key="landing"
              initial={{ opacity: 0, y: 14, filter: 'blur(5px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="w-full"
            >
              <LandingPage
                onStartChat={handleStartChat}
                onExploreCampus={handleExploreCampus}
                onOpenStudio={() => setCurrentTab('studio')}
                onOpenWhatsApp={handleOpenWhatsApp}
              />
            </motion.div>
          )}

          {currentTab === 'chat' && (
            <motion.div
              key="chat"
              initial={{ opacity: 0, y: 14, filter: 'blur(5px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="w-full"
            >
              <ChatInterface
                initialQuery={pendingChatQuery}
                onNavigateHome={() => setCurrentTab('landing')}
                onNavigateAdmin={() => setCurrentTab('admin')}
                onNavigateStudio={() => setCurrentTab('studio')}
                onOpenWhatsApp={handleOpenWhatsApp}
                language={language}
                onLanguageChange={setLanguage}
              />
            </motion.div>
          )}

          {currentTab === 'studio' && (
            <motion.div
              key="studio"
              initial={{ opacity: 0, y: 14, filter: 'blur(5px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="w-full"
            >
              <DecisionStudio
                onStartChat={handleStartChat}
                onOpenWhatsApp={handleOpenWhatsApp}
                language={language}
              />
            </motion.div>
          )}

          {currentTab === 'admin' && (
            <motion.div
              key="admin"
              initial={{ opacity: 0, y: 14, filter: 'blur(5px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="w-full"
            >
              <AdminDashboard
                onBackToChat={() => setCurrentTab('chat')}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Persistent Floating WhatsApp AI Chatbot Launcher */}
      <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3">
        <button
          onClick={() => handleOpenWhatsApp()}
          className="group flex items-center gap-2.5 px-4 sm:px-5 py-3 sm:py-3.5 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-white font-semibold text-xs sm:text-sm shadow-2xl hover:scale-105 active:scale-95 transition-all cursor-pointer border-2 border-white/90"
          title="Open Official SNPSU WhatsApp AI Chatbot"
        >
          <div className="relative">
            <MessageCircle className="w-5 h-5 fill-white" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-white rounded-full animate-ping" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-200 rounded-full" />
          </div>
          <span className="font-bold tracking-wide">WhatsApp AI Helpline</span>
        </button>
      </div>

      {/* WhatsApp AI Chatbot Modal */}
      <WhatsAppChatbotModal
        isOpen={isWhatsAppOpen}
        onClose={() => setIsWhatsAppOpen(false)}
        language={language}
        initialTopic={whatsAppTopic}
      />
    </div>
  );
}

export default App;
