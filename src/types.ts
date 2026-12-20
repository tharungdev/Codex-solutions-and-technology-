export interface ProfessionDomainGroup {
  id: string;
  profession: string;
  shortLabel: string;
  summary: string;
  domains: readonly string[];
}

export const PROFESSION_DOMAIN_GROUPS: readonly ProfessionDomainGroup[] = [
  {
    id: 'software',
    profession: 'Software & Web Engineering',
    shortLabel: 'Software & IT',
    summary: 'CS, IT, MCA, BCA & full-stack application builders',
    domains: [
      'Full Stack Web Development',
      'Web Development',
      'Frontend Development (React & TypeScript)',
      'Backend & API Engineering',
      'Python Programming',
      'Java Development',
      'Android & Mobile App Development',
      'C / C++ & Systems Programming',
    ],
  },
  {
    id: 'data-ai',
    profession: 'AI, Data & Cloud Technology',
    shortLabel: 'AI, Data & Cloud',
    summary: 'Analytics, machine learning, cloud infrastructure & security',
    domains: [
      'AI & Machine Learning',
      'Data Science',
      'Data Analytics & Business Intelligence',
      'Cloud Computing & DevOps',
      'Cybersecurity & Ethical Hacking',
    ],
  },
  {
    id: 'design-media',
    profession: 'Design, Media & Creative',
    shortLabel: 'Design & Media',
    summary: 'Visual design, UI/UX, motion graphics & content creation',
    domains: [
      'UI/UX Design',
      'Graphic Design & Brand Identity',
      'Video Editing & Motion Graphics',
      'Content Writing & Copywriting',
    ],
  },
  {
    id: 'business-finance',
    profession: 'Business, Finance & Management',
    shortLabel: 'Business & MBA',
    summary: 'MBA, BBA, B.Com, HR, finance, marketing & operations',
    domains: [
      'Digital Marketing',
      'Human Resources (HR) & Talent Acquisition',
      'Finance, Accounting & Financial Analysis',
      'Business Development & Sales Strategy',
      'Project Management & Operations',
    ],
  },
  {
    id: 'core-engineering',
    profession: 'Core Engineering & Hardware',
    shortLabel: 'Core Engineering',
    summary: 'ECE, EEE, Mechanical, Civil & industrial engineering tracks',
    domains: [
      'Embedded Systems & IoT',
      'VLSI & Electronics Design',
      'AutoCAD & Mechanical Design',
      'Civil & Structural CAD Planning',
    ],
  },
  {
    id: 'healthcare-biotech',
    profession: 'Healthcare, Biotech & Life Sciences',
    shortLabel: 'Healthcare & Biotech',
    summary: 'Biotech, pharmacy, life sciences & healthcare data roles',
    domains: [
      'Bioinformatics & Healthcare Analytics',
      'Clinical Research & Medical Documentation',
    ],
  },
] as const;

export const INTERNSHIP_DOMAINS = PROFESSION_DOMAIN_GROUPS.flatMap(
  (group) => group.domains
);

export function mergeDefaultProfessionDomains(saved?: unknown): string[] {
  const savedList = Array.isArray(saved)
    ? saved
        .map((d) => (typeof d === 'string' ? d.trim() : ''))
        .filter(Boolean)
    : [];
  const merged = new Set<string>([...INTERNSHIP_DOMAINS, ...savedList]);
  return Array.from(merged);
}

export function groupDomainsByProfession(
  availableDomains: readonly string[]
): Array<{
  id: string;
  profession: string;
  shortLabel: string;
  domains: string[];
}> {
  const domainSet = new Set(availableDomains);
  const assigned = new Set<string>();
  const groups: Array<{
    id: string;
    profession: string;
    shortLabel: string;
    domains: string[];
  }> = [];

  for (const grp of PROFESSION_DOMAIN_GROUPS) {
    const matched = grp.domains.filter((d) => domainSet.has(d));
    if (matched.length > 0) {
      matched.forEach((d) => assigned.add(d));
      groups.push({
        id: grp.id,
        profession: grp.profession,
        shortLabel: grp.shortLabel,
        domains: matched,
      });
    }
  }

  const extras = availableDomains.filter((d) => !assigned.has(d));
  if (extras.length > 0) {
    groups.push({
      id: 'custom',
      profession: 'Specialized & Additional Domains',
      shortLabel: 'Other Tracks',
      domains: extras,
    });
  }

  return groups;
}

