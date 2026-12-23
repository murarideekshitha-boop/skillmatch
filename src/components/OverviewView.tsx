import { ArrowUpRight, Briefcase, FilePlus2, GitCompare, Plus } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Candidate, EvaluationLog, Job, NavSection } from '../types';
import { formatDateShort } from '../lib/validation';

interface OverviewViewProps {
  jobs: Job[];
  candidates: Candidate[];
  evaluationLogs: EvaluationLog[];
  blindMode: boolean;
  seeding: boolean;
  onSeedSamples: () => Promise<void>;
  onNavigate: (section: NavSection) => void;
  onOpenCandidate: (candidate: Candidate) => void;
}

export function OverviewView({
  jobs,
  candidates,
  evaluationLogs,
  blindMode,
  seeding,
  onSeedSamples,
  onNavigate,
  onOpenCandidate,
}: OverviewViewProps) {
  const openJobsCount = jobs.filter((j) => j.status === 'open').length;
  const strongMatches = candidates.filter((c) => c.recommendation === 'Strong Match').length;
  const shortlistedCount = candidates.filter((c) => c.reviewStatus === 'shortlisted').length;
  const avgScore =
    candidates.length > 0
      ? Math.round(candidates.reduce((sum, c) => sum + c.overallScore, 0) / candidates.length)
      : 0;

  const distributionData = [
    {
      label: 'Strong Match (75+)',
      count: candidates.filter((c) => c.overallScore >= 75).length,
      color: '#15803d',
    },
    {
      label: 'Consider (50–74)',
      count: candidates.filter((c) => c.overallScore >= 50 && c.overallScore < 75).length,
      color: '#b45309',
    },
    {
      label: 'Weak Fit (<50)',
      count: candidates.filter((c) => c.overallScore < 50).length,
      color: '#b91c1c',
    },
  ];

  const reviewBreakdown = [
    { label: 'Pending review', count: candidates.filter((c) => c.reviewStatus === 'pending').length },
    { label: 'Shortlisted', count: shortlistedCount },
    { label: 'On hold', count: candidates.filter((c) => c.reviewStatus === 'hold').length },
    { label: 'Declined', count: candidates.filter((c) => c.reviewStatus === 'declined').length },
  ];

  const recentCandidates = [...candidates].slice(0, 6);
  const passedEvals = evaluationLogs.filter((l) => l.passed).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900">
            Recruitment Overview
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Monitor active openings, screening score distributions, and pending human-reviewed shortlists.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {jobs.length === 0 && (
            <button
              type="button"
              onClick={onSeedSamples}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {seeding ? 'Loading samples...' : 'Load sample jobs'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('candidates')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4" />
            Screen resume
          </button>
        </div>
      </div>

      {/* KPI Strip — flat hairline dividers, tabular figures */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-6">
          <p className="text-xs font-medium text-slate-500">Open jobs</p>
          <p className="text-3xl font-mono font-semibold text-slate-900 tabular-nums mt-2">
            {openJobsCount}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">{jobs.length} total requisitions</p>
        </div>
        <div className="p-6">
          <p className="text-xs font-medium text-slate-500">Candidates screened</p>
          <p className="text-3xl font-mono font-semibold text-slate-900 tabular-nums mt-2">
            {candidates.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {candidates.length > 0 ? `Average score ${avgScore}/100` : 'No resumes uploaded yet'}
          </p>
        </div>
        <div className="p-6">
          <p className="text-xs font-medium text-slate-500">Strong matches</p>
          <p className="text-3xl font-mono font-semibold text-emerald-700 tabular-nums mt-2">
            {strongMatches}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">Rubric score 75 or higher</p>
        </div>
        <div className="p-6">
          <p className="text-xs font-medium text-slate-500">Shortlisted</p>
          <p className="text-3xl font-mono font-semibold text-blue-700 tabular-nums mt-2">
            {shortlistedCount}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {evaluationLogs.length > 0
              ? `${passedEvals}/${evaluationLogs.length} QA checks passed`
              : 'Human-reviewed decisions'}
          </p>
        </div>
      </div>

      {/* Main Analytics Split */}
      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Screening score distribution</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Rubric weighting: Skills 50% · Experience 35% · Education 15%
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('compare')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <GitCompare className="w-3.5 h-3.5" />
              Compare top profiles
            </button>
          </div>
          {candidates.length === 0 ? (
            <div className="flex-1 min-h-[220px] flex flex-col items-center justify-center text-center bg-slate-50/60 border border-dashed border-slate-200 rounded-lg p-6">
              <Briefcase className="w-5 h-5 text-slate-400 mb-2" />
              <p className="text-sm font-medium text-slate-700">No screening data yet</p>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Add a job opening and screen your first PDF, DOCX, or sample resume to visualize score tiers.
              </p>
            </div>
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={distributionData} margin={{ top: 8, right: 16, left: -16, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#475569', fontSize: 12 }} axisLine={{ stroke: '#cbd5e1' }} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: '#f1f5f9' }}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '12px',
                      boxShadow: '0 4px 12px rgba(15,23,42,0.06)',
                    }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={64}>
                    {distributionData.map((entry) => (
                      <Cell key={entry.label} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-slate-900">Human review status</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              AI recommendations never auto-reject candidates.
            </p>
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {reviewBreakdown.map((item) => {
              const pct = candidates.length > 0 ? Math.round((item.count / candidates.length) * 100) : 0;
              return (
                <div key={item.label} className="py-3.5 first:pt-0">
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="text-slate-700">{item.label}</span>
                    <span className="font-mono text-xs text-slate-600 tabular-nums">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-700 rounded-full transition-transform origin-left duration-200"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="pt-4 mt-2 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Course architecture & QA checks</span>
            <button
              type="button"
              onClick={() => onNavigate('pipeline')}
              className="inline-flex items-center gap-1 font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Inspect pipeline
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      </div>

      {/* Recent Screened Candidates Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Recently screened applicants</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select any row to inspect explainable scores, skill gaps, and interview questions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('candidates')}
            className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            View all candidates
          </button>
        </div>

        {recentCandidates.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-800">No candidates screened yet</p>
            <p className="text-xs text-slate-500 mt-1 mb-5">
              {jobs.length === 0
                ? 'Start by loading the sample job descriptions or creating your first opening.'
                : 'Head to Candidates to upload a PDF/DOCX resume or run a sample profile.'}
            </p>
            <button
              type="button"
              onClick={() => (jobs.length === 0 ? onNavigate('jobs') : onNavigate('candidates'))}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {jobs.length === 0 ? 'Create first job' : 'Upload first resume'}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-6 whitespace-nowrap">Applicant</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Role</th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-right">Score</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Recommendation</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Review</th>
                  <th className="py-2.5 px-6 whitespace-nowrap text-right">Screened</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentCandidates.map((cand) => {
                  const recColor =
                    cand.recommendation === 'Strong Match'
                      ? 'text-emerald-700'
                      : cand.recommendation === 'Consider'
                        ? 'text-amber-700'
                        : 'text-red-700';
                  return (
                    <tr
                      key={cand.id}
                      onClick={() => onOpenCandidate(cand)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-6 font-medium text-slate-900 whitespace-nowrap">
                        {blindMode ? cand.blindLabel : cand.fullName}
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-[220px] truncate">
                        {cand.jobTitle}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-medium text-slate-900 tabular-nums whitespace-nowrap">
                        {cand.overallScore}
                      </td>
                      <td className={`py-3 px-4 text-xs font-medium whitespace-nowrap ${recColor}`}>
                        {cand.recommendation}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 capitalize whitespace-nowrap">
                        {cand.reviewStatus}
                      </td>
                      <td className="py-3 px-6 text-right text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDateShort(cand.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
