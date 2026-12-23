import {
  Eye,
  EyeOff,
  FileUp,
  GitCompare,
  Loader2,
  Search,
  Upload,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import type { Candidate, Job, Recommendation, ScreenedCandidatePayload } from '../types';
import { SAMPLE_RESUMES } from '../lib/sampleData';
import { formatDateShort } from '../lib/validation';

interface CandidatesViewProps {
  jobs: Job[];
  candidates: Candidate[];
  blindMode: boolean;
  onToggleBlindMode: () => void;
  onScreenSaved: (job: Job, payload: ScreenedCandidatePayload) => Promise<Candidate>;
  onOpenCandidate: (candidate: Candidate) => void;
  onCompareSelected: (candidateIds: string[]) => void;
  onGoToJobs: () => void;
}

export function CandidatesView({
  jobs,
  candidates,
  blindMode,
  onToggleBlindMode,
  onScreenSaved,
  onOpenCandidate,
  onCompareSelected,
  onGoToJobs,
}: CandidatesViewProps) {
  const [selectedJobId, setSelectedJobId] = useState<string>(jobs[0]?.id || '');
  const [uploadOpen, setUploadOpen] = useState(candidates.length === 0);
  const [inputTab, setInputTab] = useState<'file' | 'paste'>('file');
  const [pasteText, setPasteText] = useState('');
  const [pasteFileName, setPasteFileName] = useState('pasted_resume.txt');
  const [dragActive, setDragActive] = useState(false);
  const [screening, setScreening] = useState(false);
  const [stageMessage, setStageMessage] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [jobFilter, setJobFilter] = useState<string>('all');
  const [recFilter, setRecFilter] = useState<'all' | Recommendation>('all');
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeJob =
    jobs.find((j) => j.id === selectedJobId) || jobs.find((j) => j.status === 'open') || jobs[0];

  const runScreeningFile = async (file: File) => {
    if (!activeJob) {
      setError('Create or select a job description first.');
      return;
    }
    setScreening(true);
    setError(null);
    setStageMessage('Ingesting document and extracting structured candidate profile...');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append(
        'job',
        JSON.stringify({
          title: activeJob.title,
          description: activeJob.description,
          requiredSkills: activeJob.requiredSkills,
          preferredSkills: activeJob.preferredSkills,
          minExperienceYears: activeJob.minExperienceYears,
          educationRequirement: activeJob.educationRequirement,
        }),
      );
      const timer = window.setTimeout(() => {
        setStageMessage('Running matching rubric, scoring, and explainability audit...');
      }, 2800);

      const resp = await fetch('/api/candidates/screen', {
        method: 'POST',
        body: formData,
      });
      window.clearTimeout(timer);

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'Candidate screening failed.');
      }
      setStageMessage('Saving screened profile to Firestore...');
      const saved = await onScreenSaved(activeJob, data as ScreenedCandidatePayload);
      setUploadOpen(false);
      onOpenCandidate(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to screen uploaded resume.');
    } finally {
      setScreening(false);
      setStageMessage('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const runScreeningText = async (text: string, fileName: string) => {
    if (!activeJob) {
      setError('Create or select a job description first.');
      return;
    }
    if (text.trim().length < 30) {
      setError('Paste at least 30 characters of resume text.');
      return;
    }
    setScreening(true);
    setError(null);
    setStageMessage('Extracting structured profile and matching requirements...');
    try {
      const resp = await fetch('/api/candidates/screen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText: text.trim(),
          fileName,
          job: {
            title: activeJob.title,
            description: activeJob.description,
            requiredSkills: activeJob.requiredSkills,
            preferredSkills: activeJob.preferredSkills,
            minExperienceYears: activeJob.minExperienceYears,
            educationRequirement: activeJob.educationRequirement,
          },
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'Candidate screening failed.');
      }
      const saved = await onScreenSaved(activeJob, data as ScreenedCandidatePayload);
      setPasteText('');
      setUploadOpen(false);
      onOpenCandidate(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to screen resume text.');
    } finally {
      setScreening(false);
      setStageMessage('');
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void runScreeningFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void runScreeningFile(file);
  };

  const toggleCompareSelection = (id: string) => {
    setSelectedForCompare((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const filteredCandidates = candidates
    .filter((c) => (jobFilter === 'all' ? true : c.jobId === jobFilter))
    .filter((c) => (recFilter === 'all' ? true : c.recommendation === recFilter))
    .filter((c) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.blindLabel.toLowerCase().includes(q) ||
        c.jobTitle.toLowerCase().includes(q) ||
        c.skills.some((s) => s.toLowerCase().includes(q))
      );
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900">
            Candidates & Resume Screening
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Upload PDF, DOCX, or TXT resumes to extract structured profiles and generate explainable match rankings.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleBlindMode}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              blindMode
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {blindMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {blindMode ? 'Blind screening on' : 'Blind screening off'}
          </button>
          <button
            type="button"
            onClick={() => setUploadOpen((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileUp className="w-4 h-4" />
            Screen resume
          </button>
        </div>
      </div>

      {/* Upload & Multi-Stage Screening Workbench */}
      {uploadOpen && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          {jobs.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-sm font-semibold text-slate-900">Create a job description first</p>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Resumes are screened against structured requirements from an active job opening.
              </p>
              <button
                type="button"
                onClick={onGoToJobs}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
              >
                Go to jobs
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="flex-1 max-w-md">
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Target job opening
                  </label>
                  <select
                    value={activeJob?.id || ''}
                    onChange={(e) => setSelectedJobId(e.target.value)}
                    disabled={screening}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900"
                  >
                    {jobs.map((job) => (
                      <option key={job.id} value={job.id}>
                        {job.title} ({job.status})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
                  <button
                    type="button"
                    onClick={() => setInputTab('file')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      inputTab === 'file' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    Upload PDF / DOCX
                  </button>
                  <button
                    type="button"
                    onClick={() => setInputTab('paste')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      inputTab === 'paste' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    Paste text
                  </button>
                </div>
              </div>

              {error && (
                <div role="alert" className="px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
                  {error}
                </div>
              )}

              {screening ? (
                <div className="py-10 px-6 bg-slate-50 border border-slate-200 rounded-xl text-center">
                  <Loader2 className="w-6 h-6 text-blue-700 animate-spin mx-auto mb-3" />
                  <p className="text-sm font-semibold text-slate-900">Running 5-stage AI screening pipeline</p>
                  <p className="text-xs text-slate-600 mt-1">{stageMessage}</p>
                </div>
              ) : inputTab === 'file' ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
                    dragActive
                      ? 'border-blue-600 bg-blue-50/50'
                      : 'border-slate-300 bg-slate-50/60 hover:border-blue-500 hover:bg-blue-50/20'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx,.txt"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <Upload className="w-6 h-6 text-slate-500 mx-auto mb-2.5" />
                  <p className="text-sm font-semibold text-slate-900">
                    Drop a resume here, or click to browse
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Supports PDF (multimodal Gemini extraction), DOCX (Mammoth parser), and TXT · Max 10 MB
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <input
                      type="text"
                      value={pasteFileName}
                      onChange={(e) => setPasteFileName(e.target.value)}
                      placeholder="resume_label.txt"
                      className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-800 w-56"
                    />
                    <button
                      type="button"
                      onClick={() => void runScreeningText(pasteText, pasteFileName || 'pasted_resume.txt')}
                      className="px-4 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
                    >
                      Run screening
                    </button>
                  </div>
                  <textarea
                    rows={6}
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    placeholder="Paste raw candidate resume text here..."
                    className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 leading-relaxed"
                  />
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-500 mr-1">Quick test with sample resume:</span>
                {SAMPLE_RESUMES.map((sample) => (
                  <button
                    key={sample.fileName}
                    type="button"
                    disabled={screening}
                    onClick={() => void runScreeningText(sample.text, sample.fileName)}
                    className="px-3 py-1.5 font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {/* Search, Filter & Compare Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, role, or skill..."
              className="pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 w-64"
            />
          </div>
          <select
            aria-label="Filter candidates by job"
            value={jobFilter}
            onChange={(e) => setJobFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-700"
          >
            <option value="all">All jobs</option>
            {jobs.map((job) => (
              <option key={job.id} value={job.id}>
                {job.title}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {(['all', 'Strong Match', 'Consider', 'Weak Fit'] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setRecFilter(tier)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  recFilter === tier
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tier === 'all' ? 'All' : tier}
              </button>
            ))}
          </div>
        </div>

        {selectedForCompare.length >= 2 && (
          <button
            type="button"
            onClick={() => onCompareSelected(selectedForCompare)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <GitCompare className="w-3.5 h-3.5" />
            Compare {selectedForCompare.length} selected
          </button>
        )}
      </div>

      {/* Ranked Candidates Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredCandidates.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-semibold text-slate-900">
              {candidates.length === 0 ? 'No screened candidates yet' : 'No matching candidates'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {candidates.length === 0
                ? 'Upload a PDF or DOCX resume above, or click a sample resume button to run the pipeline.'
                : 'Try adjusting your search query, job filter, or recommendation tier.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pl-5 pr-2 w-10">
                    <span className="sr-only">Select</span>
                  </th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Applicant</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Job opening</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">Overall</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">Skills</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">Exp (yrs)</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Recommendation</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Review</th>
                  <th className="py-2.5 pl-3 pr-5 whitespace-nowrap text-right">Screened</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredCandidates.map((cand) => {
                  const isChecked = selectedForCompare.includes(cand.id);
                  const recColor =
                    cand.recommendation === 'Strong Match'
                      ? 'text-emerald-700'
                      : cand.recommendation === 'Consider'
                        ? 'text-amber-700'
                        : 'text-red-700';
                  return (
                    <tr
                      key={cand.id}
                      className={`hover:bg-slate-50/80 transition-colors ${isChecked ? 'bg-blue-50/30' : ''}`}
                    >
                      <td className="py-3 pl-5 pr-2">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleCompareSelection(cand.id)}
                          aria-label={`Select ${blindMode ? cand.blindLabel : cand.fullName} for comparison`}
                          className="w-4 h-4 rounded border-slate-300 text-blue-700 cursor-pointer"
                        />
                      </td>
                      <td
                        className="py-3 px-3 cursor-pointer"
                        onClick={() => onOpenCandidate(cand)}
                      >
                        <p className="font-medium text-slate-900 whitespace-nowrap">
                          {blindMode ? cand.blindLabel : cand.fullName}
                        </p>
                        <p className="text-xs text-slate-500 truncate max-w-[200px]">
                          {cand.matchedSkills.slice(0, 3).join(' · ') || cand.sourceFileName}
                        </p>
                      </td>
                      <td
                        className="py-3 px-3 text-slate-600 max-w-[200px] truncate cursor-pointer"
                        onClick={() => onOpenCandidate(cand)}
                      >
                        {cand.jobTitle}
                      </td>
                      <td
                        className="py-3 px-3 text-right font-mono font-semibold text-slate-900 tabular-nums cursor-pointer"
                        onClick={() => onOpenCandidate(cand)}
                      >
                        {cand.overallScore}
                      </td>
                      <td
                        className="py-3 px-3 text-right font-mono text-xs text-slate-600 tabular-nums cursor-pointer"
                        onClick={() => onOpenCandidate(cand)}
                      >
                        {cand.skillsMatchScore}
                      </td>
                      <td
                        className="py-3 px-3 text-right font-mono text-xs text-slate-600 tabular-nums cursor-pointer"
                        onClick={() => onOpenCandidate(cand)}
                      >
                        {cand.yearsOfExperience}
                      </td>
                      <td
                        className={`py-3 px-3 text-xs font-medium whitespace-nowrap cursor-pointer ${recColor}`}
                        onClick={() => onOpenCandidate(cand)}
                      >
                        {cand.recommendation}
                      </td>
                      <td
                        className="py-3 px-3 text-xs text-slate-600 capitalize whitespace-nowrap cursor-pointer"
                        onClick={() => onOpenCandidate(cand)}
                      >
                        {cand.reviewStatus}
                      </td>
                      <td
                        className="py-3 pl-3 pr-5 text-right text-xs text-slate-500 tabular-nums whitespace-nowrap cursor-pointer"
                        onClick={() => onOpenCandidate(cand)}
                      >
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
