import type { InternshipDomain } from '../types';

export const CODEX_ENTERPRISE = {
  brand: 'CODEX SOLUTIONS AND TECHNOLOGIES',
  shortBrand: 'Codex Solutions',
  legalName: 'CODEX SKILLS & TECHNOLOGIES',
  tagline: 'Technology • Innovation • Skills',
  udyamNumber: 'UDYAM-TN-08-0155390',
  registeredOn: '03/12/2026',
  enterpriseType: 'Micro Enterprise',
  majorActivity: 'Services',
  signatory: 'THARUN G',
  signatoryTitle: 'Founder & CEO',
  phone: '+91 97900 32690',
  website: 'codexskillsandtechnologies.in',
  officialUrl: 'https://codexskillsandtechnologies.in',
  linkedinUrl: 'https://www.linkedin.com/in/codex-skills-16052a455',
  email: 'codexskills.official@gmail.com',
  address: 'No. 65, Gandhi Street, Kanchipuram, Tamil Nadu – 600096, India.',
  adminEmail: 'gtharun525@gmail.com',
  defaultCertificateFeeInr: 100,
} as const;

const LEGACY_COMPANY_EMAIL = 'info@codexsolutions.tech';

export function normalizeCompanyEmail(value: unknown): string {
  const cleaned = typeof value === 'string' ? value.trim() : '';
  if (!cleaned || cleaned.toLowerCase() === LEGACY_COMPANY_EMAIL) {
    return CODEX_ENTERPRISE.email;
  }
  return cleaned;
}

export const BRAND_ASSETS = {
  certificateTemplate: '/assets/certificate-template.png?v=2',
  msmeOfficial: '/assets/msme-official.png',
  startupTn:
    '/assets/aistudio/WhatsApp_Image_2026-12-06_at_4.35.24_PM_c7d46809.jpeg',
  signature: '/assets/tharun-signature.png',
} as const;

export interface ServiceOffering {
  number: string;
  title: string;
  description: string;
  deliverables: string;
}

export const SERVICE_OFFERINGS: ServiceOffering[] = [
  {
    number: '01.',
    title: 'Web Development',
    description:
      'Responsive business websites and full-stack web applications engineered with modern React, TypeScript, semantic HTML, and technical SEO.',
    deliverables: 'Full-Stack Web Apps · Technical SEO · Core Web Vitals',
  },
  {
    number: '02.',
    title: 'Mobile Application Development',
    description:
      'Mobile-first web and cross-platform application experiences crafted for reliable touch ergonomics, responsive layouts, and API synchronization.',
    deliverables: 'Cross-Platform Apps · Touch Ergonomics · API Sync',
  },
  {
    number: '03.',
    title: 'Software Development',
    description:
      'Custom software systems, CRM platforms, student portals, and role-based operational tools engineered around real business workflows.',
    deliverables: 'Custom Software · CRM & Portals · Audit-Ready Data',
  },
  {
    number: '04.',
    title: 'UI/UX Design',
    description:
      'Structured user journeys, consistent component libraries, accessible typography, and visual prototypes crafted before production rollout.',
    deliverables: 'Design Systems · User Flows · Accessibility',
  },
  {
    number: '05.',
    title: 'AI Integration',
    description:
      'Practical integration of generative AI capabilities, intelligent document workflows, and API-driven assistants inside production web software.',
    deliverables: 'LLM API Integration · Smart Workflows · Safety Guardrails',
  },
  {
    number: '06.',
    title: 'Automation',
    description:
      'End-to-end business process automation replacing repetitive manual onboarding, document generation, and verification tasks with reliable pipelines.',
    deliverables: 'Process Automation · PDF & QR Pipelines · Webhook Flows',
  },
  {
    number: '07.',
    title: 'Digital Solutions',
    description:
      'Integrated cloud databases, serverless Workers, Firebase security hardening, Razorpay checkout integration, and digital growth foundations.',
    deliverables: 'Cloudflare Workers · Firebase Rules · Payment Integration',
  },
  {
    number: '08.',
    title: 'Technical Consulting',
    description:
      'Architecture reviews, technology stack selection, security hardening audits, and performance optimization guidance for growing teams.',
    deliverables: 'System Audits · Stack Advisory · Migration Planning',
  },
];

