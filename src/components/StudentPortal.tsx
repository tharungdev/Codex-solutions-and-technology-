import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  Check,
  CheckCircle2,
  Compass,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  HelpCircle,
  Info,
  LayoutDashboard,
  Link2,
  ListChecks,
  Loader2,
  Lock,
  LogOut,
  Menu,
  QrCode,
  Search,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import { CODEX_ENTERPRISE } from '../data/curriculum';
import {
  apiApproveVerifiedTask,
  apiCreatePaymentOrder,
  apiCreateStudentTicket,
  apiRecordCertificateDownload,
  apiRecordPaymentFailure,
  apiSubmitStudentTask,
  apiUpdateCertificatePreference,
  apiUpdateStudentProfile,
  apiVerifyPayment,
  verifyCertificateById,
} from '../firebase';
import type {
  CertificateRecord,
  InternshipStudent,
  PaymentRecord,
  StudentSessionData,
  SupportTicket,
  TaskSubmission,
  WebsiteSettings,
} from '../types';
import { OfferLetterPreview } from './OfferLetterPreview';
import {
  downloadFromCertificateRecord,
  downloadOfferLetterPdf,
} from '../utils/pdfGenerator';

export type PortalTab =
  | 'dashboard'
  | 'tasks'
  | 'offer'
  | 'certificates'
  | 'profile'
  | 'support';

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
  tickets: SupportTicket[];
  settings: WebsiteSettings;
  razorpayKeyId: string;
  razorpayConfigured: boolean;
  onSessionUpdate: (next: Omit<StudentSessionData, 'token'>) => void;
  onSignOut: () => void;
  onBackToSite: () => void;
  onNotify: (msg: string) => void;
  controlledTab?: PortalTab;
  onControlledTabChange?: (tab: PortalTab) => void;
  onStartTour?: () => void;
}

const WORKSPACE_MARQUEE = [
  {
    tag: 'AUTO-APPROVAL',
    text: 'Submit any valid task or project link — approved automatically upon receipt',
  },
  {
    tag: 'COMPLETION',
    text: 'Complete all 5 required tasks to finish the internship and optionally request your certificate',
  },
  {
    tag: 'OFFER LETTER',
    text: 'Download your official Codex Solutions Offer Letter PDF anytime',
  },
  {
    tag: 'OPTIONAL CERT',
    text: 'Internship participation is 100% free — QR-verified A4 certificate fee applies only if chosen after completion',
  },
];

