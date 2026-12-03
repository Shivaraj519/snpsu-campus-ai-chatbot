import React, { useState } from 'react';
import { 
  Sparkles, 
  ArrowRight, 
  GraduationCap, 
  BookOpen, 
  Building2, 
  Award, 
  Calendar, 
  ShieldCheck, 
  Database, 
  FileCheck, 
  Cpu, 
  Users, 
  MapPin, 
  ChevronRight,
  Search,
  Compass,
  PhoneCall
} from 'lucide-react';
import { ParticleHero } from './ParticleHero';
import { useScrollAnimations } from '../hooks/useScrollAnimations';
import { TextScramble } from './TextScramble';
import { TiltCard } from './TiltCard';
import { MagneticButton } from './MagneticButton';
import { Interactive3DOrb } from './Interactive3DOrb';

interface LandingPageProps {
  onStartChat: (initialQuery?: string) => void;
  onExploreCampus: () => void;
  onOpenStudio?: () => void;
  onOpenWhatsApp?: (topic?: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartChat,
  onExploreCampus,
  onOpenStudio,
  onOpenWhatsApp
}) => {
  useScrollAnimations(true);
  const [activeCategory, setActiveCategory] = useState<'admissions' | 'academics' | 'facilities' | 'placements' | 'exams'>('admissions');

  const sampleQuestions = {
    admissions: [
      { q: "What are the B.Tech admission requirements for CSE and AI & ML?", tag: "Admissions" },
      { q: "What is the fee structure for KCET and COMEDK quotas?", tag: "Fees" },
      { q: "What are the official WhatsApp helpline numbers for admission?", tag: "Helpline" },
      { q: "What documents are required for SSP scholarship concessions?", tag: "Scholarships" }
    ],
    academics: [
      { q: "What programmes are offered by the School of Engineering?", tag: "Engineering" },
      { q: "What is the collaboration with Drucker School of Management?", tag: "Management" },
      { q: "What is the Agnirvas free online internship under AICTE?", tag: "Internships" },
      { q: "What research programmes exist in School of Applied Sciences?", tag: "Science" }
    ],
    facilities: [
      { q: "What are the hostel room sharing options and dining rules?", tag: "Hostels" },
      { q: "What is the curfew time for first-year hostel residents?", tag: "Rules" },
      { q: "What bus routes connect to the Hesaraghatta campus?", tag: "Transit" },
      { q: "What medical facilities are available via Sapthagiri Hospital?", tag: "Healthcare" }
    ],
    placements: [
      { q: "What was the highest salary package offered at SNPSU?", tag: "Statistics" },
      { q: "Which top IT and product companies visit for campus hiring?", tag: "Recruiters" },
      { q: "How does the HRD department conduct placement training?", tag: "Training" },
      { q: "What is the role of the Corporate Relations Cell?", tag: "Corporate" }
    ],
    exams: [
      { q: "How are internal assessments (CIE) and semester exams weighted?", tag: "Evaluation" },
      { q: "Who is the Registrar Evaluation of the university?", tag: "Officers" },
      { q: "What is the minimum attendance mandate for exams?", tag: "Regulations" },
      { q: "Where can students check semester results online?", tag: "Portal" }
    ]
  };

  return (
    <div className="relative w-full overflow-hidden bg-[#F8F1E7]">
      {/* ---------------- 0. TOP SCROLL PROGRESS BAR ---------------- */}
      <div 
        id="scroll-progress-bar" 
        className="fixed top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#D97745] via-[#B95F38] to-[#914324] z-[60] origin-left scale-x-0 pointer-events-none" 
      />

      {/* ---------------- 1. HERO SECTION ---------------- */}
      <section className="hero-section relative min-h-[92vh] flex items-center justify-center pt-8 pb-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
        {/* Background Particle Canvas */}
        <ParticleHero />

        {/* Ambient Warm Gradient Orbs with Parallax */}
        <div className="parallax-orb-top absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[650px] bg-gradient-to-tr from-[#D97745]/15 via-[#B95F38]/10 to-transparent rounded-full blur-3xl pointer-events-none" />
        <div className="parallax-orb-bottom absolute bottom-10 right-10 w-[400px] h-[400px] bg-[#EFE3D3] rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Hero Left Content */}
          <div className="lg:col-span-7 text-left space-y-6">
            {/* Pill Badge */}
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#EFE3D3]/90 border border-[#E8DCCD] shadow-xs backdrop-blur-md">
              <span className="w-2.5 h-2.5 rounded-full bg-[#D97745] animate-pulse" />
              <span className="text-xs sm:text-sm font-semibold tracking-wide text-[#B95F38]">
                Sapthagiri NPS University • Official AI Campus Assistant
              </span>
            </div>

            {/* Main Headline with Staggered Line-by-Line Reveal */}
            <h1 className="font-serif-display text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-[#29241F] leading-[1.08]">
              <span className="reveal-text-mask block overflow-hidden">
                <span className="hero-title-line inline-block">Your University.</span>
              </span>
              <span className="reveal-text-mask block overflow-hidden">
                <span className="hero-title-line inline-block">
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D97745] via-[#B95F38] to-[#914324] italic font-serif-display">
                    One Conversation
                  </span> Away.
                </span>
              </span>
            </h1>

            {/* Supporting Subtitle */}
            <p className="hero-subtitle text-lg sm:text-xl text-[#81766B] max-w-2xl font-normal leading-relaxed">
              Meet your intelligent campus companion. Explore academic programmes, discover university information, get admission guidance, and find answers to everything about campus life.
            </p>

            {/* Magnetic Interactive CTAs */}
            <div className="hero-ctas flex flex-wrap items-center gap-4 pt-2">
              <MagneticButton
                onClick={() => onStartChat()}
                className="flex items-center gap-3 px-8 py-4 rounded-2xl bg-gradient-to-r from-[#D97745] to-[#B95F38] text-[#FFFDF9] font-semibold text-base shadow-xl shadow-[#D97745]/25 hover:shadow-2xl hover:shadow-[#D97745]/35 hover:from-[#c86938] hover:to-[#a7522d] transition-all cursor-pointer border border-white/20"
              >
                <span>Start Conversation</span>
                <ArrowRight className="w-5 h-5" />
              </MagneticButton>

              {onOpenStudio && (
                <MagneticButton
                  onClick={onOpenStudio}
                  className="flex items-center gap-2.5 px-6 py-4 rounded-2xl bg-gradient-to-r from-[#FFFDF9] to-[#EFE3D3] text-[#29241F] font-semibold text-base border border-[#D97745]/40 shadow-sm hover:shadow-md transition-all cursor-pointer group"
                >
                  <Compass className="w-5 h-5 text-[#D97745] group-hover:rotate-45 transition-transform" />
                  <span>Decision Studio</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-[#D97745] text-white text-[10px] font-bold">NEW</span>
                </MagneticButton>
              )}

              <MagneticButton
                onClick={() => {
                  const elem = document.getElementById('explore-section');
                  elem?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="flex items-center gap-2.5 px-6 py-4 rounded-2xl bg-[#FFFDF9] text-[#29241F] font-semibold text-base border border-[#E8DCCD] shadow-xs hover:bg-[#EFE3D3]/60 transition-all cursor-pointer"
              >
                <span>Explore University</span>
              </MagneticButton>
            </div>

            {/* Trust Highlights with Scramble Decoding Animation */}
            <div className="hero-trust-metrics grid grid-cols-3 gap-6 pt-6 border-t border-[#E8DCCD]/80 max-w-lg">
              <div>
                <p className="text-2xl sm:text-3xl font-bold font-serif-display text-[#29241F]">
                  <TextScramble text="₹28 LPA" />
                </p>
                <p className="text-xs text-[#81766B] font-medium mt-0.5">Highest Package</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-bold font-serif-display text-[#29241F]">
                  <TextScramble text="Act 17" />
                </p>
                <p className="text-xs text-[#81766B] font-medium mt-0.5">Karnataka State Act</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-bold font-serif-display text-[#29241F]">
                  <TextScramble text="100%" />
                </p>
                <p className="text-xs text-[#81766B] font-medium mt-0.5">Grounded in snpsu.edu.in</p>
              </div>
            </div>
          </div>

          {/* Hero Right: 3D Interactive Orb + Floating Chatbot Preview with TiltCard */}
          <div className="lg:col-span-5 relative hero-chat-card space-y-4">
            {/* Interactive 3D Neural Orb */}
            <div className="absolute -top-16 -right-12 pointer-events-none hidden sm:block opacity-75">
              <Interactive3DOrb className="scale-75" />
            </div>

            <div className="absolute -inset-4 bg-gradient-to-tr from-[#D97745]/20 to-[#EFE3D3] rounded-3xl blur-xl opacity-70" />

            <TiltCard maxTilt={10} className="rounded-3xl glass-panel p-6 shadow-2xl border border-[#E8DCCD] space-y-4">
              <div className="flex items-center justify-between pb-4 border-b border-[#E8DCCD]">
                <div className="flex items-center gap-3">
                  <div className="relative w-10 h-10 rounded-full bg-gradient-to-tr from-[#D97745] to-[#B95F38] flex items-center justify-center text-white shadow-md">
                    <Sparkles className="w-5 h-5" />
                    <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-[#29241F]">SNPSU Campus AI</h4>
                    <p className="text-xs text-[#81766B]">Grounded in snpsu.edu.in</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#EFE3D3] text-[#B95F38] border border-[#E8DCCD]">
                  Live Preview
                </span>
              </div>

              {/* Chat Messages Mock */}
              <div className="space-y-3.5 py-2">
                <div className="flex justify-end">
                  <div className="max-w-[85%] bg-gradient-to-r from-[#D97745] to-[#B95F38] text-white p-3.5 rounded-2xl rounded-tr-xs text-sm shadow-sm">
                    <p className="font-medium">What are the admission requirements for B.Tech in CSE?</p>
                  </div>
                </div>

                <div className="flex justify-start">
                  <div className="max-w-[95%] bg-[#FFFDF9] text-[#29241F] p-4 rounded-2xl rounded-tl-xs text-sm border border-[#E8DCCD] shadow-xs space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#D97745]">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Official Admissions Office</span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#29241F]">
                      Here is the verified admission criteria for B.Tech at Sapthagiri NPS University:
                    </p>
                    <ul className="text-xs space-y-1 text-[#81766B] list-disc pl-4">
                      <li><strong>Eligibility</strong>: Passed 10+2 / 2nd PUC with Physics & Mathematics (Min 45% aggregate; 40% for SC/ST/OBC).</li>
                      <li><strong>Gateways</strong>: KCET, COMEDK UGET, or Direct University Merit Quota.</li>
                      <li><strong>Admissions Desk</strong>: Ground Floor, Administrative Block & Online Portal.</li>
                    </ul>

                    <div className="pt-2 flex items-center justify-between border-t border-[#E8DCCD]/60 text-[11px]">
                      <span className="text-[#81766B] flex items-center gap-1">
                        <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
                        Source: snpsu.edu.in/admission
                      </span>
                      <span className="text-[#D97745] font-semibold">99% Match</span>
                    </div>
                  </div>
                </div>
              </div>

              <div 
                onClick={() => onStartChat("What are the admission requirements for B.Tech in CSE?")}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-[#EFE3D3]/70 hover:bg-[#EFE3D3] border border-[#E8DCCD] cursor-pointer transition-all text-xs font-medium text-[#29241F] group"
              >
                <span className="flex items-center gap-2">
                  <Search className="w-3.5 h-3.5 text-[#D97745]" />
                  <span>Click to test this query in full assistant</span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#81766B] group-hover:translate-x-1 transition-transform" />
              </div>
            </TiltCard>
          </div>
        </div>
      </section>

      {/* ---------------- 2. ABOUT SNPSU & AI ASSISTANT ---------------- */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 border-t border-[#E8DCCD] bg-[#FFFDF9]">
        <div className="max-w-7xl mx-auto space-y-16">
          <div className="scroll-reveal-header text-center max-w-3xl mx-auto space-y-4">
            <span className="header-tag inline-block text-xs font-bold uppercase tracking-widest text-[#D97745]">
              Sapthagiri NPS University, Bengaluru
            </span>
            <h2 className="header-title font-serif-display text-4xl sm:text-5xl font-bold text-[#29241F]">
              Grounded in Official University Knowledge
            </h2>
            <p className="header-desc text-[#81766B] text-base sm:text-lg leading-relaxed">
              Established by the Government of Karnataka under Act No. 17 of 2024, Sapthagiri NPS University 
              brings over two decades of educational distinction. Our Campus AI assistant answers using 
              verified data extracted directly from <strong>snpsu.edu.in</strong>.
            </p>
          </div>

          <div className="scroll-reveal-grid grid grid-cols-1 md:grid-cols-3 gap-8">
            <TiltCard maxTilt={8} className="p-8 rounded-3xl bg-[#F8F1E7] border border-[#E8DCCD] hover:shadow-xl transition-all duration-300 space-y-4 group">
              <div className="w-14 h-14 rounded-2xl bg-[#EFE3D3] flex items-center justify-center text-[#D97745] group-hover:scale-110 transition-transform">
                <Database className="w-7 h-7" />
              </div>
              <h3 className="font-serif-display text-2xl font-bold text-[#29241F]">
                Verified Source Grounding
              </h3>
              <p className="text-[#81766B] text-sm leading-relaxed">
                Directly indexed from official pages including Admissions, Schools, Examinations, Hostels, 
                and HRD Placements. Zero hallucinated data.
              </p>
            </TiltCard>

            <TiltCard maxTilt={8} className="p-8 rounded-3xl bg-[#F8F1E7] border border-[#E8DCCD] hover:shadow-xl transition-all duration-300 space-y-4 group">
              <div className="w-14 h-14 rounded-2xl bg-[#EFE3D3] flex items-center justify-center text-[#B95F38] group-hover:scale-110 transition-transform">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <h3 className="font-serif-display text-2xl font-bold text-[#29241F]">
                Strict Accuracy Guard
              </h3>
              <p className="text-[#81766B] text-sm leading-relaxed">
                If information cannot be officially confirmed, the AI immediately alerts the student and 
                directs them to the university administration.
              </p>
            </TiltCard>

            <TiltCard maxTilt={8} className="p-8 rounded-3xl bg-[#F8F1E7] border border-[#E8DCCD] hover:shadow-xl transition-all duration-300 space-y-4 group">
              <div className="w-14 h-14 rounded-2xl bg-[#EFE3D3] flex items-center justify-center text-[#D97745] group-hover:scale-110 transition-transform">
                <Users className="w-7 h-7" />
              </div>
              <h3 className="font-serif-display text-2xl font-bold text-[#29241F]">
                Multilingual & Voice Enabled
              </h3>
              <p className="text-[#81766B] text-sm leading-relaxed">
                Interactive communication in English, Kannada (ಕನ್ನಡ), and Hindi (हिन्दी) with microphone speech-to-text and spoken voice readout.
              </p>
            </TiltCard>
          </div>
        </div>
      </section>

      {/* ---------------- 3. WHAT CAN YOU ASK? ---------------- */}
      <section id="explore-section" className="py-24 px-4 sm:px-6 lg:px-8 bg-[#F8F1E7] border-t border-[#E8DCCD]">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="scroll-reveal-header flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3">
              <span className="header-tag inline-block text-xs font-bold uppercase tracking-widest text-[#D97745]">
                Curated Inquiry Showcase
              </span>
              <h2 className="header-title font-serif-display text-4xl sm:text-5xl font-bold text-[#29241F]">
                What Would You Like to Ask?
              </h2>
            </div>
            <p className="header-desc text-[#81766B] text-sm max-w-md">
              Choose an academic area below to preview inquiries our SNPSU AI assistant is trained to resolve with official citations.
            </p>
          </div>

          {/* Category Tabs */}
          <div className="flex flex-wrap gap-2.5 p-1.5 rounded-2xl bg-[#EFE3D3]/80 border border-[#E8DCCD] w-fit">
            {[
              { id: 'admissions', label: 'Admissions & Fees', icon: GraduationCap },
              { id: 'academics', label: 'Schools & Courses', icon: BookOpen },
              { id: 'facilities', label: 'Hostel & Campus', icon: Building2 },
              { id: 'placements', label: 'Placements & HRD', icon: Award },
              { id: 'exams', label: 'Exams & Grading', icon: Calendar }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveCategory(tab.id as any)}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                    activeCategory === tab.id
                      ? 'bg-[#FFFDF9] text-[#29241F] shadow-sm'
                      : 'text-[#81766B] hover:text-[#29241F]'
                  }`}
                >
                  <Icon className="w-4 h-4 text-[#D97745]" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Cards Grid */}
          <div className="scroll-reveal-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {sampleQuestions[activeCategory].map((item, idx) => (
              <TiltCard
                key={idx}
                maxTilt={6}
                onClick={() => onStartChat(item.q)}
                className="p-6 rounded-2xl bg-[#FFFDF9] border border-[#E8DCCD] shadow-xs hover:shadow-xl hover:border-[#D97745]/50 transition-all duration-300 cursor-pointer group flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <span className="inline-block px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-[#EFE3D3] text-[#B95F38]">
                    {item.tag}
                  </span>
                  <p className="font-semibold text-sm sm:text-base text-[#29241F] group-hover:text-[#D97745] transition-colors leading-snug">
                    "{item.q}"
                  </p>
                </div>

                <div className="pt-6 flex items-center justify-between text-xs font-medium text-[#81766B]">
                  <span>Ask Assistant</span>
                  <ArrowRight className="w-4 h-4 text-[#D97745] group-hover:translate-x-1.5 transition-transform" />
                </div>
              </TiltCard>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- 4. SCHOOLS & ACADEMIC PROGRAMMES ---------------- */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 bg-[#FFFDF9] border-t border-[#E8DCCD]">
        <div className="max-w-7xl mx-auto space-y-16">
          <div className="scroll-reveal-header text-center max-w-3xl mx-auto space-y-4">
            <span className="header-tag inline-block text-xs font-bold uppercase tracking-widest text-[#D97745]">
              Multidisciplinary Education
            </span>
            <h2 className="header-title font-serif-display text-4xl sm:text-5xl font-bold text-[#29241F]">
              Academic Schools at SNPSU
            </h2>
            <p className="header-desc text-[#81766B] text-base leading-relaxed">
              Empowering students through innovative engineering curricula, international management partnerships, 
              applied scientific research, and integrated clinical healthcare.
            </p>
          </div>

          <div className="scroll-reveal-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-6 rounded-3xl bg-[#F8F1E7] border border-[#E8DCCD] space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <span className="text-[11px] font-bold text-[#B95F38] uppercase tracking-wider">AICTE Approved</span>
                <h3 className="font-serif-display text-xl font-bold text-[#29241F]">Engineering & Technology</h3>
                <p className="text-xs text-[#81766B] leading-relaxed">
                  B.Tech in CSE, AI & ML, Data Science, Cyber Security, ECE, EEE, Mechanical, and Civil Engineering.
                </p>
              </div>
              <button 
                onClick={() => onStartChat("Tell me about School of Engineering and Technology programmes")}
                className="text-xs font-semibold text-[#D97745] hover:underline text-left pt-2"
              >
                Explore Programmes &rarr;
              </button>
            </div>

            <div className="p-6 rounded-3xl bg-[#F8F1E7] border border-[#E8DCCD] space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <span className="text-[11px] font-bold text-[#B95F38] uppercase tracking-wider">Drucker Collab</span>
                <h3 className="font-serif-display text-xl font-bold text-[#29241F]">Management Studies</h3>
                <p className="text-xs text-[#81766B] leading-relaxed">
                  BBA and MBA in partnership with Drucker School of Management (California). Business Analytics and HR.
                </p>
              </div>
              <button 
                onClick={() => onStartChat("Tell me about School of Management Studies and Drucker collaboration")}
                className="text-xs font-semibold text-[#D97745] hover:underline text-left pt-2"
              >
                Explore Management &rarr;
              </button>
            </div>

            <div className="p-6 rounded-3xl bg-[#F8F1E7] border border-[#E8DCCD] space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <span className="text-[11px] font-bold text-[#B95F38] uppercase tracking-wider">Applied Research</span>
                <h3 className="font-serif-display text-xl font-bold text-[#29241F]">Applied Sciences</h3>
                <p className="text-xs text-[#81766B] leading-relaxed">
                  BCA, B.Sc in Data Science, Biotechnology, MCA, and M.Sc blending science with tech skills.
                </p>
              </div>
              <button 
                onClick={() => onStartChat("Tell me about School of Applied Sciences courses")}
                className="text-xs font-semibold text-[#D97745] hover:underline text-left pt-2"
              >
                Explore Applied Sciences &rarr;
              </button>
            </div>

            <div className="p-6 rounded-3xl bg-[#F8F1E7] border border-[#E8DCCD] space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <span className="text-[11px] font-bold text-[#B95F38] uppercase tracking-wider">SIMS & RC Teaching</span>
                <h3 className="font-serif-display text-xl font-bold text-[#29241F]">Medicine & Health</h3>
                <p className="text-xs text-[#81766B] leading-relaxed">
                  Integrated medical education and allied health training with Sapthagiri Super Specialty Hospital.
                </p>
              </div>
              <button 
                onClick={() => onStartChat("Tell me about School of Medicine and Sapthagiri Hospital")}
                className="text-xs font-semibold text-[#D97745] hover:underline text-left pt-2"
              >
                Explore Medicine &rarr;
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- 5. ADMISSIONS 2026-2027 ---------------- */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 bg-[#F8F1E7] border-t border-[#E8DCCD]">
        <div className="max-w-7xl mx-auto space-y-16">
          <div className="scroll-reveal-header text-center max-w-3xl mx-auto space-y-4">
            <span className="header-tag inline-block text-xs font-bold uppercase tracking-widest text-[#D97745]">
              Official Enrollment Pathway
            </span>
            <h2 className="header-title font-serif-display text-4xl sm:text-5xl font-bold text-[#29241F]">
              Admission 2026-2027 Guidelines
            </h2>
            <p className="header-desc text-[#81766B] text-base leading-relaxed">
              Transparent merit-based admissions across KCET, COMEDK, and University Management quotas.
            </p>
          </div>

          <div className="scroll-reveal-grid grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-8 rounded-3xl bg-[#FFFDF9] border border-[#E8DCCD] space-y-5">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EFE3D3] text-[#B95F38]">
                B.Tech Eligibility
              </span>
              <div className="space-y-1">
                <p className="text-2xl font-bold font-serif-display text-[#29241F]">10+2 / 2nd PUC</p>
                <p className="text-xs text-[#81766B]">Physics & Mathematics compulsory</p>
              </div>
              <ul className="text-xs space-y-2 text-[#81766B] border-t border-[#E8DCCD] pt-4">
                <li>• Minimum 45% aggregate in optional subjects</li>
                <li>• 40% aggregate for SC/ST/OBC Karnataka students</li>
                <li>• Lateral entry for Diploma / B.Sc (45% marks)</li>
              </ul>
            </div>

            <div className="p-8 rounded-3xl bg-[#FFFDF9] border-2 border-[#D97745] shadow-lg space-y-5 relative">
              <div className="absolute -top-3 right-6 px-3 py-0.5 rounded-full bg-[#25D366] text-white text-[11px] font-bold shadow-xs">
                WhatsApp AI Online
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EFE3D3] text-[#B95F38]">
                Admissions Helpdesk
              </span>
              <div className="space-y-1">
                <p className="text-xl font-bold font-serif-display text-[#29241F] flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#25D366]" />
                  <span>Interactive Virtual AI</span>
                </p>
                <p className="text-xs text-[#81766B]">Grounded in official records from snpsu.edu.in</p>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => onOpenWhatsApp && onOpenWhatsApp("What are the admission requirements, eligibility, and fees for 2026-2027?")}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white font-semibold text-xs shadow-md transition-all cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Chat with WhatsApp AI Helpline</span>
                </button>
              </div>

              <ul className="text-xs space-y-2 text-[#81766B] border-t border-[#E8DCCD] pt-4">
                <li>• Email: admissions@snpsu.edu.in</li>
                <li>• Online: admission.snpsu.edu.in</li>
                <li>• Office hours: Mon - Sat, 9 AM to 5 PM</li>
              </ul>
            </div>

            <div className="p-8 rounded-3xl bg-[#FFFDF9] border border-[#E8DCCD] space-y-5">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EFE3D3] text-[#B95F38]">
                SSP Scholarships
              </span>
              <div className="space-y-1">
                <p className="text-2xl font-bold font-serif-display text-[#29241F]">Financial Aid</p>
                <p className="text-xs text-[#81766B]">Post-Matric & Institutional Concessions</p>
              </div>
              <ul className="text-xs space-y-2 text-[#81766B] border-t border-[#E8DCCD] pt-4">
                <li>• Karnataka State Scholarship Portal (SSP)</li>
                <li>• Need-based aid via Sri Srinivasa Trust</li>
                <li>• Merit concessions for top entrance rankers</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- 6. CAMPUS FACILITIES & HOSTELS ---------------- */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 bg-[#FFFDF9] border-t border-[#E8DCCD]">
        <div className="max-w-7xl mx-auto space-y-16">
          <div className="scroll-reveal-header text-center max-w-3xl mx-auto space-y-4">
            <span className="header-tag inline-block text-xs font-bold uppercase tracking-widest text-[#D97745]">
              Campus Living & Amenities
            </span>
            <h2 className="header-title font-serif-display text-4xl sm:text-5xl font-bold text-[#29241F]">
              Hostel, Dining & Infrastructure
            </h2>
            <p className="header-desc text-[#81766B] text-base leading-relaxed">
              Safe on-campus residential accommodation on Hesaraghatta Main Road with 24/7 hospital access, 
              hygienic dining, and modern laboratory centers.
            </p>
          </div>

          <div className="scroll-reveal-grid grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="p-6 rounded-2xl bg-[#F8F1E7] border border-[#E8DCCD] space-y-3">
              <Building2 className="w-8 h-8 text-[#D97745]" />
              <h4 className="font-bold text-lg text-[#29241F]">Hostel & Dining</h4>
              <p className="text-xs text-[#81766B] leading-relaxed">
                Separate Boys and Girls hostels, furnished double/triple sharing rooms, hygienic 4-meal mess, Wi-Fi, and 8:30 PM curfew.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#F8F1E7] border border-[#E8DCCD] space-y-3">
              <BookOpen className="w-8 h-8 text-[#D97745]" />
              <h4 className="font-bold text-lg text-[#29241F]">Central Library</h4>
              <p className="text-xs text-[#81766B] leading-relaxed">
                Extensive collection of technical textbooks, DELNET, IEEE Xplore digital journals, and silent reference reading halls.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#F8F1E7] border border-[#E8DCCD] space-y-3">
              <MapPin className="w-8 h-8 text-[#D97745]" />
              <h4 className="font-bold text-lg text-[#29241F]">Bengaluru Transit</h4>
              <p className="text-xs text-[#81766B] leading-relaxed">
                Dedicated university bus fleet connecting Yeshwanthpur, Rajajinagar, Malleshwaram, Peenya, and Jalahalli.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#F8F1E7] border border-[#E8DCCD] space-y-3">
              <Cpu className="w-8 h-8 text-[#D97745]" />
              <h4 className="font-bold text-lg text-[#29241F]">Hospital on Campus</h4>
              <p className="text-xs text-[#81766B] leading-relaxed">
                Direct integration with Sapthagiri Super Specialty Hospital with 24/7 emergency casualty and on-call physicians.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- 7. PLACEMENTS & HRD ---------------- */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 bg-[#F8F1E7] border-t border-[#E8DCCD]">
        <div className="max-w-7xl mx-auto space-y-16">
          <div className="scroll-reveal-header text-center max-w-3xl mx-auto space-y-4">
            <span className="header-tag inline-block text-xs font-bold uppercase tracking-widest text-[#D97745]">
              Human Resource Development Cell
            </span>
            <h2 className="header-title font-serif-display text-4xl sm:text-5xl font-bold text-[#29241F]">
              Campus Placements & Corporate Ties
            </h2>
            <p className="header-desc text-[#81766B] text-base leading-relaxed">
              Coordinated by the Department of Human Resource Development (HRD), preparing students 
              through pre-placement bootcamps and recruiting drives.
            </p>
          </div>

          <div className="scroll-reveal-grid grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div className="p-8 rounded-3xl bg-[#FFFDF9] border border-[#E8DCCD]">
              <p className="font-serif-display text-4xl sm:text-5xl font-bold text-[#D97745]">₹28.0</p>
              <p className="text-xs text-[#81766B] font-semibold uppercase tracking-wider mt-1">LPA Highest Offer</p>
              <p className="text-[11px] text-[#B95F38] mt-2">Product & Tech MNCs</p>
            </div>
            <div className="p-8 rounded-3xl bg-[#FFFDF9] border border-[#E8DCCD]">
              <p className="font-serif-display text-4xl sm:text-5xl font-bold text-[#29241F]">₹7.5</p>
              <p className="text-xs text-[#81766B] font-semibold uppercase tracking-wider mt-1">LPA Average Package</p>
              <p className="text-[11px] text-[#81766B] mt-2">Across Tech Branches</p>
            </div>
            <div className="p-8 rounded-3xl bg-[#FFFDF9] border border-[#E8DCCD]">
              <p className="font-serif-display text-4xl sm:text-5xl font-bold text-[#D97745]">100+</p>
              <p className="text-xs text-[#81766B] font-semibold uppercase tracking-wider mt-1">Recruiting MNCs</p>
              <p className="text-[11px] text-[#B95F38] mt-2">Annual Campus Drives</p>
            </div>
            <div className="p-8 rounded-3xl bg-[#FFFDF9] border border-[#E8DCCD]">
              <p className="font-serif-display text-4xl sm:text-5xl font-bold text-[#29241F]">AICTE</p>
              <p className="text-xs text-[#81766B] font-semibold uppercase tracking-wider mt-1">NEAT 5.0 Internships</p>
              <p className="text-[11px] text-[#81766B] mt-2">Agnirvas Partnership</p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- 8. HOW IT WORKS (SCROLL-DRIVEN STORYTELLING) ---------------- */}
      <section className="story-section-trigger py-24 px-4 sm:px-6 lg:px-8 bg-[#FFFDF9] border-t border-[#E8DCCD]">
        <div className="max-w-7xl mx-auto space-y-16">
          <div className="scroll-reveal-header text-center max-w-3xl mx-auto space-y-4">
            <span className="header-tag inline-block text-xs font-bold uppercase tracking-widest text-[#D97745]">
              Retrieval-Augmented Generation
            </span>
            <h2 className="header-title font-serif-display text-4xl sm:text-5xl font-bold text-[#29241F]">
              How the SNPSU Campus RAG Operates
            </h2>
            <p className="header-desc text-[#81766B] text-base leading-relaxed">
              Grounded exclusively in university records from snpsu.edu.in to deliver reliable, citation-backed answers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative">
            <div className="story-step-card p-6 rounded-2xl bg-[#F8F1E7] border border-[#E8DCCD] space-y-3">
              <div className="w-10 h-10 rounded-full bg-[#EFE3D3] flex items-center justify-center text-[#D97745] font-bold text-sm">
                1
              </div>
              <h4 className="font-bold text-base text-[#29241F]">User Question</h4>
              <p className="text-xs text-[#81766B] leading-relaxed">
                Student or applicant asks about courses, eligibility, fees, or hostels in English, Kannada, or Hindi.
              </p>
            </div>

            <div className="story-step-card p-6 rounded-2xl bg-[#F8F1E7] border border-[#E8DCCD] space-y-3">
              <div className="w-10 h-10 rounded-full bg-[#EFE3D3] flex items-center justify-center text-[#D97745] font-bold text-sm">
                2
              </div>
              <h4 className="font-bold text-base text-[#29241F]">Vector Search</h4>
              <p className="text-xs text-[#81766B] leading-relaxed">
                Query converted into embeddings and compared against indexed chunks of official SNPSU pages.
              </p>
            </div>

            <div className="story-step-card p-6 rounded-2xl bg-[#F8F1E7] border border-[#E8DCCD] space-y-3">
              <div className="w-10 h-10 rounded-full bg-[#EFE3D3] flex items-center justify-center text-[#D97745] font-bold text-sm">
                3
              </div>
              <h4 className="font-bold text-base text-[#29241F]">Context Assembly</h4>
              <p className="text-xs text-[#81766B] leading-relaxed">
                Most relevant verified chunks assembled with direct URLs from snpsu.edu.in.
              </p>
            </div>

            <div className="story-step-card p-6 rounded-2xl bg-[#F8F1E7] border border-[#E8DCCD] space-y-3">
              <div className="w-10 h-10 rounded-full bg-[#EFE3D3] flex items-center justify-center text-[#D97745] font-bold text-sm">
                4
              </div>
              <h4 className="font-bold text-base text-[#29241F]">Grounded Answer</h4>
              <p className="text-xs text-[#81766B] leading-relaxed">
                Formatted markdown response returned with match confidence, source URLs, and follow-up prompts.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- 9. FINAL CINEMATIC CTA ---------------- */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-[#29241F] via-[#352c24] to-[#1e1a17] text-white text-center relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#D97745]/20 rounded-full blur-3xl pointer-events-none" />

        <div className="scroll-reveal-header relative z-10 max-w-4xl mx-auto space-y-8">
          <div className="header-tag inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 text-[#EFE3D3] border border-white/15 text-xs font-semibold backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 text-[#D97745]" />
            <span>Always Online • 24/7 Campus Assistance</span>
          </div>

          <h2 className="header-title font-serif-display text-4xl sm:text-6xl font-bold tracking-tight leading-tight">
            Ready to Explore Sapthagiri NPS University?
          </h2>

          <p className="header-desc text-[#EFE3D3]/80 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Get instant answers on B.Tech specializations, admissions, scholarships, hostel life, and placement records.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <MagneticButton
              onClick={() => onStartChat()}
              className="flex items-center gap-3 px-9 py-4 rounded-2xl bg-gradient-to-r from-[#D97745] to-[#B95F38] text-white font-semibold text-base shadow-2xl hover:shadow-[#D97745]/40 transition-all cursor-pointer border border-white/20"
            >
              <span>Launch Campus AI</span>
              <ArrowRight className="w-5 h-5" />
            </MagneticButton>
          </div>
        </div>
      </section>

      {/* ---------------- FOOTER ---------------- */}
      <footer className="py-12 px-4 sm:px-6 lg:px-8 bg-[#201c18] text-[#81766B] text-xs border-t border-white/10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#D97745] flex items-center justify-center text-white font-bold">
              S
            </div>
            <div>
              <p className="font-bold text-[#EFE3D3]">Sapthagiri NPS University (SNPSU)</p>
              <p>#14/5, Chikkasandra, Hesaraghatta Main Road, Bengaluru – 560057, Karnataka, India</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <button
              onClick={() => onOpenWhatsApp && onOpenWhatsApp("What are the official admissions helpline details?")}
              className="hover:text-[#25D366] transition-colors cursor-pointer text-left"
            >
              Admissions WhatsApp AI Helpline
            </button>
            <span>Helpline: admissions@snpsu.edu.in</span>
            <span>Website: snpsu.edu.in</span>
          </div>

          <p>© 2026 Sapthagiri NPS University. All Rights Reserved.</p>
        </div>
      </footer>
    </div>
  );
};