export interface BusinessDivision {
  number: string;
  name: string;
  summary: string;
  items: string[];
}

export const BUSINESS_DIVISIONS: BusinessDivision[] = [
  {
    number: 'Division 01',
    name: 'Technology Services',
    summary:
      'Custom web, mobile, software, UI/UX, AI integration, workflow automation, and technical consulting for growing organizations.',
    items: [
      'Website development',
      'Full-stack application development',
      'Mobile application development',
      'Custom software development',
      'UI/UX design',
      'AI integration',
      'Business automation',
      'Technical consulting',
    ],
  },
  {
    number: 'Division 02',
    name: 'IT Training and Internships',
    summary:
      'Project-based student skill development and free-to-register 30-day online virtual internships across practical software tracks.',
    items: [
      'Technical internships',
      'Student training',
      'Web development learning',
      'Software development learning',
      'AI and emerging technology education',
      'Practical project-based learning',
      'Student skill development',
    ],
  },
  {
    number: 'Division 03',
    name: 'Digital Solutions',
    summary:
      'Integrated business platforms, digital transformation workflows, and edge cloud architectures designed for maintainable growth.',
    items: [
      'Digital transformation',
      'Business websites',
      'Custom digital platforms',
      'Workflow automation',
      'Digital consulting',
    ],
  },
];

export interface ServiceDetailSpec {
  key: 'service-web' | 'service-software' | 'service-mobile' | 'service-ai-automation';
  slug: string;
  path: string;
  title: string;
  headline: string;
  summary: string;
  scope: string[];
  deliverables: string[];
  stack: string[];
}

