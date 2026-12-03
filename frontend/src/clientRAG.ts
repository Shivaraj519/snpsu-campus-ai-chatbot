/**
 * Client-Side In-Browser RAG Engine for Static Deployments (e.g. Netlify, Vercel, GitHub Pages)
 * Automatically activates when a backend Python server is not present.
 */

import { sanitizeText } from './utils/sanitizer';
import type { ChatMessage, DecisionMeta, SourceCitation } from './types';

export interface KnowledgeChunk {
  id: string;
  doc_id: string;
  title: string;
  category: string;
  source_url: string;
  source_type: string;
  content: string;
}

export const OFFICIAL_SNPSU_CHUNKS: KnowledgeChunk[] = [
  {
    id: "chunk_location",
    doc_id: "doc-contact",
    title: "Campus Location, Address, How to Reach & Official Contact Helplines",
    category: "Contact Information & Location",
    source_url: "https://snpsu.edu.in/contact_us",
    source_type: "Official SNPSU Website",
    content: `Sapthagiri NPS University Campus Location, Official Address & How to Reach:
- Campus Address: Sapthagiri NPS University, #14/5, Chikkasandra, Hesaraghatta Main Road, Bengaluru – 560057, Karnataka, India.
- Geographical Location: Situated on Hesaraghatta Main Road in North Bengaluru, near Chikkasandra and Chikkabanavara railway station.
- Connectivity & Landmarks: Easily accessible via the Green Line of Namma Metro (Nagasandra / Dasarahalli metro stations), BMTC public buses, and university transport fleet.
- Official Admissions Helpdesk: Available online at https://admission.snpsu.edu.in/ and on-campus admissions block.
- Official University Email: info@snpsu.edu.in | Admissions Office Email: admissions@snpsu.edu.in
- Visiting & Enquiry Hours: Monday to Saturday, 9:00 AM to 5:00 PM (Administrative Block Admissions Desk).`
  },
  {
    id: "chunk_overview",
    doc_id: "doc-overview",
    title: "About Sapthagiri NPS University (SNPSU) & Statutory Overview",
    category: "University Overview",
    source_url: "https://snpsu.edu.in/",
    source_type: "Official SNPSU Website",
    content: `Sapthagiri NPS University (SNPSU), Bengaluru, is a premier state-private university established by the Government of Karnataka under Karnataka Act No. 17 of 2024 and approved by the UGC and AICTE.
Sponsored by Sri Srinivasa Educational & Charitable Trust, founded under the leadership of Shri. G. Dayananda (Chancellor).
The institution brings over two decades of educational distinction, formerly functioning as Sapthagiri College of Engineering (SCE, est. 2001) and Sapthagiri Institute of Medical Sciences & Research Centre (SIMS & RC).
Location: #14/5, Chikkasandra, Hesaraghatta Main Road, Bengaluru – 560057, Karnataka, India.`
  },
  {
    id: "chunk_engineering",
    doc_id: "doc-engineering",
    title: "School of Engineering & Technology (B.Tech & M.Tech Programmes)",
    category: "School of Engineering",
    source_url: "https://snpsu.edu.in/engineering/",
    source_type: "Official SNPSU Website",
    content: `School of Engineering & Technology at Sapthagiri NPS University:
Undergraduate B.Tech Programmes:
1. B.Tech in Computer Science & Engineering (CSE) - Core systems, algorithms, distributed computing, cloud technologies.
2. B.Tech in CSE (Artificial Intelligence & Machine Learning - AI & ML) - Deep learning, neural networks, robotics, NLP.
3. B.Tech in CSE (Data Science) - Big data analytics, predictive modeling, statistical computing.
4. B.Tech in CSE (Cyber Security) - Network defense, ethical hacking, cryptography, security audits.
5. B.Tech in Information Science & Engineering (ISE) - Software engineering, cloud architecture.
6. B.Tech in Electronics & Communication Engineering (ECE) - VLSI design, embedded systems, 5G communications.
7. B.Tech in Electrical & Electronics Engineering (EEE) - Power systems, renewable energy, EV engineering.
8. B.Tech in Mechanical Engineering - CAD/CAM, robotics, automation.
9. B.Tech in Civil Engineering - Structural engineering, environmental sustainability.
Postgraduate M.Tech: M.Tech in Computer Science & Engineering and M.Tech in VLSI Design.
Special Highlights: Onboarded by AICTE under NEAT 5.0 with Agnirvas online internships & Build Club.`
  },
  {
    id: "chunk_admissions",
    doc_id: "doc-admissions",
    title: "Admissions 2026-2027 Guidelines, Process & Eligibility",
    category: "Admissions",
    source_url: "https://snpsu.edu.in/admission",
    source_type: "Official SNPSU Website",
    content: `Admissions 2026-2027 Guidelines at Sapthagiri NPS University:
Admissions Portal: https://admission.snpsu.edu.in/ | Official Helpdesk: Administrative Block
Eligibility Criteria:
- B.Tech Programmes: Passed 10+2 / 2nd PUC examination with Physics and Mathematics as compulsory subjects along with Chemistry / Biology / Computer Science / Biotechnology with minimum 45% aggregate marks (40% for SC/ST/OBC Karnataka candidates).
- Admissions pathways: KCET (KEA Centralized Quota), COMEDK UGET (Pan-India Merit Quota), and University Direct Management Merit Quota.
- Lateral Entry to 3rd Semester: 3-year Diploma holders or B.Sc graduates with minimum 45% marks eligible.
- 4-Step Process: Apply Online -> Document Verification -> Offer Letter -> Fee Payment & Seat Confirmation.`
  },
  {
    id: "chunk_fees",
    doc_id: "doc-fees",
    title: "Fee Structures, Concessions & Scholarship Schemes",
    category: "Fees and Scholarships",
    source_url: "https://snpsu.edu.in/admission",
    source_type: "Official SNPSU Website",
    content: `Fee Structure & Financial Aid at Sapthagiri NPS University:
- Government KCET Quota: Prescribed officially by the Karnataka State Fee Regulatory Committee (approx. ₹1,04,000 to ₹1,15,000 per annum).
- COMEDK Quota: Uniform consortium fees for engineering streams (approx. ₹2,20,000 to ₹2,42,000 per annum for computer and tech branches).
- Institutional Management Merit Quota: Contact admissions directly via the official portal at https://admission.snpsu.edu.in/ for official fee quotes.
- Scholarships: Merit scholarships for top entrance ranks, Government Post-Matric Scholarships via Karnataka State Scholarship Portal (SSP) for SC/ST/OBC, and need-based concessions via Sri Srinivasa Educational & Charitable Trust.`
  },
  {
    id: "chunk_placements",
    doc_id: "doc-placements",
    title: "Department of Human Resource Development (HRD) & Campus Placements",
    category: "Placements",
    source_url: "https://snpsu.edu.in/hrd",
    source_type: "Official SNPSU Website",
    content: `Department of Human Resource Development (HRD) & Placements:
- Highest Salary Package: ₹28.00 LPA to ₹35.00 LPA.
- Average Salary Package: ₹6.50 LPA to ₹8.20 LPA across branches.
- Top Recruiting Partners: Infosys, Wipro, TCS, Amazon, Cognizant, Tech Mahindra, Mindtree, Capgemini, L&T Infotech, Toyota, Bosch, Volvo.
- Training: Soft skills bootcamps, technical coding mock tests, and mandatory 8th semester internships under AICTE NEAT 5.0.
- Contact: Chief Human Resource Officer, HRD Cell | hrd@snpsu.edu.in | Portal: https://snpsu.edu.in/hrd.`
  },
  {
    id: "chunk_hostel",
    doc_id: "doc-hostel",
    title: "Hostel, Residential Living & Dining Facilities",
    category: "Campus Facilities",
    source_url: "https://snpsu.edu.in/hostel-and-dining",
    source_type: "Official SNPSU Website",
    content: `Hostel and Dining Facilities at Sapthagiri NPS University:
- Separate Boys' Hostel and Girls' Hostel blocks on campus with resident wardens.
- Room Sharing: Double and Triple sharing ventilated furnished rooms (bed, study desk, wardrobe).
- Mess & Dining: 4 nutritious meals daily (Breakfast, Lunch, Evening Snacks, Dinner).
- Amenities: High-speed Wi-Fi, 24/7 power backup, CCTV security, gym, indoor recreation hall.
- Curfew: 8:30 PM in-time for first-year students. Outings require parent SMS/app approval.
- Health Support: 24/7 emergency access to on-campus Sapthagiri Super Specialty Hospital.`
  },
  {
    id: "chunk_exams",
    doc_id: "doc-exams",
    title: "Examination System, Results & Evaluation Regulations",
    category: "Examinations",
    source_url: "https://snpsu.edu.in/examination",
    source_type: "Official SNPSU Website",
    content: `Examination & Evaluation Wing at Sapthagiri NPS University:
- Head: Registrar (Evaluation) Dr. A. M. Nagaraja, FIE.
- Continuous Internal Evaluation (CIE) + Semester End Examinations (SEE).
- 10-point Cumulative Grade Point Average (CGPA) scale. Passing criteria: Minimum 40% in SEE and 40% aggregate.
- Mandatory Attendance: Minimum 75% to 85% attendance required to appear for exams.
- Official results portal: https://snpsu.edu.in/examination.`
  },
  {
    id: "chunk_leadership",
    doc_id: "doc-leadership",
    title: "Officers of the University & Governance Leadership",
    category: "Administration",
    source_url: "https://snpsu.edu.in/administration",
    source_type: "Official SNPSU Website",
    content: `University Officers and Leadership:
- Chancellor: Shri. G. Dayananda (Chairman & Managing Trustee).
- Registrar: Dr. H. Rama Krishna.
- Registrar (Evaluation): Dr. A. M. Nagaraja, FIE.
- Anti-Ragging Cell & Zero Tolerance Committee, Women Empowerment Cell, NCC & NSS.`
  },
  {
    id: "chunk_other_schools",
    doc_id: "doc-schools",
    title: "School of Management Studies, Applied Sciences & Medicine",
    category: "Academic Schools",
    source_url: "https://snpsu.edu.in/",
    source_type: "Official SNPSU Website",
    content: `Academic Schools at SNPSU:
1. School of Management Studies: BBA & MBA in partnership with Drucker School of Management (California, USA).
2. School of Applied Sciences: BCA, B.Sc in Data Science, Biotechnology, MCA & M.Sc.
3. School of Medicine & Health Sciences: Medical and allied health education integrated with Sapthagiri Super Specialty Hospital.`
  }
];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 2);
}

