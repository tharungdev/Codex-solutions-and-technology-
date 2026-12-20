// server/apiApp.ts
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

// firebase-applet-config.json
var firebase_applet_config_default = {
  projectId: "codex-solutions-live",
  appId: "1:959318222229:web:1f5afa0e6147698c24429c",
  apiKey: "AIzaSyC0IqKiYee6bSc6umd-I0J3QAATJeHWEWY",
  authDomain: "codex-solutions-live.firebaseapp.com",
  firestoreDatabaseId: "(default)",
  storageBucket: "codex-solutions-live.firebasestorage.app",
  messagingSenderId: "959318222229",
  measurementId: "G-CZ1FKC6LXH",
  oAuthClientId: "",
  recaptchaSiteKey: ""
};

// src/data/curriculum.ts
var CODEX_ENTERPRISE = {
  brand: "CODEX SOLUTIONS AND TECHNOLOGIES",
  shortBrand: "Codex Solutions",
  legalName: "CODEX SKILLS & TECHNOLOGIES",
  tagline: "Technology \u2022 Innovation \u2022 Skills",
  udyamNumber: "UDYAM-TN-08-0155390",
  registeredOn: "03/12/2026",
  enterpriseType: "Micro Enterprise",
  majorActivity: "Services",
  signatory: "THARUN G",
  signatoryTitle: "Founder & CEO",
  phone: "+91 97900 32690",
  website: "codexskillsandtechnologies.in",
  officialUrl: "https://codexskillsandtechnologies.in",
  linkedinUrl: "https://www.linkedin.com/in/codex-skills-16052a455",
  email: "info@codexskillsandtechnologies.in",
  address: "No. 65, Gandhi Street, Kanchipuram, Tamil Nadu \u2013 600096, India.",
  adminEmail: "gtharun525@gmail.com",
  defaultCertificateFeeInr: 100
};
var LEGACY_COMPANY_EMAILS = /* @__PURE__ */ new Set([
  "info@codexsolutions.tech",
  "codexskills.official@gmail.com"
]);
function normalizeCompanyEmail(value) {
  const cleaned = typeof value === "string" ? value.trim() : "";
  if (!cleaned || LEGACY_COMPANY_EMAILS.has(cleaned.toLowerCase())) {
    return CODEX_ENTERPRISE.email;
  }
  return cleaned;
}
var PREREQUISITE_MODULE = {
  order: 1,
  kind: "Prerequisite",
  title: "Share Offer Letter & Onboarding Post",
  description: "Download your official Codex Solutions Offer Letter PDF, share an announcement post on LinkedIn or portfolio, and submit any public post or profile link."
};
var TRACK_MODULES = {
  "Full Stack Web Development": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Personal Portfolio Website",
      description: "Build a responsive portfolio using semantic HTML, CSS, and JavaScript. Submit your project or deployment link."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 Student Registration & Management App (React)",
      description: "Build a React application supporting registration, live search filtering, editing, deletion, and form validation."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Student Management REST API",
      description: "Develop RESTful endpoints with Node.js and Express backed by database persistence and input validation."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Full Stack Student Management System",
      description: "Integrate your React frontend and REST backend end-to-end, verify CRUD flows, and submit your final project link."
    }
  ],
  "Web Development": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Responsive Landing Page",
      description: "Build a responsive multi-section landing page with clean HTML/CSS layout systems and submit your link."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 Interactive Business Website",
      description: "Add interactive DOM components, accessible mobile navigation, and validated contact forms."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Dynamic API Web Experience",
      description: "Fetch and render structured data from a public REST API with graceful loading states and error handling."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Deployed Multi-Page Website",
      description: "Deploy a multi-page production website with responsive navigation and validated forms, then submit the link."
    }
  ],
  "Python Programming": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Python Fundamentals Expense Tracker",
      description: "Build a command-line expense tracker using functions, structured persistence, and category summaries."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 Data Structures & OOP Inventory System",
      description: "Model an inventory manager with Python classes, collections, custom exceptions, and input validation."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Database-Backed Python Application",
      description: "Connect your Python application to a structured database and implement parameterized CRUD flows."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Capstone Python Application",
      description: "Deliver a documented CLI or web-based Python application and submit your project link."
    }
  ],
  "Java Development": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Java OOP Console Project",
      description: "Build a console-based ledger using Java classes, inheritance, encapsulation, and interfaces."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 Collections & Exception Handling",
      description: "Extend your system using Java Collections, custom checked exceptions, and defensive parsing."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Java JDBC Database Application",
      description: "Connect your Java application to a database via JDBC with prepared statements and CRUD operations."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Final Java Application",
      description: "Ship a complete Java application with clean modular structure and submit your project link."
    }
  ],
  "UI/UX Design": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 User Research & Information Architecture",
      description: "Conduct user persona mapping, task flows, and site architecture diagrams for a digital product."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 Wireframing & Design System Foundations",
      description: "Create low- and mid-fidelity wireframes with consistent typography, color tokens, and spacing scales."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Interactive High-Fidelity Prototype",
      description: "Design responsive interactive prototypes in Figma covering core user journeys and accessibility states."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Usability Testing & Case Study Delivery",
      description: "Synthesize usability test feedback, refine the interface, and submit your published portfolio case study link."
    }
  ],
  "AI & Machine Learning": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Data Analysis with Python",
      description: "Clean and explore a dataset using NumPy and pandas with analytical visualizations."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 Supervised Machine Learning Model",
      description: "Train, cross-validate, and evaluate a classification or regression model with scikit-learn."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Neural Network Classification Project",
      description: "Build and evaluate a neural network with TensorFlow or PyTorch for structured prediction."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Deployed ML Inference App",
      description: "Package your trained model into an interactive web interface and submit your link."
    }
  ],
  "Data Science": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Exploratory Data Analysis Notebook",
      description: "Perform structured EDA on a real-world dataset with pandas and publish reproducible insights."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 Statistical Hypothesis & Business Report",
      description: "Apply descriptive and inferential statistics to evaluate a business question and summarize findings."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Automated Data Pipeline & SQL",
      description: "Ingest cleaned records into relational tables and write analytical queries with aggregations."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Interactive Analytics Dashboard",
      description: "Publish an interactive analytics dashboard and submit your project link."
    }
  ],
  "Digital Marketing": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Brand Positioning & Audience Research",
      description: "Define buyer personas, messaging pillars, and competitive positioning in a research brief."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 Technical & On-Page SEO Audit",
      description: "Conduct a complete on-page SEO and keyword opportunity audit with prioritized recommendations."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Multi-Channel Social Campaign Plan",
      description: "Design a 4-week editorial calendar and campaign strategy across LinkedIn and Instagram."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Analytics & Conversion Performance Report",
      description: "Configure campaign tracking and compile an executive KPI summary report, then submit the link."
    }
  ],
  "Frontend Development (React & TypeScript)": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 TypeScript Component Architecture",
      description: "Build a reusable typed React UI library with semantic accessibility and responsive Tailwind layouts."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 State Management & Async Data Views",
      description: "Implement complex client state, optimistic form validation, loading skeletons, and error recovery."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Interactive Dashboard & Filtering",
      description: "Create a multi-view frontend dashboard featuring real-time search, sorting, and chart visualizations."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Production Optimization & Deployment",
      description: "Audit bundle performance, Lighthouse scores, and deploy your live React TypeScript application."
    }
  ],
  "Backend & API Engineering": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 RESTful API Design & Schema Modeling",
      description: "Design normalized database models and clean REST endpoints with request validation and error codes."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 Authentication & Role-Based Security",
      description: "Implement signed JWT/session tokens, rate limiting, input sanitization, and access control middleware."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Database Indexing & Background Jobs",
      description: "Optimize slow queries, build transactional writes, and add webhook or scheduled automation handlers."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 API Documentation & Cloud Rollout",
      description: "Publish OpenAPI documentation, automated endpoint tests, and deploy your backend service cleanly."
    }
  ],
  "Android & Mobile App Development": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Mobile UI Layouts & Navigation Flows",
      description: "Build responsive touch-first screens with clean navigation stacks and adaptive mobile ergonomics."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 Local Storage & Offline Persistence",
      description: "Implement structured local storage, user preferences, and seamless state persistence across app restarts."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 REST API Integration & Authentication",
      description: "Connect your mobile app to live cloud APIs with real-time loading states and secure session handling."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Release Packaging & Capstone Demo",
      description: "Polish performance, test across screen sizes, prepare an APK/release build, and submit your repository."
    }
  ],
  "C / C++ & Systems Programming": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Memory Management & Pointers",
      description: "Implement clean modular C/C++ utilities demonstrating pointers, dynamic allocation, and leak-free safety."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 Core Data Structures & Algorithms",
      description: "Build custom linked lists, trees, hash tables, and benchmarked sorting/searching routines from scratch."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 File I/O, Multithreading & CLI Tools",
      description: "Develop a high-speed command-line processor handling binary/CSV files and concurrent worker threads."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Systems Capstone & Performance Report",
      description: "Deliver a documented C/C++ mini-engine or utility with compiler tests and complexity benchmarks."
    }
  ],
  "Data Analytics & Business Intelligence": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Spreadsheet & SQL Data Cleaning",
      description: "Clean, normalize, and join raw multi-table business datasets using SQL queries and structured formulas."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 KPI Modeling & Cohort Analysis",
      description: "Define revenue, retention, and operational KPIs to uncover trends across customer segments."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Interactive BI Dashboard (Power BI / Tableau)",
      description: "Design an executive interactive dashboard with drill-down filters and clear visual hierarchy."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Executive Insight Presentation",
      description: "Translate analytical findings into actionable business recommendations and submit your dashboard link."
    }
  ],
  "Cloud Computing & DevOps": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Linux Server & Container Fundamentals",
      description: "Package a web service using Dockerfiles, environment variables, and reproducible multi-stage builds."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 CI/CD Automated Pipelines",
      description: "Configure automated linting, test execution, and build workflows using GitHub Actions."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Cloud Deployment, DNS & IAM Hardening",
      description: "Deploy services with HTTPS, least-privilege IAM policies, and secure secret management."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Monitoring, Logging & Architecture Brief",
      description: "Document uptime monitoring, rollback runbooks, and submit your deployed cloud infrastructure repo."
    }
  ],
  "Cybersecurity & Ethical Hacking": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Networking, Reconnaissance & Threat Modeling",
      description: "Analyze network protocols, attack surfaces, and create a structured threat model for a web application."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 OWASP Top 10 Vulnerability Assessment",
      description: "Identify and document SQL injection, XSS, CSRF, and broken access control flaws in lab scenarios."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Security Hardening & Defense Controls",
      description: "Implement secure HTTP headers, input validation, password hashing, and audit logging best practices."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Penetration Audit & Remediation Report",
      description: "Compile a professional executive vulnerability assessment and remediation plan for final submission."
    }
  ],
  "Graphic Design & Brand Identity": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Brand Discovery, Typography & Color Systems",
      description: "Craft a cohesive visual identity board including logo concepts, typography pairings, and color palettes."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 Social Media & Marketing Campaign Creatives",
      description: "Design a unified multi-format creative suite for Instagram, LinkedIn, banners, and promotional posters."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Print Collateral & Presentation Deck",
      description: "Create print-ready brochures, corporate stationery, and a clean executive pitch deck template."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Complete Brand Guidelines Book",
      description: "Assemble your final brand style guide and Behance/Drive portfolio showcase for review."
    }
  ],
  "Video Editing & Motion Graphics": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Storyboarding, Pacing & Narrative Cuts",
      description: "Structure raw footage into a tight narrative edit with rhythmic pacing and clean audio leveling."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 Color Grading & Sound Design",
      description: "Apply consistent LUT color grading, subtle background score ducking, and crisp sound transitions."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Kinetic Typography & Brand Lower Thirds",
      description: "Animate clean title intros, motion callouts, and reusable lower-third templates for corporate video."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Promotional Brand Reel Capstone",
      description: "Export a polished 60-second promotional showreel optimized for YouTube, LinkedIn, and Reels."
    }
  ],
  "Content Writing & Copywriting": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Brand Voice & Audience Research",
      description: "Build a brand tone-of-voice guide and outline high-intent topics tailored to target reader personas."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 SEO Long-Form Article Production",
      description: "Write structured, search-optimized articles with compelling headlines, metadata, and clean readability."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Conversion Copywriting & Email Sequences",
      description: "Draft landing page hero copy, value propositions, and a 4-email client onboarding nurture sequence."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Editorial Portfolio & Case Study",
      description: "Publish a polished B2B case study and compile your writing portfolio link for final assessment."
    }
  ],
  "Human Resources (HR) & Talent Acquisition": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Job Descriptions & Sourcing Blueprint",
      description: "Draft structured role scorecards, inclusive job descriptions, and multi-channel candidate sourcing plans."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 Resume Screening & Interview Rubrics",
      description: "Create ATS screening checklists and standardized behavioral interview evaluation templates."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Employee Onboarding & Engagement Plan",
      description: "Design a 30-60-90 day new-hire onboarding checklist and remote employee engagement framework."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 HR Policy Handbook & Recruitment Report",
      description: "Compile a mini HR operations handbook and hiring funnel analytics report for capstone submission."
    }
  ],
  "Finance, Accounting & Financial Analysis": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Financial Statements & Ratio Analysis",
      description: "Analyze income statements, balance sheets, and cash flow statements to evaluate liquidity and solvency."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 Budgeting, Forecasting & Variance Models",
      description: "Build a dynamic 12-month operating budget and revenue forecast model in Excel or Google Sheets."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Tax Compliance, GST & Cost Control",
      description: "Prepare structured invoicing workflows, expense categorization, and unit-economics margin breakdowns."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Corporate Valuation & Executive Brief",
      description: "Submit a comprehensive company financial health report with clear investment or management takeaways."
    }
  ],
  "Business Development & Sales Strategy": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Ideal Customer Profile & Market Mapping",
      description: "Define target industries, decision-maker personas, and a qualified B2B prospect research sheet."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 Outreach Playbook & Discovery Scripts",
      description: "Craft personalized cold outreach sequences, follow-up cadences, and consultative discovery questions."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Proposal Deck & Objection Handling",
      description: "Build a persuasive client pitch deck alongside structured responses to common commercial objections."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Sales Pipeline & Go-To-Market Plan",
      description: "Design a CRM funnel tracker and submit a complete 90-day growth & partnership execution plan."
    }
  ],
  "Project Management & Operations": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Project Charter & Work Breakdown Structure",
      description: "Translate business goals into clear milestones, deliverables, stakeholder roles, and RACI matrices."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 Agile Sprint Planning & Kanban Boards",
      description: "Author user stories, acceptance criteria, sprint backlogs, and release schedules for a real product."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Risk Register & Process SOPs",
      description: "Document operational Standard Operating Procedures (SOPs) and proactive risk mitigation matrices."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Executive Delivery Review Capstone",
      description: "Compile a complete project status report, timeline Gantt chart, and retrospective presentation."
    }
  ],
  "Embedded Systems & IoT": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Microcontroller & Sensor Interfacing",
      description: "Design circuit schematics and firmware logic for GPIO, PWM, ADC, and environmental sensor acquisition."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 Communication Protocols (UART, I2C, SPI)",
      description: "Implement reliable serial peripheral communication and structured telemetry formatting in C/C++."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 IoT Cloud Connectivity (MQTT / HTTP)",
      description: "Stream simulated or hardware sensor readings to a cloud dashboard with threshold alert triggers."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Smart IoT Prototype Documentation",
      description: "Submit complete circuit diagrams, firmware source code, and a working simulation/hardware demo video."
    }
  ],
  "VLSI & Electronics Design": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Digital Logic & RTL Design Foundations",
      description: "Model combinational and sequential logic blocks cleanly in Verilog/SystemVerilog with testbenches."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 Finite State Machines & Timing Analysis",
      description: "Design and verify a multi-state FSM controller with waveform simulation and timing constraint checks."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Verification & Functional Coverage",
      description: "Build structured test scenarios to validate edge cases, reset behavior, and bus protocol integrity."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Mini-Processor / Peripheral RTL Capstone",
      description: "Deliver your complete RTL codebase, waveform plots, and synthesis summary report for evaluation."
    }
  ],
  "AutoCAD & Mechanical Design": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Precision 2D Orthographic Drafting",
      description: "Produce dimensioned multi-view engineering drawings adhering to standard tolerance and layer conventions."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 3D Part Modeling & Mechanical Assemblies",
      description: "Construct parametric 3D mechanical components, mated assemblies, and exploded bill-of-materials views."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Material Selection & Design Optimization",
      description: "Evaluate manufacturability, stress concentration points, and weight optimization for a mechanical part."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Production Drawing Package Capstone",
      description: "Submit PDF engineering blueprints, CAD files, and rendered isometric documentation of your assembly."
    }
  ],
  "Civil & Structural CAD Planning": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Architectural Floor Plan & Site Layout",
      description: "Draft a scaled residential or commercial floor plan with zoning, circulation, and standard annotations."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 Elevations, Sections & Structural Grid",
      description: "Create front/side elevations, cross-sections, column grids, and foundation layout drawings."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Quantity Estimation & Material BOQ",
      description: "Prepare an organized Bill of Quantities (BOQ) and material estimation sheet from your CAD drawings."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Complete Construction Drawing Set",
      description: "Compile a clean PDF drawing package and estimation workbook for final engineering review."
    }
  ],
  "Bioinformatics & Healthcare Analytics": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Biological Databases & Sequence Exploration",
      description: "Navigate public genomic/clinical datasets (NCBI, UniProt) and document structured sequence queries."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 Healthcare Data Cleaning & Exploratory Analysis",
      description: "Process anonymized clinical or biomarker datasets using Python/R to identify statistical patterns."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Predictive Health Visualization & Reporting",
      description: "Build clear visual plots of patient outcome trends, disease correlations, or expression clusters."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Research Summary & Reproducible Notebook",
      description: "Submit your reproducible analysis notebook and structured scientific summary report."
    }
  ],
  "Clinical Research & Medical Documentation": [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: "Week 1 \u2014 Clinical Trial Phases & GCP Standards",
      description: "Summarize ICH-GCP guidelines, ethical review protocols, and clinical trial phase documentation."
    },
    {
      order: 3,
      kind: "Module 02",
      title: "Week 2 \u2014 Protocol Design & Case Report Forms (CRF)",
      description: "Draft a mock study eligibility checklist, informed consent outline, and structured CRF template."
    },
    {
      order: 4,
      kind: "Module 03",
      title: "Week 3 \u2014 Pharmacovigilance & Adverse Event Logging",
      description: "Document safety reporting workflows, data privacy compliance, and accurate medical coding practices."
    },
    {
      order: 5,
      kind: "Module 04",
      title: "Week 4 \u2014 Clinical Study Dossier Capstone",
      description: "Submit a polished clinical research literature review and mock trial documentation dossier."
    }
  ]
};
function getModulesForDomain(domain) {
  if (TRACK_MODULES[domain]) {
    return TRACK_MODULES[domain];
  }
  return [
    PREREQUISITE_MODULE,
    {
      order: 2,
      kind: "Module 01",
      title: `Week 1 \u2014 ${domain} Foundations`,
      description: `Establish core environment setup, architecture, and practical exercises for ${domain}.`
    },
    {
      order: 3,
      kind: "Module 02",
      title: `Week 2 \u2014 ${domain} Core Implementation`,
      description: `Develop intermediate components and applied workflows in ${domain}.`
    },
    {
      order: 4,
      kind: "Module 03",
      title: `Week 3 \u2014 ${domain} Integration Task`,
      description: `Integrate real-world data, testing, and documentation for your ${domain} solution.`
    },
    {
      order: 5,
      kind: "Module 04",
      title: `Week 4 \u2014 ${domain} Capstone Project`,
      description: `Submit the final deliverable link for your ${domain} virtual internship.`
    }
  ];
}
function normalizeCertificateId(rawId) {
  const cleaned = (rawId || "").trim().replace(/\s+/g, "");
  if (!cleaned) return "";
  const upper = cleaned.toUpperCase();
  if (/^CODEX[-_]INT[-_]/i.test(upper)) {
    return upper.replace(/_/g, "-");
  }
  if (/^CDX[\/_-]CERT[\/_-]/i.test(upper)) {
    return upper.replace(/^CDX[\/_-]CERT[\/_-]/i, "CDX/CERT/").replace(/_/g, "/");
  }
  return upper;
}
function parseInternshipDate(input) {
  if (!input) return null;
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return null;
    return new Date(Date.UTC(input.getFullYear(), input.getMonth(), input.getDate()));
  }
  if (typeof input === "object") {
    if (typeof input.toDate === "function") {
      const dt = input.toDate();
      if (!Number.isNaN(dt.getTime())) {
        return new Date(Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate()));
      }
    }
    if (typeof input.seconds === "number") {
      const dt = new Date(input.seconds * 1e3);
      if (!Number.isNaN(dt.getTime())) {
        return new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()));
      }
    }
    return null;
  }
  const trimmed = String(input).trim();
  if (!trimmed) return null;
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return new Date(Date.UTC(year, month - 1, day));
    }
  }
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
function formatUtcDateIso(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function formatInternshipDateDisplay(input) {
  const parsed = parseInternshipDate(input);
  if (!parsed) {
    const now = /* @__PURE__ */ new Date();
    const d2 = String(now.getDate()).padStart(2, "0");
    const m2 = String(now.getMonth() + 1).padStart(2, "0");
    const y2 = now.getFullYear();
    return `${d2}/${m2}/${y2}`;
  }
  const d = String(parsed.getUTCDate()).padStart(2, "0");
  const m = String(parsed.getUTCMonth() + 1).padStart(2, "0");
  const y = parsed.getUTCFullYear();
  return `${d}/${m}/${y}`;
}
function computeInclusive30DayPeriod(startInput) {
  const parsedStart = parseInternshipDate(startInput) || (() => {
    const now = /* @__PURE__ */ new Date();
    return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  })();
  const endUtc = new Date(parsedStart.getTime() + 29 * 24 * 60 * 60 * 1e3);
  return {
    startIso: formatUtcDateIso(parsedStart),
    endIso: formatUtcDateIso(endUtc),
    startDisplay: formatInternshipDateDisplay(parsedStart),
    endDisplay: formatInternshipDateDisplay(endUtc),
    durationLabel: "30 Days (1 Month)"
  };
}

// src/types.ts
var PROFESSION_DOMAIN_GROUPS = [
  {
    id: "software",
    profession: "Software & Web Engineering",
    shortLabel: "Software & IT",
    summary: "CS, IT, MCA, BCA & full-stack application builders",
    domains: [
      "Full Stack Web Development",
      "Web Development",
      "Frontend Development (React & TypeScript)",
      "Backend & API Engineering",
      "Python Programming",
      "Java Development",
      "Android & Mobile App Development",
      "C / C++ & Systems Programming"
    ]
  },
  {
    id: "data-ai",
    profession: "AI, Data & Cloud Technology",
    shortLabel: "AI, Data & Cloud",
    summary: "Analytics, machine learning, cloud infrastructure & security",
    domains: [
      "AI & Machine Learning",
      "Data Science",
      "Data Analytics & Business Intelligence",
      "Cloud Computing & DevOps",
      "Cybersecurity & Ethical Hacking"
    ]
  },
  {
    id: "design-media",
    profession: "Design, Media & Creative",
    shortLabel: "Design & Media",
    summary: "Visual design, UI/UX, motion graphics & content creation",
    domains: [
      "UI/UX Design",
      "Graphic Design & Brand Identity",
      "Video Editing & Motion Graphics",
      "Content Writing & Copywriting"
    ]
  },
  {
    id: "business-finance",
    profession: "Business, Finance & Management",
    shortLabel: "Business & MBA",
    summary: "MBA, BBA, B.Com, HR, finance, marketing & operations",
    domains: [
      "Digital Marketing",
      "Human Resources (HR) & Talent Acquisition",
      "Finance, Accounting & Financial Analysis",
      "Business Development & Sales Strategy",
      "Project Management & Operations"
    ]
  },
  {
    id: "core-engineering",
    profession: "Core Engineering & Hardware",
    shortLabel: "Core Engineering",
    summary: "ECE, EEE, Mechanical, Civil & industrial engineering tracks",
    domains: [
      "Embedded Systems & IoT",
      "VLSI & Electronics Design",
      "AutoCAD & Mechanical Design",
      "Civil & Structural CAD Planning"
    ]
  },
  {
    id: "healthcare-biotech",
    profession: "Healthcare, Biotech & Life Sciences",
    shortLabel: "Healthcare & Biotech",
    summary: "Biotech, pharmacy, life sciences & healthcare data roles",
    domains: [
      "Bioinformatics & Healthcare Analytics",
      "Clinical Research & Medical Documentation"
    ]
  }
];
var INTERNSHIP_DOMAINS = PROFESSION_DOMAIN_GROUPS.flatMap(
  (group) => group.domains
);

// src/utils/liveNotifications.ts
var DEFAULT_LIVE_NOTIFICATION_SETTINGS = {
  enabled: true,
  allowApplicantNames: false,
  allowedDomains: [...INTERNSHIP_DOMAINS],
  frequencySeconds: 18
};
function clampFrequencySeconds(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return DEFAULT_LIVE_NOTIFICATION_SETTINGS.frequencySeconds;
  return Math.max(8, Math.min(120, Math.round(n)));
}
function normalizeLiveNotificationSettings(raw, fallbackDomains = INTERNSHIP_DOMAINS) {
  if (!raw || typeof raw !== "object") {
    return {
      ...DEFAULT_LIVE_NOTIFICATION_SETTINGS,
      allowedDomains: [...fallbackDomains]
    };
  }
  const obj = raw;
  const enabled = typeof obj.enabled === "boolean" ? obj.enabled : DEFAULT_LIVE_NOTIFICATION_SETTINGS.enabled;
  const allowApplicantNames = typeof obj.allowApplicantNames === "boolean" ? obj.allowApplicantNames : DEFAULT_LIVE_NOTIFICATION_SETTINGS.allowApplicantNames;
  const rawDomains = Array.isArray(obj.allowedDomains) ? obj.allowedDomains.map((d) => typeof d === "string" ? d.trim() : "").filter((d) => d.length >= 2 && d.length <= 100).slice(0, 25) : [...fallbackDomains];
  return {
    enabled,
    allowApplicantNames,
    allowedDomains: rawDomains,
    frequencySeconds: clampFrequencySeconds(obj.frequencySeconds),
    ...typeof obj.updatedAt === "string" && obj.updatedAt ? { updatedAt: obj.updatedAt } : {}
  };
}
function extractSafeFirstName(fullName) {
  if (typeof fullName !== "string") return "";
  const trimmed = fullName.trim();
  if (!trimmed || trimmed.includes("@")) return "";
  const tokens = trimmed.split(/\s+/).map((t) => t.replace(/^[^a-zA-Z]+|[^a-zA-Z'-]+$/g, "")).filter((t) => /^[a-zA-Z][a-zA-Z'-]{1,23}$/.test(t));
  if (tokens.length === 0) return "";
  const candidate = tokens[0];
  return candidate.charAt(0).toUpperCase() + candidate.slice(1).toLowerCase();
}
function parseRegistrationDateMs(raw) {
  if (!raw) return null;
  if (raw instanceof Date) {
    const ms = raw.getTime();
    return Number.isNaN(ms) ? null : ms;
  }
  if (typeof raw === "string") {
    const ms = Date.parse(raw);
    return Number.isNaN(ms) ? null : ms;
  }
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return raw > 1e12 ? raw : raw * 1e3;
  }
  if (typeof raw === "object") {
    const obj = raw;
    if (typeof obj.toDate === "function") {
      try {
        const ms = obj.toDate().getTime();
        return Number.isNaN(ms) ? null : ms;
      } catch {
        return null;
      }
    }
    const sec = typeof obj.seconds === "number" ? obj.seconds : typeof obj._seconds === "number" ? obj._seconds : null;
    if (sec !== null && Number.isFinite(sec)) {
      return sec * 1e3;
    }
  }
  return null;
}
function buildSanitizedRegistrationItem(params) {
  const { opaqueId, studentData, settings } = params;
  if (!settings.enabled) return null;
  if (!opaqueId || !studentData || typeof studentData !== "object") return null;
  if (studentData.accountStatus !== "active") return null;
  const domain = typeof studentData.internshipDomain === "string" ? studentData.internshipDomain.trim().slice(0, 100) : "";
  if (!domain || domain.length < 2) return null;
  if (settings.allowedDomains.length > 0) {
    const allowedSet = new Set(
      settings.allowedDomains.map((d) => d.trim().toLowerCase()).filter(Boolean)
    );
    if (!allowedSet.has(domain.toLowerCase())) {
      return null;
    }
  }
  const tsMs = parseRegistrationDateMs(studentData.createdAt);
  if (tsMs === null) return null;
  const recordConsentOptOut = studentData.publicDisplayConsent === false;
  const canShowName = settings.allowApplicantNames === true && !recordConsentOptOut;
  const safeFirstName = canShowName ? extractSafeFirstName(studentData.fullName) : "";
  return {
    id: opaqueId,
    firstName: safeFirstName || null,
    domain,
    registeredAt: new Date(tsMs).toISOString(),
    anonymous: !safeFirstName
  };
}

// src/utils/rewardsPopup.ts
var DEFAULT_REWARDS_POPUP_CARDS = [
  {
    key: "placement_kit",
    title: "TOP COMPANY PLACEMENT KIT",
    description: "Everything you need to prepare for your career opportunities."
  },
  {
    key: "ats_resume",
    title: "RESUME ATS TEMPLATES",
    description: "Professional, ATS-friendly resume templates to help your profile stand out."
  },
  {
    key: "interview_questions",
    title: "TOP INTERVIEW QUESTIONS",
    description: "Prepare with curated interview questions and helpful tips."
  }
];
var DEFAULT_REWARDS_POPUP_SETTINGS = {
  enabled: true,
  eyebrow: "LEARN. COMPLETE. UNLOCK.",
  heading: "UNLOCK YOUR REWARDS",
  subheading: "Advance Your Career with Exclusive Rewards",
  cards: [
    { ...DEFAULT_REWARDS_POPUP_CARDS[0] },
    { ...DEFAULT_REWARDS_POPUP_CARDS[1] },
    { ...DEFAULT_REWARDS_POPUP_CARDS[2] }
  ],
  bottomBanner: "THE MORE YOU LEARN, THE MORE YOU UNLOCK!"
};
var CARD_KEYS = [
  "placement_kit",
  "ats_resume",
  "interview_questions"
];
function sanitizePopupText(raw, fallback, maxLength) {
  if (typeof raw !== "string") return fallback;
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]+/g, " ").replace(/\s+/g, " ").trim();
  if (cleaned.length < 2) return fallback;
  return cleaned.slice(0, maxLength);
}
function cloneDefaultRewardsPopupSettings() {
  return {
    enabled: DEFAULT_REWARDS_POPUP_SETTINGS.enabled,
    eyebrow: DEFAULT_REWARDS_POPUP_SETTINGS.eyebrow,
    heading: DEFAULT_REWARDS_POPUP_SETTINGS.heading,
    subheading: DEFAULT_REWARDS_POPUP_SETTINGS.subheading,
    cards: [
      { ...DEFAULT_REWARDS_POPUP_CARDS[0] },
      { ...DEFAULT_REWARDS_POPUP_CARDS[1] },
      { ...DEFAULT_REWARDS_POPUP_CARDS[2] }
    ],
    bottomBanner: DEFAULT_REWARDS_POPUP_SETTINGS.bottomBanner
  };
}
function normalizeRewardsPopupSettings(raw) {
  const defaults = cloneDefaultRewardsPopupSettings();
  if (!raw || typeof raw !== "object") {
    return defaults;
  }
  const obj = raw;
  const enabled = typeof obj.enabled === "boolean" ? obj.enabled : defaults.enabled;
  const rawCards = Array.isArray(obj.cards) ? obj.cards : [];
  const normalizedCards = CARD_KEYS.map((key, idx) => {
    const defaultCard = DEFAULT_REWARDS_POPUP_CARDS[idx];
    const candidate = rawCards[idx] && typeof rawCards[idx] === "object" ? rawCards[idx] : {};
    return {
      key,
      title: sanitizePopupText(candidate.title, defaultCard.title, 80),
      description: sanitizePopupText(
        candidate.description,
        defaultCard.description,
        240
      )
    };
  });
  return {
    enabled,
    eyebrow: sanitizePopupText(obj.eyebrow, defaults.eyebrow, 80),
    heading: sanitizePopupText(obj.heading, defaults.heading, 100),
    subheading: sanitizePopupText(obj.subheading, defaults.subheading, 180),
    cards: normalizedCards,
    bottomBanner: sanitizePopupText(
      obj.bottomBanner,
      defaults.bottomBanner,
      120
    ),
    ...typeof obj.updatedAt === "string" && obj.updatedAt.trim() ? { updatedAt: obj.updatedAt.trim() } : {}
  };
}

