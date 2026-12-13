/*
  EMAILJS SETUP (takes ~5 min):
  1. Go to emailjs.com → create free account
  2. Add Service → connect your Gmail
  3. Email Templates → create template with these variables:
       Subject: "Portfolio contact from {{from_name}}"
       Body:    Name: {{from_name}}
                Email: {{from_email}}
                Message: {{message}}
  4. Copy Service ID → CONFIG.emailjs.serviceId
  5. Copy Template ID → CONFIG.emailjs.templateId
  6. Account → API Keys → Public Key → CONFIG.emailjs.publicKey

  CMS SETUP:
  1. Create a Supabase project at supabase.com
  2. Run the SQL from scripts/setup.sql in the Supabase SQL editor
  3. Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env
  4. Run `node scripts/seed.js` to seed initial content
  5. Visit /admin to log in and enter edit mode
  6. If saving ventures or open source reports a missing column, run
     supabase/migrations/20261213160000_add_open_source_and_stealth_startup.sql
     in the Supabase SQL editor (safe to re-run).
*/

import { useState, useEffect, useRef, useCallback } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import './index.css';

import { CMSContext } from './context/CMSContext';
import { useAuth } from './hooks/useAuth';
import { useContent } from './hooks/useContent';
import AdminLogin from './components/AdminLogin';
import CMSToolbar from './components/cms/CMSToolbar';
import EditableText from './components/cms/EditableText';
import EditableTextarea from './components/cms/EditableTextarea';
import EditableSkills from './components/cms/EditableSkills';
import EditableExperience from './components/cms/EditableExperience';
import EditableProject from './components/cms/EditableProject';
import ResumeUpload from './components/cms/ResumeUpload';
import { mergeSkills, mergeStats, resolveResume, resolveSectionList, resumeFrameSrc, shouldAppendPlus, withPlusSuffix } from './lib/content';

/* ═══════════════════════════════════════════════
   LOCAL FALLBACK CONFIG
   Used when Supabase is not configured or unreachable.
   Also used as seed data (see scripts/seed.js).
   ═══════════════════════════════════════════════ */
export const CONFIG = {
  emailjs: {
    serviceId: "service_jsv6s4b",
    templateId: "template_j2906jv",
    publicKey: "PXUnN2AtGOOMoLDhD",
  },

  // Supabase stats usernames (not editable via CMS)
  githubUsername: "theinfinity1410",
  leetcodeUsername: "infinity1410",

  // Fallback content (mirrors Supabase schema)
  hero: {
    name: "Swayam Gosavi",
    headline: "backend, ai, cloud engineer",
    location: "Pune, India",
    openToWork: true,
  },

  stats: {
    yearsExperience: "100+",
    yearsExperienceLabel: "b2b businesses onboarded",
    recordsProcessed: "105+",
    recordsProcessedLabel: "production tenants served",
    projectsBuilt: "99.27%",
    projectsBuiltLabel: "pension forecast accuracy",
  },

  about: {
    intro: "software developer, building tech for the love of it.",
    paragraphs: [
      "Backend, AI and Cloud Engineer based in Pune with a love to build and ship things that solve problems, because I enjoy solving problems.",
      "Lately, in backend, I have been working on networking, which helps me understand how overcoming networking level bottlenecks of a built system enhances the throughput of it.",
      "In AI, I am diving deep into agentic ai and its real world applications. Efficient agent orchestration interests me the most. Working in stealth on a potential agentic SaaS.",
      "Apart from Backend and AI, I also have explored Cybersecurity, Blockchain and Edge computing. I love working at the confluence of various domains and diving deep into the complexities of them.",
    ],
  },

  skills: {
    languages: ["Python", "TypeScript", "JavaScript", "Go", "Java", "C++", "Bash", "SQL"],
    frameworks: ["FastAPI", "Flask", "Node.js", "Express", "React", "TanStack", "gRPC", "BullMQ"],
    infrastructure: ["AWS", "GCP", "Azure", "Vercel", "Docker", "Kubernetes", "Terraform", "PostgreSQL", "MySQL", "MongoDB", "Supabase", "Redis", "NGINX", "GitHub Actions"],
    aiml: ["LangChain", "LangGraph", "Langfuse", "Claude SDK", "OpenAI API", "Bedrock", "Ollama", "RAG", "MCP", "Evals"],
  },

  experience: [
    {
      id: "exp-1",
      role: "software developer",
      company: "Tecnvirons Pvt Ltd",
      employmentType: "internship",
      location: "remote · pune",
      startDate: "Jul 2025",
      endDate: "Jan 2026",
      duration: "6 months",
      description: [
        "architected, built and shipped the complete multitenant b2b ai-telecalling system in just a month",
        "designed rag-langchain systems, built ai-voice calling using google adk, integrated meta apis (wabAs, ads, instagram) into crm, along with payment gateway",
        "owned azure infra — my product generated more than 50% of the startup revenue",
      ],
      techStack: ["python", "typescript", "fastapi", "langchain", "redis", "azure", "docker", "google-adk"],
      companyUrl: "https://www.tecnvirons.in/",
      logo: "https://media.licdn.com/dms/image/v2/D4D0BAQGfVrAaBJxx-g/company-logo_200_200/B4DZg8HiUcHYAI-/0/1753355266130/wwwtecnvironsin_logo?e=1788998400&v=beta&t=oZBTTUgGTXi55JvSrU4L8Kmt3iXaa5H5wQ4olB6tmiU",
      displayOrder: 1,
    },
    {
      id: "exp-2",
      role: "web-master",
      company: "PICT IEEE Student Branch",
      employmentType: "member",
      location: "pune (on-site)",
      startDate: "jul 2023",
      endDate: "present",
      duration: "",
      description: [
        "serving as the current web-development head at pict ieee student branch, contributing to the development of many projects serving college students",
        "built mcq platforms, main e-commerce websites, online judge and cp platforms",
        "the projects I contributed in served 3000+ students across pune and atleast 400+ in college",
      ],
      techStack: ["javascript", "typescript", "python", "docker", "aws", "gcp", "postgres", "mongodb"],
      companyUrl: "https://pictieee.in",
      logo: "https://media.licdn.com/dms/image/v2/C510BAQENuh96s77pDA/company-logo_200_200/company-logo_200_200/0/1631437971154/pisbieee_logo?e=1788998400&v=beta&t=kAXKNTQudT-kguYIPxISWl48zqQEu202fHMPjrMNmEU",
      displayOrder: 2,
    },
  ],

  currently_building: [
    {
      id: "build-1",
      name: "indexgpt",
      description: ["an index for chat-apps and a unified memory for different chat-apps"],
      status: "active",
      githubUrl: "https://github.com/theinfinity1410/indexgpt",
      techStack: ["javascript", "python", "fastapi", "openai", "gemini", "anthropic"],
      progressPercent: 30,
      displayOrder: 1,
    },
    {
      id: "build-2",
      name: "network-protocol",
      description: ["a learning project, a network protocol built on the top of TCP/IP stack"],
      status: "active",
      githubUrl: "https://github.com/theinfinity1410",
      techStack: ["Go", "C++"],
      progressPercent: 5,
      displayOrder: 2,
    },
  ],

  projects: [
    {
      id: "proj-1",
      name: "online-judge",
      metric: "300+",
      metricLabel: "college-students",
      description: ["an online judge built from scratch for intra-college coding competitions", "served concurrent 300+ users"],
      githubUrl: "https://github.com/maitreya-16/my-online-judge",
      techStack: ["python", "javascript", "postgresql", "flask", "redis", "celery", "docker", "aws", "gcp"],
      featured: true,
      displayOrder: 1,
    },
    {
      id: "proj-2",
      name: "quicksilver",
      metric: "10+",
      metricLabel: "instant frontends",
      description: ["a real-time fast ai code generation platform for on-the-go, sandboxed, prod-ready node.js frontends"],
      githubUrl: "https://github.com/theinfinity1410/QuickSilver",
      techStack: ["typescript", "web-containers", "postgresql", "websockets", "aws"],
      featured: true,
      displayOrder: 2,
    },
    {
      id: "proj-3",
      name: "phason",
      metric: "100+",
      metricLabel: "npm downloads",
      description: ["an intelligent cli tool that generates custom toned git commit messages, uses git diff, distributed on npm"],
      githubUrl: "https://www.npmjs.com/package/phason",
      techStack: ["typescript", "ollama", "npm"],
      featured: true,
      displayOrder: 3,
    },
    {
      id: "proj-4",
      name: "credenz-backend",
      metric: "10000+",
      metricLabel: "users",
      description: ["a management system website built for our pisb club's flagship event. handled 100000 users concurrent data"],
      githubUrl: "https://github.com/Vic710/Credenz26Backend/",
      techStack: ["typescript", "prisma", "postgresql", "aws", "gcp"],
      featured: true,
      displayOrder: 4,
    },
  ],

  also_built: [
    {
      id: "also-1",
      name: "distributed computing using raspberry pi cluster",
      description: ["a home-lab server built from cluster of 3 raspberry pis doing distributed and parallel computing."],
      techStack: ["python", "redis", "linux", "mpi-python", "aws"],
      displayOrder: 1,
    },
    {
      id: "also-2",
      name: "financial modelling using monte-carlo algorithm simulator",
      description: ["ran a var financial model simulator on the homelab server I built, using montecarlo algorithm"],
      techStack: ["python", "redis", "aws"],
      displayOrder: 2,
    },
    {
      id: "also-3",
      name: "blockchain based social media web-app",
      description: ["built a blockchain based social media web-app to learn blockchain"],
      techStack: ["javascript", "react", "solana", "metamask", "ethereum"],
      displayOrder: 3,
    },
    {
      id: "also-4",
      name: "basic ad-blocker",
      description: ["a basic ad-blocker extension just because I was bored"],
      techStack: ["javascript"],
      displayOrder: 4,
    },
    {
      id: "also-5",
      name: "portfolio-ai",
      description: ["gave an ai api info about me and made a bot which served as my assistant. Primary objective was to practice prompt engineering"],
      techStack: ["typescript", "groq"],
      displayOrder: 5,
    },
  ],

  open_source: [],
  stealth_startup: [],

  contact: {
    email: "swayamgosavi1410@gmail.com",
    github: "github.com/theinfinity1410",
    linkedin: "linkedin.com/in/infinity1410",
    phone: "+91 9822687804",
    twitter: "x.com/infinity_1410",
  },

  // Bundled AI Engineering resume. An admin upload newer than
  // lastUpdated replaces this in the modal; /resume.pdf stays this file.
  resume: {
    fileName: "Swayam_Gosavi_AI_Resume.pdf",
    url: "/resume.pdf",
    lastUpdated: "2026-12-13T00:00:00.000Z",
  },

  seo: {
    title: "Swayam Gosavi — Backend, AI & Cloud Engineer",
    description: "building, breaking and shipping tech, in the deep rabbit holes of backend, agentic ai, cloud-infra.",
  },
};