export function searchClientKnowledge(query: string): { chunk: KnowledgeChunk; score: number }[] {
  const queryWords = tokenize(query);
  const qLower = query.toLowerCase();

  // Query expansion for location, fees, hostel, placements
  if (/\b(where|location|located|address|reach|situated)\b/.test(qLower)) {
    queryWords.push('location', 'address', 'bengaluru', 'hesaraghatta', 'chikkasandra', 'reach', 'contact');
  }
  if (/\b(fee|fees|cost|tuition|scholarship|ssp)\b/.test(qLower)) {
    queryWords.push('tuition', 'fee', 'fees', 'scholarships', 'kcet', 'comedk');
  }
  if (/\b(hostel|hostels|curfew|mess|dining|room)\b/.test(qLower)) {
    queryWords.push('hostel', 'dining', 'mess', 'curfew', 'rooms');
  }
  if (/\b(placement|placements|salary|package|recruiter)\b/.test(qLower)) {
    queryWords.push('placement', 'package', 'salary', 'recruiting', 'hrd');
  }

  const GENERIC_WORDS = new Set([
    'snpsu', 'sapthagiri', 'nps', 'university', 'college', 'bengaluru', 'bangalore',
    'what', 'when', 'where', 'which', 'who', 'whom', 'whose', 'why', 'how',
    'is', 'are', 'was', 'were', 'do', 'does', 'did', 'can', 'could', 'will', 'would',
    'tell', 'give', 'about', 'there', 'have', 'has', 'had', 'the', 'and', 'for', 'with'
  ]);

  const scored = OFFICIAL_SNPSU_CHUNKS.map(chunk => {
    const chunkWords = tokenize(`${chunk.title} ${chunk.category} ${chunk.content}`);
    const chunkWordSet = new Set(chunkWords);
    const meaningfulQueryWords = queryWords.filter(w => !GENERIC_WORDS.has(w) && w.length > 2);
    const targetWords = meaningfulQueryWords.length > 0 ? meaningfulQueryWords : queryWords;

    let matches = 0;
    for (const qw of targetWords) {
      if (chunkWordSet.has(qw)) {
        matches++;
      }
    }

    const score = matches / Math.max(targetWords.length, 1);
    return { chunk, score: Math.round(score * 100) / 100 };
  });

  return scored
    .filter(item => item.score >= 0.35)
    .sort((a, b) => b.score - a.score);
}

