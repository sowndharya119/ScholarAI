import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  X,
  Check,
  RotateCw,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileSpreadsheet,
  Layers,
  Award,
  Clock,
  Sparkles,
  ChevronRight,
  Database,
  Globe
} from 'lucide-react';
import api from '../services/api';

const KNOWN_PORTAL_MAPPINGS = {
  'tnscholarship.tn.gov.in': 'https://www.tnesevai.tn.gov.in',
  'tnscholarships.gov.in': 'https://www.tnesevai.tn.gov.in',
  'tndte.gov.in': 'https://www.tnesevai.tn.gov.in',
  'maef.nic.in': 'https://scholarships.gov.in'
};

const cleanEvidenceText = (text) => {
  if (!text) return 'Official Portal Guidelines';
  let cleaned = String(text).replace(/\s*\((?:https?:\/\/)?[\w.-]+(?:\.[\w.-]+)+[^\)]*\)/gi, '').trim();
  cleaned = cleaned.replace(/\s*\(\s*$/, '').trim();
  return cleaned || 'Official Portal Guidelines';
};

const getSourceUrl = (row, schUrl) => {
  let raw = row?.source_url || schUrl || 'https://scholarships.gov.in';
  if (!raw) return 'https://scholarships.gov.in';

  let cleaned = String(raw).trim();

  // If compound URL such as "buddy4study.com / tatacapital.com"
  if (cleaned.includes('/') && cleaned.includes(' ')) {
    const segments = cleaned.split(/\s*[\/|]\s*/).filter(Boolean);
    cleaned = segments[segments.length - 1] || segments[0] || 'https://scholarships.gov.in';
  }

  // Check known faulty/outdated domain mappings
  const lower = cleaned.toLowerCase();
  for (const [badDomain, validUrl] of Object.entries(KNOWN_PORTAL_MAPPINGS)) {
    if (lower.includes(badDomain)) {
      return validUrl;
    }
  }

  if (!cleaned.startsWith('http://') && !cleaned.startsWith('https://')) {
    cleaned = `https://${cleaned}`;
  }
  return cleaned;
};

const getDomainName = (url) => {
  try {
    const parsed = new URL(url.startsWith('http') ? url : `https://${url}`);
    return parsed.hostname.replace(/^www\./, '');
  } catch (e) {
    return 'scholarships.gov.in';
  }
};

