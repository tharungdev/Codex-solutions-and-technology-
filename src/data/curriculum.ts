import type { InternshipDomain } from '../types';

export const CODEX_ENTERPRISE = {
  brand: 'CODEX SOLUTIONS AND TECHNOLOGIES',
  shortBrand: 'Codex Solutions',
  legalName: 'CODEX SKILLS & TECHNOLOGIES',
  udyamNumber: 'UDYAM-TN-08-0155390',
  registeredOn: '03/12/2026',
  enterpriseType: 'Micro Enterprise',
  majorActivity: 'Services',
  signatory: 'THARUN G',
  signatoryTitle: 'Founder & CEO',
  phone: '+91 97900 32690',
  website: 'www.codexsolutions.tech',
  email: 'info@codexsolutions.tech',
  address: 'No. 65, Gandhi Street, Kanchipuram, Tamil Nadu – 600096, India.',
  adminEmail: 'gtharun525@gmail.com',
  defaultCertificateFeeInr: 100,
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
    title: 'Website Development',
    description:
      'Responsive business websites and editorial landing pages engineered for clarity, speed, and conversion.',
    deliverables: 'SEO Architecture · Responsive UI · Core Web Vitals',
  },
  {
    number: '02.',
    title: 'Web Applications',
    description:
      'Interactive web platforms, operational dashboards, and role-based workflow portals built on modern React.',
    deliverables: 'React SPAs · Role-Based Access · Real-Time Sync',
  },
  {
    number: '03.',
    title: 'Custom Software',
    description:
      'Purpose-built software systems tailored around internal team workflows, reporting pipelines, and automation.',
    deliverables: 'API Integrations · Domain Logic · Audit Trails',
  },
  {
    number: '04.',
    title: 'Mobile Applications',
    description:
      'Mobile-first product experiences and cross-platform interfaces crafted for reliable field and student usage.',
    deliverables: 'Touch Ergonomics · Offline Resilience · Fast Boot',
  },
  {
    number: '05.',
    title: 'UI/UX Design',
    description:
      'Structured user journeys, clean design systems, and crisp typography built before a single line ships.',
    deliverables: 'Design Systems · Prototyping · Accessibility',
  },
  {
    number: '06.',
    title: 'Cloud & Database',
    description:
      'Cloud-connected backends, Firebase security rule hardening, authentication workflows, and managed data.',
    deliverables: 'Firebase Auth · Firestore Rules · Cloud Storage',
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
    'for successfully completing the Full Stack Web Development Virtual Internship at Codex Solutions and Technologies, designing responsive frontend interfaces, RESTful backend APIs, and database-driven web applications.',
  'Web Development':
    'for successfully completing the Web Development Virtual Internship at Codex Solutions and Technologies, building accessible, responsive interfaces, interactive client experiences, and production-ready web deployments.',
  'Python Programming':
    'for successfully completing the Python Programming Virtual Internship at Codex Solutions and Technologies, implementing modular object-oriented software, data handling utilities, and database-integrated Python applications.',
  'Java Development':
    'for successfully completing the Java Development Virtual Internship at Codex Solutions and Technologies, building structured object-oriented systems, collections-driven logic, and JDBC database integrations.',
  'AI & Machine Learning':
    'for successfully completing the AI & Machine Learning Virtual Internship at Codex Solutions and Technologies, executing data preprocessing pipelines, supervised predictive modeling, neural workflows, and inference deployments.',
  'Data Science':
    'for successfully completing the Data Science Virtual Internship at Codex Solutions and Technologies, conducting exploratory data analysis, statistical modeling, SQL pipelines, and interactive analytics dashboards.',
  'Digital Marketing':
    'for successfully completing the Digital Marketing Virtual Internship at Codex Solutions and Technologies, executing audience research, technical SEO audits, campaign planning, and conversion analytics.',
};

export function getCertificateDomainWording(domain: string): string {
  if (DOMAIN_CERT_WORDING[domain]) {
    return DOMAIN_CERT_WORDING[domain];
  }
  return `for successfully completing the ${domain} Virtual Internship at Codex Solutions and Technologies, delivering structured weekly practical assignments and capstone project milestones with technical discipline.`;
}
