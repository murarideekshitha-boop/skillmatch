import { Check, Minus } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Candidate, Job, ReviewStatus } from '../types';

interface CompareViewProps {
  jobs: Job[];
  candidates: Candidate[];
  initialSelectedIds: string[];
  blindMode: boolean;
  onUpdateReview: (candidateId: string, reviewStatus: ReviewStatus, recruiterNotes: string) => Promise<void>;
  onOpenCandidate: (candidate: Candidate) => void;
}

const BAR_COLORS = ['#1d4ed8', '#0f766e', '#b45309'];

export function CompareView({
  jobs,
  candidates,
  initialSelectedIds,
  blindMode,
  onUpdateReview,
  onOpenCandidate,
}: CompareViewProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    if (initialSelectedIds.length >= 2) return initialSelectedIds.slice(0, 3);
    return candidates.slice(0, 3).map((c) => c.id);
  });

  useEffect(() => {
    if (initialSelectedIds.length >= 2) {
      setSelectedIds(initialSelectedIds.slice(0, 3));
    }
  }, [initialSelectedIds]);

  const activeCandidates = selectedIds
    .map((id) => candidates.find((c) => c.id === id))
    .filter((c): c is Candidate => Boolean(c));

  const toggleId = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const sharedJob =
    activeCandidates.length > 0
      ? jobs.find((j) => j.id === activeCandidates[0].jobId) || jobs[0]
      : jobs[0];

  const skillChecklist = sharedJob
    ? Array.from(new Set([...sharedJob.requiredSkills, ...sharedJob.preferredSkills])).slice(0, 14)
    : Array.from(new Set(activeCandidates.flatMap((c) => c.matchedSkills))).slice(0, 12);

  const chartData = [
    {
      metric: 'Overall',
      ...Object.fromEntries(
        activeCandidates.map((c) => [blindMode ? c.blindLabel : c.fullName, c.overallScore]),
      ),
    },
    {
      metric: 'Skills',
      ...Object.fromEntries(
        activeCandidates.map((c) => [blindMode ? c.blindLabel : c.fullName, c.skillsMatchScore]),
      ),
    },
    {
      metric: 'Experience',
      ...Object.fromEntries(
        activeCandidates.map((c) => [blindMode ? c.blindLabel : c.fullName, c.experienceMatchScore]),
      ),
    },
    {
      metric: 'Education',
      ...Object.fromEntries(
        activeCandidates.map((c) => [blindMode ? c.blindLabel : c.fullName, c.educationMatchScore]),
      ),
    },
  ];

  const hasSkill = (cand: Candidate, skill: string) => {
    const target = skill.toLowerCase();
    return (
      cand.matchedSkills.some((s) => s.toLowerCase().includes(target) || target.includes(s.toLowerCase())) ||
      cand.skills.some((s) => s.toLowerCase().includes(target) || target.includes(s.toLowerCase()))
    );
  };

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-slate-200">
        <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900">
          Candidate Comparison
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Select up to 3 screened profiles to compare rubric scores, skill coverage, and hiring gaps side by side.
        </p>
      </div>

      {candidates.length < 2 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-sm font-semibold text-slate-900">Screen at least 2 candidates to compare</p>
          <p className="text-xs text-slate-500 mt-1">
            Once two or more resumes are evaluated, you can compare their weighted rubric scores and skill coverage here.
          </p>
        </div>
      ) : (
        <>
          {/* Candidate Picker */}
          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-600 mb-3">
              Select 2–3 applicants ({selectedIds.length}/3 selected)
            </p>
            <div className="flex flex-wrap gap-2">
              {candidates.map((cand) => {
                const active = selectedIds.includes(cand.id);
                return (
                  <button
                    key={cand.id}
                    type="button"
                    onClick={() => toggleId(cand.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {blindMode ? cand.blindLabel : cand.fullName} ·{' '}
                    <span className="font-mono tabular-nums">{cand.overallScore}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {activeCandidates.length >= 2 && (
            <>
              {/* Score Comparison Chart */}
              <section className="bg-white border border-slate-200 rounded-xl p-6">
                <h2 className="text-base font-semibold text-slate-900 mb-1">
                  Rubric score comparison
                </h2>
                <p className="text-xs text-slate-500 mb-6">
                  Grouped comparison across Overall, Skills (50%), Experience (35%), and Education (15%).
                </p>
                <div className="h-[280px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="metric" tick={{ fill: '#475569', fontSize: 12 }} axisLine={{ stroke: '#cbd5e1' }} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }} />
                      {activeCandidates.map((cand, idx) => {
                        const label = blindMode ? cand.blindLabel : cand.fullName;
                        return (
                          <Bar
                            key={cand.id}
                            dataKey={label}
                            fill={BAR_COLORS[idx % BAR_COLORS.length]}
                            radius={[5, 5, 0, 0]}
                            maxBarSize={44}
                          />
                        );
                      })}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              {/* Side-by-Side Matrix */}
              <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70">
                        <th className="py-3.5 px-6 text-xs font-medium text-slate-500 w-48">
                          Criterion
                        </th>
                        {activeCandidates.map((cand) => (
                          <th key={cand.id} className="py-3.5 px-5 min-w-[220px]">
                            <button
                              type="button"
                              onClick={() => onOpenCandidate(cand)}
                              className="text-left group cursor-pointer"
                            >
                              <p className="text-sm font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
                                {blindMode ? cand.blindLabel : cand.fullName}
                              </p>
                              <p className="text-xs font-normal text-slate-500 mt-0.5 truncate max-w-[210px]">
                                {cand.jobTitle}
                              </p>
                            </button>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      <tr>
                        <td className="py-3 px-6 text-xs font-medium text-slate-500">Overall score</td>
                        {activeCandidates.map((cand) => (
                          <td key={cand.id} className="py-3 px-5 font-mono font-semibold text-slate-900 tabular-nums">
                            {cand.overallScore}/100 ·{' '}
                            <span
                              className={`font-sans text-xs font-medium ${
                                cand.recommendation === 'Strong Match'
                                  ? 'text-emerald-700'
                                  : cand.recommendation === 'Consider'
                                    ? 'text-amber-700'
                                    : 'text-red-700'
                              }`}
                            >
                              {cand.recommendation}
                            </span>
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-3 px-6 text-xs font-medium text-slate-500">Experience</td>
                        {activeCandidates.map((cand) => (
                          <td key={cand.id} className="py-3 px-5 text-slate-700 font-mono text-xs tabular-nums">
                            {cand.yearsOfExperience} years
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-3 px-6 text-xs font-medium text-slate-500">Education</td>
                        {activeCandidates.map((cand) => (
                          <td key={cand.id} className="py-3 px-5 text-xs text-slate-700 leading-relaxed">
                            {cand.education[0]
                              ? `${cand.education[0].degree} · ${cand.education[0].institution}`
                              : 'Not specified'}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-3 px-6 text-xs font-medium text-slate-500 align-top">Top strengths</td>
                        {activeCandidates.map((cand) => (
                          <td key={cand.id} className="py-3 px-5 text-xs text-slate-700 align-top leading-relaxed">
                            {cand.strengths.slice(0, 2).join(' · ') || '—'}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-3 px-6 text-xs font-medium text-slate-500 align-top">Key gaps</td>
                        {activeCandidates.map((cand) => (
                          <td key={cand.id} className="py-3 px-5 text-xs text-slate-700 align-top leading-relaxed">
                            {cand.gaps.slice(0, 2).join(' · ') || 'No major gaps flagged'}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-3 px-6 text-xs font-medium text-slate-500">Review action</td>
                        {activeCandidates.map((cand) => (
                          <td key={cand.id} className="py-3 px-5">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  void onUpdateReview(cand.id, 'shortlisted', cand.recruiterNotes)
                                }
                                className={`px-3 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                                  cand.reviewStatus === 'shortlisted'
                                    ? 'bg-emerald-700 text-white border-emerald-700'
                                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                }`}
                              >
                                {cand.reviewStatus === 'shortlisted' ? 'Shortlisted' : 'Shortlist'}
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenCandidate(cand)}
                                className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                              >
                                Profile
                              </button>
                            </div>
                          </td>
                        ))}
                      </tr>

                      {/* Skill Coverage Rows */}
                      {skillChecklist.length > 0 && (
                        <>
                          <tr className="bg-slate-50/70">
                            <td
                              colSpan={activeCandidates.length + 1}
                              className="py-2.5 px-6 text-xs font-semibold text-slate-700"
                            >
                              Skill coverage matrix{sharedJob ? ` (${sharedJob.title})` : ''}
                            </td>
                          </tr>
                          {skillChecklist.map((skill) => (
                            <tr key={skill}>
                              <td className="py-2.5 px-6 text-xs text-slate-700">{skill}</td>
                              {activeCandidates.map((cand) => {
                                const covered = hasSkill(cand, skill);
                                return (
                                  <td key={cand.id} className="py-2.5 px-5">
                                    {covered ? (
                                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                                        <Check className="w-3.5 h-3.5" />
                                        Covered
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                                        <Minus className="w-3.5 h-3.5" />
                                        Missing
                                      </span>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}
