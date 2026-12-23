import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import type { Candidate } from '../types';

interface PipelineViewProps {
  candidates: Candidate[];
  blindMode: boolean;
}

interface PipelineNode {
  id: string;
  step: string;
  title: string;
  layer: string;
  objective: string;
  summary: string;
  inputs: string;
  outputs: string;
  controls: string;
}

const PIPELINE_NODES: PipelineNode[] = [
  {
    id: 'ingest',
    step: '01',
    title: 'Document Ingestion & Parsing',
    layer: 'Server API · Multer & Mammoth',
    objective: 'Objective 2 — Resume Parsing',
    summary:
      'Accepts PDF, DOCX, and TXT resumes strictly in memory without disk writes. PDF documents pass directly to Gemini multimodal document understanding; DOCX files are parsed via Mammoth into clean plain text.',
    inputs: 'Multipart file (PDF / DOCX / TXT <= 10 MB) or pasted text string',
    outputs: 'Normalized plain-text excerpt or base64 PDF document block',
    controls: 'File extension allowlist, size limit enforcement, zero server-disk storage.',
  },
  {
    id: 'extract',
    step: '02',
    title: 'Structured Profile Extraction',
    layer: 'Google Gemini · JSON Schema',
    objective: 'Objective 2 — Information Extraction',
    summary:
      'Transforms unstructured resume layouts into a strict JSON candidate profile using Gemini Interactions API structured output, extracting skills, work history, education, certifications, and estimated tenure.',
    inputs: 'Parsed document content + extraction system instruction',
    outputs: 'fullName, email, phone, skills[], experience[], education[], yearsOfExperience',
    controls: 'Strict lowercase JSON Schema, conservative tenure estimation, no invented credentials.',
  },
  {
    id: 'match',
    step: '03',
    title: 'Candidate Matching & Scoring',
    layer: 'Agent Workflow · Rubric Evaluation',
    objective: 'Objective 3 — AI Matching Agent',
    summary:
      'Evaluates the structured candidate profile against normalized job criteria using deterministic rubric weights: Skills (50%), Experience Depth (35%), and Education Fit (15%).',
    inputs: 'Normalized job description + extracted candidate profile JSON',
    outputs: 'overallScore, skillsMatchScore, experienceMatchScore, matchedSkills[], missingSkills[], recommendation',
    controls: 'Fixed seed configuration, integer clamping 0–100, explicit threshold labels.',
  },
  {
    id: 'explain',
    step: '04',
    title: 'Explainability & Fairness Guard',
    layer: 'Governance Agent · Audit Output',
    objective: 'Objective 3 & 4 — Explainable AI & Ethics',
    summary:
      'Synthesizes an evidence-backed screening rationale, strengths, skill gaps, tailored technical interview prompts, and a fairness verification note confirming protected attributes were excluded.',
    inputs: 'Profile evidence + job requirements + computed rubric scores',
    outputs: 'explanation, strengths[], gaps[], interviewQuestions[], fairnessNotes',
    controls: 'Human-readable rationale required before saving; blind-screening alias generated.',
  },
  {
    id: 'review',
    step: '05',
    title: 'Human Review & Persistence',
    layer: 'React UI · Cloud Firestore',
    objective: 'Objective 4 & 5 — Decision Support',
    summary:
      'Packages the complete record and execution trace into Firestore with status set to pending so recruiters make the final shortlist, hold, or decline decision.',
    inputs: 'Validated candidate record + server timestamps',
    outputs: 'Owner-scoped /candidates document + review audit trail',
    controls: 'Zero autonomous rejections; owner-only Firestore rules protecting candidate PII.',
  },
];

