import type { EmploymentType, JobStatus } from '../types';

export interface SampleJobSeed {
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
}

export const SAMPLE_JOBS: SampleJobSeed[] = [
  {
    title: 'Applied AI Engineer (NLP & Agents)',
    department: 'AI Platform',
    location: 'Bengaluru / Hybrid',
    employmentType: 'Full-time',
    description:
      'Build and scale document understanding, retrieval-augmented generation, and multi-step agentic workflows using Python, Google Gemini, LangChain, and LangGraph. Partner with product teams to design structured JSON extraction pipelines, evaluation harnesses, prompt rubrics, and human-in-the-loop review interfaces deployed on Google Cloud Platform (Cloud Run and Vertex AI).',
    requiredSkills: ['Python', 'Google Gemini', 'LangChain', 'LangGraph', 'NLP', 'Prompt Engineering', 'REST APIs'],
    preferredSkills: ['Google Cloud Platform', 'Vertex AI', 'TypeScript', 'React', 'Evaluation Metrics'],
    minExperienceYears: 2,
    educationRequirement: "Bachelor's degree in Computer Science, Data Science, AI, or related field",
    normalizedSummary:
      'Seeking an Applied AI Engineer with 2+ years of hands-on experience designing LLM extraction pipelines, LangGraph/LangChain agent workflows, and evaluation frameworks on GCP.',
    status: 'open',
  },
  {
    title: 'Full-Stack React & TypeScript Developer',
    department: 'Product Engineering',
    location: 'Remote',
    employmentType: 'Full-time',
    description:
      'Design and deliver responsive SaaS workflow applications with React, TypeScript, Vite, and Tailwind CSS. Integrate RESTful backend APIs, manage authenticated cloud persistence with Firebase Firestore, build high-density comparison tables and data visualizations, and maintain accessible WCAG AA UI standards.',
    requiredSkills: ['React', 'TypeScript', 'Tailwind CSS', 'Vite', 'REST APIs', 'Git'],
    preferredSkills: ['Firebase', 'Node.js', 'Express', 'Recharts', 'Accessibility (WCAG)'],
    minExperienceYears: 3,
    educationRequirement: "Bachelor's degree in Computer Science or equivalent practical experience",
    normalizedSummary:
      'Looking for a Full-Stack Developer with 3+ years building modern React + TypeScript dashboards integrated with cloud persistence and REST APIs.',
    status: 'open',
  },
];

export const SAMPLE_RESUMES: { label: string; fileName: string; text: string }[] = [
  {
    label: 'Strong AI Engineer',
    fileName: 'ananya_rao_resume.txt',
    text: `Ananya Rao
Email: ananya.rao@example.com | Phone: +91-98450-11223 | Location: Bengaluru, India

Summary
Applied AI Engineer with 3.5 years of experience designing production NLP extraction systems, multi-step LLM screening agents, and cloud-hosted evaluation pipelines using Python, Google Gemini, LangChain, and LangGraph.

Skills
Python, Google Gemini, LangChain, LangGraph, FastAPI, REST APIs, NLP, Prompt Engineering, Google Cloud Platform, Cloud Run, Vertex AI, PyMuPDF, python-docx, TypeScript, React, Evaluation Harnesses

Experience
AI Engineer — Verve Talent Labs (2023 – Present | 2 years)
- Designed a 5-stage LangGraph document screening workflow extracting structured JSON profiles from PDF and DOCX resumes with 94% field recall.
- Built prompt regression tests and score-variance evaluation checks on Vertex AI reducing ranking drift across rubric updates.
- Deployed containerized FastAPI backend endpoints on Google Cloud Run with structured error handling.

Associate Machine Learning Engineer — Northstar Analytics (2021 – 2023 | 1.5 years)
- Implemented entity extraction and semantic skill normalization across 120k+ unstructured job descriptions using Python and transformer embeddings.
- Collaborated with frontend engineers to surface explainable match rationales and blind-screening toggles.

Education
B.Tech in Computer Science and Engineering — PES University, Bengaluru (2021)

Certifications
Google Cloud Professional Machine Learning Engineer (2024)`,
  },
  {
    label: 'Mid-Level Backend / ML',
    fileName: 'rohan_kulkarni_resume.txt',
    text: `Rohan Kulkarni
Email: rohan.k@example.com | Phone: +91-97654-33210 | Location: Pune, India

Summary
Software Engineer with 2 years of Python backend development and growing exposure to generative AI APIs, document parsing, and cloud REST services.

Skills
Python, Flask, FastAPI, REST APIs, SQL, PostgreSQL, Docker, NLP basics, Prompt Engineering, Git, Pandas, Scikit-learn, Google Cloud Platform

Experience
Software Engineer — FinStack Systems (2024 – Present | 2 years)
- Built PDF invoice parsing microservices in Python using pdfplumber and regex validators.
- Integrated LLM summarization prompts to produce structured weekly compliance digests via REST APIs.
- Maintained automated Pytest suites covering API response schemas and input validation.

Education
B.E. in Information Technology — Pune Institute of Computer Technology (2024)

Certifications
AWS Cloud Practitioner (2023)`,
  },
  {
    label: 'Frontend Specialist',
    fileName: 'meera_nair_resume.txt',
    text: `Meera Nair
Email: meera.nair@example.com | Phone: +91-99001-44556 | Location: Remote (Kochi, India)

Summary
Senior Frontend Developer with 4 years of experience architecting high-density SaaS dashboards in React, TypeScript, Vite, and Tailwind CSS with strong focus on accessibility and real-time cloud persistence.

Skills
React, TypeScript, JavaScript, Vite, Tailwind CSS, HTML5, CSS3, Firebase Firestore, Node.js, Express, REST APIs, Recharts, Accessibility (WCAG), Git, Testing Library

Experience
Frontend Engineer — Brightwork Cloud (2022 – Present | 3 years)
- Led the React + TypeScript redesign of an enterprise recruitment pipeline and side-by-side comparison workspace serving 18,000 monthly users.
- Implemented accessible keyboard-navigable data tables, segmented filters, and Recharts analytics dashboards.
- Built Firebase Auth and Firestore persistence layers with strict client-side validation.

UI Developer — PixelCraft Studio (2021 – 2022 | 1 year)
- Delivered responsive marketing and web application components using Tailwind CSS and REST API integrations.

Education
B.Sc. in Computer Science — University of Kerala (2021)`,
  },
];
