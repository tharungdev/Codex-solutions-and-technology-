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
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  certificateId?: string;
  paymentVerifiedAt?: FirestoreTimestampLike | string | null;
  linkedinUrl: string;
  githubUrl: string;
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

export interface SupportTicket {
  ticketId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  subject: string;
  message: string;
  status: TicketStatus;
  adminReply: string;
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
}
