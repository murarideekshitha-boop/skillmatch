import type {
  AgentTraceStep,
  EducationEntry,
  ExperienceEntry,
  Job,
  Recommendation,
  ScreenedCandidatePayload,
} from '../types';

export const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;

export function clipStr(value: unknown, maxLen: number, fallback = ''): string {
  const str = typeof value === 'string' ? value.trim() : fallback;
  return str.slice(0, maxLen);
}

export function clampNum(value: unknown, min: number, max: number, fallback = 0): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num * 10) / 10));
}

export function sanitizeStringList(value: unknown, maxItems: number, maxItemLen = 120): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    const cleaned = clipStr(item, maxItemLen);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
    if (out.length >= maxItems) break;
  }
  return out;
}

export function sanitizeEducation(value: unknown): EducationEntry[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 15).map((item) => {
    const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    return {
      degree: clipStr(obj.degree, 160, 'Degree not specified'),
      institution: clipStr(obj.institution, 160, 'Institution not specified'),
      year: clipStr(obj.year, 40, ''),
    };
  });
}

export function sanitizeExperience(value: unknown): ExperienceEntry[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 15).map((item) => {
    const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    return {
      role: clipStr(obj.role, 140, 'Role'),
      company: clipStr(obj.company, 140, 'Organization'),
      duration: clipStr(obj.duration, 80, ''),
      highlights: clipStr(obj.highlights, 500, ''),
    };
  });
}

export function sanitizeAgentTrace(value: unknown): AgentTraceStep[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 10).map((item) => {
    const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const rawStatus = obj.status;
    const status =
      rawStatus === 'completed' || rawStatus === 'skipped' || rawStatus === 'warning'
        ? rawStatus
        : 'completed';
    return {
      node: clipStr(obj.node, 80, 'Pipeline Step'),
      status,
      durationMs: clampNum(obj.durationMs, 0, 120000, 0),
      summary: clipStr(obj.summary, 300, ''),
    };
  });
}

export function normalizeRecommendation(value: unknown, overallScore: number): Recommendation {
  if (value === 'Strong Match' || value === 'Consider' || value === 'Weak Fit') {
    return value;
  }
  if (overallScore >= 75) return 'Strong Match';
  if (overallScore >= 50) return 'Consider';
  return 'Weak Fit';
}

export function sanitizeJobInput(input: Omit<Job, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) {
  return {
    title: clipStr(input.title, 140, 'Untitled Role'),
    department: clipStr(input.department, 80, 'Engineering'),
    location: clipStr(input.location, 120, 'Remote'),
    employmentType: input.employmentType,
    description: clipStr(input.description, 8000),
    requiredSkills: sanitizeStringList(input.requiredSkills, 30, 60),
    preferredSkills: sanitizeStringList(input.preferredSkills, 20, 60),
    minExperienceYears: clampNum(input.minExperienceYears, 0, 30, 0),
    educationRequirement: clipStr(input.educationRequirement, 200),
    normalizedSummary: clipStr(input.normalizedSummary, 1200),
    status: input.status,
  };
}

export function sanitizeScreenedPayload(payload: ScreenedCandidatePayload) {
  const overallScore = clampNum(payload.overallScore, 0, 100, 0);
  return {
    fullName: clipStr(payload.fullName, 140, 'Unnamed Candidate'),
    email: clipStr(payload.email, 160),
    phone: clipStr(payload.phone, 60),
    location: clipStr(payload.location, 120),
    sourceFileName: clipStr(payload.sourceFileName, 180, 'resume.txt'),
    sourceFileType: payload.sourceFileType,
    extractedTextPreview: clipStr(payload.extractedTextPreview, 4000),
    summary: clipStr(payload.summary, 1200),
    skills: sanitizeStringList(payload.skills, 50, 60),
    education: sanitizeEducation(payload.education),
    experience: sanitizeExperience(payload.experience),
    certifications: sanitizeStringList(payload.certifications, 20, 100),
    yearsOfExperience: clampNum(payload.yearsOfExperience, 0, 60, 0),
    overallScore,
    skillsMatchScore: clampNum(payload.skillsMatchScore, 0, 100, 0),
    experienceMatchScore: clampNum(payload.experienceMatchScore, 0, 100, 0),
    educationMatchScore: clampNum(payload.educationMatchScore, 0, 100, 0),
    matchedSkills: sanitizeStringList(payload.matchedSkills, 40, 60),
    missingSkills: sanitizeStringList(payload.missingSkills, 40, 60),
    recommendation: normalizeRecommendation(payload.recommendation, overallScore),
    explanation: clipStr(payload.explanation, 2500),
    strengths: sanitizeStringList(payload.strengths, 10, 260),
    gaps: sanitizeStringList(payload.gaps, 10, 260),
    interviewQuestions: sanitizeStringList(payload.interviewQuestions, 8, 260),
    fairnessNotes: clipStr(payload.fairnessNotes, 1000),
    agentTrace: sanitizeAgentTrace(payload.agentTrace),
  };
}

export function makeSafeId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
  return `${prefix}_${randomPart}`.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 64);
}

export function generateBlindLabel(indexNumber: number): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const letter = letters[indexNumber % letters.length];
  const num = String(indexNumber + 1).padStart(2, '0');
  return `Applicant ${letter}-${num}`;
}

export function formatDateShort(value: unknown): string {
  if (!value) return 'Just now';
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    const d = (value as { toDate: () => Date }).toDate();
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  if (value instanceof Date) {
    return value.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  return 'Recent';
}
