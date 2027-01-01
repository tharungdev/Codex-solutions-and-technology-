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
  email: 'info@codexskillsandtechnologies.in',
  address: 'No. 65, Gandhi Street, Kanchipuram, Tamil Nadu – 600096, India.',
  adminEmail: 'gtharun525@gmail.com',
  defaultCertificateFeeInr: 100,
} as const;

const LEGACY_COMPANY_EMAILS = new Set([
  'info@codexsolutions.tech',
  'codexskills.official@gmail.com',
]);

export function normalizeCompanyEmail(value: unknown): string {
  const cleaned = typeof value === 'string' ? value.trim() : '';
  if (!cleaned || LEGACY_COMPANY_EMAILS.has(cleaned.toLowerCase())) {
    return CODEX_ENTERPRISE.email;
  }
  return cleaned;
}

export const BRAND_ASSETS = {
  certificateTemplate: '/assets/certificate-template-v4.jpg?v=4',
  certificateMedal: '/assets/certificate-medal.png',
  certificateSeal: '/assets/aistudio/file_000000006d0c92118f762494d8a560e4_46258769.png',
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
  benefits: string[];
  useCases: string[];
  process: Array<{ step: string; title: string; detail: string }>;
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
    benefits: [
      'Faster first-load rendering via edge-delivered static assets and code splitting',
      'Search-engine-ready HTML with clean canonical URLs, JSON-LD, and XML sitemaps',
      'Maintainable TypeScript architecture that scales smoothly as features grow',
      'Direct integration with cloud databases, inquiry forms, and payment APIs',
    ],
    useCases: [
      'Startups and MSMEs needing an official, SEO-ready business website',
      'Educational institutes launching student portals or program directories',
      'Organizations replacing slow legacy templates with modern React applications',
    ],
    process: [
      { step: '01', title: 'Discovery & Structure', detail: 'Define target audience, page architecture, content hierarchy, and technical SEO requirements.' },
      { step: '02', title: 'Build & Integrate', detail: 'Develop responsive UI components, validated forms, backend APIs, and structured metadata.' },
      { step: '03', title: 'Test & Edge Deploy', detail: 'Verify mobile performance, canonical redirects, and security headers before edge deployment.' },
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
    benefits: [
      'Eliminates manual spreadsheets by centralizing records, reviews, and approvals',
      'Protects sensitive workflows with server-verified sessions and strict access rules',
      'Automates repeatable outputs like A4 PDF letters, receipts, and QR credentials',
      'Provides transparent audit trails for every admin action and payment transition',
    ],
    useCases: [
      'Training institutes managing enrollments, task reviews, and certificate issuance',
      'Growing teams needing internal inquiry tracking, CRM queues, or approval consoles',
      'Businesses requiring Razorpay-verified digital product or fee-unlock workflows',
    ],
    process: [
      { step: '01', title: 'Workflow Mapping', detail: 'Document user roles, data schemas, status transitions, and security boundaries.' },
      { step: '02', title: 'API & Portal Engineering', detail: 'Implement cloud persistence, RBAC security rules, admin consoles, and PDF/QR tools.' },
      { step: '03', title: 'Security & Handover', detail: 'Validate fail-closed error handling, audit logging, and maintainable deployment docs.' },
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
    benefits: [
      'Consistent usability across budget Android phones, tablets, and desktop screens',
      'Reduced bandwidth usage through compressed media and lazy-loaded route bundles',
      'Unified API backend shared smoothly between mobile and web experiences',
      'Clear loading, empty, and retry states for intermittent mobile networks',
    ],
    useCases: [
      'Customer-facing portals where most users register and track status on smartphones',
      'Student learning dashboards requiring quick mobile submission and certificate checks',
      'Businesses converting desktop-only forms into installable mobile-first web apps',
    ],
    process: [
      { step: '01', title: 'Mobile UX Planning', detail: 'Prioritize core actions, tap targets, responsive breakpoints, and navigation clarity.' },
      { step: '02', title: 'Interface & API Build', detail: 'Build responsive screens wired to authenticated cloud APIs and resilient state handling.' },
      { step: '03', title: 'Device & Speed Checks', detail: 'Audit image compression, layout stability, and error recovery across mobile viewports.' },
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
    benefits: [
      'Keeps API keys and credentials strictly server-side behind validated proxy endpoints',
      'Cuts repetitive manual work across document generation, onboarding, and notifications',
      'Reduces human errors through deterministic validation and webhook reconciliation',
      'Delivers practical automation grounded in real operational requirements',
    ],
    useCases: [
      'Teams automating offer letters, certificates, or inquiry routing notifications',
      'Organizations adding validated AI-assisted summarization or workflow helpers',
      'Platforms replacing manual payment/status checks with verified webhook pipelines',
    ],
    process: [
      { step: '01', title: 'Bottleneck Audit', detail: 'Identify high-effort manual steps suitable for deterministic automation or AI assistance.' },
      { step: '02', title: 'Proxy & Pipeline Build', detail: 'Implement server-side API proxies, validation rules, PDF/QR generators, and webhooks.' },
      { step: '03', title: 'Reliability Testing', detail: 'Verify failure recovery, audit logs, and secret isolation before going live.' },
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
  'Frontend Development (React & TypeScript)': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — TypeScript Component Architecture',
      description:
        'Build a reusable typed React UI library with semantic accessibility and responsive Tailwind layouts.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — State Management & Async Data Views',
      description:
        'Implement complex client state, optimistic form validation, loading skeletons, and error recovery.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Interactive Dashboard & Filtering',
      description:
        'Create a multi-view frontend dashboard featuring real-time search, sorting, and chart visualizations.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Production Optimization & Deployment',
      description:
        'Audit bundle performance, Lighthouse scores, and deploy your live React TypeScript application.',
    },
  ],
  'Backend & API Engineering': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — RESTful API Design & Schema Modeling',
      description:
        'Design normalized database models and clean REST endpoints with request validation and error codes.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — Authentication & Role-Based Security',
      description:
        'Implement signed JWT/session tokens, rate limiting, input sanitization, and access control middleware.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Database Indexing & Background Jobs',
      description:
        'Optimize slow queries, build transactional writes, and add webhook or scheduled automation handlers.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — API Documentation & Cloud Rollout',
      description:
        'Publish OpenAPI documentation, automated endpoint tests, and deploy your backend service cleanly.',
    },
  ],
  'Android & Mobile App Development': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Mobile UI Layouts & Navigation Flows',
      description:
        'Build responsive touch-first screens with clean navigation stacks and adaptive mobile ergonomics.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — Local Storage & Offline Persistence',
      description:
        'Implement structured local storage, user preferences, and seamless state persistence across app restarts.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — REST API Integration & Authentication',
      description:
        'Connect your mobile app to live cloud APIs with real-time loading states and secure session handling.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Release Packaging & Capstone Demo',
      description:
        'Polish performance, test across screen sizes, prepare an APK/release build, and submit your repository.',
    },
  ],
  'C / C++ & Systems Programming': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Memory Management & Pointers',
      description:
        'Implement clean modular C/C++ utilities demonstrating pointers, dynamic allocation, and leak-free safety.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — Core Data Structures & Algorithms',
      description:
        'Build custom linked lists, trees, hash tables, and benchmarked sorting/searching routines from scratch.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — File I/O, Multithreading & CLI Tools',
      description:
        'Develop a high-speed command-line processor handling binary/CSV files and concurrent worker threads.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Systems Capstone & Performance Report',
      description:
        'Deliver a documented C/C++ mini-engine or utility with compiler tests and complexity benchmarks.',
    },
  ],
  'Data Analytics & Business Intelligence': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Spreadsheet & SQL Data Cleaning',
      description:
        'Clean, normalize, and join raw multi-table business datasets using SQL queries and structured formulas.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — KPI Modeling & Cohort Analysis',
      description:
        'Define revenue, retention, and operational KPIs to uncover trends across customer segments.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Interactive BI Dashboard (Power BI / Tableau)',
      description:
        'Design an executive interactive dashboard with drill-down filters and clear visual hierarchy.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Executive Insight Presentation',
      description:
        'Translate analytical findings into actionable business recommendations and submit your dashboard link.',
    },
  ],
  'Cloud Computing & DevOps': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Linux Server & Container Fundamentals',
      description:
        'Package a web service using Dockerfiles, environment variables, and reproducible multi-stage builds.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — CI/CD Automated Pipelines',
      description:
        'Configure automated linting, test execution, and build workflows using GitHub Actions.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Cloud Deployment, DNS & IAM Hardening',
      description:
        'Deploy services with HTTPS, least-privilege IAM policies, and secure secret management.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Monitoring, Logging & Architecture Brief',
      description:
        'Document uptime monitoring, rollback runbooks, and submit your deployed cloud infrastructure repo.',
    },
  ],
  'Cybersecurity & Ethical Hacking': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Networking, Reconnaissance & Threat Modeling',
      description:
        'Analyze network protocols, attack surfaces, and create a structured threat model for a web application.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — OWASP Top 10 Vulnerability Assessment',
      description:
        'Identify and document SQL injection, XSS, CSRF, and broken access control flaws in lab scenarios.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Security Hardening & Defense Controls',
      description:
        'Implement secure HTTP headers, input validation, password hashing, and audit logging best practices.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Penetration Audit & Remediation Report',
      description:
        'Compile a professional executive vulnerability assessment and remediation plan for final submission.',
    },
  ],
  'Graphic Design & Brand Identity': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Brand Discovery, Typography & Color Systems',
      description:
        'Craft a cohesive visual identity board including logo concepts, typography pairings, and color palettes.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — Social Media & Marketing Campaign Creatives',
      description:
        'Design a unified multi-format creative suite for Instagram, LinkedIn, banners, and promotional posters.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Print Collateral & Presentation Deck',
      description:
        'Create print-ready brochures, corporate stationery, and a clean executive pitch deck template.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Complete Brand Guidelines Book',
      description:
        'Assemble your final brand style guide and Behance/Drive portfolio showcase for review.',
    },
  ],
  'Video Editing & Motion Graphics': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Storyboarding, Pacing & Narrative Cuts',
      description:
        'Structure raw footage into a tight narrative edit with rhythmic pacing and clean audio leveling.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — Color Grading & Sound Design',
      description:
        'Apply consistent LUT color grading, subtle background score ducking, and crisp sound transitions.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Kinetic Typography & Brand Lower Thirds',
      description:
        'Animate clean title intros, motion callouts, and reusable lower-third templates for corporate video.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Promotional Brand Reel Capstone',
      description:
        'Export a polished 60-second promotional showreel optimized for YouTube, LinkedIn, and Reels.',
    },
  ],
  'Content Writing & Copywriting': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Brand Voice & Audience Research',
      description:
        'Build a brand tone-of-voice guide and outline high-intent topics tailored to target reader personas.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — SEO Long-Form Article Production',
      description:
        'Write structured, search-optimized articles with compelling headlines, metadata, and clean readability.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Conversion Copywriting & Email Sequences',
      description:
        'Draft landing page hero copy, value propositions, and a 4-email client onboarding nurture sequence.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Editorial Portfolio & Case Study',
      description:
        'Publish a polished B2B case study and compile your writing portfolio link for final assessment.',
    },
  ],
  'Human Resources (HR) & Talent Acquisition': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Job Descriptions & Sourcing Blueprint',
      description:
        'Draft structured role scorecards, inclusive job descriptions, and multi-channel candidate sourcing plans.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — Resume Screening & Interview Rubrics',
      description:
        'Create ATS screening checklists and standardized behavioral interview evaluation templates.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Employee Onboarding & Engagement Plan',
      description:
        'Design a 30-60-90 day new-hire onboarding checklist and remote employee engagement framework.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — HR Policy Handbook & Recruitment Report',
      description:
        'Compile a mini HR operations handbook and hiring funnel analytics report for capstone submission.',
    },
  ],
  'Finance, Accounting & Financial Analysis': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Financial Statements & Ratio Analysis',
      description:
        'Analyze income statements, balance sheets, and cash flow statements to evaluate liquidity and solvency.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — Budgeting, Forecasting & Variance Models',
      description:
        'Build a dynamic 12-month operating budget and revenue forecast model in Excel or Google Sheets.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Tax Compliance, GST & Cost Control',
      description:
        'Prepare structured invoicing workflows, expense categorization, and unit-economics margin breakdowns.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Corporate Valuation & Executive Brief',
      description:
        'Submit a comprehensive company financial health report with clear investment or management takeaways.',
    },
  ],
  'Business Development & Sales Strategy': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Ideal Customer Profile & Market Mapping',
      description:
        'Define target industries, decision-maker personas, and a qualified B2B prospect research sheet.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — Outreach Playbook & Discovery Scripts',
      description:
        'Craft personalized cold outreach sequences, follow-up cadences, and consultative discovery questions.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Proposal Deck & Objection Handling',
      description:
        'Build a persuasive client pitch deck alongside structured responses to common commercial objections.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Sales Pipeline & Go-To-Market Plan',
      description:
        'Design a CRM funnel tracker and submit a complete 90-day growth & partnership execution plan.',
    },
  ],
  'Project Management & Operations': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Project Charter & Work Breakdown Structure',
      description:
        'Translate business goals into clear milestones, deliverables, stakeholder roles, and RACI matrices.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — Agile Sprint Planning & Kanban Boards',
      description:
        'Author user stories, acceptance criteria, sprint backlogs, and release schedules for a real product.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Risk Register & Process SOPs',
      description:
        'Document operational Standard Operating Procedures (SOPs) and proactive risk mitigation matrices.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Executive Delivery Review Capstone',
      description:
        'Compile a complete project status report, timeline Gantt chart, and retrospective presentation.',
    },
  ],
  'Embedded Systems & IoT': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Microcontroller & Sensor Interfacing',
      description:
        'Design circuit schematics and firmware logic for GPIO, PWM, ADC, and environmental sensor acquisition.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — Communication Protocols (UART, I2C, SPI)',
      description:
        'Implement reliable serial peripheral communication and structured telemetry formatting in C/C++.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — IoT Cloud Connectivity (MQTT / HTTP)',
      description:
        'Stream simulated or hardware sensor readings to a cloud dashboard with threshold alert triggers.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Smart IoT Prototype Documentation',
      description:
        'Submit complete circuit diagrams, firmware source code, and a working simulation/hardware demo video.',
    },
  ],
  'VLSI & Electronics Design': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Digital Logic & RTL Design Foundations',
      description:
        'Model combinational and sequential logic blocks cleanly in Verilog/SystemVerilog with testbenches.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — Finite State Machines & Timing Analysis',
      description:
        'Design and verify a multi-state FSM controller with waveform simulation and timing constraint checks.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Verification & Functional Coverage',
      description:
        'Build structured test scenarios to validate edge cases, reset behavior, and bus protocol integrity.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Mini-Processor / Peripheral RTL Capstone',
      description:
        'Deliver your complete RTL codebase, waveform plots, and synthesis summary report for evaluation.',
    },
  ],
  'AutoCAD & Mechanical Design': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Precision 2D Orthographic Drafting',
      description:
        'Produce dimensioned multi-view engineering drawings adhering to standard tolerance and layer conventions.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — 3D Part Modeling & Mechanical Assemblies',
      description:
        'Construct parametric 3D mechanical components, mated assemblies, and exploded bill-of-materials views.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Material Selection & Design Optimization',
      description:
        'Evaluate manufacturability, stress concentration points, and weight optimization for a mechanical part.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Production Drawing Package Capstone',
      description:
        'Submit PDF engineering blueprints, CAD files, and rendered isometric documentation of your assembly.',
    },
  ],
  'Civil & Structural CAD Planning': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Architectural Floor Plan & Site Layout',
      description:
        'Draft a scaled residential or commercial floor plan with zoning, circulation, and standard annotations.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — Elevations, Sections & Structural Grid',
      description:
        'Create front/side elevations, cross-sections, column grids, and foundation layout drawings.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Quantity Estimation & Material BOQ',
      description:
        'Prepare an organized Bill of Quantities (BOQ) and material estimation sheet from your CAD drawings.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Complete Construction Drawing Set',
      description:
        'Compile a clean PDF drawing package and estimation workbook for final engineering review.',
    },
  ],
  'Bioinformatics & Healthcare Analytics': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Biological Databases & Sequence Exploration',
      description:
        'Navigate public genomic/clinical datasets (NCBI, UniProt) and document structured sequence queries.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — Healthcare Data Cleaning & Exploratory Analysis',
      description:
        'Process anonymized clinical or biomarker datasets using Python/R to identify statistical patterns.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Predictive Health Visualization & Reporting',
      description:
        'Build clear visual plots of patient outcome trends, disease correlations, or expression clusters.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Research Summary & Reproducible Notebook',
      description:
        'Submit your reproducible analysis notebook and structured scientific summary report.',
    },
  ],
  'Clinical Research & Medical Documentation': [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: 'Module 01',
      title: 'Week 1 — Clinical Trial Phases & GCP Standards',
      description:
        'Summarize ICH-GCP guidelines, ethical review protocols, and clinical trial phase documentation.',
    },
    {
      order: 3,
      kind: 'Module 02',
      title: 'Week 2 — Protocol Design & Case Report Forms (CRF)',
      description:
        'Draft a mock study eligibility checklist, informed consent outline, and structured CRF template.',
    },
    {
      order: 4,
      kind: 'Module 03',
      title: 'Week 3 — Pharmacovigilance & Adverse Event Logging',
      description:
        'Document safety reporting workflows, data privacy compliance, and accurate medical coding practices.',
    },
    {
      order: 5,
      kind: 'Module 04',
      title: 'Week 4 — Clinical Study Dossier Capstone',
      description:
        'Submit a polished clinical research literature review and mock trial documentation dossier.',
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

export interface CertificateDomainContent {
  domainLabel: string;
  prefix: string;
  suffix: string;
  fullText: string;
}

interface DomainCertSpec {
  label: string;
  skills: string;
}

const DOMAIN_CERT_SPECS: Record<string, DomainCertSpec> = {
  'Full Stack Web Development': {
    label: 'FULL STACK DEVELOPMENT',
    skills:
      'frontend development, backend systems, database integration and application deployment',
  },
  'Full Stack Development': {
    label: 'FULL STACK DEVELOPMENT',
    skills:
      'frontend development, backend systems, database integration and application deployment',
  },
  'Web Development': {
    label: 'WEB DEVELOPMENT',
    skills:
      'responsive web design, interactive frontend interfaces, API integration and website deployment',
  },
  'Frontend Development (React & TypeScript)': {
    label: 'FRONTEND DEVELOPMENT (REACT & TYPESCRIPT)',
    skills:
      'component architecture, state management, responsive dashboards and production optimisation',
  },
  'Backend & API Engineering': {
    label: 'BACKEND & API ENGINEERING',
    skills:
      'RESTful API design, authentication, database modelling, security hardening and cloud deployment',
  },
  'Python Programming': {
    label: 'PYTHON PROGRAMMING',
    skills:
      'Python programming, object-oriented design, database integration and application development',
  },
  'Python Development': {
    label: 'PYTHON DEVELOPMENT',
    skills:
      'Python programming, object-oriented design, database integration and application development',
  },
  'Java Development': {
    label: 'JAVA DEVELOPMENT',
    skills:
      'object-oriented programming, collections, exception handling and JDBC database applications',
  },
  'Android & Mobile App Development': {
    label: 'ANDROID & MOBILE APP DEVELOPMENT',
    skills:
      'mobile UI navigation, local offline persistence, REST API integration and release packaging',
  },
  'C / C++ & Systems Programming': {
    label: 'C / C++ & SYSTEMS PROGRAMMING',
    skills:
      'memory management, core data structures, file I/O, multithreading and systems benchmarking',
  },
  'AI & Machine Learning': {
    label: 'ARTIFICIAL INTELLIGENCE & MACHINE LEARNING',
    skills:
      'data preprocessing, machine learning algorithms and model evaluation',
  },
  'Artificial Intelligence & Machine Learning': {
    label: 'ARTIFICIAL INTELLIGENCE & MACHINE LEARNING',
    skills:
      'data preprocessing, machine learning algorithms and model evaluation',
  },
  'Data Science': {
    label: 'DATA SCIENCE',
    skills:
      'exploratory data analysis, statistical modelling, SQL pipelines and interactive dashboards',
  },
  'Data Analytics & Business Intelligence': {
    label: 'DATA ANALYTICS & BUSINESS INTELLIGENCE',
    skills:
      'data analysis, data visualisation, dashboard development and business insights',
  },
  'Cloud Computing & DevOps': {
    label: 'CLOUD COMPUTING & DEVOPS',
    skills:
      'containerisation, CI/CD automation, cloud deployment, IAM hardening and monitoring',
  },
  'Cybersecurity & Ethical Hacking': {
    label: 'CYBER SECURITY',
    skills:
      'network security, risk assessment and defensive security practices',
  },
  'Cyber Security': {
    label: 'CYBER SECURITY',
    skills:
      'network security, risk assessment and defensive security practices',
  },
  'UI/UX Design': {
    label: 'UI/UX DESIGN',
    skills:
      'user research, wireframing, interactive prototyping, design systems and usability testing',
  },
  'Graphic Design & Brand Identity': {
    label: 'GRAPHIC DESIGN & BRAND IDENTITY',
    skills:
      'typography, visual identity systems, campaign creatives and brand guideline documentation',
  },
  'Video Editing & Motion Graphics': {
    label: 'VIDEO EDITING & MOTION GRAPHICS',
    skills:
      'narrative editing, colour grading, sound design and kinetic brand animation',
  },
  'Content Writing & Copywriting': {
    label: 'CONTENT WRITING & COPYWRITING',
    skills:
      'brand voice strategy, SEO article production, conversion copywriting and editorial publishing',
  },
  'Digital Marketing': {
    label: 'DIGITAL MARKETING',
    skills:
      'audience research, technical SEO audits, multi-channel campaign planning and conversion analytics',
  },
  'Human Resources (HR) & Talent Acquisition': {
    label: 'HUMAN RESOURCES (HR) & TALENT ACQUISITION',
    skills:
      'candidate sourcing, screening rubrics, employee onboarding and HR operations',
  },
  'Finance, Accounting & Financial Analysis': {
    label: 'FINANCE, ACCOUNTING & FINANCIAL ANALYSIS',
    skills:
      'financial statement analysis, budgeting, forecasting, tax compliance and corporate valuation',
  },
  'Business Development & Sales Strategy': {
    label: 'BUSINESS DEVELOPMENT & SALES STRATEGY',
    skills:
      'market mapping, B2B outreach, client proposals and sales pipeline management',
  },
  'Project Management & Operations': {
    label: 'PROJECT MANAGEMENT & OPERATIONS',
    skills:
      'project charters, agile sprint planning, risk registers and operational SOPs',
  },
  'Embedded Systems & IoT': {
    label: 'EMBEDDED SYSTEMS & IOT',
    skills:
      'microcontroller interfacing, serial protocols, IoT cloud connectivity and hardware prototyping',
  },
  'VLSI & Electronics Design': {
    label: 'VLSI & ELECTRONICS DESIGN',
    skills:
      'digital logic modelling, RTL design, finite state machines and functional verification',
  },
  'AutoCAD & Mechanical Design': {
    label: 'AUTOCAD & MECHANICAL DESIGN',
    skills:
      '2D orthographic drafting, 3D parametric modelling, mechanical assemblies and engineering blueprints',
  },
  'Civil & Structural CAD Planning': {
    label: 'CIVIL & STRUCTURAL CAD PLANNING',
    skills:
      'architectural floor planning, structural grids, elevations and quantity estimation',
  },
  'Bioinformatics & Healthcare Analytics': {
    label: 'BIOINFORMATICS & HEALTHCARE ANALYTICS',
    skills:
      'biological databases, healthcare data analysis, visual reporting and reproducible notebooks',
  },
  'Clinical Research & Medical Documentation': {
    label: 'CLINICAL RESEARCH & MEDICAL DOCUMENTATION',
    skills:
      'clinical trial standards, GCP protocols, case report forms and pharmacovigilance documentation',
  },
};

function resolveDomainCertSpec(domain: string): DomainCertSpec {
  const clean = (domain || '').trim();
  if (DOMAIN_CERT_SPECS[clean]) {
    return DOMAIN_CERT_SPECS[clean];
  }
  const lower = clean.toLowerCase();
  if (lower.includes('full stack')) {
    return DOMAIN_CERT_SPECS['Full Stack Development'];
  }
  if (lower.includes('frontend')) {
    return DOMAIN_CERT_SPECS['Frontend Development (React & TypeScript)'];
  }
  if (lower.includes('backend') || lower.includes('api')) {
    return DOMAIN_CERT_SPECS['Backend & API Engineering'];
  }
  if (lower.includes('android') || lower.includes('mobile')) {
    return DOMAIN_CERT_SPECS['Android & Mobile App Development'];
  }
  if (lower.includes('web')) {
    return DOMAIN_CERT_SPECS['Web Development'];
  }
  if (lower.includes('python')) {
    return DOMAIN_CERT_SPECS['Python Programming'];
  }
  if (lower.includes('java')) {
    return DOMAIN_CERT_SPECS['Java Development'];
  }
  if (lower.includes('c++') || lower.includes('systems programming')) {
    return DOMAIN_CERT_SPECS['C / C++ & Systems Programming'];
  }
  if (lower.includes('ui/ux') || lower.includes('ui ux')) {
    return DOMAIN_CERT_SPECS['UI/UX Design'];
  }
  if (lower.includes('graphic')) {
    return DOMAIN_CERT_SPECS['Graphic Design & Brand Identity'];
  }
  if (lower.includes('video') || lower.includes('motion')) {
    return DOMAIN_CERT_SPECS['Video Editing & Motion Graphics'];
  }
  if (lower.includes('content') || lower.includes('copywrit')) {
    return DOMAIN_CERT_SPECS['Content Writing & Copywriting'];
  }
  if (
    lower.includes('machine learning') ||
    lower.includes('artificial intelligence') ||
    /\bai\b/.test(lower)
  ) {
    return DOMAIN_CERT_SPECS['AI & Machine Learning'];
  }
  if (lower.includes('data analytics') || lower.includes('business intelligence')) {
    return DOMAIN_CERT_SPECS['Data Analytics & Business Intelligence'];
  }
  if (lower.includes('data science')) {
    return DOMAIN_CERT_SPECS['Data Science'];
  }
  if (lower.includes('cloud') || lower.includes('devops')) {
    return DOMAIN_CERT_SPECS['Cloud Computing & DevOps'];
  }
  if (lower.includes('cyber') || lower.includes('hacking')) {
    return DOMAIN_CERT_SPECS['Cybersecurity & Ethical Hacking'];
  }
  if (lower.includes('marketing')) {
    return DOMAIN_CERT_SPECS['Digital Marketing'];
  }
  if (lower.includes('human resources') || /\bhr\b/.test(lower)) {
    return DOMAIN_CERT_SPECS['Human Resources (HR) & Talent Acquisition'];
  }
  if (lower.includes('finance') || lower.includes('accounting')) {
    return DOMAIN_CERT_SPECS['Finance, Accounting & Financial Analysis'];
  }
  if (lower.includes('sales') || lower.includes('business development')) {
    return DOMAIN_CERT_SPECS['Business Development & Sales Strategy'];
  }
  if (lower.includes('project management') || lower.includes('operations')) {
    return DOMAIN_CERT_SPECS['Project Management & Operations'];
  }
  if (lower.includes('embedded') || lower.includes('iot')) {
    return DOMAIN_CERT_SPECS['Embedded Systems & IoT'];
  }
  if (lower.includes('vlsi') || lower.includes('electronics')) {
    return DOMAIN_CERT_SPECS['VLSI & Electronics Design'];
  }
  if (lower.includes('mechanical') || lower.includes('autocad')) {
    return DOMAIN_CERT_SPECS['AutoCAD & Mechanical Design'];
  }
  if (lower.includes('civil') || lower.includes('structural')) {
    return DOMAIN_CERT_SPECS['Civil & Structural CAD Planning'];
  }
  if (lower.includes('bioinformatics') || lower.includes('healthcare')) {
    return DOMAIN_CERT_SPECS['Bioinformatics & Healthcare Analytics'];
  }
  if (lower.includes('clinical') || lower.includes('medical')) {
    return DOMAIN_CERT_SPECS['Clinical Research & Medical Documentation'];
  }
  return {
    label: (clean || 'TECHNOLOGY & INDUSTRY PRACTICES').toUpperCase(),
    skills:
      'core domain fundamentals, structured project implementation, analytical problem-solving and professional delivery',
  };
}

export function getCertificateDomainContent(
  domain: string
): CertificateDomainContent {
  const spec = resolveDomainCertSpec(domain);
  const prefix = 'For successfully completing a 30-day internship in ';
  const suffix = `, demonstrating practical knowledge of ${spec.skills}.`;
  return {
    domainLabel: spec.label.toUpperCase(),
    prefix,
    suffix,
    fullText: `${prefix}${spec.label.toUpperCase()}${suffix}`,
  };
}

export function getCertificateDomainWording(domain: string): string {
  return getCertificateDomainContent(domain).fullText;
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

/**
 * Resolves authoritative DD/MM/YYYY certificate dates and ensures the Issue Date
 * is NEVER earlier than the internship completion (end) date.
 */
export function resolveSafeCertificateDates(
  startInput?: string | Date | { toDate?: () => Date; seconds?: number } | null,
  endInput?: string | Date | { toDate?: () => Date; seconds?: number } | null,
  issueInput?: string | Date | { toDate?: () => Date; seconds?: number } | null
): {
  startDisplay: string;
  endDisplay: string;
  issueDisplay: string;
  durationLabel: string;
} {
  const period = computeInclusive30DayPeriod(startInput);
  const parsedEnd =
    parseInternshipDate(endInput) || parseInternshipDate(period.endIso)!;
  const now = new Date();
  const todayLocalUtc = new Date(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  );
  // Allow +1 day grace window only to avoid false clamping between UTC and IST midnights
  const maxAllowedIssueUtc = new Date(
    todayLocalUtc.getTime() + 24 * 60 * 60 * 1000
  );
  const parsedIssue = parseInternshipDate(issueInput) || todayLocalUtc;

  let safeIssue = parsedIssue;
  // Never emit a future-dated issuance
  if (safeIssue.getTime() > maxAllowedIssueUtc.getTime()) {
    safeIssue = todayLocalUtc;
  }
  // For completed internships, ensure issue date is never earlier than completion date
  if (
    parsedEnd.getTime() <= maxAllowedIssueUtc.getTime() &&
    safeIssue.getTime() < parsedEnd.getTime()
  ) {
    safeIssue = parsedEnd;
  }

  return {
    startDisplay: period.startDisplay,
    endDisplay: formatInternshipDateDisplay(parsedEnd),
    issueDisplay: formatInternshipDateDisplay(safeIssue),
    durationLabel: period.durationLabel,
  };
}