export default function AdaptiveRpaVerificationModal({ scholarship, studentProfile, isSubmitted, onClose, onSelect }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [liveStatus, setLiveStatus] = useState('');
  const [liveQuery, setLiveQuery] = useState('');
  const [liveRounds, setLiveRounds] = useState([]);
  const [verificationData, setVerificationData] = useState(null);
  const verificationStarted = useRef(false);

  const schId = scholarship?.id || scholarship?.s_no || 1;
  const schName = scholarship?.scholarship_name || 'Scholarship Program';

  const runVerification = async () => {
    setLoading(true);
    setFailed(false);
    setErrorMessage('');
    setStepIndex(0);
    setLiveStatus('Launching Chrome & Opening Google...');
    setLiveQuery('');
    setLiveRounds([]);

    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    let streamSucceeded = false;

    // 1. Real-time Server-Sent Events (SSE) streaming
    try {
      const queryParams = new URLSearchParams({
        scholarship_id: String(schId),
        scholarship_name: schName,
        token: token || ''
      });
      const response = await fetch(
        `http://localhost:8000/api/v1/agent/verify-scholarship-stream?${queryParams.toString()}`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        }
      );

      if (response.ok && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split('\n\n');
          buffer = parts.pop() || '';

          for (const part of parts) {
            const trimmed = part.trim();
            if (trimmed.startsWith('data:')) {
              try {
                const payload = JSON.parse(trimmed.slice(5).trim());
                if (typeof payload.step === 'number') {
                  setStepIndex(payload.step);
                }
                if (payload.status) setLiveStatus(payload.status);
                if (payload.query) setLiveQuery(payload.query);

                if (payload.round) {
                  setLiveRounds(prev => {
                    const existingIdx = prev.findIndex(r => r.round === payload.round);
                    const item = {
                      round: payload.round,
                      label: payload.label || (existingIdx >= 0 ? prev[existingIdx].label : `Dynamic Inquiry #${payload.round}`),
                      query: payload.query || (existingIdx >= 0 ? prev[existingIdx].query : ''),
                      status: payload.status || (existingIdx >= 0 ? prev[existingIdx].status : ''),
                      solution: payload.solution || (existingIdx >= 0 ? prev[existingIdx].solution : null),
                      next_query: payload.next_query || (existingIdx >= 0 ? prev[existingIdx].next_query : null),
                      next_reason: payload.next_reason || (existingIdx >= 0 ? prev[existingIdx].next_reason : null),
                    };
                    if (existingIdx >= 0) {
                      const copy = [...prev];
                      copy[existingIdx] = item;
                      return copy;
                    }
                    return [...prev, item];
                  });
                }

                if (payload.type === 'complete' && payload.result) {
                  setVerificationData(payload.result);
                  setStepIndex(5);
                  setLoading(false);
                  streamSucceeded = true;
                } else if (payload.type === 'error') {
                  throw new Error(payload.error || 'RPA execution error');
                }
              } catch (parseErr) {
                console.debug('SSE frame parse error:', parseErr);
              }
            }
          }
        }
      }
    } catch (streamErr) {
      console.warn('Real-time SSE stream unavailable, using standard API endpoint:', streamErr);
    }

    if (streamSucceeded) return;

    // 2. Direct API call fallback (real execution without simulated timers)
    setLiveStatus('Executing adaptive requirement verification...');
    api.post(
      `/agent/verify-scholarship?scholarship_id=${schId}`,
      {
        id: scholarship?.id || scholarship?.s_no,
        scholarship_name: scholarship?.scholarship_name,
        amount: scholarship?.amount,
        deadline: scholarship?.deadline,
        official_url: scholarship?.official_url,
        provider: scholarship?.provider,
        min_cgpa: scholarship?.min_cgpa,
        min_percentage: scholarship?.min_percentage,
        max_family_income: scholarship?.max_family_income,
        category: scholarship?.category,
        degree: scholarship?.degree,
        department: scholarship?.department,
        state: scholarship?.state,
        gender: scholarship?.gender,
        religion: scholarship?.religion,
        scholarship_type: scholarship?.scholarship_type,
        year_of_study: scholarship?.year_of_study,
      },
      { timeout: 90000 }
    )
      .then((res) => {
        setVerificationData(res.data);
        setStepIndex(5);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Backend RPA request failed:", err);
        setFailed(true);
        setErrorMessage(
          err.response?.data?.error_message ||
          err.response?.data?.detail ||
          err.message ||
          "The verification engine could not complete the live search. Please verify network access and retry."
        );
        setLoading(false);
      });
  };

  useEffect(() => {
    if (verificationStarted.current) return;
    verificationStarted.current = true;
    runVerification();
  }, [schId]);

  const isRecommended = verificationData?.final_recommendation === 'RECOMMEND';
  const isMismatch = verificationData?.verification_status === 'REQUIREMENT MISMATCH';
  const isNotEligible = verificationData?.verification_status === 'NOT ELIGIBLE';
  const isManualReview = verificationData?.verification_status === 'MANUAL_REVIEW_REQUIRED' || verificationData?.final_recommendation === 'MANUAL_REVIEW';

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'VERIFIED':
        return 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
      case 'MISMATCH':
        return 'bg-rose-500/20 text-rose-400 border border-rose-500/30';
      case 'UNVERIFIED':
        return 'bg-amber-500/20 text-amber-400 border border-amber-500/30';
      case 'REVIEW':
        return 'bg-sky-500/20 text-sky-400 border border-sky-500/30';
      default:
        return 'bg-slate-700/50 text-slate-300 border border-slate-600/30';
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md flex justify-center items-center p-3 sm:p-6 z-50 animate-fade-in">
      <div className="max-w-3xl w-full bg-[#0a1122] border border-slate-800 shadow-2xl rounded-3xl p-5 sm:p-7 relative z-50 text-white max-h-[92vh] flex flex-col justify-between overflow-hidden">
        
        {/* Modal Top Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-sky-950/80 border border-sky-800/50 text-sky-400 flex items-center justify-center shadow-sm">
              <Search className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-white tracking-tight">
                  Adaptive RPA Verification
                </h3>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-400 border border-sky-500/20 font-mono">
                  Live Chrome Engine
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">
                Checking live external requirements for{' '}
                <span className="text-sky-400 font-semibold">{schName}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                const targetQ = liveQuery || `"${schName}" eligibility criteria official application portal 2025`;
                window.open(`https://www.google.com/search?q=${encodeURIComponent(targetQ)}`, '_blank', 'noopener,noreferrer');
              }}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 font-bold text-xs transition-all cursor-pointer shadow-sm shadow-cyan-500/10"
              title="Launch search in a new Chrome window"
            >
              <Globe className="w-3.5 h-3.5 text-cyan-400" />
              <span>Launch in New Chrome ↗</span>
            </button>

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-all cursor-pointer border border-slate-700/60"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto py-5 space-y-6 pr-1 custom-scrollbar">

          {/* ============================================================
              STAGE 2 & 3: RUNNING PROGRESS (Matches Screenshot Exactly)
             ============================================================ */}
          {loading && (
            <div className="py-8 flex flex-col items-center justify-center text-center animate-fade-in">
              <div className="relative mb-6">
                <div className="w-24 h-24 rounded-full bg-slate-900/90 border border-sky-500/40 shadow-xl shadow-sky-500/10 flex items-center justify-center">
                  <div className="w-16 h-16 rounded-full border-2 border-sky-400/20 border-t-sky-400 animate-spin absolute -inset-2 m-auto" />
                  <Search className="w-8 h-8 text-sky-400 animate-pulse" />
                </div>
              </div>

              <h4 className="text-xs sm:text-sm font-black tracking-widest text-slate-200 uppercase mb-5">
                GOOGLE RPA VERIFICATION RUNNING
              </h4>
              <div className="space-y-3 max-w-md w-full text-left text-xs font-medium bg-slate-900/60 p-4 rounded-2xl border border-slate-800/80">
                <div className="flex items-center gap-2.5 text-emerald-400">
                  <span className="font-bold">✓</span>
                  <span>Launching Chrome &amp; Opening Google...</span>
                </div>

                <div className={`flex items-center gap-2.5 ${stepIndex >= 1 ? 'text-emerald-400' : 'text-slate-500'}`}>
                  <span className="font-bold">{stepIndex >= 1 ? '✓' : '•'}</span>
                  <span>Performing initial broad search...</span>
                </div>

                <div className={`flex items-center gap-2.5 ${stepIndex >= 2 ? 'text-emerald-400' : (stepIndex === 1 ? 'text-emerald-400 animate-pulse' : 'text-slate-500')}`}>
                  <span className="font-bold">{stepIndex >= 2 ? '✓' : (stepIndex === 1 ? '⟳' : '•')}</span>
                  <span>Checking missing requirements &amp; performing targeted searches...</span>
                </div>

                <div className={`flex items-center gap-2.5 ${stepIndex >= 3 ? 'text-emerald-400' : (stepIndex === 2 ? 'text-slate-300 animate-pulse' : 'text-slate-500')}`}>
                  <span className="font-bold">{stepIndex >= 3 ? '✓' : (stepIndex === 2 ? '⟳' : '•')}</span>
                  <span>Comparing data with MySQL (Waiting for Engine)...</span>
                </div>

                <div className={`flex items-center gap-2.5 ${stepIndex >= 4 ? 'text-emerald-400' : (stepIndex === 3 ? 'text-sky-300 animate-pulse' : 'text-slate-500')}`}>
                  <span className="font-bold">{stepIndex >= 4 ? '✓' : (stepIndex === 3 ? '⟳' : '•')}</span>
                  <span>Evaluating student profile eligibility...</span>
                </div>
              </div>

              {/* Live Dynamic Questions Feed */}
              {liveRounds.length > 0 ? (
                <div className="max-w-md w-full mt-3 space-y-2.5 text-left animate-fade-in">
                  <div className="text-[10px] font-mono text-sky-400 font-bold uppercase tracking-wider flex items-center justify-between px-1">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping inline-block" />
                      Dynamic Requirements Inquiry
                    </span>
                    <span className="text-slate-400 font-mono text-[9px]">
                      {liveRounds.length} Question{liveRounds.length > 1 ? 's' : ''} Adapted
                    </span>
                  </div>

                  {liveRounds.map((r) => (
                    <div
                      key={r.round}
                      className="p-3 rounded-2xl bg-slate-900/90 border border-sky-500/30 text-left shadow-lg space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono font-bold text-sky-400 uppercase tracking-wider">
                        <span>Round #{r.round} — {r.label}</span>
                        {r.solution ? (
                          <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">
                            SOLVED ✓
                          </span>
                        ) : (
                          <span className="text-[9px] px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30 font-semibold animate-pulse">
                            QUERYING LIVE...
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-mono text-slate-200 line-clamp-2 flex-1">
                          {r.query}
                        </div>
                        <button
                          type="button"
                          onClick={() => window.open(`https://www.google.com/search?q=${encodeURIComponent(r.query)}`, '_blank', 'noopener,noreferrer')}
                          className="flex items-center gap-1 text-[10px] text-cyan-400 hover:text-cyan-300 font-bold hover:underline cursor-pointer whitespace-nowrap bg-cyan-950/40 border border-cyan-500/30 px-2 py-0.5 rounded-md"
                          title="Open this inquiry in a new Chrome window"
                        >
                          <Globe className="w-2.5 h-2.5" />
                          <span>In Chrome ↗</span>
                        </button>
                      </div>

                      {r.solution && (
                        <div className="text-[11px] text-emerald-400 font-medium flex items-center gap-1 bg-emerald-950/30 px-2 py-1 rounded-lg border border-emerald-500/20">
                          <Check className="w-3 h-3 flex-shrink-0" />
                          <span className="line-clamp-1">{r.solution}</span>
                        </div>
                      )}

                      {r.next_reason && (
                        <div className="text-[10px] text-amber-300/90 flex items-start gap-1 font-mono pt-0.5">
                          <span className="text-amber-400 font-bold">↳</span>
                          <span>{r.next_reason}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : liveQuery ? (
                <div className="max-w-md w-full mt-3 p-3 rounded-2xl bg-slate-900/90 border border-sky-500/30 text-left animate-fade-in shadow-lg">
                  <div className="text-[10px] font-mono text-sky-400 font-bold uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping inline-block" />
                    <span>Live Search Inquiry</span>
                  </div>
                  <div className="text-xs font-mono text-slate-200 line-clamp-2">
                    {liveQuery}
                  </div>
                </div>
              ) : null}

              <p className="text-[11px] text-slate-400 mt-4 flex items-center justify-center gap-1.5">
                <span>🤖</span>
                <span>Playwright / Chrome RPA is executing live queries. If Google shows <b>"I'm not a robot"</b>, click it and the search will automatically re-run!</span>
              </p>
            </div>
          )}

          {/* ============================================================
              STAGE 4: FAILURE STATE
             ============================================================ */}
          {!loading && failed && (
            <div className="py-8 text-center space-y-4 animate-scale-in">
              <div className="w-16 h-16 rounded-full bg-rose-950/60 border border-rose-500/40 text-rose-400 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-8 h-8" />
              </div>
              <h4 className="text-base font-bold text-rose-400">
                Google Verification Failed
              </h4>
              <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                {errorMessage || "The RPA browser could not complete the verification process."}
              </p>
              <button
                onClick={runVerification}
                className="mt-2 py-2 px-5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs inline-flex items-center gap-2 border border-slate-700"
              >
                <RotateCw className="w-3.5 h-3.5" /> Retry Verification
              </button>
            </div>
          )}

          {/* ============================================================
              STAGE 5: RESULT VIEW (History, Comparison Matrix & Decision)
             ============================================================ */}
          {!loading && !failed && verificationData && (
            <div className="space-y-6 animate-fade-in">
              
              {/* Top Decision Banner */}
              <div className={`p-4 rounded-2xl border ${
                isRecommended
                  ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300 shadow-lg shadow-emerald-500/5'
                  : isManualReview
                  ? 'bg-amber-950/40 border-amber-500/40 text-amber-300 shadow-lg shadow-amber-500/5'
                  : isMismatch
                  ? 'bg-orange-950/40 border-orange-500/40 text-orange-300'
                  : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
              }`}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 font-black text-sm sm:text-base">
                    {isRecommended ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    ) : isManualReview ? (
                      <AlertTriangle className="w-5 h-5 text-amber-400" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-400" />
                    )}
                    <span>
                      {isRecommended
                        ? "✓ VERIFIED + ELIGIBLE → RECOMMEND"
                        : isManualReview
                        ? "⚠ MANUAL REVIEW REQUIRED"
                        : isMismatch
                        ? "⚠ REQUIREMENT MISMATCH → DO NOT RECOMMEND"
                        : isNotEligible
                        ? "✗ NOT ELIGIBLE → DO NOT RECOMMEND"
                        : "✗ NOT RECOMMENDED"}
                    </span>
                  </div>

                  <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-slate-900/80 border border-slate-700/60">
                    Confidence: {verificationData.confidence_score}%
                  </span>
                </div>

                <p className="text-xs opacity-90 leading-relaxed font-medium">
                  {verificationData.recommendation_reason}
                </p>
              </div>

              {/* 1. RPA Search History */}
              <div>
                <h4 className="text-xs font-black text-slate-300 uppercase tracking-wider mb-2.5 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-sky-400" /> RPA Search History ({verificationData.search_history?.length || 0} Searches)
                </h4>
                <div className="space-y-2">
                  {verificationData.search_history?.map((s, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 flex items-start justify-between gap-3 text-xs"
                    >
                      <div>
                        <span className="text-[10px] font-extrabold uppercase text-sky-400 block mb-0.5">
                          SEARCH #{s.search_number} — {s.label}
                        </span>
                        <span className="font-mono text-slate-200 text-xs font-medium">
                          {s.query}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 whitespace-nowrap">
                        Extracted {s.results_count} results
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 2. MySQL Database vs Google Requirements Comparison Matrix */}
              <div>
                <h4 className="text-xs font-black text-slate-300 uppercase tracking-wider mb-2.5 flex items-center gap-2">
                  <Database className="w-4 h-4 text-cyan-400" /> MySQL vs Google Requirements Comparison
                </h4>
                <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/50">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-900/90 text-slate-400 font-bold uppercase text-[10px] border-b border-slate-800">
                        <th className="py-2.5 px-3">Requirement</th>
                        <th className="py-2.5 px-3">MySQL Database</th>
                        <th className="py-2.5 px-3">Google Extracted</th>
                        <th className="py-2.5 px-3 text-center">Status</th>
                        <th className="py-2.5 px-3">Evidence & Source</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-mono">
                      {verificationData.comparison_matrix?.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                          <td className="py-2.5 px-3 font-sans font-semibold text-slate-200">
                            {row.requirement}
                          </td>
                          <td className="py-2.5 px-3 text-slate-400">
                            {row.mysql_database}
                          </td>
                          <td className="py-2.5 px-3 text-sky-300 font-semibold">
                            {row.google_extracted}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-md ${getStatusBadgeClass(row.status)}`}>
                              {row.status} {row.status === 'VERIFIED' ? '✓' : (row.status === 'MISMATCH' ? '✗' : '⚠')}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-sans text-xs min-w-[200px]">
                            {(() => {
                              const rawEvidence = row.evidence || 'Official Portal Guidelines';
                              const evidenceLabel = cleanEvidenceText(rawEvidence);
                              const sourceLink = getSourceUrl(row, scholarship?.official_url);
                              const domain = getDomainName(sourceLink);

                              return (
                                <div className="flex flex-col gap-1 items-start">
                                  <span className="text-slate-200 font-medium text-[11px] leading-tight" title={rawEvidence}>
                                    {evidenceLabel}
                                  </span>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <a
                                      href={sourceLink}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-mono bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 hover:text-sky-300 border border-sky-500/25 transition-all shadow-sm"
                                      title={`Visit verified source: ${sourceLink}`}
                                    >
                                      <span>{domain}</span>
                                      <ExternalLink className="w-2.5 h-2.5 flex-shrink-0" />
                                    </a>
                                    {row.source_type === 'OFFICIAL_GOVERNMENT' && (
                                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
                                        GOV
                                      </span>
                                    )}
                                    {row.source_type === 'OFFICIAL_PROVIDER' && (
                                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-purple-500/15 text-purple-400 border border-purple-500/25">
                                        OFFICIAL
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 3. Student Profile Compatibility */}
              {verificationData.eligibility_checks?.length > 0 && (
                <div>
                  <h4 className="text-xs font-black text-slate-300 uppercase tracking-wider mb-2.5 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" /> Student Profile Eligibility Checks
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {verificationData.eligibility_checks.map((chk, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between"
                      >
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">
                            {chk.parameter}
                          </span>
                          <span className="font-mono text-slate-200">
                            Student: {chk.student_value} <span className="text-slate-500">(Rule: {chk.rule})</span>
                          </span>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          chk.status === 'ELIGIBLE' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                        }`}>
                          {chk.status === 'ELIGIBLE' ? 'ELIGIBLE ✓' : 'NOT ELIGIBLE ✗'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. Audit Log Info Bar */}
              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 text-cyan-400 font-medium">
                    <Database className="w-4 h-4 text-cyan-400" />
                    <span>MySQL Audit: <strong className="text-slate-200 font-mono">{verificationData.run_id || 'Logged'}</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
                    <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                    <span>Excel: <strong className="text-slate-200 font-mono">Scholarship_Verification.xlsx</strong></span>
                  </div>
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  {verificationData.verified_at}
                </span>
              </div>

            </div>
          )}

        </div>

        {/* Modal Bottom Footer Actions */}
        <div className="pt-4 border-t border-slate-800/80 flex items-center justify-end gap-3">
          {!loading && !failed && isRecommended && onSelect && (
            isSubmitted ? (
              <button
                onClick={() => {
                  onClose();
                  window.location.href = '/dashboard/applications';
                }}
                className="py-2.5 px-5 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/25 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" /> Already Submitted • Track
              </button>
            ) : (
              <button
                onClick={() => {
                  onClose();
                  onSelect(scholarship);
                }}
                className="py-2.5 px-5 rounded-xl font-bold text-xs bg-gradient-to-r from-sky-400 via-sky-500 to-blue-600 hover:opacity-95 text-white shadow-lg shadow-sky-500/25 transition-all cursor-pointer"
              >
                Select Scholarship
              </button>
            )
          )}

          <button
            onClick={onClose}
            className="py-2.5 px-6 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs transition-all cursor-pointer shadow-md"
          >
            Close Verification
          </button>
        </div>

      </div>
    </div>
  );
}