/* ═══════════════════════════════════════════════
   HOOK: merge Supabase content with local fallback
   ═══════════════════════════════════════════════ */
function useResolvedContent(supabaseContent) {
  if (!supabaseContent) return CONFIG;
  return {
    ...CONFIG,
    hero: { ...CONFIG.hero, ...supabaseContent.hero },
    stats: mergeStats(CONFIG.stats, supabaseContent.stats),
    about: { ...CONFIG.about, ...supabaseContent.about },
    skills: mergeSkills(CONFIG.skills, supabaseContent.skills),
    experience: supabaseContent.experience || CONFIG.experience,
    currently_building: supabaseContent.currently_building || CONFIG.currently_building,
    projects: supabaseContent.projects || CONFIG.projects,
    open_source: resolveSectionList(supabaseContent, 'open_source', CONFIG.open_source),
    stealth_startup: resolveSectionList(supabaseContent, 'stealth_startup', CONFIG.stealth_startup),
    also_built: supabaseContent.also_built || CONFIG.also_built,
    contact: { ...CONFIG.contact, ...supabaseContent.contact },
    resume: resolveResume(CONFIG.resume, supabaseContent.resume),
    seo: { ...CONFIG.seo, ...supabaseContent.seo },
  };
}

/* ═══════════════════════════════════════════════
   HELPER: highlight numbers in impact text
   ═══════════════════════════════════════════════ */
function HighlightedText({ text }) {
  const parts = text.split(/(\d[\d,+Mk%x]*\+?|\d+%|\b\d+\b)/g);
  return (
    <>
      {parts.map((part, i) =>
        /^\d/.test(part) ? (
          <span key={i} className="highlight">{part}</span>
        ) : (
          part
        )
      )}
    </>
  );
}

/* ═══════════════════════════════════════════════
   HOOK: IntersectionObserver section reveal
   ═══════════════════════════════════════════════ */
function useReveal(loading) {
  useEffect(() => {
    if (loading) return;
    const els = document.querySelectorAll('.reveal');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('visible');
            observer.unobserve(e.target);
          }
        });
      },
      { threshold: 0.07 }
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [loading]);
}

/* ═══════════════════════════════════════════════
   COMPONENT: PDF Modal
   ═══════════════════════════════════════════════ */
