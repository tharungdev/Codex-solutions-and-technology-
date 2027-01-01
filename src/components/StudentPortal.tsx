import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  Bell,
  Bookmark,
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  CreditCard,
  Download,
  ExternalLink,
  FileBadge2,
  FileEdit,
  FileImage,
  FileText,
  Gift,
  HelpCircle,
  LayoutDashboard,
  Link2,
  ListChecks,
  Loader2,
  Lock,
  LogOut,
  Menu,
  Printer,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  Video,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react';
import { NewYearCelebrationBanner } from './NewYearCelebrationBanner';
import {
  CODEX_ENTERPRISE,
  computeInclusive30DayPeriod,
  formatCertificateIdDisplay,
} from '../data/curriculum';
import { LinkedInIcon } from './LinkedInIcon';
import {
  apiApproveVerifiedTask,
  apiCreatePaymentOrder,
  apiCreateStudentTicket,
  apiReconcilePayment,
  apiRecordCertificateDownload,
  apiRecordPaymentFailure,
  apiSubmitCertificateNameCorrection,
  apiSubmitStudentTask,
  apiUpdateStudentProfile,
  apiVerifyPayment,
  verifyCertificateById,
} from '../firebase';
import { apiReplyStudentTicket } from '../portalApi';
import type {
  CertificateNameCorrectionRequest,
  CertificateRecord,
  CredentialBadgeStatus,
  InternshipStudent,
  PaymentRecord,
  PortalTab,
  RecommendationLetter,
  StudentSessionData,
  SupportMessage,
  SupportTicket,
  TaskSubmission,
  WebsiteSettings,
} from '../types';
import { CertificatePreview } from './CertificatePreview';
import { OfferLetterPreview } from './OfferLetterPreview';
import { CertificateLorUnlockModal } from './portal/CertificateLorUnlockModal';
import { GraduationTrackerCard } from './portal/GraduationTrackerCard';
import { LorSection } from './portal/LorSection';
import { CareerRewardsSection } from './portal/CareerRewardsSection';
import { WorkshopsSection } from './portal/WorkshopsSection';
import { PlacementSection } from './portal/PlacementSection';
import { ReferEarnSection } from './portal/ReferEarnSection';
import { StudentDashboardTour } from './portal/StudentDashboardTour';
import {
  downloadCertificatePngFromRecord,
  downloadFromCertificateRecord,
  downloadOfferLetterPdf,
} from '../utils/pdfGenerator';
import { formatCleanMobileDisplay } from '../utils/phoneCountries';
import {
  broadcastAuthSync,
  loadPortalUiState,
  savePortalUiState,
} from '../utils/sessionSync';

export type { PortalTab };

const DASHBOARD_TOUR_SEEN_KEY = 'codex_dashboard_tour_seen_v1';

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
  on: (
    event: string,
    handler: (resp: { error?: { description?: string } }) => void
  ) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

interface StudentPortalProps {
  token: string;
  student: InternshipStudent;
  tasks: TaskSubmission[];
  payments: PaymentRecord[];
  certificate: CertificateRecord | null;
  lor?: RecommendationLetter | null;
  tickets: SupportTicket[];
  nameCorrections?: CertificateNameCorrectionRequest[];
  settings: WebsiteSettings;
  razorpayKeyId: string;
  razorpayConfigured: boolean;
  onSessionUpdate: (next: Omit<StudentSessionData, 'token'>) => void;
  onSignOut: () => void;
  onBackToSite: () => void;
  onNotify: (msg: string) => void;
  controlledTab?: PortalTab;
  onControlledTabChange?: (tab: PortalTab) => void;
  initialTaskOrder?: number;
  onPortalRouteChange?: (tab: PortalTab, taskOrder?: number) => void;
  onStartTour?: () => void;
  onOpenRewards?: () => void;
}

const WORKSPACE_MARQUEE = [
  {
    tag: 'TASK REVIEW',
    text: 'Submit valid project, GitHub, Drive, or live URLs — submitted links are reviewed within 1–2 minutes',
  },
  {
    tag: 'COMPLETION',
    text: 'Complete all 5 required tasks to finish the 30-day internship and unlock your official Certificate + LOR',
  },
  {
    tag: 'OFFER LETTER',
    text: 'Download your official Codex Solutions Offer Letter PDF anytime',
  },
  {
    tag: 'CERTIFICATE + LOR',
    text: 'Internship registration is 100% free — ₹100 verified processing fee unlocks both Completion Certificate and Letter of Recommendation',
  },
];

function isSafeTaskUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length < 4 || trimmed.length > 500) return false;
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:')
  ) {
    return false;
  }
  if (/\s/.test(trimmed)) return false;
  if (/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(trimmed)) return true;
  return /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+(\/[^\s]*)?$/i.test(
    trimmed
  );
}

function safeExternalHref(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (isSafeTaskUrl(trimmed)) return `https://${trimmed}`;
  return null;
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; classes: string; dot: string }> = {
    approved: {
      label: 'APPROVED',
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500',
    },
    submitted: {
      label: 'Pending Review',
      classes: 'bg-amber-50 text-amber-800 border-amber-200',
      dot: 'bg-amber-500 animate-pulse',
    },
    verifying: {
      label: 'Pending Review',
      classes: 'bg-amber-50 text-amber-800 border-amber-200',
      dot: 'bg-amber-500 animate-pulse',
    },
    completed: {
      label: 'Completed',
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500',
    },
    active: {
      label: 'Active Intern',
      classes: 'bg-[#FCE7F3] text-[#9A144A] border-[#F2C6D8]',
      dot: 'bg-[#C2185B]',
    },
    Issued: {
      label: 'Issued',
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500',
    },
    paid: {
      label: 'Paid & Verified',
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500',
    },
    unlocked: {
      label: 'Ready for Certificate',
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500',
    },
    Unlocked: {
      label: 'Ready to Unlock',
      classes: 'bg-amber-50 text-amber-800 border-amber-200',
      dot: 'bg-amber-500',
    },
    resolved: {
      label: 'Resolved',
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500',
    },
    open: {
      label: 'Open',
      classes: 'bg-amber-50 text-amber-800 border-amber-200',
      dot: 'bg-amber-500',
    },
    failed: {
      label: 'Payment Retry Needed',
      classes: 'bg-rose-50 text-rose-800 border-rose-200',
      dot: 'bg-rose-500',
    },
    rejected: {
      label: 'Update Needed',
      classes: 'bg-rose-50 text-rose-800 border-rose-200',
      dot: 'bg-rose-500',
    },
    not_submitted: {
      label: 'Pending',
      classes: 'bg-slate-100 text-slate-700 border-slate-200',
      dot: 'bg-slate-400',
    },
    locked: {
      label: 'In Progress',
      classes: 'bg-slate-100 text-slate-700 border-slate-200',
      dot: 'bg-slate-400',
    },
    Locked: {
      label: 'In Progress',
      classes: 'bg-slate-100 text-slate-700 border-slate-200',
      dot: 'bg-slate-400',
    },
  };

  const style = map[status] || {
    label: status,
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold whitespace-nowrap ${style.classes}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
}

function CredentialStatusPill({ status }: { status: CredentialBadgeStatus }) {
  if (status === 'Issued') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-bold whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Issued
      </span>
    );
  }
  if (status === 'Processing') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold whitespace-nowrap">
        <Clock className="w-3.5 h-3.5" />
        Processing
      </span>
    );
  }
  if (status === 'Unlocked') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#D4A024] bg-[#FDF8EC] text-[#0D1326] text-xs font-bold whitespace-nowrap">
        <Sparkles className="w-3.5 h-3.5 text-[#B5831A]" />
        Pay to Unlock
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-200 bg-slate-100 text-slate-700 text-xs font-semibold whitespace-nowrap">
      <Lock className="w-3.5 h-3.5" />
      Locked
    </span>
  );
}

function toTimestampMs(raw: unknown): number {
  if (!raw) return 0;
  if (typeof raw === 'object' && raw !== null && 'seconds' in raw && typeof (raw as { seconds: unknown }).seconds === 'number') {
    return (raw as { seconds: number }).seconds * 1000;
  }
  if (typeof raw === 'string') {
    const ms = Date.parse(raw);
    return Number.isNaN(ms) ? 0 : ms;
  }
  return 0;
}

