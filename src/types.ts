export const INTERNSHIP_DOMAINS = [
  'Full Stack Web Development',
  'Web Development',
  'Python Programming',
  'Java Development',
  'UI/UX Design',
  'AI & Machine Learning',
  'Data Science',
  'Digital Marketing',
] as const;

export type InternshipDomain = string;

export type AccountStatus = 'active' | 'inactive';
export type InternshipStatus = 'active' | 'completed';
export type CertificatePreference = 'undecided' | 'free_only' | 'requested';
export type PaymentStatus = 'locked' | 'unlocked' | 'paid' | 'failed';
export type CertificatePaymentStatus = 'pending' | 'paid' | 'failed';
export type CertificateStatus = 'Locked' | 'Unlocked' | 'Issued';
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
  lastDownloadedAt?: FirestoreTimestampLike | string | null;
  issuedAt?: FirestoreTimestampLike | string | null;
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
