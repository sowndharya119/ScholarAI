import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  Award,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  Info,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Zap,
  Target,
  BarChart3,
  AlertCircle,
  Users,
  FileCheck2,
  DollarSign,
  GraduationCap
} from 'lucide-react';
import { GlassCard } from './GlassCard';

export default function ScholarshipPrioritizationView({ onApply, onSelectDetails }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [filterPriority, setFilterPriority] = useState('ALL');

  useEffect(() => {
    fetchPrioritizationData();
  }, []);

  const fetchPrioritizationData = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const response = await fetch('http://localhost:8000/api/v1/scholarships/prioritized-analysis', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) {
        throw new Error(`Server returned HTTP ${response.status}`);
      }
      const json = await response.json();
      setData(json);
    } catch (err) {
      console.error('Error fetching prioritization data:', err);
      setError('Could not load acceptance and effort analysis. Please ensure you are logged in and backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const toggleExpand = (id) => {
    setExpandedId(prev => (prev === id ? null : id));
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <div className="w-12 h-12 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
        <p className="text-sm font-medium text-slate-400 animate-pulse">
          Evaluating historical outcomes, competition density, and profile strength...
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 text-center rounded-3xl bg-red-500/10 border border-red-500/20 max-w-xl mx-auto my-12">
        <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
        <h4 className="text-base font-bold text-white mb-2">Analysis Unavailable</h4>
        <p className="text-xs text-red-200/80 mb-4">{error || 'Failed to load statistical models.'}</p>
        <button
          onClick={fetchPrioritizationData}
          className="px-4 py-2 rounded-xl text-xs font-semibold bg-red-500/20 hover:bg-red-500/30 text-white transition-all cursor-pointer"
        >
          Retry Analysis
        </button>
      </div>
    );
  }

  const { summary, scholarships } = data;

  const filteredScholarships = scholarships.filter(s => {
    if (filterPriority === 'ALL') return true;
    if (filterPriority === 'HIGH') return s.priority === 'High Priority' && !s.is_expired && !s.is_already_applied;
    if (filterPriority === 'ELIGIBLE') return s.is_eligible;
    if (filterPriority === 'APPLIED') return s.is_already_applied;
    if (filterPriority === 'CLOSED') return s.is_expired;
    return true;
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* SECTION 1: TOP SUMMARY KPI STRIP (Matches Backend Directly) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Evaluated & Matched Schemes */}
        <GlassCard className="p-5 flex items-center gap-4 bg-slate-900/60 border border-slate-800/80">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Target className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
              Evaluated Schemes
            </span>
            <div className="flex items-baseline gap-2">
              <strong className="text-2xl font-black text-white">
                {summary.total_evaluated || summary.total_matched}
              </strong>
              <span className="text-xs font-bold text-emerald-400">
                ({summary.total_eligible} Eligible)
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              {summary.already_applied_count} Already Applied • {summary.total_ineligible} Ineligible
            </span>
          </div>
        </GlassCard>

        {/* KPI 2: High Priority (Apply First) */}
        <GlassCard className="p-5 flex items-center gap-4 bg-slate-900/60 border border-emerald-500/20">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider block">
              Apply First
            </span>
            <strong className="text-2xl font-black text-emerald-400">
              {summary.high_priority_count}
            </strong>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              Open &amp; High Opportunity
            </span>
          </div>
        </GlassCard>

        {/* KPI 3: Top Profile Strength */}
        <GlassCard className="p-5 flex items-center gap-4 bg-slate-900/60 border border-slate-800/80">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
              Top Profile Strength
            </span>
            <strong className="text-2xl font-black text-white">
              {summary.top_profile_strength} <span className="text-xs font-normal text-slate-500">/ 100</span>
            </strong>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              Highest actual scheme score
            </span>
          </div>
        </GlassCard>

        {/* KPI 4: Top Opportunity */}
        <GlassCard className="p-5 flex items-center gap-4 bg-slate-900/60 border border-slate-800/80">
          <div className="w-12 h-12 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
              Top Opportunity
            </span>
            <strong className="text-xs font-bold text-slate-200 block truncate" title={summary.best_opportunity}>
              {summary.best_opportunity}
            </strong>
            <span className="text-[10px] text-violet-400 font-semibold block mt-0.5">
              Validated Statistical Model
            </span>
          </div>
        </GlassCard>
      </div>

      {/* FILTER BUTTONS & CONTROLS */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-indigo-400" />
            Scholarship Prioritisation Ranking
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Ranked by individual acceptance probability, historical selection rate, and deadline urgency.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-slate-950/70 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setFilterPriority('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${filterPriority === 'ALL' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
          >
            All ({scholarships.length})
          </button>
          <button
            onClick={() => setFilterPriority('HIGH')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${filterPriority === 'HIGH' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
          >
            High Priority ({summary.high_priority_count})
          </button>
          <button
            onClick={() => setFilterPriority('ELIGIBLE')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${filterPriority === 'ELIGIBLE' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
          >
            Eligible ({summary.total_eligible})
          </button>
          <button
            onClick={() => setFilterPriority('APPLIED')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${filterPriority === 'APPLIED' ? 'bg-cyan-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
          >
            Applied ({summary.already_applied_count})
          </button>
          <button
            onClick={() => setFilterPriority('CLOSED')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${filterPriority === 'CLOSED' ? 'bg-rose-700 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
          >
            Closed
          </button>
        </div>
      </div>

      {/* SECTION 2: PRIORITIZED SCHOLARSHIP CARDS */}
      <div className="space-y-5">
        {filteredScholarships.map((sch, index) => {
          const isExpanded = expandedId === sch.id;
          const isHigh = sch.priority === 'High Priority' && !sch.is_expired && !sch.is_already_applied;
          const isMed = sch.priority === 'Medium Priority';
          const isExpired = sch.is_expired;
          const isApplied = sch.is_already_applied;

          return (
            <GlassCard
              key={sch.id}
              className={`p-6 bg-slate-900/60 border transition-all duration-200 ${isHigh ? 'border-emerald-500/30 hover:border-emerald-500/50 shadow-emerald-950/20 shadow-lg' : isExpired ? 'border-slate-800/60 opacity-80' : isMed ? 'border-indigo-500/30 hover:border-indigo-500/50' : 'border-slate-800 hover:border-slate-700'}`}
            >
              {/* Card Header & Priority Pill */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {/* Rank Badge */}
                    <span className="w-6 h-6 rounded-lg bg-slate-800 text-slate-300 font-bold text-xs flex items-center justify-center">
                      #{index + 1}
                    </span>

                    {/* Expired / Renewal / Priority Tier Badge */}
                    {isExpired ? (
                      <span className="px-3 py-1 rounded-full text-xs font-black tracking-wide uppercase border bg-rose-500/10 text-rose-400 border-rose-500/30 flex items-center gap-1.5">
                        <XCircle className="w-3.5 h-3.5" />
                        Application Closed
                      </span>
                    ) : sch.is_renewal ? (
                      <span className="px-3 py-1 rounded-full text-xs font-black tracking-wide uppercase border bg-indigo-500/10 text-indigo-400 border-indigo-500/30 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        Renewal Cycle
                      </span>
                    ) : (
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-black tracking-wide uppercase border flex items-center gap-1.5 ${isHigh ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 shadow-sm shadow-emerald-500/10' : isMed ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30' : 'bg-slate-800 text-slate-400 border-slate-700'}`}
                      >
                        {isHigh ? <Zap className="w-3.5 h-3.5" /> : <TrendingUp className="w-3.5 h-3.5" />}
                        {sch.priority_action}
                      </span>
                    )}

                    {/* Eligibility Badge */}
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${sch.is_eligible ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border-rose-500/20'}`}>
                      {sch.is_eligible ? 'Eligible Match' : 'Ineligible'}
                    </span>

                    {/* Effort Badge */}
                    {!isExpired && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800/80 text-slate-300 border border-slate-700/60">
                        ⚡ {sch.effort.level}
                      </span>
                    )}

                    {/* Already Applied Status Badge */}
                    {isApplied && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 flex items-center gap-1 shadow-sm">
                        <CheckCircle2 className="w-3 h-3 text-cyan-400" />
                        <span>Applied ({sch.application_status || 'Submitted'})</span>
                      </span>
                    )}
                  </div>

                  <h4 className="text-lg font-bold text-white hover:text-indigo-300 transition-colors">
                    {sch.scholarship_name}
                  </h4>
                  <p className="text-xs text-slate-400 flex items-center gap-2">
                    <span>Provided by <strong className="text-slate-300">{sch.provider}</strong></span>
                    <span>•</span>
                    <span className={`flex items-center gap-1 font-semibold ${isExpired ? 'text-rose-400' : 'text-slate-300'}`}>
                      <Clock className="w-3 h-3" /> {sch.deadline} ({sch.deadline_label})
                    </span>
                  </p>
                </div>

                {/* Award Amount Pill */}
                <div className="flex lg:flex-col items-center lg:items-end justify-between gap-1">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Award Value</span>
                  <span className="text-xl font-black text-emerald-400 tracking-tight">
                    {sch.amount}
                  </span>
                </div>
              </div>

              {/* Card Metrics Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-4 border-b border-slate-800/80">
                {/* Metric 1: Individual Acceptance Probability */}
                <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800/80">
                  <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1 mb-1">
                    <Target className="w-3 h-3 text-emerald-400" />
                    Individual Odds
                  </span>
                  <div className="flex items-baseline gap-2">
                    <strong className={`text-2xl font-black ${sch.acceptance_probability >= 70 ? 'text-emerald-400' : sch.acceptance_probability >= 50 ? 'text-indigo-400' : 'text-amber-400'}`}>
                      {sch.acceptance_probability}%
                    </strong>
                  </div>
                  <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">
                    Personalized Statistical Odds
                  </span>
                  <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${sch.acceptance_probability >= 70 ? 'bg-emerald-500' : sch.acceptance_probability >= 50 ? 'bg-indigo-500' : 'bg-amber-500'}`}
                      style={{ width: `${sch.acceptance_probability}%` }}
                    />
                  </div>
                </div>

                {/* Metric 2: Profile Strength */}
                <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800/80">
                  <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1 mb-1">
                    <Award className="w-3 h-3 text-indigo-400" />
                    Profile Strength
                  </span>
                  <div className="flex items-baseline gap-2">
                    <strong className="text-2xl font-black text-white">
                      {sch.profile_strength}
                    </strong>
                    <span className="text-xs text-slate-400">/ 100</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">
                    Scheme-Specific Score
                  </span>
                  <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
                    <div
                      className="h-full bg-indigo-500 rounded-full"
                      style={{ width: `${sch.profile_strength}%` }}
                    />
                  </div>
                </div>

                {/* Metric 3: Historical Selection Rate */}
                <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800/80">
                  <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1 mb-1">
                    <Users className="w-3 h-3 text-cyan-400" />
                    Selection Rate
                  </span>
                  <div className="flex items-baseline gap-2">
                    <strong className="text-2xl font-black text-cyan-400">
                      {sch.historical_selection_rate}%
                    </strong>
                  </div>
                  <span className="text-[10px] text-slate-400 block mt-1 font-medium">
                    {sch.competition.selected} Approved • {sch.competition.rejected} Rejected
                  </span>
                </div>

                {/* Metric 4: Competition & Award Quota */}
                <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800/80">
                  <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1 mb-1">
                    <BarChart3 className="w-3 h-3 text-violet-400" />
                    Competition
                  </span>
                  <div className="flex items-baseline gap-2">
                    <strong className="text-sm font-bold text-slate-200">
                      {sch.competition.level}
                    </strong>
                  </div>
                  <span className="text-[10px] text-violet-400 font-semibold block mt-1">
                    {sch.competition.total_applicants} Applicants / ~{sch.competition.award_quota} Grants
                  </span>
                </div>
              </div>

              {/* Contextual Box: Why this recommendation? */}
              <div className="mt-4 p-4 rounded-2xl bg-slate-950/50 border border-slate-800/70">
                <h5 className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5 mb-2">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  Why This Opportunity? (Explainable Decision Support)
                </h5>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {sch.why_recommended.map((insight, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{insight}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Expandable Explanation Drawer */}
              {isExpanded && (
                <div className="mt-4 p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4 animate-in fade-in zoom-in-98 duration-150">
                  <h6 className="text-xs font-extrabold uppercase text-slate-400 tracking-wider">
                    Detailed Statistical Calculation Breakdown
                  </h6>

                  {/* Factor Breakdown Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                      <span className="text-[10px] text-slate-400 block font-semibold">1. Academic (Weight 40%)</span>
                      <strong className="text-white text-base block mt-0.5">
                        {sch.strength_breakdown.academic} <span className="text-xs text-slate-500">/ 40 pts</span>
                      </strong>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                      <span className="text-[10px] text-slate-400 block font-semibold">2. Financial Need (Weight 25%)</span>
                      <strong className="text-emerald-400 text-base block mt-0.5">
                        {sch.strength_breakdown.financial} <span className="text-xs text-slate-500">/ 25 pts</span>
                      </strong>
                      <span className="text-[10px] text-slate-400 block mt-1 truncate">
                        {sch.income_status}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                      <span className="text-[10px] text-slate-400 block font-semibold">3. Documents (Weight 20%)</span>
                      <strong className="text-white text-base block mt-0.5">
                        {sch.strength_breakdown.documents} <span className="text-xs text-slate-500">/ 20 pts</span>
                      </strong>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                      <span className="text-[10px] text-slate-400 block font-semibold">4. Profile (Weight 15%)</span>
                      <strong className="text-white text-base block mt-0.5">
                        {sch.strength_breakdown.completeness} <span className="text-xs text-slate-500">/ 15 pts</span>
                      </strong>
                    </div>
                  </div>

                  {/* Admin Outcome Stats Table (Point 3: Approved, Rejected, Pending separated) */}
                  <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                      <span className="text-slate-400 font-medium">
                        Actual MySQL Application Records:
                      </span>
                      <strong className="text-white">
                        {sch.competition.total_applicants} Total Applicants
                      </strong>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-3">
                        <span className="text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                          {sch.competition.selected} Approved
                        </span>
                        <span className="text-rose-400 font-bold bg-rose-500/10 px-2 py-0.5 rounded-md border border-rose-500/20">
                          {sch.competition.rejected} Rejected
                        </span>
                        <span className="text-amber-400 font-bold bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20">
                          {sch.competition.pending} Pending
                        </span>
                      </div>
                      <div className="text-slate-400">
                        Provider Quota: <strong className="text-slate-200">~{sch.competition.award_quota} Grants</strong>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Actions Footer */}
              <div className="mt-4 pt-3 flex flex-col sm:flex-row items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => toggleExpand(sch.id)}
                  className="text-xs text-slate-400 hover:text-slate-200 transition-colors flex items-center gap-1 font-semibold cursor-pointer"
                >
                  {isExpanded ? (
                    <>
                      <ChevronUp className="w-4 h-4" />
                      Hide Calculation Factors
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-4 h-4" />
                      View Detailed Calculation Factors
                    </>
                  )}
                </button>

                {/* Point 4 & 8: Expired scholarships display Application Closed and disable application actions */}
                {isApplied ? (
                  <div className="px-4 py-2.5 rounded-xl text-xs font-bold text-cyan-400 bg-cyan-500/10 border border-cyan-500/30 flex items-center gap-1.5 shadow-sm">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                    <span>Dossier Submitted ({sch.application_status || 'Under Review'})</span>
                  </div>
                ) : isExpired ? (
                  <div className="px-4 py-2.5 rounded-xl text-xs font-bold text-rose-400 bg-rose-500/10 border border-rose-500/30 flex items-center gap-1.5 cursor-not-allowed select-none">
                    <XCircle className="w-4 h-4 text-rose-400" />
                    <span>Application Closed (Cycle Concluded)</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onApply && onApply(sch)}
                    className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-lg ${isHigh ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-950/40' : 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-indigo-950/40'}`}
                  >
                    <span>{sch.is_renewal ? 'Start Renewal RPA Verification' : 'Select & Start RPA Verification'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}
