import { ArrowRight, CheckCircle2, FileText, Scale, ShieldCheck } from 'lucide-react';
import { useState } from 'react';

interface SignInViewProps {
  onSignIn: () => Promise<void>;
  error: string | null;
}

const WORKSPACE_HERO_URL = '/src/assets/images/signin_workspace_hero_1798017634490.jpg';

export function SignInView({ onSignIn, error }: SignInViewProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const handleClick = async () => {
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="w-full max-w-[1440px] mx-auto px-6 lg:px-10 py-5 flex items-center justify-between gap-8 border-b border-slate-200/80 bg-white/80 backdrop-blur-sm">
        <span className="text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          HireWise AI
        </span>
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          <a href="#workflow" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            Workflow
          </a>
          <a href="#governance" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            Governance
          </a>
        </nav>
        <button
          type="button"
          onClick={handleClick}
          disabled={signingIn}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {signingIn ? 'Signing in...' : 'Sign in'}
        </button>
      </header>

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-6 lg:px-10 py-12 lg:py-20">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium text-blue-700 tracking-wide mb-4">
              Recruitment Intelligence Workbench
            </p>
            <h1 className="text-4xl lg:text-5xl font-display font-bold tracking-tight text-slate-900 leading-[1.12] mb-6">
              Consistent candidate screening with explainable AI review
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-xl mb-8">
              Upload PDF or DOCX resumes, normalize job descriptions into structured criteria, run multi-stage Gemini matching workflows, and support fair, human-reviewed shortlisting decisions.
            </p>

            <div className="flex flex-wrap items-center gap-4 mb-10">
              <button
                type="button"
                onClick={handleClick}
                disabled={signingIn}
                className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {signingIn ? 'Connecting Google account...' : 'Continue with Google'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <span className="text-xs text-slate-500">
                Private recruiter workspace · Data saved in Firestore
              </span>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-8 px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg max-w-xl"
              >
                {error}
              </div>
            )}

            <div id="workflow" className="grid sm:grid-cols-3 gap-6 pt-8 border-t border-slate-200">
              <div>
                <FileText className="w-4 h-4 text-slate-700 mb-2" />
                <h2 className="text-sm font-semibold text-slate-900 mb-1">Resume Extraction</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Parse PDF, DOCX, and TXT resumes into structured skills, roles, and degrees.
                </p>
              </div>
              <div>
                <Scale className="w-4 h-4 text-slate-700 mb-2" />
                <h2 className="text-sm font-semibold text-slate-900 mb-1">Rubric Matching</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Weighted 50/35/15 scoring with matched and missing skill gaps per role.
                </p>
              </div>
              <div id="governance">
                <ShieldCheck className="w-4 h-4 text-slate-700 mb-2" />
                <h2 className="text-sm font-semibold text-slate-900 mb-1">Human Governance</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Blind screening mode, fairness notes, and recruiter sign-off audit trails.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex">
            <div className="relative w-full min-h-[340px] lg:min-h-[480px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              {!imgFailed ? (
                <img
                  src={WORKSPACE_HERO_URL}
                  alt="Minimalist daylight recruitment workspace with glass partitions and light oak desk"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-slate-100 via-blue-50/40 to-slate-200 flex items-center justify-center p-10">
                  <div className="text-center">
                    <p className="text-sm font-semibold text-slate-700">HireWise AI Workspace</p>
                    <p className="text-xs text-slate-500 mt-1">Structured Screening & Comparison</p>
                  </div>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-transparent p-6 lg:p-8">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-white/90">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                    5-stage screening pipeline
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Explainable interview prompts</span>
                  <span aria-hidden="true">·</span>
                  <span>Consistency QA suite</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
