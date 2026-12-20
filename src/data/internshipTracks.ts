import {
  CODEX_ENTERPRISE,
  getModulesForDomain,
  type ModuleBlueprint,
} from './curriculum';

export type TrackCategory =
  | 'Software & Web'
  | 'Data & AI'
  | 'Cloud & Security'
  | 'Design & Media'
  | 'Business & Marketing'
  | 'Core Engineering'
  | 'Life Sciences';

export interface TrackFaqItem {
  question: string;
  answer: string;
}

export interface InternshipTrackSpec {
  slug: string;
  domain: string;
  shortName: string;
  category: TrackCategory;
  path: string;
  seoTitle: string;
  metaDescription: string;
  overview: string;
  eligibility: string[];
  skills: string[];
  outcomes: string[];
  tools: string[];
  relatedSlugs: string[];
}

export const INTERNSHIP_TRACK_CATEGORIES: readonly TrackCategory[] = [
  'Software & Web',
  'Data & AI',
  'Cloud & Security',
  'Design & Media',
  'Business & Marketing',
  'Core Engineering',
  'Life Sciences',
];

const DEFAULT_ELIGIBILITY = [
  'Undergraduate or postgraduate students (B.E./B.Tech, BCA, MCA, B.Sc, M.Sc, BBA, MBA, Diploma, or related streams)',
  'Fresh graduates and self-taught learners building practical project portfolios',
  'Access to a laptop or desktop computer with a stable internet connection',
  'Basic familiarity with the domain fundamentals or willingness to learn through weekly project tasks',
];

