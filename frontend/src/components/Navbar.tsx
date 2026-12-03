import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Shield, GraduationCap, MessageSquare, Compass } from 'lucide-react';
import { MagneticButton } from './MagneticButton';

interface NavbarProps {
  currentTab: 'landing' | 'chat' | 'studio' | 'admin';
  onNavigate: (tab: 'landing' | 'chat' | 'studio' | 'admin') => void;
  language: string;
  onLanguageChange: (lang: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onNavigate,
  language,
  onLanguageChange
}) => {
  const navTabs: Array<{ id: 'landing' | 'chat' | 'studio' | 'admin'; label: string; icon?: any; badge?: string }> = [
    { id: 'landing', label: 'Overview' },
    { id: 'chat', label: 'AI Assistant', icon: Sparkles },
    { id: 'studio', label: 'Decision Studio', icon: Compass, badge: 'New' },
    { id: 'admin', label: 'Admin Portal', icon: Shield },
  ];

  return (
    <header id="main-navbar" className="sticky top-0 z-50 w-full glass-panel border-b border-[#E8DCCD] transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Brand / Logo */}
        <div 
          onClick={() => onNavigate('landing')}
          className="flex items-center gap-3.5 cursor-pointer group"
        >
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#D97745] to-[#B95F38] flex items-center justify-center text-[#FFFDF9] shadow-md group-hover:scale-105 transition-transform duration-300">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-serif-display text-xl sm:text-2xl font-bold tracking-tight text-[#29241F]">
                SNPSU <span className="text-[#D97745] font-serif-display italic">CampusAI</span>
              </span>
              <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#EFE3D3] text-[#B95F38] border border-[#E8DCCD]">
                Bengaluru
              </span>
            </div>
            <p className="text-[11px] font-medium text-[#81766B] tracking-wide">
              Sapthagiri NPS University • Official Knowledge Agent
            </p>
          </div>
        </div>

        {/* Center Nav Links with Liquid Sliding Pill */}
        <nav className="hidden md:flex items-center gap-1.5 bg-[#EFE3D3]/60 p-1.5 rounded-2xl border border-[#E8DCCD] relative">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onNavigate(tab.id)}
                className={`relative px-4 py-2 rounded-xl text-sm font-medium transition-colors duration-200 cursor-pointer flex items-center gap-1.5 ${
                  isActive ? 'text-[#29241F] font-semibold' : 'text-[#81766B] hover:text-[#29241F]'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeNavPill"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 bg-[#FFFDF9] rounded-xl shadow-xs border border-[#E8DCCD]/80"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  {Icon && <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#D97745]' : 'text-[#81766B]'}`} />}
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span className="px-1.5 py-0.2 rounded-md bg-[#D97745] text-white text-[9px] font-bold tracking-wider uppercase">
                      {tab.badge}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Right side controls: Language + Action CTA */}
        <div className="flex items-center gap-3">
          {/* Language Selector */}
          <div className="flex items-center bg-[#FFFDF9] rounded-xl border border-[#E8DCCD] p-1 shadow-xs text-xs font-medium">
            <button
              onClick={() => onLanguageChange('en')}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                language === 'en'
                  ? 'bg-[#D97745] text-white font-semibold'
                  : 'text-[#81766B] hover:text-[#29241F]'
              }`}
            >
              EN
            </button>
            <button
              onClick={() => onLanguageChange('kn')}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                language === 'kn'
                  ? 'bg-[#D97745] text-white font-semibold'
                  : 'text-[#81766B] hover:text-[#29241F]'
              }`}
            >
              ಕನ್ನಡ
            </button>
            <button
              onClick={() => onLanguageChange('hi')}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                language === 'hi'
                  ? 'bg-[#D97745] text-white font-semibold'
                  : 'text-[#81766B] hover:text-[#29241F]'
              }`}
            >
              हिन्दी
            </button>
          </div>

          {/* Primary Magnetic CTA */}
          <MagneticButton
            onClick={() => onNavigate('chat')}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D97745] to-[#B95F38] text-[#FFFDF9] text-sm font-semibold shadow-md hover:shadow-lg transition-all cursor-pointer border border-white/20"
          >
            <MessageSquare className="w-4 h-4" />
            <span className="hidden sm:inline">Ask Campus AI</span>
            <span className="sm:hidden">Chat</span>
          </MagneticButton>
        </div>
      </div>
    </header>
  );
};
