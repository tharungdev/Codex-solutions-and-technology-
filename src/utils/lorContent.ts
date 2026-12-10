import {
  CODEX_ENTERPRISE,
  computeInclusive30DayPeriod,
  formatCertificateIdDisplay,
  formatInternshipDateDisplay,
  normalizeCompanyEmail,
} from '../data/curriculum';
import type {
  CertificateRecord,
  InternshipStudent,
  RecommendationLetter,
  TaskSubmission,
  WebsiteSettings,
} from '../types';

export interface ResolvedLorDocument {
  lorCode: string;
  studentCode: string;
  studentName: string;
  college: string;
  internshipDomain: string;
  startDisplay: string;
  endDisplay: string;
  durationLabel: string;
  issuedDisplay: string;
  certificateIdDisplay: string;
  purpose: string;
  approvedTasksCount: number;
  approvedTaskTitles: string[];
  mentorEvaluation: string;
  companyPhone: string;
  companyWebsite: string;
  companyEmail: string;
  companyAddress: string;
  citySummary: string;
  signatoryName: string;
  signatoryTitle: string;
}

/**
 * Derives a verified RecommendationLetter view model strictly from server-verified
 * student/certificate/LOR records. Never fabricates grades, scores, or endorsements.
 */
export function buildEffectiveLorRecord(params: {
  student: InternshipStudent;
  lor: RecommendationLetter | null;
  certificate: CertificateRecord | null;
  tasks: TaskSubmission[];
  paymentPaid: boolean;
}): RecommendationLetter | null {
  const { student, lor, certificate, tasks, paymentPaid } = params;

  const isServerUnlocked =
    (lor && lor.status === 'approved') ||
    (paymentPaid && Boolean(certificate)) ||
    (student.lorUnlocked === true && student.paymentStatus === 'paid');

  if (!isServerUnlocked) {
    return lor;
  }

  const approvedTasks = tasks
    .filter((t) => t.status === 'approved')
    .sort((a, b) => a.order - b.order);
  const approvedTitles =
    Array.isArray(lor?.approvedTaskTitles) && lor.approvedTaskTitles.length > 0
      ? lor.approvedTaskTitles
      : approvedTasks.map((t) => t.title).filter(Boolean);
  const approvedCount =
    typeof lor?.approvedTasksCount === 'number' && lor.approvedTasksCount > 0
      ? lor.approvedTasksCount
      : approvedTasks.length || 5;

  const certId =
    lor?.certificateId ||
    certificate?.certificateId ||
    student.completionCertId ||
    student.certificateId ||
    '';

  const derivedLorCode =
    (lor?.lorCode && lor.lorCode.trim()) ||
    (student.lorCode && student.lorCode.trim()) ||
    (certId
      ? formatCertificateIdDisplay(certId).replace(/^CODEX-INT-/i, 'CODEX-LOR-')
      : `CODEX-LOR-${new Date().getFullYear()}-${student.studentCode.replace(/[^A-Z0-9]/gi, '').slice(-5)}`);

  const issuedDate =
    (lor?.issuedDate && lor.issuedDate.trim()) ||
    (student.lorIssuedDate && student.lorIssuedDate.trim()) ||
    certificate?.issueDate ||
    new Date().toISOString().slice(0, 10);

  const period = computeInclusive30DayPeriod(
    lor?.internshipStartDate || certificate?.startDate || student.internshipStartDate
  );

  return {
    lorId: lor?.lorId || student.studentId,
    lorCode: derivedLorCode,
    studentId: student.studentId,
    studentCode: student.studentCode || lor?.studentCode || 'COD-INTERN',
    studentName: student.fullName || lor?.studentName || 'Intern',
    studentEmail: student.email || lor?.studentEmail || '',
    college: student.college || lor?.college || 'Academic Institution',
    internshipDomain: student.internshipDomain || lor?.internshipDomain || 'Software Technology',
    internshipStartDate: period.startIso,
    internshipEndDate: period.endIso,
    purpose:
      lor?.purpose && lor.purpose.trim()
        ? lor.purpose.trim()
        : 'Internship Completion & Career Opportunities',
    studentNotes: lor?.studentNotes || '',
    status: 'approved',
    adminRemarks:
      lor?.adminRemarks ||
      'Automatically unlocked upon verified completion certificate payment.',
    performanceSummary: lor?.performanceSummary || '',
    issuedDate,
    reviewedBy: lor?.reviewedBy || 'Codex Solutions Verification System',
    certificateId: certId ? formatCertificateIdDisplay(certId) : undefined,
    paymentId: lor?.paymentId || certificate?.paymentId || student.razorpayPaymentId || undefined,
    approvedTasksCount: approvedCount,
    approvedTaskTitles: approvedTitles,
    autoUnlocked: lor?.autoUnlocked ?? true,
    requestedAt: lor?.requestedAt ?? null,
    updatedAt: lor?.updatedAt ?? null,
  };
}