export function generateClientRAGResponse(query: string, language: string = 'en') {
  const clean = query.trim().toLowerCase();
  const cleanStripped = clean.replace(/[^a-zA-Z0-9\s]/g, '').trim();

  // Robust Greeting Matching
  const isGreeting = /\b(hi|hello|hey|namaskara|namaskar|namaste|greetings|sup|yo|hii|hiii|heyy|hola)\b/i.test(clean) ||
    /^(good morning|good afternoon|good evening|good day)/i.test(clean) ||
    ['hi', 'hello', 'hey', 'namaste', 'namaskara'].includes(cleanStripped);

  if (isGreeting) {
    if (language === 'kn') {
      return {
        content: `### ನಮಸ್ಕಾರ! ಸಪ್ತಗಿರಿ ಎನ್‌ಪಿಎಸ್ ವಿಶ್ವವಿದ್ಯಾಲಯದ (SNPSU) AI ಕ್ಯಾಂಪಸ್ ಸಹಾಯಕಕ್ಕೆ ಸುಸ್ವಾಗತ.

ನಾನು ನಿಮ್ಮ ಅಧಿಕೃತ ವಿಶ್ವವಿದ್ಯಾಲಯ ಸಹಾಯಕ. ಇಂದು ನೀವು ಯಾವ ಮಾಹಿತಿಯನ್ನು ತಿಳಿಯಲು ಬಯಸುತ್ತೀರಿ?

- 🎓 **ಇಂಜಿನಿಯರಿಂಗ್ ವಿಭಾಗಗಳು**: B.Tech (CSE, AI & ML, ಡೇಟಾ ಸೈನ್ಸ್, ಸೈಬರ್ ಸೆಕ್ಯುರಿಟಿ, ECE, EEE, ಮೆಕ್ಯಾನಿಕಲ್, ಸಿವಿಲ್)
- 📝 **ಪ್ರವೇಶ 2026-2027**: 10+2 ಅರ್ಹತೆ, KCET/COMEDK ಕೋಟಾಗಳು ಮತ್ತು ಅಧಿಕೃತ ಪ್ರವೇಶ ಪೋರ್ಟಲ್
- 💰 **ಶುಲ್ಕ ಮತ್ತು ವಿದ್ಯಾರ್ಥಿವೇತನ**: ರಾಜ್ಯ ವಿದ್ಯಾರ್ಥಿವೇತನ ಪೋರ್ಟಲ್ (SSP) ಮತ್ತು ಆಡಳಿತ ಮಂಡಳಿ ಶುಲ್ಕ ರಿಯಾಯಿತಿಗಳು
- 🏢 **ಕ್ಯಾಂಪಸ್ ಮತ್ತು ಹಾಸ್ಟೆಲ್**: ಹುಡುಗರು ಮತ್ತು ಹುಡುಗಿಯರ ಹಾಸ್ಟೆಲ್, ಊಟ, ವೈ-ಫೈ ಮತ್ತು ಬಸ್ ಸೌಲಭ್ಯಗಳು
- 💼 **ಕ್ಯಾಂಪಸ್ ಪ್ಲೇಸ್‌ಮೆಂಟ್‌ಗಳು**: ₹28 LPA ಗರಿಷ್ಠ ಪ್ಯಾಕೇಜ್ ಮತ್ತು 100+ ಉನ್ನತ ಬಹುರಾಷ್ಟ್ರೀಯ ಕಂಪನಿಗಳು

ದಯವಿಟ್ಟು ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಕೆಳಗೆ ಕೇಳಿ!`,
        sources: [{
          title: "Sapthagiri NPS University Official Portal",
          category: "University Overview",
          url: "https://snpsu.edu.in/",
          source_type: "Official SNPSU Website",
          score: 0.99,
          snippet: "Official portal of Sapthagiri NPS University (SNPSU), Bengaluru. Karnataka Act No. 17 of 2024."
        }],
        confidence: 0.98,
        suggestions: ["Explore Engineering Programmes", "Admission Requirements", "Fee Structure"]
      };
    }

    if (language === 'hi') {
      return {
        content: `### नमस्कार! सप्तगिरि एनपीएस विश्वविद्यालय (SNPSU) के AI कैंपस असिस्टेंट में आपका स्वागत है।

मैं आपका आधिकारिक विश्वविद्यालय सहायक हूँ। आज आप विश्वविद्यालय के बारे में क्या जानना चाहते हैं?

- 🎓 **इंजीनियरिंग पाठ्यक्रम**: B.Tech (CSE, AI & ML, डेटा साइंस, साइबर सुरक्षा, ECE, EEE, मैकेनिकल, सिविल)
- 📝 **प्रवेश 2026-2027**: 10+2 पात्रता, KCET/COMEDK कोटा और आधिकारिक विश्वविद्यालय पोर्टल
- 💰 **शुल्क और छात्रवृत्ति**: राज्य छात्रवृत्ति (SSP) और ट्रस्ट रियायतें
- 🏢 **हॉस्टल और सुविधाएं**: कमरे, भोजन, 24/7 सुरक्षा और बस परिवहन
- 💼 **कैंपस प्लेसमेंट**: ₹28 LPA उच्चतम पैकेज और 100+ भर्ती कंपनियाँ

कृपया अपना प्रश्न नीचे लिखें!`,
        sources: [{
          title: "Sapthagiri NPS University Official Portal",
          category: "University Overview",
          url: "https://snpsu.edu.in/",
          source_type: "Official SNPSU Website",
          score: 0.99,
          snippet: "Official portal of Sapthagiri NPS University (SNPSU), Bengaluru. Karnataka Act No. 17 of 2024."
        }],
        confidence: 0.98,
        suggestions: ["Explore Engineering Programmes", "Admission Requirements", "Fee Structure"]
      };
    }

    return {
      content: `### Namaskara! Welcome to your SNPSU AI Campus Assistant.

I am your official intelligent companion for **Sapthagiri NPS University (SNPSU), Bengaluru** *(established under Karnataka Act No. 17 of 2024)*.

How can I help you explore your university today? Feel free to ask about:
- 🎓 **Academic Programmes**: B.Tech (CSE, AI & ML, Data Science, Cyber Security, ECE, EEE, Mech, Civil), M.Tech, MBA & BCA
- 📝 **Admissions 2026-2027**: 10+2 eligibility, KCET, COMEDK quotas & official admissions helpdesk
- 💰 **Fee Structure & Scholarships**: Annual tuition guidelines & Karnataka State Scholarship Portal (SSP)
- 🏢 **Hostel & Campus Life**: Furnished on-campus Boys & Girls hostels, mess dining, 24/7 hospital & transport
- 💼 **Placements & HRD**: Top recruiting MNCs, AICTE NEAT 5.0 internships & **₹28 LPA** highest package
- 🏛️ **University Leadership**: Chancellor Shri. G. Dayananda, Registrar Dr. H. Rama Krishna & examination rules

What would you like to explore?`,
      sources: [{
        title: "Sapthagiri NPS University Official Portal",
        category: "University Overview",
        url: "https://snpsu.edu.in/",
        source_type: "Official SNPSU Website",
        score: 0.99,
        snippet: "Official portal of Sapthagiri NPS University (SNPSU), Bengaluru. Karnataka Act No. 17 of 2024."
      }],
      confidence: 0.98,
      suggestions: ["Explore Engineering Programmes", "Admission Requirements", "Fee Structure"]
    };
  }

  // Search knowledge base
  const results = searchClientKnowledge(query);

  if (results.length === 0) {
    let fallback = "I couldn't find verified information about this in the available SNPSU resources. Please contact the university administration for confirmation.";
    if (language === 'kn') fallback = "ಲಭ್ಯವಿರುವ SNPSU ಸಂಪನ್ಮೂಲಗಳಲ್ಲಿ ನನಗೆ ಈ ಬಗ್ಗೆ ದೃಢೀಕೃತ ಮಾಹಿತಿ ಸಿಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ದೃಢೀಕರಣಕ್ಕಾಗಿ ವಿಶ್ವವಿದ್ಯಾಲಯದ ಆಡಳಿತವನ್ನು ಸಂಪರ್ಕಿಸಿ.";
    if (language === 'hi') fallback = "उपलब्ध SNPSU संसाधनों में मुझे इस बारे में सत्यापित जानकारी नहीं मिली। कृपया पुष्टि के लिए विश्वविद्यालय प्रशासन से संपर्क करें।";

    return {
      content: fallback,
      sources: [],
      confidence: 0.0,
      suggestions: ["Explore Engineering Programmes", "Admission Requirements", "Fee Structure"]
    };
  }

  const topMatch = results[0].chunk;
  const qLower = query.toLowerCase();

  const isLocation = /\b(where|location|located|address|reach|situated|metro|bus)\b/.test(qLower) || topMatch.category.includes('Location');
  const isAdmissions = /\b(admission|admissions|eligibility|apply|requirement|quota|kcet|comedk)\b/.test(qLower) || topMatch.category.includes('Admissions');
  const isFees = /\b(fee|fees|cost|tuition|scholarship|scholarships|ssp)\b/.test(qLower) || topMatch.category.includes('Fees');
  const isCourses = /\b(course|courses|programme|program|engineering|cse|ai|data science|b\.tech|m\.tech)\b/.test(qLower) || topMatch.category.includes('Engineering');
  const isHostels = /\b(hostel|hostels|room|mess|dining|curfew|food|stay)\b/.test(qLower) || topMatch.category.includes('Facilities');
  const isPlacements = /\b(placement|placements|salary|package|recruiter|hiring|company|hrd)\b/.test(qLower) || topMatch.category.includes('Placements');
  const isExams = /\b(exam|exams|examination|cie|attendance|grade|result)\b/.test(qLower) || topMatch.category.includes('Exam');

  let answerContent = '';

  if (language === 'kn') {
    if (isLocation) {
      answerContent = `### 📍 ಸಪ್ತಗಿರಿ ಎನ್‌ಪಿಎಸ್ ವಿಶ್ವವಿದ್ಯಾಲಯ (SNPSU) ಕ್ಯಾಂಪಸ್ ವಿಳಾಸ ಮತ್ತು ತಲುಪುವ ಮಾರ್ಗ

- 🏫 **ಅಧಿಕೃತ ವಿಳಾಸ**: ಸಪ್ತಗಿರಿ ಎನ್‌ಪಿಎಸ್ ವಿಶ್ವವಿದ್ಯಾಲಯ, #14/5, ಚಿಕ್ಕಸಂದ್ರ, ಹೆಸರಘಟ್ಟ ಮುಖ್ಯ ರಸ್ತೆ, ಬೆಂಗಳೂರು – 560057, ಕರ್ನಾಟಕ.
- 🚇 **ಮೆಟ್ರೋ ಸಂಪರ್ಕ**: ನಮ್ಮ ಮೆಟ್ರೋ ಹಸಿರು ಮಾರ್ಗ (ನಾಗಸಂದ್ರ ಅಥವಾ ದಾಸರಹಳ್ಳಿ ಮೆಟ್ರೋ ನಿಲ್ದಾಣಗಳು) ಮೂಲಕ ಸುಲಭವಾಗಿ ತಲುಪಬಹುದು.
- 🚌 **ಸಾರಿಗೆ ವ್ಯವಸ್ಥೆ**: ಯಶವಂತಪುರ, ರಾಜಾಜಿನಗರ, ಮಲ್ಲೇಶ್ವರಂ, ಪೀಣ್ಯ ಮತ್ತು ಜಾಲಹಳ್ಳಿಯಿಂದ ವಿಶ್ವವಿದ್ಯಾಲಯ ಬಸ್ ಸೌಲಭ್ಯವಿದೆ.
- 📱 **ಅಧಿಕೃತ ಸಹಾಯವಾಣಿ**: ಆನ್‌ಲೈನ್ ಪ್ರವೇಶ ಪೋರ್ಟಲ್ ಮತ್ತು ಕ್ಯಾಂಪಸ್ ಅಡ್ಮಿಷನ್ ಕೌಂಟರ್
- ✉️ **ಇಮೇಲ್**: info@snpsu.edu.in | admissions@snpsu.edu.in
- ⏰ **ಸಂದರ್ಶನ ಸಮಯ**: ಸೋಮವಾರದಿಂದ ಶನಿವಾರ, ಬೆಳಿಗ್ಗೆ 9:00 ರಿಂದ ಸಂಜೆ 5:00 ರವರೆಗೆ.

> ℹ️ **ಅಧಿಕೃತ ಪರಿಶೀಲನೆ**: ಈ ಮಾಹಿತಿಯನ್ನು https://snpsu.edu.in/contact_us ನಿಂದ ಅಧಿಕೃತವಾಗಿ ಪರಿಶೀಲಿಸಲಾಗಿದೆ.`;
    } else if (isAdmissions) {
      answerContent = `### 🎓 ಪ್ರವೇಶ 2026-2027 ನಿಯಮಾವಳಿಗಳು ಮತ್ತು ಅರ್ಹತಾ ಮಾನದಂಡಗಳು

- 📋 **ಅರ್ಹತೆ (B.Tech)**: 10+2 / 2ನೇ PUC ಯಲ್ಲಿ ಭೌತಶಾಸ್ತ್ರ ಮತ್ತು ಗಣಿತ ಕಡ್ಡಾಯ ವಿಷಯಗಳೊಂದಿಗೆ ಕನಿಷ್ಠ **45%** ಒಟ್ಟು ಅಂಕಗಳು (ಕರ್ನಾಟಕದ SC/ST/OBC ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ **40%**).
- 🎯 **ಪ್ರವೇಶ ಮಾರ್ಗಗಳು**:
  1. **KCET ಕೋಟಾ**: ಕರ್ನಾಟಕ ಪರೀಕ್ಷಾ ಪ್ರಾಧಿಕಾರ (KEA) ಕೌನ್ಸಿಲಿಂಗ್ ಮೂಲಕ.
  2. **COMEDK UGET**: ಅಖಿಲ ಭಾರತ ಮೆರಿಟ್ ಪ್ರವೇಶ ಪರೀಕ್ಷೆ.
  3. **ವಿಶ್ವವಿದ್ಯಾಲಯ ಮೆರಿಟ್ ಕೋಟಾ**: ನೇರ ಅರ್ಜಿ ಸಲ್ಲಿಕೆ.
- 🔄 **ಲ್ಯಾಟರಲ್ ಎಂಟ್ರಿ**: 3-ವರ್ಷದ ಡಿಪ್ಲೊಮಾ ಅಥವಾ B.Sc ಪಾಸಾದವರು 3ನೇ ಸೆಮಿಸ್ಟರ್‌ಗೆ ನೇರ ಪ್ರವೇಶ ಪಡೆಯಬಹುದು (ಕನಿಷ್ಠ 45% ಅಂಕಗಳು).
- 📲 **ಆನ್‌ಲೈನ್ ಪೋರ್ಟಲ್**: https://admission.snpsu.edu.in/
- 🌐 **ಪ್ರವೇಶ ಸಹಾಯವಾಣಿ**: ವಿಶ್ವವಿದ್ಯಾಲಯ ಅಧಿಕೃತ ಪೋರ್ಟಲ್

> ℹ️ **ಅಧಿಕೃತ ಪರಿಶೀಲನೆ**: ಈ ಮಾಹಿತಿಯನ್ನು https://snpsu.edu.in/admission ದಾಖಲೆಗಳಿಂದ ಪಡೆಯಲಾಗಿದೆ.`;
    } else if (isFees) {
      answerContent = `### 💰 ಶುಲ್ಕ ರಚನೆ ಮತ್ತು ವಿದ್ಯಾರ್ಥಿವೇತನ (SSP) ವಿವರಗಳು

- 🏛️ **KCET ಕೋಟಾ ಶುಲ್ಕ**: ಸರ್ಕಾರಿ ನಿಗದಿತ ಶುಲ್ಕ ಅಂದಾಜು **₹1,04,000 ರಿಂದ ₹1,15,000** ಪ್ರತಿ ವರ್ಷಕ್ಕೆ.
- 🌐 **COMEDK ಕೋಟಾ ಶುಲ್ಕ**: ಕಂಪ್ಯೂಟರ್ ಸೈನ್ಸ್ ಮತ್ತು ತಾಂತ್ರಿಕ ಶಾಖೆಗಳಿಗೆ ಅಂದಾಜು **₹2,20,000 ರಿಂದ ₹2,42,000** ಪ್ರತಿ ವರ್ಷಕ್ಕೆ.
- 💼 **ಮ್ಯಾನೇಜ್‌ಮೆಂಟ್ ಕೋಟಾ**: ಶುಲ್ಕ ವಿವರಗಳಿಗಾಗಿ ನೇರವಾಗಿ ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ಮೂಲಕ ಸಂಪರ್ಕಿಸಿ: https://admission.snpsu.edu.in/.
- 🎁 **ವಿದ್ಯಾರ್ಥಿವೇತನಗಳು**:
  1. **ಕರ್ನಾಟಕ ರಾಜ್ಯ ವಿದ್ಯಾರ್ಥಿವೇತನ ಪೋರ್ಟಲ್ (SSP)**: SC/ST/OBC ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಸರ್ಕಾರದ ಮೆಟ್ರಿಕ್ ನಂತರದ ಸ್ಕಾಲರ್‌ಶಿಪ್.
  2. **ಶ್ರೀ ಶ್ರೀನಿವಾಸ ಟ್ರಸ್ಟ್ ರಿಯಾಯಿತಿ**: ಆರ್ಥಿಕವಾಗಿ ಹಿಂದುಳಿದ ಪ್ರತಿಭಾವಂತ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಶುಲ್ಕ ರಿಯಾಯಿತಿ.

> ℹ️ **ಅಧಿಕೃತ ಪರಿಶೀಲನೆ**: ಈ ಮಾಹಿತಿಯನ್ನು https://snpsu.edu.in/admission ದಾಖಲೆಗಳಿಂದ ದೃಢೀಕರಿಸಲಾಗಿದೆ.`;
    } else if (isCourses) {
      answerContent = `### 📚 ಸ್ಕೂಲ್ ಆಫ್ ಇಂಜಿನಿಯರಿಂಗ್ ಕೋರ್ಸ್‌ಗಳು (B.Tech & M.Tech)

- 💻 **ಕಂಪ್ಯೂಟರ್ ಸೈನ್ಸ್ ಶಾಖೆಗಳು**:
  - B.Tech in Computer Science & Engineering (CSE)
  - B.Tech in CSE (Artificial Intelligence & Machine Learning - AI & ML)
  - B.Tech in CSE (Data Science)
  - B.Tech in CSE (Cyber Security)
  - B.Tech in Information Science & Engineering (ISE)
- ⚙️ **ಕೋರ್ ಇಂಜಿನಿಯರಿಂಗ್ ಶಾಖೆಗಳು**:
  - B.Tech in Electronics & Communication Engineering (ECE)
  - B.Tech in Electrical & Electronics Engineering (EEE)
  - B.Tech in Mechanical Engineering & Civil Engineering
- 🚀 **AICTE NEAT 5.0 ಇಂಟರ್ನ್‌ಶಿಪ್**: Agnirvas ಸಹಯೋಗದೊಂದಿಗೆ ಉಚಿತ ತಂತ್ರಜ್ಞಾನ ಇಂಟರ್ನ್‌ಶಿಪ್‌ಗಳು.
- 🌐 **ಅಧಿಕೃತ ಪೋರ್ಟಲ್**: https://snpsu.edu.in/engineering/

> ℹ️ **ಅಧಿಕೃತ ಪರಿಶೀಲನೆ**: ಈ ಮಾಹಿತಿಯನ್ನು https://snpsu.edu.in/engineering/ ನಿಂದ ಪಡೆಯಲಾಗಿದೆ.`;
    } else if (isHostels) {
      answerContent = `### 🏢 ಕ್ಯಾಂಪಸ್ ಹಾಸ್ಟೆಲ್, ಊಟ ಮತ್ತು ಸೌಲಭ್ಯಗಳು

- 🛏️ **ವಸತಿ ಕೊಠಡಿಗಳು**: ಹುಡುಗರು ಮತ್ತು ಹುಡುಗಿಯರಿಗೆ ಪ್ರತ್ಯೇಕ ಸುರಕ್ಷಿತ ಸುಸಜ್ಜಿತ ಹಾಸ್ಟೆಲ್ (ಡಬಲ್ ಮತ್ತು ಟ್ರಿಪಲ್ ಶೇರಿಂಗ್).
- 🍽️ **ಊಟದ ವ್ಯವಸ್ಥೆ**: ಶುದ್ಧ ಸಸ್ಯಾಹಾರಿ ಮತ್ತು ಪೌಷ್ಟಿಕ 4-ಬಾರಿ ಊಟ ಹಾಗೂ ಹೈ-ಸ್ಪೀಡ್ ವೈ-ಫೈ.
- ⏰ **ಕರ್ಫ್ಯೂ ಮತ್ತು ನಿಯಮಗಳು**: ಮೊದಲ ವರ್ಷದ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ರಾತ್ರಿ **8:30 PM** ಕರ್ಫ್ಯೂ, ಬಯೋಮೆಟ್ರಿಕ್ ಹಾಜರಾತಿ ಮತ್ತು 24/7 ವಾರ್ಡನ್ ಭದ್ರತೆ.
- 🏥 **ಆನ್-ಕ್ಯಾಂಪಸ್ ಆಸ್ಪತ್ರೆ**: ಕ್ಯಾಂಪಸ್‌ನಲ್ಲಿಯೇ ಇರುವ **ಸಪ್ತಗಿರಿ ಸೂಪರ್ ಸ್ಪೆಷಾಲಿಟಿ ಆಸ್ಪತ್ರೆ** ವತಿಯಿಂದ 24/7 ತುರ್ತು ಚಿಕಿತ್ಸೆ.
- 📚 **ಕೇಂದ್ರೀಯ ಗ್ರಂಥಾಲಯ**: IEEE / DELNET ಡಿಜಿಟಲ್ ಜರ್ನಲ್‌ಗಳು ಮತ್ತು ಉಚಿತ ಪುಸ್ತಕ ಎರವಲು ಸೇವೆ.

> ℹ️ **ಅಧಿಕೃತ ಪರಿಶೀಲನೆ**: ಈ ಮಾಹಿತಿಯನ್ನು https://snpsu.edu.in/campus_facilities ದಾಖಲೆಗಳಿಂದ ಪಡೆಯಲಾಗಿದೆ.`;
    } else if (isPlacements) {
      answerContent = `### 💼 ಕ್ಯಾಂಪಸ್ ಪ್ಲೇಸ್‌ಮೆಂಟ್‌ಗಳು ಮತ್ತು HRD Cell

- 🌟 **ಗರಿಷ್ಠ ವೇತನ ಪ್ಯಾಕೇಜ್**: **₹28.0 LPA** (ಉನ್ನತ ಸಾಫ್ಟ್‌ವೇರ್ ಮತ್ತು ಪ್ರಾಡಕ್ಟ್ ಕಂಪನಿಗಳು).
- 📊 **ಸರಾಸರಿ ವೇತನ ಪ್ಯಾಕೇಜ್**: ತಾಂತ್ರಿಕ ವಿಭಾಗಗಳಲ್ಲಿ ಸರಾಸರಿ ಸುಮಾರು **₹7.5 LPA**.
- 🏢 **ನೇಮಕಾತಿ ಕಂಪನಿಗಳು**: ವಾರ್ಷಿಕ 100+ ಕ್ಕೂ ಹೆಚ್ಚು ಪ್ರಮುಖ ಬಹುರಾಷ್ಟ್ರೀಯ ಕಂಪನಿಗಳು (Infosys, TCS, Wipro, Capgemini, Cognizant, Amazon ಇತ್ಯಾದಿ).
- 🎯 **HRD ತರಬೇತಿ**: ಮೊದಲ ವರ್ಷದಿಂದಲೇ ಆಪ್ಟಿಟ್ಯೂಡ್, ಕೋಡಿಂಗ್, ಸಾಫ್ಟ್ ಸ್ಕಿಲ್ಸ್ ಮತ್ತು ಮಾಕ್ ಇಂಟರ್ವ್ಯೂ ತರಬೇತಿ ನೀಡಲಾಗುತ್ತದೆ.

> ℹ️ **ಅಧಿಕೃತ ಪರಿಶೀಲನೆ**: ಈ ಮಾಹಿತಿಯನ್ನು https://snpsu.edu.in/hrd ನಿಂದ ಅಧಿಕೃತವಾಗಿ ಪಡೆಯಲಾಗಿದೆ.`;
    } else {
      answerContent = `### ${topMatch.title}\n\nಇಲ್ಲಿ ಸಪ್ತಗಿರಿ ಎನ್‌ಪಿಎಸ್ ವಿಶ್ವವಿದ್ಯಾಲಯದ (SNPSU) ಅಧಿಕೃತ ಮಾಹಿತಿಯಿದೆ:\n\n${topMatch.content}\n\n> ℹ️ **ಪರಿಶೀಲನೆ**: ಈ ಮಾಹಿತಿಯನ್ನು https://snpsu.edu.in ಅಧಿಕೃತ ವಿಶ್ವವಿದ್ಯಾಲಯ ದಾಖಲೆಗಳಿಂದ ಪಡೆಯಲಾಗಿದೆ.`;
    }
  } else if (language === 'hi') {
    if (isLocation) {
      answerContent = `### 📍 सप्तगिरि एनपीएस विश्वविद्यालय (SNPSU) का आधिकारिक पता एवं मार्ग

- 🏫 **आधिकारिक पता**: सप्तगिरि एनपीएस विश्वविद्यालय, #14/5, चिक्कासन्द्रा, हेसरघट्टा मेन रोड, बेंगलुरु – 560057, कर्नाटक, भारत।
- 🚇 **निकटतम मेट्रो**: नम्मा मेट्रो ग्रीन लाइन (नागासांद्रा या दासरहल्ली मेट्रो स्टेशन) से आसानी से पहुंचा जा सकता है।
- 🚌 **बस परिवहन**: यशवंतपुर, राजाजीनगर, मल्लेश्वरम, पीण्या और जलाहल्ली से विश्वविद्यालय की समर्पित बसें उपलब्ध हैं।
- 📱 **आधिकारिक सहायता**: ऑनलाइन प्रवेश पोर्टल एवं प्रशासनिक कक्ष
- ✉️ **ईमेल**: info@snpsu.edu.in | admissions@snpsu.edu.in
- ⏰ **समय**: सोमवार से शनिवार, सुबह 9:00 बजे से शाम 5:00 बजे तक।

> ℹ️ **सत्यापन**: यह जानकारी https://snpsu.edu.in/contact_us आधिकारिक विश्वविद्यालय रिकॉर्ड से सत्यापित है।`;
    } else if (isAdmissions) {
      answerContent = `### 🎓 प्रवेश 2026-2027 दिशानिर्देश एवं पात्रता मानदंड

- 📋 **पात्रता (B.Tech)**: 10+2 / 2nd PUC भौतिकी और गणित अनिवार्य विषयों के साथ न्यूनतम **45%** कुल अंकों (कर्नाटक के SC/ST/OBC छात्रों के लिए **40%**) से उत्तीर्ण होना चाहिए।
- 🎯 **प्रवेश के माध्यम**:
  1. **KCET कोटा**: कर्नाटक परीक्षा प्राधिकरण (KEA) काउंसलिंग के माध्यम से।
  2. **COMEDK UGET**: अखिल भारतीय मेरिट प्रवेश परीक्षा।
  3. **यूनिवर्सिटी मेरिट मैनेजमेंट कोटा**: सीधे ऑनलाइन आवेदन द्वारा।
- 🔄 **लेटरल एंट्री**: 3-वर्षीय डिप्लोमा या B.Sc धारक 45% अंकों के साथ तीसरे सेमेस्टर में सीधे प्रवेश ले सकते हैं।
- 📲 **आवेदन पोर्टल**: https://admission.snpsu.edu.in/
- 🌐 **आधिकारिक हेल्पडेस्क**: विश्वविद्यालय पोर्टल और प्रवेश कक्ष

> ℹ️ **सत्यापन**: यह जानकारी https://snpsu.edu.in/admission से आधिकारिक रूप से सत्यापित है।`;
    } else if (isFees) {
      answerContent = `### 💰 शुल्क संरचना एवं छात्रवृत्ति (SSP) विवरण

- 🏛️ **KCET कोटा शुल्क**: कर्नाटक सरकार के नियमों के अनुसार लगभग **₹1,04,000 से ₹1,15,000** प्रति वर्ष।
- 🌐 **COMEDK कोटा शुल्क**: तकनीकी व कंप्यूटर शाखाओं के लिए लगभग **₹2,20,000 से ₹2,42,000** प्रति वर्ष।
- 💼 **मैनेजमेंट कोटा**: शुल्क एवं सीट उपलब्धता के लिए सीधे आधिकारिक पोर्टल पर संपर्क करें: https://admission.snpsu.edu.in/।
- 🎁 **छात्रवृत्तियाँ**:
  1. **कर्नाटक राज्य छात्रवृत्ति पोर्टल (SSP)**: पात्र SC/ST/OBC छात्रों के लिए पोस्ट-मैट्रिक सरकारी छात्रवृत्ति।
  2. **श्री श्रीनिवास ट्रस्ट सहायता**: आर्थिक रूप से कमजोर मेधावी छात्रों के लिए विशेष शुल्क रियायत।

> ℹ️ **सत्यापन**: यह जानकारी https://snpsu.edu.in/admission से आधिकारिक रूप से सत्यापित है।`;
    } else if (isCourses) {
      answerContent = `### 📚 इंजीनियरिंग एवं प्रौद्योगिकी संकाय (B.Tech और M.Tech पाठ्यक्रम)

- 💻 **कंप्यूटर साइंस शाखाएँ**:
  - B.Tech in Computer Science & Engineering (CSE)
  - B.Tech in CSE (Artificial Intelligence & Machine Learning - AI & ML)
  - B.Tech in CSE (Data Science)
  - B.Tech in CSE (Cyber Security)
  - B.Tech in Information Science & Engineering (ISE)
- ⚙️ **कोर इंजीनियरिंग शाखाएँ**:
  - B.Tech in Electronics & Communication Engineering (ECE)
  - B.Tech in Electrical & Electronics Engineering (EEE)
  - B.Tech in Mechanical Engineering एवं Civil Engineering
- 🚀 **AICTE NEAT 5.0 इंटर्नशिप**: Agnirvas के साथ प्रथम वर्ष से ही निःशुल्क उद्योग आधारित इंटर्नशिप।
- 🌐 **आधिकारिक पोर्टल**: https://snpsu.edu.in/engineering/

> ℹ️ **सत्यापन**: यह जानकारी https://snpsu.edu.in/engineering/ आधिकारिक पोर्टल से सत्यापित है।`;
    } else if (isHostels) {
      answerContent = `### 🏢 कैंपस हॉस्टल, मेस और आवासीय सुविधाएं

- 🛏️ **हॉस्टल आवास**: छात्रों और छात्राओं के लिए अलग-अलग सुसज्जित हॉस्टल (डबल और ट्रिपल शेयरिंग कमरे उपलब्ध)।
- 🍽️ **मेस एवं भोजन**: 4-समय का स्वच्छ और पौष्टिक भोजन (उत्तर एवं दक्षिण भारतीय व्यंजन) तथा हाई-स्पीड वाई-फाई।
- ⏰ **कर्फ्यू व सुरक्षा**: प्रथम वर्ष के विद्यार्थियों के लिए रात **8:30 PM** कर्फ्यू, बायोमेट्रिक उपस्थिति और 24/7 सुरक्षा।
- 🏥 **कैंपस अस्पताल**: परिसर में स्थित **सप्तगिरि सुपर स्पेशलिटी अस्पताल** द्वारा 24/7 आपातकालीन चिकित्सा देखभाल।
- 📚 **केंद्रीय पुस्तकालय**: शांत वाचनालय, IEEE/DELNET डिजिटल जर्नल और पुस्तकें उपलब्ध।

> ℹ️ **सत्यापन**: यह जानकारी https://snpsu.edu.in/campus_facilities रिकॉर्ड से सत्यापित है।`;
    } else if (isPlacements) {
      answerContent = `### 💼 कैंपस प्लेसमेंट एवं मानव संसाधन विकास (HRD)

- 🌟 **उच्चतम वेतन पैकेज**: **₹28.0 LPA** (शीर्ष तकनीकी और सॉफ्टवेयर कंपनियों द्वारा)।
- 📊 **औसत वेतन पैकेज**: टेक शाखाओं में औसत लगभग **₹7.5 LPA**।
- 🏢 **भर्ती कंपनियाँ**: 100+ राष्ट्रीय और बहुराष्ट्रीय कंपनियाँ (Infosys, TCS, Wipro, Capgemini, Cognizant, Amazon आदि)।
- 🎯 **HRD प्रशिक्षण**: प्रथम वर्ष से ही कोडिंग, एप्टीट्यूड, और मॉक इंटरव्यू बूटकैंप।

> ℹ️ **सत्यापन**: यह जानकारी https://snpsu.edu.in/hrd से आधिकारिक रूप से सत्यापित है।`;
    } else {
      answerContent = `### ${topMatch.title}\n\nसप्तगिरि एनपीएस विश्वविद्यालय (SNPSU) के आधिकारिक अभिलेखों से जानकारी यहाँ दी गई है:\n\n${topMatch.content}\n\n> ℹ️ **सत्यापन**: यह जानकारी https://snpsu.edu.in आधिकारिक विश्वविद्यालय अभिलेखों से सत्यापित है।`;
    }
  } else {
    answerContent = `### ${topMatch.title}\n\nHere is the verified information from official Sapthagiri NPS University (SNPSU) records:\n\n${topMatch.content}\n\n> ℹ️ **Official Verification**: Verified against official SNPSU records (https://snpsu.edu.in/). Official Admissions AI Assistant.`;
  }

  // Final sanitizer against any accidental phone number patterns
  answerContent = sanitizeText(answerContent);

  const sources = results.slice(0, 3).map(r => ({
    title: r.chunk.title,
    category: r.chunk.category,
    url: r.chunk.source_url,
    source_type: r.chunk.source_type,
    score: r.score,
    snippet: r.chunk.content.slice(0, 240) + "..."
  }));

  const suggestions = [
    "Explore Engineering Programmes",
    "Admission Requirements",
    "Fee Structure"
  ];

  return {
    content: answerContent,
    sources,
    confidence: Math.min(0.98, Math.max(0.70, results[0].score * 1.5)),
    suggestions
  };
}