export const SERVICE_DETAIL_PAGES: ServiceDetailSpec[] = [
  {
    key: 'service-web',
    slug: 'web-development',
    path: '/services/web-development',
    title: 'Web Development',
    headline: 'Responsive Business Websites & Full-Stack Web Applications',
    summary:
      'Codex Solutions and Technologies engineers fast, accessible corporate websites, interactive portals, and full-stack TypeScript web applications built with clean semantic HTML, technical SEO, and edge cloud hosting.',
    scope: [
      'Corporate websites & authoritative landing architectures',
      'Full-stack React + TypeScript portals with API backends',
      'Technical SEO, Schema.org JSON-LD, XML sitemaps & Core Web Vitals optimization',
      'Cloudflare Workers & static asset edge deployment pipelines',
    ],
    deliverables: [
      'Responsive UI across desktop, tablet & mobile viewports',
      'Structured meta tags, Open Graph & machine-readable discovery files',
      'Validated forms, secure role-based authentication & clean codebases',
    ],
    stack: ['React', 'TypeScript', 'Tailwind CSS', 'Cloudflare Workers', 'Vite'],
  },
  {
    key: 'service-software',
    slug: 'software-development',
    path: '/services/software-development',
    title: 'Custom Software Development',
    headline: 'Tailored Operational Platforms, CRM Systems & Verification Registries',
    summary:
      'We build custom business software, internal CRM dashboards, student workspace platforms, and audit-logged credentialing engines modeled around actual operational workflows rather than rigid templates.',
    scope: [
      'Custom administrative dashboards & role-based access control',
      'Cloud Firestore / SQL data modeling with strict schema validation rules',
      'Automated A4 PDF document generation & QR verification registries',
      'Fail-closed payment gateway integrations (Razorpay HMAC-SHA256)',
    ],
    deliverables: [
      'Role-isolated backend APIs & security rules',
      'Audit logs, operational reporting & responsive management tools',
      'Deployment documentation & source maintainability',
    ],
    stack: ['TypeScript', 'Node.js / Express', 'Cloud Firestore', 'Firebase Auth', 'jsPDF'],
  },
  {
    key: 'service-mobile',
    slug: 'mobile-app-development',
    path: '/services/mobile-app-development',
    title: 'Mobile Application Development',
    headline: 'Mobile-First Experiences & Cross-Platform Application Engineering',
    summary:
      'Codex Solutions and Technologies designs and builds responsive mobile web applications and cross-platform client interfaces focused on touch ergonomics, fast initial loads, and synchronized cloud data.',
    scope: [
      'Cross-platform mobile application UI & API integration',
      'Mobile-first Progressive Web App (PWA) & responsive portal design',
      'Lightweight asset optimization for variable cellular connections',
      'Secure REST & token-based synchronization with cloud backends',
    ],
    deliverables: [
      'Touch-accessible navigation & responsive layouts from 360px up',
      'Clean state management & resilient offline-aware error handling',
      'Authenticated student or customer account workflows',
    ],
    stack: ['React Native / Web', 'TypeScript', 'REST APIs', 'Cloud Firestore', 'Cloudflare Edge'],
  },
  {
    key: 'service-ai-automation',
    slug: 'ai-automation',
    path: '/services/ai-automation',
    title: 'AI Integration & Business Automation',
    headline: 'Practical Generative AI Workflows & Automated Digital Pipelines',
    summary:
      'We integrate generative AI APIs safely behind server-side proxies and design automated document, onboarding, notification, and verification pipelines that eliminate repetitive manual tasks.',
    scope: [
      'Server-proxied LLM API integrations with strict secret isolation',
      'Automated onboarding, PDF generation & QR credentialing flows',
      'Webhook-driven reconciliation & fail-closed state transitions',
      'Technical consulting for practical AI readiness & search discoverability',
    ],
    deliverables: [
      'Secure server-side AI proxy routes with input validation',
      'Automated operational pipelines with clear audit trails',
      'Maintainable runbooks & structured discovery metadata',
    ],
    stack: ['Serverless AI Proxies', 'Cloudflare Workers', 'Webhooks', 'Automation Pipelines', 'JSON-LD'],
  },
];

export interface ModuleBlueprint {
  order: number;
  kind: string;
  title: string;
  description: string;
}

const PREREQUISITE_MODULE: ModuleBlueprint = {
  order: 1,
  kind: 'Prerequisite',
  title: 'Share Offer Letter & Onboarding Post',
  description:
    'Download your official Codex Solutions Offer Letter PDF, share an announcement post on LinkedIn or portfolio, and submit any public post or profile link.',
};

