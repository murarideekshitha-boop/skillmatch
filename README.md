# HireWise AI

**Intelligent Candidate Screening & Recruitment Automation System**

**Live Frontend URL:** [https://ais-pre-w52jcqiidveznn3x3rwfjd-1053187792230.asia-east1.run.app](https://ais-pre-w52jcqiidveznn3x3rwfjd-1053187792230.asia-east1.run.app)

---

## Overview

HireWise AI is a full-stack candidate screening web application that streamlines early-stage recruitment by extracting structured profiles from resumes, normalizing job descriptions into rubric criteria, executing a multi-stage Google Gemini evaluation workflow, and presenting explainable rankings to support human-reviewed shortlisting decisions.

It is designed around responsible hiring practices: every applicant defaults to **Pending** review, **Blind Screening Mode** hides identifying details during preliminary evaluation, and fairness notes accompany each score to confirm protected attributes are excluded from matching.

## Curriculum Objectives Implemented

| Objective | Focus Area | Implemented In App |
| --- | --- | --- |
| **1. Architecture & Requirements** | Recruitment workflow & system design | Interactive **Pipeline** view mapping all 5 stages, inputs/outputs, governance controls, and stack architecture |
| **2. Resume Parsing & Extraction** | Structured candidate profiles from PDF/DOCX/TXT | Server-side ingestion (`multer` in-memory + `mammoth` for DOCX + native multimodal PDF parsing via Gemini) extracting skills, roles, education, certifications, and tenure |
| **3. AI Matching & Screening Agents** | Explainable evaluation & recommendations | Sequential Gemini Interactions API workflow performing profile extraction, weighted rubric scoring (Skills 50%, Experience 35%, Education 15%), explainable rationale, gaps, and interview questions |
| **4. Recruitment Management UI** | Interactive React + TypeScript workbench | **Overview** dashboard, **Jobs** CRUD + AI normalization, **Candidates** upload/search/filter table, slide-over **Candidate Drawer**, **Compare** matrix & charts, and Blind Screening toggle |
| **5. Evaluate, Test & Deploy** | Reliability, consistency & ethics | **Evaluation** suite with live JSON schema health check, dual-run score consistency test (drift tracking), extraction completeness audit, ethics checklist, and known limitations |

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide Icons
- **Backend API:** Node.js, Express, `tsx`, Multer (memory storage), Mammoth (DOCX text extraction), Zod (validation)
- **AI Engine:** `@google/genai` SDK using the server-side Interactions API (`gemini-helium`) with strict lowercase JSON Schema outputs
- **Persistence & Auth:** Firebase Firestore (owner-scoped security rules) and Google Sign-In
- **Security & Quality:** ESLint with `@firebase/eslint-plugin-security-rules`, TypeScript type checking, strict Firestore schema validation

## Project Structure

```text
├── index.html                  # App metadata, OpenGraph tags & font links
├── server.ts                   # Express API routes + PDF/DOCX parsing + Gemini pipeline
├── firestore.rules             # Production owner-scoped Firestore security rules
├── firebase-blueprint.json     # Schema blueprint synced with validation helpers
├── security_spec.md            # Security invariants & adversarial test scenarios
├── .env.example                # Environment variable placeholders
├── package.json                # Scripts & dependencies
└── src/
    ├── App.tsx                 # Auth gate, Firestore subscriptions & workspace shell
    ├── types.ts                # Shared domain & API TypeScript interfaces
    ├── index.css               # Tailwind v4 design tokens & base typography
    ├── lib/
    │   ├── firebase.ts         # Firebase initialization & structured error helper
    │   ├── validation.ts       # Input sanitization, ID helpers & formatting
    │   └── sampleData.ts       # Optional sample job openings & test resumes
    └── components/
        ├── SignInView.tsx      # Google Sign-In landing view
        ├── OverviewView.tsx    # KPIs, score distribution chart & recent queue
        ├── JobsView.tsx        # Job description CRUD & AI requirement normalization
        ├── CandidatesView.tsx  # Resume upload, paste text, filters & ranked table
        ├── CandidateDrawer.tsx # Explainable scores, profile, interview & agent trace
        ├── CompareView.tsx     # Side-by-side comparison chart & skill matrix
        ├── PipelineView.tsx    # Interactive 5-stage workflow & live run trace
        ├── EvaluationView.tsx  # Schema health, consistency drift & completeness QA
        └── ErrorBoundary.tsx   # Runtime error boundary fallback
```

## API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Returns server status, configured model, and supported formats |
| `POST` | `/api/jobs/normalize` | Extracts required/preferred skills, min experience, and summary from a JD |
| `POST` | `/api/candidates/screen` | Runs the 5-stage resume ingestion, extraction, scoring, and explainability pipeline |
| `POST` | `/api/candidates/rescreen` | Re-evaluates an existing parsed profile against updated job requirements |
| `POST` | `/api/evaluation/schema-check` | Verifies live Gemini structured JSON schema compliance and latency |
| `POST` | `/api/evaluation/consistency` | Runs dual parallel scoring to measure variance delta across repeat runs |

## Environment Variables

Copy `.env.example` to `.env` for local runs and configure values without committing secrets:

```env
GEMINI_API_KEY="MY_GEMINI_API_KEY"
APP_URL="https://ais-pre-w52jcqiidveznn3x3rwfjd-1053187792230.asia-east1.run.app"
```

- `GEMINI_API_KEY` is accessed strictly server-side inside `server.ts` and is never exposed to the browser bundle.
- `APP_URL` reflects the hosted Cloud Run frontend URL (`https://ais-pre-w52jcqiidveznn3x3rwfjd-1053187792230.asia-east1.run.app`).

## Local Development & Verification

```bash
# Install dependencies
npm install

# Run full-stack dev server (Express + Vite middleware on port 3000)
npm run dev

# Type-check TypeScript
npm run lint

# Build frontend bundle for production
npm run build

# Lint Firestore security rules
npx eslint firestore.rules
```

## Security & Responsible AI Notes

- **API Key Isolation:** Gemini calls run exclusively through server-side `/api/*` routes.
- **In-Memory Uploads:** Uploaded `.pdf`, `.docx`, and `.txt` files are limited to 10 MB, validated by extension, and processed in memory without writing to disk.
- **Owner-Scoped Persistence:** Firestore rules isolate `/users`, `/jobs`, `/candidates` (including applicant contact details), and append-only `/evaluationLogs` strictly to the verified signed-in owner.
- **Human-in-the-Loop Decisions:** AI scores and rationales assist screening only; recruiters always control shortlist, hold, and decline outcomes. Review and customize `firestore.rules` before sharing across multi-recruiter organizations.

## Known Limitations

- Low-resolution or scanned image-heavy PDFs may yield lower extraction recall than selectable-text PDF or DOCX resumes.
- LLM evaluations can exhibit minor variance across equivalent phrasings; run **Score consistency check** under the Evaluation tab to monitor drift.
- Domain-specific acronyms absent from a job description may be marked missing until verified during human review.
