import type { Timestamp } from 'firebase/firestore';

export type EmploymentType = 'Full-time' | 'Part-time' | 'Contract' | 'Internship';
export type JobStatus = 'open' | 'paused' | 'closed';
export type SourceFileType = 'pdf' | 'docx' | 'txt' | 'pasted';
export type Recommendation = 'Strong Match' | 'Consider' | 'Weak Fit';
export type ReviewStatus = 'pending' | 'shortlisted' | 'hold' | 'declined';
export type EvalTestType = 'schema_health' | 'consistency_check' | 'completeness_audit';

export type NavSection =
  | 'overview'
  | 'jobs'
  | 'candidates'
  | 'compare'
  | 'pipeline'
  | 'evaluation';

export interface EducationEntry {
  degree: string;
  institution: string;
  year: string;
}

export interface ExperienceEntry {
  role: string;
  company: string;
  duration: string;
  highlights: string;
}

export interface AgentTraceStep {
  node: string;
  status: 'completed' | 'skipped' | 'warning';
  durationMs: number;
  summary: string;
}

export interface UserProfile {
  ownerId: string;
  displayName: string;
  email: string;
  blindModeDefault: boolean;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface Job {
  id: string;
  ownerId: string;
  title: string;
  department: string;
  location: string;
  employmentType: EmploymentType;
  description: string;
  requiredSkills: string[];
  preferredSkills: string[];
  minExperienceYears: number;
  educationRequirement: string;
  normalizedSummary: string;
  status: JobStatus;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface Candidate {
  id: string;
  ownerId: string;
  jobId: string;
  jobTitle: string;
  fullName: string;
  blindLabel: string;
  email: string;
  phone: string;
  location: string;
  sourceFileName: string;
  sourceFileType: SourceFileType;
  extractedTextPreview: string;
  summary: string;
  skills: string[];
  education: EducationEntry[];
  experience: ExperienceEntry[];
  certifications: string[];
  yearsOfExperience: number;
  overallScore: number;
  skillsMatchScore: number;
  experienceMatchScore: number;
  educationMatchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  recommendation: Recommendation;
  explanation: string;
  strengths: string[];
  gaps: string[];
  interviewQuestions: string[];
  fairnessNotes: string;
  agentTrace: AgentTraceStep[];
  reviewStatus: ReviewStatus;
  recruiterNotes: string;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface EvaluationLog {
  id: string;
  ownerId: string;
  testType: EvalTestType;
  targetCandidateId: string;
  targetJobTitle: string;
  summary: string;
  passed: boolean;
  scoreVariance: number;
  latencyMs: number;
  details: string;
  createdAt?: Timestamp | Date | null;
}

export interface ScreenedCandidatePayload {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  sourceFileName: string;
  sourceFileType: SourceFileType;
  extractedTextPreview: string;
  summary: string;
  skills: string[];
  education: EducationEntry[];
  experience: ExperienceEntry[];
  certifications: string[];
  yearsOfExperience: number;
  overallScore: number;
  skillsMatchScore: number;
  experienceMatchScore: number;
  educationMatchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  recommendation: Recommendation;
  explanation: string;
  strengths: string[];
  gaps: string[];
  interviewQuestions: string[];
  fairnessNotes: string;
  agentTrace: AgentTraceStep[];
}

export interface NormalizedJobPayload {
  requiredSkills: string[];
  preferredSkills: string[];
  minExperienceYears: number;
  educationRequirement: string;
  normalizedSummary: string;
}
