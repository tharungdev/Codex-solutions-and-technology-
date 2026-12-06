import { CODEX_ENTERPRISE, getModulesForDomain } from './curriculum';
import type {
  CertificateRecord,
  InternshipStudent,
  TaskSubmission,
} from '../types';

export interface TourStep {
  id: string;
  stepNumber: number;
  title: string;
  category: string;
  description: string;
  tip?: string;
  targetSelector: string;
  view: 'landing' | 'portal';
  portalTab?: 'dashboard' | 'tasks' | 'offer' | 'certificates' | 'profile' | 'support';
  preferredPlacement?: 'top' | 'bottom' | 'left' | 'right' | 'center';
}

export const TOUR_STEPS: TourStep[] = [
  {
    id: 'home',
    stepNumber: 1,
    title: 'Welcome to Codex Solutions',
    category: 'Home & Overview',
    description:
      'Codex Solutions and Technologies provides immersive, industry-aligned virtual internships with real engineering assignments, instant offer letters, and recognized completion certificates.',
    tip: 'Everything you need to complete your internship is accessible online without any third-party tools.',
    targetSelector: '[data-tour="tour-home"]',
    view: 'landing',
    preferredPlacement: 'bottom',
  },
  {
    id: 'domains',
    stepNumber: 2,
    title: 'Choose Your Internship Domain',
    category: 'Internship Tracks',
    description:
      'We offer specialized tracks in Full Stack Web Development, Web Development, Python Programming, Java, UI/UX Design, AI & Machine Learning, Data Science, and Digital Marketing.',
    tip: 'Click any domain tab to explore its weekly modules and hands-on capstone project before registering.',
    targetSelector: '[data-tour="tour-domains"]',
    view: 'landing',
    preferredPlacement: 'bottom',
  },
  {
    id: 'free-internship',
    stepNumber: 3,
    title: '100% Free Internship Participation',
    category: 'Free Program',
    description:
      'Internship participation is completely free for all students. There are no upfront fees, hidden application costs, or subscription charges to enroll and submit tasks.',
    tip: 'You can finish all project modules and complete the internship program freely.',
    targetSelector: '[data-tour="tour-free-internship"]',
    view: 'landing',
    preferredPlacement: 'top',
  },
  {
    id: 'certificate-info',
    stepNumber: 4,
    title: 'Optional Certificate Processing',
    category: 'Certificate Policy',
    description:
      'An official QR-verifiable A4 completion certificate endorsed by our Founder & CEO is strictly optional. A small ₹100 administrative fee applies only if you choose to claim it after completing all 5 tasks.',
    tip: 'Students who choose not to purchase a certificate can still participate and complete the internship.',
    targetSelector: '[data-tour="tour-certificate-info"]',
    view: 'landing',
    preferredPlacement: 'bottom',
  },
  {
    id: 'registration',
    stepNumber: 5,
    title: 'Simple Student Registration',
    category: 'Registration',
    description:
      'Click "Register Free" to create your workspace. Fill in your full name, email, mobile number (with automatic country code detection), college name, and chosen domain.',
    tip: 'Your mobile number and email serve as your future login credentials—no password creation needed!',
    targetSelector: '[data-tour="tour-register-cta"]',
    view: 'landing',
    preferredPlacement: 'top',
  },
  {
    id: 'login',
    stepNumber: 6,
    title: 'Passwordless Student Login',
    category: 'Student Portal Access',
    description:
      'Registered students sign in with just their registered email address and mobile number. No passwords, OTPs, or social sign-in accounts are required.',
    tip: 'Your student workspace opens instantly from any desktop, tablet, or smartphone.',
    targetSelector: '[data-tour="tour-login-cta"]',
    view: 'landing',
    preferredPlacement: 'bottom',
  },
  {
    id: 'dashboard',
    stepNumber: 7,
    title: 'Your Student Dashboard',
    category: 'Workspace Overview',
    description:
      'Welcome to your private Student Workspace! Here you can view your active domain, student code, progress bar, milestone criteria, and quick action buttons.',
    tip: 'The milestone counter tracks your approved modules towards internship completion.',
    targetSelector: '[data-tour="tour-portal-dashboard"]',
    view: 'portal',
    portalTab: 'dashboard',
    preferredPlacement: 'bottom',
  },
  {
    id: 'offer-letter',
    stepNumber: 8,
    title: 'Official Internship Offer Letter',
    category: 'Credentials & Onboarding',
    description:
      'Your official Codex Solutions Internship Offer Letter is generated immediately upon registration. You can preview the executive document and download the high-resolution PDF anytime.',
    tip: 'Share your offer letter on LinkedIn to celebrate your internship commencement.',
    targetSelector: '[data-tour="tour-portal-offer"]',
    view: 'portal',
    portalTab: 'offer',
    preferredPlacement: 'bottom',
  },
  {
    id: 'tasks',
    stepNumber: 9,
    title: 'Assigned Internship Tasks',
    category: 'Practical Modules',
    description:
      'Each internship track contains 5 structured tasks: 1 prerequisite onboarding activity followed by 4 weekly practical project modules.',
    tip: 'Click any module step to view detailed objectives, guidelines, and instructions.',
    targetSelector: '[data-tour="tour-portal-tasks"]',
    view: 'portal',
    portalTab: 'tasks',
    preferredPlacement: 'bottom',
  },
  {
    id: 'task-submission',
    stepNumber: 10,
    title: 'Task Submission & Verification',
    category: 'Deliverables Submission',
    description:
      'Submit your completed project by pasting any valid link (such as GitHub, live website, LinkedIn post, or Drive). Submissions are verified and approved within 1–2 minutes!',
    tip: 'You can update and resubmit your link anytime if you enhance your project later.',
    targetSelector: '[data-tour="tour-portal-submission"]',
    view: 'portal',
    portalTab: 'tasks',
    preferredPlacement: 'top',
  },
  {
    id: 'completion-status',
    stepNumber: 11,
    title: 'Internship Completion Status',
    category: 'Program Completion',
    description:
      'Once all 5 required tasks are submitted and approved after review, your internship status advances to "Completed" and optional certificate processing unlocks.',
    tip: 'All 5 tasks must be completed and approved before certificate processing is available.',
    targetSelector: '[data-tour="tour-portal-status"]',
    view: 'portal',
    portalTab: 'dashboard',
    preferredPlacement: 'left',
  },
  {
    id: 'certificate-request',
    stepNumber: 12,
    title: 'Optional Certificate Request',
    category: 'Certificate Claim',
    description:
      'After completing all 5 tasks, open the Certificate tab. You can either stay on the free completed track or proceed with the optional ₹100 certificate claim via Razorpay.',
    tip: 'Students who choose the free option can still change their mind and request a certificate later.',
    targetSelector: '[data-tour="tour-portal-cert-request"]',
    view: 'portal',
    portalTab: 'certificates',
    preferredPlacement: 'bottom',
  },
  {
    id: 'certificate-download',
    stepNumber: 13,
    title: 'Download Verified Certificate PDF',
    category: 'Verified Credential',
    description:
      'Once issued, your official A4 landscape completion certificate is ready for instant PDF download. It includes a live QR verification code, MSME Udyam registration, and founder signature.',
    tip: 'Anyone can verify your credential by scanning the QR code or searching your Certificate ID.',
    targetSelector: '[data-tour="tour-portal-cert-download"]',
    view: 'portal',
    portalTab: 'certificates',
    preferredPlacement: 'top',
  },
];