export const INTERNSHIP_TRACKS: InternshipTrackSpec[] = [
  {
    slug: 'full-stack-web-development',
    domain: 'Full Stack Web Development',
    shortName: 'Full Stack Web Development',
    category: 'Software & Web',
    path: '/internships/full-stack-web-development',
    seoTitle: 'Full Stack Web Development Internship | Codex Solutions',
    metaDescription:
      'Join our free-to-register 30-day online Full Stack Web Development internship. Build React, Node.js, Express, and REST API projects with verified certificate option.',
    overview:
      'Gain end-to-end engineering experience by progressing from a responsive portfolio website to a React registration frontend, a validated Node.js/Express REST API, and an integrated full-stack student management system.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Semantic HTML5, CSS3 & Responsive Layout Systems',
      'React Components, Forms & Live Search Filtering',
      'Node.js & Express REST API Architecture',
      'Database Persistence, Input Validation & CRUD Flows',
      'End-to-End Frontend-Backend Integration',
    ],
    outcomes: [
      'Publish a live responsive portfolio site demonstrating clean layout fundamentals.',
      'Deliver a validated React management application with edit, delete, and search workflows.',
      'Build and test database-backed REST endpoints using Express and parameterized inputs.',
      'Deploy a complete full-stack web application ready to share in technical interviews.',
    ],
    tools: ['HTML5', 'CSS3', 'JavaScript', 'React', 'Node.js', 'Express', 'GitHub'],
    relatedSlugs: ['web-development', 'frontend-react-typescript', 'backend-api-engineering'],
  },
  {
    slug: 'web-development',
    domain: 'Web Development',
    shortName: 'Web Development',
    category: 'Software & Web',
    path: '/internships/web-development',
    seoTitle: 'Web Development Virtual Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online Web Development internship in India. Build responsive landing pages, interactive UI, API-driven views, and a live deployed website.',
    overview:
      'Master practical frontend engineering across four guided weekly projects: a responsive landing page, an interactive business website, a REST API-powered web view, and a deployed multi-page production site.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Responsive HTML5 & Modern CSS Grid / Flexbox',
      'Interactive DOM Manipulation & Form Validation',
      'Public REST API Fetching, Loading & Error States',
      'Accessible Mobile Navigation & Cross-Browser Layout',
      'Live Website Deployment & Link Verification',
    ],
    outcomes: [
      'Create mobile-friendly multi-section landing pages with consistent visual hierarchy.',
      'Implement interactive client-side components and validated inquiry forms.',
      'Consume external JSON APIs gracefully with loading indicators and fallback states.',
      'Ship a complete multi-page website hosted live on the web.',
    ],
    tools: ['HTML5', 'CSS3', 'JavaScript', 'REST APIs', 'Git', 'Static Hosting'],
    relatedSlugs: ['full-stack-web-development', 'frontend-react-typescript', 'ui-ux-design'],
  },
  {
    slug: 'python',
    domain: 'Python Programming',
    shortName: 'Python Programming',
    category: 'Software & Web',
    path: '/internships/python',
    seoTitle: 'Python Programming Virtual Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online Python Programming internship. Build an expense tracker, OOP inventory manager, database-backed app, and capstone Python project.',
    overview:
      'Build real problem-solving confidence in Python over 30 days through progressive assignments covering structured CLI tools, object-oriented design, custom exceptions, database CRUD operations, and a documented capstone application.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Python Core Syntax, Functions & Data Persistence',
      'Object-Oriented Programming (Classes & Modular Design)',
      'Collections, Custom Exceptions & Input Validation',
      'Database Connectivity & Parameterized CRUD Queries',
      'Application Documentation & Project Packaging',
    ],
    outcomes: [
      'Build a structured command-line expense tracker with category summaries.',
      'Architect an OOP inventory manager with clean error handling and validation.',
      'Connect Python scripts to a relational database using safe parameterized queries.',
      'Deliver a documented capstone Python CLI or web application.',
    ],
    tools: ['Python 3', 'SQLite / SQL', 'OOP', 'VS Code', 'GitHub'],
    relatedSlugs: ['data-science', 'artificial-intelligence', 'backend-api-engineering'],
  },
  {
    slug: 'java',
    domain: 'Java Development',
    shortName: 'Java Development',
    category: 'Software & Web',
    path: '/internships/java',
    seoTitle: 'Java Development Virtual Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online Java Development internship. Practice OOP console systems, Java Collections, exception handling, JDBC database apps, and modular design.',
    overview:
      'Strengthen core software engineering fundamentals in Java through four structured weekly modules moving from OOP console ledgers to Collections, checked exceptions, JDBC database integration, and a modular final application.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Java OOP (Encapsulation, Inheritance & Interfaces)',
      'Java Collections Framework & Defensive Parsing',
      'Custom Checked Exceptions & Validation Logic',
      'JDBC Connectivity & Prepared Statements',
      'Modular Application Structure & Debugging',
    ],
    outcomes: [
      'Design a console-based ledger demonstrating solid object-oriented modeling.',
      'Extend software reliability using Java Collections and custom exception types.',
      'Implement secure CRUD workflows against a database via JDBC prepared statements.',
      'Package and present a clean, modular Java capstone application.',
    ],
    tools: ['Java JDK', 'OOP', 'Collections API', 'JDBC', 'SQL', 'GitHub'],
    relatedSlugs: ['full-stack-web-development', 'backend-api-engineering', 'c-cpp-systems-programming'],
  },
  {
    slug: 'ui-ux-design',
    domain: 'UI/UX Design',
    shortName: 'UI/UX Design',
    category: 'Design & Media',
    path: '/internships/ui-ux-design',
    seoTitle: 'UI/UX Design Virtual Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online UI/UX Design internship. Practice user research, wireframing, design systems, interactive Figma prototypes, and usability case studies.',
    overview:
      'Follow a complete product design workflow over 30 days: define personas and information architecture, craft wireframes and visual design tokens, prototype responsive flows in Figma, and publish a usability-tested case study.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'User Persona Mapping & Task Flow Architecture',
      'Low- & Mid-Fidelity Wireframing',
      'Design Systems, Typography & Spacing Tokens',
      'Interactive Figma Prototyping & Accessibility States',
      'Usability Testing Synthesis & Case Study Writing',
    ],
    outcomes: [
      'Produce structured user flows and site architecture diagrams for a digital product.',
      'Establish a cohesive typography, color, and spacing token system.',
      'Build an interactive high-fidelity Figma prototype covering key user journeys.',
      'Publish a polished UI/UX portfolio case study grounded in usability feedback.',
    ],
    tools: ['Figma', 'Wireframing', 'Design Tokens', 'Prototyping', 'UX Research'],
    relatedSlugs: ['graphic-design-brand-identity', 'web-development', 'frontend-react-typescript'],
  },
  {
    slug: 'artificial-intelligence',
    domain: 'AI & Machine Learning',
    shortName: 'AI & Machine Learning',
    category: 'Data & AI',
    path: '/internships/artificial-intelligence',
    seoTitle: 'AI & Machine Learning Virtual Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online AI & Machine Learning internship. Build Python EDA notebooks, scikit-learn models, neural networks, and a deployed ML inference app.',
    overview:
      'Move from exploratory data preparation to supervised modeling, neural networks, and interactive deployment across four practical weekly assignments designed for students entering applied AI engineering.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Data Cleaning & Exploration with NumPy and pandas',
      'Supervised ML Training & Cross-Validation (scikit-learn)',
      'Neural Network Modeling (TensorFlow / PyTorch)',
      'Model Evaluation Metrics & Error Analysis',
      'Interactive ML Inference Web App Deployment',
    ],
    outcomes: [
      'Prepare reproducible Python notebooks with clean data visualizations.',
      'Train, cross-validate, and evaluate classification or regression models.',
      'Implement and benchmark a structured neural network classification pipeline.',
      'Package a trained model into an accessible web inference demo.',
    ],
    tools: ['Python', 'NumPy', 'pandas', 'scikit-learn', 'TensorFlow / PyTorch', 'Jupyter'],
    relatedSlugs: ['data-science', 'python', 'data-analytics-business-intelligence'],
  },
  {
    slug: 'data-science',
    domain: 'Data Science',
    shortName: 'Data Science',
    category: 'Data & AI',
    path: '/internships/data-science',
    seoTitle: 'Data Science Virtual Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online Data Science internship. Practice EDA with pandas, statistical analysis, SQL data pipelines, and interactive analytics dashboards.',
    overview:
      'Develop practical data storytelling and analytical engineering skills by working through exploratory notebooks, hypothesis testing, relational SQL pipelines, and an interactive business analytics dashboard.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Exploratory Data Analysis (EDA) & Data Wrangling',
      'Descriptive & Inferential Statistics',
      'Relational Data Ingestion & Analytical SQL Queries',
      'Visual Storytelling & Dashboard Design',
      'Reproducible Analytical Reporting',
    ],
    outcomes: [
      'Publish a clean, reproducible EDA notebook analyzing a real-world dataset.',
      'Deliver a statistical evaluation report answering a concrete business question.',
      'Construct SQL pipelines that load, aggregate, and query structured records.',
      'Launch an interactive analytics dashboard ready for portfolio review.',
    ],
    tools: ['Python', 'pandas', 'SQL', 'Jupyter Notebooks', 'Data Visualization'],
    relatedSlugs: ['artificial-intelligence', 'data-analytics-business-intelligence', 'python'],
  },
  {
    slug: 'digital-marketing',
    domain: 'Digital Marketing',
    shortName: 'Digital Marketing',
    category: 'Business & Marketing',
    path: '/internships/digital-marketing',
    seoTitle: 'Digital Marketing Virtual Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online Digital Marketing internship. Build buyer personas, technical SEO audits, multi-channel campaign calendars, and KPI analytics reports.',
    overview:
      'Learn structured, evidence-based digital marketing across brand positioning, on-page and technical SEO auditing, multi-channel editorial planning, and measurable conversion analytics reporting.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Audience Research & Brand Positioning Pillars',
      'On-Page & Technical SEO Auditing',
      'Keyword Opportunity Mapping & Prioritization',
      'Multi-Channel Campaign & Editorial Planning',
      'Campaign Tracking & Executive KPI Reporting',
    ],
    outcomes: [
      'Create a structured audience research brief with clear messaging pillars.',
      'Deliver a prioritized technical and on-page SEO audit report.',
      'Plan a 4-week cross-channel campaign calendar for LinkedIn and Instagram.',
      'Compile a campaign KPI and conversion performance summary.',
    ],
    tools: ['SEO Audits', 'Google Analytics Concepts', 'Content Calendars', 'Spreadsheets'],
    relatedSlugs: ['content-writing-copywriting', 'business-development-sales-strategy', 'graphic-design-brand-identity'],
  },
  {
    slug: 'frontend-react-typescript',
    domain: 'Frontend Development (React & TypeScript)',
    shortName: 'Frontend (React & TypeScript)',
    category: 'Software & Web',
    path: '/internships/frontend-react-typescript',
    seoTitle: 'React & TypeScript Frontend Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online Frontend Development internship focused on React, TypeScript, Tailwind CSS, async state management, dashboards, and bundle optimization.',
    overview:
      'Sharpen modern frontend engineering standards with typed React component architectures, resilient async data views, interactive filtering dashboards, and production performance audits.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Typed React Component Architecture (TypeScript)',
      'Responsive Tailwind CSS & Accessible Semantics',
      'Client State Management & Async Error Recovery',
      'Interactive Search, Sorting & Chart Dashboards',
      'Bundle Performance Auditing & Production Deployment',
    ],
    outcomes: [
      'Build a reusable typed React UI library with semantic markup.',
      'Implement optimistic validation, loading skeletons, and clean error states.',
      'Create a multi-view filtering dashboard displaying structured visual metrics.',
      'Audit and deploy a production-ready React + TypeScript web application.',
    ],
    tools: ['React', 'TypeScript', 'Tailwind CSS', 'Vite', 'GitHub'],
    relatedSlugs: ['web-development', 'full-stack-web-development', 'ui-ux-design'],
  },
  {
    slug: 'backend-api-engineering',
    domain: 'Backend & API Engineering',
    shortName: 'Backend & API Engineering',
    category: 'Software & Web',
    path: '/internships/backend-api-engineering',
    seoTitle: 'Backend & API Engineering Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online Backend & API Engineering internship covering REST design, schema modeling, auth security, indexing, webhooks, and OpenAPI docs.',
    overview:
      'Design resilient server-side platforms through four engineering milestones: normalized database schemas and REST APIs, signed session security, transactional indexing and background hooks, and documented cloud deployment.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'RESTful API Design & Schema Normalization',
      'Authentication, Signed Tokens & RBAC Middleware',
      'Input Sanitization & Rate-Limiting Basics',
      'Database Indexing, Transactions & Webhooks',
      'OpenAPI Documentation & Endpoint Testing',
    ],
    outcomes: [
      'Deliver cleanly structured REST endpoints with proper validation and HTTP status codes.',
      'Secure APIs using signed authentication tokens and role-based access middleware.',
      'Optimize queries and implement reliable transactional or webhook workflows.',
      'Publish OpenAPI docs alongside automated endpoint verification tests.',
    ],
    tools: ['REST APIs', 'Node.js / Python', 'SQL / NoSQL', 'OpenAPI', 'GitHub'],
    relatedSlugs: ['full-stack-web-development', 'cloud-computing-devops', 'cyber-security'],
  },
  {
    slug: 'android-mobile-app-development',
    domain: 'Android & Mobile App Development',
    shortName: 'Android & Mobile Apps',
    category: 'Software & Web',
    path: '/internships/android-mobile-app-development',
    seoTitle: 'Android & Mobile App Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online Android & Mobile App Development internship. Build touch-first UI flows, offline persistence, REST API sync, and release-ready builds.',
    overview:
      'Develop practical mobile software from screen layout fundamentals and local persistence through authenticated REST API integration and release packaging tested across device sizes.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Touch-First Mobile Layouts & Navigation Stacks',
      'Local Storage & Offline State Persistence',
      'REST API Integration & Async Loading States',
      'Secure Session Handling in Mobile Clients',
      'Performance Polishing & Release Packaging',
    ],
    outcomes: [
      'Design responsive mobile screens with clean navigation ergonomics.',
      'Persist user state and preferences reliably across app restarts.',
      'Connect mobile interfaces to live cloud APIs with robust error feedback.',
      'Prepare a tested release build/APK and documented capstone repository.',
    ],
    tools: ['Android / Mobile SDK', 'REST APIs', 'Local Storage', 'GitHub'],
    relatedSlugs: ['web-development', 'frontend-react-typescript', 'ui-ux-design'],
  },
  {
    slug: 'c-cpp-systems-programming',
    domain: 'C / C++ & Systems Programming',
    shortName: 'C / C++ & Systems',
    category: 'Software & Web',
    path: '/internships/c-cpp-systems-programming',
    seoTitle: 'C / C++ Systems Programming Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online C / C++ & Systems Programming internship covering memory safety, data structures, algorithms, file I/O, multithreading, and benchmarks.',
    overview:
      'Deepen low-level computer science foundations through modular C/C++ utilities focused on pointer safety, custom data structures, concurrent file processing, and compiler-tested performance benchmarking.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Pointers, Dynamic Allocation & Memory Safety',
      'Custom Linked Lists, Trees, Hash Tables & Sorting',
      'Binary / CSV File I/O & CLI Utilities',
      'Multithreading & Concurrent Worker Basics',
      'Complexity Benchmarking & Compiler Testing',
    ],
    outcomes: [
      'Write leak-free modular C/C++ utilities managing dynamic memory cleanly.',
      'Implement and benchmark core data structures and algorithms from scratch.',
      'Build a multi-threaded CLI processor for structured file workloads.',
      'Document a systems mini-engine with tests and complexity analysis.',
    ],
    tools: ['C', 'C++', 'GCC / Clang', 'Make / CMake', 'GitHub'],
    relatedSlugs: ['java', 'embedded-systems-iot', 'backend-api-engineering'],
  },
  {
    slug: 'data-analytics-business-intelligence',
    domain: 'Data Analytics & Business Intelligence',
    shortName: 'Data Analytics & BI',
    category: 'Data & AI',
    path: '/internships/data-analytics-business-intelligence',
    seoTitle: 'Data Analytics & BI Virtual Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online Data Analytics & Business Intelligence internship covering SQL cleaning, KPI modeling, cohort analysis, and Power BI/Tableau dashboards.',
    overview:
      'Turn raw business tables into clear executive decisions across four weekly tasks: SQL and spreadsheet cleaning, KPI/cohort modeling, interactive BI dashboards, and stakeholder insight presentations.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Spreadsheet & Multi-Table SQL Data Cleaning',
      'Revenue, Retention & Operational KPI Modeling',
      'Cohort & Customer Segment Trend Analysis',
      'Power BI / Tableau Interactive Dashboarding',
      'Executive Insight Communication',
    ],
    outcomes: [
      'Clean and join multi-table business datasets using SQL and formulas.',
      'Model meaningful retention and operational KPIs across customer segments.',
      'Publish an interactive BI dashboard with intuitive drill-down filters.',
      'Present concise, data-backed recommendations for decision-makers.',
    ],
    tools: ['SQL', 'Excel / Google Sheets', 'Power BI / Tableau', 'Data Modeling'],
    relatedSlugs: ['data-science', 'finance-accounting-financial-analysis', 'artificial-intelligence'],
  },
  {
    slug: 'cloud-computing-devops',
    domain: 'Cloud Computing & DevOps',
    shortName: 'Cloud Computing & DevOps',
    category: 'Cloud & Security',
    path: '/internships/cloud-computing-devops',
    seoTitle: 'Cloud Computing & DevOps Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online Cloud Computing & DevOps internship covering Docker containers, GitHub Actions CI/CD, HTTPS/IAM hardening, and monitoring runbooks.',
    overview:
      'Practice modern software delivery workflows covering Linux server foundations, multi-stage Docker containerization, automated GitHub Actions CI/CD pipelines, least-privilege cloud security, and monitoring architecture briefs.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Linux Server Basics & Multi-Stage Dockerfiles',
      'CI/CD Automation with GitHub Actions',
      'Cloud Deployment, HTTPS & DNS Configuration',
      'Least-Privilege IAM & Secret Management',
      'Uptime Monitoring, Logging & Rollback Runbooks',
    ],
    outcomes: [
      'Package a reproducible web service inside a multi-stage Docker container.',
      'Automate linting, testing, and builds via GitHub Actions workflows.',
      'Deploy cloud services with HTTPS and clean IAM/secret separation.',
      'Produce an operations runbook covering monitoring and rollback strategy.',
    ],
    tools: ['Linux', 'Docker', 'GitHub Actions', 'Cloud IAM', 'DNS / TLS'],
    relatedSlugs: ['backend-api-engineering', 'cyber-security', 'full-stack-web-development'],
  },
  {
    slug: 'cyber-security',
    domain: 'Cybersecurity & Ethical Hacking',
    shortName: 'Cybersecurity & Ethical Hacking',
    category: 'Cloud & Security',
    path: '/internships/cyber-security',
    seoTitle: 'Cybersecurity & Ethical Hacking Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online Cybersecurity & Ethical Hacking internship covering threat modeling, OWASP Top 10 labs, hardening controls, and audit reporting.',
    overview:
      'Build defensive and analytical cybersecurity skills responsibly through networking threat models, OWASP Top 10 vulnerability lab analysis, secure HTTP/auth hardening, and executive remediation reporting.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Network Protocol Analysis & Threat Modeling',
      'OWASP Top 10 Vulnerability Assessment (Lab Scenarios)',
      'Secure HTTP Headers & Input Validation Controls',
      'Password Hashing & Audit Logging Practices',
      'Remediation Prioritization & Audit Reporting',
    ],
    outcomes: [
      'Author a structured attack-surface threat model for a web application.',
      'Document SQLi, XSS, CSRF, and access-control risks ethically in lab contexts.',
      'Apply defense-in-depth headers, validation, and logging standards.',
      'Deliver an executive vulnerability assessment and remediation plan.',
    ],
    tools: ['OWASP Framework', 'HTTP Security Headers', 'Networking Basics', 'Security Checklists'],
    relatedSlugs: ['cloud-computing-devops', 'backend-api-engineering', 'c-cpp-systems-programming'],
  },
  {
    slug: 'graphic-design-brand-identity',
    domain: 'Graphic Design & Brand Identity',
    shortName: 'Graphic Design & Branding',
    category: 'Design & Media',
    path: '/internships/graphic-design-brand-identity',
    seoTitle: 'Graphic Design & Brand Identity Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online Graphic Design & Brand Identity internship covering logo concepts, typography, campaign creatives, print collateral, and style guides.',
    overview:
      'Create a unified brand design portfolio progressing from discovery moodboards and logo concepts through multi-channel campaign creatives, print stationery/pitch decks, and a final brand guidelines book.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Visual Identity Discovery & Logo Conceptualization',
      'Typography Pairings & Cohesive Color Systems',
      'Social Media & Campaign Creative Adaptation',
      'Print Collateral & Corporate Presentation Design',
      'Brand Style Guide Documentation',
    ],
    outcomes: [
      'Build a logo and visual identity board grounded in brand strategy.',
      'Deliver coordinated creatives formatted for LinkedIn, Instagram, and banners.',
      'Design print-ready corporate collateral and a structured pitch deck template.',
      'Assemble a complete brand guidelines showcase ready for portfolio review.',
    ],
    tools: ['Figma / Canva / Design Suites', 'Typography Systems', 'Layout Grids'],
    relatedSlugs: ['ui-ux-design', 'video-editing-motion-graphics', 'digital-marketing'],
  },
  {
    slug: 'video-editing-motion-graphics',
    domain: 'Video Editing & Motion Graphics',
    shortName: 'Video Editing & Motion',
    category: 'Design & Media',
    path: '/internships/video-editing-motion-graphics',
    seoTitle: 'Video Editing & Motion Graphics Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online Video Editing & Motion Graphics internship covering storyboarding, pacing, color grading, sound design, kinetic titles, and showreels.',
    overview:
      'Practice modern digital storytelling across narrative pacing, audio leveling, LUT color grading, kinetic lower-third animations, and exporting a polished multi-platform promotional brand reel.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Storyboarding, Narrative Pacing & Cut Timing',
      'Color Grading & Consistent LUT Application',
      'Audio Leveling, Ducking & Sound Transitions',
      'Kinetic Typography & Brand Lower Thirds',
      'Multi-Platform Export Optimization (Reels / YouTube)',
    ],
    outcomes: [
      'Structure raw clips into an engaging narrative sequence with crisp pacing.',
      'Apply balanced color grading and clean audio ducking across scenes.',
      'Build reusable animated title intros and corporate lower thirds.',
      'Export a polished 60-second promotional showreel.',
    ],
    tools: ['Non-Linear Video Editors', 'Motion Graphics Templates', 'Audio Mixing'],
    relatedSlugs: ['graphic-design-brand-identity', 'content-writing-copywriting', 'digital-marketing'],
  },
  {
    slug: 'content-writing-copywriting',
    domain: 'Content Writing & Copywriting',
    shortName: 'Content Writing',
    category: 'Business & Marketing',
    path: '/internships/content-writing-copywriting',
    seoTitle: 'Content Writing & Copywriting Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online Content Writing & Copywriting internship covering brand voice guides, SEO long-form articles, conversion copy, and B2B case studies.',
    overview:
      'Refine editorial and persuasive writing craft through practical deliverables: a brand tone-of-voice guide, SEO-structured long-form articles, landing page and email nurture copy, and a published B2B case study portfolio.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Brand Tone-of-Voice & Persona Content Mapping',
      'SEO-Structured Long-Form Article Writing',
      'Landing Page Headlines & Conversion Messaging',
      'Onboarding Email Sequence Drafting',
      'B2B Case Study & Editorial Portfolio Curation',
    ],
    outcomes: [
      'Define consistent brand voice guidelines tailored to target readers.',
      'Author search-friendly articles with clear metadata and scannable hierarchy.',
      'Write persuasive hero copy and a 4-email client nurture sequence.',
      'Publish a polished B2B case study inside your writing portfolio.',
    ],
    tools: ['Docs / Notion', 'SEO Keyword Research', 'Readability Editing'],
    relatedSlugs: ['digital-marketing', 'business-development-sales-strategy', 'video-editing-motion-graphics'],
  },
  {
    slug: 'human-resources-talent-acquisition',
    domain: 'Human Resources (HR) & Talent Acquisition',
    shortName: 'HR & Talent Acquisition',
    category: 'Business & Marketing',
    path: '/internships/human-resources-talent-acquisition',
    seoTitle: 'HR & Talent Acquisition Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online HR & Talent Acquisition internship covering job scorecards, ATS screening, interview rubrics, 30-60-90 onboarding, and HR policy briefs.',
    overview:
      'Gain structured people-operations experience covering inclusive role scorecards, multi-channel candidate sourcing, standardized interview rubrics, remote onboarding plans, and a mini HR handbook.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Inclusive Job Descriptions & Role Scorecards',
      'Multi-Channel Candidate Sourcing Blueprints',
      'ATS Resume Screening & Behavioral Interview Rubrics',
      '30-60-90 Day Remote Employee Onboarding',
      'HR Policy Documentation & Hiring Funnel Analytics',
    ],
    outcomes: [
      'Draft clear role scorecards and sourcing blueprints for technical hiring.',
      'Standardize candidate evaluation using structured ATS and interview checklists.',
      'Design a practical 30-60-90 day employee onboarding and engagement plan.',
      'Compile a mini HR operations handbook and hiring funnel summary.',
    ],
    tools: ['Spreadsheets', 'ATS Workflow Concepts', 'Policy Templates', 'Docs'],
    relatedSlugs: ['project-management-operations', 'business-development-sales-strategy', 'content-writing-copywriting'],
  },
  {
    slug: 'finance-accounting-financial-analysis',
    domain: 'Finance, Accounting & Financial Analysis',
    shortName: 'Finance & Analysis',
    category: 'Business & Marketing',
    path: '/internships/finance-accounting-financial-analysis',
    seoTitle: 'Finance & Accounting Virtual Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online Finance, Accounting & Financial Analysis internship covering statement analysis, 12-month budgets, GST workflows, and valuation briefs.',
    overview:
      'Apply analytical finance principles across income statements, balance sheets, cash flow liquidity ratios, dynamic 12-month forecast budgets, GST/cost categorization, and a corporate financial health brief.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Income Statement, Balance Sheet & Cash Flow Analysis',
      'Liquidity, Solvency & Profitability Ratio Modeling',
      '12-Month Budgeting, Forecasting & Variance Models',
      'GST Invoicing Workflows & Unit-Economics Breakdown',
      'Executive Financial Health Reporting',
    ],
    outcomes: [
      'Evaluate liquidity and solvency across core corporate financial statements.',
      'Build a dynamic 12-month operating budget and revenue forecast spreadsheet.',
      'Structure clean GST invoicing categories and unit-economics margin sheets.',
      'Deliver a comprehensive company financial health report.',
    ],
    tools: ['Excel / Google Sheets', 'Financial Ratios', 'Budget Modeling'],
    relatedSlugs: ['data-analytics-business-intelligence', 'project-management-operations', 'business-development-sales-strategy'],
  },
  {
    slug: 'business-development-sales-strategy',
    domain: 'Business Development & Sales Strategy',
    shortName: 'Business Development & Sales',
    category: 'Business & Marketing',
    path: '/internships/business-development-sales-strategy',
    seoTitle: 'Business Development & Sales Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online Business Development & Sales Strategy internship covering ICP mapping, B2B outreach, pitch decks, CRM funnels, and 90-day GTM plans.',
    overview:
      'Build practical commercial execution skills through structured Ideal Customer Profile research, consultative outreach scripts, persuasive client proposal decks, and a CRM pipeline with a 90-day go-to-market plan.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Ideal Customer Profile (ICP) & Market Mapping',
      'B2B Prospect Research & Outreach Cadences',
      'Consultative Discovery Questions & Objection Handling',
      'Client Proposal & Pitch Deck Structuring',
      'CRM Funnel Tracking & 90-Day GTM Planning',
    ],
    outcomes: [
      'Compile a qualified B2B prospect sheet grounded in clear ICP criteria.',
      'Write personalized outreach sequences and discovery call scripts.',
      'Create a client pitch deck paired with objection-handling playbooks.',
      'Submit a CRM pipeline tracker and 90-day partnership execution plan.',
    ],
    tools: ['CRM Spreadsheets', 'Presentation Decks', 'Market Research'],
    relatedSlugs: ['digital-marketing', 'content-writing-copywriting', 'project-management-operations'],
  },
  {
    slug: 'project-management-operations',
    domain: 'Project Management & Operations',
    shortName: 'Project Management',
    category: 'Business & Marketing',
    path: '/internships/project-management-operations',
    seoTitle: 'Project Management & Operations Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online Project Management & Operations internship covering project charters, RACI, Agile sprints, Kanban boards, risk registers, and SOPs.',
    overview:
      'Master structured delivery coordination by building project charters and WBS milestones, Agile sprint backlogs and Kanban boards, operational SOPs and risk registers, and an executive Gantt delivery review.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Project Charters, WBS & RACI Stakeholder Matrices',
      'Agile User Stories, Acceptance Criteria & Sprints',
      'Kanban Flow & Release Scheduling',
      'Operational SOP Authoring & Risk Registers',
      'Executive Status Reports, Gantt Views & Retrospectives',
    ],
    outcomes: [
      'Translate business goals into clear milestones and RACI accountability charts.',
      'Manage realistic product sprints with testable user stories and backlogs.',
      'Document repeatable SOPs paired with proactive risk mitigation plans.',
      'Deliver an executive delivery review with timeline Gantt and retrospective.',
    ],
    tools: ['Kanban Boards', 'Gantt Charts', 'SOP Templates', 'RACI Matrices'],
    relatedSlugs: ['human-resources-talent-acquisition', 'business-development-sales-strategy', 'finance-accounting-financial-analysis'],
  },
  {
    slug: 'embedded-systems-iot',
    domain: 'Embedded Systems & IoT',
    shortName: 'Embedded Systems & IoT',
    category: 'Core Engineering',
    path: '/internships/embedded-systems-iot',
    seoTitle: 'Embedded Systems & IoT Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online Embedded Systems & IoT internship covering microcontroller sensors, UART/I2C/SPI protocols, MQTT cloud telemetry, and IoT prototypes.',
    overview:
      'Bridge firmware engineering and connected hardware concepts across GPIO/ADC sensor interfacing, serial communication protocols (UART, I2C, SPI), MQTT/HTTP cloud telemetry, and complete IoT prototype documentation.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Microcontroller GPIO, PWM, ADC & Sensor Interfacing',
      'UART, I2C & SPI Serial Communication Protocols',
      'Embedded C/C++ Telemetry Formatting',
      'IoT Cloud Connectivity (MQTT / HTTP Alerts)',
      'Circuit Documentation & Simulation Demos',
    ],
    outcomes: [
      'Design schematics and firmware logic for environmental sensor acquisition.',
      'Implement structured serial peripheral communication in C/C++.',
      'Stream simulated or hardware readings to a cloud dashboard with threshold alerts.',
      'Submit a documented smart IoT prototype with demo walkthrough.',
    ],
    tools: ['Embedded C/C++', 'MQTT / HTTP', 'Circuit Simulators', 'UART/I2C/SPI'],
    relatedSlugs: ['vlsi-electronics-design', 'c-cpp-systems-programming', 'cloud-computing-devops'],
  },
  {
    slug: 'vlsi-electronics-design',
    domain: 'VLSI & Electronics Design',
    shortName: 'VLSI & Electronics',
    category: 'Core Engineering',
    path: '/internships/vlsi-electronics-design',
    seoTitle: 'VLSI & Electronics Design Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online VLSI & Electronics Design internship covering Verilog/SystemVerilog RTL, FSM design, timing waveforms, verification, and synthesis.',
    overview:
      'Develop core digital hardware design skills over 30 days covering combinational and sequential RTL modeling, finite state machines, functional coverage verification, and a documented mini-processor or peripheral capstone.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Digital Logic & Verilog / SystemVerilog RTL Modeling',
      'Finite State Machine (FSM) Design & Simulation',
      'Waveform Analysis & Timing Constraint Checks',
      'Testbench Verification & Edge-Case Coverage',
      'RTL Synthesis Documentation',
    ],
    outcomes: [
      'Model clean combinational and sequential blocks with accompanying testbenches.',
      'Design and verify a multi-state FSM controller using simulation waveforms.',
      'Validate reset conditions, edge cases, and bus protocol behavior.',
      'Deliver a complete RTL capstone with waveforms and synthesis summary.',
    ],
    tools: ['Verilog / SystemVerilog', 'RTL Simulators', 'Waveform Viewers'],
    relatedSlugs: ['embedded-systems-iot', 'c-cpp-systems-programming', 'autocad-mechanical-design'],
  },
  {
    slug: 'autocad-mechanical-design',
    domain: 'AutoCAD & Mechanical Design',
    shortName: 'AutoCAD & Mechanical',
    category: 'Core Engineering',
    path: '/internships/autocad-mechanical-design',
    seoTitle: 'AutoCAD & Mechanical Design Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online AutoCAD & Mechanical Design internship covering 2D orthographic drafting, 3D parametric assemblies, tolerances, and blueprint packages.',
    overview:
      'Strengthen mechanical CAD execution through precision 2D multi-view drafting, parametric 3D assemblies with bills of materials, manufacturability and stress evaluation, and production-ready blueprint documentation.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Precision 2D Orthographic Drafting & Layer Standards',
      'Dimensioning, Tolerancing & Drawing Conventions',
      'Parametric 3D Part Modeling & Assemblies',
      'Exploded Views & Bill of Materials (BOM)',
      'Material Selection & Weight Optimization Analysis',
    ],
    outcomes: [
      'Produce properly dimensioned multi-view 2D mechanical engineering drawings.',
      'Build mated 3D assemblies complete with exploded BOM documentation.',
      'Assess manufacturability and stress concentration points on a designed part.',
      'Compile a clean PDF blueprint package and CAD deliverables.',
    ],
    tools: ['AutoCAD', '3D CAD Modeling', 'Engineering Blueprints', 'BOM Sheets'],
    relatedSlugs: ['civil-structural-cad-planning', 'vlsi-electronics-design', 'embedded-systems-iot'],
  },
  {
    slug: 'civil-structural-cad-planning',
    domain: 'Civil & Structural CAD Planning',
    shortName: 'Civil & Structural CAD',
    category: 'Core Engineering',
    path: '/internships/civil-structural-cad-planning',
    seoTitle: 'Civil & Structural CAD Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online Civil & Structural CAD Planning internship covering scaled floor plans, elevations, column grids, BOQ estimation, and drawing sets.',
    overview:
      'Apply architectural drafting and quantity estimation workflows across scaled floor plans, cross-sections and foundation column grids, structured Bill of Quantities (BOQ) spreadsheets, and complete construction drawing sets.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Scaled Floor Plans, Zoning & Site Circulation',
      'Elevations, Cross-Sections & Structural Column Grids',
      'Foundation Layout Annotations',
      'Quantity Takeoff & Bill of Quantities (BOQ)',
      'Construction PDF Drawing Package Assembly',
    ],
    outcomes: [
      'Draft annotated residential or commercial floor plans to scale.',
      'Prepare coordinated elevations, sections, and structural foundation grids.',
      'Produce an accurate material estimation workbook and BOQ from CAD drawings.',
      'Deliver a complete construction drawing PDF set for engineering review.',
    ],
    tools: ['AutoCAD', 'Architectural Drafting', 'Excel BOQ Estimation'],
    relatedSlugs: ['autocad-mechanical-design', 'project-management-operations', 'data-analytics-business-intelligence'],
  },
  {
    slug: 'bioinformatics-healthcare-analytics',
    domain: 'Bioinformatics & Healthcare Analytics',
    shortName: 'Bioinformatics & Health',
    category: 'Life Sciences',
    path: '/internships/bioinformatics-healthcare-analytics',
    seoTitle: 'Bioinformatics & Healthcare Analytics Internship | Codex',
    metaDescription:
      'Free-to-register 30-day online Bioinformatics & Healthcare Analytics internship covering NCBI/UniProt queries, clinical data cleaning, plots, and reproducible notebooks.',
    overview:
      'Combine computational analysis with biological and healthcare datasets across public genomic database exploration, anonymized clinical data cleaning in Python/R, outcome visualization, and reproducible scientific summaries.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Public Biological Database Querying (NCBI / UniProt)',
      'Anonymized Healthcare & Biomarker Data Cleaning',
      'Statistical Pattern Analysis with Python / R',
      'Clinical Outcome & Expression Visualization',
      'Reproducible Scientific Reporting',
    ],
    outcomes: [
      'Document structured queries across public genomic and protein repositories.',
      'Clean and explore anonymized clinical or biomarker datasets reproducibly.',
      'Create informative visualizations highlighting correlations and outcome trends.',
      'Publish a structured research summary notebook ready for academic portfolios.',
    ],
    tools: ['NCBI / UniProt', 'Python / R', 'Jupyter Notebooks', 'Data Visualization'],
    relatedSlugs: ['clinical-research-medical-documentation', 'data-science', 'artificial-intelligence'],
  },
  {
    slug: 'clinical-research-medical-documentation',
    domain: 'Clinical Research & Medical Documentation',
    shortName: 'Clinical Research & Docs',
    category: 'Life Sciences',
    path: '/internships/clinical-research-medical-documentation',
    seoTitle: 'Clinical Research Virtual Internship | Codex Solutions',
    metaDescription:
      'Free-to-register 30-day online Clinical Research & Medical Documentation internship covering ICH-GCP standards, CRF design, pharmacovigilance, and study dossiers.',
    overview:
      'Build foundational regulatory and clinical documentation literacy across clinical trial phases and ICH-GCP ethics, study protocol and Case Report Form (CRF) design, pharmacovigilance safety workflows, and mock trial dossiers.',
    eligibility: DEFAULT_ELIGIBILITY,
    skills: [
      'Clinical Trial Phases & ICH-GCP Compliance Standards',
      'Eligibility Checklists & Informed Consent Outlines',
      'Case Report Form (CRF) Template Structuring',
      'Pharmacovigilance & Adverse Event Logging Basics',
      'Medical Privacy, Coding & Literature Review Dossiers',
    ],
    outcomes: [
      'Summarize core ethical and regulatory guidelines for clinical trials.',
      'Draft structured mock protocols, consent outlines, and CRF templates.',
      'Document clear adverse event logging and data privacy procedures.',
      'Compile a polished clinical research review and documentation dossier.',
    ],
    tools: ['ICH-GCP Guidelines', 'CRF Templates', 'Scientific Literature Review', 'Docs'],
    relatedSlugs: ['bioinformatics-healthcare-analytics', 'content-writing-copywriting', 'data-analytics-business-intelligence'],
  },
];