// src/utils/accessControl.ts
var MAX_AUTHORIZED_ENTRIES = 500;
var DEFAULT_ACCESS_CONTROL_SETTINGS = {
  enabled: true,
  requireCaptchaOnAuth: true,
  requireCaptchaOnVerify: true,
  authorizedEmails: [],
  authorizedPhones: []
};
function normalizeAuthorizedEmail(raw) {
  if (typeof raw !== "string") return "";
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned || cleaned.length > 160) return "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) return "";
  return cleaned;
}
function extractPhoneTail10(raw) {
  if (typeof raw !== "string") return "";
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 8) return "";
  return digits.length >= 10 ? digits.slice(-10) : digits;
}
function normalizeAuthorizedPhone(raw) {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  let digits = trimmed.replace(/\D/g, "");
  if (!digits || digits.length < 8 || digits.length > 15) return "";
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  while (digits.startsWith("91") && digits.length > 12) {
    digits = digits.slice(2);
  }
  if (digits.length === 12 && digits.startsWith("91")) {
    return `+${digits}`;
  }
  return `+${digits}`;
}
function parseBulkAuthorizedEmails(raw) {
  const parts = raw.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
  const validSet = /* @__PURE__ */ new Set();
  const invalid = [];
  for (const part of parts) {
    const norm = normalizeAuthorizedEmail(part);
    if (norm) {
      validSet.add(norm);
    } else {
      invalid.push(part);
    }
  }
  return {
    valid: Array.from(validSet).slice(0, MAX_AUTHORIZED_ENTRIES),
    invalid
  };
}
function parseBulkAuthorizedPhones(raw) {
  const parts = raw.split(/[,;\r\n]+/).map((s) => s.trim()).filter(Boolean);
  const validSet = /* @__PURE__ */ new Set();
  const invalid = [];
  for (const part of parts) {
    const norm = normalizeAuthorizedPhone(part);
    if (norm) {
      validSet.add(norm);
    } else {
      invalid.push(part);
    }
  }
  return {
    valid: Array.from(validSet).slice(0, MAX_AUTHORIZED_ENTRIES),
    invalid
  };
}
function normalizeAccessControlSettings(raw) {
  const obj = raw && typeof raw === "object" ? raw : {};
  const enabled = typeof obj.enabled === "boolean" ? obj.enabled : DEFAULT_ACCESS_CONTROL_SETTINGS.enabled;
  const requireCaptchaOnAuth = typeof obj.requireCaptchaOnAuth === "boolean" ? obj.requireCaptchaOnAuth : DEFAULT_ACCESS_CONTROL_SETTINGS.requireCaptchaOnAuth;
  const requireCaptchaOnVerify = typeof obj.requireCaptchaOnVerify === "boolean" ? obj.requireCaptchaOnVerify : DEFAULT_ACCESS_CONTROL_SETTINGS.requireCaptchaOnVerify;
  const rawEmails = Array.isArray(obj.authorizedEmails) ? obj.authorizedEmails : [];
  const emailSet = /* @__PURE__ */ new Set();
  for (const item of rawEmails) {
    const norm = normalizeAuthorizedEmail(item);
    if (norm) {
      emailSet.add(norm);
      if (emailSet.size >= MAX_AUTHORIZED_ENTRIES) break;
    }
  }
  const rawPhones = Array.isArray(obj.authorizedPhones) ? obj.authorizedPhones : [];
  const phoneSet = /* @__PURE__ */ new Set();
  for (const item of rawPhones) {
    const norm = normalizeAuthorizedPhone(item);
    if (norm) {
      phoneSet.add(norm);
      if (phoneSet.size >= MAX_AUTHORIZED_ENTRIES) break;
    }
  }
  const updatedAt = typeof obj.updatedAt === "string" ? obj.updatedAt : void 0;
  return {
    enabled,
    requireCaptchaOnAuth,
    requireCaptchaOnVerify,
    authorizedEmails: Array.from(emailSet),
    authorizedPhones: Array.from(phoneSet),
    ...updatedAt ? { updatedAt } : {}
  };
}
function toPublicAccessPolicy(settings, envEmailsRaw, envPhonesRaw, publicTurnstileSiteKey) {
  const hasEnvAllowlist = parseEnvAllowlist(envEmailsRaw, "email").length > 0 || parseEnvAllowlist(envPhonesRaw, "phone").length > 0;
  const siteKey = typeof publicTurnstileSiteKey === "string" ? publicTurnstileSiteKey.trim() : "";
  return {
    restrictToAuthorized: settings.enabled || hasEnvAllowlist,
    requireCaptchaOnAuth: settings.requireCaptchaOnAuth,
    requireCaptchaOnVerify: settings.requireCaptchaOnVerify,
    ...siteKey ? { turnstileSiteKey: siteKey } : {}
  };
}
function parseEnvAllowlist(raw, kind) {
  if (!raw || typeof raw !== "string") return [];
  const res = kind === "email" ? parseBulkAuthorizedEmails(raw) : parseBulkAuthorizedPhones(raw);
  return res.valid;
}
function checkAuthorizedAccess(settings, emailInput, mobileInput, envEmailsRaw, envPhonesRaw) {
  const envEmails = parseEnvAllowlist(envEmailsRaw, "email");
  const envPhones = parseEnvAllowlist(envPhonesRaw, "phone");
  const combinedEmails = Array.from(
    /* @__PURE__ */ new Set([...settings.authorizedEmails, ...envEmails])
  );
  const combinedPhones = Array.from(
    /* @__PURE__ */ new Set([...settings.authorizedPhones, ...envPhones])
  );
  const restrictionActive = settings.enabled || envEmails.length > 0 || envPhones.length > 0;
  if (!restrictionActive) {
    return { allowed: true };
  }
  if (combinedEmails.length === 0 && combinedPhones.length === 0) {
    return {
      allowed: false,
      code: "ALLOWLIST_EMPTY",
      error: "Access is restricted to authorized email addresses and mobile numbers. No authorized entries have been configured yet by the administrator."
    };
  }
  const normalizedEmail = normalizeAuthorizedEmail(emailInput);
  const normalizedPhone = normalizeAuthorizedPhone(mobileInput);
  const inputTail10 = extractPhoneTail10(normalizedPhone);
  const emailAllowed = combinedEmails.length === 0 || Boolean(normalizedEmail) && combinedEmails.includes(normalizedEmail);
  const phoneAllowed = combinedPhones.length === 0 || Boolean(normalizedPhone) && combinedPhones.some((allowed) => {
    if (allowed === normalizedPhone) return true;
    const allowedTail = extractPhoneTail10(allowed);
    return Boolean(allowedTail && inputTail10 && allowedTail === inputTail10);
  });
  if (!emailAllowed && !phoneAllowed) {
    return {
      allowed: false,
      code: "UNAUTHORIZED_BOTH",
      error: "Both the email address and mobile number entered are not authorized to access the student portal."
    };
  }
  if (!emailAllowed) {
    return {
      allowed: false,
      code: "UNAUTHORIZED_EMAIL",
      error: "This email address is not authorized to access the student portal. Please contact the Codex administrator."
    };
  }
  if (!phoneAllowed) {
    return {
      allowed: false,
      code: "UNAUTHORIZED_PHONE",
      error: "This mobile number is not authorized to access the student portal. Please contact the Codex administrator."
    };
  }
  return { allowed: true };
}

// worker/turnstile.ts
var TURNSTILE_SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
var TURNSTILE_DEFAULT_HOSTNAMES = [
  "codexskillsandtechnologies.in"
];
var TURNSTILE_ACTIONS = {
  register: "student_register",
  login: "student_login",
  verify: "certificate_verify"
};
var MAX_TOKEN_LENGTH = 2048;
var MAX_TOKEN_AGE_MS = 5 * 60 * 1e3;
var REPLAY_CACHE_TTL_MS = 10 * 60 * 1e3;
var MAX_REPLAY_CACHE_SIZE = 5e3;
var MAX_RATE_LIMIT_KEYS = 5e3;
var SITEVERIFY_TIMEOUT_MS = 8e3;
var usedTokenHashes = /* @__PURE__ */ new Map();
var rateLimitBuckets = /* @__PURE__ */ new Map();
function pruneReplayCache(now) {
  for (const [hash, exp] of usedTokenHashes.entries()) {
    if (exp <= now) {
      usedTokenHashes.delete(hash);
    }
  }
  while (usedTokenHashes.size > MAX_REPLAY_CACHE_SIZE) {
    const oldest = usedTokenHashes.keys().next().value;
    if (!oldest) break;
    usedTokenHashes.delete(oldest);
  }
}
async function hashToken(token) {
  const bytes = new TextEncoder().encode(token);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
function resolveAllowedTurnstileHostnames(envCsv) {
  if (!envCsv || typeof envCsv !== "string" || !envCsv.trim()) {
    return [...TURNSTILE_DEFAULT_HOSTNAMES];
  }
  const parsed = envCsv.split(",").map((h) => h.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "")).filter((h) => /^[a-z0-9.-]+$/.test(h));
  return parsed.length > 0 ? Array.from(new Set(parsed)) : [...TURNSTILE_DEFAULT_HOSTNAMES];
}
function checkRateLimit(bucketKey, maxRequests, windowMs) {
  const now = Date.now();
  const cutoff = now - windowMs;
  if (rateLimitBuckets.size > MAX_RATE_LIMIT_KEYS) {
    for (const [key, timestamps] of rateLimitBuckets.entries()) {
      const kept = timestamps.filter((t) => t > cutoff);
      if (kept.length === 0) {
        rateLimitBuckets.delete(key);
      } else {
        rateLimitBuckets.set(key, kept);
      }
    }
    while (rateLimitBuckets.size > MAX_RATE_LIMIT_KEYS) {
      const oldest = rateLimitBuckets.keys().next().value;
      if (!oldest) break;
      rateLimitBuckets.delete(oldest);
    }
  }
  const existing = (rateLimitBuckets.get(bucketKey) || []).filter((t) => t > cutoff);
  if (existing.length >= maxRequests) {
    const oldestInWindow = existing[0] || now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldestInWindow + windowMs - now) / 1e3)
    );
    rateLimitBuckets.set(bucketKey, existing);
    return { allowed: false, retryAfterSeconds };
  }
  existing.push(now);
  rateLimitBuckets.set(bucketKey, existing);
  return { allowed: true };
}
function extractTurnstileTokenFromBody(body) {
  if (!body || typeof body !== "object") return "";
  const candidate = body.turnstileToken ?? body["cf-turnstile-response"] ?? body.captchaToken;
  return typeof candidate === "string" ? candidate.trim() : "";
}
async function verifyTurnstileToken(params) {
  const secretKey = typeof params.secretKey === "string" ? params.secretKey.trim() : "";
  if (!secretKey) {
    return {
      valid: false,
      status: 503,
      code: "TURNSTILE_NOT_CONFIGURED",
      error: "Cloudflare Turnstile verification is not configured on the server. Please contact the administrator."
    };
  }
  const token = typeof params.token === "string" ? params.token.trim() : "";
  if (!token) {
    return {
      valid: false,
      status: 400,
      code: "TURNSTILE_MISSING",
      error: "Please complete the Cloudflare Turnstile security verification before submitting."
    };
  }
  if (token.length < 10 || token.length > MAX_TOKEN_LENGTH) {
    return {
      valid: false,
      status: 400,
      code: "TURNSTILE_INVALID",
      error: "Invalid security verification token. Please complete the verification again."
    };
  }
  const now = Date.now();
  pruneReplayCache(now);
  const tokenHash = await hashToken(token);
  if (usedTokenHashes.has(tokenHash)) {
    return {
      valid: false,
      status: 400,
      code: "TURNSTILE_REUSED",
      error: "This security verification token has already been used. Please complete a fresh check."
    };
  }
  const allowedHostnames = params.allowedHostnames && params.allowedHostnames.length > 0 ? params.allowedHostnames.map((h) => h.trim().toLowerCase()) : [...TURNSTILE_DEFAULT_HOSTNAMES];
  const form = new URLSearchParams();
  form.set("secret", secretKey);
  form.set("response", token);
  if (params.remoteIp && params.remoteIp.trim()) {
    form.set("remoteip", params.remoteIp.trim().slice(0, 64));
  }
  const fetchFn = params.fetchImpl || fetch;
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), SITEVERIFY_TIMEOUT_MS);
  let verifyRes;
  try {
    verifyRes = await fetchFn(TURNSTILE_SITEVERIFY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: form.toString(),
      signal: controller.signal
    });
  } catch {
    return {
      valid: false,
      status: 503,
      code: "TURNSTILE_UNAVAILABLE",
      error: "Unable to verify Cloudflare Turnstile right now. Please try again in a moment."
    };
  } finally {
    clearTimeout(timeoutHandle);
  }
  if (!verifyRes.ok) {
    return {
      valid: false,
      status: 503,
      code: "TURNSTILE_UNAVAILABLE",
      error: "Security verification service returned an unexpected error. Please try again."
    };
  }
  let data;
  try {
    data = await verifyRes.json();
  } catch {
    return {
      valid: false,
      status: 503,
      code: "TURNSTILE_UNAVAILABLE",
      error: "Unable to parse security verification response. Please try again."
    };
  }
  if (!data || data.success !== true) {
    const codes = Array.isArray(data?.["error-codes"]) ? data["error-codes"] : [];
    if (codes.includes("missing-input-secret") || codes.includes("invalid-input-secret")) {
      return {
        valid: false,
        status: 503,
        code: "TURNSTILE_NOT_CONFIGURED",
        error: "Cloudflare Turnstile server credentials are invalid. Please contact the administrator."
      };
    }
    if (codes.includes("timeout-or-duplicate")) {
      usedTokenHashes.set(tokenHash, now + REPLAY_CACHE_TTL_MS);
      return {
        valid: false,
        status: 400,
        code: "TURNSTILE_EXPIRED",
        error: "Security verification expired or was already used. Please complete the check again."
      };
    }
    return {
      valid: false,
      status: 400,
      code: "TURNSTILE_INVALID",
      error: "Security verification failed. Please complete the Cloudflare Turnstile check again."
    };
  }
  usedTokenHashes.set(tokenHash, now + REPLAY_CACHE_TTL_MS);
  const challengeTs = typeof data.challenge_ts === "string" ? data.challenge_ts : "";
  if (challengeTs) {
    const parsedMs = Date.parse(challengeTs);
    if (!Number.isFinite(parsedMs) || now - parsedMs > MAX_TOKEN_AGE_MS) {
      return {
        valid: false,
        status: 400,
        code: "TURNSTILE_EXPIRED",
        error: "Security verification has expired. Please complete the Cloudflare Turnstile check again."
      };
    }
  }
  const verifiedHostname = typeof data.hostname === "string" ? data.hostname.trim().toLowerCase() : "";
  if (!verifiedHostname || !allowedHostnames.includes(verifiedHostname)) {
    return {
      valid: false,
      status: 400,
      code: "TURNSTILE_HOSTNAME_MISMATCH",
      error: "Security verification hostname mismatch. Please submit from codexskillsandtechnologies.in."
    };
  }
  const verifiedAction = typeof data.action === "string" ? data.action.trim() : "";
  const expectedAction = typeof params.expectedAction === "string" ? params.expectedAction.trim() : "";
  if (expectedAction && verifiedAction !== expectedAction) {
    return {
      valid: false,
      status: 400,
      code: "TURNSTILE_ACTION_MISMATCH",
      error: "Security verification action mismatch. Please refresh the page and try again."
    };
  }
  return {
    valid: true,
    hostname: verifiedHostname,
    action: verifiedAction,
    challengeTs
  };
}

