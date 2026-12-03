import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  Database, 
  Upload, 
  Globe, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  AlertCircle, 
  BarChart3, 
  Settings, 
  HelpCircle, 
  RefreshCw, 
  Lock, 
  ExternalLink, 
  FileText, 
  Sparkles, 
  ArrowLeft,
  Key,
  Users
} from 'lucide-react';
import { 
  fetchAdminStats, 
  fetchKnowledgeDocs, 
  uploadPdfDocument, 
  scrapeUrlDocument, 
  addManualKnowledge, 
  deleteKnowledgeDoc, 
  fetchUnansweredQueries, 
  resolveUnansweredQuery, 
  fetchAdminSettings, 
  saveAdminSettings,
  verifyAdminPassword,
  triggerAutoTrain
} from '../api';
import type { AdminStats, KnowledgeDocument, UnansweredQuery } from '../types';

interface AdminDashboardProps {
  onBackToChat: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onBackToChat }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [authError, setAuthError] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'overview' | 'knowledge' | 'unanswered' | 'settings'>('overview');

  // Stats
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [knowledgeData, setKnowledgeData] = useState<{
    official_system_docs: KnowledgeDocument[];
    custom_uploaded_docs: KnowledgeDocument[];
    total_active_chunks: number;
  }>({ official_system_docs: [], custom_uploaded_docs: [], total_active_chunks: 0 });
  const [unanswered, setUnanswered] = useState<UnansweredQuery[]>([]);
  
  // Settings
  const [settings, setSettings] = useState<any>({
    has_gemini_key: false,
    masked_key: '',
    gemini_model: 'gemini-2.5-flash',
    university_name: '',
    similarity_threshold: 0.12
  });
  const [newApiKey, setNewApiKey] = useState<string>('');

  // Knowledge creation forms
  const [scrapeUrl, setScrapeUrl] = useState<string>('');
  const [scrapeCategory, setScrapeCategory] = useState<string>('Website Source');
  const [isScraping, setIsScraping] = useState<boolean>(false);

  const [manualTitle, setManualTitle] = useState<string>('');
  const [manualCategory, setManualCategory] = useState<string>('General Notice');
  const [manualContent, setManualContent] = useState<string>('');
  const [manualUrl, setManualUrl] = useState<string>('');

  // Unanswered resolution modal
  const [resolvingItem, setResolvingItem] = useState<UnansweredQuery | null>(null);
  const [resolveAnswer, setResolveAnswer] = useState<string>('');
  const [isTraining, setIsTraining] = useState<boolean>(false);

  const [notification, setNotification] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3500);
  };

  const handleAutoTrain = async () => {
    setIsTraining(true);
    try {
      const res = await triggerAutoTrain();
      showToast(`AI Training completed! ${res.queries_trained} inquiries synthesized into knowledge index.`);
      loadDashboardData();
    } catch (err: any) {
      showToast(err.message || 'Auto-training failed', 'error');
    } finally {
      setIsTraining(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      await verifyAdminPassword(passwordInput);
      setIsAuthenticated(true);
      loadDashboardData();
    } catch (err: any) {
      setAuthError(err.message || 'Incorrect admin password (default: admin123)');
    }
  };

  const loadDashboardData = async () => {
    try {
      const [statsRes, knowRes, unansRes, settsRes] = await Promise.all([
        fetchAdminStats(),
        fetchKnowledgeDocs(),
        fetchUnansweredQueries(),
        fetchAdminSettings()
      ]);
      setStats(statsRes);
      setKnowledgeData(knowRes);
      setUnanswered(unansRes);
      setSettings(settsRes);
    } catch (e) {
      console.error(e);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const res = await uploadPdfDocument(file, 'Official Circular / Brochure');
      showToast(`Uploaded & indexed "${file.name}" into ${res.chunks_indexed} semantic chunks!`);
      loadDashboardData();
    } catch (err: any) {
      showToast(err.message || 'Failed to upload PDF', 'error');
    }
  };

  const handleScrape = async () => {
    if (!scrapeUrl.trim()) return;
    setIsScraping(true);
    try {
      const res = await scrapeUrlDocument(scrapeUrl.trim(), scrapeCategory);
      showToast(`Scraped "${res.title}" successfully into ${res.chunks_indexed} chunks!`);
      setScrapeUrl('');
      loadDashboardData();
    } catch (err: any) {
      showToast(err.message || 'Scraping failed', 'error');
    } finally {
      setIsScraping(false);
    }
  };

  const handleManualAdd = async () => {
    if (!manualTitle.trim() || !manualContent.trim()) {
      showToast('Title and content are required', 'error');
      return;
    }
    try {
      await addManualKnowledge(manualTitle, manualCategory, manualContent, manualUrl);
      showToast(`Knowledge entry "${manualTitle}" added and vector indexed!`);
      setManualTitle('');
      setManualContent('');
      setManualUrl('');
      loadDashboardData();
    } catch (err: any) {
      showToast(err.message || 'Failed to add manual entry', 'error');
    }
  };

  const handleDeleteDoc = async (docId: string) => {
    if (!confirm('Are you sure you want to remove this document from the knowledge base?')) return;
    try {
      await deleteKnowledgeDoc(docId);
      showToast('Document removed and vector database re-indexed');
      loadDashboardData();
    } catch (err: any) {
      showToast(err.message || 'Delete failed', 'error');
    }
  };

  const handleResolveUnanswered = async () => {
    if (!resolvingItem || !resolveAnswer.trim()) return;
    try {
      await resolveUnansweredQuery(resolvingItem.id, resolvingItem.query, resolveAnswer);
      showToast(`Resolved! Saved directly into campus knowledge base for future students.`);
      setResolvingItem(null);
      setResolveAnswer('');
      loadDashboardData();
    } catch (err: any) {
      showToast(err.message || 'Failed to resolve query', 'error');
    }
  };

  const handleSaveSettings = async () => {
    try {
      await saveAdminSettings({
        gemini_api_key: newApiKey || undefined,
        gemini_model: settings.gemini_model,
        university_name: settings.university_name,
        similarity_threshold: settings.similarity_threshold
      });
      showToast('Settings updated successfully!');
      setNewApiKey('');
      loadDashboardData();
    } catch (err: any) {
      showToast(err.message || 'Failed to save settings', 'error');
    }
  };

  // Password Login Screen
  if (!isAuthenticated) {
    return (
      <div className="min-h-[calc(100vh-80px)] flex items-center justify-center p-4 bg-[#F8F1E7]">
        <div className="w-full max-w-md bg-[#FFFDF9] border border-[#E8DCCD] rounded-3xl p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#D97745] to-[#B95F38] text-white flex items-center justify-center mx-auto shadow-md">
              <Lock className="w-7 h-7" />
            </div>
            <h2 className="font-serif-display text-2xl font-bold text-[#29241F]">
              Admin Knowledge Hub
            </h2>
            <p className="text-xs text-[#81766B]">
              Enter administrative password to manage campus vector knowledge, view student inquiry logs, and configure LLM parameters.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#29241F] mb-1.5">
                Admin Password
              </label>
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter password (default: admin123)"
                className="w-full px-4 py-3 text-sm rounded-xl bg-[#F8F1E7] border border-[#E8DCCD] text-[#29241F] placeholder-[#81766B] focus:outline-none focus:border-[#D97745]"
              />
              {authError && (
                <p className="text-xs text-red-600 mt-1.5">{authError}</p>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#D97745] to-[#B95F38] text-white font-semibold text-sm shadow-md hover:shadow-lg hover:from-[#c86938] hover:to-[#a7522d] transition-all cursor-pointer"
            >
              Sign In to Admin Hub
            </button>
          </form>

          <div className="text-center pt-2">
            <button
              onClick={onBackToChat}
              className="text-xs text-[#81766B] hover:text-[#29241F] font-semibold"
            >
              &larr; Back to Student Assistant
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-80px)] bg-[#F8F1E7] p-4 sm:p-6 lg:p-8">
      {/* Toast Notification */}
      {notification && (
        <div className={`fixed top-24 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-2xl shadow-xl border text-sm font-semibold animate-fade-in ${
          notification.type === 'success' 
            ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
            : 'bg-red-50 text-red-800 border-red-200'
        }`}>
          {notification.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <AlertCircle className="w-5 h-5 text-red-600" />}
          <span>{notification.msg}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto space-y-8">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E8DCCD]">
          <div className="flex items-center gap-3">
            <button
              onClick={onBackToChat}
              className="p-2 rounded-xl bg-[#FFFDF9] border border-[#E8DCCD] text-[#81766B] hover:text-[#29241F]"
              title="Back to Assistant"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#29241F]">
                Administrative Control & Knowledge Center
              </h1>
              <p className="text-xs text-[#81766B]">
                Manage verified campus documentation, monitor query telemetry, and train the RAG vector index.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={loadDashboardData}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FFFDF9] border border-[#E8DCCD] text-xs font-semibold text-[#29241F] hover:bg-[#EFE3D3]"
            >
              <RefreshCw className="w-4 h-4 text-[#D97745]" />
              <span>Refresh Data</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex flex-wrap gap-2 border-b border-[#E8DCCD] pb-1">
          {[
            { id: 'overview', label: 'Overview & Analytics', icon: BarChart3 },
            { id: 'knowledge', label: 'Knowledge Base Management', icon: Database },
            { id: 'unanswered', label: 'Unanswered Inquiries', icon: HelpCircle, badge: stats?.unanswered_count },
            { id: 'settings', label: 'AI Model & Settings', icon: Settings }
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-5 py-3 rounded-2xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#FFFDF9] text-[#29241F] shadow-sm border border-[#E8DCCD]'
                    : 'text-[#81766B] hover:text-[#29241F]'
                }`}
              >
                <Icon className="w-4 h-4 text-[#D97745]" />
                <span>{tab.label}</span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className="ml-1 px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ---------------- 1. OVERVIEW & ANALYTICS ---------------- */}
        {activeTab === 'overview' && stats && (
          <div className="space-y-8 animate-fade-in">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="p-6 rounded-3xl bg-[#FFFDF9] border border-[#E8DCCD] shadow-xs space-y-2">
                <span className="text-xs font-semibold text-[#81766B] uppercase tracking-wider">Total Questions Answered</span>
                <p className="font-serif-display text-4xl font-bold text-[#29241F]">{stats.total_queries}</p>
                <p className="text-[11px] text-[#B95F38] font-medium">Across {stats.total_conversations} sessions</p>
              </div>

              <div className="p-6 rounded-3xl bg-[#FFFDF9] border border-[#E8DCCD] shadow-xs space-y-2">
                <span className="text-xs font-semibold text-[#81766B] uppercase tracking-wider">Active Indexed Chunks</span>
                <p className="font-serif-display text-4xl font-bold text-[#D97745]">{stats.total_chunks}</p>
                <p className="text-[11px] text-[#81766B] font-medium">100% Grounded in official records</p>
              </div>

              <div className="p-6 rounded-3xl bg-[#FFFDF9] border border-[#E8DCCD] shadow-xs space-y-2">
                <span className="text-xs font-semibold text-[#81766B] uppercase tracking-wider">Student Satisfaction</span>
                <p className="font-serif-display text-4xl font-bold text-emerald-700">{stats.satisfaction_rate}%</p>
                <p className="text-[11px] text-[#81766B] font-medium">{stats.helpful_count} upvotes • {stats.unhelpful_count} downvotes</p>
              </div>

              <div className="p-6 rounded-3xl bg-[#FFFDF9] border border-[#E8DCCD] shadow-xs space-y-2">
                <span className="text-xs font-semibold text-[#81766B] uppercase tracking-wider">Pending Inquiry Review</span>
                <p className="font-serif-display text-4xl font-bold text-red-600">{stats.unanswered_count}</p>
                <p className="text-[11px] text-[#81766B] font-medium">Questions needing official resolution</p>
              </div>
            </div>

            {/* AI Continuous Self-Training Card */}
            <div className="p-7 rounded-3xl bg-gradient-to-r from-[#FFFDF9] to-[#EFE3D3]/70 border-2 border-[#D97745]/30 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D97745]/15 text-[#D97745] text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Autonomous AI Self-Training & Knowledge Optimizer</span>
                </div>
                <h3 className="font-serif-display text-2xl font-bold text-[#29241F]">
                  Continuous Feedback & Learning Engine
                </h3>
                <p className="text-xs text-[#81766B] leading-relaxed">
                  The chatbot automatically extracts student inquiry patterns, learns from positive ratings (👍), 
                  and synthesizes verified answers directly from <strong>snpsu.edu.in</strong> official records into the active vector index.
                </p>
              </div>

              <button
                onClick={handleAutoTrain}
                disabled={isTraining}
                className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-[#D97745] to-[#B95F38] text-white font-semibold text-sm shadow-md hover:shadow-lg hover:from-[#c86938] hover:to-[#a7522d] transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isTraining ? 'animate-spin' : ''}`} />
                <span>{isTraining ? 'Running AI Retraining Cycle...' : 'Run AI Self-Training Cycle'}</span>
              </button>
            </div>

            {/* Category Breakdown & FAQ Lists */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Category Breakdown */}
              <div className="p-7 rounded-3xl bg-[#FFFDF9] border border-[#E8DCCD] space-y-6">
                <h3 className="font-serif-display text-xl font-bold text-[#29241F]">
                  Inquiry Volume by Academic Domain
                </h3>
                <div className="space-y-4">
                  {stats.category_breakdown.map((cat, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold text-[#29241F]">
                        <span>{cat.category}</span>
                        <span>{cat.cnt} queries</span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-[#EFE3D3] overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-[#D97745] to-[#B95F38] rounded-full" 
                          style={{ width: `${Math.min(100, (cat.cnt / Math.max(1, stats.total_queries)) * 100)}%` }} 
                        />
                      </div>
                    </div>
                  ))}
                  {stats.category_breakdown.length === 0 && (
                    <p className="text-xs text-[#81766B]">No category logs recorded yet.</p>
                  )}
                </div>
              </div>

              {/* Frequently Asked Inquiries */}
              <div className="p-7 rounded-3xl bg-[#FFFDF9] border border-[#E8DCCD] space-y-6">
                <h3 className="font-serif-display text-xl font-bold text-[#29241F]">
                  Top Recurring Student Inquiries
                </h3>
                <div className="space-y-3">
                  {stats.frequent_faqs.map((faq, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F8F1E7] border border-[#E8DCCD] text-xs">
                      <span className="font-medium text-[#29241F] truncate max-w-[80%]">"{faq.content}"</span>
                      <span className="px-2 py-0.5 rounded-md bg-[#EFE3D3] text-[#B95F38] font-bold">
                        {faq.cnt}x asked
                      </span>
                    </div>
                  ))}
                  {stats.frequent_faqs.length === 0 && (
                    <p className="text-xs text-[#81766B]">No queries logged yet.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- 2. KNOWLEDGE BASE MANAGEMENT ---------------- */}
        {activeTab === 'knowledge' && (
          <div className="space-y-8 animate-fade-in">
            {/* Action Bar: PDF Upload + URL Scraper + Manual Entry */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* PDF Uploader Card */}
              <div className="p-6 rounded-3xl bg-[#FFFDF9] border border-[#E8DCCD] space-y-4">
                <div className="flex items-center gap-2.5">
                  <Upload className="w-5 h-5 text-[#D97745]" />
                  <h3 className="font-serif-display font-bold text-lg text-[#29241F]">
                    Upload Official PDF Document
                  </h3>
                </div>
                <p className="text-xs text-[#81766B]">
                  Upload university prospectus, exam circulars, syllabus booklets, or hostel guidelines. PyPDF extracts, chunks, and indexes it into the vector space.
                </p>
                <div className="pt-2">
                  <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#EFE3D3] text-[#29241F] font-semibold text-xs border border-[#E8DCCD] hover:bg-[#E8DCCD] transition-colors cursor-pointer">
                    <Upload className="w-4 h-4 text-[#D97745]" />
                    <span>Select PDF Document</span>
                    <input type="file" accept=".pdf" onChange={handleFileUpload} className="hidden" />
                  </label>
                </div>
              </div>

              {/* Website Crawler / Scraper Card */}
              <div className="p-6 rounded-3xl bg-[#FFFDF9] border border-[#E8DCCD] space-y-4">
                <div className="flex items-center gap-2.5">
                  <Globe className="w-5 h-5 text-[#D97745]" />
                  <h3 className="font-serif-display font-bold text-lg text-[#29241F]">
                    Crawl & Index College Webpage
                  </h3>
                </div>
                <p className="text-xs text-[#81766B]">
                  Enter an official university URL. BeautifulSoup extracts semantic content and syncs it into vector memory.
                </p>
                <div className="flex gap-2 pt-2">
                  <input
                    type="url"
                    placeholder="https://snpsu.edu.in/engineering/..."
                    value={scrapeUrl}
                    onChange={(e) => setScrapeUrl(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs rounded-xl bg-[#F8F1E7] border border-[#E8DCCD] text-[#29241F] focus:outline-none focus:border-[#D97745]"
                  />
                  <button
                    onClick={handleScrape}
                    disabled={isScraping || !scrapeUrl.trim()}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#D97745] to-[#B95F38] text-white text-xs font-semibold hover:from-[#c86938] hover:to-[#a7522d] disabled:opacity-50 cursor-pointer"
                  >
                    {isScraping ? 'Scraping...' : 'Crawl & Index'}
                  </button>
                </div>
              </div>
            </div>

            {/* Manual Entry Form */}
            <div className="p-6 rounded-3xl bg-[#FFFDF9] border border-[#E8DCCD] space-y-4">
              <div className="flex items-center gap-2.5">
                <Plus className="w-5 h-5 text-[#D97745]" />
                <h3 className="font-serif-display font-bold text-lg text-[#29241F]">
                  Publish Immediate Campus Notice / FAQ
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="Document / Notice Title"
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl bg-[#F8F1E7] border border-[#E8DCCD] text-[#29241F] focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="Category (e.g. Examinations, Placements)"
                  value={manualCategory}
                  onChange={(e) => setManualCategory(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl bg-[#F8F1E7] border border-[#E8DCCD] text-[#29241F] focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="Official URL (optional)"
                  value={manualUrl}
                  onChange={(e) => setManualUrl(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl bg-[#F8F1E7] border border-[#E8DCCD] text-[#29241F] focus:outline-none"
                />
              </div>
              <textarea
                placeholder="Paste verified details, guidelines, circular content, or dates..."
                rows={3}
                value={manualContent}
                onChange={(e) => setManualContent(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-[#F8F1E7] border border-[#E8DCCD] text-[#29241F] focus:outline-none resize-none"
              />
              <button
                onClick={handleManualAdd}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D97745] to-[#B95F38] text-white text-xs font-semibold hover:from-[#c86938] hover:to-[#a7522d] cursor-pointer"
              >
                Index Notice into AI Memory
              </button>
            </div>

            {/* Document Repositories Table */}
            <div className="p-7 rounded-3xl bg-[#FFFDF9] border border-[#E8DCCD] space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-serif-display text-xl font-bold text-[#29241F]">
                    Indexed Campus Knowledge Assets
                  </h3>
                  <p className="text-xs text-[#81766B]">
                    Active documents powering RAG responses and source attribution citations.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EFE3D3] text-[#B95F38]">
                  {knowledgeData.total_active_chunks} Total Vector Chunks
                </span>
              </div>

              <div className="divide-y divide-[#E8DCCD]">
                {/* Custom Uploaded Docs */}
                {knowledgeData.custom_uploaded_docs.map((doc) => (
                  <div key={doc.id} className="py-3.5 flex items-center justify-between gap-4 text-xs">
                    <div className="space-y-1 max-w-[70%]">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#D97745]/15 text-[#D97745]">
                          {doc.source_type}
                        </span>
                        <h4 className="font-bold text-[#29241F]">{doc.title}</h4>
                      </div>
                      <p className="text-[11px] text-[#81766B] truncate">{doc.source_url}</p>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="text-[#81766B] font-medium">{doc.chunk_count} chunks</span>
                      <button
                        onClick={() => handleDeleteDoc(doc.id)}
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                        title="Delete Document"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}

                {/* Built-in Official System Docs */}
                {knowledgeData.official_system_docs.map((doc) => (
                  <div key={doc.id} className="py-3.5 flex items-center justify-between gap-4 text-xs">
                    <div className="space-y-1 max-w-[75%]">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#EFE3D3] text-[#B95F38]">
                          Core Statute
                        </span>
                        <h4 className="font-bold text-[#29241F]">{doc.title}</h4>
                      </div>
                      <p className="text-[11px] text-[#81766B] truncate">{doc.source_url}</p>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="text-[#81766B] font-medium">{doc.chunk_count} chunks</span>
                      <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        Verified Official
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ---------------- 3. UNANSWERED INQUIRIES QUEUE ---------------- */}
        {activeTab === 'unanswered' && (
          <div className="space-y-6 animate-fade-in">
            <div className="p-6 rounded-3xl bg-[#FFFDF9] border border-[#E8DCCD] space-y-2">
              <h3 className="font-serif-display text-xl font-bold text-[#29241F]">
                Unanswered Student Inquiries Review
              </h3>
              <p className="text-xs text-[#81766B]">
                Whenever a student asks a query with insufficient vector similarity, it is safely recorded here. 
                Resolve it once, and the system automatically indexes it into vector memory for all future queries!
              </p>
            </div>

            <div className="space-y-3">
              {unanswered.length === 0 ? (
                <div className="p-12 text-center rounded-3xl bg-[#FFFDF9] border border-[#E8DCCD] space-y-2">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                  <p className="font-bold text-[#29241F]">Zero Pending Unanswered Queries!</p>
                  <p className="text-xs text-[#81766B]">The campus knowledge base is covering student questions comprehensively.</p>
                </div>
              ) : (
                unanswered.map((item) => (
                  <div
                    key={item.id}
                    className="p-5 rounded-2xl bg-[#FFFDF9] border border-[#E8DCCD] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
                  >
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.status === 'resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'
                        }`}>
                          {item.status.toUpperCase()}
                        </span>
                        <span className="text-[#81766B]">{item.asked_at}</span>
                      </div>
                      <p className="font-bold text-sm text-[#29241F]">"{item.query}"</p>
                      {item.resolved_answer && (
                        <p className="text-[#81766B] italic pt-1">Resolved Answer: {item.resolved_answer}</p>
                      )}
                    </div>

                    <div>
                      {item.status === 'pending' && (
                        <button
                          onClick={() => {
                            setResolvingItem(item);
                            setResolveAnswer('');
                          }}
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#D97745] to-[#B95F38] text-white font-semibold hover:from-[#c86938] hover:to-[#a7522d] cursor-pointer"
                        >
                          Resolve & Index
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ---------------- 4. AI MODEL & SYSTEM SETTINGS ---------------- */}
        {activeTab === 'settings' && (
          <div className="max-w-2xl bg-[#FFFDF9] border border-[#E8DCCD] rounded-3xl p-8 shadow-xs space-y-6 animate-fade-in">
            <h3 className="font-serif-display text-xl font-bold text-[#29241F]">
              AI Model & RAG Configuration
            </h3>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#29241F] mb-1">
                  Google Gemini API Key
                </label>
                <div className="flex gap-2">
                  <input
                    type="password"
                    placeholder={settings.has_gemini_key ? `Configured (${settings.masked_key})` : "Enter AI Studio Gemini API Key"}
                    value={newApiKey}
                    onChange={(e) => setNewApiKey(e.target.value)}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-[#F8F1E7] border border-[#E8DCCD] text-[#29241F] focus:outline-none focus:border-[#D97745]"
                  />
                </div>
                <p className="text-[11px] text-[#81766B] mt-1">
                  When configured, Gemini powers conversational grounded synthesis. Even without a key, the internal grounded RAG engine generates complete verified answers.
                </p>
              </div>

              <div>
                <label className="block font-semibold text-[#29241F] mb-1">
                  LLM Model Selection
                </label>
                <select
                  value={settings.gemini_model}
                  onChange={(e) => setSettings({ ...settings, gemini_model: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#F8F1E7] border border-[#E8DCCD] text-[#29241F] focus:outline-none"
                >
                  <option value="gemini-2.5-flash">Gemini 2.5 Flash (Recommended: Ultra-fast & Intelligent)</option>
                  <option value="gemini-1.5-flash">Gemini 1.5 Flash</option>
                  <option value="gemini-1.5-pro">Gemini 1.5 Pro</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#29241F] mb-1">
                  University / College Name Display
                </label>
                <input
                  type="text"
                  value={settings.university_name}
                  onChange={(e) => setSettings({ ...settings, university_name: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#F8F1E7] border border-[#E8DCCD] text-[#29241F] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#29241F] mb-1">
                  Vector Similarity Confidence Threshold ({settings.similarity_threshold})
                </label>
                <input
                  type="range"
                  min="0.05"
                  max="0.4"
                  step="0.01"
                  value={settings.similarity_threshold}
                  onChange={(e) => setSettings({ ...settings, similarity_threshold: parseFloat(e.target.value) })}
                  className="w-full accent-[#D97745]"
                />
                <p className="text-[11px] text-[#81766B]">
                  Lower threshold retrieves broader related chunks; higher threshold requires exact keyword match.
                </p>
              </div>

              <div className="pt-4 border-t border-[#E8DCCD]">
                <button
                  onClick={handleSaveSettings}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#D97745] to-[#B95F38] text-white font-semibold text-xs shadow-md hover:from-[#c86938] hover:to-[#a7522d] cursor-pointer"
                >
                  Save Configuration
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Resolve Unanswered Modal */}
      {resolvingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-[#FFFDF9] rounded-3xl border border-[#E8DCCD] p-6 shadow-2xl space-y-4">
            <h3 className="font-serif-display font-bold text-lg text-[#29241F]">
              Answer & Train Knowledge Base
            </h3>
            <div className="p-3.5 rounded-xl bg-[#F8F1E7] border border-[#E8DCCD] text-xs">
              <span className="font-semibold text-[#B95F38]">Student Question:</span>
              <p className="font-bold text-[#29241F] mt-1">{resolvingItem.query}</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#29241F] mb-1.5">
                Official Answer:
              </label>
              <textarea
                rows={4}
                value={resolveAnswer}
                onChange={(e) => setResolveAnswer(e.target.value)}
                placeholder="Type verified administrative answer with exact details..."
                className="w-full p-3 text-xs rounded-xl bg-[#F8F1E7] border border-[#E8DCCD] text-[#29241F] focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setResolvingItem(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#81766B] hover:bg-[#EFE3D3]"
              >
                Cancel
              </button>
              <button
                onClick={handleResolveUnanswered}
                disabled={!resolveAnswer.trim()}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#D97745] to-[#B95F38] text-white text-xs font-semibold hover:from-[#c86938] hover:to-[#a7522d] disabled:opacity-50"
              >
                Save & Train Knowledge Base
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