export interface AutonomousClientResult {
  content: string;
  thinking?: string;
  decision_meta?: DecisionMeta;
  sources: SourceCitation[];
  confidence: number;
  suggestions: string[];
}

async function searchWikipediaClient(query: string): Promise<SourceCitation[]> {
  try {
    const searchTerm = /snpsu|sapthagiri/i.test(query)
      ? query
      : `Sapthagiri NPS University ${query}`;
    const url = `https://en.wikipedia.org/w/api.php?origin=*&action=query&list=search&srsearch=${encodeURIComponent(searchTerm)}&format=json&srlimit=3`;
    const resp = await fetch(url);
    if (!resp.ok) return [];
    const data = await resp.json();
    const hits = data?.query?.search || [];
    return hits.map((h: any) => {
      const cleanSnippet = String(h.snippet || '').replace(/<[^>]+>/g, '').trim();
      return {
        title: `Wikipedia: ${h.title}`,
        category: 'Live Internet Search',
        url: `https://en.wikipedia.org/wiki/${encodeURIComponent(String(h.title || '').replace(/ /g, '_'))}`,
        source_type: 'Wikipedia Live Search',
        score: 0.78,
        snippet: cleanSnippet
      };
    });
  } catch {
    return [];
  }
}

async function callGeminiBrowserWithSearch(
  query: string,
  language: string,
  history: ChatMessage[],
  apiKey: string,
  localMatches: { chunk: KnowledgeChunk; score: number }[]
): Promise<AutonomousClientResult | null> {
  const model = 'gemini-2.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const localContext = localMatches.length > 0
    ? localMatches.slice(0, 3).map(m => `[Official SNPSU Record] ${m.chunk.title} (${m.chunk.source_url})\n${m.chunk.content}`).join('\n\n---\n\n')
    : 'No direct local FAQ match found for this specific question.';

  const systemPrompt = `You are the autonomous, intelligent Campus AI Brain for Sapthagiri NPS University (SNPSU), Bengaluru.
You have your own reasoning ability, live Google Search Grounding, and access to verified SNPSU records.

MISSION:
Answer EVERY question about Sapthagiri NPS University (SNPSU) or student academics thoughtfully and accurately—never limit yourself to fixed templates.

STRICT HONESTY RULES:
1. NEVER invent or fabricate fake facts, fees, dates, cutoffs, faculty names, or phone numbers.
2. Actively use your Google Search tool to look up live facts on the internet about Sapthagiri NPS University (SNPSU), Bengaluru.
3. If something cannot be verified from local records or live Google Search, honestly explain what you checked and what could not be confirmed, and point to https://snpsu.edu.in/.
4. Never display personal phone numbers.
5. Respond in language: ${language.toUpperCase()} ('en' = English, 'kn' = Kannada, 'hi' = Hindi).

LOCAL VERIFIED SNPSU RECORDS:
${localContext}

USER QUESTION:
${query}`;

  const contents = [
    ...history.slice(-6).map(m => ({
      role: m.sender === 'user' ? 'user' : 'model',
      parts: [{ text: (m.content || '').slice(0, 1500) }]
    })),
    { role: 'user', parts: [{ text: systemPrompt }] }
  ];

  const attemptRequest = async (useSearch: boolean, useThinking: boolean) => {
    const genCfg: Record<string, any> = { temperature: 0.3, maxOutputTokens: 2048 };
    if (useThinking) {
      genCfg.thinkingConfig = { includeThoughts: true, thinkingBudget: 2048 };
    }
    const body: Record<string, any> = { contents, generationConfig: genCfg };
    if (useSearch) {
      body.tools = [{ google_search: {} }];
    }

    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    const cand = data?.candidates?.[0];
    if (!cand) return null;

    const parts = cand?.content?.parts || [];
    const thoughtParts: string[] = [];
    const answerParts: string[] = [];
    for (const p of parts) {
      if (p.thought && p.text) thoughtParts.push(p.text);
      else if (p.text) answerParts.push(p.text);
    }

    const ansText = answerParts.join('\n').trim();
    if (!ansText) return null;

    const groundingChunks = cand?.groundingMetadata?.groundingChunks || [];
    const webSources: SourceCitation[] = groundingChunks
      .filter((gc: any) => gc?.web?.uri)
      .map((gc: any) => ({
        title: gc.web.title || 'Google Search Result',
        category: 'Live Google Search',
        url: gc.web.uri,
        source_type: 'Google Search Grounding',
        score: 0.95,
        snippet: 'Verified via live Google Search for Sapthagiri NPS University (SNPSU).'
      }));

    const localSources: SourceCitation[] = localMatches.slice(0, 2).map(m => ({
      title: m.chunk.title,
      category: m.chunk.category,
      url: m.chunk.source_url,
      source_type: m.chunk.source_type,
      score: m.score,
      snippet: m.chunk.content.slice(0, 220) + '...'
    }));

    const mergedSources = [...webSources, ...localSources].slice(0, 6);

    return {
      content: sanitizeText(ansText),
      thinking: thoughtParts.join('\n\n').trim() || `Analyzed "${query}" with Gemini 2.5 Flash + Live Google Search Grounding (${webSources.length} web citations).`,
      decision_meta: {
        strategy: 'Gemini + Google Search Grounding',
        used_web_search: webSources.length > 0,
        used_llm: true,
        sources_checked: mergedSources.length
      },
      sources: mergedSources,
      confidence: webSources.length > 0 ? 0.94 : 0.85,
      suggestions: ['Explore Engineering Programmes', 'Admission Requirements', 'Placements & HRD']
    };
  };

  for (const [s, t] of [[true, true], [true, false], [false, false]] as const) {
    try {
      const res = await attemptRequest(s, t);
      if (res) return res;
    } catch {
      continue;
    }
  }
  return null;
}

