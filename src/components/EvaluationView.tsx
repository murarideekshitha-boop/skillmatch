import { CheckCircle2, Loader2, Play, ShieldAlert, XCircle } from 'lucide-react';
import { useState } from 'react';
import type { Candidate, EvalTestType, EvaluationLog, Job } from '../types';
import { formatDateShort } from '../lib/validation';

interface EvaluationViewProps {
  jobs: Job[];
  candidates: Candidate[];
  evaluationLogs: EvaluationLog[];
  blindMode: boolean;
  onSaveEvaluationLog: (
    log: Omit<EvaluationLog, 'id' | 'ownerId' | 'createdAt'>,
  ) => Promise<void>;
}

const GOVERNANCE_CHECKLIST = [
  'Protected attributes (name, gender, age, location) excluded from scoring prompt rubric',
  'Blind screening toggle hides applicant PII during preliminary shortlist review',
  'Strict owner-only Firestore security rules isolate candidate emails and phone numbers',
  'No autonomous rejection: every candidate starts in pending review for human sign-off',
  'Explainable rationale, strengths, and gaps displayed alongside every numeric score',
  'Server-side validation sanitizes file types, sizes, and API request payloads',
];

const KNOWN_LIMITATIONS = [
  {
    title: 'Scanned / image-heavy PDFs',
    detail:
      'Resumes with dense decorative graphics or low-resolution scans may reduce extraction recall compared to selectable-text PDF or DOCX files.',
  },
  {
    title: 'LLM score variance across wording shifts',
    detail:
      'Even with rubric weighting and fixed seeds, semantically equivalent phrasing can shift scores by a few points. Use the Consistency Check runner to measure drift.',
  },
  {
    title: 'Keyword & synonym ambiguity',
    detail:
      'Emerging frameworks or internal acronyms not spelled out in a job description may be flagged as missing until confirmed during human review.',
  },
];