export const INTERNSHIP_TRACK_BY_SLUG: Record<string, InternshipTrackSpec> =
  Object.fromEntries(INTERNSHIP_TRACKS.map((t) => [t.slug, t]));

export const INTERNSHIP_TRACK_BY_DOMAIN: Record<string, InternshipTrackSpec> =
  Object.fromEntries(INTERNSHIP_TRACKS.map((t) => [t.domain, t]));

export function getInternshipTrackBySlug(
  slug?: string | null
): InternshipTrackSpec | undefined {
  if (!slug) return undefined;
  return INTERNSHIP_TRACK_BY_SLUG[slug.trim().toLowerCase()];
}

export function getInternshipTrackModules(track: InternshipTrackSpec): ModuleBlueprint[] {
  return getModulesForDomain(track.domain);
}

export function getInternshipTrackFaqs(
  track: InternshipTrackSpec,
  certificateFeeInr: number = CODEX_ENTERPRISE.defaultCertificateFeeInr
): TrackFaqItem[] {
  return [
    {
      question: `Is the ${track.shortName} internship free to register?`,
      answer: `Yes. Registration, Offer Letter PDF generation, access to all 5 guided ${track.shortName} modules, and project link submissions inside your Student Portal are 100% free with no upfront charge.`,
    },
    {
      question: `How long is the ${track.shortName} virtual internship?`,
      answer: `The program runs for 30 days (1 Month) in a flexible, self-paced online format. It includes 1 onboarding prerequisite followed by 4 weekly hands-on project assignments.`,
    },
    {
      question: `What certificate fee applies after completing ${track.shortName}?`,
      answer: `Once all 5 modules are submitted and approved in your Student Portal, requesting the official QR-verifiable A4 Completion Certificate is completely optional. If you choose to unlock it, a one-time ₹${certificateFeeInr} processing fee applies via Razorpay.`,
    },
    {
      question: `Who is eligible for the ${track.shortName} internship track?`,
      answer: `Students from relevant undergraduate, postgraduate, or diploma programs, as well as fresh graduates and self-learners with internet access, can enroll. No prior industry work experience is required.`,
    },
    {
      question: `Is this ${track.shortName} internship paid or unpaid?`,
      answer: `This is an educational, self-paced, unpaid skill-development virtual internship focused on guided project deliverables and verifiable portfolio experience. No stipend is offered.`,
    },
    {
      question: `How can employers or colleges verify my ${track.shortName} certificate?`,
      answer: `Every issued certificate carries a unique Certificate ID and QR code linked directly to our public verification registry at ${CODEX_ENTERPRISE.officialUrl}/verify-certificate.`,
    },
  ];
}