function formatCredentialTimestamp(raw: unknown): string {
  const ms = toTimestampMs(raw);
  if (!ms) return 'Recorded';
  return new Date(ms).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function StudentPortal({
  token,
  student,
  tasks,
  payments,
  certificate,
  lor = null,
  tickets,
  nameCorrections = [],
  settings,
  razorpayKeyId,
  razorpayConfigured,
  onSessionUpdate,
  onSignOut,
  onBackToSite,
  onNotify,
  controlledTab,
  onControlledTabChange,
  initialTaskOrder,
  onPortalRouteChange,
  onStartTour,
  onOpenRewards,
}: StudentPortalProps) {
  const isDemoSession = token === 'demo-tour-token';
  const [internalTab, setInternalTab] = useState<PortalTab>(() => {
    if (isDemoSession) return 'dashboard';
    return loadPortalUiState(student.studentId)?.tab || 'dashboard';
  });
  const tab = controlledTab ?? internalTab;
  const setTab = (nextTab: PortalTab) => {
    setInternalTab(nextTab);
    onControlledTabChange?.(nextTab);
  };
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const [activeTaskIndex, setActiveTaskIndex] = useState<number>(() => {
    if (typeof initialTaskOrder === 'number' && tasks.length > 0) {
      const idx = tasks.findIndex((t) => t.order === initialTaskOrder);
      if (idx >= 0) return idx;
      return Math.max(0, Math.min(tasks.length - 1, initialTaskOrder - 1));
    }
    if (!isDemoSession) {
      const savedIdx = loadPortalUiState(student.studentId)?.activeTaskIndex;
      if (
        typeof savedIdx === 'number' &&
        savedIdx >= 0 &&
        savedIdx < Math.max(1, tasks.length)
      ) {
        return savedIdx;
      }
    }
    const firstPending = tasks.findIndex((t) => t.status !== 'approved');
    return firstPending >= 0 ? firstPending : 0;
  });

  const [taskDrafts, setTaskDrafts] = useState<
    Record<string, { submittedLink: string; liveUrl: string; notes: string }>
  >(() => {
    if (isDemoSession) return {};
    const saved = loadPortalUiState(student.studentId)?.drafts;
    if (!saved) return {};
    const out: Record<
      string,
      { submittedLink: string; liveUrl: string; notes: string }
    > = {};
    for (const [subId, entry] of Object.entries(saved)) {
      if (entry.submittedLink || entry.liveUrl || entry.notes) {
        out[subId] = {
          submittedLink: entry.submittedLink,
          liveUrl: entry.liveUrl,
          notes: entry.notes,
        };
      }
    }
    return out;
  });
  const [savingTaskId, setSavingTaskId] = useState<string | null>(null);
  const [verifyingTaskIds, setVerifyingTaskIds] = useState<Record<string, boolean>>({});
  const [successNotices, setSuccessNotices] = useState<Record<string, string>>({});
  const [paying, setPaying] = useState(false);
  const [paymentBannerError, setPaymentBannerError] = useState('');
  const [justUnlockedBanner, setJustUnlockedBanner] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [showCertOfferModal, setShowCertOfferModal] = useState(false);
  const [showUnlockCelebrationModal, setShowUnlockCelebrationModal] =
    useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notifMenuRef = useRef<HTMLDivElement | null>(null);

  const [profileForm, setProfileForm] = useState({
    fullName: student.fullName,
    college: student.college,
    degree: student.degree,
    registrationDetails: student.registrationDetails || '',
    linkedinUrl: student.linkedinUrl || '',
    githubUrl: student.githubUrl || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setProfileForm({
      fullName: student.fullName,
      college: student.college,
      degree: student.degree,
      registrationDetails: student.registrationDetails || '',
      linkedinUrl: student.linkedinUrl || '',
      githubUrl: student.githubUrl || '',
    });
  }, [
    student.studentId,
    student.fullName,
    student.college,
    student.degree,
    student.registrationDetails,
    student.linkedinUrl,
    student.githubUrl,
  ]);

  const reviewTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const latestPropsRef = useRef({
    token,
    settings,
    onSessionUpdate,
    onNotify,
  });
  latestPropsRef.current = { token, settings, onSessionUpdate, onNotify };

  const [verifyInput, setVerifyInput] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyRecord, setVerifyRecord] = useState<CertificateRecord | null>(
    null
  );
  const [verifyAttempted, setVerifyAttempted] = useState(false);

  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [sendingTicket, setSendingTicket] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyingTicketId, setReplyingTicketId] = useState<string | null>(null);
  const [dashboardTourOpen, setDashboardTourOpen] = useState(false);
  const [dashboardTourStep, setDashboardTourStep] = useState(0);
  const [requestedCertName, setRequestedCertName] = useState('');
  const [correctionReason, setCorrectionReason] = useState('');
  const [submittingCorrection, setSubmittingCorrection] = useState(false);
  const [correctionConfirmation, setCorrectionConfirmation] = useState('');

  const approvedCount = tasks.filter((t) => t.status === 'approved').length;
  const totalCount = tasks.length || 5;
  const pendingCount = Math.max(0, totalCount - approvedCount);
  const progressPct = Math.round((approvedCount / totalCount) * 100);
  const internshipPeriod = computeInclusive30DayPeriod(
    student.internshipStartDate
  );

  // Strict completion gate: ALL required tasks (all 5) must be approved
  const internshipCompleted =
    student.internshipStatus === 'completed' && approvedCount >= totalCount;
  const paymentUnlocked = internshipCompleted;
  const paymentPaid =
    Boolean(certificate) &&
    (student.paymentStatus === 'paid' ||
      student.certificatePaymentStatus === 'paid' ||
      student.certificateUnlocked === true ||
      student.certificateStatus === 'Issued');
  const lorUnlocked = Boolean(
    (lor && lor.status === 'approved') ||
      paymentPaid ||
      (student.lorUnlocked === true &&
        (student.paymentStatus === 'paid' ||
          student.certificatePaymentStatus === 'paid'))
  );
  const activeLorCode =
    lor?.lorCode ||
    student.lorCode ||
    (certificate
      ? `LOR-${certificate.certificateId.replace(/[^A-Z0-9]/gi, '').slice(-8).toUpperCase()}`
      : undefined);
  const sortedNameCorrections = [...nameCorrections].sort(
    (a, b) => toTimestampMs(b.submittedAt) - toTimestampMs(a.submittedAt)
  );
  const pendingNameCorrection =
    sortedNameCorrections.find((req) => req.status === 'pending') || null;
  const hasPendingNameCorrection = Boolean(
    student.activeNameCorrectionId || pendingNameCorrection
  );
  const latestReviewedCorrection = sortedNameCorrections.find(
    (req) => req.status === 'approved' || req.status === 'rejected'
  );
  const verifiedCertificateName = (
    (paymentPaid && certificate?.studentName
      ? certificate.studentName
      : student.fullName || certificate?.studentName) || ''
  ).trim();
  const internshipProgramId = `CXS/INTERN/${(student.studentCode || student.studentId).replace(/^COD-/i, '')}`;

  const certNavBadge: CredentialBadgeStatus = paying
    ? 'Processing'
    : paymentPaid && certificate
    ? 'Issued'
    : hasPendingNameCorrection && !certificate
    ? 'Processing'
    : internshipCompleted || student.certificateStatus === 'Unlocked'
    ? 'Unlocked'
    : 'Locked';

  const lorNavBadge: CredentialBadgeStatus = lorUnlocked
    ? 'Issued'
    : paying || lor?.status === 'requested' || student.lorStatus === 'requested'
    ? 'Processing'
    : internshipCompleted
    ? 'Unlocked'
    : 'Locked';

  const hasFailedAttempt =
    Boolean(paymentBannerError) ||
    student.paymentStatus === 'failed' ||
    student.certificatePaymentStatus === 'failed' ||
    payments.some((p) => p.status === 'failed');

  const isDemoMode = token === 'demo-tour-token';

  const openUnlockModalIfNotDismissed = (certId?: string | null) => {
    if (isDemoMode || !certId) return;
    const saved = loadPortalUiState(student.studentId);
    if (saved?.dismissedUnlockCertId === certId) return;
    setShowUnlockCelebrationModal(true);
  };

  const dismissUnlockCelebrationModal = () => {
    setShowUnlockCelebrationModal(false);
    if (!isDemoMode && certificate?.certificateId) {
      savePortalUiState(student.studentId, {
        dismissedUnlockCertId: certificate.certificateId,
      });
    }
  };

  // Show the verified Certificate + LOR unlock modal once per issued certificate if not dismissed yet
  useEffect(() => {
    if (isDemoMode || !paymentPaid || !certificate?.certificateId) return;
    const saved = loadPortalUiState(student.studentId);
    if (saved?.dismissedUnlockCertId !== certificate.certificateId) {
      setShowUnlockCelebrationModal(true);
    }
  }, [isDemoMode, paymentPaid, certificate?.certificateId, student.studentId]);

  // Close notification popover on outside click
  useEffect(() => {
    if (!notificationsOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        notifMenuRef.current &&
        !notifMenuRef.current.contains(e.target as Node)
      ) {
        setNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [notificationsOpen]);

  // Real, state-derived student notifications (zero fabricated items)
  const portalNotifications: Array<{
    id: string;
    title: string;
    detail: string;
    tone: 'emerald' | 'amber' | 'rose' | 'burgundy';
    targetTab: PortalTab;
  }> = [];
  if (paymentPaid && certificate) {
    portalNotifications.push({
      id: 'cert-lor-unlocked',
      title: 'Certificate & Letter of Recommendation Unlocked',
      detail: `Verified ID ${formatCertificateIdDisplay(certificate.certificateId)} · Ready to download as PDF or PNG.`,
      tone: 'emerald',
      targetTab: 'certificates',
    });
    if (lorUnlocked) {
      portalNotifications.push({
        id: 'lor-ready',
        title: 'Letter of Recommendation Ready',
        detail: `${activeLorCode ? `Ref ${activeLorCode} · ` : ''}View or download your signed Codex Solutions LOR.`,
        tone: 'emerald',
        targetTab: 'lor',
      });
    }
  } else if (internshipCompleted) {
    portalNotifications.push({
      id: 'eligible-unlock',
      title: 'All 5 Tasks Approved — Ready to Unlock',
      detail: `Complete the ₹${settings.certificateFeeInr} processing fee to unlock both your Certificate and LOR.`,
      tone: 'amber',
      targetTab: 'certificates',
    });
  } else if (pendingCount > 0) {
    portalNotifications.push({
      id: 'tasks-pending',
      title: `${pendingCount} Internship Task${pendingCount > 1 ? 's' : ''} Remaining`,
      detail: `${approvedCount}/${totalCount} tasks approved. Submit project links in Tasks to complete your program.`,
      tone: 'burgundy',
      targetTab: 'tasks',
    });
  }
  if (!paymentPaid && hasFailedAttempt && internshipCompleted) {
    portalNotifications.push({
      id: 'payment-retry',
      title: 'Payment Verification Incomplete',
      detail: 'Your previous payment attempt did not complete. Retry securely in the Certificate tab.',
      tone: 'rose',
      targetTab: 'certificates',
    });
  }
  if (pendingNameCorrection) {
    portalNotifications.push({
      id: `ncr-pending-${pendingNameCorrection.requestId}`,
      title: 'Certificate Name Correction Pending Review',
      detail: `Requested "${pendingNameCorrection.requestedName}" — awaiting administrator approval.`,
      tone: 'amber',
      targetTab: 'certificates',
    });
  } else if (latestReviewedCorrection?.status === 'approved') {
    portalNotifications.push({
      id: `ncr-approved-${latestReviewedCorrection.requestId}`,
      title: 'Certificate Name Correction Approved',
      detail: `Your verified certificate name is now "${latestReviewedCorrection.requestedName}".`,
      tone: 'emerald',
      targetTab: 'certificates',
    });
  } else if (latestReviewedCorrection?.status === 'rejected') {
    portalNotifications.push({
      id: `ncr-rejected-${latestReviewedCorrection.requestId}`,
      title: 'Certificate Name Correction Rejected',
      detail:
        latestReviewedCorrection.adminNote ||
        'Administrator kept the original registered certificate name.',
      tone: 'rose',
      targetTab: 'certificates',
    });
  }
  const repliedTickets = tickets.filter(
    (tkt) =>
      Boolean(tkt.adminReply) ||
      (Array.isArray(tkt.messages) &&
        tkt.messages.some((m) => m.sender === 'admin'))
  );
  if (repliedTickets.length > 0) {
    portalNotifications.push({
      id: 'support-reply',
      title: `${repliedTickets.length} Support Ticket Update${repliedTickets.length > 1 ? 's' : ''}`,
      detail: `Latest reply on "${repliedTickets[0].subject}".`,
      tone: 'burgundy',
      targetTab: 'support',
    });
  }

  // Keep track of browser connectivity without interrupting active session
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // Apply URL-specified initialTaskOrder when navigating via deep link (e.g., /portal?tab=tasks&task=2)
  useEffect(() => {
    if (
      typeof initialTaskOrder === 'number' &&
      initialTaskOrder >= 1 &&
      tasks.length > 0
    ) {
      const matchIdx = tasks.findIndex((t) => t.order === initialTaskOrder);
      const nextIdx =
        matchIdx >= 0
          ? matchIdx
          : Math.max(0, Math.min(tasks.length - 1, initialTaskOrder - 1));
      setActiveTaskIndex(nextIdx);
    }
  }, [initialTaskOrder, tasks]);

  // Persist non-sensitive tab & active task position across reloads + keep URL synchronized
  useEffect(() => {
    if (isDemoMode) return;
    const boundedIdx =
      tasks.length === 0 ? 0 : Math.min(activeTaskIndex, tasks.length - 1);
    savePortalUiState(student.studentId, {
      tab,
      activeTaskIndex: boundedIdx,
    });
    const order = tasks[boundedIdx]?.order ?? boundedIdx + 1;
    onPortalRouteChange?.(tab, tab === 'tasks' ? order : undefined);
  }, [
    isDemoMode,
    student.studentId,
    tab,
    activeTaskIndex,
    tasks,
    onPortalRouteChange,
  ]);

  // Offer the interactive student dashboard tour automatically on first visit
  useEffect(() => {
    if (isDemoMode || typeof window === 'undefined') return;
    try {
      const seen = window.localStorage.getItem(DASHBOARD_TOUR_SEEN_KEY);
      if (!seen) {
        setDashboardTourStep(0);
        setDashboardTourOpen(true);
      }
    } catch {
      // ignore storage access issues
    }
  }, [isDemoMode]);

  const handleCloseDashboardTour = () => {
    setDashboardTourOpen(false);
    try {
      window.localStorage.setItem(DASHBOARD_TOUR_SEEN_KEY, '1');
    } catch {
      // ignore
    }
  };

  const handleStartDashboardTour = () => {
    setMobileSidebarOpen(false);
    setDashboardTourStep(0);
    setDashboardTourOpen(true);
  };

  // Automatic Payment Recovery: reconcile on return, tab open, bfcache restore, or returning from a UPI app on mobile
  const reconcileInFlightRef = useRef(false);
  useEffect(() => {
    if (isDemoMode || !internshipCompleted || paymentPaid) return;
    let active = true;

    const runSilentReconcile = () => {
      if (!active || reconcileInFlightRef.current) return;
      reconcileInFlightRef.current = true;
      const savedOrder = loadPortalUiState(student.studentId)?.pendingOrderId;
      apiReconcilePayment(token, savedOrder)
        .then((res) => {
          if (!active) return;
          if (
            res &&
            res.unlocked &&
            res.student &&
            Array.isArray(res.tasks) &&
            Array.isArray(res.payments)
          ) {
            savePortalUiState(student.studentId, {
              pendingOrderId: undefined,
              pendingOrderCreatedAt: undefined,
            });
            setPaymentBannerError('');
            setJustUnlockedBanner(true);
            onSessionUpdate({
              student: res.student,
              tasks: res.tasks,
              payments: res.payments,
              certificate: res.certificate ?? null,
              lor: res.lor ?? null,
              tickets: res.tickets,
            });
            setTab('certificates');
            openUnlockModalIfNotDismissed(
              res.certificateId || res.certificate?.certificateId
            );
            if (res.recovered) {
              onNotify(
                `Payment verified! Certificate ${res.certificateId || ''} and Letter of Recommendation are unlocked and ready.`
              );
            }
          }
        })
        .catch(() => {
          // Silent recovery check — never interrupt active session
        })
        .finally(() => {
          reconcileInFlightRef.current = false;
        });
    };

    runSilentReconcile();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        runSilentReconcile();
      }
    };
    const onPageShow = () => {
      runSilentReconcile();
    };
    const onOnline = () => {
      runSilentReconcile();
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('online', onOnline);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('online', onOnline);
    };
  }, [isDemoMode, internshipCompleted, paymentPaid, token, tab, student.studentId]);

  // Recover & manage 60s verification timers for any 'submitted' tasks (survives refresh & cleans up on unmount)
  useEffect(() => {
    if (isDemoMode) return;
    const activeSubmittedIds = new Set<string>();

    for (const t of tasks) {
      if (t.status !== 'submitted') continue;
      activeSubmittedIds.add(t.submissionId);

      if (!reviewTimersRef.current[t.submissionId]) {
        const submittedSec =
          typeof t.submittedAt === 'object' &&
          t.submittedAt &&
          'seconds' in t.submittedAt &&
          typeof t.submittedAt.seconds === 'number'
            ? t.submittedAt.seconds
            : null;
        const elapsedMs = submittedSec ? Date.now() - submittedSec * 1000 : 0;
        const remainingMs = Math.max(1500, 60000 - Math.max(0, elapsedMs));

        setVerifyingTaskIds((prev) =>
          prev[t.submissionId] ? prev : { ...prev, [t.submissionId]: true }
        );

        reviewTimersRef.current[t.submissionId] = setTimeout(async () => {
          delete reviewTimersRef.current[t.submissionId];
          const {
            token: currentToken,
            settings: currentSettings,
            onSessionUpdate: updateSession,
            onNotify: notifyUser,
          } = latestPropsRef.current;

          try {
            const approvedSession = await apiApproveVerifiedTask(
              currentToken,
              t.submissionId
            );
            updateSession(approvedSession);
            broadcastAuthSync('SESSION_SYNC', approvedSession.student.studentId);
            setVerifyingTaskIds((prev) => {
              const next = { ...prev };
              delete next[t.submissionId];
              return next;
            });

            const totalApprovedNow = approvedSession.tasks.filter(
              (item) => item.status === 'approved'
            ).length;
            const allDoneNow =
              totalApprovedNow >= (approvedSession.tasks.length || 5) &&
              approvedSession.student.paymentStatus !== 'paid' &&
              approvedSession.student.certificateStatus !== 'Issued';

            const approvalSuccess = allDoneNow
              ? `Internship Completed Successfully! Complete the ₹${currentSettings.certificateFeeInr} certificate processing fee to receive your official certificate.`
              : 'Task submission approved! Continue completing your remaining internship tasks.';
            setSuccessNotices((prev) => ({
              ...prev,
              [t.submissionId]: approvalSuccess,
            }));
            notifyUser(approvalSuccess);

            if (allDoneNow) {
              setShowCertOfferModal(true);
            }
          } catch (err) {
            setVerifyingTaskIds((prev) => {
              const next = { ...prev };
              delete next[t.submissionId];
              return next;
            });
            notifyUser(
              err instanceof Error
                ? err.message
                : 'Unable to refresh task review status right now. Please refresh.'
            );
          }
        }, remainingMs);
      }
    }

    // Clear timers for tasks that are no longer in 'submitted' state
    for (const subId of Object.keys(reviewTimersRef.current)) {
      if (!activeSubmittedIds.has(subId)) {
        clearTimeout(reviewTimersRef.current[subId]);
        delete reviewTimersRef.current[subId];
      }
    }
  }, [tasks, isDemoMode]);

  useEffect(() => {
    const timers = reviewTimersRef.current;
    return () => {
      for (const subId of Object.keys(timers)) {
        clearTimeout(timers[subId]);
        delete timers[subId];
      }
    };
  }, []);

  const firstName =
    student.fullName.trim().split(/\s+/)[0] || student.fullName;
  const safeTaskIndex =
    tasks.length === 0 ? 0 : Math.min(activeTaskIndex, tasks.length - 1);
  const currentTask = tasks[safeTaskIndex];

  const certBranding = {
    signatoryName: settings.signatoryName,
    signatoryTitle: settings.signatoryTitle,
    certificateSubtitle: settings.certificateSubtitle,
  };

  const getDraft = (t: TaskSubmission) =>
    taskDrafts[t.submissionId] || {
      submittedLink: t.submittedLink || t.repositoryUrl || '',
      liveUrl: t.liveUrl || '',
      notes: t.notes || '',
    };

  const updateDraft = (
    submissionId: string,
    field: 'submittedLink' | 'liveUrl' | 'notes',
    value: string
  ) => {
    const base =
      taskDrafts[submissionId] ||
      (() => {
        const found = tasks.find((x) => x.submissionId === submissionId);
        return {
          submittedLink: found?.submittedLink || found?.repositoryUrl || '',
          liveUrl: found?.liveUrl || '',
          notes: found?.notes || '',
        };
      })();
    const updatedEntry = { ...base, [field]: value };
    setTaskDrafts((prev) => ({
      ...prev,
      [submissionId]: updatedEntry,
    }));
    if (!isDemoMode) {
      savePortalUiState(student.studentId, {
        drafts: {
          [submissionId]: {
            ...updatedEntry,
            updatedAt: Date.now(),
          },
        },
      });
    }
  };

  const handleTaskSubmit = async (task: TaskSubmission) => {
    const draft = getDraft(task);
    const link = draft.submittedLink.trim();
    const demoLink = draft.liveUrl.trim();
    if (!isSafeTaskUrl(link)) {
      onNotify(
        'Please enter a valid project URL (e.g. https://github.com/... or https://drive.google.com/...).'
      );
      return;
    }
    if (demoLink && !isSafeTaskUrl(demoLink)) {
      onNotify(
        'Additional demo link must be a valid URL (e.g. https://...).'
      );
      return;
    }

    setSavingTaskId(task.submissionId);
    setSuccessNotices((prev) => {
      const next = { ...prev };
      delete next[task.submissionId];
      return next;
    });

    try {
      const updated = await apiSubmitStudentTask(token, {
        submissionId: task.submissionId,
        submittedLink: link,
        liveUrl: demoLink,
        notes: draft.notes.trim(),
      });
      onSessionUpdate(updated);
      setTaskDrafts((prev) => {
        const next = { ...prev };
        delete next[task.submissionId];
        return next;
      });
      if (!isDemoMode) {
        savePortalUiState(student.studentId, {
          drafts: {
            [task.submissionId]: {
              submittedLink: '',
              liveUrl: '',
              notes: '',
              updatedAt: 0,
            },
          },
        });
        broadcastAuthSync('SESSION_SYNC', student.studentId);
      }

      const updatedTask = updated.tasks.find(
        (item) => item.submissionId === task.submissionId
      );

      if (updatedTask?.status === 'approved') {
        const totalApprovedNow = updated.tasks.filter(
          (item) => item.status === 'approved'
        ).length;
        const allDoneNow =
          totalApprovedNow >= (updated.tasks.length || 5) &&
          updated.student.paymentStatus !== 'paid' &&
          updated.student.certificateStatus !== 'Issued';

        const approvalSuccess = allDoneNow
          ? `Internship Completed Successfully! Complete the ₹${settings.certificateFeeInr} certificate processing fee to receive your official certificate.`
          : updated.message ||
            'Task submission approved! Continue completing your remaining internship tasks.';
        setSuccessNotices((prev) => ({
          ...prev,
          [task.submissionId]: approvalSuccess,
        }));
        onNotify(approvalSuccess);
        if (allDoneNow) {
          setShowCertOfferModal(true);
        }
      } else {
        const noticeMsg =
          updated.message ||
          'Your task link has been submitted successfully. Submitted links are reviewed within 1–2 minutes.';
        setSuccessNotices((prev) => ({
          ...prev,
          [task.submissionId]: noticeMsg,
        }));
        onNotify(noticeMsg);

        // Track active review countdown (approval timer is managed cleanly by the submitted-tasks effect)
        setVerifyingTaskIds((prev) => ({
          ...prev,
          [task.submissionId]: true,
        }));
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to submit task.');
    } finally {
      setSavingTaskId(null);
    }
  };

  const handlePayNow = async () => {
    setPaymentBannerError('');
    if (!internshipCompleted) {
      onNotify(
        'Complete and submit all 5 required tasks first before paying the certificate processing fee.'
      );
      return;
    }
    if (!razorpayConfigured) {
      setPaymentBannerError(
        'Razorpay payment gateway is unavailable until a valid RAZORPAY_KEY_ID (starting with rzp_test_ or rzp_live_) and matching RAZORPAY_KEY_SECRET are configured in server secrets.'
      );
      return;
    }
    if (!window.Razorpay) {
      setPaymentBannerError(
        'Razorpay checkout script did not load yet. Refresh the page or check network connectivity.'
      );
      return;
    }

    setPaying(true);
    let handlerStarted = false;
    try {
      const order = await apiCreatePaymentOrder(token);
      if (!isDemoMode) {
        savePortalUiState(student.studentId, {
          tab: 'certificates',
          pendingOrderId: order.orderId,
          pendingOrderCreatedAt: Date.now(),
        });
      }
      const rzp = new window.Razorpay({
        key: order.keyId || razorpayKeyId,
        amount: order.amountPaise,
        currency: order.currency,
        name: CODEX_ENTERPRISE.brand,
        description: `Official Completion Certificate Processing (${student.internshipDomain})`,
        order_id: order.orderId,
        redirect: false,
        retry: { enabled: true },
        prefill: {
          name: student.fullName,
          email: student.email,
          contact: student.mobile,
        },
        notes: {
          studentCode: student.studentCode,
          studentId: student.studentId,
          domain: student.internshipDomain,
        },
        theme: {
          color: '#9A144A',
        },
        modal: {
          ondismiss: async () => {
            // Avoid racing with a successful handler callback (common on mobile UPI return)
            if (handlerStarted) return;
            let reconcileNetworkFailed = false;
            try {
              const reconciled = await apiReconcilePayment(token, order.orderId);
              if (
                reconciled.unlocked &&
                reconciled.student &&
                Array.isArray(reconciled.tasks) &&
                Array.isArray(reconciled.payments)
              ) {
                if (!isDemoMode) {
                  savePortalUiState(student.studentId, {
                    pendingOrderId: undefined,
                    pendingOrderCreatedAt: undefined,
                  });
                }
                setPaymentBannerError('');
                setJustUnlockedBanner(true);
                onSessionUpdate({
                  student: reconciled.student,
                  tasks: reconciled.tasks,
                  payments: reconciled.payments,
                  certificate: reconciled.certificate ?? null,
                  lor: reconciled.lor ?? null,
                  tickets: reconciled.tickets,
                });
                setTab('certificates');
                openUnlockModalIfNotDismissed(
                  reconciled.certificateId || reconciled.certificate?.certificateId
                );
                onNotify(
                  'Congratulations! Your Certificate and Letter of Recommendation are unlocked and ready.'
                );
                setPaying(false);
                return;
              }
            } catch {
              reconcileNetworkFailed = true;
            }
            if (reconcileNetworkFailed) {
              setPaymentBannerError(
                'Verifying payment status with Razorpay. If you completed payment in a UPI app, your certificate will unlock automatically once reconnected — please do not pay again.'
              );
              setPaying(false);
              return;
            }
            try {
              await apiRecordPaymentFailure(token, {
                razorpay_order_id: order.orderId,
                reason: 'Checkout closed before completing payment.',
              });
            } catch {
              // ignore logging error
            }
            setPaymentBannerError(
              `Payment checkout was closed before completion. Your certificate and LOR remain locked — click PAY ₹${settings.certificateFeeInr} & UNLOCK CERTIFICATE + LOR to try again.`
            );
            setPaying(false);
          },
        },
        handler: async (resp: RazorpaySuccessResponse) => {
          handlerStarted = true;
          try {
            const verified = await apiVerifyPayment(token, resp);
            if (!isDemoMode) {
              savePortalUiState(student.studentId, {
                tab: 'certificates',
                pendingOrderId: undefined,
                pendingOrderCreatedAt: undefined,
              });
            }
            setJustUnlockedBanner(true);
            setPaymentBannerError('');
            onSessionUpdate(verified);
            setTab('certificates');
            broadcastAuthSync('SESSION_SYNC', student.studentId);
            openUnlockModalIfNotDismissed(
              verified.certificateId || verified.certificate?.certificateId
            );
            onNotify(
              `Congratulations! Your Certificate (${verified.certificateId}) and Letter of Recommendation are unlocked and ready.`
            );
            if (verified.certificate) {
              try {
                await downloadFromCertificateRecord(
                  {
                    ...verified.certificate,
                    studentName: student.fullName || verified.certificate.studentName,
                    studentCode: student.studentCode || verified.certificate.studentCode,
                    college: student.college || verified.certificate.college,
                    internshipDomain:
                      student.internshipDomain || verified.certificate.internshipDomain,
                    startDate: student.internshipStartDate || verified.certificate.startDate,
                    endDate: student.internshipEndDate || verified.certificate.endDate,
                  },
                  certBranding
                );
                const tracked = await apiRecordCertificateDownload(
                  token,
                  verified.certificate.certificateId
                );
                onSessionUpdate(tracked);
              } catch {
                // Non-blocking: unlock modal & manual download buttons remain available
              }
            }
          } catch (err) {
            try {
              const reconciled = await apiReconcilePayment(token, resp.razorpay_order_id);
              if (
                reconciled.unlocked &&
                reconciled.student &&
                Array.isArray(reconciled.tasks) &&
                Array.isArray(reconciled.payments)
              ) {
                if (!isDemoMode) {
                  savePortalUiState(student.studentId, {
                    tab: 'certificates',
                    pendingOrderId: undefined,
                    pendingOrderCreatedAt: undefined,
                  });
                }
                setJustUnlockedBanner(true);
                setPaymentBannerError('');
                onSessionUpdate({
                  student: reconciled.student,
                  tasks: reconciled.tasks,
                  payments: reconciled.payments,
                  certificate: reconciled.certificate ?? null,
                  lor: reconciled.lor ?? null,
                  tickets: reconciled.tickets,
                });
                setTab('certificates');
                openUnlockModalIfNotDismissed(
                  reconciled.certificateId || reconciled.certificate?.certificateId
                );
                onNotify(
                  'Your payment was verified and your Certificate and Letter of Recommendation are unlocked!'
                );
                return;
              }
            } catch {
              // Fall through to clear error with payment reference preserved
            }
            const refNote = resp.razorpay_payment_id
              ? ` (Payment ID: ${resp.razorpay_payment_id})`
              : '';
            const baseMsg =
              err instanceof Error
                ? err.message
                : 'Payment verification failed on server.';
            setPaymentBannerError(
              `${baseMsg}${refNote}. Please do not pay again — save this Payment ID and refresh or contact support if your certificate does not unlock.`
            );
          } finally {
            setPaying(false);
          }
        },
      });

      rzp.on('payment.failed', async (errResp) => {
        if (handlerStarted) return;
        const desc =
          errResp?.error?.description || 'Payment failed in Razorpay gateway.';
        try {
          await apiRecordPaymentFailure(token, {
            razorpay_order_id: order.orderId,
            reason: desc,
          });
        } catch {
          // ignore
        }
        setPaymentBannerError(desc);
        setPaying(false);
      });

      rzp.open();
    } catch (err) {
      const apiErr = err as Error & {
        status?: number;
        data?: Partial<Omit<StudentSessionData, 'token'>>;
      };
      if (
        apiErr?.status === 409 &&
        apiErr.data?.student &&
        Array.isArray(apiErr.data.tasks) &&
        Array.isArray(apiErr.data.payments)
      ) {
        if (!isDemoMode) {
          savePortalUiState(student.studentId, {
            tab: 'certificates',
            pendingOrderId: undefined,
            pendingOrderCreatedAt: undefined,
          });
        }
        setJustUnlockedBanner(true);
        setPaymentBannerError('');
        onSessionUpdate({
          student: apiErr.data.student,
          tasks: apiErr.data.tasks,
          payments: apiErr.data.payments,
          certificate: apiErr.data.certificate ?? null,
          lor: apiErr.data.lor ?? null,
          tickets: apiErr.data.tickets,
        });
        setTab('certificates');
        openUnlockModalIfNotDismissed(apiErr.data.certificate?.certificateId);
        onNotify(
          'Your payment is already verified — both Certificate and Letter of Recommendation are unlocked.'
        );
      } else {
        setPaymentBannerError(
          err instanceof Error
            ? err.message
            : 'Unable to start Razorpay checkout.'
        );
      }
      setPaying(false);
    }
  };

  const handleDownloadCertificate = async () => {
    if (!certificate) return;
    if (!verifiedCertificateName && !certificate.studentName) {
      onNotify('Student name missing. Cannot generate certificate.');
      return;
    }
    setDownloadingPdf(true);
    try {
      await downloadFromCertificateRecord(
        {
          ...certificate,
          studentName: certificate.studentName || verifiedCertificateName,
          studentCode: student.studentCode || certificate.studentCode,
          college: student.college || certificate.college,
          internshipDomain: student.internshipDomain || certificate.internshipDomain,
          startDate: certificate.startDate || student.internshipStartDate,
          endDate: certificate.endDate || student.internshipEndDate,
        },
        certBranding
      );
      try {
        const tracked = await apiRecordCertificateDownload(
          token,
          certificate.certificateId
        );
        onSessionUpdate(tracked);
      } catch {
        // non-blocking download tracking
      }
      onNotify('Official A4 Completion Certificate PDF downloaded.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadCertificatePng = async () => {
    if (!certificate) return;
    if (!verifiedCertificateName && !certificate.studentName) {
      onNotify('Student name missing. Cannot generate certificate image.');
      return;
    }
    setDownloadingPng(true);
    try {
      await downloadCertificatePngFromRecord(
        {
          ...certificate,
          studentName: certificate.studentName || verifiedCertificateName,
          studentCode: student.studentCode || certificate.studentCode,
          college: student.college || certificate.college,
          internshipDomain: student.internshipDomain || certificate.internshipDomain,
          startDate: certificate.startDate || student.internshipStartDate,
          endDate: certificate.endDate || student.internshipEndDate,
        },
        certBranding
      );
      try {
        const tracked = await apiRecordCertificateDownload(
          token,
          certificate.certificateId
        );
        onSessionUpdate(tracked);
      } catch {
        // non-blocking download tracking
      }
      onNotify('Official Completion Certificate PNG image downloaded.');
    } finally {
      setDownloadingPng(false);
    }
  };

  const handlePrintCertificate = () => {
    if (
      !paymentPaid ||
      !certificate ||
      certificate.status === 'REVOKED' ||
      typeof window === 'undefined'
    ) {
      return;
    }
    document.body.classList.add('codex-printing-doc');
    const cleanup = () => {
      document.body.classList.remove('codex-printing-doc');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => {
      window.print();
      setTimeout(cleanup, 1200);
    }, 60);
  };

  const handleNameCorrectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDemoMode) {
      onNotify('Sign in to your student account to submit a verified name correction request.');
      return;
    }
    if (hasPendingNameCorrection) {
      onNotify('A certificate name correction request is already pending review.');
      return;
    }
    const cleanName = requestedCertName.replace(/\s+/g, ' ').trim();
    const cleanReason = correctionReason.trim();
    if (cleanName.length < 2) {
      onNotify('Please enter a valid corrected certificate name (at least 2 characters).');
      return;
    }
    if (cleanName === verifiedCertificateName) {
      onNotify('Requested name must differ from your current certificate name.');
      return;
    }
    if (cleanReason.length < 5) {
      onNotify('Please provide a clear reason for the correction (at least 5 characters).');
      return;
    }

    setSubmittingCorrection(true);
    setCorrectionConfirmation('');
    try {
      const updated = await apiSubmitCertificateNameCorrection(token, {
        requestedName: cleanName,
        reason: cleanReason,
      });
      onSessionUpdate(updated);
      broadcastAuthSync('SESSION_SYNC', student.studentId);
      setRequestedCertName('');
      setCorrectionReason('');
      const msg = `Name correction request submitted for "${cleanName}". Status: Pending Review.`;
      setCorrectionConfirmation(msg);
      onNotify(msg);
    } catch (err) {
      onNotify(
        err instanceof Error
          ? err.message
          : 'Unable to submit certificate name correction request.'
      );
    } finally {
      setSubmittingCorrection(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await apiUpdateStudentProfile(token, profileForm);
      onSessionUpdate(updated);
      broadcastAuthSync('SESSION_SYNC', student.studentId);
      onNotify('Student profile details updated in Firestore.');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Could not update profile.'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleVerifyLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyInput.trim()) return;
    setVerifyLoading(true);
    setVerifyAttempted(false);
    try {
      const rec = await verifyCertificateById(verifyInput.trim());
      setVerifyRecord(rec);
    } finally {
      setVerifyLoading(false);
      setVerifyAttempted(true);
    }
  };

  const handleTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (ticketSubject.trim().length < 3 || ticketMessage.trim().length < 5) {
      onNotify('Enter a clear subject (3+ chars) and message (5+ chars).');
      return;
    }
    setSendingTicket(true);
    try {
      const updated = await apiCreateStudentTicket(token, {
        subject: ticketSubject,
        message: ticketMessage,
      });
      onSessionUpdate(updated);
      setTicketSubject('');
      setTicketMessage('');
      onNotify('Support ticket submitted to the Codex mentor desk.');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to send support ticket.'
      );
    } finally {
      setSendingTicket(false);
    }
  };

  const handleTicketReply = async (ticketId: string) => {
    const text = (replyDrafts[ticketId] || '').trim();
    if (text.length < 2) {
      onNotify('Enter a reply message before sending.');
      return;
    }
    setReplyingTicketId(ticketId);
    try {
      const updated = await apiReplyStudentTicket(token, ticketId, text);
      onSessionUpdate(updated);
      setReplyDrafts((prev) => ({ ...prev, [ticketId]: '' }));
      onNotify('Reply added to your support ticket.');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to send ticket reply.'
      );
    } finally {
      setReplyingTicketId(null);
    }
  };

  const formatRegistrationDate = () => {
    const raw = student.createdAt;
    if (raw && typeof raw === 'object' && 'seconds' in raw && typeof raw.seconds === 'number') {
      return new Date(raw.seconds * 1000).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    }
    if (typeof raw === 'string' && raw.trim()) {
      const d = new Date(raw);
      if (!Number.isNaN(d.getTime())) {
        return d.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        });
      }
    }
    return student.internshipStartDate || 'Registered';
  };

  const coreNavItems: Array<{
    id: PortalTab;
    label: string;
    icon: typeof LayoutDashboard;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'tasks', label: 'Tasks', icon: ListChecks },
    { id: 'offer', label: 'Offer Letter', icon: FileText },
  ];

  const featureNavItems: Array<{
    id: PortalTab;
    label: string;
    icon: typeof LayoutDashboard;
  }> = [
    { id: 'lor', label: 'Recommendation Letter', icon: FileBadge2 },
    { id: 'rewards', label: 'Career Rewards', icon: Gift },
    { id: 'workshops', label: 'Workshop & Live Class', icon: Video },
    { id: 'certificates', label: 'Certificate', icon: Award },
    { id: 'placement', label: 'Placement', icon: Briefcase },
    { id: 'support', label: 'Support', icon: HelpCircle },
    { id: 'profile', label: 'My Profile', icon: UserIcon },
    { id: 'refer', label: 'Refer and Earn', icon: Share2 },
  ];

  const allNavItems = [...coreNavItems, ...featureNavItems];
  const activeTitle =
    tab === 'certificates'
      ? 'Your Credentials'
      : allNavItems.find((n) => n.id === tab)?.label || 'Dashboard';

  const pillNavItems: Array<{ id: PortalTab; label: string }> = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'tasks', label: 'Tasks' },
    { id: 'offer', label: 'Offer Letter' },
    { id: 'lor', label: 'Recommendation Letter' },
    { id: 'certificates', label: 'Certificate' },
    { id: 'placement', label: 'Placement' },
    { id: 'support', label: 'Support' },
    { id: 'profile', label: 'Profile' },
    { id: 'refer', label: 'Refer' },
  ];

  const renderBadgeClass = (status: CredentialBadgeStatus, active: boolean) => {
    if (active) return 'bg-white/20 text-white';
    if (status === 'Issued') {
      return 'bg-emerald-100 text-emerald-800 border border-emerald-200';
    }
    if (status === 'Processing') {
      return 'bg-amber-100 text-amber-900 border border-amber-200';
    }
    if (status === 'Unlocked') {
      return 'bg-[#FDF8EC] text-[#0D1326] border border-[#D4A024]/70';
    }
    return 'bg-slate-100 text-slate-600';
  };

  // Upgraded Codex Solutions Sidebar Navigation + Graduation Tracker
  const renderNavButton = (item: {
    id: PortalTab;
    label: string;
    icon: typeof LayoutDashboard;
  }) => {
    const Icon = item.icon;
    const active = tab === item.id;
    const isCertItem = item.id === 'certificates';
    const isLorItem = item.id === 'lor';
    const badgeStatus: CredentialBadgeStatus | null = isCertItem
      ? certNavBadge
      : isLorItem
      ? lorNavBadge
      : null;
    const isUnlockedHighlight = badgeStatus === 'Issued';

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          setTab(item.id);
          setMobileSidebarOpen(false);
        }}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[12.5px] font-semibold transition-all text-left cursor-pointer ${
          active
            ? 'bg-[#9A144A] text-white shadow-sm'
            : isUnlockedHighlight
            ? 'bg-emerald-50/90 border border-emerald-200 text-emerald-800 hover:bg-emerald-100/70'
            : badgeStatus === 'Unlocked'
            ? 'bg-[#FDF8EC] border border-[#E2D3AA] text-[#0D1326] hover:bg-[#FAF1D7]'
            : badgeStatus === 'Processing'
            ? 'bg-amber-50/80 border border-amber-200 text-amber-900 hover:bg-amber-100/70'
            : 'text-[#475569] hover:bg-[#FCE7F3] hover:text-[#9A144A]'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Icon className="w-4 h-4 shrink-0" />
          <span className="truncate">{item.label}</span>
        </span>
        {item.id === 'tasks' && pendingCount > 0 && (
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-mono tabular-nums shrink-0 ${
              active
                ? 'bg-white/20 text-white'
                : 'bg-[#FCE7F3] text-[#9A144A]'
            }`}
          >
            {pendingCount}
          </span>
        )}
        {badgeStatus && (
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${renderBadgeClass(
              badgeStatus,
              active
            )}`}
          >
            {badgeStatus === 'Unlocked' ? 'Pay ₹100' : badgeStatus}
          </span>
        )}
      </button>
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white text-[#0D1326] border-r border-[#E2E8F0]">
      <div className="px-5 h-16 flex items-center justify-between border-b border-[#E2E8F0] shrink-0">
        <button
          type="button"
          onClick={onBackToSite}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#C2185B] to-[#9A144A] text-white font-display font-extrabold text-sm flex items-center justify-center shadow-xs">
            C
          </span>
          <div>
            <div className="font-display font-extrabold text-[14px] leading-tight text-[#0D1326]">
              CODEX SOLUTIONS
            </div>
            <div className="text-[10px] font-mono text-[#9A144A] font-semibold">
              Intern Workspace
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#475569] hover:bg-[#FCE7F3]"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
        <div className="px-3 pt-1 pb-1 text-[10px] font-mono uppercase tracking-[0.14em] text-[#94A3B8] font-semibold">
          Internship Core
        </div>
        {coreNavItems.map(renderNavButton)}

        <div className="px-3 pt-3 pb-1 text-[10px] font-mono uppercase tracking-[0.14em] text-[#94A3B8] font-semibold">
          Career &amp; Growth
        </div>
        {featureNavItems
          .filter((item) =>
            ['lor', 'rewards', 'workshops', 'certificates', 'placement'].includes(item.id)
          )
          .map(renderNavButton)}

        <div className="px-3 pt-3 pb-1 text-[10px] font-mono uppercase tracking-[0.14em] text-[#94A3B8] font-semibold">
          Account &amp; Community
        </div>
        {featureNavItems
          .filter((item) => ['support', 'profile'].includes(item.id))
          .map(renderNavButton)}

        <button
          type="button"
          onClick={handleStartDashboardTour}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold text-[#475569] hover:bg-[#FCE7F3] hover:text-[#9A144A] transition-all text-left cursor-pointer"
        >
          <Compass className="w-4 h-4 shrink-0 text-[#F472B6]" />
          <span className="truncate">Dashboard Tour</span>
        </button>

        {featureNavItems
          .filter((item) => item.id === 'refer')
          .map(renderNavButton)}

        <a
          href={CODEX_ENTERPRISE.linkedinUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold text-[#0A66C2] bg-[#0A66C2]/6 hover:bg-[#0A66C2]/12 transition-all"
        >
          <span className="flex items-center gap-3 min-w-0">
            <LinkedInIcon className="w-4 h-4 shrink-0" />
            <span className="truncate">Codex Solutions LinkedIn</span>
          </span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-75" />
        </a>

        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>

        <button
          type="button"
          onClick={onBackToSite}
          className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-medium text-[#64748B] hover:bg-slate-50 hover:text-[#0D1326] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          <span>Back to Website</span>
        </button>
      </nav>

      {/* Prominent Green Graduation Tracker Card at Bottom of Sidebar */}
      <div className="p-3 border-t border-[#E2E8F0] shrink-0 bg-white">
        <GraduationTrackerCard
          approvedCount={approvedCount}
          totalCount={totalCount}
          allTasksApproved={approvedCount >= totalCount}
          paymentPaid={paymentPaid}
          onAction={() => {
            setTab(approvedCount >= totalCount ? 'certificates' : 'tasks');
            setMobileSidebarOpen(false);
          }}
        />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F8FC] flex">
      <aside className="hidden lg:block w-72 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 h-full shadow-2xl">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/50"
            onClick={() => setMobileSidebarOpen(false)}
          />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-[#E2E8F0] h-16 px-4 sm:px-8 flex items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open workspace menu"
              className="lg:hidden p-2 rounded-xl border border-[#E2E8F0] text-[#0D1326] hover:bg-[#FCE7F3] cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="font-display text-base sm:text-xl font-bold text-[#0D1326] truncate">
              {activeTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={handleStartDashboardTour}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#9A144A]/30 bg-[#FCE7F3] hover:bg-[#F2C6D8] text-[#9A144A] text-xs font-semibold cursor-pointer transition-colors shadow-2xs"
              title="Start or replay the interactive student dashboard tour"
            >
              <Compass className="w-3.5 h-3.5 text-[#F472B6]" />
              <span>Dashboard Tour</span>
            </button>
            {onOpenRewards && (
              <button
                type="button"
                onClick={onOpenRewards}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-300/60 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold cursor-pointer transition-colors shadow-2xs"
                title="View included student career rewards"
              >
                <Gift className="w-3.5 h-3.5 text-amber-600" />
                <span className="hidden sm:inline">Rewards</span>
              </button>
            )}
            {onStartTour && (
              <button
                type="button"
                onClick={onStartTour}
                className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#FAF9FC] text-[#475569] text-xs font-semibold cursor-pointer transition-colors"
                title="Full site & portal tour"
              >
                <span>Site Tour</span>
              </button>
            )}

            {/* Real Student Notification Bell Popover */}
            <div className="relative" ref={notifMenuRef}>
              <button
                type="button"
                onClick={() => setNotificationsOpen((prev) => !prev)}
                aria-label="View portal notifications"
                aria-expanded={notificationsOpen}
                className="relative w-9 h-9 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#FCE7F3] text-[#0D1326] flex items-center justify-center transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4 text-[#0D1326]" />
                {portalNotifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center shadow-xs tabular-nums">
                    {portalNotifications.length}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#E2E8F0] bg-white shadow-xl z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#FAF9FC] flex items-center justify-between">
                    <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#0D1326]">
                      Portal Notifications
                    </span>
                    <span className="text-[11px] font-semibold text-[#64748B]">
                      {portalNotifications.length} update
                      {portalNotifications.length === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="divide-y divide-[#E2E8F0] max-h-72 overflow-y-auto">
                    {portalNotifications.length === 0 ? (
                      <div className="p-4 text-xs text-[#64748B] text-center">
                        You are all caught up on your internship progress.
                      </div>
                    ) : (
                      portalNotifications.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setTab(item.targetTab);
                            setNotificationsOpen(false);
                          }}
                          className="w-full text-left px-4 py-3 hover:bg-[#FDF2F7] transition-colors cursor-pointer"
                        >
                          <div className="flex items-start gap-2.5">
                            <span
                              className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                                item.tone === 'emerald'
                                  ? 'bg-emerald-500'
                                  : item.tone === 'amber'
                                  ? 'bg-amber-500'
                                  : item.tone === 'rose'
                                  ? 'bg-rose-500'
                                  : 'bg-[#9A144A]'
                              }`}
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#0D1326]">
                                {item.title}
                              </div>
                              <div className="text-[11px] text-[#475569] mt-0.5 leading-relaxed">
                                {item.detail}
                              </div>
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="hidden sm:block">
              <StatusBadge status={student.internshipStatus || 'active'} />
            </div>
            <div className="text-right">
              <div className="text-xs sm:text-sm font-bold text-[#0D1326] uppercase max-w-[130px] sm:max-w-none truncate">
                {student.fullName}
              </div>
              <div className="text-[11px] text-[#64748B] truncate max-w-[130px] sm:max-w-[200px]">
                {student.internshipDomain}
              </div>
            </div>
          </div>
        </header>

        {/* Horizontal Pill Navigation Strip (Mobile + Desktop Quick Access) */}
        <nav
          aria-label="Quick portal navigation"
          className="bg-white border-b border-[#E2E8F0] px-4 sm:px-8 py-2.5 overflow-x-auto"
        >
          <div className="flex items-center gap-2 min-w-max">
            {pillNavItems.map((item) => {
              const active = tab === item.id;
              const pillBadge: CredentialBadgeStatus | null =
                item.id === 'certificates'
                  ? certNavBadge
                  : item.id === 'lor'
                  ? lorNavBadge
                  : null;
              const unlockedDot = pillBadge === 'Issued';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#9A144A] border-[#9A144A] text-white shadow-xs'
                      : unlockedDot
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100/70'
                      : pillBadge === 'Unlocked'
                      ? 'bg-[#FDF8EC] border-[#D4A024]/70 text-[#0D1326]'
                      : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#334155] hover:border-[#C2185B]/40 hover:text-[#9A144A]'
                  }`}
                >
                  {unlockedDot && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        active ? 'bg-emerald-300' : 'bg-emerald-500'
                      }`}
                    />
                  )}
                  <span>{item.label}</span>
                  {pillBadge && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                        active
                          ? 'bg-white/20 text-white'
                          : pillBadge === 'Issued'
                          ? 'bg-emerald-100 text-emerald-800'
                          : pillBadge === 'Processing'
                          ? 'bg-amber-100 text-amber-900'
                          : pillBadge === 'Unlocked'
                          ? 'bg-[#F5E6BF] text-[#0D1326]'
                          : 'bg-slate-200/80 text-slate-600'
                      }`}
                    >
                      {pillBadge === 'Unlocked' ? 'Pay ₹100' : pillBadge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Rolling Announcements Marquee (Burgundy Strip) */}
        <div
          className="codex-marquee-wrap bg-[#2E0B22] text-white overflow-hidden whitespace-nowrap py-2.5 text-xs border-b border-[#C2185B]/35"
          aria-label="Intern guidance strip"
        >
          <div className="codex-marquee-track items-center">
            {[0, 1].map((dup) => (
              <div
                key={dup}
                className="inline-flex items-center"
                aria-hidden={dup === 1}
              >
                {WORKSPACE_MARQUEE.map((item) => (
                  <span
                    key={`${dup}-${item.tag}`}
                    className="inline-flex items-center gap-2.5 px-6"
                  >
                    <span className="px-2 py-0.5 rounded bg-[#C2185B] text-white text-[10px] font-mono font-bold tracking-wider">
                      {item.tag}
                    </span>
                    <span className="text-slate-100">{item.text}</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-6 space-y-6">
          {!isOnline && (
            <div
              role="status"
              className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-950 flex items-center gap-2.5"
            >
              <WifiOff className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                You appear offline. Your active student session and unsaved task drafts are safely preserved and will sync once your connection returns.
              </span>
            </div>
          )}
          {tab === 'dashboard' && (
            <>
              <NewYearCelebrationBanner
                variant="portal"
                certificateFeeInr={settings.certificateFeeInr}
                onOpenCertificateTab={() => setTab('certificates')}
              />
              <div className="grid lg:grid-cols-12 gap-5">
                <div data-tour="tour-portal-dashboard" className="lg:col-span-8 rounded-2xl border border-[#E2E8F0] bg-gradient-to-br from-white via-[#FDF2F7] to-[#FCE7F3] p-6 sm:p-7 shadow-xs">
                  <div className="flex flex-wrap items-center gap-3 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#C2185B] to-[#9A144A] text-white font-display font-bold text-lg flex items-center justify-center shrink-0">
                      {firstName.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#F2C6D8] text-[#9A144A] font-mono font-semibold tabular-nums">
                        {student.studentCode}
                      </span>
                      <StatusBadge status={student.certificateStatus} />
                    </div>
                  </div>

                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D1326] mb-2">
                    Welcome, <span className="text-[#9A144A] uppercase">{firstName}</span>
                  </h2>
                  <p className="text-sm text-[#475569] leading-relaxed max-w-2xl mb-3">
                    Domain: <strong className="text-[#0D1326]">{student.internshipDomain}</strong> ·{' '}
                    {student.college}. Submit all {totalCount} required task links to complete your free internship. After completing all tasks, pay the ₹{settings.certificateFeeInr} certificate processing fee to receive your official completion certificate.
                  </p>
                  <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-xs font-mono text-[#0D1326] mb-5 tabular-nums">
                    <span className="font-bold text-[#9A144A]">Duration: {internshipPeriod.durationLabel}</span>
                    <span className="text-slate-300">|</span>
                    <span>
                      Period: {internshipPeriod.startDisplay} to {internshipPeriod.endDisplay}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => setTab('tasks')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#9A144A] hover:bg-[#C2185B] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <ListChecks className="w-4 h-4" />
                      Submit Tasks
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await downloadOfferLetterPdf(student, settings);
                        onNotify('Offer Letter PDF downloaded.');
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#F2C6D8] bg-white hover:bg-[#FCE7F3] text-[#0D1326] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4 text-[#9A144A]" />
                      Download Offer Letter
                    </button>
                    {certificate &&
                    certificate.status !== 'REVOKED' &&
                    (paymentPaid || student.certificateStatus === 'Issued') ? (
                      <>
                        <button
                          type="button"
                          disabled={downloadingPdf}
                          onClick={handleDownloadCertificate}
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-xs"
                        >
                          {downloadingPdf ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Download className="w-4 h-4" />
                          )}
                          Download Certificate
                        </button>
                        {lorUnlocked && (
                          <button
                            type="button"
                            onClick={() => setTab('lor')}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B0D19] hover:bg-[#2E0B22] border border-[#C9A23F]/60 text-white text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-xs"
                          >
                            <FileBadge2 className="w-4 h-4 text-[#E2BE5B]" />
                            Open LOR
                          </button>
                        )}
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setTab('certificates')}
                        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                          internshipCompleted
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        <Award className="w-4 h-4" />
                        {internshipCompleted
                          ? `Pay ₹${settings.certificateFeeInr} & Unlock Certificate + LOR`
                          : `Complete Tasks (${approvedCount}/${totalCount})`}
                      </button>
                    )}
                  </div>
                </div>

                {/* Milestone Criteria Card (Warm Gold Card Matching Screenshot) */}
                <div data-tour="tour-portal-status" className="lg:col-span-4 rounded-2xl border border-[#F3DF9A] bg-[#FEF9E6] p-6 flex flex-col justify-between shadow-xs">
                  <div>
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#9B7421] font-bold">
                          MILESTONE CRITERIA
                        </div>
                        <div className="font-display text-3xl font-extrabold text-[#0D1326] mt-1 tabular-nums">
                          {approvedCount}{' '}
                          <span className="text-lg font-medium text-[#64748B]">
                            / {totalCount}
                          </span>
                        </div>
                      </div>
                      <div className="w-9 h-9 rounded-xl bg-white border border-[#E2D3AA] text-[#9B7421] flex items-center justify-center">
                        <Bookmark className="w-4 h-4" />
                      </div>
                    </div>

                    <div className="space-y-2 text-xs text-[#334155] mb-4">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Complete Prerequisite Onboarding</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            internshipCompleted ? 'text-emerald-600' : 'text-slate-400'
                          }`}
                        />
                        <span>Finish all {totalCount} required track tasks</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            paymentPaid ? 'text-emerald-600' : 'text-slate-400'
                          }`}
                        />
                        <span>Certificate processing fee (₹{settings.certificateFeeInr})</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="h-2 bg-white/80 rounded-full overflow-hidden mb-2 border border-[#E2D3AA]/60">
                      <div
                        className="h-full bg-gradient-to-r from-[#C2185B] to-[#9A144A] rounded-full transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#475569] tabular-nums">
                      <span>{approvedCount} approved</span>
                      <span className="font-bold text-[#0D1326]">
                        {progressPct}% complete
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Project Submission & Verification Card */}
              <section
                aria-label="Project Submission and Verification"
                className="rounded-xl border border-[#E2E8F0] border-l-4 border-l-[#9A144A] bg-white px-4 py-3.5 sm:px-5 sm:py-4 shadow-2xs"
              >
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#FCE7F3] border border-[#F2C6D8] text-[#9A144A] flex items-center justify-center shrink-0 mt-0.5">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-sm font-bold text-[#0D1326] tracking-tight leading-snug">
                      Project Submission &amp; Verification
                    </h3>
                    <p className="text-xs sm:text-[13px] text-[#475569] leading-relaxed">
                      Submit valid GitHub repositories, Google Drive folders, LinkedIn posts, or live deployed URLs for each assigned task. Submitted links are verified for accessibility and completeness before approval. After all {totalCount} required tasks are approved, complete the ₹{settings.certificateFeeInr} processing fee to unlock your verified Completion Certificate and Letter of Recommendation.
                    </p>
                  </div>
                </div>
              </section>

              {/* Quick Task Grid with Emerald Top Border on Completed Cards */}
              <div className="grid md:grid-cols-2 gap-5">
                {tasks.map((t, index) => {
                  const isApproved = t.status === 'approved';
                  const validSubmitted = safeExternalHref(
                    t.submittedLink || t.repositoryUrl
                  );

                  return (
                    <article
                      key={t.submissionId}
                      className={`rounded-2xl border bg-white p-6 flex flex-col justify-between transition-all ${
                        isApproved
                          ? 'border-emerald-200 border-t-4 border-t-emerald-500'
                          : 'border-[#E2E8F0] hover:border-[#C2185B]/60'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="px-2.5 py-1 rounded-md bg-[#FCE7F3] text-[#9A144A] font-mono text-[11px] font-bold uppercase tracking-wider">
                            {t.kind}
                          </span>
                          <StatusBadge status={t.status} />
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#0D1326] mb-2">
                          {t.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#475569] leading-relaxed mb-4">
                          {t.description}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                        {validSubmitted ? (
                          <a
                            href={validSubmitted}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-mono text-[#9A144A] underline truncate max-w-[200px]"
                          >
                            <Link2 className="w-3 h-3 shrink-0" />
                            Submitted Link
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        ) : t.submittedLink ? (
                          <span className="text-xs font-mono text-[#475569] truncate max-w-[200px]">
                            Saved: {t.submittedLink}
                          </span>
                        ) : (
                          <span className="text-xs text-[#64748B]">
                            Valid URL required to submit
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setActiveTaskIndex(index);
                            setTab('tasks');
                          }}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#9A144A] hover:text-[#C2185B] cursor-pointer"
                        >
                          {isApproved ? 'View / Update Link' : 'Submit Link →'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'tasks' && (
            <div className="space-y-5">
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0D1326]">
                      Assigned Tasks &amp; Submission Review
                    </h2>
                    <p className="text-sm text-[#475569]">
                      Paste a valid GitHub, Google Drive, LinkedIn, or live website URL. Submitted links are reviewed within 1–2 minutes. Finish all {totalCount} tasks to complete your internship.
                    </p>
                  </div>
                  <div className="text-xs font-mono font-semibold text-[#9A144A] bg-[#FCE7F3] border border-[#F2C6D8] px-3 py-1.5 rounded-lg tabular-nums">
                    {approvedCount} of {totalCount} Approved
                  </div>
                </div>

                <div data-tour="tour-portal-tasks" className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                  {tasks.map((t, index) => {
                    const isActive = index === safeTaskIndex;
                    const isApproved = t.status === 'approved';
                    return (
                      <button
                        key={t.submissionId}
                        type="button"
                        onClick={() => setActiveTaskIndex(index)}
                        className={`rounded-xl p-3 border text-left transition-all cursor-pointer flex sm:flex-col items-center sm:items-start justify-between gap-2 ${
                          isActive
                            ? 'bg-[#9A144A] text-white border-[#9A144A] shadow-sm'
                            : isApproved
                            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                            : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0D1326]'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full gap-2">
                          <span
                            className={`font-mono text-xs font-bold tabular-nums ${
                              isActive
                                ? 'text-white'
                                : isApproved
                                ? 'text-emerald-700'
                                : 'text-[#9A144A]'
                            }`}
                          >
                            0{t.order}
                          </span>
                          {isApproved ? (
                            <CheckCircle2
                              className={`w-4 h-4 shrink-0 ${
                                isActive ? 'text-white' : 'text-emerald-600'
                              }`}
                            />
                          ) : (
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                isActive ? 'bg-white' : 'bg-slate-300'
                              }`}
                            />
                          )}
                        </div>
                        <div className="min-w-0 w-full">
                          <div
                            className={`text-[10px] font-mono truncate ${
                              isActive ? 'text-rose-100' : 'text-[#64748B]'
                            }`}
                          >
                            {t.kind}
                          </div>
                          <div className="text-xs font-bold truncate mt-0.5">
                            {t.title}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {currentTask && (() => {
                const draft = getDraft(currentTask);
                const isApproved = currentTask.status === 'approved';
                const isRejected = currentTask.status === 'rejected';
                const isBusy = savingTaskId === currentTask.submissionId;
                const safeSubmitted = safeExternalHref(
                  currentTask.submittedLink || currentTask.repositoryUrl
                );

                return (
                  <article className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-xs">
                    <div className="px-6 py-5 bg-[#FDF2F7] border-b border-[#F2C6D8] flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-mono uppercase tracking-[0.14em] text-[#9A144A] font-semibold tabular-nums">
                          Step 0{safeTaskIndex + 1} of 0{tasks.length} · {currentTask.kind}
                        </div>
                        <h3 className="font-display text-xl font-bold text-[#0D1326] mt-1">
                          {currentTask.title}
                        </h3>
                      </div>
                      <StatusBadge status={currentTask.status} />
                    </div>

                    <div className="p-6 space-y-5">
                      <p className="text-sm text-[#334155] leading-relaxed">
                        {currentTask.description}
                      </p>

                      {isApproved && (
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 text-sm text-emerald-900 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-start gap-2.5">
                            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                            <div>
                              <div className="font-bold">
                                TASK APPROVED
                              </div>
                              <div className="text-xs text-emerald-800 mt-0.5">
                                {successNotices[currentTask.submissionId] ||
                                  currentTask.adminFeedback ||
                                  'Your task has been approved successfully! You can now proceed to certificate processing.'}
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                            {safeSubmitted && (
                              <a
                                href={safeSubmitted}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-mono font-semibold underline"
                              >
                                Open Submitted Link <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            {(() => {
                              const nextEligible = tasks.findIndex(
                                (item, idx) =>
                                  idx !== safeTaskIndex &&
                                  item.status !== 'approved' &&
                                  item.status !== 'submitted'
                              );
                              if (nextEligible < 0) return null;
                              return (
                                <button
                                  type="button"
                                  onClick={() => setActiveTaskIndex(nextEligible)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-emerald-300 hover:bg-emerald-100/70 text-emerald-950 text-xs font-bold cursor-pointer"
                                >
                                  Continue to Task 0{tasks[nextEligible].order}
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              );
                            })()}
                          </div>
                        </div>
                      )}

                      {/* Processing Indicator during Review Window */}
                      {Boolean(verifyingTaskIds[currentTask.submissionId] || currentTask.status === 'submitted') && !isApproved && (
                        <div className="rounded-xl border border-amber-300 bg-amber-50/90 p-4 text-sm text-amber-900 flex flex-wrap items-center justify-between gap-3 shadow-xs">
                          <div className="flex items-start gap-3">
                            <Loader2 className="w-5 h-5 text-amber-600 animate-spin shrink-0 mt-0.5" />
                            <div className="space-y-1">
                              <div className="font-bold text-sm text-amber-950 flex items-center gap-2">
                                <span>Task Submitted — Pending Review</span>
                                <span className="text-[10px] font-mono bg-amber-200/90 text-amber-900 px-2 py-0.5 rounded-full font-semibold">
                                  Under Review
                                </span>
                              </div>
                              <p className="text-xs text-amber-800 leading-relaxed">
                                {successNotices[currentTask.submissionId] ||
                                  'Your task link has been submitted successfully. Submitted links are reviewed within 1–2 minutes.'}
                              </p>
                            </div>
                          </div>
                          {(() => {
                            const nextEligible = tasks.findIndex(
                              (item, idx) =>
                                idx !== safeTaskIndex &&
                                item.status !== 'approved' &&
                                item.status !== 'submitted'
                            );
                            if (nextEligible < 0) return null;
                            return (
                              <button
                                type="button"
                                onClick={() => setActiveTaskIndex(nextEligible)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-amber-300 hover:bg-amber-100/70 text-amber-950 text-xs font-bold cursor-pointer shrink-0"
                              >
                                Continue to Task 0{tasks[nextEligible].order}
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            );
                          })()}
                        </div>
                      )}

                      {isRejected && (
                        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900 flex items-start gap-2.5">
                          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                          <div>
                            <div className="font-bold">Update Requested by Mentor</div>
                            <div className="text-xs text-rose-800 mt-0.5">
                              {currentTask.adminFeedback ||
                                'Please revise and resubmit your task link below.'}
                            </div>
                          </div>
                        </div>
                      )}

                      <div data-tour="tour-portal-submission" className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 space-y-4">
                        <div className="grid sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-[#0D1326] mb-1.5">
                              Project / Task URL * (GitHub, Drive, LinkedIn, or Demo URL)
                            </label>
                            <input
                              type="text"
                              value={draft.submittedLink}
                              onChange={(e) =>
                                updateDraft(
                                  currentTask.submissionId,
                                  'submittedLink',
                                  e.target.value
                                )
                              }
                              placeholder="https://github.com/username/project"
                              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0D1326] focus:outline-none focus:border-[#9A144A]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#0D1326] mb-1.5">
                              Additional Demo Link (Optional)
                            </label>
                            <input
                              type="text"
                              value={draft.liveUrl}
                              onChange={(e) =>
                                updateDraft(
                                  currentTask.submissionId,
                                  'liveUrl',
                                  e.target.value
                                )
                              }
                              placeholder="Optional secondary URL"
                              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0D1326] focus:outline-none focus:border-[#9A144A]"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#0D1326] mb-1.5">
                            Submission Summary (Optional)
                          </label>
                          <input
                            type="text"
                            maxLength={500}
                            value={draft.notes}
                            onChange={(e) =>
                              updateDraft(
                                currentTask.submissionId,
                                'notes',
                                e.target.value
                              )
                            }
                            placeholder="Brief description of what you built..."
                            className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0D1326] focus:outline-none focus:border-[#9A144A]"
                          />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <span className="text-xs text-[#64748B]">
                            {internshipCompleted
                              ? `Internship Completed Successfully! Proceed to Certificates to pay ₹${settings.certificateFeeInr} & get your certificate.`
                              : `Complete all ${totalCount} tasks (${pendingCount} remaining) to finish internship.`}
                          </span>
                          <button
                            type="button"
                            disabled={isBusy || Boolean(verifyingTaskIds[currentTask.submissionId] || currentTask.status === 'submitted')}
                            onClick={() => handleTaskSubmit(currentTask)}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] hover:opacity-95 text-white text-sm font-semibold disabled:opacity-60 transition-opacity cursor-pointer"
                          >
                            {isBusy || Boolean(verifyingTaskIds[currentTask.submissionId] || currentTask.status === 'submitted') ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Pending Review (1–2 Min)...</span>
                              </>
                            ) : (
                              <>
                                <Check className="w-4 h-4" />
                                <span>
                                  {isApproved
                                    ? 'Update Task Link'
                                    : 'Submit Task Link'}
                                </span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between gap-3">
                        <button
                          type="button"
                          disabled={safeTaskIndex === 0}
                          onClick={() =>
                            setActiveTaskIndex((i) => Math.max(0, i - 1))
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0D1326] hover:bg-[#FCE7F3] disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          Previous Step
                        </button>
                        {internshipCompleted && !paymentPaid && (
                          <button
                            type="button"
                            onClick={() => setTab('certificates')}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-50 border border-emerald-300 text-xs font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                          >
                            Internship Completed — Open Certificate Tab →
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={safeTaskIndex >= tasks.length - 1}
                          onClick={() =>
                            setActiveTaskIndex((i) =>
                              Math.min(tasks.length - 1, i + 1)
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FDF2F7] border border-[#F2C6D8] text-xs font-semibold text-[#9A144A] disabled:opacity-40 cursor-pointer"
                        >
                          Next Step
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })()}
            </div>
          )}

          {tab === 'offer' && (
            <div data-tour="tour-portal-offer" className="space-y-5">
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#0D1326] mb-1">
                    Internship Offer Letter
                  </h2>
                  <p className="text-sm text-[#475569]">
                    Issued by {CODEX_ENTERPRISE.brand} ({CODEX_ENTERPRISE.legalName}) upon registration · Student Code:{' '}
                    <span className="font-mono font-semibold text-[#9A144A] tabular-nums">
                      {student.studentCode}
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    await downloadOfferLetterPdf(student, settings);
                    onNotify('Offer Letter PDF downloaded.');
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] hover:opacity-95 text-white text-sm font-semibold transition-opacity cursor-pointer shrink-0 shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  Download Official Offer Letter PDF
                </button>
              </div>

              <OfferLetterPreview student={student} settings={settings} />
            </div>
          )}

          {tab === 'certificates' && (
            <div className="space-y-6">
              {/* Your Credentials Header & Dynamic Student/Certificate Metadata */}
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-5 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.16em] font-bold text-[#9A144A]">
                      Official Credentials · Codex Solutions &amp; Technologies
                    </span>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-display text-2xl font-extrabold text-[#0D1326]">
                        Your Credentials
                      </h2>
                      <CredentialStatusPill status={certNavBadge} />
                      {hasPendingNameCorrection && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold">
                          <Clock className="w-3.5 h-3.5" />
                          Name Correction Pending Review
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[#475569]">
                      Review your official internship documents below.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {paying ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-amber-300 bg-amber-50 text-amber-900 text-xs font-mono font-bold uppercase tracking-wider">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        PROCESSING PAYMENT
                      </span>
                    ) : paymentPaid ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#C9A23F] bg-[#FDF8EC] text-[#0D1326] text-xs font-mono font-bold uppercase tracking-wider">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#B5831A]" />
                        VERIFIED CREDENTIAL READY
                      </span>
                    ) : hasFailedAttempt && internshipCompleted ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-rose-300 bg-rose-50 text-rose-800 text-xs font-mono font-bold uppercase tracking-wider">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        PAYMENT FAILED – TRY AGAIN
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#CBD5E1] bg-[#F8FAFC] text-[#0D1326] text-xs font-mono font-bold uppercase tracking-wider">
                        <Lock className="w-3.5 h-3.5 text-[#9A144A]" />
                        {internshipCompleted ? 'UNLOCKED FOR PROCESSING' : 'LOCKED – TASKS PENDING'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Dynamic Verified Student & Certificate Metadata Grid */}
                <div className="pt-4 border-t border-[#E5DCE6] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="rounded-xl bg-[#FAF8FB] border border-[#E2E8F0] px-3.5 py-2.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Student Full Name
                    </div>
                    <div className="mt-0.5 font-bold text-[#0D1326] truncate">
                      {verifiedCertificateName || student.fullName}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FAF8FB] border border-[#E2E8F0] px-3.5 py-2.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Student ID
                    </div>
                    <div className="mt-0.5 font-mono font-bold text-[#0D1326] truncate">
                      {student.studentCode}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FAF8FB] border border-[#E2E8F0] px-3.5 py-2.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Internship ID
                    </div>
                    <div className="mt-0.5 font-mono font-bold text-[#0D1326] truncate">
                      {internshipProgramId}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FAF8FB] border border-[#E2E8F0] px-3.5 py-2.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Internship Domain
                    </div>
                    <div className="mt-0.5 font-bold text-[#0D1326] truncate">
                      {(paymentPaid && certificate?.internshipDomain) || student.internshipDomain}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FAF8FB] border border-[#E2E8F0] px-3.5 py-2.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Internship Start Date
                    </div>
                    <div className="mt-0.5 font-semibold text-[#0D1326]">
                      {(paymentPaid && certificate?.startDate) || student.internshipStartDate}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FAF8FB] border border-[#E2E8F0] px-3.5 py-2.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Internship Completion Date
                    </div>
                    <div className="mt-0.5 font-semibold text-[#0D1326]">
                      {(paymentPaid && certificate?.endDate) || student.internshipEndDate}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FAF8FB] border border-[#E2E8F0] px-3.5 py-2.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Certificate ID
                    </div>
                    <div className="mt-0.5 font-mono font-bold text-[#9A144A] truncate">
                      {paymentPaid && certificate
                        ? formatCertificateIdDisplay(certificate.certificateId)
                        : 'Pending Issuance'}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FDF8EC] border border-[#E2D3AA] px-3.5 py-2.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9B7421]">
                      Certificate Issue Date
                    </div>
                    <div className="mt-0.5 font-semibold text-[#0D1326] truncate">
                      {paymentPaid && certificate
                        ? certificate.issueDate || 'Issued'
                        : 'Pending Verification'}
                    </div>
                  </div>
                </div>

                {paymentBannerError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-mono font-bold uppercase tracking-wider text-rose-900 mb-0.5">
                        PAYMENT FAILED – TRY AGAIN
                      </div>
                      <span>{paymentBannerError}</span>
                    </div>
                  </div>
                )}

                {justUnlockedBanner && paymentPaid && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 font-semibold">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>
                        Congratulations! Your verified A4 Completion Certificate and Letter of Recommendation are unlocked for unlimited downloads.
                      </span>
                    </div>
                    {lorUnlocked && (
                      <button
                        type="button"
                        onClick={() => setTab('lor')}
                        className="inline-flex items-center gap-1 font-bold text-emerald-800 hover:underline cursor-pointer"
                      >
                        Open Recommendation Letter
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}

                {!razorpayConfigured && internshipCompleted && !paymentPaid && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                    Razorpay API keys (<code className="font-mono">RAZORPAY_KEY_ID</code> starting with <code className="font-mono">rzp_test_</code> / <code className="font-mono">rzp_live_</code> and matching <code className="font-mono">RAZORPAY_KEY_SECRET</code>) are missing or misconfigured in server secrets. Once configured by the site owner, live Razorpay Checkout will process payments securely.
                  </div>
                )}

                <div data-tour="tour-portal-cert-request" className="space-y-4">
                  {!internshipCompleted && !paymentPaid ? (
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 flex items-start gap-3 text-sm text-[#334155]">
                      <Lock className="w-5 h-5 text-[#9A144A] shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold text-[#0D1326]">
                          Certificate &amp; LOR Locked — Complete All Required Tasks First ({approvedCount} / {totalCount} Approved)
                        </div>
                        <div className="text-xs text-[#475569] mt-1">
                          Submit and finish all {totalCount} internship tasks in the Tasks tab. The ₹{settings.certificateFeeInr} processing payment becomes available only after all {totalCount} required tasks are approved.
                        </div>
                      </div>
                    </div>
                  ) : paymentPaid && certificate ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider font-bold text-emerald-800">
                            <ShieldCheck className="w-4 h-4" />
                            {certificate.status === 'REVOKED'
                              ? 'Certificate Revoked by Administration'
                              : 'CERTIFICATE READY FOR DOWNLOAD · VERIFIED CREDENTIAL'}
                          </div>
                          <div className="text-sm font-bold text-[#0D1326]">
                            Certificate ID:{' '}
                            <span className="font-mono">
                              {formatCertificateIdDisplay(certificate.certificateId)}
                            </span>
                          </div>
                          <div className="text-xs text-emerald-800 font-mono">
                            Ref: {certificate.paymentId || student.razorpayPaymentId || 'VERIFIED'} · Issued: {certificate.issueDate}
                            {typeof certificate.downloadCount === 'number'
                              ? ` · Downloads: ${certificate.downloadCount}`
                              : ''}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            disabled={certificate.status === 'REVOKED'}
                            onClick={handlePrintCertificate}
                            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#9A144A] hover:bg-[#7E103C] disabled:opacity-50 text-white text-xs sm:text-sm font-bold cursor-pointer shadow-md"
                          >
                            <Printer className="w-4 h-4" />
                            Print / Save PDF
                          </button>

                          <button
                            type="button"
                            disabled={downloadingPdf || certificate.status === 'REVOKED'}
                            onClick={handleDownloadCertificate}
                            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#9A144A] to-[#C2185B] hover:opacity-95 disabled:opacity-50 text-white text-xs sm:text-sm font-bold cursor-pointer shadow-md"
                          >
                            {downloadingPdf ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Download className="w-4 h-4" />
                            )}
                            Download PDF
                          </button>

                          <button
                            type="button"
                            disabled={downloadingPng || certificate.status === 'REVOKED'}
                            onClick={handleDownloadCertificatePng}
                            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] hover:opacity-95 disabled:opacity-50 text-white text-xs sm:text-sm font-bold cursor-pointer shadow-md border border-[#C9A23F]/60"
                          >
                            {downloadingPng ? (
                              <Loader2 className="w-4 h-4 animate-spin text-[#E2BE5B]" />
                            ) : (
                              <FileImage className="w-4 h-4 text-[#E2BE5B]" />
                            )}
                            PNG
                          </button>
                        </div>
                      </div>

                      {lorUnlocked && (
                        <div className="pt-3 border-t border-emerald-200/80 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2 text-xs text-emerald-900">
                            <FileBadge2 className="w-4 h-4 text-emerald-700 shrink-0" />
                            <span>
                              <strong>Bonus Unlocked:</strong> Your official signed{' '}
                              <strong>Recommendation Letter</strong> is also unlocked and ready to preview or download.
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setTab('lor')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-emerald-300 hover:bg-emerald-100/70 text-emerald-900 text-xs font-bold transition-colors cursor-pointer shrink-0"
                          >
                            Open Recommendation Letter
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-2xl border-2 border-[#C9A23F] bg-white p-6 shadow-sm space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-2.5 w-full">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              All {totalCount} Assigned Tasks Completed &amp; Approved
                            </span>
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FDF8EC] border border-[#E2D3AA] text-xs font-mono font-bold text-[#0D1326] tabular-nums">
                              <Lock className="w-3.5 h-3.5 text-[#B5831A]" />
                              Certificate + LOR Processing Fee: ₹{settings.certificateFeeInr}
                            </span>
                          </div>
                          <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#0D1326]">
                            Internship Completed Successfully!
                          </h3>
                          <div className="text-xs sm:text-sm text-[#334155] leading-relaxed rounded-xl border border-[#E2D3AA] bg-[#FDF8EC] px-4 py-3.5">
                            Internship participation is 100% free. Your Completion Certificate and Recommendation Letter are currently{' '}
                            <strong className="text-[#0D1326] font-bold">LOCKED</strong>. Complete the{' '}
                            <strong className="text-[#0D1326] font-extrabold tabular-nums">
                              ₹{settings.certificateFeeInr}
                            </strong>{' '}
                            processing fee via Razorpay to automatically unlock both your official A4 Completion Certificate (with unique Certificate ID and QR verification) and signed Recommendation Letter.
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <button
                          type="button"
                          disabled={paying}
                          onClick={handlePayNow}
                          className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] hover:opacity-95 text-white text-sm font-bold disabled:opacity-60 cursor-pointer shadow-lg border border-[#C9A23F]/50"
                        >
                          {paying ? (
                            <Loader2 className="w-4 h-4 animate-spin text-[#E2BE5B]" />
                          ) : (
                            <Lock className="w-4 h-4 text-[#E2BE5B]" />
                          )}
                          {paying
                            ? 'PROCESSING PAYMENT...'
                            : `PAY ₹${settings.certificateFeeInr} & UNLOCK CERTIFICATE + LOR`}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Responsive Certificate Preview */}
                <div data-tour="tour-portal-cert-download" className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono uppercase tracking-wider font-bold text-[#0D1326] inline-flex items-center gap-1.5">
                      {paymentPaid && certificate ? (
                        <>
                          <ShieldCheck className="w-4 h-4 text-emerald-600" />
                          Official Unlocked Internship Certificate
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5 text-[#9A144A]" />
                          Locked Certificate Preview (Unlocks Automatically After Verified ₹{settings.certificateFeeInr} Payment)
                        </>
                      )}
                    </span>
                    {paymentPaid && certificate && certificate.status !== 'REVOKED' && (
                      <a
                        href={`/verify-certificate?id=${encodeURIComponent(
                          formatCertificateIdDisplay(certificate.certificateId)
                        )}`}
                        className="inline-flex items-center gap-1 font-mono font-semibold text-[#9A144A] hover:underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open Public Verification Page
                      </a>
                    )}
                  </div>

                  <div className="relative rounded-xl overflow-hidden">
                    <div
                      className={
                        paymentPaid && certificate
                          ? 'codex-print-target'
                          : 'blur-[5px] opacity-80 pointer-events-none select-none transition-all duration-300'
                      }
                    >
                      <CertificatePreview
                        studentName={verifiedCertificateName}
                        studentCode={student.studentCode || certificate?.studentCode || ''}
                        internshipDomain={
                          (paymentPaid && certificate?.internshipDomain) ||
                          student.internshipDomain ||
                          certificate?.internshipDomain ||
                          ''
                        }
                        startDate={
                          (paymentPaid && certificate?.startDate) ||
                          student.internshipStartDate ||
                          certificate?.startDate
                        }
                        endDate={
                          (paymentPaid && certificate?.endDate) ||
                          student.internshipEndDate ||
                          certificate?.endDate
                        }
                        issueDate={
                          paymentPaid && certificate ? certificate.issueDate || undefined : undefined
                        }
                        certificateId={
                          paymentPaid && certificate ? certificate.certificateId : 'LOCKED-UNTIL-PAID'
                        }
                        college={student.college || certificate?.college}
                        isPreviewDraft={!paymentPaid || !certificate}
                      />
                    </div>

                    {(!paymentPaid || !certificate) && (
                      <div className="absolute inset-0 bg-[#0B0D19]/60 backdrop-blur-[2px] flex items-center justify-center p-4">
                        <div className="bg-white/95 border-2 border-[#C9A23F] rounded-2xl max-w-md w-full p-5 sm:p-6 text-center shadow-2xl space-y-3">
                          <div className="w-12 h-12 rounded-2xl bg-[#1A1025] border border-[#C9A23F] text-[#E2BE5B] flex items-center justify-center mx-auto shadow-md">
                            <Lock className="w-6 h-6" />
                          </div>
                          <div className="text-[11px] font-mono uppercase tracking-[0.16em] font-bold text-[#9A144A]">
                            {paying
                              ? 'PROCESSING PAYMENT'
                              : hasFailedAttempt && internshipCompleted
                              ? 'PAYMENT FAILED – TRY AGAIN'
                              : 'LOCKED – PAYMENT REQUIRED'}
                          </div>
                          <h4 className="font-display text-lg font-extrabold text-[#0D1326]">
                            {internshipCompleted
                              ? 'Internship Completed Successfully!'
                              : `Complete All ${totalCount} Required Tasks First`}
                          </h4>
                          <p className="text-xs text-[#334155] leading-relaxed">
                            {internshipCompleted
                              ? `Your official A4 certificate with unique Certificate ID and QR verification is locked. Complete the ₹${settings.certificateFeeInr} certificate processing fee to unlock and download immediately.`
                              : `Internship participation is free. Finish your remaining tasks (${approvedCount}/${totalCount} approved) to unlock certificate processing.`}
                          </p>
                          {internshipCompleted && (
                            <button
                              type="button"
                              disabled={paying}
                              onClick={handlePayNow}
                              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] hover:opacity-95 text-white text-xs sm:text-sm font-bold disabled:opacity-60 cursor-pointer shadow-lg border border-[#C9A23F]/60"
                            >
                              {paying ? (
                                <Loader2 className="w-4 h-4 animate-spin text-[#E2BE5B]" />
                              ) : (
                                <CreditCard className="w-4 h-4 text-[#E2BE5B]" />
                              )}
                              {paying
                                ? 'PROCESSING PAYMENT...'
                                : `PAY ₹${settings.certificateFeeInr} & UNLOCK CERTIFICATE`}
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Highlighted Certificate Name Correction Section */}
                <div className="rounded-2xl border-2 border-[#D4A024]/70 bg-gradient-to-br from-[#FDF8EC] via-white to-[#FAF6FA] p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.14em] font-bold text-[#9A144A]">
                        <FileEdit className="w-3.5 h-3.5" />
                        Certificate Name Verification
                      </span>
                      <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#0D1326]">
                        Wrong name on certificate?
                      </h3>
                      <p className="text-xs sm:text-sm text-[#475569]">
                        Issued certificates cannot be edited directly. Submit a verified name correction request for administrator review and certificate re-issuance.
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E2D3AA] bg-white px-4 py-2.5 text-xs">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                        Current certificate name
                      </div>
                      <div className="mt-0.5 text-sm font-extrabold text-[#0D1326]">
                        {verifiedCertificateName || student.fullName}
                      </div>
                    </div>
                  </div>

                  {correctionConfirmation && (
                    <div
                      role="status"
                      className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm text-emerald-900 flex items-center gap-2 font-medium"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{correctionConfirmation}</span>
                    </div>
                  )}

                  {hasPendingNameCorrection ? (
                    <div className="rounded-xl border border-amber-300 bg-amber-50/90 p-4 space-y-1.5 text-xs text-amber-950">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px] text-amber-900">
                          <Clock className="w-4 h-4" />
                          Pending Review — Duplicate Requests Blocked
                        </span>
                        {pendingNameCorrection?.submittedAt && (
                          <span className="font-mono text-[11px] text-amber-800">
                            Submitted {formatCredentialTimestamp(pendingNameCorrection.submittedAt)}
                          </span>
                        )}
                      </div>
                      {pendingNameCorrection ? (
                        <p className="leading-relaxed">
                          Your request to update certificate name from{' '}
                          <strong>{pendingNameCorrection.previousName}</strong> to{' '}
                          <strong>{pendingNameCorrection.requestedName}</strong> is currently awaiting administrator review.
                        </p>
                      ) : (
                        <p className="leading-relaxed">
                          You already have a name correction request under administrator review. You can submit another request only after this one is resolved.
                        </p>
                      )}
                    </div>
                  ) : (
                    <form onSubmit={handleNameCorrectionSubmit} className="space-y-3.5">
                      <div className="grid sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-xs font-bold text-[#0D1326] mb-1">
                            Correct name for certificate
                          </label>
                          <input
                            type="text"
                            required
                            minLength={2}
                            maxLength={120}
                            value={requestedCertName}
                            onChange={(e) => setRequestedCertName(e.target.value)}
                            placeholder="Enter exact full name as it should appear"
                            className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0D1326] focus:outline-none focus:border-[#9A144A]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#0D1326] mb-1">
                            Reason for correction
                          </label>
                          <input
                            type="text"
                            required
                            minLength={5}
                            maxLength={600}
                            value={correctionReason}
                            onChange={(e) => setCorrectionReason(e.target.value)}
                            placeholder="e.g. Spelling typo in surname during registration"
                            className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0D1326] focus:outline-none focus:border-[#9A144A]"
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="text-[11px] text-[#64748B]">
                          All corrections require manual admin verification. Approved updates preserve your Certificate ID and verification history.
                        </span>
                        <button
                          type="submit"
                          disabled={submittingCorrection}
                          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#9A144A] hover:bg-[#7E103C] text-white text-xs sm:text-sm font-bold disabled:opacity-60 transition-colors cursor-pointer shadow-sm"
                        >
                          {submittingCorrection ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <FileEdit className="w-4 h-4" />
                          )}
                          Request Name Correction
                        </button>
                      </div>
                    </form>
                  )}

                  {sortedNameCorrections.length > 0 && (
                    <div className="pt-3 border-t border-[#E5DCE6] space-y-2.5">
                      <div className="text-[11px] font-mono uppercase tracking-wider font-bold text-[#0D1326]">
                        Name Correction Request History ({sortedNameCorrections.length})
                      </div>
                      <div className="space-y-2">
                        {sortedNameCorrections.map((req) => (
                          <div
                            key={req.requestId}
                            className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-xs space-y-1.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="font-bold text-[#0D1326]">
                                {req.previousName}{' '}
                                <span className="text-[#94A3B8] font-normal">→</span>{' '}
                                <span className="text-[#9A144A]">{req.requestedName}</span>
                              </div>
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                  req.status === 'approved'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : req.status === 'rejected'
                                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                                    : 'bg-amber-50 text-amber-900 border-amber-200'
                                }`}
                              >
                                {req.status === 'approved' && <CheckCircle2 className="w-3 h-3" />}
                                {req.status === 'rejected' && <XCircle className="w-3 h-3" />}
                                {req.status === 'pending' && <Clock className="w-3 h-3" />}
                                {req.status === 'pending'
                                  ? 'Pending Review'
                                  : req.status === 'approved'
                                  ? 'Approved'
                                  : 'Rejected'}
                              </span>
                            </div>
                            <div className="text-[#475569]">
                              <strong>Reason:</strong> {req.reason}
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
                              <span>Submitted: {formatCredentialTimestamp(req.submittedAt)}</span>
                              {req.reviewedBy && (
                                <span>
                                  Reviewed by {req.reviewedBy}
                                  {req.reviewedAt ? ` · ${formatCredentialTimestamp(req.reviewedAt)}` : ''}
                                </span>
                              )}
                            </div>
                            {req.adminNote && (
                              <div
                                className={`rounded-lg px-3 py-2 text-[11px] border ${
                                  req.status === 'rejected'
                                    ? 'bg-rose-50/70 border-rose-200 text-rose-900'
                                    : 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
                                }`}
                              >
                                <strong>Administrator Note:</strong> {req.adminNote}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {payments.length > 0 && (
                  <div>
                    <h3 className="text-xs font-mono uppercase tracking-wider text-[#64748B] font-bold mb-2.5">
                      Recent Payment Attempts
                    </h3>
                    <div className="space-y-2">
                      {payments.map((p) => (
                        <div
                          key={p.paymentId}
                          className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div className="font-mono text-[#0D1326]">
                            Order: {p.razorpayOrderId}{' '}
                            {p.razorpayPaymentId
                              ? `· Pay ID: ${p.razorpayPaymentId}`
                              : ''}
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-bold tabular-nums">
                              ₹{p.amountInr}
                            </span>
                            <StatusBadge status={p.status} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4">
                <h3 className="text-base font-bold text-[#0D1326]">
                  Quick Credential Verification Check
                </h3>
                <form
                  onSubmit={handleVerifyLookup}
                  className="flex flex-col sm:flex-row gap-3"
                >
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#9A144A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={verifyInput}
                      onChange={(e) => setVerifyInput(e.target.value)}
                      placeholder="Enter Certificate ID"
                      className="w-full pl-10 pr-4 py-2 rounded-lg border border-[#CBD5E1] text-sm font-mono focus:outline-none focus:border-[#9A144A]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={verifyLoading}
                    className="px-4 py-2 rounded-lg bg-[#9A144A] text-white text-sm font-semibold hover:bg-[#C2185B] cursor-pointer"
                  >
                    {verifyLoading ? 'Verifying...' : 'Verify'}
                  </button>
                </form>
                {verifyAttempted && (
                  <div className="text-sm">
                    {verifyRecord ? (
                      <div className="flex items-center gap-2 text-emerald-800 font-medium">
                        <ShieldCheck className="w-4 h-4" />
                        <span>
                          {verifyRecord.status}: {verifyRecord.studentName} —{' '}
                          {verifyRecord.internshipDomain}
                        </span>
                      </div>
                    ) : (
                      <span className="text-rose-700">
                        No certificate record found for that ID.
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'lor' && (
            <LorSection
              token={token}
              student={student}
              tasks={tasks}
              certificate={certificate}
              initialLor={lor}
              paymentPaid={paymentPaid}
              settings={settings}
              allTasksApproved={approvedCount >= totalCount}
              approvedTasksCount={approvedCount}
              totalTasksCount={totalCount}
              onNotify={onNotify}
              onGoToTasks={() => setTab('tasks')}
              onGoToCertificates={() => setTab('certificates')}
            />
          )}

          {tab === 'rewards' && (
            <CareerRewardsSection
              token={token}
              student={student}
              allTasksApproved={approvedCount >= totalCount}
              paymentPaid={paymentPaid}
              onNotify={onNotify}
            />
          )}

          {tab === 'workshops' && (
            <WorkshopsSection
              token={token}
              student={student}
              onNotify={onNotify}
            />
          )}

          {tab === 'placement' && <PlacementSection student={student} />}

          {tab === 'refer' && (
            <ReferEarnSection
              token={token}
              student={student}
              onNotify={onNotify}
            />
          )}

          {tab === 'profile' && (
            <div className="space-y-6">
              {/* Verified Registered Account Summary (Locked Sensitive Details) */}
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#9A144A] font-semibold">
                      Verified Intern Identity
                    </span>
                    <h2 className="font-display text-xl font-bold text-[#0D1326] mt-0.5">
                      My Profile
                    </h2>
                    <p className="text-sm text-[#475569] mt-1">
                      Sensitive registration details are locked to protect your certificate and Offer Letter integrity. Contact Support if an administrator needs to verify a correction.
                    </p>
                  </div>
                  <StatusBadge status={student.internshipStatus || 'active'} />
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#FAF9FC] p-4">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#64748B]">
                      <span>Full Name</span>
                      <Lock className="w-3 h-3 text-slate-400" />
                    </div>
                    <div className="text-sm font-bold text-[#0D1326] mt-1">
                      {student.fullName}
                    </div>
                    <button
                      type="button"
                      onClick={() => setTab('certificates')}
                      className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#9A144A] hover:underline cursor-pointer"
                    >
                      <FileEdit className="w-3 h-3" />
                      Request Certificate Name Correction
                    </button>
                  </div>
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#FAF9FC] p-4">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#64748B]">
                      <span>Student ID</span>
                      <Lock className="w-3 h-3 text-slate-400" />
                    </div>
                    <div className="text-sm font-mono font-bold text-[#9A144A] mt-1">
                      {student.studentCode}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#FAF9FC] p-4">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#64748B]">
                      <span>Email Address</span>
                      <Lock className="w-3 h-3 text-slate-400" />
                    </div>
                    <div className="text-sm font-semibold text-[#0D1326] mt-1 truncate">
                      {student.email}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#FAF9FC] p-4">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#64748B]">
                      <span>Mobile Number</span>
                      <Lock className="w-3 h-3 text-slate-400" />
                    </div>
                    <div className="text-sm font-mono font-semibold text-[#0D1326] mt-1">
                      {formatCleanMobileDisplay(student.mobile)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#FAF9FC] p-4">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#64748B]">
                      <span>Internship Domain</span>
                      <Lock className="w-3 h-3 text-slate-400" />
                    </div>
                    <div className="text-sm font-bold text-[#0D1326] mt-1">
                      {student.internshipDomain}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#FAF9FC] p-4">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#64748B]">
                      <span>Registration Date</span>
                      <Lock className="w-3 h-3 text-slate-400" />
                    </div>
                    <div className="text-sm font-semibold text-[#0D1326] mt-1">
                      {formatRegistrationDate()}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#FAF9FC] p-4 sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-semibold text-[#64748B]">
                        Internship Status &amp; Program Window
                      </div>
                      <div className="text-sm font-bold text-[#0D1326] mt-0.5">
                        {student.internshipStatus === 'completed'
                          ? 'Completed (All 5 Assigned Tasks Approved)'
                          : 'Active Intern (In Progress)'}{' '}
                        • {internshipPeriod.startIso} to {internshipPeriod.endIso}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#64748B]">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      Admin-Locked Account Identity
                    </span>
                  </div>
                </div>
              </div>

              {/* Editable Academic & Portfolio Links */}
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-7">
                <h3 className="font-display text-lg font-bold text-[#0D1326] mb-1">
                  Academic &amp; Portfolio Links
                </h3>
                <p className="text-xs sm:text-sm text-[#475569] mb-5">
                  Update your institution details and public LinkedIn/GitHub links below. Sensitive account credentials (Name, Email, Mobile, Domain, Student ID) require admin verification to change.
                </p>

                <form onSubmit={handleProfileSave} className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                        College / Institution
                      </label>
                      <input
                        type="text"
                        required
                        value={profileForm.college}
                        onChange={(e) =>
                          setProfileForm((p) => ({
                            ...p,
                            college: e.target.value,
                          }))
                        }
                        className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#9A144A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                        Degree / Department
                      </label>
                      <input
                        type="text"
                        value={profileForm.degree}
                        onChange={(e) =>
                          setProfileForm((p) => ({ ...p, degree: e.target.value }))
                        }
                        className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#9A144A]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                      Registration Details
                    </label>
                    <input
                      type="text"
                      maxLength={500}
                      value={profileForm.registrationDetails}
                      onChange={(e) =>
                        setProfileForm((p) => ({
                          ...p,
                          registrationDetails: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#9A144A]"
                    />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                        LinkedIn Profile Link (Optional)
                      </label>
                      <input
                        type="text"
                        value={profileForm.linkedinUrl}
                        onChange={(e) =>
                          setProfileForm((p) => ({
                            ...p,
                            linkedinUrl: e.target.value,
                          }))
                        }
                        placeholder="https://www.linkedin.com/in/..."
                        className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#9A144A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                        GitHub Profile Link (Optional)
                      </label>
                      <input
                        type="text"
                        value={profileForm.githubUrl}
                        onChange={(e) =>
                          setProfileForm((p) => ({
                            ...p,
                            githubUrl: e.target.value,
                          }))
                        }
                        placeholder="https://github.com/..."
                        className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#9A144A]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] hover:opacity-95 text-white text-sm font-semibold disabled:opacity-60 transition-opacity cursor-pointer"
                  >
                    {savingProfile && <Loader2 className="w-4 h-4 animate-spin" />}
                    Save Academic &amp; Portfolio Links
                  </button>
                </form>
              </div>
            </div>
          )}

          {tab === 'support' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6">
                <h2 className="font-display text-xl font-bold text-[#0D1326] mb-1">
                  Student Support Desk
                </h2>
                <p className="text-sm text-[#475569] mb-5">
                  Questions regarding task submissions, Razorpay payments, LOR requests, or certificate PDF downloads? Submit a ticket below or email us directly at{' '}
                  <a
                    href={`mailto:${CODEX_ENTERPRISE.email}`}
                    className="font-semibold text-[#9A144A] hover:underline"
                  >
                    {CODEX_ENTERPRISE.email}
                  </a>
                  .
                </p>
                <form onSubmit={handleTicketSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                      Subject
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={160}
                      value={ticketSubject}
                      onChange={(e) => setTicketSubject(e.target.value)}
                      placeholder="e.g. Need help downloading my certificate PDF"
                      className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#9A144A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                      Message
                    </label>
                    <textarea
                      rows={4}
                      required
                      maxLength={1500}
                      value={ticketMessage}
                      onChange={(e) => setTicketMessage(e.target.value)}
                      placeholder="Describe your question clearly..."
                      className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#9A144A]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={sendingTicket}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] hover:opacity-95 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                  >
                    {sendingTicket && <Loader2 className="w-4 h-4 animate-spin" />}
                    Submit Support Ticket
                  </button>
                </form>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6">
                <h3 className="text-base font-bold text-[#0D1326] mb-4">
                  Your Support Tickets ({tickets.length})
                </h3>
                {tickets.length === 0 ? (
                  <p className="text-sm text-[#64748B]">
                    No support tickets submitted yet.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {tickets.map((tkt) => {
                      const thread: SupportMessage[] =
                        Array.isArray(tkt.messages) && tkt.messages.length > 0
                          ? tkt.messages
                          : [
                              {
                                sender: 'student',
                                text: tkt.message,
                                sentAt: '',
                              },
                              ...(tkt.adminReply
                                ? [
                                    {
                                      sender: 'admin' as const,
                                      text: tkt.adminReply,
                                      sentAt: '',
                                    },
                                  ]
                                : []),
                            ];

                      return (
                        <div
                          key={tkt.ticketId}
                          className="rounded-xl border border-[#E2E8F0] p-4 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
                            <div>
                              <span className="font-semibold text-sm text-[#0D1326]">
                                {tkt.subject}
                              </span>
                              <span className="ml-2 text-[11px] font-mono text-[#94A3B8]">
                                #{tkt.ticketId}
                              </span>
                            </div>
                            <StatusBadge status={tkt.status} />
                          </div>

                          <div className="space-y-2.5">
                            {thread.map((msg, idx) => (
                              <div
                                key={`${tkt.ticketId}-msg-${idx}`}
                                className={`rounded-xl p-3 text-sm ${
                                  msg.sender === 'admin'
                                    ? 'bg-[#FDF2F7] border border-[#F2C6D8] text-[#0D1326]'
                                    : 'bg-[#FAF9FC] border border-[#E2E8F0] text-[#334155]'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2 mb-1">
                                  <span
                                    className={`text-[11px] font-mono font-semibold ${
                                      msg.sender === 'admin'
                                        ? 'text-[#9A144A]'
                                        : 'text-[#0D1326]'
                                    }`}
                                  >
                                    {msg.sender === 'admin'
                                      ? 'Codex Support Team'
                                      : 'You'}
                                  </span>
                                  {msg.sentAt && (
                                    <span className="text-[10px] font-mono text-[#94A3B8]">
                                      {new Date(msg.sentAt).toLocaleString('en-IN', {
                                        day: '2-digit',
                                        month: 'short',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })}
                                    </span>
                                  )}
                                </div>
                                <p className="whitespace-pre-wrap leading-relaxed">
                                  {msg.text}
                                </p>
                              </div>
                            ))}
                          </div>

                          {tkt.status === 'open' && (
                            <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#E2E8F0]">
                              <input
                                type="text"
                                maxLength={1200}
                                value={replyDrafts[tkt.ticketId] || ''}
                                onChange={(e) =>
                                  setReplyDrafts((prev) => ({
                                    ...prev,
                                    [tkt.ticketId]: e.target.value,
                                  }))
                                }
                                placeholder="Write a follow-up reply to this ticket..."
                                className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-[#9A144A]"
                              />
                              <button
                                type="button"
                                disabled={replyingTicketId === tkt.ticketId}
                                onClick={() => handleTicketReply(tkt.ticketId)}
                                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#9A144A] hover:bg-[#C2185B] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer shrink-0"
                              >
                                {replyingTicketId === tkt.ticketId ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Send className="w-3.5 h-3.5 text-[#E2BE5B]" />
                                )}
                                Send Reply
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>

        <footer className="mt-auto border-t border-[#E2E8F0] bg-white/80 px-5 sm:px-8 py-4 text-center text-xs text-[#64748B]">
          © 2026 Codex Solutions and Technologies. All rights reserved.
        </footer>
      </div>

      {/* Interactive Student Dashboard Walkthrough */}
      <StudentDashboardTour
        open={dashboardTourOpen}
        stepIndex={dashboardTourStep}
        onStepChange={setDashboardTourStep}
        onSelectTab={setTab}
        onClose={handleCloseDashboardTour}
      />

      {/* Premium Post-Completion Eligibility Popup (Before Payment, Strictly Gated on All 5 Tasks Approved) */}
      <CertificateLorUnlockModal
        open={showCertOfferModal && internshipCompleted && !paymentPaid}
        mode="eligible"
        studentName={student.fullName}
        feeInr={settings.certificateFeeInr}
        onClose={() => setShowCertOfferModal(false)}
        onOpenCertificate={() => {
          setShowCertOfferModal(false);
          setTab('certificates');
        }}
        onOpenLor={() => {
          setShowCertOfferModal(false);
          setTab('lor');
        }}
      />

      {/* Premium Post-Payment Celebration Popup (Shown Once After Verified Payment Unlocks Certificate + LOR) */}
      <CertificateLorUnlockModal
        open={showUnlockCelebrationModal && paymentPaid && Boolean(certificate)}
        mode="unlocked"
        studentName={student.fullName}
        certificateId={certificate?.certificateId}
        lorCode={activeLorCode}
        feeInr={settings.certificateFeeInr}
        onClose={dismissUnlockCelebrationModal}
        onOpenCertificate={() => {
          dismissUnlockCelebrationModal();
          setTab('certificates');
        }}
        onOpenLor={() => {
          dismissUnlockCelebrationModal();
          setTab('lor');
        }}
      />
    </div>
  );
}