function safeExternalHref(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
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
      label: 'Verifying Submission',
      classes: 'bg-amber-50 text-amber-800 border-amber-200',
      dot: 'bg-amber-500 animate-pulse',
    },
    verifying: {
      label: 'Verifying Submission',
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
      classes: 'bg-[#FDF2F6] text-[#9A144A] border-[#F3DCE7]',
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
      label: 'Ready (Optional)',
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500',
    },
    Unlocked: {
      label: 'Unlocked',
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500',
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

export function StudentPortal({
  token,
  student,
  tasks,
  payments,
  certificate,
  tickets,
  settings,
  razorpayKeyId,
  razorpayConfigured,
  onSessionUpdate,
  onSignOut,
  onBackToSite,
  onNotify,
  controlledTab,
  onControlledTabChange,
  onStartTour,
}: StudentPortalProps) {
  const [internalTab, setInternalTab] = useState<PortalTab>('dashboard');
  const tab = controlledTab ?? internalTab;
  const setTab = (nextTab: PortalTab) => {
    setInternalTab(nextTab);
    onControlledTabChange?.(nextTab);
  };
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [activeTaskIndex, setActiveTaskIndex] = useState<number>(() => {
    const firstPending = tasks.findIndex((t) => t.status !== 'approved');
    return firstPending >= 0 ? firstPending : 0;
  });

  const [taskDrafts, setTaskDrafts] = useState<
    Record<string, { submittedLink: string; liveUrl: string; notes: string }>
  >({});
  const [savingTaskId, setSavingTaskId] = useState<string | null>(null);
  const [verifyingTaskIds, setVerifyingTaskIds] = useState<Record<string, boolean>>({});
  const [successNotices, setSuccessNotices] = useState<Record<string, string>>({});
  const [paying, setPaying] = useState(false);
  const [updatingPref, setUpdatingPref] = useState(false);
  const [paymentBannerError, setPaymentBannerError] = useState('');
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const [profileForm, setProfileForm] = useState({
    fullName: student.fullName,
    college: student.college,
    degree: student.degree,
    registrationDetails: student.registrationDetails || '',
    linkedinUrl: student.linkedinUrl || '',
    githubUrl: student.githubUrl || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [verifyInput, setVerifyInput] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyRecord, setVerifyRecord] = useState<CertificateRecord | null>(
    null
  );
  const [verifyAttempted, setVerifyAttempted] = useState(false);

  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [sendingTicket, setSendingTicket] = useState(false);

  const approvedCount = tasks.filter((t) => t.status === 'approved').length;
  const totalCount = tasks.length || 5;
  const pendingCount = Math.max(0, totalCount - approvedCount);
  const progressPct = Math.round((approvedCount / totalCount) * 100);

  // Strict completion gate: ALL required tasks (all 5) must be approved
  const internshipCompleted =
    student.internshipStatus === 'completed' && approvedCount >= totalCount;
  const paymentUnlocked = internshipCompleted;
  const paymentPaid = student.paymentStatus === 'paid' && Boolean(certificate);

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
    setTaskDrafts((prev) => ({
      ...prev,
      [submissionId]: { ...base, [field]: value },
    }));
  };

  const handleTaskSubmit = async (task: TaskSubmission) => {
    const draft = getDraft(task);
    const link = draft.submittedLink.trim();
    if (!link) {
      onNotify('Please paste or type any non-empty link for your task submission.');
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
        liveUrl: draft.liveUrl.trim(),
        notes: draft.notes.trim(),
      });
      onSessionUpdate(updated);

      // Display required notification upon task link submission
      const noticeMsg =
        'Your updated task link has been submitted successfully. Please allow 1–2 minutes for verification and approval. Your status will be updated automatically.';
      onNotify(noticeMsg);

      // Track active verification
      setVerifyingTaskIds((prev) => ({
        ...prev,
        [task.submissionId]: true,
      }));

      // Automatically update task status to Approved within 1–2 minutes (60 seconds)
      setTimeout(async () => {
        try {
          const approvedSession = await apiApproveVerifiedTask(token, task.submissionId);
          onSessionUpdate(approvedSession);
          setVerifyingTaskIds((prev) => {
            const next = { ...prev };
            delete next[task.submissionId];
            return next;
          });

          const approvalSuccess =
            'Your task has been approved successfully! You can now proceed to certificate processing.';
          setSuccessNotices((prev) => ({
            ...prev,
            [task.submissionId]: approvalSuccess,
          }));
          onNotify(approvalSuccess);
        } catch (err) {
          console.error('Error in delayed verification:', err);
        }
      }, 60000);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to submit task.');
    } finally {
      setSavingTaskId(null);
    }
  };

  const handleSetCertificatePreference = async (
    pref: 'free_only' | 'requested'
  ) => {
    setUpdatingPref(true);
    try {
      const updated = await apiUpdateCertificatePreference(token, pref);
      onSessionUpdate(updated);
      onNotify(
        pref === 'free_only'
          ? 'Saved preference: Free Internship completed without certificate fee.'
          : 'Optional certificate selected. You may proceed whenever ready.'
      );
    } catch (err) {
      onNotify(
        err instanceof Error
          ? err.message
          : 'Could not update certificate preference.'
      );
    } finally {
      setUpdatingPref(false);
    }
  };

  const handlePayNow = async () => {
    setPaymentBannerError('');
    if (!internshipCompleted) {
      onNotify(
        'Complete and submit all 5 required tasks first before optional certificate payment.'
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
    try {
      const order = await apiCreatePaymentOrder(token);
      const rzp = new window.Razorpay({
        key: order.keyId || razorpayKeyId,
        amount: order.amountPaise,
        currency: order.currency,
        name: CODEX_ENTERPRISE.brand,
        description: `Optional Completion Certificate Processing (${student.internshipDomain})`,
        order_id: order.orderId,
        prefill: {
          name: student.fullName,
          email: student.email,
          contact: student.mobile,
        },
        notes: {
          studentCode: student.studentCode,
          domain: student.internshipDomain,
        },
        theme: {
          color: '#9A144A',
        },
        modal: {
          ondismiss: async () => {
            try {
              await apiRecordPaymentFailure(token, {
                razorpay_order_id: order.orderId,
                reason: 'Checkout closed before completing payment.',
              });
            } catch {
              // ignore logging error
            }
            setPaying(false);
          },
        },
        handler: async (resp: RazorpaySuccessResponse) => {
          try {
            const verified = await apiVerifyPayment(token, resp);
            onSessionUpdate(verified);
            onNotify(
              `Payment verified! Certificate ${verified.certificateId} is ready for A4 PDF download.`
            );
            if (verified.certificate) {
              await downloadFromCertificateRecord(
                verified.certificate,
                certBranding
              );
              try {
                const tracked = await apiRecordCertificateDownload(
                  token,
                  verified.certificate.certificateId
                );
                onSessionUpdate(tracked);
              } catch {
                // download already succeeded locally
              }
            }
          } catch (err) {
            setPaymentBannerError(
              err instanceof Error
                ? err.message
                : 'Payment verification failed on server.'
            );
          } finally {
            setPaying(false);
          }
        },
      });

      rzp.on('payment.failed', async (errResp) => {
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
      setPaymentBannerError(
        err instanceof Error
          ? err.message
          : 'Unable to start Razorpay checkout.'
      );
      setPaying(false);
    }
  };

  const handleDownloadCertificate = async () => {
    if (!certificate) return;
    setDownloadingPdf(true);
    try {
      await downloadFromCertificateRecord(certificate, certBranding);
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

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await apiUpdateStudentProfile(token, profileForm);
      onSessionUpdate(updated);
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

  const navItems: Array<{
    id: PortalTab;
    label: string;
    icon: typeof LayoutDashboard;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'tasks', label: 'Tasks', icon: ListChecks },
    { id: 'offer', label: 'Offer Letter', icon: FileText },
    { id: 'certificates', label: 'Certificate', icon: Award },
    { id: 'support', label: 'Support', icon: HelpCircle },
    { id: 'profile', label: 'My Profile', icon: UserIcon },
  ];

  const activeTitle = navItems.find((n) => n.id === tab)?.label || 'Dashboard';

  // Restored White Sidebar with Burgundy Active Pill Matching Reference Screenshots
  const sidebarContent = (
    <div className="flex flex-col h-full bg-white text-[#0D1326] border-r border-[#ECE8F0]">
      <div className="px-5 h-16 flex items-center justify-between border-b border-[#ECE8F0]">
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
          className="lg:hidden p-1.5 rounded-lg text-[#475569] hover:bg-[#FDF2F6]"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          const isCertItem = item.id === 'certificates';

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setMobileSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all text-left cursor-pointer ${
                active
                  ? 'bg-[#9A144A] text-white shadow-sm'
                  : isCertItem && paymentUnlocked
                  ? 'bg-emerald-50/80 border border-emerald-200 text-emerald-800 hover:bg-emerald-100/60'
                  : 'text-[#475569] hover:bg-[#FDF2F6] hover:text-[#9A144A]'
              }`}
            >
              <span className="flex items-center gap-3 truncate">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'tasks' && pendingCount > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-mono tabular-nums ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-[#FDF2F6] text-[#9A144A]'
                  }`}
                >
                  {pendingCount}
                </span>
              )}
              {isCertItem && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                    active
                      ? 'bg-white/20 text-white'
                      : paymentPaid
                      ? 'bg-emerald-100 text-emerald-800'
                      : paymentUnlocked
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {paymentPaid
                    ? 'Issued'
                    : paymentUnlocked
                    ? 'Unlocked'
                    : `${approvedCount}/${totalCount}`}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#ECE8F0] space-y-1.5">
        {onStartTour && (
          <button
            type="button"
            onClick={onStartTour}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#9A144A] bg-[#FDF2F6] hover:bg-[#F3DCE7] transition-colors cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-[#FB3768]" />
            Guided Tour (13 Steps)
          </button>
        )}
        <button
          type="button"
          onClick={onBackToSite}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#475569] hover:bg-[#FDF2F6] hover:text-[#9A144A] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Website
        </button>
        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F8FC] flex">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full shadow-2xl">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/50"
            onClick={() => setMobileSidebarOpen(false)}
          />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-[#ECE8F0] h-16 px-5 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open workspace menu"
              className="lg:hidden p-2 rounded-lg border border-[#ECE8F0] text-[#0D1326]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="font-display text-lg sm:text-xl font-bold text-[#0D1326]">
              {activeTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            {onStartTour && (
              <button
                type="button"
                onClick={onStartTour}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#9A144A]/30 bg-[#FDF2F6] hover:bg-[#F3DCE7] text-[#9A144A] text-xs font-semibold cursor-pointer transition-colors shadow-2xs"
                title="Start or restart the interactive guided tour"
              >
                <Compass className="w-3.5 h-3.5 text-[#FB3768]" />
                <span>Guided Tour</span>
              </button>
            )}
            <div className="hidden sm:block">
              <StatusBadge status={student.internshipStatus || 'active'} />
            </div>
            <div className="text-right">
              <div className="text-xs sm:text-sm font-bold text-[#0D1326] uppercase">
                {student.fullName}
              </div>
              <div className="text-[11px] text-[#64748B] truncate max-w-[180px] sm:max-w-none">
                {student.internshipDomain}
              </div>
            </div>
          </div>
        </header>

        {/* Rolling Announcements Marquee (Burgundy Strip) */}
        <div
          className="codex-marquee-wrap bg-[#3A0A1E] text-white overflow-hidden whitespace-nowrap py-2.5 text-xs border-b border-[#C2185B]/35"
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
          {tab === 'dashboard' && (
            <>
              <div className="grid lg:grid-cols-12 gap-5">
                <div data-tour="tour-portal-dashboard" className="lg:col-span-8 rounded-2xl border border-[#ECE8F0] bg-gradient-to-br from-white via-[#FDF7FA] to-[#FDF2F6] p-6 sm:p-7 shadow-xs">
                  <div className="flex flex-wrap items-center gap-3 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#C2185B] to-[#9A144A] text-white font-display font-bold text-lg flex items-center justify-center shrink-0">
                      {firstName.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#F3DCE7] text-[#9A144A] font-mono font-semibold tabular-nums">
                        {student.studentCode}
                      </span>
                      <StatusBadge status={student.certificateStatus} />
                    </div>
                  </div>

                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D1326] mb-2">
                    Welcome, <span className="text-[#9A144A] uppercase">{firstName}</span>
                  </h2>
                  <p className="text-sm text-[#475569] leading-relaxed max-w-2xl mb-5">
                    Domain: <strong className="text-[#0D1326]">{student.internshipDomain}</strong> ·{' '}
                    {student.college}. Submit all {totalCount} required task links to complete your internship freely. An optional completion certificate (₹{settings.certificateFeeInr}) is available after completion.
                  </p>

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
                      onClick={() => {
                        downloadOfferLetterPdf(student, settings);
                        onNotify('Offer Letter PDF downloaded.');
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#F3DCE7] bg-white hover:bg-[#FDF2F6] text-[#0D1326] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4 text-[#9A144A]" />
                      Download Offer Letter
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('certificates')}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                        paymentPaid
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : internshipCompleted
                          ? 'bg-emerald-50 border border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      <Award className="w-4 h-4" />
                      {paymentPaid
                        ? 'Download Certificate PDF'
                        : internshipCompleted
                        ? 'Optional Certificate Unlocked'
                        : `Complete Tasks (${approvedCount}/${totalCount})`}
                    </button>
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
                        <span>Optional certificate claim (₹{settings.certificateFeeInr})</span>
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

              {/* Automatic Approval Transparency Notice */}
              <div className="rounded-xl border border-[#F3DCE7] bg-[#FDF7FA] p-4 flex items-start gap-3 text-xs sm:text-sm text-[#5B213B]">
                <Info className="w-4 h-4 text-[#9A144A] shrink-0 mt-0.5" />
                <div>
                  <strong>Automatic Submission Approval:</strong> Any non-empty project or task link submitted below is automatically accepted and marked <strong>APPROVED</strong>. Complete all {totalCount} tasks to mark your internship as completed; certificate processing (₹{settings.certificateFeeInr}) remains strictly optional.
                </div>
              </div>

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
                          : 'border-[#ECE8F0] hover:border-[#C2185B]/60'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="px-2.5 py-1 rounded-md bg-[#FDF2F6] text-[#9A144A] font-mono text-[11px] font-bold uppercase tracking-wider">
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

                      <div className="pt-4 border-t border-[#ECE8F0] flex flex-wrap items-center justify-between gap-2">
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
                            Any non-empty link accepted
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
              <div className="bg-white border border-[#ECE8F0] rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0D1326]">
                      Assigned Tasks &amp; Automatic Approval
                    </h2>
                    <p className="text-sm text-[#475569]">
                      Paste any project, portfolio, Drive, or social link. Submitting automatically marks the task approved. Finish all {totalCount} tasks to complete your internship.
                    </p>
                  </div>
                  <div className="text-xs font-mono font-semibold text-[#9A144A] bg-[#FDF2F6] border border-[#F3DCE7] px-3 py-1.5 rounded-lg tabular-nums">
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
                            : 'bg-[#F8FAFC] border-[#ECE8F0] text-[#0D1326]'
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
                  <article className="bg-white border border-[#ECE8F0] rounded-2xl overflow-hidden shadow-xs">
                    <div className="px-6 py-5 bg-[#FDF7FA] border-b border-[#F3DCE7] flex flex-wrap items-center justify-between gap-3">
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
                        </div>
                      )}

                      {/* Processing Indicator during Verification */}
                      {Boolean(verifyingTaskIds[currentTask.submissionId] || currentTask.status === 'submitted') && !isApproved && (
                        <div className="rounded-xl border border-amber-300 bg-amber-50/90 p-4 text-sm text-amber-900 flex items-start gap-3 shadow-xs">
                          <Loader2 className="w-5 h-5 text-amber-600 animate-spin shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <div className="font-bold text-sm text-amber-950 flex items-center gap-2">
                              <span>Verifying your submission...</span>
                              <span className="text-[10px] font-mono bg-amber-200/90 text-amber-900 px-2 py-0.5 rounded-full font-semibold">
                                Verification In Progress
                              </span>
                            </div>
                            <p className="text-xs text-amber-800 leading-relaxed">
                              Your updated task link has been submitted successfully. Please allow 1–2 minutes for verification and approval. Your status will be updated automatically.
                            </p>
                          </div>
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

                      <div data-tour="tour-portal-submission" className="rounded-xl border border-[#ECE8F0] bg-[#F8FAFC] p-5 space-y-4">
                        <div className="grid sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-[#0D1326] mb-1.5">
                              Project / Task Link * (Any non-empty link accepted)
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
                              placeholder="Any link (GitHub, Drive, LinkedIn, Portfolio, Vercel, or URL)"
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
                              ? 'All required tasks approved! Optional certificate is ready.'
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
                                <span>Verifying your submission...</span>
                              </>
                            ) : (
                              <>
                                <Check className="w-4 h-4" />
                                <span>
                                  {isApproved
                                    ? 'Update Task Link'
                                    : 'Submit Task for Verification'}
                                </span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-[#ECE8F0] flex items-center justify-between gap-3">
                        <button
                          type="button"
                          disabled={safeTaskIndex === 0}
                          onClick={() =>
                            setActiveTaskIndex((i) => Math.max(0, i - 1))
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0D1326] hover:bg-[#FDF2F6] disabled:opacity-40 cursor-pointer"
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
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FDF7FA] border border-[#F3DCE7] text-xs font-semibold text-[#9A144A] disabled:opacity-40 cursor-pointer"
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
              <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
                  onClick={() => {
                    downloadOfferLetterPdf(student, settings);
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
              <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0D1326] mb-1">
                      Optional Completion Certificate &amp; Processing
                    </h2>
                    <p className="text-sm text-[#475569]">
                      Internship participation is 100% free. Optional A4 QR-verified certificate processing unlocks once all {totalCount} required tasks are completed and approved.
                    </p>
                  </div>
                  <StatusBadge status={student.paymentStatus} />
                </div>

                {paymentBannerError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{paymentBannerError}</span>
                  </div>
                )}

                {!razorpayConfigured && internshipCompleted && !paymentPaid && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                    Razorpay API keys (<code className="font-mono">RAZORPAY_KEY_ID</code> and <code className="font-mono">RAZORPAY_KEY_SECRET</code>) are not configured in server secrets yet. Once configured by the site owner, live Razorpay Checkout will process payments securely.
                  </div>
                )}

                <div data-tour="tour-portal-cert-request" className="space-y-4">
                  {!internshipCompleted && !paymentPaid ? (
                    <div className="rounded-xl border border-[#ECE8F0] bg-[#F8FAFC] p-5 flex items-start gap-3 text-sm text-[#334155]">
                      <Lock className="w-5 h-5 text-[#9A144A] shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold text-[#0D1326]">
                          Complete All Required Tasks First ({approvedCount} / {totalCount} Approved)
                        </div>
                        <p className="text-xs text-[#475569] mt-1">
                          Submit and finish all {totalCount} internship tasks in the Tasks tab. Your internship will be marked completed automatically once all {totalCount} tasks are approved. Certificate processing remains optional after completion.
                        </p>
                      </div>
                    </div>
                  ) : paymentPaid && certificate ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-5 flex flex-wrap items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider font-bold text-emerald-800">
                          <ShieldCheck className="w-4 h-4" />
                          Payment Verified · Certificate Issued
                        </div>
                        <div className="text-sm font-bold text-[#0D1326]">
                          Certificate ID:{' '}
                          <span className="font-mono">{certificate.certificateId}</span>
                        </div>
                        <div className="text-xs text-emerald-800 font-mono">
                          Payment Ref: {certificate.paymentId} · Issued: {certificate.issueDate}
                          {typeof certificate.downloadCount === 'number'
                            ? ` · Downloads: ${certificate.downloadCount}`
                            : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={downloadingPdf}
                        onClick={handleDownloadCertificate}
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#0B1F44] to-[#132D5E] hover:opacity-95 text-white text-sm font-semibold cursor-pointer shadow-md border border-[#C9A23F]/50"
                      >
                        {downloadingPdf ? (
                          <Loader2 className="w-4 h-4 animate-spin text-[#E2BE5B]" />
                        ) : (
                          <Download className="w-4 h-4 text-[#E2BE5B]" />
                        )}
                        Download A4 Certificate PDF (with QR)
                      </button>
                    </div>
                  ) : student.certificatePreference === 'free_only' ? (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider font-bold text-emerald-800">
                          <CheckCircle2 className="w-4 h-4" />
                          Internship Successfully Completed (Free Track)
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#0D1326]">
                          You have completed your internship without purchasing a certificate.
                        </h3>
                        <p className="text-xs sm:text-sm text-[#475569]">
                          Your internship completion status is recorded. If you ever want an official QR-verifiable certificate (₹{settings.certificateFeeInr} processing fee), you can request it below.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={updatingPref}
                        onClick={() => handleSetCertificatePreference('requested')}
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0B1F44] hover:bg-[#132D5E] text-white text-xs sm:text-sm font-bold shrink-0 cursor-pointer border border-[#C9A23F]/50"
                      >
                        <Award className="w-4 h-4 text-[#E2BE5B]" />
                        Request Optional Certificate
                      </button>
                    </div>
                  ) : (
                    <div className="rounded-2xl border-2 border-[#C9A23F] bg-white p-6 shadow-sm space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1.5">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            All {totalCount} Tasks Approved
                          </span>
                          <h3 className="font-display text-lg sm:text-xl font-bold text-[#0B1F44]">
                            Your internship has been successfully completed! Would you like to receive your official completion certificate?
                          </h3>
                          <p className="text-xs sm:text-sm text-[#475569]">
                            Certificate processing fee:{' '}
                            <strong className="text-[#0B1F44] tabular-nums">
                              ₹{settings.certificateFeeInr}
                            </strong>{' '}
                            · Gateway: <strong>Razorpay</strong> · Includes A4 QR-verified PDF download.
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <button
                          type="button"
                          disabled={paying}
                          onClick={handlePayNow}
                          className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#0B1F44] to-[#132D5E] hover:opacity-95 text-white text-sm font-bold disabled:opacity-60 cursor-pointer shadow-lg border border-[#C9A23F]/50"
                        >
                          {paying ? (
                            <Loader2 className="w-4 h-4 animate-spin text-[#E2BE5B]" />
                          ) : (
                            <CreditCard className="w-4 h-4 text-[#E2BE5B]" />
                          )}
                          {paying
                            ? 'Processing Checkout...'
                            : `Pay ₹${settings.certificateFeeInr} & Get Certificate`}
                        </button>
                        <button
                          type="button"
                          disabled={updatingPref || paying}
                          onClick={() => handleSetCertificatePreference('free_only')}
                          className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#475569] text-sm font-semibold cursor-pointer"
                        >
                          Maybe Later
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Visual Certificate Preview */}
                <div data-tour="tour-portal-cert-download" className="relative rounded-2xl border-2 border-[#C9A23F] p-1 bg-white shadow-xl overflow-hidden text-center">
                  <div className="rounded-xl border border-[#C9A23F]/50 p-6 sm:p-10 bg-white relative">
                    {/* Top-Right and Bottom-Left Decorative Geometric Triangles */}
                    <div className="absolute top-0 right-0 w-24 h-24 overflow-hidden pointer-events-none">
                      <div className="absolute top-0 right-0 w-0 h-0 border-t-[50px] border-t-[#9A144A] border-l-[50px] border-l-transparent" />
                      <div className="absolute top-0 right-0 w-0 h-0 border-t-[60px] border-t-[#C9A23F] border-l-[60px] border-l-transparent -z-10" />
                    </div>
                    <div className="absolute bottom-0 left-0 w-24 h-24 overflow-hidden pointer-events-none">
                      <div className="absolute bottom-0 left-0 w-0 h-0 border-b-[50px] border-b-[#9A144A] border-r-[50px] border-r-transparent" />
                      <div className="absolute bottom-0 left-0 w-0 h-0 border-b-[60px] border-b-[#C9A23F] border-r-[60px] border-r-transparent -z-10" />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                      <div className="text-left flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-[#0B1F44] flex items-center justify-center text-white font-bold text-sm">
                          C
                        </div>
                        <div>
                          <div className="font-display font-black text-xs sm:text-sm tracking-wider text-[#0B1F44]">
                            CODEX
                          </div>
                          <div className="text-[9px] font-bold text-[#9A144A]">
                            SOLUTIONS AND TECHNOLOGIES
                          </div>
                        </div>
                      </div>
                      <div className="text-right text-[10px] text-[#64748B]">
                        <span className="font-bold text-[#0B1F44]">MSME REGISTERED</span>
                        <div>{CODEX_ENTERPRISE.udyamNumber}</div>
                      </div>
                    </div>

                    <div
                      className="text-3xl sm:text-4xl tracking-[0.16em] text-[#9A144A] mt-2 font-bold font-serif"
                    >
                      CERTIFICATE
                    </div>
                    <div className="text-[11px] font-mono tracking-[0.22em] text-[#0B1F44] font-semibold mt-1">
                      OF INTERNSHIP COMPLETION
                    </div>
                    <div className="w-24 h-0.5 bg-[#C9A23F] mx-auto my-3" />

                    <p className="text-xs text-[#64748B] mt-4">
                      This certificate is proudly awarded to
                    </p>
                    <div
                      className="text-2xl sm:text-3xl font-bold text-[#0B1F44] my-2 font-serif uppercase tracking-wide"
                    >
                      {student.fullName}
                    </div>

                    <p className="text-xs sm:text-sm text-[#334155] max-w-xl mx-auto leading-relaxed mt-3">
                      for successfully completing the 1-Month <strong>{student.internshipDomain}</strong> Internship at Codex Solutions and Technologies from {student.internshipStartDate} to {student.internshipEndDate}.
                    </p>
                    <p className="text-xs text-[#64748B] max-w-lg mx-auto mt-2 italic">
                      During this internship, the candidate successfully completed the assigned tasks and demonstrated dedication, technical knowledge, practical skills and a commitment to learning.
                    </p>

                    <div className="mt-8 pt-4 border-t border-[#E2E8F0] flex flex-wrap justify-between items-end gap-4 text-left text-xs font-mono text-[#475569] tabular-nums">
                      <div>
                        <div className="inline-flex items-center gap-1.5 text-[#0B1F44] font-semibold">
                          <QrCode className="w-4 h-4 text-[#9A144A]" />
                          ID:{' '}
                          <span className="font-bold text-[#9A144A]">
                            {certificate?.certificateId || 'CDX/CERT/2026/000001 (Issued on approval)'}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#64748B]">
                          Student Code: {student.studentCode} · {student.college}
                        </div>
                      </div>
                      <div className="sm:text-right">
                        <div className="text-sm font-serif italic font-bold text-[#0B1F44]">
                          Tharun G.
                        </div>
                        <strong className="text-[11px] text-[#0B1F44] block">
                          {settings.signatoryName || CODEX_ENTERPRISE.signatory}
                        </strong>
                        <div className="text-[10px] text-[#64748B]">
                          {settings.signatoryTitle || CODEX_ENTERPRISE.signatoryTitle} · CODEX
                        </div>
                      </div>
                    </div>
                  </div>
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
                          className="rounded-xl border border-[#ECE8F0] bg-[#F8FAFC] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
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

              <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6 space-y-4">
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

          {tab === 'profile' && (
            <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6">
              <h2 className="font-display text-xl font-bold text-[#0D1326] mb-1">
                Student Registration Profile
              </h2>
              <p className="text-sm text-[#475569] mb-6">
                Login uses your registered email and mobile number. Update your institution or portfolio links below.
              </p>

              <form onSubmit={handleProfileSave} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={profileForm.fullName}
                      onChange={(e) =>
                        setProfileForm((p) => ({
                          ...p,
                          fullName: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#9A144A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                      Registered Mobile Number (Login ID)
                    </label>
                    <input
                      type="tel"
                      disabled
                      value={student.mobile}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-mono text-[#64748B]"
                    />
                  </div>
                </div>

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

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                      Registered Email (Login ID)
                    </label>
                    <input
                      type="email"
                      disabled
                      value={student.email}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#64748B]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                      Internship Domain
                    </label>
                    <input
                      type="text"
                      disabled
                      value={student.internshipDomain}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#64748B]"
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
                  Save Profile Changes
                </button>
              </form>
            </div>
          )}

          {tab === 'support' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6">
                <h2 className="font-display text-xl font-bold text-[#0D1326] mb-1">
                  Student Support Desk
                </h2>
                <p className="text-sm text-[#475569] mb-5">
                  Questions regarding task submissions, Razorpay payments, or certificate PDF downloads? Send a message to our desk.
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

              <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6">
                <h3 className="text-base font-bold text-[#0D1326] mb-4">
                  Your Support Tickets
                </h3>
                {tickets.length === 0 ? (
                  <p className="text-sm text-[#64748B]">
                    No support tickets submitted yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {tickets.map((tkt) => (
                      <div
                        key={tkt.ticketId}
                        className="rounded-xl border border-[#ECE8F0] p-4 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-sm text-[#0D1326]">
                            {tkt.subject}
                          </span>
                          <StatusBadge status={tkt.status} />
                        </div>
                        <p className="text-sm text-[#475569]">{tkt.message}</p>
                        {tkt.adminReply && (
                          <div className="rounded-lg bg-[#FDF7FA] border border-[#F3DCE7] p-3 text-sm text-[#0D1326]">
                            <span className="text-xs font-mono text-[#9A144A] font-semibold block mb-0.5">
                              Admin Reply
                            </span>
                            {tkt.adminReply}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