export const TRACK_MODULES: Record<string, ModuleBlueprint[]> = {
  'Full Stack Web Development': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Personal Portfolio Website',
      description:
        'Build a responsive portfolio using semantic HTML, CSS, and JavaScript. Submit your project or deployment link.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — Student Registration & Management App (React)',
      description:
        'Build a React application supporting registration, live search filtering, editing, deletion, and form validation.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Student Management REST API',
      description:
        'Develop RESTful endpoints with Node.js and Express backed by database persistence and input validation.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Full Stack Student Management System',
      description:
        'Integrate your React frontend and REST backend end-to-end, verify CRUD flows, and submit your final project link.',
    },
  ],
  'Web Development': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Responsive Landing Page',
      description:
        'Build a responsive multi-section landing page with clean HTML/CSS layout systems and submit your link.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — Interactive Business Website',
      description:
        'Add interactive DOM components, accessible mobile navigation, and validated contact forms.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Dynamic API Web Experience',
      description:
        'Fetch and render structured data from a public REST API with graceful loading states and error handling.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Deployed Multi-Page Website',
      description:
        'Deploy a multi-page production website with responsive navigation and validated forms, then submit the link.',
    },
  ],
  'Python Programming': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Python Fundamentals Expense Tracker',
      description:
        'Build a command-line expense tracker using functions, structured persistence, and category summaries.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — Data Structures & OOP Inventory System',
      description:
        'Model an inventory manager with Python classes, collections, custom exceptions, and input validation.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Database-Backed Python Application',
      description:
        'Connect your Python application to a structured database and implement parameterized CRUD flows.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Capstone Python Application',
      description:
        'Deliver a documented CLI or web-based Python application and submit your project link.',
    },
  ],
  'Java Development': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Java OOP Console Project',
      description:
        'Build a console-based ledger using Java classes, inheritance, encapsulation, and interfaces.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — Collections & Exception Handling',
      description:
        'Extend your system using Java Collections, custom checked exceptions, and defensive parsing.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Java JDBC Database Application',
      description:
        'Connect your Java application to a database via JDBC with prepared statements and CRUD operations.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Final Java Application',
      description:
        'Ship a complete Java application with clean modular structure and submit your project link.',
    },
  ],
  'UI/UX Design': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — User Research & Information Architecture',
      description:
        'Conduct user persona mapping, task flows, and site architecture diagrams for a digital product.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — Wireframing & Design System Foundations',
      description:
        'Create low- and mid-fidelity wireframes with consistent typography, color tokens, and spacing scales.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Interactive High-Fidelity Prototype',
      description:
        'Design responsive interactive prototypes in Figma covering core user journeys and accessibility states.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Usability Testing & Case Study Delivery',
      description:
        'Synthesize usability test feedback, refine the interface, and submit your published portfolio case study link.',
    },
  ],
  'AI & Machine Learning': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Data Analysis with Python',
      description:
        'Clean and explore a dataset using NumPy and pandas with analytical visualizations.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — Supervised Machine Learning Model',
      description:
        'Train, cross-validate, and evaluate a classification or regression model with scikit-learn.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Neural Network Classification Project',
      description:
        'Build and evaluate a neural network with TensorFlow or PyTorch for structured prediction.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Deployed ML Inference App',
      description:
        'Package your trained model into an interactive web interface and submit your link.',
    },
  ],
  'Data Science': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Exploratory Data Analysis Notebook',
      description:
        'Perform structured EDA on a real-world dataset with pandas and publish reproducible insights.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — Statistical Hypothesis & Business Report',
      description:
        'Apply descriptive and inferential statistics to evaluate a business question and summarize findings.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Automated Data Pipeline & SQL',
      description:
        'Ingest cleaned records into relational tables and write analytical queries with aggregations.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Interactive Analytics Dashboard',
      description:
        'Publish an interactive analytics dashboard and submit your project link.',
    },
  ],
  'Digital Marketing': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Brand Positioning & Audience Research',
      description:
        'Define buyer personas, messaging pillars, and competitive positioning in a research brief.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — Technical & On-Page SEO Audit',
      description:
        'Conduct a complete on-page SEO and keyword opportunity audit with prioritized recommendations.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Multi-Channel Social Campaign Plan',
      description:
        'Design a 4-week editorial calendar and campaign strategy across LinkedIn and Instagram.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Analytics & Conversion Performance Report',
      description:
        'Configure campaign tracking and compile an executive KPI summary report, then submit the link.',
    },
  ],
};

export function getModulesForDomain(domain: InternshipDomain): ModuleBlueprint[] {
  if (TRACK_MODULES[domain]) {
    return TRACK_MODULES[domain];
  }
  return [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: `Week 1 — ${domain} Foundations`,
      description: `Establish core environment setup, architecture, and practical exercises for ${domain}.`,
    },
    {
      order: 3,
      kind: 'Module 02',
      title: `Week 2 — ${domain} Core Implementation`,
      description: `Develop intermediate components and applied workflows in ${domain}.`,
    },
    {
      order: 4,
      kind: 'Module 03',
      title: `Week 3 — ${domain} Integration Task`,
      description: `Integrate real-world data, testing, and documentation for your ${domain} solution.`,
    },
    {
      order: 5,
      kind: 'Module 04',
      title: `Week 4 — ${domain} Capstone Project`,
      description: `Submit the final deliverable link for your ${domain} virtual internship.`,
    },
  ];
}