export function getProfessionForDomain(domain: string): string {
  const match = PROFESSION_DOMAIN_GROUPS.find((grp) =>
    grp.domains.includes(domain)
  );
  return match?.profession || 'Specialized & Additional Domains';
}

export type InternshipDomain = string;

export type AccountStatus = 'active' | 'inactive';
export type InternshipStatus = 'active' | 'completed';
export type CertificatePreference = 'undecided' | 'free_only' | 'requested';
export type PaymentStatus = 'locked' | 'unlocked' | 'paid' | 'failed';
export type CertificatePaymentStatus = 'pending' | 'paid' | 'failed';
export type CertificateStatus = 'Locked' | 'Unlocked' | 'Issued';
export type CredentialBadgeStatus = 'Locked' | 'Unlocked' | 'Processing' | 'Issued';
export type NameCorrectionStatus = 'pending' | 'approved' | 'rejected';
export type TaskStatus = 'not_submitted' | 'submitted' | 'approved' | 'rejected';
export type ApprovalMode = 'pending' | 'automatic_submission' | 'admin_review';
export type CertificateKind = 'COMPLETION' | 'INTERNSHIP';
export type CertificateRecordStatus = 'VERIFIED' | 'REVOKED';
export type TicketStatus = 'open' | 'resolved';

export type PortalTab =
  | 'dashboard'
  | 'tasks'
  | 'offer'
  | 'lor'
  | 'rewards'
  | 'workshops'
  | 'certificates'
  | 'placement'
  | 'support'
  | 'profile'
  | 'refer';

export type WorkshopStatus = 'upcoming' | 'live' | 'completed';
export type RewardEligibilityRule =
  | 'all_students'
  | 'tasks_completed'
  | 'certificate_verified';
export type RewardRedemptionStatus =
  | 'pending'
  | 'approved'
  | 'fulfilled'
  | 'rejected';
export type PlacementOpportunityType =
  | 'internship'
  | 'full_time'
  | 'part_time'
  | 'freelance'
  | 'apprenticeship';
export type LorStatus = 'requested' | 'approved' | 'rejected';
export type ReferralStatus = 'registered' | 'eligible' | 'approved' | 'rejected';

export interface FirestoreTimestampLike {
  toDate?: () => Date;
  seconds: number;
  nanoseconds?: number;
}

export interface InternshipStudent {
  studentId: string;
  studentCode: string;
  fullName: string;
  email: string;
  mobile: string;
  countryCode?: string;
  nationalMobile?: string;
  ticketIds?: string[];
  nameCorrectionIds?: string[];
  activeNameCorrectionId?: string;
  college: string;
  degree: string;
  internshipDomain: InternshipDomain;
  registrationDetails: string;
  internshipStartDate: string;
  internshipEndDate: string;
  accountStatus: AccountStatus;
  internshipStatus: InternshipStatus;
  certificatePreference: CertificatePreference;
  paymentStatus: PaymentStatus;
  certificateStatus: CertificateStatus;
  completionCertId: string;
  certificatePaymentStatus?: CertificatePaymentStatus;
  certificateUnlocked?: boolean;
  lorUnlocked?: boolean;
  lorStatus?: LorStatus;
  lorCode?: string;
  lorIssuedDate?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  certificateId?: string;
  paymentVerifiedAt?: FirestoreTimestampLike | string | null;
  linkedinUrl: string;
  githubUrl: string;
  referredByCode?: string;
  createdAt?: FirestoreTimestampLike | string | null;
  updatedAt?: FirestoreTimestampLike | string | null;
}