export function PipelineView({ candidates, blindMode }: PipelineViewProps) {
  const [activeNodeId, setActiveNodeId] = useState<string>('extract');
  const [traceCandidateId, setTraceCandidateId] = useState<string>(candidates[0]?.id || '');

  const activeNode = PIPELINE_NODES.find((n) => n.id === activeNodeId) || PIPELINE_NODES[0];
  const traceCandidate =
    candidates.find((c) => c.id === traceCandidateId) || candidates[0] || null;

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b border-slate-200">
        <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900">
          AI Screening Architecture & Pipeline
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Interactive blueprint of the 5-stage candidate screening state workflow connecting document ingestion, Google Gemini structured reasoning, governance guards, and human review.
        </p>
      </div>

      {/* Horizontal 5-node Graph */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-sm font-semibold text-slate-900 mb-4">
          Workflow graph (select a node to inspect contracts)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {PIPELINE_NODES.map((node, idx) => {
            const selected = node.id === activeNodeId;
            return (
              <div key={node.id} className="flex items-stretch gap-2">
                <button
                  type="button"
                  onClick={() => setActiveNodeId(node.id)}
                  className={`flex-1 text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-blue-50/60 border-blue-700'
                      : 'bg-white border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <p className="text-xs font-mono font-medium text-blue-700 tabular-nums mb-1.5">
                    {node.step}
                  </p>
                  <p className="text-sm font-semibold text-slate-900 leading-snug">{node.title}</p>
                  <p className="text-[11px] text-slate-500 mt-2">{node.layer}</p>
                </button>
                {idx < PIPELINE_NODES.length - 1 && (
                  <div className="hidden md:flex items-center text-slate-300 shrink-0" aria-hidden="true">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Selected Node Details */}
        <div className="mt-6 pt-6 border-t border-slate-200 grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-2">
            <p className="text-xs font-medium text-blue-700">{activeNode.objective}</p>
            <h3 className="text-lg font-display font-bold text-slate-900">
              {activeNode.step}. {activeNode.title}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">{activeNode.summary}</p>
          </div>
          <div className="lg:col-span-6 divide-y divide-slate-100 border border-slate-200 rounded-lg bg-slate-50/60 px-4">
            <div className="py-3">
              <p className="text-[11px] font-medium text-slate-500">Inputs</p>
              <p className="text-xs text-slate-800 mt-0.5">{activeNode.inputs}</p>
            </div>
            <div className="py-3">
              <p className="text-[11px] font-medium text-slate-500">Structured outputs</p>
              <p className="text-xs font-mono text-slate-800 mt-0.5 leading-relaxed">{activeNode.outputs}</p>
            </div>
            <div className="py-3">
              <p className="text-[11px] font-medium text-slate-500">Safety & governance controls</p>
              <p className="text-xs text-slate-800 mt-0.5">{activeNode.controls}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Curriculum-to-System Stack Mapping */}
      <section className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-3">
            System stack & GCP architecture mapping
          </h2>
          <dl className="divide-y divide-slate-100 text-sm">
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500">Frontend application</dt>
              <dd className="text-slate-900 font-medium text-right">React 19 · TypeScript · Vite · Tailwind CSS</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500">Backend & parsing layer</dt>
              <dd className="text-slate-900 font-medium text-right">Node / Express · Multer · Mammoth (DOCX)</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500">AI reasoning & agents</dt>
              <dd className="text-slate-900 font-medium text-right">Google Gemini (Interactions API + JSON Schema)</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500">Persistence & auth</dt>
              <dd className="text-slate-900 font-medium text-right">Firebase Firestore · Google Sign-In</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500">Production cloud target</dt>
              <dd className="text-slate-900 font-medium text-right">Google Cloud Run · Vertex AI governance</dd>
            </div>
          </dl>
        </div>

        {/* Live Recorded Execution Trace */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Recorded run trace</h2>
              <p className="text-xs text-slate-500">Inspect actual latency from a completed screening.</p>
            </div>
            {candidates.length > 0 && (
              <select
                value={traceCandidate?.id || ''}
                onChange={(e) => setTraceCandidateId(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-700 max-w-[200px]"
              >
                {candidates.map((c) => (
                  <option key={c.id} value={c.id}>
                    {blindMode ? c.blindLabel : c.fullName}
                  </option>
                ))}
              </select>
            )}
          </div>

          {!traceCandidate ? (
            <div className="flex-1 flex items-center justify-center bg-slate-50 border border-dashed border-slate-200 rounded-lg p-6 text-center">
              <p className="text-xs text-slate-500">
                Screen a candidate resume to inspect live step-by-step execution timings here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
              {traceCandidate.agentTrace.map((step, idx) => (
                <div key={idx} className="px-4 py-3 bg-white">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-900">
                      0{idx + 1}. {step.node}
                    </span>
                    <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                      {step.durationMs} ms
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">{step.summary}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