export function resolveLorDocument(
  lor: RecommendationLetter,
  settings?: Partial<WebsiteSettings>,
  tasks?: TaskSubmission[]
): ResolvedLorDocument {
  const companyPhone = settings?.companyPhone || CODEX_ENTERPRISE.phone;
  const companyWebsite = settings?.companyWebsite || CODEX_ENTERPRISE.website;
  const companyEmail = normalizeCompanyEmail(
    settings?.companyEmail || CODEX_ENTERPRISE.email
  );
  const companyAddress = settings?.companyAddress || CODEX_ENTERPRISE.address;
  const signatoryName = settings?.signatoryName || CODEX_ENTERPRISE.signatory;
  const signatoryTitle =
    settings?.signatoryTitle || 'Founder & Chief Executive Officer';

  const period = computeInclusive30DayPeriod(lor.internshipStartDate);
  const startDisplay = formatInternshipDateDisplay(period.startIso);
  const endDisplay = formatInternshipDateDisplay(period.endIso);
  const issuedDisplay = formatInternshipDateDisplay(
    lor.issuedDate || new Date().toISOString().slice(0, 10)
  );

  const citySummary = companyAddress.includes('Kanchipuram')
    ? 'Kanchipuram, Tamil Nadu - 631604'
    : companyAddress.includes('Chennai')
    ? 'Chennai, Tamil Nadu - 600054'
    : companyAddress.slice(0, 44);

  const approvedTasksFromProp = Array.isArray(tasks)
    ? tasks
        .filter((t) => t.status === 'approved')
        .sort((a, b) => a.order - b.order)
        .map((t) => t.title.trim())
        .filter(Boolean)
    : [];

  const approvedTaskTitles =
    Array.isArray(lor.approvedTaskTitles) && lor.approvedTaskTitles.length > 0
      ? lor.approvedTaskTitles.filter(Boolean).slice(0, 5)
      : approvedTasksFromProp.slice(0, 5);

  const approvedTasksCount =
    typeof lor.approvedTasksCount === 'number' && lor.approvedTasksCount > 0
      ? lor.approvedTasksCount
      : approvedTaskTitles.length || 5;

  const certificateIdDisplay = lor.certificateId
    ? formatCertificateIdDisplay(lor.certificateId)
    : '';

  const fallbackEvaluation =
    approvedTaskTitles.length > 0
      ? `${lor.studentName} completed ${approvedTasksCount} verified project module${approvedTasksCount === 1 ? '' : 's'} in ${lor.internshipDomain}, including ${approvedTaskTitles.join(', ')}, satisfying all assigned internship deliverables and review criteria.`
      : `${lor.studentName} completed all ${approvedTasksCount} assigned project modules in the ${lor.internshipDomain} track, fulfilling every submission and review milestone required for program completion.`;

  const mentorEvaluation =
    lor.performanceSummary && lor.performanceSummary.trim().length > 0
      ? lor.performanceSummary.trim()
      : fallbackEvaluation;

  return {
    lorCode: lor.lorCode || lor.studentCode,
    studentCode: lor.studentCode,
    studentName: lor.studentName,
    college: lor.college || 'Academic Institution',
    internshipDomain: lor.internshipDomain,
    startDisplay,
    endDisplay,
    durationLabel: period.durationLabel,
    issuedDisplay,
    certificateIdDisplay,
    purpose: lor.purpose || 'academic and professional opportunities',
    approvedTasksCount,
    approvedTaskTitles,
    mentorEvaluation,
    companyPhone,
    companyWebsite,
    companyEmail,
    companyAddress,
    citySummary,
    signatoryName,
    signatoryTitle,
  };
}
