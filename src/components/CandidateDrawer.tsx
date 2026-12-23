import { Check, RefreshCw, ShieldCheck, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Candidate, ReviewStatus } from '../types';
import { formatDateShort } from '../lib/validation';

interface CandidateDrawerProps {
  candidate: Candidate | null;
  blindMode: boolean;
  onClose: () => void;
  onUpdateReview: (candidateId: string, reviewStatus: ReviewStatus, recruiterNotes: string) => Promise<void>;
  onRescreen: (candidate: Candidate) => Promise<void>;
  onDelete: (candidateId: string) => Promise<void>;
}

type DrawerTab = 'screening' | 'profile' | 'interview' | 'trace';

export function CandidateDrawer({
  candidate,
  blindMode,
  onClose,
  onUpdateReview,
  onRescreen,
  onDelete,
}: CandidateDrawerProps) {
  const [tab, setTab] = useState<DrawerTab>('screening');
  const [reviewStatus, setReviewStatus] = useState<ReviewStatus>('pending');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [rescreening, setRescreening] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (candidate) {
      setReviewStatus(candidate.reviewStatus);
      setNotes(candidate.recruiterNotes || '');
      setTab('screening');
      setConfirmDelete(false);
      setActionError(null);
      setSavedNotice(false);
    }
  }, [candidate]);

  if (!candidate) return null;

  const displayName = blindMode ? candidate.blindLabel : candidate.fullName;
  const recColor =
    candidate.recommendation === 'Strong Match'
      ? 'text-emerald-700'
      : candidate.recommendation === 'Consider'
        ? 'text-amber-700'
        : 'text-red-700';

  const handleSaveReview = async (nextStatus?: ReviewStatus) => {
    const targetStatus = nextStatus ?? reviewStatus;
    setReviewStatus(targetStatus);
    setSaving(true);
    setActionError(null);
    setSavedNotice(false);
    try {
      await onUpdateReview(candidate.id, targetStatus, notes.trim());
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not save recruiter decision.');
    } finally {
      setSaving(false);
    }
  };

  const handleRescreen = async () => {
    setRescreening(true);
    setActionError(null);
    try {
      await onRescreen(candidate);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Re-screening failed.');
    } finally {
      setRescreening(false);
    }
  };

  const scoreBars = [
    { label: 'Skills match (50% weight)', score: candidate.skillsMatchScore },
    { label: 'Experience alignment (35% weight)', score: candidate.experienceMatchScore },
    { label: 'Education fit (15% weight)', score: candidate.educationMatchScore },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <div
        className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative w-full max-w-2xl bg-white h-full border-l border-slate-200 flex flex-col shadow-xl">
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="text-xl font-display font-bold text-slate-900 truncate">
                {displayName}
              </h2>
              <span className={`text-xs font-semibold ${recColor}`}>
                {candidate.recommendation}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {candidate.jobTitle} · {candidate.sourceFileName} ({candidate.sourceFileType.toUpperCase()}) · Screened{' '}
              {formatDateShort(candidate.createdAt)}
            </p>
            {!blindMode && (candidate.email || candidate.location) && (
              <p className="text-xs text-slate-600 mt-1">
                {[candidate.email, candidate.phone, candidate.location].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <p className="text-2xl font-mono font-semibold text-slate-900 tabular-nums leading-none">
                {candidate.overallScore}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">out of 100</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              aria-label="Close drawer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sub-navigation tabs */}
        <div className="px-6 pt-3 border-b border-slate-200 flex items-center gap-5 overflow-x-auto bg-slate-50/60">
          {(
            [
              ['screening', 'Screening'],
              ['profile', 'Parsed profile'],
              ['interview', 'Interview & ethics'],
              ['trace', 'Agent trace'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`pb-3 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === key
                  ? 'border-blue-700 text-blue-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {actionError && (
            <div role="alert" className="px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {actionError}
            </div>
          )}

          {tab === 'screening' && (
            <>
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">Weighted rubric breakdown</h3>
                <div className="space-y-3">
                  {scoreBars.map((bar) => (
                    <div key={bar.label}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-slate-600">{bar.label}</span>
                        <span className="font-mono font-medium text-slate-900 tabular-nums">
                          {bar.score}/100
                        </span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            bar.score >= 75
                              ? 'bg-emerald-700'
                              : bar.score >= 50
                                ? 'bg-amber-600'
                                : 'bg-red-700'
                          }`}
                          style={{ width: `${bar.score}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="pt-5 border-t border-slate-100">
                <h3 className="text-sm font-semibold text-slate-900 mb-2">Explainable rationale</h3>
                <p className="text-sm text-slate-700 leading-relaxed">{candidate.explanation}</p>
              </section>

              <section className="grid sm:grid-cols-2 gap-6 pt-5 border-t border-slate-100">
                <div>
                  <h3 className="text-xs font-semibold text-emerald-800 mb-2">
                    Matched skills ({candidate.matchedSkills.length})
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {candidate.matchedSkills.length > 0
                      ? candidate.matchedSkills.join(' · ')
                      : 'None directly matched'}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-red-800 mb-2">
                    Missing or unclear ({candidate.missingSkills.length})
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {candidate.missingSkills.length > 0
                      ? candidate.missingSkills.join(' · ')
                      : 'All core criteria covered'}
                  </p>
                </div>
              </section>

              <section className="grid sm:grid-cols-2 gap-6 pt-5 border-t border-slate-100">
                <div>
                  <h3 className="text-xs font-semibold text-slate-900 mb-2">Key strengths</h3>
                  <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-4">
                    {candidate.strengths.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-900 mb-2">Identified gaps</h3>
                  <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-4">
                    {candidate.gaps.length > 0 ? (
                      candidate.gaps.map((item, idx) => <li key={idx}>{item}</li>)
                    ) : (
                      <li className="text-slate-500">No major gaps flagged</li>
                    )}
                  </ul>
                </div>
              </section>
            </>
          )}

          {tab === 'profile' && (
            <>
              <section>
                <h3 className="text-sm font-semibold text-slate-900 mb-1.5">Extracted summary</h3>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {candidate.summary || 'No summary extracted from resume.'}
                </p>
                <p className="text-xs text-slate-500 mt-2 font-mono tabular-nums">
                  Estimated experience: {candidate.yearsOfExperience} years
                </p>
              </section>

              <section className="pt-5 border-t border-slate-100">
                <h3 className="text-sm font-semibold text-slate-900 mb-2">
                  Extracted skills ({candidate.skills.length})
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {candidate.skills.length > 0 ? candidate.skills.join(' · ') : 'No skills extracted.'}
                </p>
              </section>

              <section className="pt-5 border-t border-slate-100">
                <h3 className="text-sm font-semibold text-slate-900 mb-3">Work experience</h3>
                {candidate.experience.length === 0 ? (
                  <p className="text-sm text-slate-500">No work experience entries extracted.</p>
                ) : (
                  <div className="space-y-4">
                    {candidate.experience.map((exp, idx) => (
                      <div key={idx} className="pb-4 border-b border-slate-100 last:border-b-0 last:pb-0">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p className="text-sm font-semibold text-slate-900">
                            {exp.role} · <span className="font-normal text-slate-700">{exp.company}</span>
                          </p>
                          <span className="text-xs text-slate-500">{exp.duration}</span>
                        </div>
                        {exp.highlights && (
                          <p className="text-sm text-slate-600 leading-relaxed mt-1">{exp.highlights}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="pt-5 border-t border-slate-100">
                <h3 className="text-sm font-semibold text-slate-900 mb-3">Education & certifications</h3>
                {candidate.education.length === 0 ? (
                  <p className="text-sm text-slate-500">No education entries extracted.</p>
                ) : (
                  <div className="space-y-2 mb-4">
                    {candidate.education.map((edu, idx) => (
                      <p key={idx} className="text-sm text-slate-700">
                        <span className="font-medium text-slate-900">{edu.degree}</span> · {edu.institution}
                        {edu.year ? ` (${edu.year})` : ''}
                      </p>
                    ))}
                  </div>
                )}
                {candidate.certifications.length > 0 && (
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">Certifications:</span>{' '}
                    {candidate.certifications.join(' · ')}
                  </p>
                )}
              </section>

              {candidate.extractedTextPreview && (
                <section className="pt-5 border-t border-slate-100">
                  <h3 className="text-xs font-semibold text-slate-700 mb-2">
                    Parsed document text preview
                  </h3>
                  <pre className="text-xs font-mono text-slate-600 whitespace-pre-wrap bg-slate-50 border border-slate-200 rounded-lg p-4 max-h-60 overflow-y-auto leading-relaxed">
                    {candidate.extractedTextPreview}
                  </pre>
                </section>
              )}
            </>
          )}

          {tab === 'interview' && (
            <>
              <section>
                <h3 className="text-sm font-semibold text-slate-900 mb-3">
                  Recommended interview questions
                </h3>
                <ol className="space-y-3 list-decimal pl-5 text-sm text-slate-700 leading-relaxed">
                  {candidate.interviewQuestions.map((q, idx) => (
                    <li key={idx}>{q}</li>
                  ))}
                </ol>
              </section>

              <section className="pt-5 border-t border-slate-100">
                <div className="flex items-center gap-2 text-slate-900 mb-2">
                  <ShieldCheck className="w-4 h-4 text-blue-700" />
                  <h3 className="text-sm font-semibold">Fairness & governance check</h3>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {candidate.fairnessNotes ||
                    'Evaluation rubric restricted strictly to role-relevant skills, experience, and education.'}
                </p>
                <p className="text-xs text-slate-500 mt-3 leading-relaxed">
                  Toggle Blind Screening in the candidates toolbar to hide applicant name, email, phone, and location during unbiased preliminary review.
                </p>
              </section>
            </>
          )}

          {tab === 'trace' && (
            <section>
              <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Recorded agent execution trace</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Actual per-node timings from the server screening workflow.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRescreen}
                  disabled={rescreening}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${rescreening ? 'animate-spin' : ''}`} />
                  {rescreening ? 'Re-screening...' : 'Re-screen vs job'}
                </button>
              </div>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
                {candidate.agentTrace.map((step, idx) => (
                  <div key={idx} className="p-4 bg-white">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-medium text-slate-900">
                        0{idx + 1}. {step.node}
                      </p>
                      <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">
                        {step.status} · {step.durationMs} ms
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{step.summary}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Sticky Human-in-the-Loop Decision Bar */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">Recruiter decision</span>
            <div className="flex items-center gap-1 p-0.5 bg-slate-200/80 rounded-lg">
              {(
                [
                  ['pending', 'Pending'],
                  ['shortlisted', 'Shortlist'],
                  ['hold', 'Hold'],
                  ['declined', 'Decline'],
                ] as const
              ).map(([status, label]) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => handleSaveReview(status)}
                  disabled={saving}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    reviewStatus === status
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add human review notes, interview feedback, or rationale..."
            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 leading-relaxed focus:border-blue-700"
          />

          <div className="flex items-center justify-between gap-3">
            {confirmDelete ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await onDelete(candidate.id);
                    onClose();
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-red-700 rounded-md hover:bg-red-800 cursor-pointer"
                >
                  Delete candidate
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-red-700 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            )}

            <div className="flex items-center gap-3">
              {savedNotice && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <Check className="w-3.5 h-3.5" />
                  Saved
                </span>
              )}
              <button
                type="button"
                onClick={() => handleSaveReview()}
                disabled={saving}
                className="px-4 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save notes'}
              </button>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