export function EvaluationView({
  jobs,
  candidates,
  evaluationLogs,
  blindMode,
  onSaveEvaluationLog,
}: EvaluationViewProps) {
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>(candidates[0]?.id || '');
  const [runningType, setRunningType] = useState<EvalTestType | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<{ summary: string; passed: boolean } | null>(null);

  const targetCandidate =
    candidates.find((c) => c.id === selectedCandidateId) || candidates[0] || null;

  // Live extraction completeness calculation over real saved candidates
  const completenessStats = (() => {
    if (candidates.length === 0) return null;
    const fields: { label: string; check: (c: Candidate) => boolean }[] = [
      { label: 'Full name extracted', check: (c) => Boolean(c.fullName && c.fullName !== 'Unnamed Candidate') },
      { label: 'Contact email present', check: (c) => c.email.includes('@') },
      { label: 'Professional summary', check: (c) => c.summary.length > 20 },
      { label: 'Skills array populated', check: (c) => c.skills.length > 0 },
      { label: 'Experience history', check: (c) => c.experience.length > 0 },
      { label: 'Education parsed', check: (c) => c.education.length > 0 },
    ];
    return fields.map((f) => {
      const filled = candidates.filter(f.check).length;
      return {
        label: f.label,
        filled,
        total: candidates.length,
        pct: Math.round((filled / candidates.length) * 100),
      };
    });
  })();

  const handleSchemaHealth = async () => {
    setRunningType('schema_health');
    setError(null);
    setLastResult(null);
    try {
      const resp = await fetch('/api/evaluation/schema-check', { method: 'POST' });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data?.error || 'Schema health check failed.');
      await onSaveEvaluationLog({
        testType: 'schema_health',
        targetCandidateId: '',
        targetJobTitle: 'All openings',
        summary: data.summary,
        passed: Boolean(data.passed),
        scoreVariance: 0,
        latencyMs: Number(data.latencyMs) || 0,
        details: String(data.details || ''),
      });
      setLastResult({ summary: data.summary, passed: Boolean(data.passed) });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Schema check failed.');
    } finally {
      setRunningType(null);
    }
  };

  const handleConsistencyCheck = async () => {
    if (!targetCandidate) return;
    const job = jobs.find((j) => j.id === targetCandidate.jobId);
    if (!job) {
      setError('Parent job opening was deleted. Choose another candidate.');
      return;
    }
    setRunningType('consistency_check');
    setError(null);
    setLastResult(null);
    try {
      const resp = await fetch('/api/evaluation/consistency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job: {
            title: job.title,
            description: job.description,
            requiredSkills: job.requiredSkills,
            preferredSkills: job.preferredSkills,
            minExperienceYears: job.minExperienceYears,
            educationRequirement: job.educationRequirement,
          },
          profile: {
            fullName: targetCandidate.fullName,
            email: targetCandidate.email,
            phone: targetCandidate.phone,
            location: targetCandidate.location,
            summary: targetCandidate.summary,
            skills: targetCandidate.skills,
            education: targetCandidate.education,
            experience: targetCandidate.experience,
            certifications: targetCandidate.certifications,
            yearsOfExperience: targetCandidate.yearsOfExperience,
            extractedTextPreview: targetCandidate.extractedTextPreview,
          },
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data?.error || 'Consistency test failed.');
      await onSaveEvaluationLog({
        testType: 'consistency_check',
        targetCandidateId: targetCandidate.id,
        targetJobTitle: job.title,
        summary: data.summary,
        passed: Boolean(data.passed),
        scoreVariance: Number(data.scoreVariance) || 0,
        latencyMs: Number(data.latencyMs) || 0,
        details: String(data.details || ''),
      });
      setLastResult({ summary: data.summary, passed: Boolean(data.passed) });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Consistency check failed.');
    } finally {
      setRunningType(null);
    }
  };

  const handleCompletenessAudit = async () => {
    if (!completenessStats) return;
    setRunningType('completeness_audit');
    setError(null);
    const avgPct = Math.round(
      completenessStats.reduce((sum, item) => sum + item.pct, 0) / completenessStats.length,
    );
    const passed = avgPct >= 75;
    const summary = `Field completeness audit across ${candidates.length} profiles: ${avgPct}% average recall.`;
    const details = completenessStats.map((s) => `${s.label}: ${s.pct}% (${s.filled}/${s.total})`).join(' · ');
    try {
      await onSaveEvaluationLog({
        testType: 'completeness_audit',
        targetCandidateId: '',
        targetJobTitle: `${candidates.length} screened profiles`,
        summary,
        passed,
        scoreVariance: 0,
        latencyMs: 5,
        details,
      });
      setLastResult({ summary, passed });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to log completeness audit.');
    } finally {
      setRunningType(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b border-slate-200">
        <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900">
          Evaluation, Testing & Governance
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Verify API schema reliability, measure extraction completeness, test score consistency across repeat runs, and review ethical safeguards.
        </p>
      </div>

      {error && (
        <div role="alert" className="px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
          {error}
        </div>
      )}
      {lastResult && (
        <div
          className={`px-4 py-3 text-sm rounded-lg border flex items-center gap-2 ${
            lastResult.passed
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
              : 'bg-amber-50 text-amber-900 border-amber-200'
          }`}
        >
          {lastResult.passed ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          ) : (
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
          )}
          <span>{lastResult.summary}</span>
        </div>
      )}

      {/* Test Runners */}
      <div className="grid md:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">01. API & JSON schema health</h2>
            <p className="text-xs text-slate-600 leading-relaxed mt-1.5">
              Calls the server Gemini Interactions route to confirm structured JSON schema compliance and measure round-trip latency.
            </p>
          </div>
          <button
            type="button"
            disabled={runningType !== null}
            onClick={() => void handleSchemaHealth()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {runningType === 'schema_health' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            Run schema test
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">02. Score consistency check</h2>
            <p className="text-xs text-slate-600 leading-relaxed mt-1.5">
              Runs two parallel Gemini evaluations on the same candidate and checks that score drift stays within 10 points.
            </p>
            {candidates.length > 0 && (
              <select
                value={targetCandidate?.id || ''}
                onChange={(e) => setSelectedCandidateId(e.target.value)}
                className="mt-3 w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-800"
              >
                {candidates.map((c) => (
                  <option key={c.id} value={c.id}>
                    {blindMode ? c.blindLabel : c.fullName}
                  </option>
                ))}
              </select>
            )}
          </div>
          <button
            type="button"
            disabled={runningType !== null || !targetCandidate}
            onClick={() => void handleConsistencyCheck()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {runningType === 'consistency_check' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            Run consistency test
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">03. Extraction completeness</h2>
            <p className="text-xs text-slate-600 leading-relaxed mt-1.5">
              Audits all saved candidate profiles to compute field recall across identity, skills, experience, and education.
            </p>
          </div>
          <button
            type="button"
            disabled={runningType !== null || !completenessStats}
            onClick={() => void handleCompletenessAudit()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {runningType === 'completeness_audit' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            Record audit
          </button>
        </div>
      </div>

      {/* Live Extraction Field Completeness */}
      {completenessStats && (
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            Current extraction completeness ({candidates.length} saved profiles)
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {completenessStats.map((stat) => (
              <div key={stat.label}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-700">{stat.label}</span>
                  <span className="font-mono font-medium text-slate-900 tabular-nums">
                    {stat.pct}% ({stat.filled}/{stat.total})
                  </span>
                </div>
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${stat.pct >= 80 ? 'bg-emerald-700' : 'bg-amber-600'}`}
                    style={{ width: `${stat.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recorded QA Runs Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Evaluation test history</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Append-only audit records saved to Firestore.
          </p>
        </div>
        {evaluationLogs.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No evaluation tests recorded yet. Run one of the live tests above to log results.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-6 whitespace-nowrap">Test</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Result</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Summary</th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-right">Drift (Δ)</th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-right">Latency</th>
                  <th className="py-2.5 px-6 whitespace-nowrap text-right">Recorded</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {evaluationLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-6 font-medium text-slate-900 whitespace-nowrap capitalize">
                      {log.testType.replace('_', ' ')}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {log.passed ? (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Pass
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-red-700">
                          <XCircle className="w-3.5 h-3.5" />
                          Check
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-700 max-w-md">{log.summary}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {log.testType === 'consistency_check' ? `${log.scoreVariance} pts` : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {log.latencyMs} ms
                    </td>
                    <td className="py-3 px-6 text-right text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDateShort(log.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* AI Ethics Checklist & Honest Limitations */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-3">
            AI ethics & governance checklist
          </h2>
          <ul className="space-y-2.5 text-sm text-slate-700">
            {GOVERNANCE_CHECKLIST.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span className="leading-snug">{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-3">
            Known limitations & mitigation
          </h2>
          <div className="divide-y divide-slate-100">
            {KNOWN_LIMITATIONS.map((item) => (
              <div key={item.title} className="py-3 first:pt-0 last:pb-0">
                <h3 className="text-sm font-medium text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed mt-1">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