const DOMAIN_CERT_WORDING: Record<string, string> = {
  'Full Stack Web Development':
    'Successfully completed an internship in Full Stack Development, demonstrating practical knowledge of frontend technologies, backend development, database integration and application deployment.',
  'Full Stack Development':
    'Successfully completed an internship in Full Stack Development, demonstrating practical knowledge of frontend technologies, backend development, database integration and application deployment.',
  'Web Development':
    'Successfully completed an internship in Web Development, demonstrating practical knowledge of HTML, CSS, JavaScript, responsive web design, frontend development and website deployment.',
  'Python Programming':
    'Successfully completed an internship in Python Development, demonstrating practical knowledge of Python programming, problem-solving, application development and software implementation.',
  'Python Development':
    'Successfully completed an internship in Python Development, demonstrating practical knowledge of Python programming, problem-solving, application development and software implementation.',
  'Java Development':
    'Successfully completed an internship in Java Development, demonstrating practical knowledge of Java programming, object-oriented concepts, application development and programming fundamentals.',
  'UI/UX Design':
    'Successfully completed an internship in UI/UX Design, demonstrating practical knowledge of user interface design, user experience principles, wireframing, prototyping and design tools.',
  'AI & Machine Learning':
    'Successfully completed an internship in Artificial Intelligence and Machine Learning, demonstrating practical knowledge of AI concepts, machine learning fundamentals, data processing and model development.',
  'Artificial Intelligence & Machine Learning':
    'Successfully completed an internship in Artificial Intelligence and Machine Learning, demonstrating practical knowledge of AI concepts, machine learning fundamentals, data processing and model development.',
  'Data Science':
    'Successfully completed an internship in Data Science, demonstrating practical knowledge of data analysis, data visualization, Python libraries and analytical problem-solving.',
  'Digital Marketing':
    'Successfully completed an internship in Digital Marketing, demonstrating practical knowledge of audience research, technical SEO audits, multi-channel campaign planning and conversion analytics.',
};

export function getCertificateDomainWording(domain: string): string {
  const clean = (domain || '').trim();
  if (DOMAIN_CERT_WORDING[clean]) {
    return DOMAIN_CERT_WORDING[clean];
  }
  const lower = clean.toLowerCase();
  if (lower.includes('full stack')) {
    return DOMAIN_CERT_WORDING['Full Stack Development'];
  }
  if (lower.includes('web')) {
    return DOMAIN_CERT_WORDING['Web Development'];
  }
  if (lower.includes('python')) {
    return DOMAIN_CERT_WORDING['Python Development'];
  }
  if (lower.includes('java')) {
    return DOMAIN_CERT_WORDING['Java Development'];
  }
  if (lower.includes('ui/ux') || lower.includes('ui ux') || lower.includes('design')) {
    return DOMAIN_CERT_WORDING['UI/UX Design'];
  }
  if (lower.includes('machine learning') || lower.includes('artificial intelligence') || lower.includes('ai')) {
    return DOMAIN_CERT_WORDING['AI & Machine Learning'];
  }
  if (lower.includes('data science') || lower.includes('data analytics')) {
    return DOMAIN_CERT_WORDING['Data Science'];
  }
  if (lower.includes('marketing')) {
    return DOMAIN_CERT_WORDING['Digital Marketing'];
  }
  return `Successfully completed an internship in ${clean || 'Software Technology'}, demonstrating practical knowledge of core engineering concepts, structured project implementation, problem-solving and professional software delivery.`;
}

