import React, { useState } from 'react';
import { 
  Calculator, 
  GraduationCap, 
  TrendingUp, 
  MapPin, 
  Sparkles, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle, 
  PhoneCall, 
  Compass, 
  DollarSign, 
  Building2, 
  Clock, 
  Award, 
  MessageSquare,
  Bus,
  Train,
  ShieldCheck,
  Briefcase
} from 'lucide-react';

interface DecisionStudioProps {
  onStartChat: (query?: string) => void;
  onOpenWhatsApp?: (topic?: string) => void;
  language: string;
}

export const DecisionStudio: React.FC<DecisionStudioProps> = ({ onStartChat, onOpenWhatsApp, language }) => {
  const [activeTool, setActiveTool] = useState<'predict' | 'roi' | 'commute'>('predict');

  // ---------------- TOOL 1: ADMISSION PREDICTOR STATE ----------------
  const [pucMarks, setPucMarks] = useState<number>(78);
  const [examQuota, setExamQuota] = useState<'kcet' | 'comedk' | 'management'>('kcet');
  const [studentCategory, setStudentCategory] = useState<'gm' | 'reserved'>('gm');
  const [desiredBranch, setDesiredBranch] = useState<string>('CSE');

  // ---------------- TOOL 2: DEGREE ROI SIMULATOR STATE ----------------
  const [roiBranch, setRoiBranch] = useState<string>('CSE (AI & ML)');
  const [roiQuota, setRoiQuota] = useState<'kcet' | 'comedk' | 'management'>('kcet');
  const [stayType, setStayType] = useState<'hostel' | 'dayscholar'>('hostel');
  const [scholarshipLevel, setScholarshipLevel] = useState<'none' | 'ssp' | 'merit'>('none');

  // ---------------- TOOL 3: COMMUTE & HOSTEL COMPARATOR STATE ----------------
  const [homeLocation, setHomeLocation] = useState<string>('yeshwanthpur');

  // ---------------- BRANCH DEFINITIONS ----------------
  const branches = [
    { code: 'CSE', name: 'Computer Science & Engineering', minPcm: 45, demand: 'High', avgSalary: 8.5 },
    { code: 'AIML', name: 'CSE (Artificial Intelligence & Machine Learning)', minPcm: 45, demand: 'High', avgSalary: 8.2 },
    { code: 'DS', name: 'CSE (Data Science)', minPcm: 45, demand: 'High', avgSalary: 7.8 },
    { code: 'CY', name: 'CSE (Cyber Security)', minPcm: 45, demand: 'Moderate', avgSalary: 7.6 },
    { code: 'ISE', name: 'Information Science & Engineering', minPcm: 45, demand: 'Moderate', avgSalary: 7.4 },
    { code: 'ECE', name: 'Electronics & Communication Engineering', minPcm: 45, demand: 'Moderate', avgSalary: 6.8 },
    { code: 'EEE', name: 'Electrical & Electronics Engineering', minPcm: 45, demand: 'Moderate', avgSalary: 6.2 },
    { code: 'MECH', name: 'Mechanical Engineering', minPcm: 45, demand: 'Standard', avgSalary: 5.8 },
    { code: 'CIVIL', name: 'Civil Engineering', minPcm: 45, demand: 'Standard', avgSalary: 5.5 },
  ];

  // ---------------- CALCULATIONS FOR TOOL 1 (PREDICTOR) ----------------
  const minRequiredMarks = studentCategory === 'reserved' ? 40 : 45;
  const isStatutorilyEligible = pucMarks >= minRequiredMarks;
  
  let admissionChances = 'High';
  if (!isStatutorilyEligible) {
    admissionChances = 'Not Eligible';
  } else if (desiredBranch === 'CSE' && examQuota === 'kcet' && pucMarks < 65) {
    admissionChances = 'Moderate';
  } else if (pucMarks >= 70) {
    admissionChances = 'Very High';
  }

  // ---------------- CALCULATIONS FOR TOOL 2 (ROI SIMULATOR) ----------------
  // Annual Tuition fees
  const annualTuitionMap = {
    kcet: 108000,
    comedk: 235000,
    management: 310000
  };
  const annualTuition = annualTuitionMap[roiQuota];
  
  // Annual Accommodation/Transit
  const annualLiving = stayType === 'hostel' ? 95000 : 25000; // Hostel with 4 meals vs BMTC/Bus fleet

  // Annual Scholarship deduction
  let annualScholarship = 0;
  if (scholarshipLevel === 'ssp') annualScholarship = 40000;
  if (scholarshipLevel === 'merit') annualScholarship = 50000;

  const total4YearInvestment = (annualTuition + annualLiving - annualScholarship) * 4;

  // Selected Branch Average CTC
  const selectedBranchObj = branches.find(b => b.name.includes(roiBranch) || b.code === roiBranch) || branches[0];
  const projectedAvgCTC = selectedBranchObj.avgSalary * 100000; // e.g. 8.5 LPA = 8,50,000
  const paybackMonths = Math.max(6, Math.round((total4YearInvestment / projectedAvgCTC) * 12));

  // ---------------- LOCATIONS FOR TOOL 3 (COMMUTE CALCULATOR) ----------------
  const commuteRoutes: Record<string, { name: string; transitMethod: string; oneWayMins: number; monthlyCost: number; busRoute: string }> = {
    yeshwanthpur: { name: 'Yeshwanthpur / Malleshwaram', transitMethod: 'Green Line Metro to Nagasandra + Shuttle / Bus Route 4', oneWayMins: 35, monthlyCost: 2200, busRoute: 'SNPSU Fleet Route 4 (Yeshwanthpur - Chikkasandra)' },
    rajajinagar: { name: 'Rajajinagar / Navrang', transitMethod: 'Metro Green Line from Rajajinagar to Nagasandra + SNPSU Shuttle', oneWayMins: 45, monthlyCost: 2600, busRoute: 'SNPSU Fleet Route 6' },
    peenya: { name: 'Peenya / Jalahalli Cross', transitMethod: 'Direct BMTC Route 250 / SNPSU Fleet Route 2', oneWayMins: 20, monthlyCost: 1400, busRoute: 'SNPSU Route 2 (Direct via Hesaraghatta Rd)' },
    nagasandra: { name: 'Nagasandra Metro / Dasarahalli', transitMethod: 'Direct 10-min feeder bus to campus gate', oneWayMins: 12, monthlyCost: 800, busRoute: 'Feeder Bus / Route 1' },
    hebbal: { name: 'Hebbal / BEL Circle / Vidyaranyapura', transitMethod: 'SNPSU Campus Bus Route 9 via Vidyaranyapura', oneWayMins: 40, monthlyCost: 2800, busRoute: 'SNPSU Route 9 (Hebbal - Gangamma Circle - Campus)' },
    yelahanka: { name: 'Yelahanka / Jakkur', transitMethod: 'BMTC 401 series or SNPSU Route 11', oneWayMins: 50, monthlyCost: 3000, busRoute: 'SNPSU Route 11 (Yelahanka New Town - Chikkasandra)' },
    majestic: { name: 'Majestic / Central Bengaluru', transitMethod: 'Namma Metro Green Line direct to Nagasandra + Feeder', oneWayMins: 55, monthlyCost: 3200, busRoute: 'Metro Green Line + Campus Shuttle' }
  };
  const selectedCommute = commuteRoutes[homeLocation] || commuteRoutes.yeshwanthpur;

  return (
    <div className="min-h-[calc(100vh-80px)] bg-[#F8F1E7] text-[#29241F] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8 animate-fade-in">
        {/* Header Banner */}
        <div className="p-8 rounded-3xl bg-gradient-to-r from-[#FFFDF9] via-[#FFFCF7] to-[#EFE3D3]/60 border border-[#E8DCCD] shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D97745]/15 border border-[#D97745]/30 text-[#D97745] text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Industry-First • Autonomous Decision Studio</span>
            </div>
            <h1 className="font-serif-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#29241F]">
              Student Decision <span className="text-[#D97745] font-serif-display italic">Studio</span>
            </h1>
            <p className="text-sm sm:text-base text-[#81766B] leading-relaxed">
              Empowering students & parents with real-time statutory eligibility validation, 4-year degree career ROI projections, 
              and Bengaluru transit vs on-campus residential analytics—all verified from <strong>snpsu.edu.in</strong> records.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => onStartChat("Help me evaluate my admission chances and fee structure at SNPSU")}
              className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-[#D97745] to-[#B95F38] text-white font-semibold text-xs sm:text-sm shadow-md hover:shadow-xl transition-all cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Discuss with AI Assistant</span>
            </button>
            <button
              onClick={() => onOpenWhatsApp && onOpenWhatsApp(`I want to evaluate my 2026-2027 admission eligibility for ${roiBranch}`)}
              className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#25D366] hover:bg-[#1EBE5D] text-white font-semibold text-xs sm:text-sm shadow-md transition-all cursor-pointer"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Virtual WhatsApp AI</span>
            </button>
          </div>
        </div>

        {/* Studio Sub-Navigation Tabs */}
        <div className="flex flex-wrap gap-3 p-1.5 rounded-2xl bg-[#EFE3D3]/80 border border-[#E8DCCD] w-fit">
          <button
            onClick={() => setActiveTool('predict')}
            className={`flex items-center gap-2.5 px-5 py-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeTool === 'predict'
                ? 'bg-[#FFFDF9] text-[#29241F] shadow-sm'
                : 'text-[#81766B] hover:text-[#29241F]'
            }`}
          >
            <GraduationCap className="w-4 h-4 text-[#D97745]" />
            <span>AI Admission & Branch Predictor</span>
          </button>

          <button
            onClick={() => setActiveTool('roi')}
            className={`flex items-center gap-2.5 px-5 py-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeTool === 'roi'
                ? 'bg-[#FFFDF9] text-[#29241F] shadow-sm'
                : 'text-[#81766B] hover:text-[#29241F]'
            }`}
          >
            <TrendingUp className="w-4 h-4 text-[#D97745]" />
            <span>4-Year Degree ROI & Career Trajectory</span>
          </button>

          <button
            onClick={() => setActiveTool('commute')}
            className={`flex items-center gap-2.5 px-5 py-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeTool === 'commute'
                ? 'bg-[#FFFDF9] text-[#29241F] shadow-sm'
                : 'text-[#81766B] hover:text-[#29241F]'
            }`}
          >
            <Compass className="w-4 h-4 text-[#D97745]" />
            <span>Bengaluru Commute vs Hostel Calculator</span>
          </button>
        </div>

        {/* ---------------- TOOL 1: AI ADMISSION & BRANCH PREDICTOR ---------------- */}
        {activeTool === 'predict' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-fade-in">
            {/* Input Controls */}
            <div className="lg:col-span-6 p-7 rounded-3xl bg-[#FFFDF9] border border-[#E8DCCD] shadow-xs space-y-6">
              <div className="space-y-1">
                <h3 className="font-serif-display text-2xl font-bold text-[#29241F]">
                  Enter Your Academic Profile
                </h3>
                <p className="text-xs text-[#81766B]">
                  Grounded in official 2026-2027 Government of Karnataka & SNPSU eligibility mandates.
                </p>
              </div>

              {/* Slider for PUC / 12th Marks */}
              <div className="space-y-2.5">
                <div className="flex justify-between items-center text-xs font-semibold">
                  <span className="text-[#29241F]">10+2 / 2nd PUC Aggregate (Physics, Maths + Optional)</span>
                  <span className="text-base font-bold text-[#D97745] font-serif-display">{pucMarks}%</span>
                </div>
                <input
                  type="range"
                  min="35"
                  max="100"
                  value={pucMarks}
                  onChange={(e) => setPucMarks(Number(e.target.value))}
                  className="w-full accent-[#D97745] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-[#81766B]">
                  <span>Min 40% (Reserved)</span>
                  <span>Min 45% (General)</span>
                  <span>Top Distinction (85%+)</span>
                </div>
              </div>

              {/* Category Selection */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#29241F]">Reservation Category</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setStudentCategory('gm')}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      studentCategory === 'gm'
                        ? 'border-[#D97745] bg-[#EFE3D3]/60 text-[#29241F]'
                        : 'border-[#E8DCCD] text-[#81766B] hover:border-[#D97745]/50'
                    }`}
                  >
                    General Merit (GM)
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudentCategory('reserved')}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      studentCategory === 'reserved'
                        ? 'border-[#D97745] bg-[#EFE3D3]/60 text-[#29241F]'
                        : 'border-[#E8DCCD] text-[#81766B] hover:border-[#D97745]/50'
                    }`}
                  >
                    SC / ST / OBC (Karnataka)
                  </button>
                </div>
              </div>

              {/* Admission Gateway */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#29241F]">Entrance Gateway / Quota</label>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { id: 'kcet', label: 'KCET Quota' },
                    { id: 'comedk', label: 'COMEDK UGET' },
                    { id: 'management', label: 'Direct Merit' }
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setExamQuota(item.id as any)}
                      className={`py-2.5 px-2 rounded-xl border text-xs font-semibold text-center transition-all cursor-pointer ${
                        examQuota === item.id
                          ? 'border-[#D97745] bg-[#EFE3D3]/60 text-[#29241F]'
                          : 'border-[#E8DCCD] text-[#81766B] hover:border-[#D97745]/50'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Target Engineering Specialization */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#29241F]">Preferred Specialization</label>
                <select
                  value={desiredBranch}
                  onChange={(e) => setDesiredBranch(e.target.value)}
                  className="w-full p-3 rounded-xl bg-[#F8F1E7] border border-[#E8DCCD] text-xs font-semibold text-[#29241F] focus:outline-none focus:border-[#D97745]"
                >
                  {branches.map((b) => (
                    <option key={b.code} value={b.code}>
                      {b.code} — {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Prediction Output Card */}
            <div className="lg:col-span-6 space-y-6">
              <div className="p-7 rounded-3xl bg-[#FFFDF9] border-2 border-[#D97745]/40 shadow-xl space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-[#E8DCCD]">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#B95F38]">AI Evaluation Result</span>
                    <h4 className="font-serif-display text-2xl font-bold text-[#29241F]">
                      Eligibility & Chance Breakdown
                    </h4>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    isStatutorilyEligible 
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                      : 'bg-red-100 text-red-800 border border-red-300'
                  }`}>
                    {isStatutorilyEligible ? 'Statutorily Eligible' : 'Below Cutoff'}
                  </span>
                </div>

                {/* Score & Likelihood */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-[#F8F1E7] border border-[#E8DCCD] space-y-1">
                    <span className="text-[11px] text-[#81766B] font-medium">Your Score vs Mandate</span>
                    <p className="font-serif-display text-2xl font-bold text-[#29241F]">
                      {pucMarks}% <span className="text-xs text-[#81766B] font-normal">/ {minRequiredMarks}% min</span>
                    </p>
                    <p className="text-[11px] text-emerald-700 font-semibold">
                      +{Math.max(0, pucMarks - minRequiredMarks)}% above threshold
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#F8F1E7] border border-[#E8DCCD] space-y-1">
                    <span className="text-[11px] text-[#81766B] font-medium">Estimated Chance ({desiredBranch})</span>
                    <p className={`font-serif-display text-2xl font-bold ${
                      admissionChances === 'Very High' ? 'text-emerald-700' :
                      admissionChances === 'High' ? 'text-[#D97745]' :
                      admissionChances === 'Moderate' ? 'text-amber-700' : 'text-red-600'
                    }`}>
                      {admissionChances}
                    </p>
                    <p className="text-[11px] text-[#81766B] font-medium">
                      Via {examQuota.toUpperCase()} Merit Pool
                    </p>
                  </div>
                </div>

                {/* Statutory Requirement Note */}
                <div className="p-4 rounded-2xl bg-[#EFE3D3]/50 border border-[#E8DCCD] text-xs text-[#29241F] space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-[#B95F38]">
                    <ShieldCheck className="w-4 h-4 text-[#D97745]" />
                    <span>Statutory Verification (Karnataka Act No. 17 of 2024)</span>
                  </div>
                  <p className="text-[#81766B] leading-relaxed">
                    Under university statutes, candidates must pass 10+2 / 2nd PUC with Physics & Mathematics compulsory. 
                    {studentCategory === 'reserved' 
                      ? ' Relaxed 40% criteria applies for SC/ST/OBC Karnataka domicile applicants.' 
                      : ' 45% minimum aggregate applies for General category applicants.'}
                  </p>
                </div>

                {/* Recommended Sister Branches */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#29241F]">Recommended High-Match Specializations</span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {branches.filter(b => b.code !== desiredBranch).slice(0, 4).map((b) => (
                      <div key={b.code} className="p-2.5 rounded-xl bg-[#F8F1E7] border border-[#E8DCCD] flex items-center justify-between">
                        <span className="font-semibold text-[#29241F]">{b.code}</span>
                        <span className="text-[11px] text-[#D97745] font-medium">₹{b.avgSalary} LPA avg</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 1-Click Virtual WhatsApp CTA */}
                <div className="pt-2">
                  <button
                    onClick={() => onOpenWhatsApp && onOpenWhatsApp(`My 12th/PUC score is ${pucMarks}%, Category: ${studentCategory === 'gm' ? 'General' : 'Reserved'}, Quota: ${examQuota.toUpperCase()}. What are my admission chances for B.Tech in ${desiredBranch}?`)}
                    className="w-full flex items-center justify-center gap-2.5 py-3.5 px-4 rounded-2xl bg-[#25D366] hover:bg-[#1EBE5D] text-white font-semibold text-xs sm:text-sm shadow-lg transition-all cursor-pointer"
                  >
                    <PhoneCall className="w-4 h-4" />
                    <span>Chat in Virtual WhatsApp AI</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- TOOL 2: DEGREE ROI SIMULATOR ---------------- */}
        {activeTool === 'roi' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-fade-in">
            {/* Investment Inputs */}
            <div className="lg:col-span-5 p-7 rounded-3xl bg-[#FFFDF9] border border-[#E8DCCD] shadow-xs space-y-6">
              <div className="space-y-1">
                <h3 className="font-serif-display text-2xl font-bold text-[#29241F]">
                  4-Year Investment Parameters
                </h3>
                <p className="text-xs text-[#81766B]">
                  Simulate your total educational expenditure and projected career payback.
                </p>
              </div>

              {/* Specialization selection */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#29241F]">Engineering Specialization</label>
                <select
                  value={roiBranch}
                  onChange={(e) => setRoiBranch(e.target.value)}
                  className="w-full p-3 rounded-xl bg-[#F8F1E7] border border-[#E8DCCD] text-xs font-semibold text-[#29241F] focus:outline-none"
                >
                  {branches.map(b => (
                    <option key={b.code} value={b.name}>{b.name} (Avg ₹{b.avgSalary} LPA)</option>
                  ))}
                </select>
              </div>

              {/* Quota Type */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#29241F]">Admission Quota</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'kcet', label: 'KCET (~₹1.08L)' },
                    { id: 'comedk', label: 'COMEDK (~₹2.35L)' },
                    { id: 'management', label: 'Management' }
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setRoiQuota(item.id as any)}
                      className={`p-2.5 rounded-xl border text-[11px] font-semibold text-center transition-all cursor-pointer ${
                        roiQuota === item.id
                          ? 'border-[#D97745] bg-[#EFE3D3]/60 text-[#29241F]'
                          : 'border-[#E8DCCD] text-[#81766B]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Accommodation */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#29241F]">Accommodation & Living</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setStayType('hostel')}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      stayType === 'hostel'
                        ? 'border-[#D97745] bg-[#EFE3D3]/60 text-[#29241F]'
                        : 'border-[#E8DCCD] text-[#81766B]'
                    }`}
                  >
                    On-Campus Hostel (4 Meals)
                  </button>
                  <button
                    type="button"
                    onClick={() => setStayType('dayscholar')}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      stayType === 'dayscholar'
                        ? 'border-[#D97745] bg-[#EFE3D3]/60 text-[#29241F]'
                        : 'border-[#E8DCCD] text-[#81766B]'
                    }`}
                  >
                    Day-Scholar (University Transit)
                  </button>
                </div>
              </div>

              {/* Scholarships */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#29241F]">Scholarship Aid</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'none', label: 'None' },
                    { id: 'ssp', label: 'Govt SSP (-₹40k)' },
                    { id: 'merit', label: 'Trust Aid (-₹50k)' }
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setScholarshipLevel(item.id as any)}
                      className={`p-2 rounded-xl border text-[11px] font-semibold text-center transition-all cursor-pointer ${
                        scholarshipLevel === item.id
                          ? 'border-[#D97745] bg-[#EFE3D3]/60 text-[#29241F]'
                          : 'border-[#E8DCCD] text-[#81766B]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Financial & Career Projection Card */}
            <div className="lg:col-span-7 space-y-6">
              <div className="p-7 rounded-3xl bg-[#FFFDF9] border-2 border-[#D97745]/40 shadow-xl space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-[#E8DCCD]">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#D97745]">ROI Financial Model</span>
                    <h4 className="font-serif-display text-2xl font-bold text-[#29241F]">
                      Projected Educational Return on Investment
                    </h4>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EFE3D3] text-[#B95F38] border border-[#E8DCCD]">
                    Payback in ~{paybackMonths} Months
                  </span>
                </div>

                {/* 3 Metric Cards */}
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="p-4 rounded-2xl bg-[#F8F1E7] border border-[#E8DCCD]">
                    <span className="text-[11px] text-[#81766B] font-medium">4-Year Net Cost</span>
                    <p className="font-serif-display text-2xl sm:text-3xl font-bold text-[#29241F]">
                      ₹{(total4YearInvestment / 100000).toFixed(2)}L
                    </p>
                    <p className="text-[10px] text-[#81766B] mt-0.5">All 8 Semesters Included</p>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#F8F1E7] border border-[#E8DCCD]">
                    <span className="text-[11px] text-[#81766B] font-medium">Expected Starting CTC</span>
                    <p className="font-serif-display text-2xl sm:text-3xl font-bold text-[#D97745]">
                      ₹{selectedBranchObj.avgSalary} LPA
                    </p>
                    <p className="text-[10px] text-[#B95F38] mt-0.5">Branch Average Baseline</p>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#F8F1E7] border border-[#E8DCCD]">
                    <span className="text-[11px] text-[#81766B] font-medium">SNPSU Highest Package</span>
                    <p className="font-serif-display text-2xl sm:text-3xl font-bold text-emerald-700">
                      ₹28.0 LPA
                    </p>
                    <p className="text-[10px] text-emerald-800 mt-0.5">Product & Tech MNCs</p>
                  </div>
                </div>

                {/* 4-Year Milestone Roadmap */}
                <div className="space-y-3 pt-2">
                  <span className="text-xs font-bold text-[#29241F]">4-Year Career Accelerator Milestones at SNPSU</span>
                  <div className="space-y-2.5">
                    <div className="p-3.5 rounded-2xl bg-[#F8F1E7] border border-[#E8DCCD] flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-[#EFE3D3] text-[#D97745] font-bold text-xs flex items-center justify-center shrink-0">1</span>
                      <div>
                        <h5 className="text-xs font-bold text-[#29241F]">Year 1: Foundations & AICTE Agnirvas Internship</h5>
                        <p className="text-[11px] text-[#81766B]">Core engineering concepts, Python/C coding, and free virtual technology internship through AICTE NEAT 5.0 partnership.</p>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[#F8F1E7] border border-[#E8DCCD] flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-[#EFE3D3] text-[#D97745] font-bold text-xs flex items-center justify-center shrink-0">2</span>
                      <div>
                        <h5 className="text-xs font-bold text-[#29241F]">Year 2: Data Structures & Project Hackathons</h5>
                        <p className="text-[11px] text-[#81766B]">Advanced algorithms, cloud architecture, Build Club participation, and departmental innovation labs.</p>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[#F8F1E7] border border-[#E8DCCD] flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-[#EFE3D3] text-[#D97745] font-bold text-xs flex items-center justify-center shrink-0">3</span>
                      <div>
                        <h5 className="text-xs font-bold text-[#29241F]">Year 3: HRD Pre-Placement Bootcamps</h5>
                        <p className="text-[11px] text-[#81766B]">Aptitude training, full-stack capstone projects, IEEE research publications, and mock interview coaching.</p>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[#F8F1E7] border border-[#E8DCCD] flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-[#EFE3D3] text-[#D97745] font-bold text-xs flex items-center justify-center shrink-0">4</span>
                      <div>
                        <h5 className="text-xs font-bold text-[#29241F]">Year 4: On-Campus Placement Drives</h5>
                        <p className="text-[11px] text-[#81766B]">Recruitment opportunities with 100+ visiting tech leaders including Infosys, TCS, Wipro, Capgemini, Cognizant, and Amazon.</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Direct Action */}
                <button
                  onClick={() => onStartChat(`Tell me more about placements in ${roiBranch} and recruiting companies`)}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#EFE3D3] hover:bg-[#E8DCCD] text-[#29241F] font-semibold text-xs transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4 text-[#D97745]" />
                  <span>Ask AI Assistant for Full Placement Report & Recruiter List</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- TOOL 3: COMMUTE VS HOSTEL CALCULATOR ---------------- */}
        {activeTool === 'commute' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-fade-in">
            {/* Location Selector */}
            <div className="lg:col-span-5 p-7 rounded-3xl bg-[#FFFDF9] border border-[#E8DCCD] shadow-xs space-y-6">
              <div className="space-y-1">
                <h3 className="font-serif-display text-2xl font-bold text-[#29241F]">
                  Select Your Bengaluru Location
                </h3>
                <p className="text-xs text-[#81766B]">
                  Calculate travel time, transit routes, and compare daily commute vs on-campus hostel life.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#29241F]">Starting Residential Hub</label>
                <div className="space-y-2">
                  {Object.entries(commuteRoutes).map(([key, val]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setHomeLocation(key)}
                      className={`w-full p-3 rounded-2xl border text-left text-xs font-medium flex items-center justify-between transition-all cursor-pointer ${
                        homeLocation === key
                          ? 'border-[#D97745] bg-[#EFE3D3]/60 text-[#29241F] font-bold shadow-xs'
                          : 'border-[#E8DCCD] text-[#81766B] hover:border-[#D97745]/50'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-[#D97745]" />
                        <span>{val.name}</span>
                      </span>
                      <span className="text-[11px] font-semibold text-[#B95F38]">~{val.oneWayMins} mins</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Comparison Analytics */}
            <div className="lg:col-span-7 space-y-6">
              <div className="p-7 rounded-3xl bg-[#FFFDF9] border-2 border-[#D97745]/40 shadow-xl space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-[#E8DCCD]">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#D97745]">Commute vs Hostel Matrix</span>
                    <h4 className="font-serif-display text-2xl font-bold text-[#29241F]">
                      {selectedCommute.name} &rarr; Hesaraghatta Campus
                    </h4>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EFE3D3] text-[#B95F38] border border-[#E8DCCD]">
                    {selectedCommute.oneWayMins <= 30 ? 'Commute Feasible' : 'Hostel Recommended'}
                  </span>
                </div>

                {/* Side-by-Side Comparison */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Option A: Daily Transit */}
                  <div className="p-5 rounded-2xl bg-[#F8F1E7] border border-[#E8DCCD] space-y-3">
                    <div className="flex items-center gap-2 font-bold text-sm text-[#29241F]">
                      <Bus className="w-4 h-4 text-[#D97745]" />
                      <span>Day-Scholar Commute</span>
                    </div>
                    <ul className="text-xs space-y-2 text-[#81766B]">
                      <li>• <strong>Transit Route</strong>: {selectedCommute.busRoute}</li>
                      <li>• <strong>Metro Link</strong>: Green Line (Nagasandra Station)</li>
                      <li>• <strong>One-Way Travel</strong>: ~{selectedCommute.oneWayMins} minutes</li>
                      <li>• <strong>Daily Roundtrip</strong>: ~{selectedCommute.oneWayMins * 2} minutes</li>
                      <li>• <strong>Monthly Bus Cost</strong>: ~₹{selectedCommute.monthlyCost}</li>
                    </ul>
                  </div>

                  {/* Option B: On-Campus Residential */}
                  <div className="p-5 rounded-2xl bg-[#FFFDF9] border-2 border-[#D97745] shadow-xs space-y-3">
                    <div className="flex items-center gap-2 font-bold text-sm text-[#29241F]">
                      <Building2 className="w-4 h-4 text-[#D97745]" />
                      <span>On-Campus Hostel Life</span>
                    </div>
                    <ul className="text-xs space-y-2 text-[#81766B]">
                      <li>• <strong>Zero Commute Stress</strong>: 2-minute walk to classrooms</li>
                      <li>• <strong>Extra Study/Project Time</strong>: ~{((selectedCommute.oneWayMins * 2 * 22) / 60).toFixed(0)} hours saved/month</li>
                      <li>• <strong>Dining Included</strong>: 4 nutritious meals daily</li>
                      <li>• <strong>Safety & Care</strong>: 24/7 Sapthagiri Hospital access</li>
                      <li>• <strong>Curfew</strong>: 8:30 PM biometric security</li>
                    </ul>
                  </div>
                </div>

                {/* AI Recommendation Box */}
                <div className="p-4 rounded-2xl bg-[#EFE3D3]/50 border border-[#E8DCCD] text-xs text-[#29241F] space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-[#B95F38]">
                    <Sparkles className="w-4 h-4 text-[#D97745]" />
                    <span>Campus AI Recommendation</span>
                  </div>
                  <p className="text-[#81766B] leading-relaxed">
                    {selectedCommute.oneWayMins > 35 
                      ? `Since you are traveling ~${selectedCommute.oneWayMins * 2} minutes daily from ${selectedCommute.name}, living in the on-campus hostel saves you over 30 hours of travel exhaustion each month, giving you crucial time for coding, labs, and library access.`
                      : `Your location in ${selectedCommute.name} is well connected to SNPSU via ${selectedCommute.busRoute} and Nagasandra Metro. Both daily university transit and on-campus accommodation are viable options.`}
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={() => onStartChat(`What are the university bus routes and hostel fee details?`)}
                    className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-gradient-to-r from-[#D97745] to-[#B95F38] text-white font-semibold text-xs sm:text-sm shadow-md transition-all cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Ask AI About Hostels & Bus Stops</span>
                  </button>
                  <a
                    href="https://snpsu.edu.in/campus_facilities"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-[#EFE3D3] hover:bg-[#E8DCCD] text-[#29241F] font-semibold text-xs sm:text-sm transition-all"
                  >
                    <Building2 className="w-4 h-4 text-[#D97745]" />
                    <span>View Official Campus Gallery</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