export const DEMO_TOUR_STUDENT: InternshipStudent = {
  studentId: 'stu_demo_tour_guide',
  studentCode: 'COD-DEMO2026',
  fullName: 'Karthik Subramanian',
  email: 'karthik.demo@college.edu',
  mobile: '+919876543210',
  countryCode: '+91',
  nationalMobile: '9876543210',
  college: 'Anna University College of Engineering',
  degree: 'B.E. Computer Science & Engineering',
  internshipDomain: 'Full Stack Web Development',
  registrationDetails: 'Guided Tour Demonstration Profile',
  internshipStartDate: '2026-12-05',
  internshipEndDate: '2027-01-03',
  accountStatus: 'active',
  internshipStatus: 'completed',
  certificatePreference: 'requested',
  paymentStatus: 'paid',
  certificateStatus: 'Issued',
  completionCertId: 'CODEX-INT-2026-00001',
  linkedinUrl: 'https://linkedin.com/in/demo-intern',
  githubUrl: 'https://github.com/demo-intern',
  ticketIds: [],
};

const rawModules = getModulesForDomain('Full Stack Web Development');

export const DEMO_TOUR_TASKS: TaskSubmission[] = rawModules.map((m) => ({
  submissionId: `stu_demo_tour_guide_module_${m.order}`,
  studentId: 'stu_demo_tour_guide',
  studentName: 'Karthik Subramanian',
  internshipDomain: 'Full Stack Web Development',
  order: m.order,
  kind: m.kind,
  title: m.title,
  description: m.description,
  submittedLink:
    m.order === 1
      ? 'https://linkedin.com/posts/demo-offer-letter-share'
      : `https://github.com/demo-intern/codex-module-${m.order}`,
  repositoryUrl: `https://github.com/demo-intern/codex-module-${m.order}`,
  liveUrl: `https://codex-demo-project-${m.order}.web.app`,
  notes: 'Deliverable complete and verified as part of the student onboarding tour.',
  status: 'approved',
  approvalMode: 'automatic_submission',
  adminFeedback: 'Deliverable reviewed and approved.',
}));

export const DEMO_TOUR_CERTIFICATE: CertificateRecord = {
  certificateId: 'CODEX-INT-2026-00001',
  studentId: 'stu_demo_tour_guide',
  studentCode: 'COD-DEMO2026',
  studentName: 'Karthik Subramanian',
  college: 'Anna University College of Engineering',
  internshipDomain: 'Full Stack Web Development',
  startDate: '2026-12-05',
  endDate: '2027-01-03',
  issueDate: '2026-12-06',
  paymentId: 'pay_demo_rzp_verified',
  kind: 'COMPLETION',
  status: 'VERIFIED',
  downloadCount: 1,
  reissueCount: 0,
};