export interface TaskSubmission {
  submissionId: string;
  studentId: string;
  studentName: string;
  internshipDomain: InternshipDomain;
  order: number;
  kind: string;
  title: string;
  description: string;
  submittedLink: string;
  repositoryUrl: string;
  liveUrl: string;
  notes: string;
  status: TaskStatus;
  approvalMode: ApprovalMode;
  adminFeedback: string;
  submittedAt?: FirestoreTimestampLike | string | null;
  createdAt?: FirestoreTimestampLike | string | null;
  updatedAt?: FirestoreTimestampLike | string | null;
}

export interface PaymentRecord {
  paymentId: string;
  studentId: string;
  studentCode?: string;
  studentName: string;
  studentEmail: string;
  internshipDomain: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  amountInr: number;
  currency: 'INR';
  status: 'created' | 'paid' | 'failed';
  failureReason: string;
  certificateId: string;
  certificateUnlocked?: boolean;
  lorUnlocked?: boolean;
  lorCode?: string;
  verifiedAt?: FirestoreTimestampLike | string | null;
  createdAt?: FirestoreTimestampLike | string | null;
  updatedAt?: FirestoreTimestampLike | string | null;
}

export interface CertificateNameHistoryEntry {
  previousName: string;
  updatedName: string;
  correctedAt: string;
  correctedBy: string;
  requestId: string;
}

export interface CertificateNameCorrectionRequest {
  requestId: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  studentEmail: string;
  internshipDomain: string;
  certificateId: string;
  previousName: string;
  requestedName: string;
  reason: string;
  status: NameCorrectionStatus;
  adminNote: string;
  reviewedBy: string;
  reviewedAt?: FirestoreTimestampLike | string | null;
  submittedAt?: FirestoreTimestampLike | string | null;
  updatedAt?: FirestoreTimestampLike | string | null;
}

export interface CertificateRecord {
  certificateId: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  college: string;
  internshipDomain: InternshipDomain;
  startDate: string;
  endDate: string;
  issueDate: string;
  paymentId: string;
  kind: CertificateKind;
  status: CertificateRecordStatus;
  downloadCount: number;
  reissueCount: number;
  nameHistory?: CertificateNameHistoryEntry[];
  lastDownloadedAt?: FirestoreTimestampLike | string | null;
  issuedAt?: FirestoreTimestampLike | string | null;
  updatedAt?: FirestoreTimestampLike | string | null;
}

export interface WebsiteSettings {
  certificateFeeInr: number;
  domains: string[];
  companyPhone: string;
  companyEmail: string;
  companyAddress: string;
  companyWebsite: string;
  signatoryName: string;
  signatoryTitle: string;
  certificateSubtitle: string;
  updatedAt?: FirestoreTimestampLike | string | null;
}

export interface SupportMessage {
  sender: 'student' | 'admin';
  text: string;
  sentAt: string;
}

export interface SupportTicket {
  ticketId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  subject: string;
  message: string;
  status: TicketStatus;
  adminReply: string;
  messages?: SupportMessage[];
  createdAt?: FirestoreTimestampLike | string | null;
  updatedAt?: FirestoreTimestampLike | string | null;
}

export interface AdminActivityLog {
  logId: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt?: FirestoreTimestampLike | string | null;
}

export interface StudentSessionData {
  token: string;
  student: InternshipStudent;
  tasks: TaskSubmission[];
  payments: PaymentRecord[];
  certificate: CertificateRecord | null;
  lor?: RecommendationLetter | null;
  tickets?: SupportTicket[];
  nameCorrections?: CertificateNameCorrectionRequest[];
}

export interface RegistrationPayload {
  fullName: string;
  email: string;
  mobile: string;
  countryCode?: string;
  nationalMobile?: string;
  college: string;
  degree: string;
  internshipDomain: InternshipDomain;
  registrationDetails?: string;
  certificatePreference?: CertificatePreference;
  referredByCode?: string;
  turnstileToken?: string;
}

