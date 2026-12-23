import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Briefcase,
  ClipboardCheck,
  GitCompare,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { CandidateDrawer } from './components/CandidateDrawer';
import { CandidatesView } from './components/CandidatesView';
import { CompareView } from './components/CompareView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { EvaluationView } from './components/EvaluationView';
import { JobsView } from './components/JobsView';
import { OverviewView } from './components/OverviewView';
import { PipelineView } from './components/PipelineView';
import { SignInView } from './components/SignInView';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  testFirestoreConnection,
} from './lib/firebase';
import { SAMPLE_JOBS } from './lib/sampleData';
import {
  clipStr,
  generateBlindLabel,
  makeSafeId,
  sanitizeJobInput,
  sanitizeScreenedPayload,
} from './lib/validation';
import type {
  Candidate,
  EvaluationLog,
  Job,
  JobStatus,
  NavSection,
  ReviewStatus,
  ScreenedCandidatePayload,
} from './types';

const FALLBACK_AVATAR = '/src/assets/images/avatar_recruiter_lead_1798017635129.jpg';

const NAV_ITEMS: { id: NavSection; label: string; icon: ReactNode }[] = [
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'jobs', label: 'Jobs', icon: <Briefcase className="w-4 h-4" /> },
  { id: 'candidates', label: 'Candidates', icon: <Users className="w-4 h-4" /> },
  { id: 'compare', label: 'Compare', icon: <GitCompare className="w-4 h-4" /> },
  { id: 'pipeline', label: 'Pipeline', icon: <Workflow className="w-4 h-4" /> },
  { id: 'evaluation', label: 'Evaluation', icon: <ClipboardCheck className="w-4 h-4" /> },
];

const SECTION_LABELS: Record<NavSection, string> = {
  overview: 'Overview',
  jobs: 'Jobs',
  candidates: 'Candidates',
  compare: 'Compare',
  pipeline: 'Pipeline',
  evaluation: 'Evaluation',
};

function HireWiseApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [section, setSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [blindMode, setBlindMode] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const [jobs, setJobs] = useState<Job[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [evaluationLogs, setEvaluationLogs] = useState<EvaluationLog[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [activeCandidate, setActiveCandidate] = useState<Candidate | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  // Test Firestore connection on boot
  useEffect(() => {
    void testFirestoreConnection();
  }, []);

  // Auth listener & profile hydration
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          const userRef = doc(db, 'users', nextUser.uid);
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            await setDoc(userRef, {
              ownerId: nextUser.uid,
              displayName: clipStr(nextUser.displayName || nextUser.email?.split('@')[0], 120, 'Recruiter'),
              email: clipStr(nextUser.email, 160, 'unknown@example.com'),
              blindModeDefault: false,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            const data = snap.data();
            if (typeof data.blindModeDefault === 'boolean') {
              setBlindMode(data.blindModeDefault);
            }
          }
        } catch (error) {
          console.error('Profile hydration notice:', error);
        }
      } else {
        setJobs([]);
        setCandidates([]);
        setEvaluationLogs([]);
        setActiveCandidate(null);
      }
    });
    return unsubscribe;
  }, []);

  // Real-time owner-scoped subscriptions (bounded with limit)
  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;
    setDataLoading(true);

    const jobsQuery = query(
      collection(db, 'jobs'),
      where('ownerId', '==', uid),
      limit(50),
    );
    const getMillis = (val: unknown): number => {
      if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
        return (val as { toMillis: () => number }).toMillis();
      }
      if (val instanceof Date) return val.getTime();
      return 0;
    };
    const unsubJobs = onSnapshot(
      jobsQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Job, 'id'>) }))
          .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
        setJobs(list);
        setDataLoading(false);
      },
      (err) => {
        setDataLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'jobs');
      },
    );

    const candidatesQuery = query(
      collection(db, 'candidates'),
      where('ownerId', '==', uid),
      limit(100),
    );
    const unsubCandidates = onSnapshot(
      candidatesQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Candidate, 'id'>) }))
          .sort((a, b) => b.overallScore - a.overallScore);
        setCandidates(list);
        setActiveCandidate((prev) =>
          prev ? list.find((item) => item.id === prev.id) || null : null,
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'candidates'),
    );

    const logsQuery = query(
      collection(db, 'evaluationLogs'),
      where('ownerId', '==', uid),
      limit(50),
    );
    const unsubLogs = onSnapshot(
      logsQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<EvaluationLog, 'id'>) }))
          .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
        setEvaluationLogs(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'evaluationLogs'),
    );

    return () => {
      unsubJobs();
      unsubCandidates();
      unsubLogs();
    };
  }, [authReady, uid]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to sign in with Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleToggleBlindMode = async () => {
    const nextVal = !blindMode;
    setBlindMode(nextVal);
    if (!uid) return;
    try {
      await updateDoc(doc(db, 'users', uid), {
        displayName: clipStr(user?.displayName || user?.email?.split('@')[0], 120, 'Recruiter'),
        blindModeDefault: nextVal,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const handleCreateJob = async (data: Omit<Job, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
    if (!uid) return;
    const jobId = makeSafeId('job');
    const clean = sanitizeJobInput(data);
    try {
      await setDoc(doc(db, 'jobs', jobId), {
        ownerId: uid,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `jobs/${jobId}`);
    }
  };

  const handleUpdateJob = async (
    jobId: string,
    data: Partial<Omit<Job, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>,
  ) => {
    const existing = jobs.find((j) => j.id === jobId);
    if (!existing) return;
    const clean = sanitizeJobInput({
      title: data.title ?? existing.title,
      department: data.department ?? existing.department,
      location: data.location ?? existing.location,
      employmentType: data.employmentType ?? existing.employmentType,
      description: data.description ?? existing.description,
      requiredSkills: data.requiredSkills ?? existing.requiredSkills,
      preferredSkills: data.preferredSkills ?? existing.preferredSkills,
      minExperienceYears: data.minExperienceYears ?? existing.minExperienceYears,
      educationRequirement: data.educationRequirement ?? existing.educationRequirement,
      normalizedSummary: data.normalizedSummary ?? existing.normalizedSummary,
      status: existing.status,
    });
    try {
      await updateDoc(doc(db, 'jobs', jobId), {
        title: clean.title,
        department: clean.department,
        location: clean.location,
        employmentType: clean.employmentType,
        description: clean.description,
        requiredSkills: clean.requiredSkills,
        preferredSkills: clean.preferredSkills,
        minExperienceYears: clean.minExperienceYears,
        educationRequirement: clean.educationRequirement,
        normalizedSummary: clean.normalizedSummary,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `jobs/${jobId}`);
    }
  };

  const handleUpdateJobStatus = async (jobId: string, status: JobStatus) => {
    try {
      await updateDoc(doc(db, 'jobs', jobId), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `jobs/${jobId}`);
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    try {
      await deleteDoc(doc(db, 'jobs', jobId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `jobs/${jobId}`);
    }
  };

  const handleSeedSamples = async () => {
    if (!uid || seeding) return;
    setSeeding(true);
    try {
      for (const sample of SAMPLE_JOBS) {
        await handleCreateJob(sample);
      }
      setSection('jobs');
    } finally {
      setSeeding(false);
    }
  };

  const handleScreenSaved = async (
    job: Job,
    payload: ScreenedCandidatePayload,
  ): Promise<Candidate> => {
    if (!uid) throw new Error('Please sign in first.');
    const candidateId = makeSafeId('cand');
    const clean = sanitizeScreenedPayload(payload);
    const blindLabel = generateBlindLabel(candidates.length);
    const record = {
      ownerId: uid,
      jobId: job.id,
      jobTitle: clipStr(job.title, 140),
      blindLabel,
      ...clean,
      reviewStatus: 'pending' as ReviewStatus,
      recruiterNotes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'candidates', candidateId), record);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `candidates/${candidateId}`);
    }
    return {
      id: candidateId,
      ...record,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  };

  const handleUpdateReview = async (
    candidateId: string,
    reviewStatus: ReviewStatus,
    recruiterNotes: string,
  ) => {
    try {
      await updateDoc(doc(db, 'candidates', candidateId), {
        reviewStatus,
        recruiterNotes: clipStr(recruiterNotes, 2000),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `candidates/${candidateId}`);
    }
  };

  const handleRescreenCandidate = async (candidate: Candidate) => {
    const job = jobs.find((j) => j.id === candidate.jobId);
    if (!job) throw new Error('Associated job description no longer exists.');
    const resp = await fetch('/api/candidates/rescreen', {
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
          fullName: candidate.fullName,
          email: candidate.email,
          phone: candidate.phone,
          location: candidate.location,
          summary: candidate.summary,
          skills: candidate.skills,
          education: candidate.education,
          experience: candidate.experience,
          certifications: candidate.certifications,
          yearsOfExperience: candidate.yearsOfExperience,
          extractedTextPreview: candidate.extractedTextPreview,
        },
      }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data?.error || 'Re-screening failed.');

    try {
      await updateDoc(doc(db, 'candidates', candidate.id), {
        jobTitle: clipStr(job.title, 140),
        overallScore: Math.max(0, Math.min(100, Math.round(Number(data.overallScore) || 0))),
        skillsMatchScore: Math.max(0, Math.min(100, Math.round(Number(data.skillsMatchScore) || 0))),
        experienceMatchScore: Math.max(0, Math.min(100, Math.round(Number(data.experienceMatchScore) || 0))),
        educationMatchScore: Math.max(0, Math.min(100, Math.round(Number(data.educationMatchScore) || 0))),
        matchedSkills: Array.isArray(data.matchedSkills) ? data.matchedSkills.slice(0, 40) : [],
        missingSkills: Array.isArray(data.missingSkills) ? data.missingSkills.slice(0, 40) : [],
        recommendation: data.recommendation,
        explanation: clipStr(data.explanation, 2500),
        strengths: Array.isArray(data.strengths) ? data.strengths.slice(0, 10) : [],
        gaps: Array.isArray(data.gaps) ? data.gaps.slice(0, 10) : [],
        interviewQuestions: Array.isArray(data.interviewQuestions) ? data.interviewQuestions.slice(0, 8) : [],
        fairnessNotes: clipStr(data.fairnessNotes, 1000),
        agentTrace: Array.isArray(data.trace) ? data.trace.slice(0, 10) : Array.isArray(data.agentTrace) ? data.agentTrace.slice(0, 10) : candidate.agentTrace,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `candidates/${candidate.id}`);
    }
  };

  const handleDeleteCandidate = async (candidateId: string) => {
    try {
      await deleteDoc(doc(db, 'candidates', candidateId));
      setCompareIds((prev) => prev.filter((id) => id !== candidateId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `candidates/${candidateId}`);
    }
  };

  const handleSaveEvaluationLog = async (
    log: Omit<EvaluationLog, 'id' | 'ownerId' | 'createdAt'>,
  ) => {
    if (!uid) return;
    const logId = makeSafeId('eval');
    try {
      await setDoc(doc(db, 'evaluationLogs', logId), {
        ownerId: uid,
        testType: log.testType,
        targetCandidateId: clipStr(log.targetCandidateId, 128),
        targetJobTitle: clipStr(log.targetJobTitle, 140),
        summary: clipStr(log.summary, 600, 'Evaluation completed'),
        passed: Boolean(log.passed),
        scoreVariance: Math.max(0, Math.min(100, Number(log.scoreVariance) || 0)),
        latencyMs: Math.max(0, Math.min(120000, Math.round(Number(log.latencyMs) || 0))),
        details: clipStr(log.details, 2000),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `evaluationLogs/${logId}`);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-sm text-slate-500">Loading workspace...</p>
      </div>
    );
  }

  if (!user) {
    return <SignInView onSignIn={handleSignIn} error={authError} />;
  }

  const avatarSrc = !avatarFailed && user.photoURL ? user.photoURL : FALLBACK_AVATAR;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="px-6 py-5 border-b border-slate-200">
          <span className="text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap">
            HireWise AI
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 flex items-center gap-3">
          <img
            src={avatarSrc}
            alt={user.displayName || 'Recruiter'}
            referrerPolicy="no-referrer"
            onError={() => setAvatarFailed(true)}
            className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-slate-900 truncate">
              {user.displayName || 'Recruiter'}
            </p>
            <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-64 bg-white h-full border-r border-slate-200 flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <span className="text-lg font-display font-bold text-slate-900">HireWise AI</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900"
                aria-label="Close navigation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSection(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg ${
                      active ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-lg"
              >
                <LogOut className="w-4 h-4" />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 px-6 lg:px-10 bg-white/95 backdrop-blur-sm border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 text-slate-600 hover:text-slate-900"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-xs text-slate-500 truncate">
              Workspace <span className="mx-1.5 text-slate-300">/</span>{' '}
              <span className="text-slate-900 font-medium">{SECTION_LABELS[section]}</span>
            </p>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            {blindMode && (
              <span className="hidden sm:inline text-xs font-medium text-slate-700 whitespace-nowrap">
                Blind screening active
              </span>
            )}
            <button
              type="button"
              onClick={() => setSection('candidates')}
              className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Screen resume
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-6 lg:px-10 py-8">
          {dataLoading ? (
            <div className="space-y-4">
              <div className="h-8 w-56 bg-slate-200/70 rounded animate-pulse" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
                ))}
              </div>
              <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
            </div>
          ) : (
            <>
              {section === 'overview' && (
                <OverviewView
                  jobs={jobs}
                  candidates={candidates}
                  evaluationLogs={evaluationLogs}
                  blindMode={blindMode}
                  seeding={seeding}
                  onSeedSamples={handleSeedSamples}
                  onNavigate={setSection}
                  onOpenCandidate={setActiveCandidate}
                />
              )}
              {section === 'jobs' && (
                <JobsView
                  jobs={jobs}
                  candidates={candidates}
                  onCreateJob={handleCreateJob}
                  onUpdateJob={handleUpdateJob}
                  onUpdateJobStatus={handleUpdateJobStatus}
                  onDeleteJob={handleDeleteJob}
                  onSeedSamples={handleSeedSamples}
                  seeding={seeding}
                />
              )}
              {section === 'candidates' && (
                <CandidatesView
                  jobs={jobs}
                  candidates={candidates}
                  blindMode={blindMode}
                  onToggleBlindMode={() => void handleToggleBlindMode()}
                  onScreenSaved={handleScreenSaved}
                  onOpenCandidate={setActiveCandidate}
                  onCompareSelected={(ids) => {
                    setCompareIds(ids);
                    setSection('compare');
                  }}
                  onGoToJobs={() => setSection('jobs')}
                />
              )}
              {section === 'compare' && (
                <CompareView
                  jobs={jobs}
                  candidates={candidates}
                  initialSelectedIds={compareIds}
                  blindMode={blindMode}
                  onUpdateReview={handleUpdateReview}
                  onOpenCandidate={setActiveCandidate}
                />
              )}
              {section === 'pipeline' && (
                <PipelineView candidates={candidates} blindMode={blindMode} />
              )}
              {section === 'evaluation' && (
                <EvaluationView
                  jobs={jobs}
                  candidates={candidates}
                  evaluationLogs={evaluationLogs}
                  blindMode={blindMode}
                  onSaveEvaluationLog={handleSaveEvaluationLog}
                />
              )}
            </>
          )}
        </main>
      </div>

      <CandidateDrawer
        candidate={activeCandidate}
        blindMode={blindMode}
        onClose={() => setActiveCandidate(null)}
        onUpdateReview={handleUpdateReview}
        onRescreen={handleRescreenCandidate}
        onDelete={handleDeleteCandidate}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <HireWiseApp />
    </ErrorBoundary>
  );
}
