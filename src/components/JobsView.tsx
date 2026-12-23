import { Pencil, Plus, Trash2, Wand2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { Candidate, EmploymentType, Job, JobStatus, NormalizedJobPayload } from '../types';
import { formatDateShort } from '../lib/validation';

interface JobsViewProps {
  jobs: Job[];
  candidates: Candidate[];
  onCreateJob: (data: Omit<Job, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdateJob: (
    jobId: string,
    data: Partial<Omit<Job, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>,
  ) => Promise<void>;
  onUpdateJobStatus: (jobId: string, status: JobStatus) => Promise<void>;
  onDeleteJob: (jobId: string) => Promise<void>;
  onSeedSamples: () => Promise<void>;
  seeding: boolean;
}

interface JobFormState {
  title: string;
  department: string;
  location: string;
  employmentType: EmploymentType;
  description: string;
  requiredSkillsText: string;
  preferredSkillsText: string;
  minExperienceYears: string;
  educationRequirement: string;
  normalizedSummary: string;
  status: JobStatus;
}

const EMPTY_FORM: JobFormState = {
  title: '',
  department: 'Engineering',
  location: 'Remote',
  employmentType: 'Full-time',
  description: '',
  requiredSkillsText: '',
  preferredSkillsText: '',
  minExperienceYears: '2',
  educationRequirement: "Bachelor's degree in Computer Science or related field",
  normalizedSummary: '',
  status: 'open',
};

function parseSkillCSV(raw: string): string[] {
  return raw
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function JobsView({
  jobs,
  candidates,
  onCreateJob,
  onUpdateJob,
  onUpdateJobStatus,
  onDeleteJob,
  onSeedSamples,
  seeding,
}: JobsViewProps) {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<JobFormState>(EMPTY_FORM);
  const [normalizing, setNormalizing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | JobStatus>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
    setEditorOpen(true);
  };

  const openEdit = (job: Job) => {
    setEditingId(job.id);
    setForm({
      title: job.title,
      department: job.department,
      location: job.location,
      employmentType: job.employmentType,
      description: job.description,
      requiredSkillsText: job.requiredSkills.join(', '),
      preferredSkillsText: job.preferredSkills.join(', '),
      minExperienceYears: String(job.minExperienceYears),
      educationRequirement: job.educationRequirement,
      normalizedSummary: job.normalizedSummary,
      status: job.status,
    });
    setError(null);
    setEditorOpen(true);
  };

  const handleNormalize = async () => {
    if (form.title.trim().length < 2 || form.description.trim().length < 20) {
      setError('Enter a job title and at least 20 characters of description before normalizing.');
      return;
    }
    setNormalizing(true);
    setError(null);
    try {
      const resp = await fetch('/api/jobs/normalize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: form.title.trim(), description: form.description.trim() }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'Could not extract job requirements.');
      }
      const normalized = data as NormalizedJobPayload;
      setForm((prev) => ({
        ...prev,
        requiredSkillsText: (normalized.requiredSkills || []).join(', '),
        preferredSkillsText: (normalized.preferredSkills || []).join(', '),
        minExperienceYears: String(normalized.minExperienceYears ?? prev.minExperienceYears),
        educationRequirement: normalized.educationRequirement || prev.educationRequirement,
        normalizedSummary: normalized.normalizedSummary || '',
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Normalization failed.');
    } finally {
      setNormalizing(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.title.trim().length < 2 || form.description.trim().length < 20) {
      setError('Please provide a title and description (minimum 20 characters).');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        title: form.title.trim(),
        department: form.department.trim() || 'Engineering',
        location: form.location.trim() || 'Remote',
        employmentType: form.employmentType,
        description: form.description.trim(),
        requiredSkills: parseSkillCSV(form.requiredSkillsText).slice(0, 30),
        preferredSkills: parseSkillCSV(form.preferredSkillsText).slice(0, 20),
        minExperienceYears: Math.max(0, Math.min(30, Number(form.minExperienceYears) || 0)),
        educationRequirement: form.educationRequirement.trim(),
        normalizedSummary: form.normalizedSummary.trim(),
        status: form.status,
      };
      if (editingId) {
        await onUpdateJob(editingId, payload);
      } else {
        await onCreateJob(payload);
      }
      setEditorOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save job.');
    } finally {
      setSaving(false);
    }
  };

  const filteredJobs =
    statusFilter === 'all' ? jobs : jobs.filter((job) => job.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900">
            Job Descriptions
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Define hiring openings and normalize unstructured descriptions into rubric criteria.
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
              {seeding ? 'Loading...' : 'Load sample jobs'}
            </button>
          )}
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New job
          </button>
        </div>
      </div>

      {/* Inline Job Editor */}
      {editorOpen && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              {editingId ? 'Edit job description' : 'Create job description'}
            </h2>
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="p-1.5 text-slate-500 hover:text-slate-800 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
              aria-label="Close editor"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {error && (
            <div role="alert" className="px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Job title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g., Applied AI Engineer"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-blue-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Department</label>
              <input
                type="text"
                required
                value={form.department}
                onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-blue-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Location</label>
              <input
                type="text"
                required
                value={form.location}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-blue-700"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-slate-700">Full job description</label>
              <button
                type="button"
                onClick={handleNormalize}
                disabled={normalizing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" />
                {normalizing ? 'Extracting criteria...' : 'Extract requirements with AI'}
              </button>
            </div>
            <textarea
              required
              rows={5}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Paste the full role responsibilities, required stack, qualifications, and experience expectations..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 leading-relaxed focus:border-blue-700"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Required skills (comma separated)
              </label>
              <input
                type="text"
                value={form.requiredSkillsText}
                onChange={(e) => setForm((p) => ({ ...p, requiredSkillsText: e.target.value }))}
                placeholder="Python, Google Gemini, LangGraph, REST APIs"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-blue-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Preferred skills (comma separated)
              </label>
              <input
                type="text"
                value={form.preferredSkillsText}
                onChange={(e) => setForm((p) => ({ ...p, preferredSkillsText: e.target.value }))}
                placeholder="Vertex AI, React, TypeScript"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-blue-700"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Employment type</label>
              <select
                value={form.employmentType}
                onChange={(e) =>
                  setForm((p) => ({ ...p, employmentType: e.target.value as EmploymentType }))
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900"
              >
                <option value="Full-time">Full-time</option>
                <option value="Part-time">Part-time</option>
                <option value="Contract">Contract</option>
                <option value="Internship">Internship</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Min experience (years)</label>
              <input
                type="number"
                min={0}
                max={30}
                step={0.5}
                value={form.minExperienceYears}
                onChange={(e) => setForm((p) => ({ ...p, minExperienceYears: e.target.value }))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Education requirement</label>
              <input
                type="text"
                value={form.educationRequirement}
                onChange={(e) => setForm((p) => ({ ...p, educationRequirement: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
          </div>

          {form.normalizedSummary && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3">
              <p className="text-xs font-medium text-slate-500 mb-1">Normalized criteria summary</p>
              <p className="text-sm text-slate-700 leading-relaxed">{form.normalizedSummary}</p>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {saving ? 'Saving...' : editingId ? 'Save changes' : 'Save job'}
            </button>
          </div>
        </form>
      )}

      {/* Segmented Status Filter */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
        {(['all', 'open', 'paused', 'closed'] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors capitalize whitespace-nowrap shrink-0 cursor-pointer ${
              statusFilter === status
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {/* Job List */}
      {filteredJobs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-sm font-semibold text-slate-900">
            {jobs.length === 0 ? 'No job descriptions created yet' : 'No jobs match this filter'}
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto mb-5">
            Create an opening or load sample job descriptions to begin uploading and screening resumes against real requirements.
          </p>
          {jobs.length === 0 && (
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={openNew}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
              >
                Create job opening
              </button>
              <button
                type="button"
                onClick={onSeedSamples}
                disabled={seeding}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
              >
                {seeding ? 'Loading...' : 'Load sample jobs'}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
          {filteredJobs.map((job) => {
            const count = candidates.filter((c) => c.jobId === job.id).length;
            const statusTextColor =
              job.status === 'open'
                ? 'text-emerald-700'
                : job.status === 'paused'
                  ? 'text-amber-700'
                  : 'text-slate-500';
            return (
              <div key={job.id} className="p-6 hover:bg-slate-50/50 transition-colors">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h3 className="text-base font-semibold text-slate-900">{job.title}</h3>
                      <span className={`text-xs font-medium capitalize ${statusTextColor}`}>
                        {job.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {job.department} · {job.location} · {job.employmentType} · {job.minExperienceYears}+ yrs exp ·{' '}
                      <span className="font-mono tabular-nums text-slate-700">
                        {count} screened
                      </span>{' '}
                      · Added {formatDateShort(job.createdAt)}
                    </p>
                    <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
                      {job.normalizedSummary || job.description.slice(0, 220)}
                    </p>
                    {job.requiredSkills.length > 0 && (
                      <p className="text-xs text-slate-600 pt-1">
                        <span className="font-medium text-slate-800">Required:</span>{' '}
                        {job.requiredSkills.join(' · ')}
                      </p>
                    )}
                    {job.preferredSkills.length > 0 && (
                      <p className="text-xs text-slate-500">
                        <span className="font-medium text-slate-700">Preferred:</span>{' '}
                        {job.preferredSkills.join(' · ')}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      aria-label={`Change status for ${job.title}`}
                      value={job.status}
                      onChange={(e) => onUpdateJobStatus(job.id, e.target.value as JobStatus)}
                      className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-700"
                    >
                      <option value="open">Open</option>
                      <option value="paused">Paused</option>
                      <option value="closed">Closed</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => openEdit(job)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    {confirmDeleteId === job.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteJob(job.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2.5 py-1.5 text-xs font-medium text-white bg-red-700 rounded-md hover:bg-red-800 cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(job.id)}
                        className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                        aria-label={`Delete ${job.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