export interface WorkshopSession {
  workshopId: string;
  title: string;
  description: string;
  domain: string;
  instructor: string;
  scheduledDate: string;
  scheduledTime: string;
  durationMinutes: number;
  meetingUrl: string;
  recordingUrl: string;
  status: WorkshopStatus;
  isPublished: boolean;
  createdAt?: FirestoreTimestampLike | string | null;
  updatedAt?: FirestoreTimestampLike | string | null;
}

export interface WorkshopRegistration {
  registrationId: string;
  workshopId: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  studentEmail: string;
  internshipDomain: string;
  status: 'registered' | 'cancelled';
  registeredAt?: FirestoreTimestampLike | string | null;
  updatedAt?: FirestoreTimestampLike | string | null;
}

export interface CareerReward {
  rewardId: string;
  title: string;
  description: string;
  category: string;
  eligibilityRule: RewardEligibilityRule;
  terms: string;
  isActive: boolean;
  createdAt?: FirestoreTimestampLike | string | null;
  updatedAt?: FirestoreTimestampLike | string | null;
}

export interface RewardRedemption {
  redemptionId: string;
  rewardId: string;
  rewardTitle: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  studentEmail: string;
  internshipDomain: string;
  status: RewardRedemptionStatus;
  studentNote: string;
  adminRemarks: string;
  requestedAt?: FirestoreTimestampLike | string | null;
  updatedAt?: FirestoreTimestampLike | string | null;
}

export interface PlacementOpportunity {
  opportunityId: string;
  title: string;
  company: string;
  location: string;
  domain: string;
  opportunityType: PlacementOpportunityType;
  experienceLevel: string;
  description: string;
  applyUrl: string;
  deadline: string;
  isActive: boolean;
  createdAt?: FirestoreTimestampLike | string | null;
  updatedAt?: FirestoreTimestampLike | string | null;
}

export interface RecommendationLetter {
  lorId: string;
  lorCode: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  studentEmail: string;
  college: string;
  internshipDomain: string;
  internshipStartDate: string;
  internshipEndDate: string;
  purpose: string;
  studentNotes: string;
  status: LorStatus;
  adminRemarks: string;
  performanceSummary: string;
  issuedDate: string;
  reviewedBy: string;
  certificateId?: string;
  paymentId?: string;
  approvedTasksCount?: number;
  approvedTaskTitles?: string[];
  autoUnlocked?: boolean;
  requestedAt?: FirestoreTimestampLike | string | null;
  updatedAt?: FirestoreTimestampLike | string | null;
}

export interface ReferralSettings {
  isEnabled: boolean;
  programTitle: string;
  eligibilityRules: string;
  rewardDescription: string;
  terms: string;
  updatedAt?: FirestoreTimestampLike | string | null;
}

export interface ReferralCodeIndex {
  referralCode: string;
  referrerStudentId: string;
  referralCount: number;
  verifiedCount: number;
  referralIds: string[];
  createdAt?: FirestoreTimestampLike | string | null;
  updatedAt?: FirestoreTimestampLike | string | null;
}

export interface ReferralRecord {
  referralId: string;
  referralCode: string;
  referrerStudentId: string;
  referredStudentId: string;
  referredStudentName: string;
  referredStudentCode: string;
  referredDomain: string;
  status: ReferralStatus;
  adminNote: string;
  createdAt?: FirestoreTimestampLike | string | null;
  updatedAt?: FirestoreTimestampLike | string | null;
}

export type ConsultationStatus = 'NEW' | 'IN_PROGRESS' | 'COMPLETED';

export interface ConsultationRequest {
  requestId: string;
  fullName: string;
  email: string;
  company: string;
  details: string;
  sourcePage: string;
  status: ConsultationStatus;
  adminNotes: string;
  reviewedBy: string;
  submittedAt?: FirestoreTimestampLike | string | null;
  updatedAt?: FirestoreTimestampLike | string | null;
}