function PDFModal({ onClose, resume, onSaveResume }) {
  useEffect(() => {
    const handleKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const url = resumeFrameSrc(resume || CONFIG.resume);

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = url;
    a.download = resume?.fileName || 'swayam_gosavi_resume.pdf';
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
  };

  return (
    <div className="pdf-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="pdf-modal" onClick={(e) => e.stopPropagation()}>
        <div className="pdf-modal-header">
          <span className="pdf-filename">{resume?.fileName || 'resume.pdf'}</span>
          <div className="pdf-header-btns">
            <button className="pdf-header-btn" onClick={handleDownload}>download ↓</button>
            <button className="pdf-header-btn close-btn" onClick={onClose}>✕ close</button>
          </div>
        </div>
        <ResumeUpload resume={resume} onSave={onSaveResume} />
        <div className="pdf-viewer-container" style={{ flex: 1, width: '100%' }}>
          <iframe 
            src={url} 
            width="100%" 
            height="100%" 
            style={{ border: 'none' }} 
            title="Resume"
          />
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   COMPONENT: Nav
   ═══════════════════════════════════════════════ */
/* ═══════════════════════════════════════════════
   COMPONENT: Nav
   ═══════════════════════════════════════════════ */
function Nav({ theme, toggleTheme, openPDF, contact, updateSection }) {
  const scrollTo = (id) => {
    document.querySelector(`[data-section="${id}"]`)?.scrollIntoView({ behavior: 'smooth' });
  };

  const dockLinks = [
    { id: 'dock-github', name: 'GitHub', handle: contact.github, arrow: '↗', href: `https://${contact.github}` },
    { id: 'dock-linkedin', name: 'LinkedIn', handle: contact.linkedin, arrow: '↗', href: `https://${contact.linkedin}` },
    { id: 'dock-x', name: 'X', handle: contact.twitter || 'x.com', arrow: '↗', href: `https://${contact.twitter || 'x.com'}` },
    { id: 'dock-leetcode', name: 'LeetCode', handle: contact.leetcodeUsername || 'leetcode.com', arrow: '↗', href: `https://leetcode.com/${contact.leetcodeUsername || ''}` },
    { id: 'dock-spotify', name: 'Spotify', handle: 'spotify.com', arrow: '↗', href: 'https://spotify.com' },
    { id: 'dock-email', name: 'Email', handle: contact.email, arrow: '↗', href: `mailto:${contact.email}` },
  ];

  return (
    <nav>
      <div className="nav-logo">
        ~/{CONFIG.hero.name.split(' ')[0].toLowerCase()}
        <span className="cursor" aria-hidden="true" />
      </div>

      <div className="nav-links">
        {['about', 'experience', 'projects', 'stats'].map((s) => (
          <a key={s} href={`#${s}`} onClick={(e) => { e.preventDefault(); scrollTo(s); }}>
            {s}
          </a>
        ))}
        <button
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'light mode' : 'dark mode'}
        >
          {theme === 'dark' ? '○' : '●'}
        </button>
      </div>
    </nav>
  );
}

/* ═══════════════════════════════════════════════
   COMPONENT: SocialIcons
   ═══════════════════════════════════════════════ */
function SocialIcons({ contact }) {
  const waNumber = (contact.phone || '').replace(/[^0-9]/g, '');
  const ghUrl = contact.github ? (contact.github.startsWith('http') ? contact.github : `https://${contact.github}`) : 'https://github.com';
  const liUrl = contact.linkedin ? (contact.linkedin.startsWith('http') ? contact.linkedin : `https://${contact.linkedin}`) : 'https://linkedin.com';
  const xUrl = contact.twitter ? (contact.twitter.startsWith('http') ? contact.twitter : `https://${contact.twitter}`) : 'https://x.com';

  return (
    <div className="social-icons">
      {/* GitHub */}
      <a className="social-icon-btn" href={ghUrl} target="_blank" rel="noopener noreferrer" title="GitHub">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor">
          <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
        </svg>
      </a>

      {/* LinkedIn */}
      <a className="social-icon-btn" href={liUrl} target="_blank" rel="noopener noreferrer" title="LinkedIn">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
        </svg>
      </a>

      {/* X */}
      <a className="social-icon-btn" href={xUrl} target="_blank" rel="noopener noreferrer" title="X">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.246l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      </a>

      {/* Gmail */}
      <a className="social-icon-btn" href={`mailto:${contact.email}`} title="Gmail">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor">
          <path d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z" />
        </svg>
      </a>

      {/* WhatsApp */}
      {contact.phone && (
        <a className="social-icon-btn" href={`https://wa.me/${waNumber}`} target="_blank" rel="noopener noreferrer" title="WhatsApp">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
        </a>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   COMPONENT: HeroContactWidget
   ═══════════════════════════════════════════════ */
function HeroContactWidget({ hero, contact, content, updateSection, openPDF }) {
  const [step, setStep] = useState('message'); // 'message', 'email', 'sending', 'sent', 'error'
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [showCalModal, setShowCalModal] = useState(false);

  const ghUrl = contact?.github ? (contact.github.startsWith('http') ? contact.github : `https://${contact.github}`) : '#';
  const liUrl = contact?.linkedin ? (contact.linkedin.startsWith('http') ? contact.linkedin : `https://${contact.linkedin}`) : '#';
  const xUrl = contact?.twitter ? (contact.twitter.startsWith('http') ? contact.twitter : `https://${contact.twitter}`) : '#';
  const mailtoUrl = contact?.email ? `mailto:${contact.email}` : '#';

  const handleNext = () => {
    if (step === 'message' && message.trim()) setStep('email');
  };

  const handleSend = async (skipEmail = false) => {
    if (!message.trim()) return;
    setStep('sending');
    try {
      if (typeof window.emailjs === 'undefined') throw new Error('EmailJS not loaded');
      await window.emailjs.send(
        CONFIG.emailjs.serviceId,
        CONFIG.emailjs.templateId,
        { 
          from_name: 'Hero Widget User', 
          name: 'Hero Widget User',
          user_name: 'Hero Widget User',
          from_email: skipEmail ? 'Anonymous' : email, 
          email: skipEmail ? 'Anonymous' : email,
          user_email: skipEmail ? 'Anonymous' : email,
          reply_to: skipEmail ? 'anonymous@example.com' : email,
          message: message 
        },
        CONFIG.emailjs.publicKey
      );
      setStep('sent');
      setTimeout(() => {
        setStep('message');
        setMessage('');
        setEmail('');
      }, 3000);
    } catch {
      setStep('error');
      setTimeout(() => setStep('email'), 3000);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (step === 'message') handleNext();
      else if (step === 'email') handleSend(false);
    }
  };

  return (
    <>
      <div className="hero-widget">
        <div className="hero-widget-header">
          <div className="hero-widget-socials">
            <div className="hw-tooltip-wrapper">
              <a href={xUrl} target="_blank" rel="noopener noreferrer" className="hw-icon">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.246l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <div className="hw-tooltip">
                <div className="hw-gh-tooltip">
                  <div className="hw-gh-top">
                    <img className="hw-gh-avatar" src="https://pbs.twimg.com/profile_images/1795718802711199744/KQ3GNVIw_400x400.jpg" alt="X" />
                    <div className="hw-gh-info">
                      <span className="hw-gh-name">{hero?.name || 'Swayam Gosavi'}</span>
                      <span className="hw-gh-user">@{contact?.twitter}</span>
                    </div>
                  </div>
                  <div className="hw-gh-bio">
                    <EditableTextarea 
                      value={contact?.xBio || 'design engineer. building interfaces on the web.'} 
                      onSave={async (v) => updateSection('contact', { ...contact, xBio: v })} 
                      as="span" 
                      rows={2} 
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="hw-tooltip-wrapper">
              <a href={ghUrl} target="_blank" rel="noopener noreferrer" className="hw-icon">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                  <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                </svg>
              </a>
              <div className="hw-tooltip">
                <div className="hw-gh-tooltip">
                  <div className="hw-gh-top">
                    <img className="hw-gh-avatar" src="https://avatars.githubusercontent.com/u/65021802?v=4" alt="GitHub" />
                    <div className="hw-gh-info">
                      <span className="hw-gh-name">{hero?.name || 'Swayam'}</span>
                      <span className="hw-gh-user">{contact?.github}</span>
                    </div>
                  </div>
                  <div className="hw-gh-bio">
                    <EditableTextarea 
                      value={contact?.ghBio || 'programming or being programmed?'} 
                      onSave={async (v) => updateSection('contact', { ...contact, ghBio: v })} 
                      as="span" 
                      rows={2} 
                    />
                  </div>
                  <div className="hw-gh-stats">
                    <span>
                      <strong><EditableText value={contact?.ghRepos || '33'} onSave={async (v) => updateSection('contact', { ...contact, ghRepos: v })} as="span" /></strong> Repositories
                    </span>
                    <span>
                      <strong><EditableText value={contact?.ghFollowers || '14'} onSave={async (v) => updateSection('contact', { ...contact, ghFollowers: v })} as="span" /></strong> Followers
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="hw-tooltip-wrapper">
              <a href={liUrl} target="_blank" rel="noopener noreferrer" className="hw-icon">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                </svg>
              </a>
              <div className="hw-tooltip">
                <div className="hw-gh-tooltip">
                  <div className="hw-gh-top">
                    <img className="hw-gh-avatar" src="https://media.licdn.com/dms/image/v2/D4D03AQEyQJ4y-tD7lw/profile-displayphoto-crop_800_800/B4DZwGDBYwKEAI-/0/1769627985748?e=1788998400&v=beta&t=V_CZDw_4GSdreibPDMFoMJFO3qrykhLS4bWn1Mq3zWk" alt="LinkedIn" />
                    <div className="hw-gh-info">
                      <span className="hw-gh-name">{hero?.name || 'Swayam Gosavi'}</span>
                      <span className="hw-gh-user">{contact?.linkedin}</span>
                    </div>
                  </div>
                  <div className="hw-gh-bio">
                    <EditableTextarea 
                      value={contact?.liBio || 'Design Engineer. Previously at LiveDocs (YC W22).'} 
                      onSave={async (v) => updateSection('contact', { ...contact, liBio: v })} 
                      as="span" 
                      rows={2} 
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="hero-widget-actions">
            <div className="hw-tooltip-wrapper">
              <a href={mailtoUrl} className="hw-action">
                <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z"/></svg>
                Email
              </a>
              <div className="hw-tooltip">{contact?.email || 'swayamgosavi1410@gmail.com'}</div>
            </div>

            <div className="hw-tooltip-wrapper">
              <button onClick={() => setShowCalModal(true)} className="hw-action">
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                Book a call
              </button>
              <div className="hw-tooltip">Pick a time to chat</div>
            </div>

            <div className="hw-tooltip-wrapper">
              <button className="hw-action" onClick={openPDF}>
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="12" y1="18" x2="12" y2="12"></line><line x1="9" y1="15" x2="15" y2="15"></line></svg>
                CV
              </button>
              <div className="hw-tooltip">
                <div className="hw-cv-tooltip">
                  <h3>SWAYAM GOSAVI</h3>
                  <div className="cv-links">
                    <span>+91 9822687804</span>
                    <span>swayamgosavi1410@gmail.com</span>
                    <span>Portfolio</span>
                    <span>LinkedIn</span>
                    <span>GitHub</span>
                    <span>LeetCode (650+)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      
      <div className="hero-widget-body">
        {step === 'message' && (
          <>
            <textarea 
              className="hw-textarea" 
              placeholder="Looking for my next thing. Come say hi."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              autoFocus
            />
            <button className="hw-send-btn" onClick={handleNext} disabled={!message.trim()}>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="18 15 12 9 6 15"></polyline></svg>
            </button>
          </>
        )}

        {step === 'email' && (
          <>
            <textarea 
              className="hw-textarea" 
              placeholder="leave your email or I'm just talking to a ghost. I reply to real ones"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={handleKeyDown}
              autoFocus
            />
            <div className="hw-bottom-actions">
              <button className="hw-skip-btn" onClick={() => handleSend(true)}>skip</button>
              <button className="hw-send-btn" onClick={() => handleSend(false)} disabled={!email.trim()}>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="18 15 12 9 6 15"></polyline></svg>
              </button>
            </div>
          </>
        )}

        {step === 'sending' && (
          <div className="hw-status">Sending message...</div>
        )}

        {step === 'sent' && (
          <div className="hw-status hw-success">Message sent!</div>
        )}

        {step === 'error' && (
          <div className="hw-status hw-error">Failed to send. Try Email instead.</div>
        )}
      </div>
      <div className="hw-footer-text">All queries go straight to my inbox.</div>
    </div>

    {showCalModal && (
      <div className="cal-modal-overlay" onClick={() => setShowCalModal(false)}>
        <div className="cal-modal-content" onClick={e => e.stopPropagation()}>
          <div className="cal-modal-header">
            <a href="https://cal.com/swayam-gosavi" target="_blank" rel="noopener noreferrer">Open in Cal.com ↗</a>
            <button className="cal-modal-close" onClick={() => setShowCalModal(false)}>
              <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
          <div className="cal-modal-body">
            <iframe 
              src="https://cal.com/swayam-gosavi" 
              width="100%" 
              height="100%" 
              frameBorder="0"
              title="Cal.com scheduling"
            ></iframe>
          </div>
        </div>
      </div>
    )}
    </>
  );
}

/* ═══════════════════════════════════════════════
   COMPONENT: Hero
   ═══════════════════════════════════════════════ */
function Hero({ openPDF, content, updateSection }) {
  const hero = content.hero;
  const stats = content.stats;
  const contact = content.contact;

  const scrollToContact = () => {
    document.querySelector('[data-section="contact"]')?.scrollIntoView({ behavior: 'smooth' });
  };

  const saveHero = (key) => async (val) => {
    await updateSection('hero', { ...hero, [key]: val });
  };

  const saveStats = (key) => async (val) => {
    await updateSection('stats', { ...stats, [key]: val });
  };

  const roles = hero.headline.split(', ');

  return (
    <section className="hero reveal">
      <div className="hero-tag hero-tag--accent">
        &gt;_ {roles.map((r) => r.toLowerCase()).join(' · ')}
      </div>

      <div className="hero-top">
        <h1 className="hero-name">
          <EditableText value={hero.name.split(' ')[0]} onSave={async (v) => {
            const parts = hero.name.split(' ');
            parts[0] = v;
            await updateSection('hero', { ...hero, name: parts.join(' ') });
          }} as="span" /><span className="hero-name-last">
            <EditableText value={hero.name.split(' ').slice(1).join(' ')} onSave={async (v) => {
              const first = hero.name.split(' ')[0];
              await updateSection('hero', { ...hero, name: `${first} ${v}` });
            }} as="span" />
          </span>
        </h1>
        {<div className="status-badge" data-field="status">
          <span className="status-dot" aria-hidden="true" />
          <EditableText value={hero.openToWork ? 'open to work' : 'not available'} onSave={async (v) => {
            await updateSection('hero', { ...hero, openToWork: v.toLowerCase().includes('open') });
          }} as="span" />
        </div>}
      </div>

      <p className="hero-role" data-field="role">
        $ <EditableText value={hero.headline} onSave={saveHero('headline')} as="span" /> · <EditableText value={hero.location} onSave={saveHero('location')} as="span" />
      </p>

      <div className="skimmer-bar">
        {[
          { valueKey: 'yearsExperience', labelKey: 'yearsExperienceLabel', plus: false },
          { valueKey: 'recordsProcessed', labelKey: 'recordsProcessedLabel', plus: false },
          { valueKey: 'projectsBuilt', labelKey: 'projectsBuiltLabel', plus: true },
        ].map(({ valueKey, labelKey, plus }) => (
          <div className="skim-stat" key={valueKey}>
            <span className="skim-number">
              <EditableText value={stats[valueKey]} onSave={saveStats(valueKey)} as="span" />
              {plus && shouldAppendPlus(stats[valueKey]) ? '+' : null}
            </span>
            <span className="skim-label">
              <EditableText value={stats[labelKey]} onSave={saveStats(labelKey)} as="span" />
            </span>
          </div>
        ))}
      </div>

      <p className="hero-desc">
        <EditableTextarea
          value={content.about?.intro || ''}
          onSave={async (v) => updateSection('about', { ...content.about, intro: v })}
          as="span"
          rows={4}
          placeholder="short intro..."
        />
      </p>

      <HeroContactWidget hero={hero} contact={contact} content={content} updateSection={updateSection} openPDF={openPDF} />
    </section>
  );
}

/* ═══════════════════════════════════════════════
   COMPONENT: About
   ═══════════════════════════════════════════════ */
function About({ content, updateSection, contentReady = true }) {
  const about = content.about;
  const skills = content.skills;

  const saveParagraph = async (index, val) => {
    const paragraphs = [...(about.paragraphs || [])];
    paragraphs[index] = val;
    await updateSection('about', { ...about, paragraphs });
  };

  return (
    <section data-section="about">
      <div className="section-label reveal">about</div>
      <div className="about-grid reveal">
        <div className="bio-col">
          {(about.paragraphs || []).map((p, i) => (
            <EditableTextarea
              key={i}
              value={p}
              onSave={(v) => saveParagraph(i, v)}
              as="p"
              className="bio-text"
              rows={4}
            />
          ))}
          <div className="open-status">
            <span className="open-dot" aria-hidden="true" />
            {content.hero?.openToWork ? 'open to work' : 'not available'}
          </div>
        </div>
        <div className="skills-col">
          <EditableSkills
            skills={skills}
            contentReady={contentReady}
            onSave={(newSkills) => updateSection('skills', newSkills)}
            renderGroup={(label, items) => (
              <div key={label} className="skill-group">
                <div className="skill-group-label">{label}</div>
                <div className="skill-items" data-field="tech-stack">
                  {items.join(' · ')}
                </div>
              </div>
            )}
          />
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════
   COMPONENT: Experience
   ═══════════════════════════════════════════════ */
function Experience({ content, updateSection }) {
  const experience = content.experience || [];

  const renderEntry = (exp) => (
    <article key={exp.id} className="exp-item">
      <div className="exp-left">
        {exp.logo && (
          <div className="project-cover-wrap" style={{ marginBottom: '16px', borderRadius: '8px', overflow: 'hidden', border: 'var(--border-sub)', display: 'inline-block' }}>
            {exp.companyUrl ? (
              <a href={exp.companyUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'block' }}>
                <img src={exp.logo} alt={exp.company} style={{ width: '80px', height: 'auto', display: 'block' }} />
              </a>
            ) : (
              <img src={exp.logo} alt={exp.company} style={{ width: '80px', height: 'auto', display: 'block' }} />
            )}
          </div>
        )}
        <div className="exp-period">{exp.startDate}{exp.endDate ? ` - ${exp.endDate}` : ''}</div>
        <span className={`type-badge ${exp.employmentType}`}>{exp.employmentType}</span>
      </div>
      <div className="exp-right">
        <div className="exp-role" data-field="role">{exp.role}</div>
        <div className="exp-company-wrap" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div className="exp-company">
            {exp.companyUrl ? (
              <a href={exp.companyUrl} target="_blank" rel="noopener noreferrer">{exp.company}</a>
            ) : exp.company}
          </div>
        </div>
        <div className="exp-location">{exp.location}</div>
        <ul className="impact-list">
          {(exp.description || []).map((impact, j) => (
            <li key={j} className="impact-bullet">
              <span className="impact-arrow" aria-hidden="true">→</span>
              <span className="impact-text" data-field="impact">
                <HighlightedText text={impact} />
              </span>
            </li>
          ))}
        </ul>
        <div className="stack-tags" data-field="tech-stack">
          {(exp.techStack || []).map((t) => (
            <span key={t} className="tag">{t}</span>
          ))}
        </div>
      </div>
    </article>
  );

  return (
    <section data-section="experience">
      <div className="section-label reveal">experience</div>
      <div className="exp-list reveal">
        <EditableExperience
          experience={experience}
          onSave={(list) => updateSection('experience', list)}
          renderEntry={renderEntry}
        />
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════
   COMPONENT: Currently Building Strip
   ═══════════════════════════════════════════════ */
function CurrentlyBuilding({ content, updateSection }) {
  const building = content.currently_building || [];

  const buildingFields = [
    { key: 'name', label: 'project name', placeholder: 'indexgpt' },
    { key: 'description', label: 'description', placeholder: 'what are you building?', multiline: true, parseAs: 'array-newline' },
    { key: 'techStack', label: 'tech stack (comma separated)', placeholder: 'python, fastapi', parseAs: 'array-comma' },
    { key: 'githubUrl', label: 'github url', placeholder: 'https://github.com/...' },
    { key: 'progressPercent', label: 'progress %', placeholder: '30' },
  ];

  const renderItem = (project) => (
    <div key={project.id} className="building-strip">
      <div className="building-col-left">
        <div className="building-badge">
          <span className="building-dot" aria-hidden="true" />
          building now
        </div>
        <div className="building-name">
          {project.name}
          <span>_</span>
        </div>
      </div>
      <div className="building-col-mid">
        <div className="building-desc">{(project.description || [])[0]}</div>
        <div className="stack-tags">
          {(project.techStack || []).map((t) => (
            <span key={t} className="tag">{t}</span>
          ))}
        </div>
      </div>
      <div className="building-right">
        <div className="progress-bar-track" title={`${project.progressPercent || 0}% complete`}>
          <div className="progress-bar-fill" style={{ width: `${project.progressPercent || 0}%` }} />
        </div>
        {project.githubUrl && (
          <a href={project.githubUrl} className="wip-btn" target="_blank" rel="noopener noreferrer" data-field="github-url">
            wip repo ↗
          </a>
        )}
      </div>
    </div>
  );

  return (
    <div className="building-section reveal">
      <div className="section-label" style={{ marginBottom: '16px' }}>currently building</div>
      <div className="building-projects">
        <EditableProject
          items={building}
          onSave={(list) => updateSection('currently_building', list)}
          renderItem={renderItem}
          formFields={buildingFields}
          addLabel="add project"
        />
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   COMPONENT: Projects
   ═══════════════════════════════════════════════ */
function Projects({ content, updateSection }) {
  const projects = content.projects || [];

  const projectFields = [
    { key: 'name', label: 'project name', placeholder: 'my-project' },
    { key: 'metric', label: 'metric (number)', placeholder: '300+' },
    { key: 'metricLabel', label: 'metric label', placeholder: 'users' },
    { key: 'description', label: 'description (one per line)', placeholder: 'built X...', multiline: true, parseAs: 'array-newline' },
    { key: 'techStack', label: 'tech stack (comma separated)', placeholder: 'python, fastapi', parseAs: 'array-comma' },
    { key: 'githubUrl', label: 'github / npm url', placeholder: 'https://github.com/...' },
    { key: 'liveUrl', label: 'live url (optional)', placeholder: 'https://...' },
    { key: 'coverImage', label: 'cover image url (optional)', placeholder: 'https://...' },
  ];

  const renderItem = (project) => {
    const fallbackImage = project.githubUrl ? `${project.githubUrl.split('/').slice(0, 4).join('/')}.png` : 'https://github.fluidicon.png';
    const displayImage = project.coverImage || fallbackImage;

    return (
      <article key={project.id} className="project-entry">
        <div className="project-entry-left">
          <div className="project-cover-wrap" style={{ marginBottom: '16px', borderRadius: '8px', overflow: 'hidden', border: 'var(--border-sub)' }}>
            {(project.liveUrl || project.githubUrl) ? (
              <a href={project.liveUrl || project.githubUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'block' }}>
                <img src={displayImage} alt={project.name} style={{ width: '100%', height: '120px', objectFit: 'cover', display: 'block' }} />
              </a>
            ) : (
              <img src={displayImage} alt={project.name} style={{ width: '100%', height: '120px', objectFit: 'cover', display: 'block' }} />
            )}
          </div>
          {project.metric && (
            <div className="project-metric-block">
              <span className="project-metric-num">{project.metric}</span>
              <span className="project-metric-label">{project.metricLabel}</span>
            </div>
          )}
          {project.githubUrl && (
            <a href={project.githubUrl} className="project-repo-link" target="_blank" rel="noopener noreferrer" data-field="github-url">
              repo ↗
            </a>
          )}
          {project.liveUrl && (
            <a href={project.liveUrl} className="project-repo-link" target="_blank" rel="noopener noreferrer" data-field="live-url">
              live ↗
            </a>
          )}
        </div>
        <div className="project-entry-right">
          <div className="project-entry-name" data-field="name">
            {project.liveUrl ? (
              <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">{project.name}</a>
            ) : project.name}
          </div>
          <ul className="impact-list">
            {(project.description || []).map((line, j) => (
              <li key={j} className="impact-bullet">
                <span className="impact-arrow" aria-hidden="true">→</span>
                <span className="impact-text" data-field="impact">
                  <HighlightedText text={line} />
                </span>
              </li>
            ))}
          </ul>
          <div className="stack-tags" data-field="tech-stack">
            {(project.techStack || []).map((t) => (
              <span key={t} className="tag">{t}</span>
            ))}
          </div>
        </div>
      </article>
    );
  };

  return (
    <section data-section="projects">
      <div className="section-label reveal">projects</div>
      <p className="projects-intro reveal">
        // backend &amp; ai — no demos, just systems. read the README.
      </p>
      <div className="project-entries reveal">
        <EditableProject
          items={projects}
          onSave={(list) => updateSection('projects', list)}
          renderItem={renderItem}
          formFields={projectFields}
          addLabel="add project"
        />
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════
   COMPONENT: Open Source
   ═══════════════════════════════════════════════ */
function OpenSource({ content, updateSection }) {
  const openSource = content.open_source || [];

  const osFields = [
    { key: 'name', label: 'project name', placeholder: 'react' },
    { key: 'description', label: 'description (one per line)', placeholder: 'fixed X...', multiline: true, parseAs: 'array-newline' },
    { key: 'link', label: 'pr / repo link', placeholder: 'https://github.com/...' },
    { key: 'techStack', label: 'tech stack (comma separated)', placeholder: 'javascript', parseAs: 'array-comma' },
    { key: 'image', label: 'image url (optional)', placeholder: 'https://...' },
  ];

  const renderItem = (item) => (
    <article key={item.id} className="project-entry" style={{ paddingBottom: '24px', borderBottom: 'var(--border-sub)', marginBottom: '24px' }}>
      <div className="project-entry-left">
        {item.image && (
          <div className="project-cover-wrap" style={{ marginBottom: '16px', borderRadius: '8px', overflow: 'hidden', border: 'var(--border-sub)' }}>
            {item.link ? (
              <a href={item.link} target="_blank" rel="noopener noreferrer" style={{ display: 'block', background: 'rgba(255,255,255,0.05)' }}>
                <img src={item.image} alt={item.name} style={{ width: '100%', height: '100px', objectFit: 'contain', display: 'block', padding: '8px' }} />
              </a>
            ) : (
              <img src={item.image} alt={item.name} style={{ width: '100%', height: '100px', objectFit: 'contain', display: 'block', padding: '8px', background: 'rgba(255,255,255,0.05)' }} />
            )}
          </div>
        )}
        {item.link && (
          <a href={item.link} className="project-repo-link" target="_blank" rel="noopener noreferrer" data-field="github-url">
            view pr ↗
          </a>
        )}
      </div>
      <div className="project-entry-right">
        <div className="project-entry-name" data-field="name">
          {item.link ? (
            <a href={item.link} target="_blank" rel="noopener noreferrer">{item.name}</a>
          ) : item.name}
        </div>
        <ul className="impact-list">
          {(item.description || []).map((line, j) => (
            <li key={j} className="impact-bullet">
              <span className="impact-arrow" aria-hidden="true">→</span>
              <span className="impact-text" data-field="impact">
                <HighlightedText text={line} />
              </span>
            </li>
          ))}
        </ul>
        <div className="stack-tags" data-field="tech-stack">
          {(item.techStack || []).map((t) => (
            <span key={t} className="tag">{t}</span>
          ))}
        </div>
      </div>
    </article>
  );

  return (
    <section data-section="open-source">
      <div className="section-label reveal">open source contributions</div>
      <div className="project-entries reveal" style={{ marginTop: '32px' }}>
        <EditableProject
          items={openSource}
          onSave={(list) => updateSection('open_source', list)}
          renderItem={renderItem}
          formFields={osFields}
          addLabel="add open source contribution"
        />
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════
   COMPONENT: Stealth Startup
   ═══════════════════════════════════════════════ */
function StealthStartup({ content, updateSection }) {
  const startup = content.stealth_startup || [];

  const startupFields = [
    { key: 'name', label: 'venture name', placeholder: 'stealth startup' },
    { key: 'description', label: 'description (one per line)', placeholder: 'building...', multiline: true, parseAs: 'array-newline' },
    { key: 'tags', label: 'status/tags (comma separated)', placeholder: 'stealth, seed', parseAs: 'array-comma' },
    { key: 'url', label: 'url (optional)', placeholder: 'https://...' },
    { key: 'image', label: 'image url (optional)', placeholder: 'https://...' },
  ];

  const renderItem = (item) => (
    <div key={item.id} className="building-strip" style={{ marginBottom: '16px' }}>
      <div className="building-col-left">
        {item.image ? (
          item.url ? (
            <a href={item.url} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', marginBottom: '8px' }}>
              <img src={item.image} alt={item.name} style={{ width: '40px', height: '40px', borderRadius: '4px', objectFit: 'contain' }} />
            </a>
          ) : (
            <img src={item.image} alt={item.name} style={{ width: '40px', height: '40px', borderRadius: '4px', objectFit: 'contain', marginBottom: '8px' }} />
          )
        ) : (
          <div className="building-badge" style={{ marginBottom: '8px' }}>
            <span className="building-dot" aria-hidden="true" style={{ background: '#f59e0b', boxShadow: '0 0 8px #f59e0b' }} />
            ventures
          </div>
        )}
        <div className="building-name">
          {item.url ? (
            <a href={item.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', color: 'inherit' }}>{item.name}</a>
          ) : item.name}
          <span>_</span>
        </div>
      </div>
      <div className="building-col-mid">
        <div className="building-desc">{(item.description || [])[0]}</div>
        <div className="stack-tags">
          {(item.tags || []).map((t) => (
            <span key={t} className="tag">{t}</span>
          ))}
        </div>
      </div>
      <div className="building-right">
        <div className="wip-btn" style={{ cursor: 'default', opacity: 0.8 }}>
          building 🔨
        </div>
      </div>
    </div>
  );

  if (startup.length === 0 && !updateSection) return null; // Don't show if empty and not in edit mode (updateSection is passed via context in CMS edit mode, wait, updateSection is passed as prop)

  return (
    <div className="building-section reveal" style={{ marginTop: '48px' }}>
      <div className="section-label" style={{ marginBottom: '16px' }}>ventures</div>
      <div className="building-projects">
        <EditableProject
          items={startup}
          onSave={(list) => updateSection('stealth_startup', list)}
          renderItem={renderItem}
          formFields={startupFields}
          addLabel="add venture"
        />
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   COMPONENT: Also Built
   ═══════════════════════════════════════════════ */
function AlsoBuilt({ content, updateSection }) {
  const alsoBuilt = content.also_built || [];

  const alsoFields = [
    { key: 'name', label: 'name', placeholder: 'my cool thing' },
    { key: 'description', label: 'description', placeholder: 'what did you build?', multiline: true, parseAs: 'array-newline' },
    { key: 'techStack', label: 'tech stack (comma separated)', placeholder: 'python, redis', parseAs: 'array-comma' },
    { key: 'githubUrl', label: 'github url (optional)', placeholder: 'https://github.com/...' },
  ];

  const renderItem = (item) => (
    <div key={item.id} className="also-built-row">
      <span className="also-name">{item.name}</span>
      <span className="also-desc">{(item.description || [])[0]}</span>
      <div className="stack-tags" style={{ flexShrink: 0 }}>
        {(item.techStack || []).map((t) => (
          <span key={t} className="tag">{t}</span>
        ))}
      </div>
      <span className="also-arrow" aria-hidden="true">→</span>
    </div>
  );

  return (
    <section>
      <div className="section-label reveal">also built</div>
      <p className="also-built-intro reveal">
        // smaller things — scripts, tools, experiments. each solved a real problem.
      </p>
      <div className="also-built-list reveal">
        <EditableProject
          items={alsoBuilt}
          onSave={(list) => updateSection('also_built', list)}
          renderItem={renderItem}
          formFields={alsoFields}
          addLabel="add item"
        />
      </div>
    </section>
  );
}

import { GitHubCalendar } from 'react-github-calendar';

/* ═══════════════════════════════════════════════
   COMPONENT: Stats (GitHub + LeetCode)
   ═══════════════════════════════════════════════ */
function Stats({ theme }) {
  const [gh, setGh] = useState(null);
  const [ghLoading, setGhLoading] = useState(true);
  const [lc, setLc] = useState(null);
  const [lcLoading, setLcLoading] = useState(true);

  useEffect(() => {
    const username = CONFIG.githubUsername;
    Promise.all([
      fetch(`https://api.github.com/users/${username}`).then((r) => r.json()),
      fetch(`https://api.github.com/users/${username}/repos?per_page=100&sort=pushed`).then((r) => r.json()),
      fetch(`https://api.github.com/search/commits?q=author:${username}&per_page=1`, {
        headers: { Accept: 'application/vnd.github.cloak-preview' },
      }).then((r) => r.json()).catch(() => ({ total_count: null })),
    ])
      .then(([user, repos, commitData]) => {
        const stars = Array.isArray(repos) ? repos.reduce((acc, r) => acc + (r.stargazers_count || 0), 0) : 0;
        const langMap = {};
        if (Array.isArray(repos)) repos.forEach((r) => { if (r.language) langMap[r.language] = (langMap[r.language] || 0) + 1; });
        const topLang = Object.entries(langMap).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Python';
        setGh({ repos: user.public_repos, followers: user.followers, stars, topLang, commits: commitData?.total_count ?? null });
      })
      .catch(() => setGh({ repos: withPlusSuffix(CONFIG.stats.projectsBuilt), followers: '--', stars: '--', topLang: 'Python', commits: null }))
      .finally(() => setGhLoading(false));
  }, []);

  useEffect(() => {
    const username = CONFIG.leetcodeUsername;
    const cacheKey = `lc_stats_${username}`;
    const cached = localStorage.getItem(cacheKey);
    const now = Date.now();
    
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (now - parsed.timestamp < 3600000) {
          setLc(parsed.data);
          setLcLoading(false);
          return;
        }
      } catch(e) {}
    }

    Promise.all([
      fetch(`https://alfa-leetcode-api.onrender.com/${username}/solved`).then(async (r) => {
        if (!r.ok) throw new Error('rate limit');
        return r.json();
      }).catch(() => null),
      fetch(`https://alfa-leetcode-api.onrender.com/${username}/contest`).then(async (r) => {
        if (!r.ok) throw new Error('rate limit');
        return r.json();
      }).catch(() => null),
    ])
      .then(([solved, contest]) => {
        if (!solved || solved.error) throw new Error('no profile data');
        const data = {
          total: solved.solvedProblem ?? 0,
          easy: solved.easySolved ?? 0,
          medium: solved.mediumSolved ?? 0,
          hard: solved.hardSolved ?? 0,
          totalEasy: 900,
          totalMedium: 2000,
          totalHard: 900,
          ranking: null,
          contestRating: contest?.contestRating ?? null,
          contestTopPercent: contest?.contestTopPercentage ?? null,
        };
        setLc(data);
        localStorage.setItem(cacheKey, JSON.stringify({ timestamp: now, data }));
      })
      .catch(() => setLc(null))
      .finally(() => setLcLoading(false));
  }, []);

  const Skel = ({ w = '100%', h = 14 }) => (
    <div style={{ width: w, height: h, borderRadius: 2, background: 'var(--skeleton-from)', animation: 'skeleton-pulse 1.5s infinite' }} />
  );

  const GhMiniCard = ({ label, value, accent = false }) => (
    <div className="gh-mini-card">
      <span className="gh-mini-label">{label}</span>
      <span className={`gh-mini-value${accent ? ' gh-mini-value--accent' : ''}`}>{value}</span>
    </div>
  );

  const fmtCommits = (n) => {
    if (n === null || n === undefined) return 'active';
    if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
    return String(n);
  };

  const explicitTheme = {
    light: ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'],
    dark: ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353'],
  };

  return (
    <section data-section="stats">
      <div className="section-label reveal">stats</div>
      
      {/* GitHub Contributions Graph */}
      <div className="stats-graphical-grid reveal" style={{ marginBottom: '2rem' }}>
        <div className="stats-col" style={{ gridColumn: '1 / -1' }}>
          <div className="stats-col-header">
            <span className="stats-col-dot" />
            <span className="stats-col-title">github contributions</span>
          </div>
          <div className="gh-calendar-wrapper" style={{ overflowX: 'auto', padding: '1rem', background: 'var(--surface-2)', borderRadius: '8px', border: 'var(--border)' }}>
            <GitHubCalendar 
              username={CONFIG.githubUsername} 
              colorScheme={theme === 'dark' ? 'dark' : 'light'}
              theme={explicitTheme}
              fontSize={12}
              blockSize={12}
              blockMargin={4}
            />
          </div>
        </div>
      </div>

      <div className="stats-graphical-grid reveal">
        <div className="stats-col">
          <div className="stats-col-header">
            <span className="stats-col-dot" />
            <span className="stats-col-title">leetcode contributions</span>
          </div>
          <LeetCodeGraph username={CONFIG.leetcodeUsername} theme={theme} />
        </div>

        <div className="stats-col">
          <div className="stats-col-header">
            <span className="stats-col-dot" />
            <span className="stats-col-title">leetcode</span>
          </div>
          {lcLoading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Skel h={40} /><Skel h={10} w="80%" /><Skel h={10} w="60%" /><Skel h={10} w="70%" />
            </div>
          ) : lc ? (
            <div className="lc-panel">
              <div className="lc-top-row">
                <div className="lc-solved-block">
                  <span className="lc-metric-label">solved</span>
                  <span className="lc-big-num">{lc.total}</span>
                </div>
                {lc.ranking && (
                  <div className="lc-ranking-block">
                    <span className="lc-metric-label">ranking</span>
                    <span className="lc-rank-num">~{lc.ranking >= 1000 ? `${Math.round(lc.ranking / 1000)}k` : lc.ranking}</span>
                  </div>
                )}
              </div>
              <div className="lc-bars">
                {[
                  { label: 'easy', solved: lc.easy, total: lc.totalEasy, cls: 'easy' },
                  { label: 'medium', solved: lc.medium, total: lc.totalMedium, cls: 'medium' },
                  { label: 'hard', solved: lc.hard, total: lc.totalHard, cls: 'hard' },
                ].map(({ label, solved, total, cls }) => (
                  <div key={label} className="lc-bar-row">
                    <span className="lc-bar-label">{label}</span>
                    <div className="lc-bar-track">
                      <div className={`lc-bar-fill lc-bar-fill--${cls}`} style={{ width: solved && total ? `${Math.min(100, (solved / total) * 100)}%` : '0%' }} />
                    </div>
                    <span className="lc-bar-count">{solved ?? 0}</span>
                  </div>
                ))}
              </div>
              {lc.contestRating && (
                <div className="lc-contest-row">
                  <span className="lc-metric-label">contest rating</span>
                  <span className="lc-contest-val">
                    {Math.round(lc.contestRating)}
                    {lc.contestTopPercent && <span className="lc-contest-pct">top {lc.contestTopPercent}%</span>}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="lc-panel">
              <div className="lc-top-row">
                <div className="lc-solved-block">
                  <span className="lc-metric-label">status</span>
                  <span className="lc-big-num" style={{ color: 'var(--accent)', fontSize: 18 }}>active</span>
                </div>
                <div className="lc-ranking-block">
                  <span className="lc-metric-label">username</span>
                  <span className="lc-rank-num">{CONFIG.leetcodeUsername}</span>
                </div>
              </div>
              <div className="lc-bars">
                {['easy', 'medium', 'hard'].map((cls) => (
                  <div key={cls} className="lc-bar-row">
                    <span className="lc-bar-label">{cls}</span>
                    <div className="lc-bar-track"><div className={`lc-bar-fill lc-bar-fill--${cls}`} style={{ width: '0%' }} /></div>
                    <span className="lc-bar-count">--</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════
   COMPONENT: LeetCodeGraph
   ═══════════════════════════════════════════════ */
function LeetCodeGraph({ username, theme }) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const leetcardTheme = theme === 'dark' ? 'dark' : 'light';
  
  // Choose colors that match our site. In dark mode we use dark gray/black surfaces.
  // We can just rely on the default leetcard dark theme or pass specific colors.
  const query = `theme=${leetcardTheme}&font=Inter&ext=heatmap`;

  return (
    <div className="lc-calendar-wrapper" style={{ overflowX: 'auto', background: 'var(--surface-2)', borderRadius: '8px', border: 'var(--border)', minHeight: '150px', display: 'flex', justifyContent: 'center' }}>
      {!imgLoaded && (
        <div style={{ width: '100%', height: '100px', borderRadius: 2, background: 'var(--skeleton-from)', animation: 'skeleton-pulse 1.5s infinite', margin: '1rem' }} />
      )}
      
      {/* Container to crop out the top part of the LeetCard SVG */}
      <div style={{ 
        width: '500px', 
        height: '145px', 
        overflow: 'hidden', 
        display: imgLoaded ? 'block' : 'none' 
      }}>
        <img 
          src={`https://leetcard.jacoblin.cool/${username}?${query}`}
          alt="LeetCode Graph"
          style={{ width: '500px', marginTop: '-175px', pointerEvents: 'none' }}
          onLoad={() => setImgLoaded(true)}
          onError={() => setImgLoaded(true)} // Just show broken image or nothing
        />
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   COMPONENT: ContactDock
   ═══════════════════════════════════════════════ */
function Icon({ name, size = 20 }) {
  switch(name) {
    case 'GitHub':
      return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.831.092-.646.35-1.086.636-1.336-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.578 9.578 0 0112 6.836c.85.004 1.705.114 2.504.336 1.909-1.294 2.747-1.025 2.747-1.025.546 1.379.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.578.688.48C19.138 20.161 22 16.418 22 12c0-5.523-4.477-10-10-10z"/></svg>;
    case 'LinkedIn':
      return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>;
    case 'X': 
      return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>;
    case 'Email':
      return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>;
    case 'Phone':
      return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>;
    case 'Resume':
      return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>;
    case 'LeetCode':
      return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><path d="M16.102 17.93l-2.697 2.607c-.466.467-1.111.614-1.608.614-.533 0-1.127-.168-1.554-.593L1.517 11.968c-.689-.66-.693-1.802 0-2.482l8.718-8.54c.427-.426 1.028-.593 1.554-.593.497 0 1.142.147 1.608.614l2.71 2.62c.404.385.407.994 0 1.385-.41.396-1.054.4-1.463 0l-2.072-2.003c-.156-.15-.407-.152-.56-.002L3.926 10.74c-.167.164-.167.388 0 .551l8.085 7.923c.154.151.404.148.56 0l2.072-2.004c.409-.395 1.054-.395 1.463 0 .404.39.404 1.001 0 1.386zM22.5 12.01l-2.73-2.613c-.404-.385-1.045-.385-1.448 0-.41.396-.41.996 0 1.386l2.091 2.002c.156.15.156.385 0 .535l-8.086 7.923c-.154.152-.404.152-.56 0l-2.091-2.004c-.409-.395-1.045-.395-1.448 0-.41.396-.41.996 0 1.386l2.73 2.614c.427.426 1.021.593 1.554.593.496 0 1.141-.147 1.607-.614l8.72-8.54c.689-.66.689-1.803 0-2.482z"/></svg>;
    case 'Spotify':
      return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.54.659.301 1.02zm1.44-3.3c-.301.42-.84.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.84.241 1.2zM17.52 9.6c-3.9-2.28-10.38-2.46-14.16-1.38-.54.18-1.14-.12-1.32-.66-.18-.54.12-1.14.66-1.32 4.38-1.2 11.52-1.02 16.02 1.68.54.3.72.96.42 1.5-.24.48-.9.66-1.62.18z"/></svg>;
    case 'Cal':
      return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>;
    default:
      return null;
  }
}

function ContactDock({ links, openPDF, contact, updateSection }) {
  const [activeId, setActiveId] = useState(links[0].id);

  const activeLink = links.find(l => l.id === activeId);
  const domain = activeLink.name === 'Email' ? 'email' : activeLink.name === 'Phone' ? 'phone' : activeLink.name === 'Resume' ? 'resume' : activeLink.href.split('//')[1]?.split('/')[0] || activeLink.name;

  return (
    <div className="contact-dock-container">
      <div className="contact-dock-pill">
        {links.map((link) => (
          <button 
            key={link.id} 
            className={`dock-icon-btn ${activeId === link.id ? 'active' : ''}`}
            onClick={() => setActiveId(link.id)}
            aria-label={link.name}
            title={link.name}
          >
            <Icon name={link.name} size={18} />
          </button>
        ))}
      </div>
      
      <div className="contact-dock-details">
        {activeLink.isModal ? (
          <div className="dock-details-card" onClick={openPDF} style={{ cursor: 'pointer' }}>
             <div className="dock-details-top">
                <span className="dock-details-label">OPEN PROFILE</span>
                <span className="dock-arrow">↗</span>
             </div>
             <h3 className="dock-details-title">{domain}</h3>
             <p className="dock-details-subtitle">{activeLink.handle}</p>
          </div>
        ) : (
          <a href={activeLink.href} target="_blank" rel="noopener noreferrer" className="dock-details-card">
             <div className="dock-details-top">
                <span className="dock-details-label">OPEN PROFILE</span>
                <span className="dock-arrow">↗</span>
             </div>
             <h3 className="dock-details-title" style={{textTransform: 'lowercase'}}>{domain}</h3>
             <p className="dock-details-subtitle" onClick={(e) => {
                if (!activeLink.subtitle) e.preventDefault();
             }}>
                {activeLink.subtitle ? (
                   <span>{activeLink.subtitle}</span>
                ) : (
                   <EditableText 
                      value={activeLink.handle} 
                      as="span" 
                      onSave={async (v) => {
                        const key = activeLink.id.replace('dock-', '');
                        await updateSection('contact', { ...contact, [key]: v });
                      }} 
                   />
                )}
             </p>
          </a>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   COMPONENT: Contact
   ═══════════════════════════════════════════════ */
function Contact({ openPDF, content, updateSection }) {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [sendState, setSendState] = useState('idle');
  const contact = content.contact;
  const resume = content.resume;

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSendState('sending');
    try {
      if (typeof window.emailjs === 'undefined') throw new Error('EmailJS not loaded');
      await window.emailjs.send(
        CONFIG.emailjs.serviceId,
        CONFIG.emailjs.templateId,
        { 
          from_name: form.name, 
          from_email: form.email, 
          reply_to: form.email,
          message: form.message 
        }, CONFIG.emailjs.publicKey
      );
      setSendState('sent');
      setForm({ name: '', email: '', message: '' });
      setTimeout(() => setSendState('idle'), 3000);
    } catch {
      setSendState('error');
      setTimeout(() => setSendState('idle'), 4000);
    }
  };

  const linkRows = [
    { id: 'contact-github', name: 'GitHub', handle: contact.github, arrow: '→', href: `https://${contact.github}` },
    { id: 'contact-linkedin', name: 'LinkedIn', handle: contact.linkedin, arrow: '→', href: `https://${contact.linkedin}` },
    { id: 'contact-email', name: 'Email', handle: contact.email, arrow: '→', href: `mailto:${contact.email}` },
    { id: 'contact-phone', name: 'Phone', handle: contact.phone || "+91 9822687804", arrow: '→', href: `tel:${contact.phone || "+91 9822687804"}` },
    { id: 'contact-resume', name: 'Resume', handle: 'resume.pdf', arrow: '↗', isModal: true },
  ];

  const btnLabel = { idle: 'send message →', sending: 'sending...', sent: 'message sent ✓', error: 'failed — try email directly' }[sendState];

  return (
    <section data-section="contact">
      <div className="contact-grid">
        <div className="contact-left reveal">
          <h2 className="contact-heading">let's <span>talk</span></h2>
          <p className="contact-sub">
            If you're building something that needs serious backend or AI infra — let's talk.
          </p>
          <form onSubmit={handleSubmit} id="contact-form">
            <div className="form-field">
              <label htmlFor="contact-name">name</label>
              <input id="contact-name" name="name" className="form-input" type="text" placeholder="your name" value={form.name} onChange={handleChange} required autoComplete="off" />
            </div>
            <div className="form-field">
              <label htmlFor="contact-email">email</label>
              <input id="contact-email" name="email" className="form-input" type="email" placeholder="your email" value={form.email} onChange={handleChange} required autoComplete="off" />
            </div>
            <div className="form-field">
              <label htmlFor="contact-message">message</label>
              <textarea id="contact-message" name="message" className="form-textarea" placeholder="what are you building?" value={form.message} onChange={handleChange} required />
            </div>
            <button id="contact-send-btn" type="submit" className={`send-btn ${sendState !== 'idle' ? sendState : ''}`} disabled={sendState === 'sending'}>
              {btnLabel}
            </button>
          </form>
          <ResumeUpload
            resume={resume}
            onSave={(newResume) => updateSection('resume', newResume)}
          />
        </div>

        <div className="contact-right reveal">
          <div className="contact-links">
            {linkRows.map((row) =>
              row.isModal ? (
                <div key={row.id} id={row.id} className="contact-link-row" onClick={openPDF} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && openPDF()}>
                  <div className="clink-left">
                    <span className="clink-name">{row.name}</span>
                    <span className="clink-handle">{row.handle}</span>
                  </div>
                  <span className="clink-arrow">{row.arrow}</span>
                </div>
              ) : (
                <a key={row.id} id={row.id} href={row.href} className="contact-link-row" target="_blank" rel="noopener noreferrer">
                  <div className="clink-left">
                    <span className="clink-name">{row.name}</span>
                    <span className="clink-handle">
                      <EditableText value={row.handle} onSave={async (v) => {
                        const key = row.id.replace('contact-', '');
                        await updateSection('contact', { ...contact, [key]: v });
                      }} as="span" />
                    </span>
                  </div>
                  <span className="clink-arrow">{row.arrow}</span>
                </a>
              )
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════
   COMPONENT: Footer
   ═══════════════════════════════════════════════ */
function Footer({ content, openPDF, updateSection }) {
  const contact = content.contact;
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const dockLinks = [
    { id: 'dock-github', name: 'GitHub', subtitle: 'avoiding getting laid (off)', handle: contact.github, arrow: '↗', href: `https://${contact.github}` },
    { id: 'dock-linkedin', name: 'LinkedIn', subtitle: 'senior @PICT | founding engineer @PensionIntel | co-founder @Stealth AI Startup | backend • ai • infra', handle: contact.linkedin, arrow: '↗', href: `https://${contact.linkedin}` },
    { id: 'dock-twitter', name: 'X', subtitle: 'brb hitting allow on cursor', handle: contact.twitter || 'x.com', arrow: '↗', href: `https://${contact.twitter || 'x.com'}` },
    { id: 'dock-leetcodeUsername', name: 'LeetCode', handle: 'u/infinity1410', arrow: '↗', href: `https://leetcode.com/u/infinity1410` },
    { id: 'dock-spotify', name: 'Spotify', handle: 'spotify.com', arrow: '↗', href: 'https://open.spotify.com/user/2cmrjt8gnnbn4fa6agjf5js4h?si=00d1f0000ab542ca' },
    { id: 'dock-cal', name: 'Cal', handle: contact.cal || 'cal.com', arrow: '↗', href: `https://${contact.cal || 'cal.com'}` },
    { id: 'dock-email', name: 'Email', handle: contact.email, arrow: '↗', href: `mailto:${contact.email}` },
    { id: 'dock-resume', name: 'Resume', handle: 'resume.pdf', arrow: '↗', isModal: true },
  ];

  return (
    <footer>
      <div className="footer-inner">
        <ResumeUpload
          resume={content.resume}
          onSave={(newResume) => updateSection('resume', newResume)}
        />
        <div className="footer-top" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '16px' }}>
          <div style={{ fontStyle: 'italic', fontSize: '11px', color: 'var(--text-dim)' }}>$ echo "building now"</div>
          <div className="footer-social" style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <ContactDock links={dockLinks} contact={contact} updateSection={updateSection} openPDF={openPDF} />
            <button className="footer-back-to-top" onClick={scrollToTop} title="Back to top">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
              <span>back to top</span>
            </button>
          </div>
        </div>
        <div className="footer-divider" />
        <div className="footer-bottom">
          <span className="footer-copy">© {new Date().getFullYear()} swayam gosavi</span>
          <span className="footer-tagline">built with intention, not a template</span>
        </div>
      </div>
    </footer>
  );
}

/* ═══════════════════════════════════════════════
   PORTFOLIO PAGE — the main / route
   ═══════════════════════════════════════════════ */
function PortfolioPage() {
  const [theme, setTheme] = useState('dark');
  const [pdfOpen, setPdfOpen] = useState(false);

  const { user, loading: authLoading, signOut } = useAuth();
  const { content: supabaseContent, loading: contentLoading, updateSection } = useContent();
  const content = useResolvedContent(supabaseContent);

  const isAdmin = !!user;

  useReveal(authLoading || contentLoading);

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
  }, [theme]);

  // Add/remove edit mode class on body for CSS targeting
  useEffect(() => {
    document.body.classList.toggle('cms-edit-mode', isAdmin);
    return () => document.body.classList.remove('cms-edit-mode');
  }, [isAdmin]);

  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);
  const openPDF = useCallback(() => setPdfOpen(true), []);
  const closePDF = useCallback(() => setPdfOpen(false), []);

  const saveResume = useCallback((newResume) => updateSection('resume', newResume), [updateSection]);

  /* No blocking loader — render immediately with CONFIG defaults.
     Supabase data will merge in seamlessly when it arrives. */

  return (
    <CMSContext.Provider value={{ isAdmin, content, updateSection, user }}>
      <Nav 
        theme={theme} 
        toggleTheme={toggleTheme} 
        openPDF={openPDF} 
        contact={content.contact} 
        updateSection={updateSection} 
      />
      <main>
        <Hero openPDF={openPDF} content={content} updateSection={updateSection} />
        <About content={content} updateSection={updateSection} contentReady={!contentLoading} />
        <Experience content={content} updateSection={updateSection} />
        <StealthStartup content={content} updateSection={updateSection} />
        <CurrentlyBuilding content={content} updateSection={updateSection} />
        <Projects content={content} updateSection={updateSection} />
        <OpenSource content={content} updateSection={updateSection} />
        <AlsoBuilt content={content} updateSection={updateSection} />
        <Stats theme={theme} />
      </main>
      <Footer content={content} openPDF={openPDF} updateSection={updateSection} />
      {pdfOpen && (
        <PDFModal
          onClose={closePDF}
          resume={content.resume}
          onSaveResume={saveResume}
        />
      )}
      <CMSToolbar onSignOut={async () => { await signOut(); window.location.href = '/'; }} />
    </CMSContext.Provider>
  );
}

/* ═══════════════════════════════════════════════
   APP ROOT — routes
   ═══════════════════════════════════════════════ */
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<PortfolioPage />} />
      <Route path="/admin" element={<AdminLoginRoute />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

/* Redirect to / if already logged in */
function AdminLoginRoute() {
  const { user, loading } = useAuth();

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', fontSize: 11 }}>
      loading...
    </div>
  );

  if (user) return <Navigate to="/" replace />;
  return <AdminLogin />;
}