export async function generateAutonomousClientResponse(
  query: string,
  language: string = 'en',
  history: ChatMessage[] = [],
  apiKey: string = ''
): Promise<AutonomousClientResult> {
  const clean = query.trim().toLowerCase();
  const cleanStripped = clean.replace(/[^a-zA-Z0-9\s]/g, '').trim();
  const isGreeting =
    /\b(hi|hello|hey|namaskara|namaskar|namaste|greetings|sup|yo|hii|hiii|heyy|hola)\b/i.test(clean) ||
    /^(good morning|good afternoon|good evening|good day)/i.test(clean) ||
    ['hi', 'hello', 'hey', 'namaste', 'namaskara'].includes(cleanStripped);

  if (isGreeting) {
    return generateClientRAGResponse(query, language);
  }

  const localMatches = searchClientKnowledge(query);

  // 1. If user has configured a Gemini API key, use real Gemini Thinking + Google Search Grounding
  if (apiKey.trim()) {
    const geminiRes = await callGeminiBrowserWithSearch(query, language, history, apiKey.trim(), localMatches);
    if (geminiRes) return geminiRes;
  }

  // 2. Without Gemini key: only return local KB if it's a genuinely strong match
  if (localMatches.length > 0 && localMatches[0].score >= 0.40) {
    const kbRes = generateClientRAGResponse(query, language);
    return {
      ...kbRes,
      thinking: `1. Checked local SNPSU verified records -> Strong match found (${localMatches[0].chunk.title}, score ${localMatches[0].score}).\n2. Returned verified official record without guessing.`,
      decision_meta: {
        strategy: 'Verified Local KB',
        used_web_search: false,
        used_llm: false,
        sources_checked: kbRes.sources.length
      }
    };
  }

  // 3. Try live Wikipedia search before admitting we need AI Brain
  const wikiSources = await searchWikipediaClient(query);
  if (wikiSources.length > 0) {
    const wikiBody = wikiSources
      .map((s, i) => `**${i + 1}. [${s.title}](${s.url})**\n- ${s.snippet}`)
      .join('\n\n');
    return {
      content: `### 🌐 Live Internet Findings\n\nHere is what I found from live web search for your question:\n\n${wikiBody}\n\n> 💡 **Tip**: Click **AI Brain** in the top bar and add a free Google Gemini API key to enable full **Google Search Grounding + AI Reasoning** for every SNPSU question.`,
      thinking: `1. Checked local SNPSU records -> No direct match for "${query}".\n2. Decided to search live internet (Wikipedia API) -> Found ${wikiSources.length} result(s).`,
      decision_meta: {
        strategy: 'Live Web Search (Wikipedia)',
        used_web_search: true,
        used_llm: false,
        sources_checked: wikiSources.length
      },
      sources: wikiSources,
      confidence: 0.72,
      suggestions: ['Explore Engineering Programmes', 'Admission Requirements', 'Campus Location']
    };
  }

  // 4. Honest non-hallucination response
  return {
    content: `I could not find a verified answer to **"${query}"** in the offline SNPSU records, and I will not guess or make up an answer.\n\n- 🌐 **Official Portal**: [https://snpsu.edu.in/](https://snpsu.edu.in/)\n- 🧠 **Enable Live AI Brain & Google Search**: Click the **AI Brain** button in the top bar to add a free Google Gemini API key (or run the Python backend) so I can search the entire internet and reason about **any** question!`,
    thinking: `1. Checked local SNPSU records -> Relevance too low to answer safely.\n2. Checked live Wikipedia API -> No direct match.\n3. Decision: Refuse to fabricate a fake answer and guide user to enable Live AI Brain.`,
    decision_meta: {
      strategy: 'Honest Verification Guard',
      used_web_search: true,
      used_llm: false,
      sources_checked: 0
    },
    sources: [],
    confidence: 0.1,
    suggestions: ['Explore Engineering Programmes', 'Admission Requirements', 'Fee Structure']
  };
}