export function normalizeCertificateId(rawId?: string | null): string {
  const cleaned = (rawId || '').trim().replace(/\s+/g, '');
  if (!cleaned) return '';
  const upper = cleaned.toUpperCase();
  if (/^CODEX[-_]INT[-_]/i.test(upper)) {
    return upper.replace(/_/g, '-');
  }
  if (/^CDX[\/_-]CERT[\/_-]/i.test(upper)) {
    return upper
      .replace(/^CDX[\/_-]CERT[\/_-]/i, 'CDX/CERT/')
      .replace(/_/g, '/');
  }
  return upper;
}

export function formatCertificateIdDisplay(rawId?: string | null): string {
  const normalized = normalizeCertificateId(rawId);
  return normalized || 'PENDING-ISSUANCE';
}

/**
 * Safely parses YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY, Date, or Firestore Timestamp objects
 * without falling into the US MM/DD/YYYY Date() parsing trap that produced 265-day / 38-week bugs.
 */
export function parseInternshipDate(
  input?: string | Date | { toDate?: () => Date; seconds?: number } | null
): Date | null {
  if (!input) return null;
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return null;
    return new Date(Date.UTC(input.getFullYear(), input.getMonth(), input.getDate()));
  }
  if (typeof input === 'object') {
    if (typeof input.toDate === 'function') {
      const dt = input.toDate();
      if (!Number.isNaN(dt.getTime())) {
        return new Date(Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate()));
      }
    }
    if (typeof input.seconds === 'number') {
      const dt = new Date(input.seconds * 1000);
      if (!Number.isNaN(dt.getTime())) {
        return new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()));
      }
    }
    return null;
  }

  const trimmed = String(input).trim();
  if (!trimmed) return null;

  // ISO format: YYYY-MM-DD (optionally with time)
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return new Date(Date.UTC(year, month - 1, day));
    }
  }

  // Indian / GB format: DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = trimmed.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return new Date(Date.UTC(year, month - 1, day));
    }
  }

  const fallback = new Date(trimmed);
  if (!Number.isNaN(fallback.getTime())) {
    return new Date(
      Date.UTC(fallback.getUTCFullYear(), fallback.getUTCMonth(), fallback.getUTCDate())
    );
  }
  return null;
}

export function formatUtcDateIso(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatInternshipDateDisplay(
  input?: string | Date | { toDate?: () => Date; seconds?: number } | null
): string {
  const parsed = parseInternshipDate(input);
  if (!parsed) {
    const now = new Date();
    const d = String(now.getDate()).padStart(2, '0');
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const y = now.getFullYear();
    return `${d}/${m}/${y}`;
  }
  const d = String(parsed.getUTCDate()).padStart(2, '0');
  const m = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const y = parsed.getUTCFullYear();
  return `${d}/${m}/${y}`;
}

/**
 * Computes the authoritative inclusive 30-day (1 Month) internship period:
 * endDate = startDate + 29 days (inclusive Day 1 through Day 30 = exactly 30 days).
 */
export function computeInclusive30DayPeriod(
  startInput?: string | Date | { toDate?: () => Date; seconds?: number } | null
): {
  startIso: string;
  endIso: string;
  startDisplay: string;
  endDisplay: string;
  durationLabel: string;
} {
  const parsedStart =
    parseInternshipDate(startInput) ||
    (() => {
      const now = new Date();
      return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    })();
  const endUtc = new Date(parsedStart.getTime() + 29 * 24 * 60 * 60 * 1000);
  return {
    startIso: formatUtcDateIso(parsedStart),
    endIso: formatUtcDateIso(endUtc),
    startDisplay: formatInternshipDateDisplay(parsedStart),
    endDisplay: formatInternshipDateDisplay(endUtc),
    durationLabel: '30 Days (1 Month)',
  };
}

export function calculateInternshipDurationLabel(
  _startDate?: string | null,
  _endDate?: string | null
): string {
  return '30 Days (1 Month)';
}