// server/apiApp.ts
function loadLocalDotEnv() {
  try {
    const envPath = path.resolve(process.cwd(), ".env");
    if (!fs.existsSync(envPath)) return;
    const raw = fs.readFileSync(envPath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      if (key && process.env[key] === void 0) {
        process.env[key] = val;
      }
    }
  } catch {
  }
}
loadLocalDotEnv();
function cleanEnvValue(raw) {
  if (typeof raw !== "string") return "";
  let val = raw.trim();
  if (val.startsWith('"') && val.endsWith('"') || val.startsWith("'") && val.endsWith("'")) {
    val = val.slice(1, -1).trim();
  }
  return val;
}
var RAZORPAY_KEY_ID_REGEX = /^rzp_(test|live)_[A-Za-z0-9]+$/;
function getRazorpayCredentials() {
  const rawKeyId = cleanEnvValue(
    process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_ID || process.env.RAZORPAY_KEY
  );
  const rawKeySecret = cleanEnvValue(
    process.env.RAZORPAY_KEY_SECRET || process.env.VITE_RAZORPAY_KEY_SECRET || process.env.RAZORPAY_SECRET || process.env.RAZORPAY_SECRET_KEY
  );
  const hasKeyId = Boolean(rawKeyId);
  const hasKeySecret = Boolean(rawKeySecret);
  if (rawKeyId && rawKeySecret && !RAZORPAY_KEY_ID_REGEX.test(rawKeyId) && RAZORPAY_KEY_ID_REGEX.test(rawKeySecret)) {
    return {
      keyId: rawKeySecret,
      keySecret: rawKeyId,
      configured: true,
      hasKeyId,
      hasKeySecret,
      keyIdValid: true,
      swapped: true
    };
  }
  if (!RAZORPAY_KEY_ID_REGEX.test(rawKeyId)) {
    return {
      keyId: "",
      keySecret: "",
      configured: false,
      hasKeyId,
      hasKeySecret,
      keyIdValid: false,
      swapped: false
    };
  }
  return {
    keyId: rawKeyId,
    keySecret: rawKeySecret,
    configured: Boolean(rawKeyId && rawKeySecret),
    hasKeyId,
    hasKeySecret,
    keyIdValid: true,
    swapped: false
  };
}
function loadFirebaseAppletConfig() {
  const embeddedProjectId = cleanEnvValue(process.env.FIREBASE_PROJECT_ID) || (typeof firebase_applet_config_default?.projectId === "string" && firebase_applet_config_default.projectId ? firebase_applet_config_default.projectId.trim() : "codex-solutions-live");
  const embeddedApiKey = cleanEnvValue(process.env.FIREBASE_WEB_API_KEY) || (typeof firebase_applet_config_default?.apiKey === "string" && firebase_applet_config_default.apiKey ? firebase_applet_config_default.apiKey.trim() : "");
  const embeddedDbId = typeof firebase_applet_config_default?.firestoreDatabaseId === "string" && firebase_applet_config_default.firestoreDatabaseId ? firebase_applet_config_default.firestoreDatabaseId.trim() : "(default)";
  try {
    const candidates = [
      path.resolve(process.cwd(), "firebase-applet-config.json"),
      path.resolve(
        path.dirname(fileURLToPath(import.meta.url)),
        "../firebase-applet-config.json"
      )
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        const parsed = JSON.parse(
          fs.readFileSync(candidate, "utf8")
        );
        if (parsed && typeof parsed.projectId === "string" && parsed.projectId) {
          return {
            projectId: parsed.projectId.trim() || embeddedProjectId,
            apiKey: parsed.apiKey?.trim() || embeddedApiKey || void 0,
            firestoreDatabaseId: parsed.firestoreDatabaseId?.trim() || embeddedDbId
          };
        }
      }
    }
  } catch {
  }
  return {
    projectId: embeddedProjectId,
    apiKey: embeddedApiKey || void 0,
    firestoreDatabaseId: embeddedDbId
  };
}
function normalizePrivateKey(raw) {
  const clean = cleanEnvValue(raw);
  return clean.replace(/\\n/g, "\n");
}
var firebaseConfig = loadFirebaseAppletConfig();
var FIRESTORE_DB_ID = firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== "(default)" ? firebaseConfig.firestoreDatabaseId : "(default)";
var FIRESTORE_REST_BASE = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${FIRESTORE_DB_ID}`;
var FIRESTORE_DOC_PREFIX = `projects/${firebaseConfig.projectId}/databases/${FIRESTORE_DB_ID}/documents`;
var hasExplicitAdminCreds = false;
var adminFirestoreDisabled = false;
function initFirebaseAdminApp() {
  if (getApps().length > 0) {
    return getApp();
  }
  const targetProjectId = firebaseConfig.projectId || "codex-solutions-live";
  const expectedDomain = `@${targetProjectId}.iam.gserviceaccount.com`;
  const serviceAccountJson = cleanEnvValue(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  if (serviceAccountJson) {
    try {
      const parsed = JSON.parse(serviceAccountJson);
      const matchesProject = (!parsed.project_id || parsed.project_id.trim() === targetProjectId) && typeof parsed.client_email === "string" && parsed.client_email.endsWith(expectedDomain);
      if (matchesProject && parsed.client_email && parsed.private_key) {
        const appInstance = initializeApp({
          credential: cert({
            projectId: targetProjectId,
            clientEmail: parsed.client_email,
            privateKey: normalizePrivateKey(parsed.private_key)
          }),
          projectId: targetProjectId
        });
        hasExplicitAdminCreds = true;
        return appInstance;
      }
    } catch (err) {
      console.error("Ignoring invalid FIREBASE_SERVICE_ACCOUNT_JSON:", err);
    }
  }
  const clientEmail = cleanEnvValue(process.env.FIREBASE_CLIENT_EMAIL);
  const privateKey = cleanEnvValue(process.env.FIREBASE_PRIVATE_KEY);
  if (clientEmail && privateKey && clientEmail.endsWith(expectedDomain)) {
    try {
      const appInstance = initializeApp({
        credential: cert({
          projectId: targetProjectId,
          clientEmail,
          privateKey: normalizePrivateKey(privateKey)
        }),
        projectId: targetProjectId
      });
      hasExplicitAdminCreds = true;
      return appInstance;
    } catch (err) {
      console.error("Ignoring invalid FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY:", err);
    }
  }
  if (!hasExplicitAdminCreds) {
    adminFirestoreDisabled = true;
  }
  return initializeApp({ projectId: targetProjectId });
}
var adminApp = initFirebaseAdminApp();
var adminAuth = getAuth(adminApp);
var adminDb = firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== "(default)" ? getFirestore(adminApp, firebaseConfig.firestoreDatabaseId) : getFirestore(adminApp);
function canUseAdminFirestore() {
  return !adminFirestoreDisabled;
}
var SESSION_SECRET = cleanEnvValue(process.env.CODEX_SESSION_SECRET) || crypto.randomBytes(32).toString("hex");
var DEFAULT_SETTINGS = {
  certificateFeeInr: CODEX_ENTERPRISE.defaultCertificateFeeInr,
  domains: [...INTERNSHIP_DOMAINS],
  companyPhone: CODEX_ENTERPRISE.phone,
  companyEmail: CODEX_ENTERPRISE.email,
  companyAddress: CODEX_ENTERPRISE.address,
  companyWebsite: CODEX_ENTERPRISE.website,
  signatoryName: CODEX_ENTERPRISE.signatory,
  signatoryTitle: CODEX_ENTERPRISE.signatoryTitle,
  certificateSubtitle: "TECHNOLOGY   |   TRAINING   |   CAREERS"
};
var STUDENT_ACCESS_TOKEN_TTL_MS = 12 * 60 * 60 * 1e3;
var STUDENT_REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1e3;
var STUDENT_SESSION_COOKIE_NAME = "codex_student_session";
function isPermissionDeniedError(err) {
  if (!err || typeof err !== "object") return false;
  const anyErr = err;
  const msg = String(anyErr.message || "");
  return anyErr.code === 7 || anyErr.code === 16 || msg.includes("PERMISSION_DENIED") || msg.includes("UNAUTHENTICATED") || msg.includes("Could not load the default credentials") || msg.includes("Unable to detect a Project Id") || msg.includes("metadata");
}
function respondFirestoreError(res, err, fallback) {
  if (isPermissionDeniedError(err)) {
    adminFirestoreDisabled = true;
    return res.status(503).json({
      code: "FIRESTORE_IAM_REQUIRED",
      error: "Server-side Firestore access requires Firebase Admin credentials for project " + firebaseConfig.projectId + ". Configure FIREBASE_SERVICE_ACCOUNT_JSON (or FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY) in server environment variables."
    });
  }
  console.error(fallback, err);
  const detail = err instanceof Error && err.message && !err.message.includes("private_key") ? err.message : fallback;
  return res.status(500).json({ error: detail || fallback });
}
function normalizeEmail(raw) {
  if (typeof raw !== "string") return "";
  return raw.trim().toLowerCase();
}
function normalizeMobile(raw) {
  if (typeof raw !== "string") return "";
  return raw.replace(/[\s()-]/g, "").trim();
}
function mobileMatches(stored, provided) {
  const a = normalizeMobile(stored);
  const b = normalizeMobile(provided);
  if (!a || !b) return false;
  const hash = (v) => crypto.createHash("sha256").update(v).digest();
  if (crypto.timingSafeEqual(hash(a), hash(b))) return true;
  const digitsA = a.replace(/\D/g, "");
  const digitsB = b.replace(/\D/g, "");
  if (digitsA.length >= 10 && digitsB.length >= 10) {
    const tailA = digitsA.slice(-10);
    const tailB = digitsB.slice(-10);
    return crypto.timingSafeEqual(hash(tailA), hash(tailB));
  }
  return false;
}
function isSafeLink(raw) {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length < 4 || trimmed.length > 500) return false;
  const lower = trimmed.toLowerCase();
  if (lower.startsWith("javascript:") || lower.startsWith("data:") || lower.startsWith("vbscript:")) {
    return false;
  }
  if (/\s/.test(trimmed)) return false;
  if (/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(trimmed)) return true;
  return /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+(\/[^\s]*)?$/i.test(
    trimmed
  );
}
function isValidId(id) {
  return /^[a-zA-Z0-9_\-\/]{1,128}$/.test(id);
}
function decodeFsValue(val) {
  if (!val || typeof val !== "object") return null;
  if ("stringValue" in val) return String(val.stringValue);
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("booleanValue" in val) return Boolean(val.booleanValue);
  if ("nullValue" in val) return null;
  if ("timestampValue" in val) {
    const dt = new Date(String(val.timestampValue));
    return Number.isNaN(dt.getTime()) ? null : { seconds: Math.floor(dt.getTime() / 1e3), nanoseconds: 0 };
  }
  if ("arrayValue" in val) {
    const arrVal = val.arrayValue;
    return Array.isArray(arrVal?.values) ? arrVal.values.map((item) => decodeFsValue(item)) : [];
  }
  if ("mapValue" in val) {
    const mapVal = val.mapValue;
    const out = {};
    if (mapVal?.fields) {
      for (const [k, v] of Object.entries(mapVal.fields)) {
        out[k] = decodeFsValue(v);
      }
    }
    return out;
  }
  return null;
}
function encodeFsValue(value) {
  if (value === null || value === void 0) return { nullValue: null };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") {
    return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  }
  if (typeof value === "string") return { stringValue: value };
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map((v) => encodeFsValue(v)) } };
  }
  if (typeof value === "object") {
    const fields = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== void 0) fields[k] = encodeFsValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}
function encodeFsFields(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== void 0) fields[k] = encodeFsValue(v);
  }
  return fields;
}
async function fsRestGetDoc(collectionName, docId) {
  if (!firebaseConfig.apiKey || !/^[a-zA-Z0-9_\-]{1,128}$/.test(docId)) {
    return null;
  }
  const url = `${FIRESTORE_REST_BASE}/documents/${encodeURIComponent(
    collectionName
  )}/${encodeURIComponent(docId)}?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
  const res = await fetch(url);
  if (res.status === 404) return null;
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `Firestore REST GET ${collectionName}/${docId} failed (${res.status}): ${body}`
    );
  }
  const json = await res.json();
  const out = {};
  if (json.fields) {
    for (const [k, v] of Object.entries(json.fields)) {
      out[k] = decodeFsValue(v);
    }
  }
  return out;
}
async function fsRestCommit(writes) {
  if (!firebaseConfig.apiKey) {
    throw new Error("Firebase Web API key missing in firebase-applet-config.json.");
  }
  const url = `${FIRESTORE_REST_BASE}/documents:commit?key=${encodeURIComponent(
    firebaseConfig.apiKey
  )}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ writes })
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Firestore REST commit failed (${res.status}): ${errText}`);
  }
}
var studentTaskMemoryStore = /* @__PURE__ */ new Map();
var studentMemoryStore = /* @__PURE__ */ new Map();
var certificateMemoryStore = /* @__PURE__ */ new Map();
var lorMemoryStore = /* @__PURE__ */ new Map();
var nameCorrectionMemoryStore = /* @__PURE__ */ new Map();
var paymentMemoryStore = /* @__PURE__ */ new Map();
var studentPendingOrderStore = /* @__PURE__ */ new Map();
async function generateUniqueRestCertificateId() {
  const year = (/* @__PURE__ */ new Date()).getFullYear();
  const baseCount = certificateMemoryStore.size + 1;
  for (let offset = 0; offset < 50; offset++) {
    const num = baseCount + offset;
    const candidate = `CODEX-INT-${year}-${String(num).padStart(5, "0")}`;
    if (certificateMemoryStore.has(candidate)) continue;
    const existing = await fsRestGetDoc("certificates", candidate).catch(() => null);
    if (!existing) return candidate;
  }
  const fallback = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `CODEX-INT-${year}-${fallback}`;
}
async function getStudentAndTasksWithFallback(studentId) {
  let studentData = null;
  let tasksList = [];
  let adminAvailable = canUseAdminFirestore();
  if (adminAvailable) {
    try {
      const [studentSnap, tasksSnap] = await Promise.all([
        adminDb.collection("internshipStudents").doc(studentId).get(),
        adminDb.collection("taskSubmissions").where("studentId", "==", studentId).limit(20).get()
      ]);
      if (studentSnap.exists) {
        studentData = studentSnap.data();
      }
      tasksList = tasksSnap.docs.map((d) => d.data());
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        adminFirestoreDisabled = true;
      }
      adminAvailable = false;
    }
  }
  if (!studentData) {
    const restStudent = await fsRestGetDoc("internshipStudents", studentId).catch(
      () => null
    );
    studentData = restStudent || studentMemoryStore.get(studentId) || null;
  }
  if (tasksList.length < 5) {
    const taskDocs = await Promise.all(
      [1, 2, 3, 4, 5].map(async (order) => {
        const subId = `${studentId}_module_${order}`;
        const restTask = await fsRestGetDoc("taskSubmissions", subId).catch(() => null);
        if (restTask) return restTask;
        return studentTaskMemoryStore.get(subId) || null;
      })
    );
    const filtered = taskDocs.filter(
      (t) => t !== null && typeof t === "object"
    );
    if (filtered.length > 0) {
      tasksList = filtered;
    }
  }
  return { studentData, tasksList, adminAvailable };
}
async function loadStudentBundle(studentId) {
  const [
    studentSnap,
    tasksSnap,
    paymentsSnap,
    certsSnap,
    lorSnap,
    ticketsSnap,
    correctionsSnap
  ] = await Promise.all([
    adminDb.collection("internshipStudents").doc(studentId).get(),
    adminDb.collection("taskSubmissions").where("studentId", "==", studentId).limit(20).get(),
    adminDb.collection("payments").where("studentId", "==", studentId).limit(20).get(),
    adminDb.collection("certificates").where("studentId", "==", studentId).limit(10).get(),
    adminDb.collection("recommendationLetters").doc(studentId).get(),
    adminDb.collection("supportTickets").where("studentId", "==", studentId).limit(25).get(),
    adminDb.collection("certificateNameCorrections").where("studentId", "==", studentId).limit(20).get()
  ]);
  if (!studentSnap.exists) return null;
  const student = serializeDoc(studentSnap.data());
  const tasks = tasksSnap.docs.map((d) => serializeDoc(d.data())).sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
  const payments = paymentsSnap.docs.map((d) => serializeDoc(d.data())).sort((a, b) => {
    const sa = Number(a.createdAt?.seconds || 0);
    const sb = Number(b.createdAt?.seconds || 0);
    return sb - sa;
  });
  const certificates = certsSnap.docs.map((d) => serializeDoc(d.data()));
  const certificate = certificates[0] || null;
  const lor = lorSnap.exists ? serializeDoc(lorSnap.data()) : null;
  const tickets = ticketsSnap.docs.map((d) => serializeDoc(d.data())).sort((a, b) => {
    const sa = Number(a.createdAt?.seconds || 0);
    const sb = Number(b.createdAt?.seconds || 0);
    return sb - sa;
  });
  const nameCorrections = correctionsSnap.docs.map((d) => serializeDoc(d.data())).sort((a, b) => {
    const sa = Number(a.submittedAt?.seconds || 0);
    const sb = Number(b.submittedAt?.seconds || 0);
    return sb - sa;
  });
  return { student, tasks, payments, certificate, lor, tickets, nameCorrections };
}
async function loadStudentBundleWithFallback(studentId) {
  let bundle = null;
  if (canUseAdminFirestore()) {
    try {
      bundle = await loadStudentBundle(studentId);
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        adminFirestoreDisabled = true;
      }
    }
  }
  if (!bundle) {
    const restStudent = await fsRestGetDoc("internshipStudents", studentId).catch(
      () => null
    );
    const student = restStudent || studentMemoryStore.get(studentId) || null;
    if (!student) return null;
    const taskResults = await Promise.all(
      [1, 2, 3, 4, 5].map(async (order) => {
        const subId = `${studentId}_module_${order}`;
        const restTask = await fsRestGetDoc("taskSubmissions", subId).catch(() => null);
        if (restTask) return restTask;
        return studentTaskMemoryStore.get(subId) || null;
      })
    );
    const tasks = taskResults.filter((t) => t !== null && typeof t === "object").sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
    let certificate = null;
    const certId = typeof student.completionCertId === "string" && student.completionCertId.trim() ? student.completionCertId.trim() : typeof student.certificateId === "string" && student.certificateId.trim() ? student.certificateId.trim() : "";
    if (certId) {
      const normalized = normalizeCertificateId(certId);
      const candidates = Array.from(
        /* @__PURE__ */ new Set([normalized, certId, normalized.replace(/[\/\-]/g, "_")])
      ).filter((c) => /^[a-zA-Z0-9_\-]{1,64}$/.test(c));
      for (const candidate of candidates) {
        const docData = await fsRestGetDoc("certificates", candidate).catch(() => null);
        if (docData) {
          certificate = docData;
          break;
        }
        if (certificateMemoryStore.has(candidate)) {
          certificate = certificateMemoryStore.get(candidate) || null;
          break;
        }
      }
    }
    const ticketIds = Array.isArray(student.ticketIds) ? student.ticketIds.map(String) : [];
    const ticketResults = await Promise.all(
      ticketIds.map((tid) => fsRestGetDoc("supportTickets", tid).catch(() => null))
    );
    const tickets = ticketResults.filter((t) => t !== null).reverse();
    const payments = paymentMemoryStore.get(studentId) || [];
    const restLor = await fsRestGetDoc("recommendationLetters", studentId).catch(
      () => null
    );
    const lor = restLor || lorMemoryStore.get(studentId) || null;
    const correctionIds = Array.isArray(student.nameCorrectionIds) ? student.nameCorrectionIds.map(String) : [];
    const restCorrections = await Promise.all(
      correctionIds.map(
        (rid) => fsRestGetDoc("certificateNameCorrections", rid).catch(() => null)
      )
    );
    const correctionMap = /* @__PURE__ */ new Map();
    for (const item of restCorrections) {
      if (item && typeof item.requestId === "string") {
        correctionMap.set(item.requestId, item);
      }
    }
    for (const [, memItem] of nameCorrectionMemoryStore.entries()) {
      if (memItem.studentId === studentId && typeof memItem.requestId === "string") {
        correctionMap.set(memItem.requestId, memItem);
      }
    }
    const nameCorrections = Array.from(correctionMap.values()).reverse();
    bundle = { student, tasks, payments, certificate, lor, tickets, nameCorrections };
  }
  return bundle;
}
async function generateNextCertificateId(db) {
  const counterRef = db.collection("counters").doc("certificates");
  const year = (/* @__PURE__ */ new Date()).getFullYear();
  try {
    const nextNum = await db.runTransaction(async (t) => {
      const snap = await t.get(counterRef);
      let current = 0;
      if (snap.exists) {
        const data = snap.data();
        current = typeof data?.currentNumber === "number" ? data.currentNumber : Number(data?.count || 0);
      } else {
        const certsSnap = await db.collection("certificates").get();
        current = certsSnap.size;
      }
      const nextVal = current + 1;
      t.set(
        counterRef,
        {
          currentNumber: nextVal,
          count: nextVal,
          year,
          updatedAt: FieldValue.serverTimestamp()
        },
        { merge: true }
      );
      return nextVal;
    });
    const paddedNum = String(nextNum).padStart(5, "0");
    const certId = `CODEX-INT-${year}-${paddedNum}`;
    return {
      displayId: certId,
      docKey: certId
    };
  } catch (err) {
    console.error("Counter transaction failed, falling back to collection size:", err);
    const certsSnap = await db.collection("certificates").get();
    const nextVal = certsSnap.size + 1;
    const paddedNum = String(nextVal).padStart(5, "0");
    const certId = `CODEX-INT-${year}-${paddedNum}`;
    return {
      displayId: certId,
      docKey: certId
    };
  }
}
function parseExpressCookies(req) {
  const raw = req.headers.cookie || "";
  const out = {};
  if (!raw) return out;
  for (const part of raw.split(";")) {
    const eqIdx = part.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}
function isExpressHttpsRequest(req) {
  if (req.secure) return true;
  const xfProto = String(req.headers["x-forwarded-proto"] || "").toLowerCase();
  return xfProto.split(",").some((p) => p.trim() === "https");
}
function buildExpressSessionCookie(refreshToken, req) {
  const maxAgeSec = Math.floor(STUDENT_REFRESH_TOKEN_TTL_MS / 1e3);
  const https = isExpressHttpsRequest(req);
  const attrs = [
    `${STUDENT_SESSION_COOKIE_NAME}=${encodeURIComponent(refreshToken)}`,
    `Max-Age=${maxAgeSec}`,
    "Path=/api",
    "HttpOnly",
    ...https ? ["Secure", "SameSite=None", "Partitioned"] : ["SameSite=Lax"]
  ];
  return attrs.join("; ");
}
function buildClearExpressSessionCookie(req) {
  const https = isExpressHttpsRequest(req);
  const attrs = [
    `${STUDENT_SESSION_COOKIE_NAME}=`,
    "Max-Age=0",
    "Expires=Thu, 01 Jan 1970 00:00:00 GMT",
    "Path=/api",
    "HttpOnly",
    ...https ? ["Secure", "SameSite=None", "Partitioned"] : ["SameSite=Lax"]
  ];
  return attrs.join("; ");
}
function verifyExpressCookieOriginSafety(req) {
  const host = req.headers.host || "";
  const originHeader = req.headers.origin;
  const allowedList = (process.env.ALLOWED_ORIGINS || "").split(",").map((item) => item.trim()).filter(Boolean);
  const matchesHost = (candidateOrigin) => {
    try {
      const parsed = new URL(candidateOrigin);
      if (host && parsed.host === host) return true;
    } catch {
      return false;
    }
    return allowedList.includes(candidateOrigin);
  };
  if (typeof originHeader === "string" && originHeader) {
    return matchesHost(originHeader);
  }
  const secFetchSite = String(req.headers["sec-fetch-site"] || "").toLowerCase();
  if (secFetchSite === "cross-site") {
    const referer = req.headers.referer;
    if (typeof referer === "string" && referer) {
      return matchesHost(referer);
    }
    return false;
  }
  return true;
}
function signStudentToken(studentId, email) {
  const now = Date.now();
  const payload = {
    studentId,
    email: email.toLowerCase(),
    typ: "access",
    iat: now,
    exp: now + STUDENT_ACCESS_TOKEN_TTL_MS
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}
function signStudentRefreshToken(studentId, email) {
  const now = Date.now();
  const payload = {
    studentId,
    email: email.toLowerCase(),
    typ: "refresh",
    iat: now,
    exp: now + STUDENT_REFRESH_TOKEN_TTL_MS
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}
function verifyStudentToken(token, expectedTyp = "access") {
  const clean = token.trim();
  if (!clean || clean.startsWith("codex_fs.")) return null;
  const parts = clean.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac("sha256", SESSION_SECRET).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    );
    const now = Date.now();
    if (!parsed || typeof parsed.studentId !== "string" || !/^[a-zA-Z0-9_-]{4,128}$/.test(parsed.studentId) || typeof parsed.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parsed.email) || typeof parsed.exp !== "number" || !Number.isFinite(parsed.exp) || parsed.exp <= now || parsed.iat !== void 0 && (typeof parsed.iat !== "number" || !Number.isFinite(parsed.iat) || parsed.iat > now + 6e4)) {
      return null;
    }
    if (expectedTyp === "refresh") {
      if (parsed.typ !== "refresh") return null;
    } else {
      if (parsed.typ !== void 0 && parsed.typ !== "access") {
        return null;
      }
      if (parsed.typ === void 0 && parsed.exp - now > STUDENT_ACCESS_TOKEN_TTL_MS + 6e4) {
        return null;
      }
    }
    return {
      studentId: parsed.studentId,
      email: parsed.email.toLowerCase(),
      exp: parsed.exp,
      iat: parsed.iat,
      typ: parsed.typ || "access"
    };
  } catch {
    return null;
  }
}
function requireStudentAuth(req, res, next) {
  let token = "";
  const header = req.headers.authorization || "";
  if (header.startsWith("Bearer ")) {
    token = header.slice(7).trim();
  } else if (typeof req.body?.token === "string" && req.body.token.trim()) {
    token = req.body.token.trim();
  }
  if (!token) {
    return res.status(401).json({ error: "Student session authorization required." });
  }
  const payload = verifyStudentToken(token, "access");
  if (!payload) {
    return res.status(401).json({
      error: "Session expired or invalid. Please log in with email and mobile number."
    });
  }
  req.studentAuth = payload;
  return next();
}
async function requireFirebaseAdmin(req, res, next) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Administrator Firebase ID token required." });
  }
  try {
    const decoded = await adminAuth.verifyIdToken(header.slice(7).trim());
    const authorized = decoded.email_verified === true && decoded.email?.toLowerCase() === CODEX_ENTERPRISE.adminEmail.toLowerCase();
    if (!authorized) {
      return res.status(403).json({
        error: "Forbidden: verified administrator credentials required."
      });
    }
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired Firebase ID token." });
  }
}
function formatIsoDate(d) {
  return d.toISOString().slice(0, 10);
}
function serializeDoc(data) {
  const out = {};
  for (const [k, v] of Object.entries(data)) {
    if (v && typeof v === "object" && typeof v.toDate === "function") {
      const dt = v.toDate();
      out[k] = {
        seconds: Math.floor(dt.getTime() / 1e3),
        nanoseconds: 0
      };
    } else {
      out[k] = v;
    }
  }
  return out;
}
async function getAuthoritativeSettings() {
  if (canUseAdminFirestore()) {
    try {
      const snap = await adminDb.collection("settings").doc("public").get();
      if (snap.exists) {
        const d = snap.data() || {};
        return {
          certificateFeeInr: typeof d.certificateFeeInr === "number" && d.certificateFeeInr >= 1 ? d.certificateFeeInr : DEFAULT_SETTINGS.certificateFeeInr,
          domains: Array.isArray(d.domains) && d.domains.length > 0 ? d.domains.map(String) : DEFAULT_SETTINGS.domains,
          companyPhone: typeof d.companyPhone === "string" && d.companyPhone ? d.companyPhone : DEFAULT_SETTINGS.companyPhone,
          companyEmail: normalizeCompanyEmail(d.companyEmail),
          companyAddress: typeof d.companyAddress === "string" && d.companyAddress ? d.companyAddress : DEFAULT_SETTINGS.companyAddress,
          companyWebsite: typeof d.companyWebsite === "string" && d.companyWebsite ? d.companyWebsite : DEFAULT_SETTINGS.companyWebsite,
          signatoryName: typeof d.signatoryName === "string" && d.signatoryName ? d.signatoryName : DEFAULT_SETTINGS.signatoryName,
          signatoryTitle: typeof d.signatoryTitle === "string" && d.signatoryTitle ? d.signatoryTitle : DEFAULT_SETTINGS.signatoryTitle,
          certificateSubtitle: typeof d.certificateSubtitle === "string" && d.certificateSubtitle ? d.certificateSubtitle : DEFAULT_SETTINGS.certificateSubtitle
        };
      }
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        adminFirestoreDisabled = true;
      }
    }
  }
  try {
    const restSettings = await fsRestGetDoc("settings", "public");
    if (restSettings) {
      return {
        certificateFeeInr: typeof restSettings.certificateFeeInr === "number" && restSettings.certificateFeeInr >= 1 ? restSettings.certificateFeeInr : DEFAULT_SETTINGS.certificateFeeInr,
        domains: Array.isArray(restSettings.domains) && restSettings.domains.length > 0 ? restSettings.domains.map(String) : DEFAULT_SETTINGS.domains,
        companyPhone: typeof restSettings.companyPhone === "string" && restSettings.companyPhone ? restSettings.companyPhone : DEFAULT_SETTINGS.companyPhone,
        companyEmail: normalizeCompanyEmail(restSettings.companyEmail),
        companyAddress: typeof restSettings.companyAddress === "string" && restSettings.companyAddress ? restSettings.companyAddress : DEFAULT_SETTINGS.companyAddress,
        companyWebsite: typeof restSettings.companyWebsite === "string" && restSettings.companyWebsite ? restSettings.companyWebsite : DEFAULT_SETTINGS.companyWebsite,
        signatoryName: typeof restSettings.signatoryName === "string" && restSettings.signatoryName ? restSettings.signatoryName : DEFAULT_SETTINGS.signatoryName,
        signatoryTitle: typeof restSettings.signatoryTitle === "string" && restSettings.signatoryTitle ? restSettings.signatoryTitle : DEFAULT_SETTINGS.signatoryTitle,
        certificateSubtitle: typeof restSettings.certificateSubtitle === "string" && restSettings.certificateSubtitle ? restSettings.certificateSubtitle : DEFAULT_SETTINGS.certificateSubtitle
      };
    }
  } catch {
  }
  return DEFAULT_SETTINGS;
}
var LIVE_FEED_CACHE_TTL_MS = 45e3;
var liveFeedCache = null;
var devLiveSettingsMemory = null;
function clearLiveFeedCache() {
  liveFeedCache = null;
}
async function getLiveNotificationSettings() {
  if (canUseAdminFirestore()) {
    try {
      const snap = await adminDb.collection("settings").doc("live_notifications").get();
      if (snap.exists) {
        return normalizeLiveNotificationSettings(
          serializeDoc(snap.data() || {}),
          DEFAULT_SETTINGS.domains
        );
      }
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        adminFirestoreDisabled = true;
      }
    }
  }
  if (devLiveSettingsMemory) {
    return devLiveSettingsMemory;
  }
  return {
    ...DEFAULT_LIVE_NOTIFICATION_SETTINGS,
    allowedDomains: [...DEFAULT_LIVE_NOTIFICATION_SETTINGS.allowedDomains]
  };
}
var rewardsPopupCache = null;
var devRewardsPopupMemory = null;
function clearRewardsPopupCache() {
  rewardsPopupCache = null;
}
async function getRewardsPopupSettings() {
  const now = Date.now();
  if (rewardsPopupCache && now < rewardsPopupCache.expiresAt) {
    return rewardsPopupCache.settings;
  }
  if (canUseAdminFirestore()) {
    try {
      const snap = await adminDb.collection("settings").doc("rewards_popup").get();
      if (snap.exists) {
        const normalized = normalizeRewardsPopupSettings(
          serializeDoc(snap.data() || {})
        );
        rewardsPopupCache = {
          expiresAt: now + LIVE_FEED_CACHE_TTL_MS,
          settings: normalized
        };
        return normalized;
      }
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        adminFirestoreDisabled = true;
      }
    }
  }
  if (devRewardsPopupMemory) {
    return devRewardsPopupMemory;
  }
  return cloneDefaultRewardsPopupSettings();
}
async function getPublicLiveRegistrations() {
  const now = Date.now();
  if (liveFeedCache && now < liveFeedCache.expiresAt) {
    return liveFeedCache.payload;
  }
  const settings = await getLiveNotificationSettings();
  if (!settings.enabled) {
    const disabledPayload = {
      enabled: false,
      frequencySeconds: settings.frequencySeconds,
      allowApplicantNames: false,
      registrations: [],
      sourceStatus: "disabled_by_admin"
    };
    liveFeedCache = { expiresAt: now + LIVE_FEED_CACHE_TTL_MS, payload: disabledPayload };
    return disabledPayload;
  }
  if (!canUseAdminFirestore()) {
    return {
      enabled: settings.enabled,
      frequencySeconds: settings.frequencySeconds,
      allowApplicantNames: settings.allowApplicantNames,
      registrations: [],
      sourceStatus: "service_account_required"
    };
  }
  try {
    const snap = await adminDb.collection("internshipStudents").orderBy("createdAt", "desc").limit(20).get();
    const registrations = [];
    const seenIds = /* @__PURE__ */ new Set();
    for (const docSnap of snap.docs) {
      const opaqueId = crypto.createHash("sha256").update(`live_reg:${docSnap.id}`).digest("hex").slice(0, 16);
      if (seenIds.has(opaqueId)) continue;
      const sanitized = buildSanitizedRegistrationItem({
        opaqueId,
        studentData: serializeDoc(docSnap.data() || {}),
        settings
      });
      if (!sanitized) continue;
      seenIds.add(opaqueId);
      registrations.push(sanitized);
      if (registrations.length >= 10) break;
    }
    const payload = {
      enabled: true,
      frequencySeconds: settings.frequencySeconds,
      allowApplicantNames: settings.allowApplicantNames,
      registrations,
      sourceStatus: registrations.length > 0 ? "live_firestore" : "no_recent_registrations"
    };
    liveFeedCache = { expiresAt: now + LIVE_FEED_CACHE_TTL_MS, payload };
    return payload;
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      adminFirestoreDisabled = true;
    }
    return {
      enabled: settings.enabled,
      frequencySeconds: settings.frequencySeconds,
      allowApplicantNames: settings.allowApplicantNames,
      registrations: [],
      sourceStatus: "unavailable"
    };
  }
}
function isStudentCertificateAlreadyUnlocked(studentData) {
  const hasCertId = Boolean(
    typeof studentData.completionCertId === "string" && studentData.completionCertId.trim() || typeof studentData.certificateId === "string" && studentData.certificateId.trim()
  );
  return hasCertId && (studentData.paymentStatus === "paid" || studentData.certificatePaymentStatus === "paid" || studentData.certificateUnlocked === true || studentData.certificateStatus === "Issued");
}
function deriveLorCodeServer(displayCertId, studentData, existingLor) {
  if (existingLor && typeof existingLor.lorCode === "string" && existingLor.lorCode.trim().length >= 6) {
    return existingLor.lorCode.trim();
  }
  if (typeof studentData.lorCode === "string" && studentData.lorCode.trim().length >= 6) {
    return studentData.lorCode.trim();
  }
  const cleanCert = displayCertId.trim().toUpperCase();
  if (/^CODEX-INT-/i.test(cleanCert)) {
    return cleanCert.replace(/^CODEX-INT-/i, "CODEX-LOR-");
  }
  const year = (/* @__PURE__ */ new Date()).getFullYear();
  const suffix = cleanCert.replace(/[^A-Z0-9]/g, "").slice(-6) || crypto.randomBytes(3).toString("hex").toUpperCase();
  return `CODEX-LOR-${year}-${suffix}`;
}
function buildFactualLorSummaryServer(params) {
  const { studentName, internshipDomain, approvedTitles } = params;
  const count = approvedTitles.length;
  if (count > 0) {
    const listed = approvedTitles.slice(0, 5).join(", ");
    return `${studentName} successfully completed ${count} verified internship project module${count === 1 ? "" : "s"} in ${internshipDomain}, including ${listed}, meeting all program submission and review requirements.`;
  }
  return `${studentName} successfully completed the structured ${internshipDomain} internship program at Codex Solutions and Technologies, fulfilling all assigned project submissions and completion milestones.`;
}
async function ensureVerifiedLorRecordServer(params) {
  const {
    studentId,
    studentData,
    tasksList = [],
    displayCertId,
    paymentId,
    adminAvailable
  } = params;
  const issueDate = params.issueDate || formatIsoDate(/* @__PURE__ */ new Date());
  const period = computeInclusive30DayPeriod(
    typeof studentData.internshipStartDate === "string" ? studentData.internshipStartDate : void 0
  );
  let existingLor = null;
  if (adminAvailable && canUseAdminFirestore()) {
    try {
      const snap = await adminDb.collection("recommendationLetters").doc(studentId).get();
      if (snap.exists) existingLor = serializeDoc(snap.data());
    } catch (err) {
      if (isPermissionDeniedError(err)) adminFirestoreDisabled = true;
    }
  }
  if (!existingLor) {
    existingLor = await fsRestGetDoc("recommendationLetters", studentId).catch(() => null) || lorMemoryStore.get(studentId) || null;
  }
  const lorCode = deriveLorCodeServer(displayCertId, studentData, existingLor);
  const lorIssuedDate = existingLor && typeof existingLor.issuedDate === "string" && existingLor.issuedDate.trim() ? existingLor.issuedDate.trim() : typeof studentData.lorIssuedDate === "string" && studentData.lorIssuedDate.trim() ? studentData.lorIssuedDate.trim() : issueDate;
  const approvedTasks = tasksList.filter((t) => t.status === "approved").sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
  const approvedTaskTitles = approvedTasks.map((t) => String(t.title || "").trim().slice(0, 120)).filter(Boolean).slice(0, 10);
  const approvedTasksCount = approvedTasks.length || 5;
  const studentName = String(studentData.fullName || "Intern").slice(0, 120);
  const internshipDomain = String(
    studentData.internshipDomain || "Software Technology"
  ).slice(0, 100);
  const defaultSummary = buildFactualLorSummaryServer({
    studentName,
    internshipDomain,
    approvedTitles: approvedTaskTitles
  }).slice(0, 1200);
  if (existingLor && existingLor.status === "approved" && typeof existingLor.lorCode === "string" && existingLor.lorCode.trim().length >= 6) {
    lorMemoryStore.set(studentId, existingLor);
    return {
      lorCode: existingLor.lorCode.trim(),
      lorIssuedDate,
      lorRecord: existingLor
    };
  }
  const lorPayload = {
    lorId: studentId,
    lorCode,
    studentId,
    studentCode: String(studentData.studentCode || "COD-INTERN").slice(0, 32),
    studentName,
    studentEmail: String(studentData.email || "").slice(0, 160),
    college: String(studentData.college || "Academic Institution").slice(0, 160),
    internshipDomain,
    internshipStartDate: period.startIso,
    internshipEndDate: period.endIso,
    purpose: existingLor && typeof existingLor.purpose === "string" && existingLor.purpose.trim().length >= 2 ? existingLor.purpose.trim().slice(0, 200) : "Internship Completion & Career Opportunities",
    studentNotes: existingLor && typeof existingLor.studentNotes === "string" ? existingLor.studentNotes.slice(0, 600) : "",
    status: "approved",
    adminRemarks: existingLor && typeof existingLor.adminRemarks === "string" && existingLor.adminRemarks.trim() ? existingLor.adminRemarks.slice(0, 800) : "Automatically unlocked upon verified completion certificate payment.",
    performanceSummary: existingLor && typeof existingLor.performanceSummary === "string" && existingLor.performanceSummary.trim() ? existingLor.performanceSummary.slice(0, 1200) : defaultSummary,
    issuedDate: lorIssuedDate,
    reviewedBy: existingLor && typeof existingLor.reviewedBy === "string" && existingLor.reviewedBy.trim() ? existingLor.reviewedBy.slice(0, 160) : "Codex Solutions Verification System",
    certificateId: displayCertId,
    paymentId: String(paymentId || "").slice(0, 100),
    approvedTasksCount,
    approvedTaskTitles,
    autoUnlocked: true
  };
  let persisted = false;
  if (adminAvailable && canUseAdminFirestore()) {
    try {
      const lorRef = adminDb.collection("recommendationLetters").doc(studentId);
      await lorRef.set(
        {
          ...lorPayload,
          ...existingLor ? {} : { requestedAt: FieldValue.serverTimestamp() },
          updatedAt: FieldValue.serverTimestamp()
        },
        { merge: true }
      );
      persisted = true;
    } catch (err) {
      if (isPermissionDeniedError(err)) adminFirestoreDisabled = true;
    }
  }
  if (!persisted) {
    try {
      if (!existingLor) {
        await fsRestCommit([
          {
            update: {
              name: `${FIRESTORE_DOC_PREFIX}/recommendationLetters/${studentId}`,
              fields: encodeFsFields(lorPayload)
            },
            currentDocument: { exists: false },
            updateTransforms: [
              { fieldPath: "requestedAt", setToServerValue: "REQUEST_TIME" },
              { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }
            ]
          }
        ]);
      } else {
        await fsRestCommit([
          {
            update: {
              name: `${FIRESTORE_DOC_PREFIX}/recommendationLetters/${studentId}`,
              fields: encodeFsFields({
                status: "approved",
                lorCode,
                adminRemarks: lorPayload.adminRemarks,
                performanceSummary: lorPayload.performanceSummary,
                issuedDate: lorIssuedDate,
                reviewedBy: lorPayload.reviewedBy,
                certificateId: displayCertId,
                paymentId: lorPayload.paymentId,
                approvedTasksCount,
                approvedTaskTitles,
                autoUnlocked: true
              })
            },
            updateMask: {
              fieldPaths: [
                "status",
                "lorCode",
                "adminRemarks",
                "performanceSummary",
                "issuedDate",
                "reviewedBy",
                "certificateId",
                "paymentId",
                "approvedTasksCount",
                "approvedTaskTitles",
                "autoUnlocked"
              ]
            },
            updateTransforms: [
              { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }
            ]
          }
        ]);
      }
    } catch {
    }
  }
  const nowSeconds = Math.floor(Date.now() / 1e3);
  const fullLorRecord = {
    ...lorPayload,
    requestedAt: existingLor?.requestedAt || { seconds: nowSeconds, nanoseconds: 0 },
    updatedAt: { seconds: nowSeconds, nanoseconds: 0 }
  };
  lorMemoryStore.set(studentId, fullLorRecord);
  return { lorCode, lorIssuedDate, lorRecord: fullLorRecord };
}
async function finalizeVerifiedCertificatePayment(params) {
  const {
    studentId,
    studentData,
    tasksList = [],
    orderId,
    paymentId,
    amountInr,
    adminAvailable
  } = params;
  const period = computeInclusive30DayPeriod(
    typeof studentData.internshipStartDate === "string" ? studentData.internshipStartDate : void 0
  );
  const issueDate = formatIsoDate(/* @__PURE__ */ new Date());
  let displayCertId = "";
  let docKey = "";
  const existingCertRaw = typeof studentData.completionCertId === "string" && studentData.completionCertId.trim() ? studentData.completionCertId.trim() : typeof studentData.certificateId === "string" && studentData.certificateId.trim() ? studentData.certificateId.trim() : "";
  let useAdmin = adminAvailable && canUseAdminFirestore();
  if (existingCertRaw) {
    const existingNormalized = normalizeCertificateId(existingCertRaw);
    displayCertId = existingNormalized;
    docKey = /^CODEX-INT-/i.test(existingNormalized) ? existingNormalized : existingNormalized.replace(/[\/\-]/g, "_");
  } else if (useAdmin) {
    try {
      const nextCert = await generateNextCertificateId(adminDb);
      displayCertId = nextCert.displayId;
      docKey = nextCert.docKey;
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        adminFirestoreDisabled = true;
      }
      useAdmin = false;
      displayCertId = await generateUniqueRestCertificateId();
      docKey = displayCertId;
    }
  } else {
    displayCertId = await generateUniqueRestCertificateId();
    docKey = displayCertId;
  }
  const certPayload = {
    certificateId: displayCertId,
    studentId,
    studentCode: String(studentData.studentCode || "COD-INTERN"),
    studentName: String(studentData.fullName || "Intern"),
    college: String(studentData.college || "Academic Institution"),
    internshipDomain: String(studentData.internshipDomain || "Software Technology"),
    startDate: period.startIso,
    endDate: period.endIso,
    issueDate,
    paymentId,
    kind: "COMPLETION",
    status: "VERIFIED",
    downloadCount: 0,
    reissueCount: 0
  };
  const existingLorHint = lorMemoryStore.get(studentId) || null;
  const prelimLorCode = deriveLorCodeServer(displayCertId, studentData, existingLorHint);
  const prelimLorDate = typeof studentData.lorIssuedDate === "string" && studentData.lorIssuedDate.trim() ? studentData.lorIssuedDate.trim() : issueDate;
  let adminWriteSucceeded = false;
  if (useAdmin) {
    try {
      const paymentRef = adminDb.collection("payments").doc(orderId);
      const studentRef = adminDb.collection("internshipStudents").doc(studentId);
      const certRef = adminDb.collection("certificates").doc(docKey);
      const lorRef = adminDb.collection("recommendationLetters").doc(studentId);
      const [existingCertSnap, existingPaymentSnap, existingLorSnap] = await Promise.all([certRef.get(), paymentRef.get(), lorRef.get()]);
      const existingLorData = existingLorSnap.exists ? existingLorSnap.data() : null;
      const finalLorCode = deriveLorCodeServer(
        displayCertId,
        studentData,
        existingLorData
      );
      const finalLorDate = existingLorData && typeof existingLorData.issuedDate === "string" && existingLorData.issuedDate.trim() ? existingLorData.issuedDate.trim() : prelimLorDate;
      const approvedTasks = tasksList.filter((t) => t.status === "approved").sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
      const approvedTaskTitles = approvedTasks.map((t) => String(t.title || "").trim().slice(0, 120)).filter(Boolean).slice(0, 10);
      const approvedTasksCount = approvedTasks.length || 5;
      const defaultSummary = buildFactualLorSummaryServer({
        studentName: String(studentData.fullName || "Intern").slice(0, 120),
        internshipDomain: String(
          studentData.internshipDomain || "Software Technology"
        ).slice(0, 100),
        approvedTitles: approvedTaskTitles
      }).slice(0, 1200);
      const batch = adminDb.batch();
      batch.set(
        paymentRef,
        {
          paymentId: orderId,
          studentId,
          studentCode: String(studentData.studentCode || "").slice(0, 32),
          studentName: String(studentData.fullName || "").slice(0, 120),
          studentEmail: String(studentData.email || "").slice(0, 160),
          internshipDomain: String(studentData.internshipDomain || "").slice(0, 100),
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          amountInr,
          currency: "INR",
          status: "paid",
          failureReason: "",
          certificateId: displayCertId,
          certificateUnlocked: true,
          lorUnlocked: true,
          lorCode: finalLorCode,
          verifiedAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
          ...existingPaymentSnap.exists ? {} : { createdAt: FieldValue.serverTimestamp() }
        },
        { merge: true }
      );
      if (!existingCertSnap.exists) {
        batch.set(certRef, {
          ...certPayload,
          lastDownloadedAt: null,
          issuedAt: FieldValue.serverTimestamp()
        });
      }
      if (!(existingLorData && existingLorData.status === "approved" && typeof existingLorData.lorCode === "string" && existingLorData.lorCode.trim().length >= 6)) {
        batch.set(
          lorRef,
          {
            lorId: studentId,
            lorCode: finalLorCode,
            studentId,
            studentCode: String(studentData.studentCode || "COD-INTERN").slice(0, 32),
            studentName: String(studentData.fullName || "Intern").slice(0, 120),
            studentEmail: String(studentData.email || "").slice(0, 160),
            college: String(studentData.college || "Academic Institution").slice(0, 160),
            internshipDomain: String(
              studentData.internshipDomain || "Software Technology"
            ).slice(0, 100),
            internshipStartDate: period.startIso,
            internshipEndDate: period.endIso,
            purpose: existingLorData && typeof existingLorData.purpose === "string" && existingLorData.purpose.trim().length >= 2 ? existingLorData.purpose.trim().slice(0, 200) : "Internship Completion & Career Opportunities",
            studentNotes: existingLorData && typeof existingLorData.studentNotes === "string" ? existingLorData.studentNotes.slice(0, 600) : "",
            status: "approved",
            adminRemarks: existingLorData && typeof existingLorData.adminRemarks === "string" && existingLorData.adminRemarks.trim() ? existingLorData.adminRemarks.slice(0, 800) : "Automatically unlocked upon verified completion certificate payment.",
            performanceSummary: existingLorData && typeof existingLorData.performanceSummary === "string" && existingLorData.performanceSummary.trim() ? existingLorData.performanceSummary.slice(0, 1200) : defaultSummary,
            issuedDate: finalLorDate,
            reviewedBy: existingLorData && typeof existingLorData.reviewedBy === "string" && existingLorData.reviewedBy.trim() ? existingLorData.reviewedBy.slice(0, 160) : "Codex Solutions Verification System",
            certificateId: displayCertId,
            paymentId,
            approvedTasksCount,
            approvedTaskTitles,
            autoUnlocked: true,
            ...existingLorSnap.exists ? {} : { requestedAt: FieldValue.serverTimestamp() },
            updatedAt: FieldValue.serverTimestamp()
          },
          { merge: true }
        );
      }
      batch.update(studentRef, {
        internshipStatus: "completed",
        certificatePreference: "requested",
        paymentStatus: "paid",
        certificateStatus: "Issued",
        completionCertId: displayCertId,
        certificateId: displayCertId,
        certificatePaymentStatus: "paid",
        certificateUnlocked: true,
        lorUnlocked: true,
        lorStatus: "approved",
        lorCode: finalLorCode,
        lorIssuedDate: finalLorDate,
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        paymentVerifiedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp()
      });
      await batch.commit();
      adminWriteSucceeded = true;
    } catch (adminErr) {
      if (isPermissionDeniedError(adminErr)) {
        adminFirestoreDisabled = true;
      }
      console.warn("Admin Firestore batch failed, falling back to Firestore REST:", adminErr);
      adminWriteSucceeded = false;
    }
  }
  if (!adminWriteSucceeded) {
    if (studentData.internshipStatus !== "completed") {
      await fsRestCommit([
        {
          update: {
            name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
            fields: encodeFsFields({
              internshipStatus: "completed",
              paymentStatus: "unlocked",
              certificateStatus: "Unlocked"
            })
          },
          updateMask: {
            fieldPaths: ["internshipStatus", "paymentStatus", "certificateStatus"]
          },
          updateTransforms: [
            { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }
          ]
        }
      ]).catch(() => null);
    }
    const existingCertDoc = await fsRestGetDoc("certificates", docKey).catch(
      () => null
    );
    if (!existingCertDoc) {
      try {
        await fsRestCommit([
          {
            update: {
              name: `${FIRESTORE_DOC_PREFIX}/certificates/${docKey}`,
              fields: encodeFsFields(certPayload)
            },
            currentDocument: { exists: false },
            updateTransforms: [
              { fieldPath: "issuedAt", setToServerValue: "REQUEST_TIME" }
            ]
          }
        ]);
      } catch (certErr) {
        const afterCheck = await fsRestGetDoc("certificates", docKey).catch(() => null);
        if (!afterCheck) {
          throw certErr;
        }
      }
    }
    try {
      await fsRestCommit([
        {
          update: {
            name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
            fields: encodeFsFields({
              certificatePreference: "requested",
              paymentStatus: "paid",
              certificateStatus: "Issued",
              completionCertId: displayCertId,
              certificateId: displayCertId,
              certificatePaymentStatus: "paid",
              certificateUnlocked: true,
              lorUnlocked: true,
              lorStatus: "approved",
              lorCode: prelimLorCode,
              lorIssuedDate: prelimLorDate,
              razorpayOrderId: orderId,
              razorpayPaymentId: paymentId
            })
          },
          updateMask: {
            fieldPaths: [
              "certificatePreference",
              "paymentStatus",
              "certificateStatus",
              "completionCertId",
              "certificateId",
              "certificatePaymentStatus",
              "certificateUnlocked",
              "lorUnlocked",
              "lorStatus",
              "lorCode",
              "lorIssuedDate",
              "razorpayOrderId",
              "razorpayPaymentId"
            ]
          },
          updateTransforms: [
            { fieldPath: "paymentVerifiedAt", setToServerValue: "REQUEST_TIME" },
            { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }
          ]
        }
      ]);
    } catch {
      try {
        await fsRestCommit([
          {
            update: {
              name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
              fields: encodeFsFields({
                certificatePreference: "requested",
                paymentStatus: "paid",
                certificateStatus: "Issued",
                completionCertId: displayCertId,
                certificateId: displayCertId,
                certificatePaymentStatus: "paid",
                certificateUnlocked: true,
                razorpayOrderId: orderId,
                razorpayPaymentId: paymentId
              })
            },
            updateMask: {
              fieldPaths: [
                "certificatePreference",
                "paymentStatus",
                "certificateStatus",
                "completionCertId",
                "certificateId",
                "certificatePaymentStatus",
                "certificateUnlocked",
                "razorpayOrderId",
                "razorpayPaymentId"
              ]
            },
            updateTransforms: [
              { fieldPath: "paymentVerifiedAt", setToServerValue: "REQUEST_TIME" },
              { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }
            ]
          }
        ]);
      } catch {
        await fsRestCommit([
          {
            update: {
              name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
              fields: encodeFsFields({
                certificatePreference: "requested",
                paymentStatus: "paid",
                certificateStatus: "Issued",
                completionCertId: displayCertId
              })
            },
            updateMask: {
              fieldPaths: [
                "certificatePreference",
                "paymentStatus",
                "certificateStatus",
                "completionCertId"
              ]
            },
            updateTransforms: [
              { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }
            ]
          }
        ]);
      }
    }
  }
  const ensuredLor = await ensureVerifiedLorRecordServer({
    studentId,
    studentData: { ...studentData, lorCode: prelimLorCode, lorIssuedDate: prelimLorDate },
    tasksList,
    displayCertId,
    paymentId,
    issueDate: prelimLorDate,
    adminAvailable
  });
  const nowSeconds = Math.floor(Date.now() / 1e3);
  const paymentRecord = {
    paymentId: orderId,
    studentId,
    studentCode: String(studentData.studentCode || "").slice(0, 32),
    studentName: String(studentData.fullName || "").slice(0, 120),
    studentEmail: String(studentData.email || "").slice(0, 160),
    internshipDomain: String(studentData.internshipDomain || "").slice(0, 100),
    razorpayOrderId: orderId,
    razorpayPaymentId: paymentId,
    amountInr,
    currency: "INR",
    status: "paid",
    failureReason: "",
    certificateId: displayCertId,
    certificateUnlocked: true,
    lorUnlocked: true,
    lorCode: ensuredLor.lorCode,
    verifiedAt: { seconds: nowSeconds, nanoseconds: 0 },
    createdAt: { seconds: nowSeconds, nanoseconds: 0 },
    updatedAt: { seconds: nowSeconds, nanoseconds: 0 }
  };
  const existingPayments = paymentMemoryStore.get(studentId) || [];
  paymentMemoryStore.set(studentId, [
    paymentRecord,
    ...existingPayments.filter((p) => p.paymentId !== orderId)
  ]);
  certificateMemoryStore.set(displayCertId, certPayload);
  certificateMemoryStore.set(docKey, certPayload);
  const curStudent = studentMemoryStore.get(studentId) || studentData;
  studentMemoryStore.set(studentId, {
    ...curStudent,
    internshipStatus: "completed",
    certificatePreference: "requested",
    paymentStatus: "paid",
    certificateStatus: "Issued",
    completionCertId: displayCertId,
    certificateId: displayCertId,
    certificatePaymentStatus: "paid",
    certificateUnlocked: true,
    lorUnlocked: true,
    lorStatus: "approved",
    lorCode: ensuredLor.lorCode,
    lorIssuedDate: ensuredLor.lorIssuedDate,
    razorpayOrderId: orderId,
    razorpayPaymentId: paymentId
  });
  return {
    displayCertId,
    docKey,
    lorCode: ensuredLor.lorCode,
    lorIssuedDate: ensuredLor.lorIssuedDate
  };
}
function createApiApp(options = {}) {
  const { includeCatchAll = true } = options;
  const app = express();
  app.use((req, _res, next) => {
    const anyReq = req;
    if (anyReq.body !== void 0) {
      if (anyReq.body !== null && typeof anyReq.body === "object" && !Buffer.isBuffer(anyReq.body)) {
        anyReq._body = true;
      } else if (typeof anyReq.body === "string") {
        const trimmed = anyReq.body.trim();
        if (!trimmed) {
          anyReq.body = {};
          anyReq._body = true;
        } else if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
          try {
            anyReq.body = JSON.parse(trimmed);
            anyReq._body = true;
          } catch {
          }
        }
      } else if (Buffer.isBuffer(anyReq.body)) {
        const str = anyReq.body.toString("utf8").trim();
        if (!str) {
          anyReq.body = {};
          anyReq._body = true;
        } else {
          try {
            anyReq.body = JSON.parse(str);
            anyReq._body = true;
          } catch {
          }
        }
      } else if (anyReq.body === null) {
        anyReq.body = {};
        anyReq._body = true;
      }
    }
    next();
  });
  app.use(express.json({ limit: "100kb" }));
  app.use("/api", (_req, res, next) => {
    res.setHeader(
      "Cache-Control",
      "no-store, no-cache, must-revalidate, proxy-revalidate"
    );
    next();
  });
  app.get("/api/health", async (_req, res) => {
    try {
      const rzp = getRazorpayCredentials();
      console.log("[Razorpay Env Check /api/health]", {
        RAZORPAY_KEY_ID_EXISTS: rzp.hasKeyId,
        RAZORPAY_KEY_SECRET_EXISTS: rzp.hasKeySecret,
        VERCEL_ENV: process.env.VERCEL_ENV || "local"
      });
      let firestoreStatus = "rest_connected";
      if (canUseAdminFirestore()) {
        try {
          await adminDb.collection("test").doc("connection").get();
          firestoreStatus = "connected";
        } catch (err) {
          if (isPermissionDeniedError(err)) {
            adminFirestoreDisabled = true;
            firestoreStatus = "rest_connected";
          } else {
            firestoreStatus = "error";
          }
        }
      }
      return res.json({
        ok: true,
        projectId: firebaseConfig.projectId,
        firestoreStatus,
        razorpayConfigured: rzp.configured,
        razorpayKeyIdExists: rzp.hasKeyId,
        razorpayKeySecretExists: rzp.hasKeySecret,
        razorpayKeyIdValid: rzp.keyIdValid
      });
    } catch (err) {
      return respondFirestoreError(res, err, "Health check failed.");
    }
  });
  app.get("/api/config/public", async (_req, res) => {
    try {
      const settings = await getAuthoritativeSettings();
      const rzp = getRazorpayCredentials();
      console.log("[Razorpay Env Check /api/config/public]", {
        RAZORPAY_KEY_ID_EXISTS: rzp.hasKeyId,
        RAZORPAY_KEY_SECRET_EXISTS: rzp.hasKeySecret,
        VERCEL_ENV: process.env.VERCEL_ENV || "local"
      });
      return res.json({
        razorpayKeyId: rzp.keyId,
        razorpayConfigured: rzp.configured,
        razorpayKeyIdExists: rzp.hasKeyId,
        razorpayKeySecretExists: rzp.hasKeySecret,
        razorpayKeyIdValid: rzp.keyIdValid,
        settings
      });
    } catch {
      const rzp = getRazorpayCredentials();
      return res.json({
        razorpayKeyId: rzp.keyId,
        razorpayConfigured: rzp.configured,
        razorpayKeyIdExists: rzp.hasKeyId,
        razorpayKeySecretExists: rzp.hasKeySecret,
        razorpayKeyIdValid: rzp.keyIdValid,
        settings: DEFAULT_SETTINGS
      });
    }
  });
  app.get("/api/settings/public", async (_req, res) => {
    try {
      const settings = await getAuthoritativeSettings();
      return res.json(settings);
    } catch {
      return res.json(DEFAULT_SETTINGS);
    }
  });
  app.get("/api/public/live-registrations", async (_req, res) => {
    try {
      const payload = await getPublicLiveRegistrations();
      return res.json(payload);
    } catch {
      return res.json({
        enabled: true,
        frequencySeconds: DEFAULT_LIVE_NOTIFICATION_SETTINGS.frequencySeconds,
        allowApplicantNames: false,
        registrations: [],
        sourceStatus: "unavailable"
      });
    }
  });
  app.get("/api/public/rewards-popup", async (_req, res) => {
    try {
      const settings = await getRewardsPopupSettings();
      return res.json({ settings });
    } catch {
      return res.json({ settings: cloneDefaultRewardsPopupSettings() });
    }
  });
  const ACCESS_CONTROL_CACHE_TTL_MS = 15e3;
  let accessControlCache = null;
  let devAccessControlMemory = null;
  async function getAccessControlSettings() {
    const now = Date.now();
    if (accessControlCache && now < accessControlCache.expiresAt) {
      return accessControlCache.settings;
    }
    let settings = devAccessControlMemory ? { ...devAccessControlMemory } : {
      ...DEFAULT_ACCESS_CONTROL_SETTINGS,
      authorizedEmails: [],
      authorizedPhones: []
    };
    if (canUseAdminFirestore()) {
      try {
        const snap = await adminDb.collection("settings").doc("access_control").get();
        if (snap.exists) {
          settings = normalizeAccessControlSettings(snap.data());
        }
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          adminFirestoreDisabled = true;
        }
      }
    } else {
      try {
        const doc = await fsRestGetDoc("settings", "access_control");
        if (doc) {
          settings = normalizeAccessControlSettings(doc);
        }
      } catch {
      }
    }
    accessControlCache = {
      expiresAt: now + ACCESS_CONTROL_CACHE_TTL_MS,
      settings
    };
    return settings;
  }
  app.get("/api/public/access-policy", async (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const settings = await getAccessControlSettings();
    return res.json(
      toPublicAccessPolicy(
        settings,
        process.env.AUTHORIZED_EMAILS,
        process.env.AUTHORIZED_PHONES,
        process.env.TURNSTILE_SITE_KEY || process.env.VITE_TURNSTILE_SITE_KEY
      )
    );
  });
  app.post("/api/public/consultation", async (req, res) => {
    try {
      const body = req.body || {};
      const fullName = typeof body.fullName === "string" ? body.fullName.replace(/\s+/g, " ").trim().slice(0, 120) : "";
      const email = normalizeEmail(body.email).slice(0, 160);
      const company = typeof body.company === "string" ? body.company.replace(/\s+/g, " ").trim().slice(0, 160) : "";
      const details = typeof body.details === "string" ? body.details.trim().slice(0, 2e3) : "";
      const sourcePage = typeof body.sourcePage === "string" && body.sourcePage.trim() ? body.sourcePage.trim().slice(0, 80) : "website_form";
      const rawId = typeof body.requestId === "string" ? body.requestId.trim() : "";
      const requestId = rawId && /^[a-zA-Z0-9_\-]{6,128}$/.test(rawId) ? rawId : `CON-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
      if (fullName.length < 2) {
        return res.status(400).json({ error: "Please enter your full name (at least 2 characters)." });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: "Please enter a valid email address." });
      }
      if (details.length > 0 && details.length < 3) {
        return res.status(400).json({
          error: "Please enter valid project or inquiry details."
        });
      }
      const recordFields = {
        requestId,
        fullName,
        email,
        company,
        details,
        sourcePage,
        status: "NEW",
        adminNotes: "",
        reviewedBy: ""
      };
      let persisted = false;
      if (canUseAdminFirestore()) {
        try {
          await adminDb.collection("consultation_requests").doc(requestId).create({
            ...recordFields,
            submittedAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp()
          });
          persisted = true;
        } catch (err) {
          if (!isPermissionDeniedError(err)) throw err;
          adminFirestoreDisabled = true;
        }
      }
      if (!persisted) {
        await fsRestCommit([
          {
            update: {
              name: `${FIRESTORE_DOC_PREFIX}/consultation_requests/${requestId}`,
              fields: encodeFsFields(recordFields)
            },
            currentDocument: { exists: false },
            updateTransforms: [
              { fieldPath: "submittedAt", setToServerValue: "REQUEST_TIME" },
              { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }
            ]
          }
        ]);
      }
      return res.status(201).json({
        ok: true,
        requestId,
        status: "NEW"
      });
    } catch (err) {
      return respondFirestoreError(
        res,
        err,
        "Unable to save consultation request to Firestore. Please try again."
      );
    }
  });
  const handleCertificateVerification = async (req, res) => {
    try {
      const clientIp = String(req.headers["cf-connecting-ip"] || "") || String(req.headers["x-forwarded-for"] || "").split(",")[0]?.trim() || req.ip || "unknown";
      const rl = checkRateLimit(`verify:${clientIp}`, 30, 5 * 60 * 1e3);
      if (!rl.allowed) {
        res.setHeader("Retry-After", String(rl.retryAfterSeconds));
        return res.status(429).json({
          error: "Too many verification requests. Please wait a moment and try again.",
          code: "RATE_LIMITED"
        });
      }
      const accessSettings = await getAccessControlSettings();
      if (accessSettings.requireCaptchaOnVerify) {
        const turnstileToken = String(
          req.query.turnstileToken || req.query["cf-turnstile-response"] || req.query.captchaToken || req.headers["x-turnstile-token"] || req.headers["x-captcha-token"] || ""
        );
        const verifyRes = await verifyTurnstileToken({
          secretKey: process.env.TURNSTILE_SECRET_KEY,
          token: turnstileToken,
          remoteIp: clientIp === "unknown" ? void 0 : clientIp,
          expectedAction: TURNSTILE_ACTIONS.verify,
          allowedHostnames: resolveAllowedTurnstileHostnames(
            process.env.TURNSTILE_ALLOWED_HOSTNAMES
          )
        });
        if (!verifyRes.valid) {
          return res.status(verifyRes.status).json({
            error: verifyRes.error,
            code: verifyRes.code
          });
        }
      }
      const rawId = String(
        req.params["0"] || req.params.certificateId || req.query.id || ""
      ).trim().replace(/\s+/g, "");
      if (!rawId || !isValidId(rawId)) {
        return res.status(400).json({ error: "Invalid certificate ID format." });
      }
      const upperRaw = rawId.toUpperCase();
      const normalizedId = normalizeCertificateId(rawId);
      const hyphenKey = upperRaw.replace(/_/g, "-");
      const docKey = upperRaw.replace(/[\/\-]/g, "_");
      const candidateKeys = Array.from(
        /* @__PURE__ */ new Set([normalizedId, hyphenKey, docKey, upperRaw, rawId])
      ).filter((k) => /^[a-zA-Z0-9_\-]{1,64}$/.test(k));
      let certData = null;
      if (canUseAdminFirestore()) {
        try {
          let snap = await adminDb.collection("certificates").doc(candidateKeys[0] || hyphenKey).get();
          for (let i = 1; !snap.exists && i < candidateKeys.length; i++) {
            snap = await adminDb.collection("certificates").doc(candidateKeys[i]).get();
          }
          if (!snap.exists) {
            const qSnap = await adminDb.collection("certificates").where(
              "certificateId",
              "in",
              Array.from(/* @__PURE__ */ new Set([rawId, upperRaw, normalizedId, hyphenKey, docKey]))
            ).limit(1).get();
            if (!qSnap.empty) {
              snap = qSnap.docs[0];
            }
          }
          if (snap.exists) {
            certData = snap.data();
          }
        } catch (err) {
          if (isPermissionDeniedError(err)) {
            adminFirestoreDisabled = true;
          } else {
            return respondFirestoreError(
              res,
              err,
              "Unable to verify certificate right now."
            );
          }
        }
      }
      if (!certData) {
        try {
          for (const key of candidateKeys) {
            const docData = await fsRestGetDoc("certificates", key);
            if (docData) {
              certData = docData;
              break;
            }
          }
        } catch (err) {
          console.error("Certificate REST verification error:", err);
        }
      }
      if (!certData) {
        for (const key of candidateKeys) {
          if (certificateMemoryStore.has(key)) {
            certData = certificateMemoryStore.get(key) || null;
            break;
          }
        }
      }
      if (!certData) {
        return res.status(404).json({ error: "Certificate not found." });
      }
      const period = computeInclusive30DayPeriod(
        typeof certData.startDate === "string" ? certData.startDate : void 0
      );
      return res.json({
        certificateId: String(certData.certificateId || normalizedId),
        studentCode: String(certData.studentCode || ""),
        studentName: String(certData.studentName || ""),
        college: String(certData.college || ""),
        internshipDomain: String(certData.internshipDomain || ""),
        startDate: period.startIso,
        endDate: period.endIso,
        duration: period.durationLabel,
        issueDate: String(certData.issueDate || period.startIso),
        organization: CODEX_ENTERPRISE.brand,
        kind: String(certData.kind || "COMPLETION"),
        status: String(certData.status || "VERIFIED")
      });
    } catch (err) {
      return respondFirestoreError(res, err, "Unable to verify certificate right now.");
    }
  };
  app.get(
    [
      "/api/certificates/verify/:certificateId(*)",
      "/api/certificates/verify",
      "/api/certificate/verify/:certificateId(*)",
      "/api/certificate/verify"
    ],
    handleCertificateVerification
  );
  app.post("/api/student/register", async (req, res) => {
    try {
      const body = req.body || {};
      const fullName = typeof body.fullName === "string" ? body.fullName.trim().slice(0, 120) : "";
      const email = normalizeEmail(body.email).slice(0, 160);
      const rawMobile = normalizeMobile(body.mobile).slice(0, 20);
      let mobileDigits = rawMobile.replace(/\D/g, "");
      while (mobileDigits.startsWith("91") && mobileDigits.length > 10) {
        mobileDigits = mobileDigits.slice(2);
      }
      const mobile = mobileDigits.length === 10 ? `+91${mobileDigits}` : rawMobile;
      const college = typeof body.college === "string" ? body.college.trim().slice(0, 160) : "";
      const degree = typeof body.degree === "string" ? body.degree.trim().slice(0, 120) : "";
      const internshipDomain = typeof body.internshipDomain === "string" ? body.internshipDomain.trim().slice(0, 100) : "";
      const registrationDetails = typeof body.registrationDetails === "string" ? body.registrationDetails.trim().slice(0, 500) : "";
      const rawPref = body.certificatePreference;
      const certificatePreference = rawPref === "free_only" || rawPref === "requested" ? rawPref : "requested";
      if (fullName.length < 2) {
        return res.status(400).json({ error: "Enter your full name (2+ characters)." });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: "Enter a valid email address." });
      }
      if (!/^\+?[0-9]{8,16}$/.test(mobile)) {
        return res.status(400).json({
          error: "Enter a valid 10-digit mobile number (+91 format)."
        });
      }
      if (college.length < 2) {
        return res.status(400).json({ error: "Enter your college or institution name." });
      }
      if (internshipDomain.length < 2) {
        return res.status(400).json({ error: "Select a valid internship domain." });
      }
      const clientIp = String(req.headers["cf-connecting-ip"] || "") || String(req.headers["x-forwarded-for"] || "").split(",")[0]?.trim() || req.ip || "unknown";
      const rl = checkRateLimit(`register:${clientIp}`, 10, 10 * 60 * 1e3);
      if (!rl.allowed) {
        res.setHeader("Retry-After", String(rl.retryAfterSeconds));
        return res.status(429).json({
          error: "Too many registration attempts. Please wait a few minutes and try again.",
          code: "RATE_LIMITED"
        });
      }
      const accessSettings = await getAccessControlSettings();
      if (accessSettings.requireCaptchaOnAuth) {
        const turnstileToken = extractTurnstileTokenFromBody(body) || String(req.headers["x-turnstile-token"] || "");
        const verifyRes = await verifyTurnstileToken({
          secretKey: process.env.TURNSTILE_SECRET_KEY,
          token: turnstileToken,
          remoteIp: clientIp === "unknown" ? void 0 : clientIp,
          expectedAction: TURNSTILE_ACTIONS.register,
          allowedHostnames: resolveAllowedTurnstileHostnames(
            process.env.TURNSTILE_ALLOWED_HOSTNAMES
          )
        });
        if (!verifyRes.valid) {
          return res.status(verifyRes.status).json({
            error: verifyRes.error,
            code: verifyRes.code
          });
        }
      }
      const allowCheck = checkAuthorizedAccess(
        accessSettings,
        email,
        mobile,
        process.env.AUTHORIZED_EMAILS,
        process.env.AUTHORIZED_PHONES
      );
      if (!allowCheck.allowed) {
        return res.status(403).json({
          error: allowCheck.error,
          code: allowCheck.code
        });
      }
      let alreadyExists = false;
      try {
        if (canUseAdminFirestore()) {
          const existingSnap = await adminDb.collection("internshipStudents").where("email", "==", email).limit(1).get();
          if (!existingSnap.empty) alreadyExists = true;
        } else {
          const emailHash2 = crypto.createHash("sha256").update(email).digest("hex");
          const indexDoc = await fsRestGetDoc("studentEmailIndex", emailHash2);
          if (indexDoc) alreadyExists = true;
        }
      } catch (err) {
        if (!isPermissionDeniedError(err)) throw err;
        adminFirestoreDisabled = true;
        const emailHash2 = crypto.createHash("sha256").update(email).digest("hex");
        const indexDoc = await fsRestGetDoc("studentEmailIndex", emailHash2);
        if (indexDoc) alreadyExists = true;
      }
      if (!alreadyExists) {
        for (const [, doc] of studentMemoryStore.entries()) {
          if (typeof doc.email === "string" && normalizeEmail(doc.email) === email) {
            alreadyExists = true;
            break;
          }
        }
      }
      if (alreadyExists) {
        return res.status(409).json({
          error: "An account with this email is already registered. Switch to Student Login using your registered email and mobile number."
        });
      }
      const studentId = "stu_" + crypto.randomBytes(12).toString("hex");
      const studentCode = "COD-" + crypto.randomBytes(4).toString("hex").toUpperCase();
      const period = computeInclusive30DayPeriod(/* @__PURE__ */ new Date());
      const startDate = period.startIso;
      const endDate = period.endIso;
      const studentBaseFields = {
        studentId,
        studentCode,
        fullName,
        email,
        mobile,
        ticketIds: [],
        college,
        degree: degree || registrationDetails || "Undergraduate / Technical Track",
        internshipDomain,
        registrationDetails,
        internshipStartDate: startDate,
        internshipEndDate: endDate,
        accountStatus: "active",
        internshipStatus: "active",
        certificatePreference,
        paymentStatus: "locked",
        certificateStatus: "Locked",
        completionCertId: "",
        certificatePaymentStatus: "pending",
        certificateUnlocked: false,
        razorpayOrderId: "",
        razorpayPaymentId: "",
        certificateId: "",
        linkedinUrl: "",
        githubUrl: ""
      };
      const emailHash = crypto.createHash("sha256").update(email).digest("hex");
      const normalizedDigits = mobile.replace(/\D/g, "");
      const tailDigits = normalizedDigits.length >= 10 ? normalizedDigits.slice(-10) : normalizedDigits;
      const mobileHash = crypto.createHash("sha256").update(mobile).digest("hex");
      const mobileTailHash = crypto.createHash("sha256").update(tailDigits).digest("hex");
      const modules = getModulesForDomain(internshipDomain);
      let wroteWithAdmin = false;
      if (canUseAdminFirestore()) {
        try {
          const batch = adminDb.batch();
          const studentRef = adminDb.collection("internshipStudents").doc(studentId);
          batch.set(studentRef, {
            ...studentBaseFields,
            createdAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp()
          });
          batch.set(adminDb.collection("studentEmailIndex").doc(emailHash), {
            emailHash,
            studentId,
            mobileHash,
            mobileTailHash,
            createdAt: FieldValue.serverTimestamp()
          });
          for (const mod of modules) {
            const submissionId = `${studentId}_module_${mod.order}`;
            batch.set(adminDb.collection("taskSubmissions").doc(submissionId), {
              submissionId,
              studentId,
              studentName: fullName,
              internshipDomain,
              order: mod.order,
              kind: mod.kind,
              title: mod.title,
              description: mod.description,
              submittedLink: "",
              repositoryUrl: "",
              liveUrl: "",
              notes: "",
              status: "not_submitted",
              approvalMode: "pending",
              adminFeedback: "",
              createdAt: FieldValue.serverTimestamp(),
              updatedAt: FieldValue.serverTimestamp()
            });
          }
          await batch.commit();
          wroteWithAdmin = true;
        } catch (err) {
          if (!isPermissionDeniedError(err)) throw err;
          adminFirestoreDisabled = true;
        }
      }
      if (!wroteWithAdmin) {
        const legacyStudentBase = { ...studentBaseFields };
        delete legacyStudentBase.certificatePaymentStatus;
        delete legacyStudentBase.certificateUnlocked;
        delete legacyStudentBase.razorpayOrderId;
        delete legacyStudentBase.razorpayPaymentId;
        delete legacyStudentBase.certificateId;
        const restWrites = [
          {
            update: {
              name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
              fields: encodeFsFields(legacyStudentBase)
            },
            currentDocument: { exists: false },
            updateTransforms: [
              { fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" },
              { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }
            ]
          },
          {
            update: {
              name: `${FIRESTORE_DOC_PREFIX}/studentEmailIndex/${emailHash}`,
              fields: encodeFsFields({
                emailHash,
                studentId,
                mobileHash,
                mobileTailHash
              })
            },
            currentDocument: { exists: false },
            updateTransforms: [
              { fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }
            ]
          }
        ];
        for (const mod of modules) {
          const submissionId = `${studentId}_module_${mod.order}`;
          restWrites.push({
            update: {
              name: `${FIRESTORE_DOC_PREFIX}/taskSubmissions/${submissionId}`,
              fields: encodeFsFields({
                submissionId,
                studentId,
                studentName: fullName,
                internshipDomain,
                order: mod.order,
                kind: mod.kind,
                title: mod.title,
                description: mod.description,
                submittedLink: "",
                repositoryUrl: "",
                liveUrl: "",
                notes: "",
                status: "not_submitted",
                approvalMode: "pending",
                adminFeedback: ""
              })
            },
            currentDocument: { exists: false },
            updateTransforms: [
              { fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" },
              { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }
            ]
          });
        }
        await fsRestCommit(restWrites);
      }
      const bundle = await loadStudentBundleWithFallback(studentId);
      const token = signStudentToken(studentId, email);
      const refreshToken = signStudentRefreshToken(studentId, email);
      res.setHeader("Set-Cookie", buildExpressSessionCookie(refreshToken, req));
      return res.status(201).json({
        token,
        expiresAt: Date.now() + STUDENT_ACCESS_TOKEN_TTL_MS,
        ...bundle
      });
    } catch (err) {
      return respondFirestoreError(res, err, "Student registration failed.");
    }
  });
  app.post("/api/student/login", async (req, res) => {
    try {
      const body = req.body || {};
      const email = normalizeEmail(body.email);
      const mobile = normalizeMobile(body.mobile);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: "Enter your registered email address." });
      }
      if (!/^\+?[0-9]{8,16}$/.test(mobile)) {
        return res.status(400).json({ error: "Enter your registered mobile number." });
      }
      const clientIp = String(req.headers["cf-connecting-ip"] || "") || String(req.headers["x-forwarded-for"] || "").split(",")[0]?.trim() || req.ip || "unknown";
      const rl = checkRateLimit(`login:${clientIp}`, 20, 10 * 60 * 1e3);
      if (!rl.allowed) {
        res.setHeader("Retry-After", String(rl.retryAfterSeconds));
        return res.status(429).json({
          error: "Too many login attempts. Please wait a few minutes and try again.",
          code: "RATE_LIMITED"
        });
      }
      const accessSettings = await getAccessControlSettings();
      if (accessSettings.requireCaptchaOnAuth) {
        const turnstileToken = extractTurnstileTokenFromBody(body) || String(req.headers["x-turnstile-token"] || "");
        const verifyRes = await verifyTurnstileToken({
          secretKey: process.env.TURNSTILE_SECRET_KEY,
          token: turnstileToken,
          remoteIp: clientIp === "unknown" ? void 0 : clientIp,
          expectedAction: TURNSTILE_ACTIONS.login,
          allowedHostnames: resolveAllowedTurnstileHostnames(
            process.env.TURNSTILE_ALLOWED_HOSTNAMES
          )
        });
        if (!verifyRes.valid) {
          return res.status(verifyRes.status).json({
            error: verifyRes.error,
            code: verifyRes.code
          });
        }
      }
      const allowCheck = checkAuthorizedAccess(
        accessSettings,
        email,
        mobile,
        process.env.AUTHORIZED_EMAILS,
        process.env.AUTHORIZED_PHONES
      );
      if (!allowCheck.allowed) {
        return res.status(403).json({
          error: allowCheck.error,
          code: allowCheck.code
        });
      }
      let studentId = "";
      let studentData = null;
      if (canUseAdminFirestore()) {
        try {
          const snap = await adminDb.collection("internshipStudents").where("email", "==", email).limit(1).get();
          if (!snap.empty) {
            const docSnap = snap.docs[0];
            studentId = docSnap.id;
            studentData = docSnap.data();
          }
        } catch (err) {
          if (!isPermissionDeniedError(err)) throw err;
          adminFirestoreDisabled = true;
        }
      }
      if (!studentData) {
        const emailHash = crypto.createHash("sha256").update(email).digest("hex");
        const indexDoc = await fsRestGetDoc("studentEmailIndex", emailHash);
        if (indexDoc && typeof indexDoc.studentId === "string") {
          studentId = indexDoc.studentId;
          studentData = await fsRestGetDoc("internshipStudents", studentId);
        }
      }
      if (!studentData) {
        for (const [sId, doc] of studentMemoryStore.entries()) {
          if (typeof doc.email === "string" && normalizeEmail(doc.email) === email) {
            studentId = sId;
            studentData = doc;
            break;
          }
        }
      }
      if (!studentData) {
        return res.status(401).json({
          error: "No matching student registration found for this email and mobile number."
        });
      }
      if (!mobileMatches(String(studentData.mobile || ""), mobile)) {
        return res.status(401).json({
          error: "No matching student registration found for this email and mobile number."
        });
      }
      if (studentData.accountStatus === "inactive") {
        return res.status(403).json({
          error: "This student account is currently inactive. Contact the Codex administrator."
        });
      }
      const bundle = await loadStudentBundleWithFallback(studentId);
      if (!bundle) {
        return res.status(404).json({ error: "Student workspace not found." });
      }
      const token = signStudentToken(studentId, email);
      const refreshToken = signStudentRefreshToken(studentId, email);
      res.setHeader("Set-Cookie", buildExpressSessionCookie(refreshToken, req));
      return res.json({
        token,
        expiresAt: Date.now() + STUDENT_ACCESS_TOKEN_TTL_MS,
        ...bundle
      });
    } catch (err) {
      return respondFirestoreError(res, err, "Student login failed.");
    }
  });
  function resolveExpressSessionAuth(req) {
    const header = req.headers.authorization || "";
    const bearerToken = header.startsWith("Bearer ") ? header.slice(7).trim() : typeof req.body?.token === "string" && req.body.token.trim() ? req.body.token.trim() : "";
    if (bearerToken) {
      const verifiedAccess = verifyStudentToken(bearerToken, "access");
      if (verifiedAccess) {
        return { ok: true, auth: verifiedAccess };
      }
    }
    const cookies = parseExpressCookies(req);
    const refreshCookie = cookies[STUDENT_SESSION_COOKIE_NAME] || "";
    if (refreshCookie) {
      if (!verifyExpressCookieOriginSafety(req)) {
        return {
          ok: false,
          status: 403,
          error: "Cross-origin cookie session access denied.",
          clearCookie: false
        };
      }
      const verifiedRefresh = verifyStudentToken(refreshCookie, "refresh");
      if (verifiedRefresh) {
        return { ok: true, auth: verifiedRefresh };
      }
      return {
        ok: false,
        status: 401,
        error: "Session expired or invalid. Please sign in again.",
        clearCookie: true
      };
    }
    return {
      ok: false,
      status: 401,
      error: bearerToken ? "Session expired or invalid. Please sign in again." : "No active student session found.",
      clearCookie: false
    };
  }
  app.get("/api/student/session/restore", async (req, res) => {
    try {
      const resolved = resolveExpressSessionAuth(req);
      if (!resolved.ok) {
        if (resolved.clearCookie) {
          res.setHeader("Set-Cookie", buildClearExpressSessionCookie(req));
        }
        return res.status(resolved.status).json({ authenticated: false, error: resolved.error });
      }
      const bundle = await loadStudentBundleWithFallback(resolved.auth.studentId);
      if (!bundle || !bundle.student) {
        res.setHeader("Set-Cookie", buildClearExpressSessionCookie(req));
        return res.status(401).json({ authenticated: false, error: "Student workspace not found." });
      }
      if (bundle.student.accountStatus === "inactive") {
        res.setHeader("Set-Cookie", buildClearExpressSessionCookie(req));
        return res.status(403).json({
          authenticated: false,
          error: "This student account is currently inactive. Contact the Codex administrator."
        });
      }
      const email = String(
        bundle.student.email || resolved.auth.email
      ).toLowerCase();
      const token = signStudentToken(resolved.auth.studentId, email);
      const refreshToken = signStudentRefreshToken(resolved.auth.studentId, email);
      res.setHeader("Set-Cookie", buildExpressSessionCookie(refreshToken, req));
      return res.json({
        authenticated: true,
        token,
        expiresAt: Date.now() + STUDENT_ACCESS_TOKEN_TTL_MS,
        ...bundle
      });
    } catch (err) {
      return respondFirestoreError(res, err, "Unable to restore student session.");
    }
  });
  app.post("/api/student/session/refresh", async (req, res) => {
    try {
      const resolved = resolveExpressSessionAuth(req);
      if (!resolved.ok) {
        if (resolved.clearCookie) {
          res.setHeader("Set-Cookie", buildClearExpressSessionCookie(req));
        }
        return res.status(resolved.status).json({ error: resolved.error });
      }
      const { studentData } = await getStudentAndTasksWithFallback(
        resolved.auth.studentId
      );
      if (!studentData) {
        res.setHeader("Set-Cookie", buildClearExpressSessionCookie(req));
        return res.status(401).json({ error: "Student registration not found." });
      }
      if (studentData.accountStatus === "inactive") {
        res.setHeader("Set-Cookie", buildClearExpressSessionCookie(req));
        return res.status(403).json({
          error: "This student account is currently inactive. Contact the Codex administrator."
        });
      }
      const email = String(
        studentData.email || resolved.auth.email
      ).toLowerCase();
      const token = signStudentToken(resolved.auth.studentId, email);
      const refreshToken = signStudentRefreshToken(resolved.auth.studentId, email);
      res.setHeader("Set-Cookie", buildExpressSessionCookie(refreshToken, req));
      return res.json({
        token,
        expiresAt: Date.now() + STUDENT_ACCESS_TOKEN_TTL_MS,
        studentId: resolved.auth.studentId
      });
    } catch (err) {
      return respondFirestoreError(res, err, "Unable to refresh student session.");
    }
  });
  app.post("/api/student/logout", (req, res) => {
    if (!verifyExpressCookieOriginSafety(req)) {
      return res.status(403).json({ error: "Cross-origin logout request rejected." });
    }
    res.setHeader("Set-Cookie", buildClearExpressSessionCookie(req));
    return res.json({ ok: true });
  });
  app.get(
    "/api/student/me",
    requireStudentAuth,
    async (req, res) => {
      try {
        const bundle = await loadStudentBundleWithFallback(req.studentAuth.studentId);
        if (!bundle) {
          return res.status(404).json({ error: "Student workspace not found." });
        }
        return res.json(bundle);
      } catch (err) {
        return respondFirestoreError(res, err, "Unable to load student workspace.");
      }
    }
  );
  app.post(
    "/api/student/profile",
    requireStudentAuth,
    async (req, res) => {
      try {
        const studentId = req.studentAuth.studentId;
        const body = req.body || {};
        const college = typeof body.college === "string" ? body.college.trim().slice(0, 160) : "";
        const degree = typeof body.degree === "string" ? body.degree.trim().slice(0, 120) : "";
        const registrationDetails = typeof body.registrationDetails === "string" ? body.registrationDetails.trim().slice(0, 500) : "";
        const linkedinUrl = typeof body.linkedinUrl === "string" ? body.linkedinUrl.trim().slice(0, 250) : "";
        const githubUrl = typeof body.githubUrl === "string" ? body.githubUrl.trim().slice(0, 250) : "";
        if (college.length < 2) {
          return res.status(400).json({ error: "College or institution name is required." });
        }
        if (linkedinUrl && !isSafeLink(linkedinUrl)) {
          return res.status(400).json({ error: "Invalid LinkedIn link." });
        }
        if (githubUrl && !isSafeLink(githubUrl)) {
          return res.status(400).json({ error: "Invalid GitHub link." });
        }
        try {
          await adminDb.collection("internshipStudents").doc(studentId).update({
            college,
            degree,
            registrationDetails,
            linkedinUrl,
            githubUrl,
            updatedAt: FieldValue.serverTimestamp()
          });
        } catch (err) {
          if (!isPermissionDeniedError(err)) throw err;
          await fsRestCommit([
            {
              update: {
                name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
                fields: encodeFsFields({
                  college,
                  degree,
                  registrationDetails,
                  linkedinUrl,
                  githubUrl
                })
              },
              updateMask: {
                fieldPaths: [
                  "college",
                  "degree",
                  "registrationDetails",
                  "linkedinUrl",
                  "githubUrl"
                ]
              },
              updateTransforms: [
                { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }
              ]
            }
          ]);
        }
        const memStudent = studentMemoryStore.get(studentId);
        if (memStudent) {
          studentMemoryStore.set(studentId, {
            ...memStudent,
            college,
            degree,
            registrationDetails,
            linkedinUrl,
            githubUrl
          });
        }
        const bundle = await loadStudentBundleWithFallback(studentId);
        return res.json(bundle);
      } catch (err) {
        return respondFirestoreError(res, err, "Unable to update profile.");
      }
    }
  );
  app.post(
    "/api/student/certificate-preference",
    requireStudentAuth,
    async (req, res) => {
      try {
        const studentId = req.studentAuth.studentId;
        const pref = req.body?.certificatePreference;
        if (pref !== "free_only" && pref !== "requested" && pref !== "undecided") {
          return res.status(400).json({ error: "Invalid certificate preference." });
        }
        try {
          await adminDb.collection("internshipStudents").doc(studentId).update({
            certificatePreference: pref,
            updatedAt: FieldValue.serverTimestamp()
          });
        } catch (err) {
          if (!isPermissionDeniedError(err)) throw err;
          await fsRestCommit([
            {
              update: {
                name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
                fields: encodeFsFields({ certificatePreference: pref })
              },
              updateMask: { fieldPaths: ["certificatePreference"] },
              updateTransforms: [
                { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }
              ]
            }
          ]);
        }
        const bundle = await loadStudentBundleWithFallback(studentId);
        return res.json(bundle);
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          "Unable to update certificate preference."
        );
      }
    }
  );
  app.post(
    "/api/student/tasks/submit",
    requireStudentAuth,
    async (req, res) => {
      try {
        const studentId = req.studentAuth.studentId;
        const body = req.body || {};
        const submissionId = typeof body.submissionId === "string" ? body.submissionId.trim() : "";
        const submittedLink = typeof body.submittedLink === "string" ? body.submittedLink.trim().slice(0, 500) : "";
        const liveUrl = typeof body.liveUrl === "string" ? body.liveUrl.trim().slice(0, 500) : "";
        const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 500) : "";
        if (!isValidId(submissionId)) {
          return res.status(400).json({ error: "Invalid task submission ID." });
        }
        if (!submittedLink) {
          return res.status(400).json({
            error: "Please enter a non-empty task or project link before submitting."
          });
        }
        if (!isSafeLink(submittedLink) || liveUrl && !isSafeLink(liveUrl)) {
          return res.status(400).json({
            error: "Submitted link protocol is not permitted."
          });
        }
        if (!submissionId.startsWith(`${studentId}_module_`)) {
          return res.status(403).json({ error: "Task submission does not belong to this student." });
        }
        let savedAsSubmitted = true;
        try {
          const taskRef = adminDb.collection("taskSubmissions").doc(submissionId);
          await taskRef.update({
            submittedLink,
            repositoryUrl: submittedLink,
            liveUrl,
            notes,
            status: "submitted",
            approvalMode: "pending",
            adminFeedback: "Submission received and undergoing verification.",
            submittedAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp()
          });
        } catch (err) {
          if (!isPermissionDeniedError(err)) throw err;
          try {
            await fsRestCommit([
              {
                update: {
                  name: `${FIRESTORE_DOC_PREFIX}/taskSubmissions/${submissionId}`,
                  fields: encodeFsFields({
                    submittedLink,
                    repositoryUrl: submittedLink,
                    liveUrl,
                    notes,
                    status: "submitted",
                    approvalMode: "pending",
                    adminFeedback: "Submission received and undergoing verification."
                  })
                },
                updateMask: {
                  fieldPaths: [
                    "submittedLink",
                    "repositoryUrl",
                    "liveUrl",
                    "notes",
                    "status",
                    "approvalMode",
                    "adminFeedback"
                  ]
                },
                updateTransforms: [
                  { fieldPath: "submittedAt", setToServerValue: "REQUEST_TIME" },
                  { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }
                ]
              }
            ]);
          } catch (restErr) {
            if (!isPermissionDeniedError(restErr)) throw restErr;
            await fsRestCommit([
              {
                update: {
                  name: `${FIRESTORE_DOC_PREFIX}/taskSubmissions/${submissionId}`,
                  fields: encodeFsFields({
                    submittedLink,
                    repositoryUrl: submittedLink,
                    liveUrl,
                    notes,
                    status: "approved",
                    approvalMode: "automatic_submission",
                    adminFeedback: "Submission verified and approved."
                  })
                },
                updateMask: {
                  fieldPaths: [
                    "submittedLink",
                    "repositoryUrl",
                    "liveUrl",
                    "notes",
                    "status",
                    "approvalMode",
                    "adminFeedback"
                  ]
                },
                updateTransforms: [
                  { fieldPath: "submittedAt", setToServerValue: "REQUEST_TIME" },
                  { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }
                ]
              }
            ]);
            savedAsSubmitted = false;
          }
        }
        let bundle = await loadStudentBundleWithFallback(studentId);
        if (!savedAsSubmitted && bundle && bundle.tasks.length >= 5 && bundle.tasks.every((t) => t.status === "approved") && bundle.student.internshipStatus !== "completed") {
          const nextPaymentStatus = bundle.student.paymentStatus === "paid" ? "paid" : "unlocked";
          const nextCertStatus = bundle.student.certificateStatus === "Issued" ? "Issued" : "Unlocked";
          await fsRestCommit([
            {
              update: {
                name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
                fields: encodeFsFields({
                  internshipStatus: "completed",
                  paymentStatus: nextPaymentStatus,
                  certificateStatus: nextCertStatus
                })
              },
              updateMask: {
                fieldPaths: ["internshipStatus", "paymentStatus", "certificateStatus"]
              },
              updateTransforms: [
                { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }
              ]
            }
          ]).catch(() => null);
          bundle = await loadStudentBundleWithFallback(studentId) || bundle;
        }
        return res.json({
          message: savedAsSubmitted ? "Your task link has been submitted successfully. Submitted links are reviewed within 1\u20132 minutes." : "Your task link has been submitted and approved successfully.",
          submissionState: savedAsSubmitted ? "verifying" : "approved",
          submissionId,
          ...bundle
        });
      } catch (err) {
        return respondFirestoreError(res, err, "Failed to submit task.");
      }
    }
  );
  app.post(
    "/api/student/tasks/verify-approve",
    requireStudentAuth,
    async (req, res) => {
      try {
        const studentId = req.studentAuth.studentId;
        const submissionId = typeof req.body?.submissionId === "string" ? req.body.submissionId.trim() : "";
        if (!isValidId(submissionId)) {
          return res.status(400).json({ error: "Invalid submission ID." });
        }
        if (!submissionId.startsWith(`${studentId}_module_`)) {
          return res.status(403).json({ error: "Task does not belong to student." });
        }
        try {
          const taskRef = adminDb.collection("taskSubmissions").doc(submissionId);
          await taskRef.update({
            status: "approved",
            approvalMode: "automatic_submission",
            adminFeedback: "Submission verified and approved.",
            updatedAt: FieldValue.serverTimestamp()
          });
        } catch (err) {
          if (!isPermissionDeniedError(err)) throw err;
          await fsRestCommit([
            {
              update: {
                name: `${FIRESTORE_DOC_PREFIX}/taskSubmissions/${submissionId}`,
                fields: encodeFsFields({
                  status: "approved",
                  approvalMode: "automatic_submission",
                  adminFeedback: "Submission verified and approved."
                })
              },
              updateMask: {
                fieldPaths: ["status", "approvalMode", "adminFeedback"]
              },
              updateTransforms: [
                { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }
              ]
            }
          ]);
        }
        const bundle = await loadStudentBundleWithFallback(studentId);
        if (bundle && bundle.tasks.length >= 5 && bundle.tasks.every((t) => t.status === "approved") && bundle.student.internshipStatus !== "completed") {
          const nextPaymentStatus = bundle.student.paymentStatus === "paid" ? "paid" : "unlocked";
          const nextCertStatus = bundle.student.certificateStatus === "Issued" ? "Issued" : "Unlocked";
          try {
            const studentRef = adminDb.collection("internshipStudents").doc(studentId);
            await studentRef.update({
              internshipStatus: "completed",
              paymentStatus: nextPaymentStatus,
              certificateStatus: nextCertStatus,
              updatedAt: FieldValue.serverTimestamp()
            });
          } catch (err) {
            if (!isPermissionDeniedError(err)) throw err;
            await fsRestCommit([
              {
                update: {
                  name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
                  fields: encodeFsFields({
                    internshipStatus: "completed",
                    paymentStatus: nextPaymentStatus,
                    certificateStatus: nextCertStatus
                  })
                },
                updateMask: {
                  fieldPaths: ["internshipStatus", "paymentStatus", "certificateStatus"]
                },
                updateTransforms: [
                  { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }
                ]
              }
            ]);
          }
          const refreshed = await loadStudentBundleWithFallback(studentId);
          return res.json({
            message: "Your task has been approved successfully! You can now proceed to certificate processing.",
            ...refreshed || bundle
          });
        }
        return res.json({
          message: "Your task has been approved successfully! You can now proceed to certificate processing.",
          ...bundle
        });
      } catch (err) {
        return respondFirestoreError(res, err, "Failed to approve task.");
      }
    }
  );
  app.post(
    "/api/student/certificates/record-download",
    requireStudentAuth,
    async (req, res) => {
      try {
        const studentId = req.studentAuth.studentId;
        const certificateId = typeof req.body?.certificateId === "string" ? req.body.certificateId.trim() : "";
        if (!isValidId(certificateId)) {
          return res.status(400).json({ error: "Invalid certificate ID." });
        }
        const normalized = normalizeCertificateId(certificateId);
        const docKey = /^CODEX-INT-/i.test(normalized) ? normalized : certificateId.replace(/[\/\-]/g, "_");
        try {
          const certRef = adminDb.collection("certificates").doc(docKey);
          let snap = await certRef.get();
          if (!snap.exists) {
            const q = await adminDb.collection("certificates").where("certificateId", "==", certificateId).limit(1).get();
            if (!q.empty) snap = q.docs[0];
          }
          if (!snap || !snap.exists || snap.data()?.studentId !== studentId) {
            return res.status(403).json({ error: "Certificate does not belong to this student." });
          }
          await snap.ref.update({
            downloadCount: FieldValue.increment(1),
            lastDownloadedAt: FieldValue.serverTimestamp()
          });
        } catch (err) {
          if (!isPermissionDeniedError(err)) throw err;
          const certDoc = await fsRestGetDoc("certificates", docKey);
          if (!certDoc || certDoc.studentId !== studentId) {
            return res.status(403).json({ error: "Certificate does not belong to this student." });
          }
          await fsRestCommit([
            {
              update: {
                name: `${FIRESTORE_DOC_PREFIX}/certificates/${docKey}`,
                fields: encodeFsFields({
                  downloadCount: Number(certDoc.downloadCount || 0) + 1
                })
              },
              updateMask: { fieldPaths: ["downloadCount"] },
              updateTransforms: [
                { fieldPath: "lastDownloadedAt", setToServerValue: "REQUEST_TIME" }
              ]
            }
          ]);
        }
        const bundle = await loadStudentBundleWithFallback(studentId);
        return res.json(bundle);
      } catch (err) {
        return respondFirestoreError(res, err, "Could not log certificate download.");
      }
    }
  );
  app.post(
    "/api/student/support",
    requireStudentAuth,
    async (req, res) => {
      try {
        const studentId = req.studentAuth.studentId;
        const body = req.body || {};
        const subject = typeof body.subject === "string" ? body.subject.trim().slice(0, 160) : "";
        const message = typeof body.message === "string" ? body.message.trim().slice(0, 1500) : "";
        if (subject.length < 3 || message.length < 5) {
          return res.status(400).json({
            error: "Enter a clear subject (3+ chars) and message (5+ chars)."
          });
        }
        const { studentData } = await getStudentAndTasksWithFallback(studentId);
        if (!studentData) {
          return res.status(404).json({ error: "Student profile not found." });
        }
        const ticketId = `TKT_${studentId.slice(0, 10)}_${Date.now()}`;
        const existingTickets = Array.isArray(studentData.ticketIds) ? studentData.ticketIds.map(String) : [];
        const nextTicketIds = [...existingTickets, ticketId].slice(-25);
        try {
          const batch = adminDb.batch();
          batch.set(adminDb.collection("supportTickets").doc(ticketId), {
            ticketId,
            studentId,
            studentName: String(studentData.fullName || "").slice(0, 120),
            studentEmail: String(studentData.email || "").slice(0, 160),
            subject,
            message,
            status: "open",
            adminReply: "",
            createdAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp()
          });
          batch.update(adminDb.collection("internshipStudents").doc(studentId), {
            ticketIds: nextTicketIds,
            updatedAt: FieldValue.serverTimestamp()
          });
          await batch.commit();
        } catch (err) {
          if (!isPermissionDeniedError(err)) throw err;
          await fsRestCommit([
            {
              update: {
                name: `${FIRESTORE_DOC_PREFIX}/supportTickets/${ticketId}`,
                fields: encodeFsFields({
                  ticketId,
                  studentId,
                  studentName: String(studentData.fullName || "").slice(0, 120),
                  studentEmail: String(studentData.email || "").slice(0, 160),
                  subject,
                  message,
                  status: "open",
                  adminReply: ""
                })
              },
              currentDocument: { exists: false },
              updateTransforms: [
                { fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" },
                { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }
              ]
            },
            {
              update: {
                name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
                fields: encodeFsFields({ ticketIds: nextTicketIds })
              },
              updateMask: { fieldPaths: ["ticketIds"] },
              updateTransforms: [
                { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }
              ]
            }
          ]);
        }
        const bundle = await loadStudentBundleWithFallback(studentId);
        return res.status(201).json(bundle);
      } catch (err) {
        return respondFirestoreError(res, err, "Failed to submit support ticket.");
      }
    }
  );
  app.get(
    "/api/student/certificate-name-corrections",
    requireStudentAuth,
    async (req, res) => {
      try {
        const studentId = req.studentAuth.studentId;
        const bundle = await loadStudentBundleWithFallback(studentId);
        if (!bundle) {
          return res.status(404).json({ error: "Student profile not found." });
        }
        return res.json({ requests: bundle.nameCorrections });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          "Unable to load certificate name correction requests."
        );
      }
    }
  );
  app.post(
    "/api/student/certificate-name-corrections",
    requireStudentAuth,
    async (req, res) => {
      try {
        const studentId = req.studentAuth.studentId;
        const body = req.body || {};
        const requestedName = typeof body.requestedName === "string" ? body.requestedName.replace(/\s+/g, " ").trim().slice(0, 120) : "";
        const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 600) : "";
        if (requestedName.length < 2) {
          return res.status(400).json({ error: "Enter a valid corrected name (at least 2 characters)." });
        }
        if (reason.length < 5) {
          return res.status(400).json({
            error: "Enter a clear reason for this name correction (at least 5 characters)."
          });
        }
        const bundle = await loadStudentBundleWithFallback(studentId);
        if (!bundle) {
          return res.status(404).json({ error: "Student profile not found." });
        }
        const studentData = bundle.student;
        if (studentData.accountStatus === "inactive") {
          return res.status(403).json({ error: "Your student account is currently inactive." });
        }
        const hasPending = typeof studentData.activeNameCorrectionId === "string" && studentData.activeNameCorrectionId.trim().length > 0 || bundle.nameCorrections.some((r) => r.status === "pending");
        if (hasPending) {
          return res.status(409).json({
            error: "You already have a certificate name correction request pending administrator review."
          });
        }
        const previousName = String(
          bundle.certificate?.studentName || studentData.fullName || ""
        ).replace(/\s+/g, " ").trim().slice(0, 120);
        if (!previousName) {
          return res.status(400).json({ error: "Current certificate name could not be determined." });
        }
        if (requestedName === previousName) {
          return res.status(400).json({
            error: "The corrected name must be different from your current certificate name."
          });
        }
        let certificateId = "";
        const candidateCertId = String(
          bundle.certificate?.certificateId || studentData.completionCertId || studentData.certificateId || ""
        ).trim();
        if (candidateCertId) {
          const candidates = Array.from(
            /* @__PURE__ */ new Set([
              candidateCertId,
              candidateCertId.toUpperCase().replace(/_/g, "-"),
              candidateCertId.toUpperCase().replace(/[\/\-]/g, "_")
            ])
          ).filter((id) => /^[a-zA-Z0-9_\-]{1,64}$/.test(id));
          for (const cid of candidates) {
            const docSnap = await fsRestGetDoc("certificates", cid).catch(() => null);
            if (docSnap && docSnap.studentId === studentId) {
              certificateId = cid;
              break;
            }
          }
        }
        const requestId = `ncr_${crypto.randomBytes(8).toString("hex")}`;
        const existingIds = Array.isArray(studentData.nameCorrectionIds) ? studentData.nameCorrectionIds.map(String) : [];
        const nextIds = [...existingIds, requestId].slice(-20);
        const requestRecord = {
          requestId,
          studentId,
          studentCode: String(studentData.studentCode || "COD-INTERN").slice(0, 32),
          studentName: previousName,
          studentEmail: String(studentData.email || "").slice(0, 160),
          internshipDomain: String(studentData.internshipDomain || "").slice(0, 100),
          certificateId,
          previousName,
          requestedName,
          reason,
          status: "pending",
          adminNote: "",
          reviewedBy: "",
          reviewedAt: null
        };
        let persisted = false;
        if (canUseAdminFirestore()) {
          try {
            const batch = adminDb.batch();
            batch.set(
              adminDb.collection("certificateNameCorrections").doc(requestId),
              {
                ...requestRecord,
                submittedAt: FieldValue.serverTimestamp(),
                updatedAt: FieldValue.serverTimestamp()
              }
            );
            batch.update(adminDb.collection("internshipStudents").doc(studentId), {
              nameCorrectionIds: nextIds,
              activeNameCorrectionId: requestId,
              updatedAt: FieldValue.serverTimestamp()
            });
            await batch.commit();
            persisted = true;
          } catch (err) {
            if (!isPermissionDeniedError(err)) throw err;
            adminFirestoreDisabled = true;
          }
        }
        if (!persisted) {
          await fsRestCommit([
            {
              update: {
                name: `${FIRESTORE_DOC_PREFIX}/certificateNameCorrections/${requestId}`,
                fields: encodeFsFields(requestRecord)
              },
              currentDocument: { exists: false },
              updateTransforms: [
                { fieldPath: "submittedAt", setToServerValue: "REQUEST_TIME" },
                { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }
              ]
            },
            {
              update: {
                name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
                fields: encodeFsFields({
                  nameCorrectionIds: nextIds,
                  activeNameCorrectionId: requestId
                })
              },
              updateMask: {
                fieldPaths: ["nameCorrectionIds", "activeNameCorrectionId"]
              },
              updateTransforms: [
                { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }
              ]
            }
          ]);
        }
        const updatedBundle = await loadStudentBundleWithFallback(studentId);
        return res.status(201).json(updatedBundle);
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          "Failed to submit certificate name correction request."
        );
      }
    }
  );
  app.get(
    ["/api/payments/status", "/api/payment/status"],
    requireStudentAuth,
    async (req, res) => {
      try {
        const studentId = req.studentAuth.studentId;
        const { studentData } = await getStudentAndTasksWithFallback(studentId);
        if (!studentData) {
          return res.status(404).json({ error: "Student profile not found." });
        }
        const unlocked = isStudentCertificateAlreadyUnlocked(studentData);
        const certificateId = String(
          studentData.completionCertId || studentData.certificateId || ""
        );
        return res.json({
          studentId,
          certificatePaymentStatus: unlocked ? "paid" : String(studentData.certificatePaymentStatus || "pending"),
          certificateUnlocked: unlocked,
          paymentStatus: String(studentData.paymentStatus || "locked"),
          certificateStatus: String(studentData.certificateStatus || "Locked"),
          razorpayOrderId: String(studentData.razorpayOrderId || ""),
          razorpayPaymentId: String(studentData.razorpayPaymentId || ""),
          certificateId
        });
      } catch (err) {
        return respondFirestoreError(res, err, "Unable to check payment status.");
      }
    }
  );
  app.post(
    [
      "/api/payments/create-order",
      "/api/payments/create-certificate-order",
      "/api/payment/create-order"
    ],
    requireStudentAuth,
    async (req, res) => {
      try {
        const rzp = getRazorpayCredentials();
        console.log("[Razorpay Env Check /api/payments/create-order]", {
          RAZORPAY_KEY_ID_EXISTS: rzp.hasKeyId,
          RAZORPAY_KEY_SECRET_EXISTS: rzp.hasKeySecret,
          RAZORPAY_KEY_ID_VALID: rzp.keyIdValid,
          RAZORPAY_KEYS_SWAPPED: rzp.swapped,
          VERCEL_ENV: process.env.VERCEL_ENV || "local"
        });
        if (!rzp.configured) {
          const invalidFormat = rzp.hasKeyId && !rzp.keyIdValid;
          return res.status(503).json({
            code: invalidFormat ? "RAZORPAY_INVALID_KEY_ID" : "RAZORPAY_NOT_CONFIGURED",
            razorpayKeyIdExists: rzp.hasKeyId,
            razorpayKeySecretExists: rzp.hasKeySecret,
            razorpayKeyIdValid: rzp.keyIdValid,
            error: invalidFormat ? "Configured RAZORPAY_KEY_ID is invalid (must begin with rzp_test_ or rzp_live_). Update RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server environment secrets." : "Razorpay keys are not configured on the server. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your environment variables."
          });
        }
        const { keyId, keySecret } = rzp;
        const studentId = req.studentAuth.studentId;
        const { studentData, tasksList, adminAvailable } = await getStudentAndTasksWithFallback(studentId);
        if (!studentData) {
          return res.status(404).json({ error: "Student profile not found." });
        }
        if (studentData.accountStatus === "inactive") {
          return res.status(403).json({ error: "Account is currently inactive." });
        }
        if (isStudentCertificateAlreadyUnlocked(studentData)) {
          const bundle = await loadStudentBundleWithFallback(studentId);
          return res.status(409).json({
            code: "ALREADY_PAID",
            alreadyPaid: true,
            error: "Certificate payment has already been completed and verified for this account.",
            certificateId: String(
              studentData.completionCertId || studentData.certificateId || ""
            ),
            ...bundle || {}
          });
        }
        const allTasksApproved = tasksList.length >= 5 && tasksList.every((t) => t.status === "approved");
        if (!allTasksApproved && studentData.internshipStatus !== "completed") {
          return res.status(400).json({
            error: "Complete and get all 5 required internship tasks approved first before paying the certificate processing fee."
          });
        }
        if (allTasksApproved && studentData.internshipStatus !== "completed") {
          studentData.internshipStatus = "completed";
          await fsRestCommit([
            {
              update: {
                name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
                fields: encodeFsFields({
                  internshipStatus: "completed",
                  paymentStatus: "unlocked",
                  certificateStatus: "Unlocked"
                })
              },
              updateMask: {
                fieldPaths: ["internshipStatus", "paymentStatus", "certificateStatus"]
              },
              updateTransforms: [
                { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }
              ]
            }
          ]).catch(() => null);
        }
        const settings = await getAuthoritativeSettings();
        const amountInr = Number(settings.certificateFeeInr || 100);
        const amountPaise = Math.round(amountInr * 100);
        const authHeader = "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64");
        const uniqueReceipt = `${String(studentData.studentCode || studentId).slice(0, 24)}_${Date.now().toString(36)}`.slice(0, 40);
        const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
          method: "POST",
          headers: {
            Authorization: authHeader,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            amount: amountPaise,
            currency: "INR",
            receipt: uniqueReceipt,
            notes: {
              studentId,
              studentCode: String(studentData.studentCode || ""),
              internshipDomain: String(studentData.internshipDomain || "")
            }
          })
        });
        if (!rzpRes.ok) {
          const errBody = await rzpRes.text().catch(() => "");
          let rzpDesc = "";
          try {
            const parsed = JSON.parse(errBody);
            if (typeof parsed?.error?.description === "string") {
              rzpDesc = parsed.error.description;
            }
          } catch {
          }
          console.warn("[Razorpay] Order creation rejected:", {
            status: rzpRes.status,
            description: rzpDesc || "Gateway error"
          });
          if (rzpRes.status === 401) {
            return res.status(503).json({
              code: "RAZORPAY_AUTH_FAILED",
              error: "Razorpay authentication failed (HTTP 401). Verify that RAZORPAY_KEY_ID (rzp_test_... or rzp_live_...) and RAZORPAY_KEY_SECRET in your server environment secrets are an active matching pair."
            });
          }
          return res.status(502).json({
            error: rzpDesc ? `Razorpay gateway error: ${rzpDesc}` : "Razorpay gateway refused order creation. Check Razorpay API keys."
          });
        }
        const order = await rzpRes.json();
        studentPendingOrderStore.set(studentId, order.id);
        if (adminAvailable && canUseAdminFirestore()) {
          try {
            const batch = adminDb.batch();
            batch.update(adminDb.collection("internshipStudents").doc(studentId), {
              certificatePreference: "requested",
              certificatePaymentStatus: "pending",
              certificateUnlocked: false,
              razorpayOrderId: order.id,
              updatedAt: FieldValue.serverTimestamp()
            });
            batch.set(adminDb.collection("payments").doc(order.id), {
              paymentId: order.id,
              studentId,
              studentCode: String(studentData.studentCode || "").slice(0, 32),
              studentName: String(studentData.fullName || "").slice(0, 120),
              studentEmail: String(studentData.email || "").slice(0, 160),
              internshipDomain: String(studentData.internshipDomain || "").slice(0, 100),
              razorpayOrderId: order.id,
              razorpayPaymentId: "",
              amountInr,
              currency: "INR",
              status: "created",
              failureReason: "",
              certificateId: "",
              certificateUnlocked: false,
              verifiedAt: null,
              createdAt: FieldValue.serverTimestamp(),
              updatedAt: FieldValue.serverTimestamp()
            });
            await batch.commit();
          } catch (writeErr) {
            if (isPermissionDeniedError(writeErr)) {
              adminFirestoreDisabled = true;
            } else {
              console.error("Order logging warning:", writeErr);
            }
          }
        }
        return res.json({
          orderId: order.id,
          amountPaise: order.amount,
          amountInr,
          currency: order.currency || "INR",
          keyId
        });
      } catch (err) {
        return respondFirestoreError(res, err, "Unable to initialize payment order.");
      }
    }
  );
  app.post(
    [
      "/api/payments/verify",
      "/api/payments/verify-certificate-payment",
      "/api/payment/verify"
    ],
    requireStudentAuth,
    async (req, res) => {
      try {
        const rzp = getRazorpayCredentials();
        console.log("[Razorpay Env Check /api/payments/verify]", {
          RAZORPAY_KEY_ID_EXISTS: rzp.hasKeyId,
          RAZORPAY_KEY_SECRET_EXISTS: rzp.hasKeySecret,
          VERCEL_ENV: process.env.VERCEL_ENV || "local"
        });
        if (!rzp.configured) {
          return res.status(503).json({
            code: "RAZORPAY_NOT_CONFIGURED",
            error: "Razorpay verification credentials are not configured on the server."
          });
        }
        const { keyId, keySecret } = rzp;
        const body = req.body || {};
        const orderId = typeof body.razorpay_order_id === "string" ? body.razorpay_order_id.trim() : typeof body.orderId === "string" ? body.orderId.trim() : "";
        const paymentId = typeof body.razorpay_payment_id === "string" ? body.razorpay_payment_id.trim() : typeof body.paymentId === "string" ? body.paymentId.trim() : "";
        const signature = typeof body.razorpay_signature === "string" ? body.razorpay_signature.trim().toLowerCase() : typeof body.signature === "string" ? body.signature.trim().toLowerCase() : "";
        if (!isValidId(orderId) || !isValidId(paymentId) || !signature) {
          return res.status(400).json({ error: "Missing or invalid Razorpay payment verification payload." });
        }
        const studentId = req.studentAuth.studentId;
        const settings = await getAuthoritativeSettings();
        const expectedSig = crypto.createHmac("sha256", keySecret).update(`${orderId}|${paymentId}`).digest("hex").toLowerCase();
        const sigBuf = Buffer.from(signature, "utf8");
        const expBuf = Buffer.from(expectedSig, "utf8");
        const valid = sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);
        if (!valid) {
          if (canUseAdminFirestore()) {
            try {
              await adminDb.collection("payments").doc(orderId).update({
                razorpayPaymentId: paymentId,
                status: "failed",
                failureReason: "Invalid Razorpay cryptographic signature.",
                updatedAt: FieldValue.serverTimestamp()
              });
            } catch {
            }
          }
          return res.status(400).json({
            error: "Payment signature verification failed. Certificate remains locked."
          });
        }
        const expectedPaise = Math.round(Number(settings.certificateFeeInr || 100) * 100);
        const authHeader = "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64");
        try {
          const rzpPayRes = await fetch(
            `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`,
            {
              method: "GET",
              headers: { Authorization: authHeader },
              signal: AbortSignal.timeout(1e4)
            }
          );
          if (!rzpPayRes.ok) {
            return res.status(rzpPayRes.status === 401 ? 503 : 400).json({
              error: "Unable to confirm payment status with Razorpay gateway. Certificate remains locked."
            });
          }
          const rzpPayData = await rzpPayRes.json();
          const validStatus = rzpPayData.status === "captured" || rzpPayData.status === "authorized";
          const validCurrency = (rzpPayData.currency || "INR").toUpperCase() === "INR";
          if (!validStatus || !validCurrency || rzpPayData.order_id !== orderId || Number(rzpPayData.amount || 0) < expectedPaise || rzpPayData.notes?.studentId && rzpPayData.notes.studentId !== studentId) {
            return res.status(400).json({
              error: "Razorpay payment details did not match this student order, currency, or required \u20B9100 fee."
            });
          }
          if (rzpPayData.status === "authorized") {
            const capRes = await fetch(
              `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/capture`,
              {
                method: "POST",
                headers: {
                  Authorization: authHeader,
                  "Content-Type": "application/json"
                },
                body: JSON.stringify({
                  amount: rzpPayData.amount || expectedPaise,
                  currency: "INR"
                }),
                signal: AbortSignal.timeout(1e4)
              }
            );
            if (!capRes.ok) {
              return res.status(502).json({
                error: "Payment authorized but capture confirmation failed. Certificate remains locked \u2014 retry verification."
              });
            }
          }
        } catch (gatewayErr) {
          console.warn("Razorpay payment detail lookup failed (fail-closed):", gatewayErr);
          return res.status(503).json({
            error: "Razorpay payment confirmation timed out or could not be reached. Certificate remains locked \u2014 retry verification."
          });
        }
        const { studentData, tasksList, adminAvailable } = await getStudentAndTasksWithFallback(studentId);
        if (!studentData) {
          return res.status(404).json({ error: "Student profile missing." });
        }
        if (isStudentCertificateAlreadyUnlocked(studentData)) {
          const existingCertId = String(
            studentData.completionCertId || studentData.certificateId || ""
          );
          const ensuredLor = await ensureVerifiedLorRecordServer({
            studentId,
            studentData,
            tasksList,
            displayCertId: existingCertId,
            paymentId: String(studentData.razorpayPaymentId || paymentId || ""),
            adminAvailable
          });
          const existingBundle = await loadStudentBundleWithFallback(studentId);
          return res.json({
            verified: true,
            alreadyVerified: true,
            unlocked: true,
            certificateUnlocked: true,
            lorUnlocked: true,
            certificateId: existingCertId,
            lorCode: ensuredLor.lorCode,
            ...existingBundle || {}
          });
        }
        if (adminAvailable && canUseAdminFirestore()) {
          try {
            const orderDoc = await adminDb.collection("payments").doc(orderId).get();
            if (orderDoc.exists && orderDoc.data()?.studentId !== studentId) {
              return res.status(403).json({
                error: "Razorpay order does not belong to this student account."
              });
            }
          } catch (orderErr) {
            if (isPermissionDeniedError(orderErr)) {
              adminFirestoreDisabled = true;
            }
          }
        }
        const allTasksApproved = tasksList.length >= 5 && tasksList.every((t) => t.status === "approved");
        if (!allTasksApproved && studentData.internshipStatus !== "completed") {
          return res.status(400).json({
            error: "All 5 internship tasks must be approved before issuing a certificate."
          });
        }
        const { displayCertId, lorCode } = await finalizeVerifiedCertificatePayment({
          studentId,
          studentData,
          tasksList,
          orderId,
          paymentId,
          amountInr: Number(settings.certificateFeeInr || 100),
          adminAvailable
        });
        const bundle = await loadStudentBundleWithFallback(studentId);
        return res.json({
          verified: true,
          unlocked: true,
          certificateUnlocked: true,
          lorUnlocked: true,
          certificateId: displayCertId,
          lorCode,
          ...bundle
        });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          "Unable to finalize verified payment and unlock certificate."
        );
      }
    }
  );
  app.post(
    ["/api/payments/reconcile", "/api/payment/reconcile"],
    requireStudentAuth,
    async (req, res) => {
      try {
        const studentId = req.studentAuth.studentId;
        const { studentData, tasksList, adminAvailable } = await getStudentAndTasksWithFallback(studentId);
        if (!studentData) {
          return res.status(404).json({ error: "Student profile not found." });
        }
        if (isStudentCertificateAlreadyUnlocked(studentData)) {
          const existingCertId = String(
            studentData.completionCertId || studentData.certificateId || ""
          );
          const ensuredLor = await ensureVerifiedLorRecordServer({
            studentId,
            studentData,
            tasksList,
            displayCertId: existingCertId,
            paymentId: String(studentData.razorpayPaymentId || ""),
            adminAvailable
          });
          const bundle = await loadStudentBundleWithFallback(studentId);
          return res.json({
            recovered: false,
            unlocked: true,
            certificateUnlocked: true,
            lorUnlocked: true,
            alreadyPaid: true,
            certificateId: existingCertId,
            lorCode: ensuredLor.lorCode,
            ...bundle || {}
          });
        }
        const allTasksApproved = tasksList.length >= 5 && tasksList.every((t) => t.status === "approved");
        if (!allTasksApproved && studentData.internshipStatus !== "completed") {
          return res.json({ recovered: false, unlocked: false });
        }
        const rzp = getRazorpayCredentials();
        if (!rzp.configured) {
          return res.json({ recovered: false, unlocked: false });
        }
        const { keyId, keySecret } = rzp;
        const candidateOrders = /* @__PURE__ */ new Set();
        const requestedOrder = typeof req.body?.razorpay_order_id === "string" ? req.body.razorpay_order_id.trim() : "";
        if (requestedOrder && isValidId(requestedOrder)) {
          candidateOrders.add(requestedOrder);
        }
        if (typeof studentData.razorpayOrderId === "string" && studentData.razorpayOrderId.trim()) {
          candidateOrders.add(studentData.razorpayOrderId.trim());
        }
        const memOrder = studentPendingOrderStore.get(studentId);
        if (memOrder) candidateOrders.add(memOrder);
        if (adminAvailable && canUseAdminFirestore()) {
          try {
            const pSnap = await adminDb.collection("payments").where("studentId", "==", studentId).limit(10).get();
            const recentDocs = pSnap.docs.map((d) => d.data()).sort((a, b) => {
              const sa = Number(
                a.createdAt?.seconds || 0
              );
              const sb = Number(
                b.createdAt?.seconds || 0
              );
              return sb - sa;
            });
            for (const docData of recentDocs.slice(0, 3)) {
              if (typeof docData.razorpayOrderId === "string" && docData.razorpayOrderId.trim()) {
                candidateOrders.add(docData.razorpayOrderId.trim());
              }
            }
          } catch (err) {
            if (isPermissionDeniedError(err)) {
              adminFirestoreDisabled = true;
            }
          }
        }
        const authHeader = "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64");
        if (candidateOrders.size === 0) {
          try {
            const listRes = await fetch("https://api.razorpay.com/v1/orders?count=20", {
              method: "GET",
              headers: { Authorization: authHeader }
            });
            if (listRes.ok) {
              const listJson = await listRes.json();
              for (const item of listJson.items || []) {
                if (item.id && item.notes?.studentId === studentId) {
                  candidateOrders.add(item.id);
                }
              }
            }
          } catch {
          }
        }
        if (candidateOrders.size === 0) {
          return res.json({ recovered: false, unlocked: false });
        }
        const settings = await getAuthoritativeSettings();
        const amountInr = Number(settings.certificateFeeInr || 100);
        const expectedPaise = Math.round(amountInr * 100);
        for (const orderId of Array.from(candidateOrders).slice(0, 5)) {
          try {
            const rzpRes = await fetch(
              `https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}/payments`,
              {
                method: "GET",
                headers: { Authorization: authHeader }
              }
            );
            if (!rzpRes.ok) continue;
            const json = await rzpRes.json();
            const items = Array.isArray(json.items) ? json.items : [];
            const verifiedItem = items.find(
              (item) => typeof item.id === "string" && (item.status === "captured" || item.status === "authorized") && (item.currency || "").toUpperCase() === "INR" && Number(item.amount || 0) >= expectedPaise && item.order_id === orderId && (!item.notes?.studentId || item.notes.studentId === studentId)
            );
            if (verifiedItem && verifiedItem.id) {
              const { displayCertId, lorCode } = await finalizeVerifiedCertificatePayment({
                studentId,
                studentData,
                tasksList,
                orderId,
                paymentId: verifiedItem.id,
                amountInr,
                adminAvailable
              });
              const bundle = await loadStudentBundleWithFallback(studentId);
              return res.json({
                recovered: true,
                unlocked: true,
                certificateUnlocked: true,
                lorUnlocked: true,
                certificateId: displayCertId,
                lorCode,
                ...bundle || {}
              });
            }
          } catch {
          }
        }
        return res.json({ recovered: false, unlocked: false });
      } catch (err) {
        return respondFirestoreError(res, err, "Unable to verify pending payment status.");
      }
    }
  );
  app.post(
    ["/api/payments/failed", "/api/payment/failed"],
    requireStudentAuth,
    async (req, res) => {
      try {
        const studentId = req.studentAuth.studentId;
        const body = req.body || {};
        const orderId = typeof body.razorpay_order_id === "string" ? body.razorpay_order_id.trim() : "";
        const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 300) : "Checkout dismissed or payment failed.";
        if (isValidId(orderId) && canUseAdminFirestore()) {
          try {
            const paymentRef = adminDb.collection("payments").doc(orderId);
            const snap = await paymentRef.get();
            if (snap.exists && snap.data()?.studentId === studentId && snap.data()?.status !== "paid") {
              const studentRef = adminDb.collection("internshipStudents").doc(studentId);
              const studentSnap = await studentRef.get();
              const batch = adminDb.batch();
              batch.update(paymentRef, {
                status: "failed",
                failureReason: reason,
                updatedAt: FieldValue.serverTimestamp()
              });
              if (studentSnap.exists && !isStudentCertificateAlreadyUnlocked(
                studentSnap.data()
              )) {
                batch.update(studentRef, {
                  certificatePaymentStatus: "failed",
                  certificateUnlocked: false,
                  updatedAt: FieldValue.serverTimestamp()
                });
              }
              await batch.commit();
            }
          } catch (err) {
            if (isPermissionDeniedError(err)) {
              adminFirestoreDisabled = true;
            }
          }
        }
        return res.json({ recorded: true });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          "Could not record payment cancellation."
        );
      }
    }
  );
  app.get("/api/admin/session-check", requireFirebaseAdmin, async (req, res) => {
    try {
      const token = (req.headers.authorization || "").slice(7).trim();
      const decoded = await adminAuth.verifyIdToken(token);
      return res.json({
        authorized: true,
        uid: decoded.uid,
        email: decoded.email,
        emailVerified: Boolean(decoded.email_verified)
      });
    } catch {
      return res.status(401).json({ error: "Invalid or expired Firebase ID token." });
    }
  });
  app.get(
    "/api/admin/live-notifications-settings",
    requireFirebaseAdmin,
    async (_req, res) => {
      try {
        const settings = await getLiveNotificationSettings();
        return res.json({
          settings,
          persistenceMode: canUseAdminFirestore() ? "firestore" : "local_memory"
        });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          "Could not load live notification settings."
        );
      }
    }
  );
  app.post(
    "/api/admin/live-notifications-settings",
    requireFirebaseAdmin,
    async (req, res) => {
      try {
        const token = (req.headers.authorization || "").slice(7).trim();
        const decoded = await adminAuth.verifyIdToken(token);
        const adminEmail = String(
          decoded.email || CODEX_ENTERPRISE.adminEmail
        ).toLowerCase();
        const normalized = normalizeLiveNotificationSettings(
          req.body,
          DEFAULT_SETTINGS.domains
        );
        clearLiveFeedCache();
        if (canUseAdminFirestore()) {
          try {
            const logId = `log_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
            const batch = adminDb.batch();
            batch.set(
              adminDb.collection("settings").doc("live_notifications"),
              {
                enabled: normalized.enabled,
                allowApplicantNames: normalized.allowApplicantNames,
                allowedDomains: normalized.allowedDomains,
                frequencySeconds: normalized.frequencySeconds,
                updatedAt: FieldValue.serverTimestamp()
              }
            );
            batch.set(adminDb.collection("adminActivityLogs").doc(logId), {
              logId,
              adminEmail,
              action: "UPDATE_LIVE_NOTIFICATIONS",
              targetType: "settings",
              targetId: "live_notifications",
              details: `${normalized.enabled ? "Enabled" : "Disabled"} popup | Names ${normalized.allowApplicantNames ? "allowed" : "anonymous"} | ${normalized.allowedDomains.length} domains | ${normalized.frequencySeconds}s interval`,
              createdAt: FieldValue.serverTimestamp()
            });
            await batch.commit();
            const saved = await getLiveNotificationSettings();
            return res.json({
              ok: true,
              settings: saved,
              persistenceMode: "firestore"
            });
          } catch (err) {
            if (!isPermissionDeniedError(err)) throw err;
            adminFirestoreDisabled = true;
          }
        }
        devLiveSettingsMemory = {
          ...normalized,
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        return res.json({
          ok: true,
          settings: devLiveSettingsMemory,
          persistenceMode: "local_memory"
        });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          "Could not save live notification settings."
        );
      }
    }
  );
  app.get(
    "/api/admin/rewards-popup-settings",
    requireFirebaseAdmin,
    async (_req, res) => {
      try {
        const settings = await getRewardsPopupSettings();
        return res.json({
          settings,
          persistenceMode: canUseAdminFirestore() ? "firestore" : "local_memory"
        });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          "Could not load rewards popup settings."
        );
      }
    }
  );
  app.get(
    "/api/admin/access-control",
    requireFirebaseAdmin,
    async (_req, res) => {
      try {
        res.setHeader("Cache-Control", "no-store");
        accessControlCache = null;
        const settings = await getAccessControlSettings();
        const envEmailsCount = (process.env.AUTHORIZED_EMAILS || "").split(/[\s,;]+/).filter(Boolean).length;
        const envPhonesCount = (process.env.AUTHORIZED_PHONES || "").split(/[,;\r\n]+/).filter(Boolean).length;
        return res.json({
          settings,
          envOverrides: {
            emailsCount: envEmailsCount,
            phonesCount: envPhonesCount
          },
          persistenceMode: canUseAdminFirestore() ? "firestore" : "local_memory"
        });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          "Could not load access control settings."
        );
      }
    }
  );
  app.post(
    "/api/admin/access-control",
    requireFirebaseAdmin,
    async (req, res) => {
      try {
        res.setHeader("Cache-Control", "no-store");
        const token = (req.headers.authorization || "").slice(7).trim();
        const decoded = await adminAuth.verifyIdToken(token);
        const adminEmail = String(
          decoded.email || CODEX_ENTERPRISE.adminEmail
        ).toLowerCase();
        const normalized = normalizeAccessControlSettings(req.body);
        accessControlCache = null;
        if (canUseAdminFirestore()) {
          try {
            const logId = `log_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
            const batch = adminDb.batch();
            batch.set(adminDb.collection("settings").doc("access_control"), {
              enabled: normalized.enabled,
              requireCaptchaOnAuth: normalized.requireCaptchaOnAuth,
              requireCaptchaOnVerify: normalized.requireCaptchaOnVerify,
              authorizedEmails: normalized.authorizedEmails,
              authorizedPhones: normalized.authorizedPhones,
              updatedAt: FieldValue.serverTimestamp()
            });
            batch.set(adminDb.collection("adminActivityLogs").doc(logId), {
              logId,
              adminEmail,
              action: "UPDATE_ACCESS_CONTROL",
              targetType: "settings",
              targetId: "access_control",
              details: `Restriction: ${normalized.enabled ? "ON" : "OFF"} | Emails: ${normalized.authorizedEmails.length} | Phones: ${normalized.authorizedPhones.length} | CAPTCHA auth: ${normalized.requireCaptchaOnAuth ? "ON" : "OFF"} | verify: ${normalized.requireCaptchaOnVerify ? "ON" : "OFF"}`,
              createdAt: FieldValue.serverTimestamp()
            });
            await batch.commit();
            accessControlCache = null;
            const saved = await getAccessControlSettings();
            return res.json({
              ok: true,
              settings: saved,
              persistenceMode: "firestore"
            });
          } catch (err) {
            if (!isPermissionDeniedError(err)) throw err;
            adminFirestoreDisabled = true;
          }
        }
        devAccessControlMemory = {
          ...normalized,
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        accessControlCache = null;
        return res.json({
          ok: true,
          settings: devAccessControlMemory,
          persistenceMode: "local_memory"
        });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          "Could not save access control settings."
        );
      }
    }
  );
  app.post(
    "/api/admin/rewards-popup-settings",
    requireFirebaseAdmin,
    async (req, res) => {
      try {
        const token = (req.headers.authorization || "").slice(7).trim();
        const decoded = await adminAuth.verifyIdToken(token);
        const adminEmail = String(
          decoded.email || CODEX_ENTERPRISE.adminEmail
        ).toLowerCase();
        const normalized = normalizeRewardsPopupSettings(req.body);
        clearRewardsPopupCache();
        if (canUseAdminFirestore()) {
          try {
            const logId = `log_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
            const batch = adminDb.batch();
            batch.set(adminDb.collection("settings").doc("rewards_popup"), {
              enabled: normalized.enabled,
              eyebrow: normalized.eyebrow,
              heading: normalized.heading,
              subheading: normalized.subheading,
              cards: normalized.cards,
              bottomBanner: normalized.bottomBanner,
              updatedAt: FieldValue.serverTimestamp()
            });
            batch.set(adminDb.collection("adminActivityLogs").doc(logId), {
              logId,
              adminEmail,
              action: "UPDATE_REWARDS_POPUP",
              targetType: "settings",
              targetId: "rewards_popup",
              details: `${normalized.enabled ? "Enabled" : "Disabled"} automatic rewards popup | Heading: ${normalized.heading}`,
              createdAt: FieldValue.serverTimestamp()
            });
            await batch.commit();
            const saved = await getRewardsPopupSettings();
            return res.json({
              ok: true,
              settings: saved,
              persistenceMode: "firestore"
            });
          } catch (err) {
            if (!isPermissionDeniedError(err)) throw err;
            adminFirestoreDisabled = true;
          }
        }
        devRewardsPopupMemory = {
          ...normalized,
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        return res.json({
          ok: true,
          settings: devRewardsPopupMemory,
          persistenceMode: "local_memory"
        });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          "Could not save rewards popup settings."
        );
      }
    }
  );
  app.get("/api/admin/name-corrections", requireFirebaseAdmin, async (_req, res) => {
    try {
      if (canUseAdminFirestore()) {
        try {
          const snap = await adminDb.collection("certificateNameCorrections").orderBy("submittedAt", "desc").limit(300).get();
          return res.json({
            requests: snap.docs.map((d) => serializeDoc(d.data())),
            persistenceMode: "firestore"
          });
        } catch (err) {
          if (!isPermissionDeniedError(err)) throw err;
          adminFirestoreDisabled = true;
        }
      }
      return res.json({
        requests: Array.from(nameCorrectionMemoryStore.values()).reverse(),
        persistenceMode: "local_memory"
      });
    } catch (err) {
      return respondFirestoreError(
        res,
        err,
        "Could not load certificate name correction requests."
      );
    }
  });
  app.post(
    "/api/admin/name-corrections/:requestId/review",
    requireFirebaseAdmin,
    async (req, res) => {
      try {
        const token = (req.headers.authorization || "").slice(7).trim();
        const decoded = await adminAuth.verifyIdToken(token);
        const adminEmail = String(
          decoded.email || CODEX_ENTERPRISE.adminEmail
        ).toLowerCase();
        const requestId = String(req.params.requestId || "").trim();
        const decision = req.body?.decision;
        const adminNote = typeof req.body?.adminNote === "string" ? req.body.adminNote.trim().slice(0, 600) : "";
        if (!requestId) {
          return res.status(400).json({ error: "Request ID is required." });
        }
        if (decision !== "approved" && decision !== "rejected") {
          return res.status(400).json({ error: 'Decision must be "approved" or "rejected".' });
        }
        if (decision === "rejected" && adminNote.length < 3) {
          return res.status(400).json({
            error: "Please provide an explanation note before rejecting this correction request."
          });
        }
        if (canUseAdminFirestore()) {
          try {
            const reqRef = adminDb.collection("certificateNameCorrections").doc(requestId);
            const reqSnap = await reqRef.get();
            if (!reqSnap.exists) {
              return res.status(404).json({ error: "Correction request not found." });
            }
            const reqData = reqSnap.data();
            if (reqData.status !== "pending") {
              return res.status(409).json({
                error: `Request already marked as ${String(reqData.status)}.`
              });
            }
            const studentId = String(reqData.studentId || "");
            const requestedName = String(reqData.requestedName || "");
            const previousName = String(reqData.previousName || "");
            const targetCertId = String(reqData.certificateId || "").trim();
            const batch = adminDb.batch();
            batch.update(reqRef, {
              status: decision,
              adminNote: adminNote || (decision === "approved" ? "Approved and applied to verified certificate record." : ""),
              reviewedBy: adminEmail,
              reviewedAt: FieldValue.serverTimestamp(),
              updatedAt: FieldValue.serverTimestamp()
            });
            if (studentId) {
              batch.update(adminDb.collection("internshipStudents").doc(studentId), {
                ...decision === "approved" ? { fullName: requestedName } : {},
                activeNameCorrectionId: "",
                updatedAt: FieldValue.serverTimestamp()
              });
            }
            if (decision === "approved") {
              if (targetCertId) {
                const certRef = adminDb.collection("certificates").doc(targetCertId);
                const certSnap = await certRef.get();
                if (certSnap.exists) {
                  const certData = certSnap.data();
                  const prevHistory = Array.isArray(certData.nameHistory) ? certData.nameHistory : [];
                  batch.update(certRef, {
                    studentName: requestedName,
                    reissueCount: Number(certData.reissueCount || 0) + 1,
                    nameHistory: [
                      ...prevHistory,
                      {
                        previousName,
                        updatedName: requestedName,
                        correctedAt: (/* @__PURE__ */ new Date()).toISOString(),
                        correctedBy: adminEmail,
                        requestId
                      }
                    ].slice(-20),
                    updatedAt: FieldValue.serverTimestamp()
                  });
                }
              }
              if (studentId) {
                const lorRef = adminDb.collection("recommendationLetters").doc(studentId);
                const lorSnap = await lorRef.get();
                if (lorSnap.exists) {
                  batch.update(lorRef, {
                    studentName: requestedName,
                    updatedAt: FieldValue.serverTimestamp()
                  });
                }
              }
            }
            const logId = `log_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
            batch.set(adminDb.collection("adminActivityLogs").doc(logId), {
              logId,
              adminEmail,
              action: decision === "approved" ? "APPROVE_NAME_CORRECTION" : "REJECT_NAME_CORRECTION",
              targetType: decision === "approved" ? "certificate" : "name_correction",
              targetId: targetCertId || requestId,
              details: decision === "approved" ? `Approved name change "${previousName}" -> "${requestedName}" (${requestId})` : `Rejected name change "${previousName}" -> "${requestedName}" (${adminNote})`,
              createdAt: FieldValue.serverTimestamp()
            });
            await batch.commit();
            return res.json({ ok: true, status: decision, persistenceMode: "firestore" });
          } catch (err) {
            if (!isPermissionDeniedError(err)) throw err;
            adminFirestoreDisabled = true;
          }
        }
        const memReq = nameCorrectionMemoryStore.get(requestId);
        if (!memReq) {
          return res.status(404).json({ error: "Correction request not found." });
        }
        const nowIso = (/* @__PURE__ */ new Date()).toISOString();
        nameCorrectionMemoryStore.set(requestId, {
          ...memReq,
          status: decision,
          adminNote,
          reviewedBy: adminEmail,
          reviewedAt: nowIso,
          updatedAt: nowIso
        });
        const sid = String(memReq.studentId || "");
        const memStudent = studentMemoryStore.get(sid);
        if (memStudent) {
          studentMemoryStore.set(sid, {
            ...memStudent,
            ...decision === "approved" ? { fullName: memReq.requestedName } : {},
            activeNameCorrectionId: ""
          });
        }
        return res.json({ ok: true, status: decision, persistenceMode: "local_memory" });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          "Could not review certificate name correction request."
        );
      }
    }
  );
  app.get("/api/admin/consultations", requireFirebaseAdmin, async (_req, res) => {
    try {
      if (!canUseAdminFirestore()) {
        return res.status(503).json({
          code: "FIRESTORE_IAM_REQUIRED",
          error: "Server-side consultation listing requires Firebase Admin SDK IAM credentials."
        });
      }
      const snap = await adminDb.collection("consultation_requests").orderBy("submittedAt", "desc").limit(300).get();
      return res.json({
        requests: snap.docs.map((d) => serializeDoc(d.data())),
        persistenceMode: "firestore"
      });
    } catch (err) {
      return respondFirestoreError(
        res,
        err,
        "Could not load consultation requests."
      );
    }
  });
  app.post(
    "/api/admin/consultations/:requestId/update",
    requireFirebaseAdmin,
    async (req, res) => {
      try {
        if (!canUseAdminFirestore()) {
          return res.status(503).json({
            code: "FIRESTORE_IAM_REQUIRED",
            error: "Server-side consultation updates require Firebase Admin SDK IAM credentials."
          });
        }
        const token = (req.headers.authorization || "").slice(7).trim();
        const decoded = await adminAuth.verifyIdToken(token);
        const adminEmail = String(
          decoded.email || CODEX_ENTERPRISE.adminEmail
        ).toLowerCase();
        const requestId = String(req.params.requestId || "").trim();
        const status = req.body?.status;
        const adminNotes = typeof req.body?.adminNotes === "string" ? req.body.adminNotes.trim().slice(0, 1500) : "";
        if (!requestId) {
          return res.status(400).json({ error: "Request ID is required." });
        }
        if (!["NEW", "IN_PROGRESS", "COMPLETED"].includes(status)) {
          return res.status(400).json({
            error: "Status must be NEW, IN_PROGRESS, or COMPLETED."
          });
        }
        const docRef = adminDb.collection("consultation_requests").doc(requestId);
        const snap = await docRef.get();
        if (!snap.exists) {
          return res.status(404).json({ error: "Consultation request not found." });
        }
        const logId = `log_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
        const batch = adminDb.batch();
        batch.update(docRef, {
          status,
          adminNotes,
          reviewedBy: adminEmail,
          updatedAt: FieldValue.serverTimestamp()
        });
        batch.set(adminDb.collection("adminActivityLogs").doc(logId), {
          logId,
          adminEmail,
          action: "UPDATE_CONSULTATION",
          targetType: "consultation",
          targetId: requestId,
          details: `Set consultation status to ${status}${adminNotes ? " | Notes updated" : ""}`,
          createdAt: FieldValue.serverTimestamp()
        });
        await batch.commit();
        return res.json({ ok: true, status, persistenceMode: "firestore" });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          "Could not update consultation request."
        );
      }
    }
  );
  app.delete(
    "/api/admin/consultations/:requestId",
    requireFirebaseAdmin,
    async (req, res) => {
      try {
        if (!canUseAdminFirestore()) {
          return res.status(503).json({
            code: "FIRESTORE_IAM_REQUIRED",
            error: "Server-side consultation deletion requires Firebase Admin SDK IAM credentials."
          });
        }
        const token = (req.headers.authorization || "").slice(7).trim();
        const decoded = await adminAuth.verifyIdToken(token);
        const adminEmail = String(
          decoded.email || CODEX_ENTERPRISE.adminEmail
        ).toLowerCase();
        const requestId = String(req.params.requestId || "").trim();
        if (!requestId) {
          return res.status(400).json({ error: "Request ID is required." });
        }
        const docRef = adminDb.collection("consultation_requests").doc(requestId);
        const snap = await docRef.get();
        if (!snap.exists) {
          return res.status(404).json({ error: "Consultation request not found." });
        }
        const logId = `log_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
        const batch = adminDb.batch();
        batch.delete(docRef);
        batch.set(adminDb.collection("adminActivityLogs").doc(logId), {
          logId,
          adminEmail,
          action: "DELETE_CONSULTATION",
          targetType: "consultation",
          targetId: requestId,
          details: `Deleted consultation inquiry ${requestId}`,
          createdAt: FieldValue.serverTimestamp()
        });
        await batch.commit();
        return res.json({ ok: true, deletedId: requestId, persistenceMode: "firestore" });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          "Could not delete consultation request."
        );
      }
    }
  );
  if (includeCatchAll) {
    app.all("/api/*", (req, res) => {
      res.status(404).json({
        error: `API route ${req.method} ${req.originalUrl || req.url} not found.`
      });
    });
  }
  const jsonErrorHandler = (err, _req, res, next) => {
    if (res.headersSent) return next(err);
    const status = typeof err?.status === "number" ? err.status : 500;
    const isSyntax = err instanceof SyntaxError && status === 400;
    return res.status(status).json({
      error: isSyntax ? "Invalid JSON request payload." : "An unexpected server error occurred. Please try again."
    });
  };
  app.use(jsonErrorHandler);
  return app;
}

// server/vercelHandler.ts
var cachedApp = null;
function getExpressApp() {
  if (!cachedApp) {
    cachedApp = createApiApp({ includeCatchAll: true });
  }
  return cachedApp;
}
function getHeaderString(req, name) {
  const val = req.headers[name];
  if (Array.isArray(val)) return String(val[0] || "").trim();
  return typeof val === "string" ? val.trim() : "";
}
function normalizeVercelRequestUrl(req, fixedApiPath) {
  const rawUrl = req.url || "/";
  const parsed = new URL(rawUrl, "http://localhost");
  const pathParam = parsed.searchParams.get("__path") || parsed.searchParams.get("path");
  parsed.searchParams.delete("__path");
  parsed.searchParams.delete("path");
  const remainingQs = parsed.searchParams.toString();
  const qsSuffix = remainingQs ? `?${remainingQs}` : "";
  if (fixedApiPath) {
    const cleanFixed = fixedApiPath.startsWith("/api/") ? fixedApiPath : `/api/${fixedApiPath.replace(/^\/+/, "")}`;
    if (pathParam && cleanFixed === "/api/certificates/verify") {
      const cleanSub = pathParam.replace(/^\/+/, "");
      if (cleanSub && cleanSub !== "certificates/verify") {
        return `${cleanFixed}/${cleanSub}${qsSuffix}`;
      }
    }
    return `${cleanFixed}${qsSuffix}`;
  }
  if (pathParam) {
    const cleanSubPath = pathParam.replace(/^\/+/, "").replace(/^api\/+/, "").replace(/^index(?:\.js)?(?:\/+|$)/, "");
    return `/api/${cleanSubPath}${qsSuffix}`;
  }
  const headerUrl = getHeaderString(req, "x-vercel-original-url") || getHeaderString(req, "x-invoke-path") || getHeaderString(req, "x-forwarded-uri");
  if (headerUrl) {
    try {
      const headerParsed = new URL(headerUrl, "http://localhost");
      if (headerParsed.pathname.startsWith("/api/") && headerParsed.pathname !== "/api/index" && headerParsed.pathname !== "/api/index.js") {
        return `${headerParsed.pathname}${qsSuffix || headerParsed.search}`;
      }
    } catch {
    }
  }
  if (parsed.pathname === "/api/index" || parsed.pathname === "/api/index.js" || parsed.pathname === "/index" || parsed.pathname === "/") {
    return `/api${qsSuffix}`;
  }
  if (!parsed.pathname.startsWith("/api")) {
    const cleanSubPath = parsed.pathname.replace(/^\/+/, "");
    return `/api/${cleanSubPath}${qsSuffix}`;
  }
  return `${parsed.pathname}${qsSuffix}`;
}
function createVercelRouteHandler(fixedApiPath) {
  return function vercelRouteHandler(req, res) {
    try {
      req.url = normalizeVercelRequestUrl(req, fixedApiPath);
      const app = getExpressApp();
      return app(
        req,
        res
      );
    } catch (err) {
      console.error("Vercel API handler runtime exception:", err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.end(
          JSON.stringify({
            error: err instanceof Error && err.message ? err.message : "Internal server error in API handler."
          })
        );
      }
    }
  };
}
var defaultHandler = createVercelRouteHandler();
var vercelHandler_default = defaultHandler;
export {
  createVercelRouteHandler,
  vercelHandler_default as default
};
