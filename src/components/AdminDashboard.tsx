import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Award,
  Bell,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  FileEdit,
  HelpCircle,
  IdCard,
  KeyRound,
  LayoutDashboard,
  ListChecks,
  Loader2,
  Lock,
  LogOut,
  MailCheck,
  Menu,
  MessageSquare,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  CODEX_ENTERPRISE,
  formatCertificateIdDisplay,
} from '../data/curriculum';
import {
  adminDeleteConsultationRequest,
  adminFetchAccessControlSettings,
  adminFetchActivityLogs,
  adminFetchAllCertificates,
  adminFetchAllPayments,
  adminFetchAllStudents,
  adminFetchAllTasks,
  adminFetchAllTickets,
  adminFetchConsultationRequests,
  adminFetchLiveNotificationSettings,
  adminFetchNameCorrectionRequests,
  adminFetchRewardsPopupSettings,
  adminIssueCertificateForStudent,
  adminLinkExistingCertificateToStudent,
  adminReissueCertificate,
  adminRespondToTicket,
  adminReviewNameCorrectionRequest,
  adminSaveAccessControlSettings,
  adminSaveLiveNotificationSettings,
  adminSaveRewardsPopupSettings,
  adminSaveWebsiteSettings,
  adminSendResetEmail,
  adminSendVerification,
  adminSetCertificateRecordStatus,
  adminSetStudentAccountStatus,
  adminSetStudentInternshipStatus,
  adminSignInWithEmail,
  adminUpdateConsultationRequest,
  adminUpdateTaskReview,
  auth,
  checkIsAdminUser,
  DEFAULT_PUBLIC_SETTINGS,
  fetchPublicSettings,
  signOutUser,
} from '../firebase';
import {
  INTERNSHIP_DOMAINS,
  type AdminActivityLog,
  type CertificateNameCorrectionRequest,
  type CertificateRecord,
  type ConsultationRequest,
  type ConsultationStatus,
  type FirestoreTimestampLike,
  type InternshipStudent,
  type PaymentRecord,
  type SupportTicket,
  type TaskStatus,
  type TaskSubmission,
  type WebsiteSettings,
} from '../types';
import {
  DEFAULT_LIVE_NOTIFICATION_SETTINGS,
  type LiveNotificationSettings,
} from '../utils/liveNotifications';
import {
  cloneDefaultRewardsPopupSettings,
  type RewardsPopupSettings,
} from '../utils/rewardsPopup';
import {
  DEFAULT_ACCESS_CONTROL_SETTINGS,
  normalizeAuthorizedEmail,
  normalizeAuthorizedPhone,
  parseBulkAuthorizedEmails,
  parseBulkAuthorizedPhones,
  type AccessControlSettings,
} from '../utils/accessControl';
import { CertificatePreview } from './CertificatePreview';
import { AdminEmployeeManagement } from './AdminEmployeeManagement';
import { downloadFromCertificateRecord } from '../utils/pdfGenerator';

type AdminTab =
  | 'overview'
  | 'students'
  | 'employees'
  | 'tasks'
  | 'certificates'
  | 'nameCorrections'
  | 'consultations'
  | 'payments'
  | 'settings'
  | 'logs';

function safeExternalHref(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return null;
}

function formatTs(
  val?: FirestoreTimestampLike | string | null
): string {
  if (!val) return '—';
  if (typeof val === 'string') return val.slice(0, 16).replace('T', ' ');
  if (typeof val.toDate === 'function') {
    return val.toDate().toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }
  if (typeof val.seconds === 'number') {
    return new Date(val.seconds * 1000).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }
  return '—';
}

export function AdminDashboard() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Firebase Email/Password login state
  const [emailInput, setEmailInput] = useState<string>(
    CODEX_ENTERPRISE.adminEmail
  );
  const [passwordInput, setPasswordInput] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authInfo, setAuthInfo] = useState('');
  const [verifyingReload, setVerifyingReload] = useState(false);

  // Console state
  const [tab, setTab] = useState<AdminTab>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [loadError, setLoadError] = useState('');

  const [students, setStudents] = useState<InternshipStudent[]>([]);
  const [tasks, setTasks] = useState<TaskSubmission[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [nameCorrectionRequests, setNameCorrectionRequests] = useState<
    CertificateNameCorrectionRequest[]
  >([]);
  const [consultations, setConsultations] = useState<ConsultationRequest[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [logs, setLogs] = useState<AdminActivityLog[]>([]);

  const [studentQuery, setStudentQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState('');
  const [taskStatusFilter, setTaskStatusFilter] = useState<string>('');
  const [taskQuery, setTaskQuery] = useState('');
  const [taskFeedbackDrafts, setTaskFeedbackDrafts] = useState<
    Record<string, string>
  >({});
  const [certQuery, setCertQuery] = useState('');
  const [certDomainFilter, setCertDomainFilter] = useState('');
  const [nameCorrectionFilter, setNameCorrectionFilter] = useState<
    'pending' | 'all' | 'approved' | 'rejected'
  >('pending');
  const [nameCorrectionQuery, setNameCorrectionQuery] = useState('');
  const [nameCorrectionNoteDrafts, setNameCorrectionNoteDrafts] = useState<
    Record<string, string>
  >({});
  const [consultationFilter, setConsultationFilter] = useState<
    'ALL' | ConsultationStatus
  >('ALL');
  const [consultationQuery, setConsultationQuery] = useState('');
  const [selectedConsultation, setSelectedConsultation] =
    useState<ConsultationRequest | null>(null);
  const [consultationNotesDraft, setConsultationNotesDraft] = useState('');
  const [confirmDeleteConsultation, setConfirmDeleteConsultation] =
    useState<ConsultationRequest | null>(null);
  const [previewModalData, setPreviewModalData] = useState<{
    mode: 'draft' | 'issued';
    student?: InternshipStudent;
    certificate?: CertificateRecord;
    allTasksApproved?: boolean;
  } | null>(null);
  const [paymentFilter, setPaymentFilter] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  // Website Settings & Branding form
  const [settingsForm, setSettingsForm] = useState<WebsiteSettings>(
    DEFAULT_PUBLIC_SETTINGS
  );
  const [newDomainInput, setNewDomainInput] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  // Live Registration Notification Popup settings
  const [liveNotifForm, setLiveNotifForm] = useState<LiveNotificationSettings>(
    DEFAULT_LIVE_NOTIFICATION_SETTINGS
  );
  const [liveNotifPersistence, setLiveNotifPersistence] = useState('firestore');
  const [savingLiveNotif, setSavingLiveNotif] = useState(false);

  // Automatic Promotional Rewards Popup settings
  const [rewardsPopupForm, setRewardsPopupForm] = useState<RewardsPopupSettings>(
    () => cloneDefaultRewardsPopupSettings()
  );
  const [rewardsPopupPersistence, setRewardsPopupPersistence] =
    useState('firestore');
  const [savingRewardsPopup, setSavingRewardsPopup] = useState(false);

  // Authorized Emails & Mobile Numbers Access Control settings
  const [accessControlForm, setAccessControlForm] =
    useState<AccessControlSettings>(DEFAULT_ACCESS_CONTROL_SETTINGS);
  const [accessControlEnvCounts, setAccessControlEnvCounts] = useState({
    emailsCount: 0,
    phonesCount: 0,
  });
  const [accessControlPersistence, setAccessControlPersistence] =
    useState('firestore');
  const [savingAccessControl, setSavingAccessControl] = useState(false);
  const [newAuthEmailInput, setNewAuthEmailInput] = useState('');
  const [newAuthPhoneInput, setNewAuthPhoneInput] = useState('');
  const [bulkAuthEmailsInput, setBulkAuthEmailsInput] = useState('');
  const [bulkAuthPhonesInput, setBulkAuthPhonesInput] = useState('');

  const notify = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((c) => (c === msg ? '' : c));
    }, 3600);
  }, []);

  const refreshAuthStatus = useCallback(async (nextUser: User | null) => {
    setUser(nextUser);
    if (nextUser) {
      const allowed = await checkIsAdminUser(nextUser);
      setIsAdmin(allowed);
    } else {
      setIsAdmin(false);
    }
    setAuthReady(true);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      refreshAuthStatus(nextUser);
    });
    return () => unsub();
  }, [refreshAuthStatus]);

  const loadAdminData = useCallback(async () => {
    if (!user || !isAdmin) return;
    setLoading(true);
    setLoadError('');
    try {
      const sectionErrors: string[] = [];
      const [
        st,
        tk,
        ct,
        ncReqs,
        consultReqs,
        pm,
        tkt,
        actLogs,
        pubSettings,
        liveNotifRes,
        rewardsPopupRes,
        accessControlRes,
      ] = await Promise.all([
        adminFetchAllStudents(),
        adminFetchAllTasks(),
        adminFetchAllCertificates(),
        adminFetchNameCorrectionRequests().catch((err) => {
          sectionErrors.push(
            `Name Corrections: ${err instanceof Error ? err.message : 'Unable to load requests.'}`
          );
          return [] as CertificateNameCorrectionRequest[];
        }),
        adminFetchConsultationRequests().catch((err) => {
          sectionErrors.push(
            `Consultations: ${err instanceof Error ? err.message : 'Unable to load inquiries.'}`
          );
          return [] as ConsultationRequest[];
        }),
        adminFetchAllPayments(),
        adminFetchAllTickets(),
        adminFetchActivityLogs(),
        fetchPublicSettings(),
        adminFetchLiveNotificationSettings().catch(() => null),
        adminFetchRewardsPopupSettings().catch(() => null),
        adminFetchAccessControlSettings().catch(() => null),
      ]);
      setStudents(st);
      setTasks(tk);
      setCertificates(ct);
      setNameCorrectionRequests(ncReqs);
      setConsultations(consultReqs);
      setPayments(pm);
      setTickets(tkt);
      setLogs(actLogs);
      setSettingsForm({
        ...DEFAULT_PUBLIC_SETTINGS,
        ...pubSettings,
      });
      if (liveNotifRes) {
        setLiveNotifForm(liveNotifRes.settings);
        setLiveNotifPersistence(liveNotifRes.persistenceMode);
      }
      if (rewardsPopupRes) {
        setRewardsPopupForm(rewardsPopupRes.settings);
        setRewardsPopupPersistence(rewardsPopupRes.persistenceMode);
      }
      if (accessControlRes) {
        setAccessControlForm(accessControlRes.settings);
        setAccessControlEnvCounts(accessControlRes.envOverrides);
        setAccessControlPersistence(accessControlRes.persistenceMode);
      }
      if (sectionErrors.length > 0) {
        setLoadError(sectionErrors.join(' | '));
      }
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Failed to load Firestore admin records. Check security rules.'
      );
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (user && isAdmin) {
      loadAdminData();
    }
  }, [user, isAdmin, loadAdminData]);

  const filteredStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (domainFilter && s.internshipDomain !== domainFilter) return false;
      if (!q) return true;
      return [
        s.fullName,
        s.email,
        s.mobile,
        s.studentCode,
        s.college,
        s.internshipDomain,
      ].some((f) => String(f || '').toLowerCase().includes(q));
    });
  }, [students, studentQuery, domainFilter]);

  const filteredTasks = useMemo(() => {
    const q = taskQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (taskStatusFilter && t.status !== taskStatusFilter) return false;
      if (!q) return true;
      return [
        t.studentName,
        t.studentId,
        t.title,
        t.kind,
        t.internshipDomain,
        t.submittedLink,
      ].some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [tasks, taskStatusFilter, taskQuery]);

  const filteredCertificates = useMemo(() => {
    const q = certQuery.trim().toLowerCase();
    return certificates.filter((c) => {
      if (certDomainFilter && c.internshipDomain !== certDomainFilter) {
        return false;
      }
      if (!q) return true;
      return [c.certificateId, c.studentName, c.studentCode, c.internshipDomain].some(
        (v) => String(v || '').toLowerCase().includes(q)
      );
    });
  }, [certificates, certQuery, certDomainFilter]);

  const eligibleStudentsForCertificate = useMemo(() => {
    const issuedStudentIds = new Set(
      certificates
        .filter((c) => c.status === 'VERIFIED')
        .map((c) => c.studentId)
    );
    return students
      .filter((s) => {
        if (s.completionCertId || issuedStudentIds.has(s.studentId)) return false;
        if (certDomainFilter && s.internshipDomain !== certDomainFilter) return false;
        const stuTasks = tasks.filter((t) => t.studentId === s.studentId);
        const approvedCount = stuTasks.filter((t) => t.status === 'approved').length;
        return s.internshipStatus === 'completed' || approvedCount >= 5;
      })
      .map((s) => {
        const stuTasks = tasks.filter((t) => t.studentId === s.studentId);
        const approvedCount = stuTasks.filter((t) => t.status === 'approved').length;
        return {
          student: s,
          approvedCount,
          totalCount: stuTasks.length || 5,
          allTasksApproved: approvedCount >= 5,
        };
      });
  }, [students, tasks, certificates, certDomainFilter]);

  const filteredPayments = useMemo(() => {
    if (!paymentFilter) return payments;
    return payments.filter((p) => p.status === paymentFilter);
  }, [payments, paymentFilter]);

  const pendingNameCorrectionsCount = useMemo(
    () => nameCorrectionRequests.filter((r) => r.status === 'pending').length,
    [nameCorrectionRequests]
  );

  const filteredNameCorrections = useMemo(() => {
    const q = nameCorrectionQuery.trim().toLowerCase();
    return nameCorrectionRequests.filter((r) => {
      if (nameCorrectionFilter !== 'all' && r.status !== nameCorrectionFilter) {
        return false;
      }
      if (!q) return true;
      return [
        r.requestId,
        r.studentName,
        r.studentCode,
        r.studentEmail,
        r.previousName,
        r.requestedName,
        r.certificateId,
        r.reason,
      ].some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [nameCorrectionRequests, nameCorrectionFilter, nameCorrectionQuery]);

  const consultationStats = useMemo(() => {
    const total = consultations.length;
    const newCount = consultations.filter((c) => c.status === 'NEW').length;
    const inProgressCount = consultations.filter(
      (c) => c.status === 'IN_PROGRESS'
    ).length;
    const completedCount = consultations.filter(
      (c) => c.status === 'COMPLETED'
    ).length;
    return { total, newCount, inProgressCount, completedCount };
  }, [consultations]);

  const filteredConsultations = useMemo(() => {
    const q = consultationQuery.trim().toLowerCase();
    return consultations.filter((c) => {
      if (consultationFilter !== 'ALL' && c.status !== consultationFilter) {
        return false;
      }
      if (!q) return true;
      return [
        c.requestId,
        c.fullName,
        c.email,
        c.company,
        c.details,
        c.adminNotes,
        c.sourcePage,
      ].some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [consultations, consultationFilter, consultationQuery]);

  // 8 Overview KPIs
  const kpis = useMemo(() => {
    const totalStudents = students.length;
    const completedInternships = students.filter(
      (s) => s.internshipStatus === 'completed'
    ).length;
    const activeInterns = Math.max(0, totalStudents - completedInternships);
    const pendingTasks = tasks.filter(
      (t) =>
        t.status === 'not_submitted' ||
        t.status === 'submitted' ||
        t.status === 'rejected'
    ).length;
    const approvedTasks = tasks.filter((t) => t.status === 'approved').length;
    const certificateRequests = students.filter(
      (s) => s.certificatePreference === 'requested'
    ).length;
    const successfulPayments = payments.filter(
      (p) => p.status === 'paid'
    ).length;
    const totalRevenueInr = payments
      .filter((p) => p.status === 'paid')
      .reduce((acc, p) => acc + Number(p.amountInr || 0), 0);
    const pendingPayments = students.filter(
      (s) => s.internshipStatus === 'completed' && s.paymentStatus !== 'paid'
    ).length;

    return {
      totalStudents,
      activeInterns,
      completedInternships,
      pendingTasks,
      approvedTasks,
      certificateRequests,
      successfulPayments,
      totalRevenueInr,
      pendingPayments,
    };
  }, [students, tasks, payments]);

  const certBranding = {
    signatoryName: settingsForm.signatoryName,
    signatoryTitle: settingsForm.signatoryTitle,
    certificateSubtitle: settingsForm.certificateSubtitle,
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthInfo('');
    const normalized = emailInput.trim().toLowerCase();
    if (normalized !== CODEX_ENTERPRISE.adminEmail.toLowerCase()) {
      setAuthError(
        `Access is strictly restricted to ${CODEX_ENTERPRISE.adminEmail}.`
      );
      return;
    }
    setSigningIn(true);
    try {
      const loggedIn = await adminSignInWithEmail(
        emailInput.trim(),
        passwordInput
      );
      await refreshAuthStatus(loggedIn);
      setPasswordInput('');
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Invalid admin email or password in Firebase Authentication.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleForgotPassword = async () => {
    setAuthError('');
    setAuthInfo('');
    const normalized = emailInput.trim().toLowerCase();
    if (normalized !== CODEX_ENTERPRISE.adminEmail.toLowerCase()) {
      setAuthError(
        `Password reset only applies to ${CODEX_ENTERPRISE.adminEmail}.`
      );
      return;
    }
    try {
      await adminSendResetEmail(emailInput.trim());
      setAuthInfo(`Password reset link sent to ${emailInput.trim()}.`);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to send reset email.'
      );
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (settingsForm.domains.length === 0) {
      notify('Keep at least one active internship domain.');
      return;
    }
    setSavingSettings(true);
    try {
      await adminSaveWebsiteSettings({
        certificateFeeInr: Number(settingsForm.certificateFeeInr) || 100,
        domains: settingsForm.domains,
        companyPhone: settingsForm.companyPhone,
        companyEmail: settingsForm.companyEmail,
        companyAddress: settingsForm.companyAddress,
        companyWebsite: settingsForm.companyWebsite,
        signatoryName:
          settingsForm.signatoryName.trim() || CODEX_ENTERPRISE.signatory,
        signatoryTitle:
          settingsForm.signatoryTitle.trim() || CODEX_ENTERPRISE.signatoryTitle,
        certificateSubtitle:
          settingsForm.certificateSubtitle.trim() ||
          'TECHNOLOGY   |   TRAINING   |   CAREERS',
      });
      await loadAdminData();
      notify('Website & Branding settings saved to Cloud Firestore.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveLiveNotifSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (liveNotifForm.allowedDomains.length === 0) {
      notify('Select at least one internship domain for live registration notifications.');
      return;
    }
    setSavingLiveNotif(true);
    try {
      const saved = await adminSaveLiveNotificationSettings({
        enabled: liveNotifForm.enabled,
        allowApplicantNames: liveNotifForm.allowApplicantNames,
        allowedDomains: liveNotifForm.allowedDomains,
        frequencySeconds: liveNotifForm.frequencySeconds,
      });
      setLiveNotifForm(saved.settings);
      setLiveNotifPersistence(saved.persistenceMode);
      await loadAdminData();
      notify('Live registration notification settings updated.');
    } catch (err) {
      notify(
        err instanceof Error
          ? err.message
          : 'Could not save live notification settings.'
      );
    } finally {
      setSavingLiveNotif(false);
    }
  };

  const handleSaveRewardsPopupSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRewardsPopup(true);
    try {
      const saved = await adminSaveRewardsPopupSettings({
        enabled: rewardsPopupForm.enabled,
        eyebrow: rewardsPopupForm.eyebrow,
        heading: rewardsPopupForm.heading,
        subheading: rewardsPopupForm.subheading,
        cards: rewardsPopupForm.cards,
        bottomBanner: rewardsPopupForm.bottomBanner,
      });
      setRewardsPopupForm(saved.settings);
      setRewardsPopupPersistence(saved.persistenceMode);
      await loadAdminData();
      notify('Automatic promotional rewards popup settings updated.');
    } catch (err) {
      notify(
        err instanceof Error
          ? err.message
          : 'Could not save rewards popup settings.'
      );
    } finally {
      setSavingRewardsPopup(false);
    }
  };

  const handleSaveAccessControlSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAccessControl(true);
    try {
      const saved = await adminSaveAccessControlSettings({
        enabled: accessControlForm.enabled,
        requireCaptchaOnAuth: accessControlForm.requireCaptchaOnAuth,
        requireCaptchaOnVerify: accessControlForm.requireCaptchaOnVerify,
        authorizedEmails: accessControlForm.authorizedEmails,
        authorizedPhones: accessControlForm.authorizedPhones,
      });
      setAccessControlForm(saved.settings);
      setAccessControlPersistence(saved.persistenceMode);
      await loadAdminData();
      notify('Authorized access settings saved.');
    } catch (err) {
      notify(
        err instanceof Error
          ? err.message
          : 'Could not save access control settings.'
      );
    } finally {
      setSavingAccessControl(false);
    }
  };

  const handleAddAuthorizedEmail = () => {
    const clean = normalizeAuthorizedEmail(newAuthEmailInput);
    if (!clean) {
      notify('Enter a valid email address to authorize.');
      return;
    }
    setAccessControlForm((prev) => ({
      ...prev,
      authorizedEmails: prev.authorizedEmails.includes(clean)
        ? prev.authorizedEmails
        : [...prev.authorizedEmails, clean].slice(0, 500),
    }));
    setNewAuthEmailInput('');
  };

  const handleAddBulkAuthorizedEmails = () => {
    const parsed = parseBulkAuthorizedEmails(bulkAuthEmailsInput);
    if (parsed.valid.length === 0) {
      notify('No valid email addresses found in the pasted list.');
      return;
    }
    setAccessControlForm((prev) => ({
      ...prev,
      authorizedEmails: Array.from(
        new Set([...prev.authorizedEmails, ...parsed.valid])
      ).slice(0, 500),
    }));
    setBulkAuthEmailsInput('');
    notify(
      `Added ${parsed.valid.length} email(s)${
        parsed.invalid.length > 0 ? ` (${parsed.invalid.length} skipped)` : ''
      }. Click Save to apply.`
    );
  };

  const handleAddAuthorizedPhone = () => {
    const clean = normalizeAuthorizedPhone(newAuthPhoneInput);
    if (!clean) {
      notify('Enter a valid 10-digit mobile number (or E.164 format).');
      return;
    }
    setAccessControlForm((prev) => ({
      ...prev,
      authorizedPhones: prev.authorizedPhones.includes(clean)
        ? prev.authorizedPhones
        : [...prev.authorizedPhones, clean].slice(0, 500),
    }));
    setNewAuthPhoneInput('');
  };

  const handleAddBulkAuthorizedPhones = () => {
    const parsed = parseBulkAuthorizedPhones(bulkAuthPhonesInput);
    if (parsed.valid.length === 0) {
      notify('No valid mobile numbers found in the pasted list.');
      return;
    }
    setAccessControlForm((prev) => ({
      ...prev,
      authorizedPhones: Array.from(
        new Set([...prev.authorizedPhones, ...parsed.valid])
      ).slice(0, 500),
    }));
    setBulkAuthPhonesInput('');
    notify(
      `Added ${parsed.valid.length} number(s)${
        parsed.invalid.length > 0 ? ` (${parsed.invalid.length} skipped)` : ''
      }. Click Save to apply.`
    );
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0B0D19] text-white flex items-center justify-center gap-3 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-[#F472B6]" />
        <span>Verifying Firebase Administrator session...</span>
      </div>
    );
  }

  // Gate 1: Signed out -> Firebase Email/Password Admin Login Form
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0B0D19] via-[#1A1025] to-[#2E0B22] flex items-center justify-center p-5">
        <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full overflow-hidden shadow-2xl">
          <div className="bg-gradient-to-r from-[#0B0D19] via-[#2E0B22] to-[#9A144A] px-7 py-6 text-white border-b border-[#C2185B]/40">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.16em] text-[#FBCFE8] font-semibold mb-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              CODEX SOLUTIONS AND TECHNOLOGIES
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              Private Admin Console
            </h1>
            <p className="text-xs text-slate-200 mt-1">
              Firebase Email &amp; Password authentication locked to{' '}
              <span className="text-[#FBCFE8] font-mono">
                {CODEX_ENTERPRISE.adminEmail}
              </span>
            </p>
          </div>

          <form onSubmit={handleEmailLogin} className="p-7 space-y-4">
            {authError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}
            {authInfo && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
                {authInfo}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1.5">
                Administrator Email
              </label>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326] focus:outline-none focus:border-[#9A144A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1.5">
                Firebase Password
              </label>
              <input
                type="password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter your admin password"
                className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326] focus:outline-none focus:border-[#9A144A]"
              />
            </div>

            <button
              type="submit"
              disabled={signingIn}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] hover:opacity-95 text-white text-sm font-semibold disabled:opacity-60 transition-opacity cursor-pointer"
            >
              {signingIn ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
              {signingIn ? 'Authenticating...' : 'Unlock Admin Dashboard'}
            </button>

            <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0] text-xs">
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-[#9A144A] font-semibold hover:underline cursor-pointer inline-flex items-center gap-1"
              >
                <KeyRound className="w-3.5 h-3.5" />
                Reset Password
              </button>
              <a
                href="/"
                className="text-[#475569] hover:text-[#9A144A] inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Main Website
              </a>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // Gate 2: Signed in but either unverified email or wrong email
  if (!isAdmin) {
    const isTargetEmail =
      user.email?.toLowerCase() === CODEX_ENTERPRISE.adminEmail.toLowerCase();

    return (
      <div className="min-h-screen bg-[#0B0D19] flex items-center justify-center p-5">
        <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-8 text-center shadow-2xl space-y-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
            {isTargetEmail && !user.emailVerified ? (
              <MailCheck className="w-6 h-6" />
            ) : (
              <ShieldAlert className="w-6 h-6 text-rose-600" />
            )}
          </div>

          <h1 className="font-display text-xl font-bold text-[#0D1326]">
            {isTargetEmail && !user.emailVerified
              ? 'Email Verification Required'
              : 'Administrator Access Denied'}
          </h1>

          <p className="text-sm text-[#475569] leading-relaxed">
            Signed in as{' '}
            <strong className="text-[#0D1326]">{user.email}</strong>.
            {isTargetEmail && !user.emailVerified
              ? ' Firestore security rules require a verified email flag (email_verified == true) before granting administrator read/write access.'
              : ` Only verified ${CODEX_ENTERPRISE.adminEmail} accounts are permitted.`}
          </p>

          {authInfo && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">
              {authInfo}
            </div>
          )}

          {isTargetEmail && !user.emailVerified && (
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await adminSendVerification(user);
                    setAuthInfo(
                      `Verification email dispatched to ${user.email}.`
                    );
                  } catch (err) {
                    setAuthInfo(
                      err instanceof Error
                        ? err.message
                        : 'Could not send verification email.'
                    );
                  }
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-[#9A144A] text-white text-sm font-semibold hover:bg-[#C2185B] cursor-pointer"
              >
                Send Verification Email
              </button>
              <button
                type="button"
                disabled={verifyingReload}
                onClick={async () => {
                  setVerifyingReload(true);
                  try {
                    await user.reload();
                    await user.getIdToken(true);
                    await refreshAuthStatus(auth.currentUser);
                  } finally {
                    setVerifyingReload(false);
                  }
                }}
                className="w-full py-2.5 px-4 rounded-xl border border-[#F2C6D8] bg-[#FDF2F7] text-[#9A144A] text-sm font-semibold cursor-pointer"
              >
                {verifyingReload
                  ? 'Checking Verification...'
                  : 'I Verified My Email — Reload'}
              </button>
            </div>
          )}

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => signOutUser()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl border border-[#CBD5E1] text-sm font-semibold text-[#0D1326] hover:bg-[#FCE7F3] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
            <a
              href="/"
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#FDF2F7] border border-[#F2C6D8] text-sm font-semibold text-[#9A144A]"
            >
              Website
            </a>
          </div>
        </div>
      </div>
    );
  }

  const navTabs: Array<{
    id: AdminTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    {
      id: 'students',
      label: 'Student Management',
      icon: Users,
      badge: students.length,
    },
    {
      id: 'employees',
      label: 'Employee Management',
      icon: IdCard,
    },
    {
      id: 'tasks',
      label: 'Task Management',
      icon: ListChecks,
      badge: tasks.length,
    },
    {
      id: 'certificates',
      label: 'Certificate Management',
      icon: Award,
      badge: certificates.length,
    },
    {
      id: 'nameCorrections',
      label: 'Certificate Name Correction Requests',
      icon: FileEdit,
      badge: pendingNameCorrectionsCount,
    },
    {
      id: 'consultations',
      label: 'Consultation & Business Inquiries',
      icon: MessageSquare,
      badge: consultationStats.newCount || consultations.length,
    },
    {
      id: 'payments',
      label: 'Payment Management',
      icon: CreditCard,
      badge: payments.length,
    },
    { id: 'settings', label: 'Settings & Branding', icon: Settings },
    { id: 'logs', label: 'Activity Log', icon: Activity, badge: logs.length },
  ];

  const activeNavLabel =
    navTabs.find((n) => n.id === tab)?.label || 'Admin Console';

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white text-[#0D1326] border-r border-[#E2E8F0]">
      <div className="px-5 h-16 flex items-center justify-between border-b border-[#E2E8F0]">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#C2185B] to-[#9A144A] text-white font-display font-extrabold text-sm flex items-center justify-center shadow-xs">
            C
          </span>
          <div>
            <div className="font-display font-extrabold text-[14px] leading-tight text-[#0D1326]">
              CODEX ADMIN
            </div>
            <div className="text-[10px] font-mono text-[#9A144A] font-semibold truncate max-w-[140px]">
              {user.email}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#475569] hover:bg-[#FCE7F3]"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
        {navTabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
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
                  : 'text-[#475569] hover:bg-[#FCE7F3] hover:text-[#9A144A]'
              }`}
            >
              <span className="flex items-center gap-3 truncate">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badge === 'number' && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-mono tabular-nums ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-[#FCE7F3] text-[#9A144A]'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#E2E8F0] space-y-1.5">
        <a
          href="/"
          className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#475569] hover:bg-[#FCE7F3] hover:text-[#9A144A] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Public Website
        </a>
        <button
          type="button"
          onClick={() => signOutUser()}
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
        {/* Top Admin Header */}
        <header className="bg-white border-b border-[#E2E8F0] h-16 px-5 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open admin sidebar"
              className="lg:hidden p-2 rounded-lg border border-[#E2E8F0] text-[#0D1326]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div>
              <h1 className="font-display text-lg sm:text-xl font-bold text-[#0D1326]">
                {activeNavLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={loadAdminData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FCE7F3] border border-[#F2C6D8] text-xs font-semibold text-[#9A144A] hover:bg-[#F9E4EE] cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
              />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => signOutUser()}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#475569] hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-6 space-y-6">
          {loadError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
              {loadError}
            </div>
          )}

          {/* TAB 1: OVERVIEW (All 8 Required KPIs) */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
                  <div className="text-xs font-mono text-[#64748B]">
                    Total Registered Students
                  </div>
                  <div className="font-mono text-3xl font-bold text-[#0D1326] mt-1 tabular-nums">
                    {kpis.totalStudents}
                  </div>
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
                  <div className="text-xs font-mono text-[#64748B]">
                    Active Interns
                  </div>
                  <div className="font-mono text-3xl font-bold text-[#9A144A] mt-1 tabular-nums">
                    {kpis.activeInterns}
                  </div>
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
                  <div className="text-xs font-mono text-[#64748B]">
                    Completed Internships
                  </div>
                  <div className="font-mono text-3xl font-bold text-emerald-700 mt-1 tabular-nums">
                    {kpis.completedInternships}
                  </div>
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
                  <div className="text-xs font-mono text-[#64748B]">
                    Pending Task Submissions
                  </div>
                  <div className="font-mono text-3xl font-bold text-amber-700 mt-1 tabular-nums">
                    {kpis.pendingTasks}
                  </div>
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
                  <div className="text-xs font-mono text-[#64748B]">
                    Approved Task Submissions
                  </div>
                  <div className="font-mono text-3xl font-bold text-emerald-700 mt-1 tabular-nums">
                    {kpis.approvedTasks}
                  </div>
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
                  <div className="text-xs font-mono text-[#64748B]">
                    Certificate Requests
                  </div>
                  <div className="font-mono text-3xl font-bold text-[#9A144A] mt-1 tabular-nums">
                    {kpis.certificateRequests}
                  </div>
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
                  <div className="text-xs font-mono text-[#64748B]">
                    Successful Certificate Payments
                  </div>
                  <div className="font-mono text-3xl font-bold text-emerald-700 mt-1 tabular-nums">
                    {kpis.successfulPayments}
                  </div>
                  <div className="text-[11px] font-mono text-[#64748B] mt-0.5 tabular-nums">
                    Total verified: ₹{kpis.totalRevenueInr}
                  </div>
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
                  <div className="text-xs font-mono text-[#64748B]">
                    Pending Certificate Payments
                  </div>
                  <div className="font-mono text-3xl font-bold text-[#0D1326] mt-1 tabular-nums">
                    {kpis.pendingPayments}
                  </div>
                </div>
              </div>

              {pendingNameCorrectionsCount > 0 && (
                <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/90 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-300 text-amber-900 flex items-center justify-center shrink-0">
                      <FileEdit className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-bold text-sm text-[#0D1326]">
                        {pendingNameCorrectionsCount} Pending Certificate Name Correction Request{pendingNameCorrectionsCount === 1 ? '' : 's'}
                      </div>
                      <div className="text-xs text-amber-900">
                        Manual administrator approval is required before any student certificate name or verification record updates.
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNameCorrectionFilter('pending');
                      setTab('nameCorrections');
                    }}
                    className="px-4 py-2 rounded-xl bg-[#9A144A] hover:bg-[#7E103C] text-white text-xs font-bold cursor-pointer shadow-xs"
                  >
                    Review Name Correction Requests →
                  </button>
                </div>
              )}

              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-[#0D1326]">
                    Recent Registrations
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab('students')}
                    className="text-xs font-semibold text-[#9A144A] hover:underline cursor-pointer"
                  >
                    Open Student Management →
                  </button>
                </div>
                {students.length === 0 ? (
                  <p className="text-sm text-[#64748B]">
                    No registered students yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs font-mono uppercase text-[#64748B] border-b border-[#E2E8F0]">
                        <tr>
                          <th className="py-2.5 pr-4">Student</th>
                          <th className="py-2.5 pr-4">Domain</th>
                          <th className="py-2.5 pr-4">Internship</th>
                          <th className="py-2.5 pr-4">Cert Pref</th>
                          <th className="py-2.5">Payment</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]">
                        {students.slice(0, 8).map((s) => (
                          <tr key={s.studentId}>
                            <td className="py-3 pr-4">
                              <div className="font-semibold text-[#0D1326]">
                                {s.fullName}
                              </div>
                              <div className="text-xs text-[#64748B]">
                                {s.email} · {s.mobile}
                              </div>
                            </td>
                            <td className="py-3 pr-4">{s.internshipDomain}</td>
                            <td className="py-3 pr-4 text-xs font-semibold uppercase">
                              {s.internshipStatus || 'active'}
                            </td>
                            <td className="py-3 pr-4 text-xs font-mono">
                              {s.certificatePreference || 'undecided'}
                            </td>
                            <td className="py-3 uppercase text-xs font-semibold">
                              {s.paymentStatus}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Support Tickets Desk */}
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-[#9A144A]" />
                  <h2 className="text-lg font-bold text-[#0D1326]">
                    Student Support Tickets
                  </h2>
                </div>
                {tickets.length === 0 ? (
                  <p className="text-sm text-[#64748B]">
                    No support tickets submitted.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {tickets.map((tkt) => (
                      <div
                        key={tkt.ticketId}
                        className="rounded-xl border border-[#E2E8F0] p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-xs font-mono text-[#64748B]">
                              {tkt.studentName} ({tkt.studentEmail})
                            </div>
                            <div className="font-bold text-[#0D1326]">
                              {tkt.subject}
                            </div>
                          </div>
                          <span className="text-xs font-mono uppercase px-2.5 py-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC]">
                            {tkt.status}
                          </span>
                        </div>
                        <p className="text-sm text-[#475569]">{tkt.message}</p>
                        <div className="flex flex-col sm:flex-row gap-2.5">
                          <input
                            type="text"
                            value={replyDrafts[tkt.ticketId] ?? tkt.adminReply}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [tkt.ticketId]: e.target.value,
                              }))
                            }
                            placeholder="Write reply to student..."
                            className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:outline-none focus:border-[#9A144A]"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const reply =
                                  replyDrafts[tkt.ticketId] ?? tkt.adminReply;
                                await adminRespondToTicket(
                                  tkt.ticketId,
                                  'resolved',
                                  reply
                                );
                                await loadAdminData();
                                notify('Support ticket resolved.');
                              } catch (err) {
                                notify(
                                  err instanceof Error
                                    ? err.message
                                    : 'Could not resolve support ticket.'
                                );
                              }
                            }}
                            className="px-4 py-2 rounded-lg bg-[#9A144A] text-white text-xs font-semibold hover:bg-[#C2185B] cursor-pointer"
                          >
                            Reply &amp; Resolve
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: STUDENT MANAGEMENT */}
          {tab === 'students' && (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-[#0D1326]">
                    Student Directory &amp; Account Controls
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Search students, inspect submitted links &amp; completion progress, manage internship completion state, and activate/deactivate accounts.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={studentQuery}
                      onChange={(e) => setStudentQuery(e.target.value)}
                      placeholder="Search name, email, mobile, code"
                      className="rounded-lg border border-[#CBD5E1] pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-[#9A144A]"
                    />
                  </div>
                  <select
                    value={domainFilter}
                    onChange={(e) => setDomainFilter(e.target.value)}
                    className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white"
                  >
                    <option value="">All Domains</option>
                    {settingsForm.domains.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {filteredStudents.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  No matching students found.
                </p>
              ) : (
                <div className="space-y-4">
                  {filteredStudents.map((s) => {
                    const stuTasks = tasks.filter(
                      (t) => t.studentId === s.studentId
                    );
                    const approvedCount = stuTasks.filter(
                      (t) => t.status === 'approved'
                    ).length;
                    const submittedTasks = stuTasks.filter((t) =>
                      Boolean(t.submittedLink || t.repositoryUrl)
                    );
                    const isInactive = s.accountStatus === 'inactive';
                    const isCompleted = s.internshipStatus === 'completed';

                    return (
                      <div
                        key={s.studentId}
                        className="rounded-xl border border-[#E2E8F0] p-4 sm:p-5 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-base text-[#0D1326]">
                                {s.fullName}
                              </span>
                              <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#FCE7F3] text-[#9A144A]">
                                {s.studentCode}
                              </span>
                              <span
                                className={`text-[11px] font-mono uppercase px-2 py-0.5 rounded-full font-semibold ${
                                  isInactive
                                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                }`}
                              >
                                {s.accountStatus || 'active'}
                              </span>
                            </div>
                            <div className="text-xs text-[#475569] mt-0.5">
                              {s.email} · {s.mobile} · {s.college} ({s.degree})
                            </div>
                            <div className="text-[11px] text-[#64748B] mt-0.5">
                              Registered: {formatTs(s.createdAt)} · Preference:{' '}
                              <span className="font-mono font-semibold text-[#0D1326]">
                                {s.certificatePreference || 'undecided'}
                              </span>
                            </div>
                            {s.registrationDetails && (
                              <div className="text-xs text-[#64748B] mt-1">
                                Details: {s.registrationDetails}
                              </div>
                            )}
                          </div>
                          <div className="text-right text-xs space-y-1.5">
                            <div className="font-semibold text-[#0D1326]">
                              {s.internshipDomain}
                            </div>
                            <div className="text-[#64748B] font-mono">
                              {s.internshipStartDate} → {s.internshipEndDate}
                            </div>
                            <div className="flex flex-wrap justify-end gap-1.5">
                              <span className="px-2 py-0.5 rounded bg-[#FDF2F7] border border-[#F2C6D8] text-[#9A144A] font-semibold uppercase">
                                Tasks: {approvedCount}/{stuTasks.length || 5}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-[#0D1326] font-semibold uppercase">
                                Internship: {s.internshipStatus || 'active'}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-[#0D1326] font-semibold uppercase">
                                Pay: {s.paymentStatus}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Admin Account & Completion Controls */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0]">
                          <div className="text-[11px] font-mono text-[#64748B]">
                            Student ID: {s.studentId}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={busyId === `${s.studentId}_status`}
                              onClick={async () => {
                                setBusyId(`${s.studentId}_status`);
                                try {
                                  const next = isCompleted
                                    ? 'active'
                                    : 'completed';
                                  await adminSetStudentInternshipStatus(
                                    s.studentId,
                                    next,
                                    approvedCount >= 5
                                  );
                                  await loadAdminData();
                                  notify(
                                    `Internship status updated to ${next}.`
                                  );
                                } catch (err) {
                                  notify(
                                    err instanceof Error
                                      ? err.message
                                      : 'Could not update internship status.'
                                  );
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="px-3 py-1.5 rounded-lg border border-[#F2C6D8] bg-[#FDF2F7] text-[#9A144A] text-xs font-semibold hover:bg-[#F9E4EE] cursor-pointer"
                            >
                              {isCompleted
                                ? 'Reopen Internship (Active)'
                                : 'Mark Internship Completed'}
                            </button>
                            <button
                              type="button"
                              disabled={busyId === s.studentId}
                              onClick={async () => {
                                setBusyId(s.studentId);
                                try {
                                  const next = isInactive
                                    ? 'active'
                                    : 'inactive';
                                  await adminSetStudentAccountStatus(
                                    s.studentId,
                                    next
                                  );
                                  await loadAdminData();
                                  notify(`Student account marked ${next}.`);
                                } catch (err) {
                                  notify(
                                    err instanceof Error
                                      ? err.message
                                      : 'Could not update student account status.'
                                  );
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                                isInactive
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                  : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                              }`}
                            >
                              {isInactive
                                ? 'Activate Account'
                                : 'Deactivate Account'}
                            </button>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-[#E2E8F0]">
                          <div className="text-[11px] font-mono uppercase text-[#64748B] font-semibold mb-2">
                            Submitted Task Links ({submittedTasks.length} /{' '}
                            {stuTasks.length})
                          </div>
                          {submittedTasks.length === 0 ? (
                            <span className="text-xs text-[#64748B]">
                              No tasks submitted yet.
                            </span>
                          ) : (
                            <div className="grid sm:grid-cols-2 gap-2">
                              {submittedTasks.map((t) => {
                                const rawLink =
                                  t.submittedLink || t.repositoryUrl;
                                const href = safeExternalHref(rawLink);
                                return (
                                  <div
                                    key={t.submissionId}
                                    className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2 text-xs flex items-center justify-between gap-2"
                                  >
                                    <div className="min-w-0">
                                      <div className="font-semibold text-[#0D1326] truncate">
                                        {t.kind}: {t.title} ({t.status})
                                      </div>
                                      <div className="text-[11px] text-[#64748B] font-mono truncate">
                                        {rawLink}
                                      </div>
                                    </div>
                                    {href && (
                                      <a
                                        href={href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-[#9A144A] hover:text-[#C2185B] shrink-0"
                                        aria-label="Open submitted link"
                                      >
                                        <ExternalLink className="w-3.5 h-3.5" />
                                      </a>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: TASK MANAGEMENT */}
          {tab === 'tasks' && (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-[#0D1326]">
                    Task Submissions &amp; Automatic Approval Audit
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Review all submitted links, submission timestamps, automatic-approval flags, and apply administrator overrides if needed.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={taskQuery}
                      onChange={(e) => setTaskQuery(e.target.value)}
                      placeholder="Search student, task, or link"
                      className="rounded-lg border border-[#CBD5E1] pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-[#9A144A]"
                    />
                  </div>
                  <select
                    value={taskStatusFilter}
                    onChange={(e) => setTaskStatusFilter(e.target.value)}
                    className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white"
                  >
                    <option value="">All Statuses</option>
                    <option value="approved">Approved</option>
                    <option value="submitted">Pending Review (Submitted)</option>
                    <option value="not_submitted">Pending / Not Submitted</option>
                    <option value="rejected">Update Needed (Rejected)</option>
                  </select>
                </div>
              </div>

              {filteredTasks.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  No task records matched your filters.
                </p>
              ) : (
                <div className="space-y-3">
                  {filteredTasks.slice(0, 120).map((t) => {
                    const link = t.submittedLink || t.repositoryUrl;
                    const href = safeExternalHref(link);
                    const feedbackVal =
                      taskFeedbackDrafts[t.submissionId] ?? t.adminFeedback;
                    const updateTask = async (nextStatus: TaskStatus) => {
                      setBusyId(t.submissionId);
                      try {
                        await adminUpdateTaskReview(
                          t.submissionId,
                          t.studentId,
                          nextStatus,
                          feedbackVal ||
                            (nextStatus === 'approved'
                              ? 'Approved by administrator.'
                              : 'Please submit an updated link.')
                        );
                        await loadAdminData();
                        notify(`Task marked ${nextStatus}.`);
                      } catch (err) {
                        notify(
                          err instanceof Error
                            ? err.message
                            : 'Could not update task review status.'
                        );
                      } finally {
                        setBusyId(null);
                      }
                    };

                    return (
                      <div
                        key={t.submissionId}
                        className="rounded-xl border border-[#E2E8F0] p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#64748B]">
                              <span className="font-bold text-[#0D1326]">
                                {t.studentName}
                              </span>
                              <span>· ID: {t.studentId}</span>
                              <span>· {t.internshipDomain}</span>
                            </div>
                            <div className="font-bold text-sm text-[#0D1326] mt-0.5">
                              {t.kind}: {t.title}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-[#FDF2F7] border border-[#F2C6D8] text-[11px] font-mono text-[#9A144A]">
                              {t.approvalMode}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-semibold uppercase ${
                                t.status === 'approved'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : t.status === 'rejected'
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                  : 'bg-slate-100 text-slate-700 border border-slate-200'
                              }`}
                            >
                              {t.status}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
                          <div className="font-mono truncate max-w-xl">
                            Link: {link || 'Not submitted yet'}
                          </div>
                          {href && (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#9A144A] font-semibold underline"
                            >
                              Open Link <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-[#64748B]">
                          Submitted: {formatTs(t.submittedAt)}
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2 pt-1">
                          <input
                            type="text"
                            value={feedbackVal}
                            onChange={(e) =>
                              setTaskFeedbackDrafts((prev) => ({
                                ...prev,
                                [t.submissionId]: e.target.value,
                              }))
                            }
                            placeholder="Optional admin feedback..."
                            className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-xs focus:outline-none focus:border-[#9A144A]"
                          />
                          <button
                            type="button"
                            disabled={busyId === t.submissionId}
                            onClick={() => updateTask('approved')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={busyId === t.submissionId}
                            onClick={() => updateTask('rejected')}
                            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            Request Update
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: CERTIFICATE MANAGEMENT */}
          {tab === 'certificates' && (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-[#0D1326]">
                    Issued Certificate Registry
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Search issued QR-verified certificates, inspect download counts, download A4 PDFs, reissue certificates, or revoke/restore credential validity.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={certQuery}
                      onChange={(e) => setCertQuery(e.target.value)}
                      placeholder="Search Certificate ID or Student"
                      className="rounded-lg border border-[#CBD5E1] pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-[#9A144A]"
                    />
                  </div>
                  <select
                    value={certDomainFilter}
                    onChange={(e) => setCertDomainFilter(e.target.value)}
                    className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white"
                  >
                    <option value="">All Domains</option>
                    {settingsForm.domains.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {pendingNameCorrectionsCount > 0 && (
                <div className="rounded-xl border border-amber-300 bg-amber-50/80 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-amber-950">
                    {pendingNameCorrectionsCount} student certificate name correction request{pendingNameCorrectionsCount === 1 ? '' : 's'} awaiting review.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setNameCorrectionFilter('pending');
                      setTab('nameCorrections');
                    }}
                    className="font-bold text-[#9A144A] hover:underline cursor-pointer"
                  >
                    Open Name Correction Requests →
                  </button>
                </div>
              )}

              {/* Eligible Completed Students Ready for Direct Issuance */}
              <div className="rounded-xl border border-[#F2C6D8] bg-[#FDF2F7] p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#0D1326]">
                      Eligible Students Ready for Certificate Issuance ({eligibleStudentsForCertificate.length})
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      Review completed interns, preview their exact certificate before issuing, generate a unique sequential ID (<span className="font-mono">CODEX-INT-2026-XXXXX</span>), or reject eligibility.
                    </p>
                  </div>
                </div>

                {eligibleStudentsForCertificate.length === 0 ? (
                  <p className="text-xs text-[#64748B]">
                    No completed students are currently awaiting certificate issuance.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {eligibleStudentsForCertificate.map(
                      ({ student: s, approvedCount, totalCount, allTasksApproved }) => (
                        <div
                          key={s.studentId}
                          className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-sm text-[#0D1326]">
                                {s.fullName}
                              </span>
                              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#FCE7F3] text-[#9A144A]">
                                {s.studentCode}
                              </span>
                              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Tasks {approvedCount}/{totalCount}
                              </span>
                            </div>
                            <div className="text-xs text-[#64748B] mt-0.5">
                              {s.internshipDomain} · {s.college} · {s.internshipStartDate} → {s.internshipEndDate}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewModalData({
                                  mode: 'draft',
                                  student: s,
                                  allTasksApproved,
                                })
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-slate-50 text-xs font-semibold text-[#0D1326] cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Preview
                            </button>
                            <button
                              type="button"
                              disabled={
                                busyId === `issue_${s.studentId}` ||
                                !allTasksApproved
                              }
                              onClick={async () => {
                                setBusyId(`issue_${s.studentId}`);
                                try {
                                  const created =
                                    await adminIssueCertificateForStudent(
                                      s,
                                      allTasksApproved
                                    );
                                  await loadAdminData();
                                  notify(
                                    `Issued certificate ${created.certificateId} to ${s.fullName}.`
                                  );
                                } catch (err) {
                                  notify(
                                    err instanceof Error
                                      ? err.message
                                      : 'Could not issue certificate.'
                                  );
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#9A144A] hover:bg-[#C2185B] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                            >
                              {busyId === `issue_${s.studentId}` ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Award className="w-3.5 h-3.5 text-[#E2BE5B]" />
                              )}
                              Issue Certificate
                            </button>
                            <button
                              type="button"
                              disabled={busyId === `reject_${s.studentId}`}
                              onClick={async () => {
                                setBusyId(`reject_${s.studentId}`);
                                try {
                                  await adminSetStudentInternshipStatus(
                                    s.studentId,
                                    'active',
                                    allTasksApproved
                                  );
                                  await loadAdminData();
                                  notify(
                                    `Certificate eligibility rejected; ${s.fullName} returned to active internship status.`
                                  );
                                } catch (err) {
                                  notify(
                                    err instanceof Error
                                      ? err.message
                                      : 'Could not update internship status.'
                                  );
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>

              {filteredCertificates.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  No certificates issued yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs font-mono uppercase text-[#64748B] border-b border-[#E2E8F0]">
                      <tr>
                        <th className="py-2.5 pr-4">Certificate ID</th>
                        <th className="py-2.5 pr-4">Student</th>
                        <th className="py-2.5 pr-4">Issue &amp; Stats</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {filteredCertificates.map((c) => {
                        const displayId = formatCertificateIdDisplay(
                          c.certificateId
                        );
                        const matchedStudent = students.find(
                          (s) => s.studentId === c.studentId
                        );
                        const isPaidCert = /^pay_[A-Za-z0-9]{10,40}$/.test(
                          String(c.paymentId || '').trim()
                        );
                        const isLinkedToStudent =
                          Boolean(matchedStudent) &&
                          matchedStudent!.completionCertId === c.certificateId &&
                          matchedStudent!.certificateStatus === 'Issued' &&
                          (!isPaidCert || matchedStudent!.paymentStatus === 'paid');
                        const canSyncToStudent =
                          c.status === 'VERIFIED' &&
                          Boolean(matchedStudent) &&
                          !isLinkedToStudent;
                        return (
                          <tr key={c.certificateId}>
                            <td className="py-3 pr-4 font-mono text-xs font-bold text-[#0D1326] tabular-nums">
                              {displayId}
                            </td>
                            <td className="py-3 pr-4">
                              <div className="font-semibold text-[#0D1326]">
                                {c.studentName}
                              </div>
                              <div className="text-xs text-[#64748B]">
                                {c.internshipDomain} · {c.studentCode}
                              </div>
                              {canSyncToStudent && (
                                <div className="mt-1 inline-flex items-center gap-1 rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                  Not linked to student dashboard
                                </div>
                              )}
                              {Array.isArray(c.nameHistory) && c.nameHistory.length > 0 && (
                                <div className="text-[11px] font-mono text-[#9A144A] mt-0.5">
                                  Updated from &ldquo;{c.nameHistory[c.nameHistory.length - 1].previousName}&rdquo; ({c.nameHistory.length} edit{c.nameHistory.length > 1 ? 's' : ''})
                                </div>
                              )}
                            </td>
                            <td className="py-3 pr-4 text-xs font-mono text-[#475569] tabular-nums">
                              <div>Issued: {c.issueDate}</div>
                              <div className="text-[11px] text-[#64748B]">
                                Downloads: {c.downloadCount || 0} · Reissues:{' '}
                                {c.reissueCount || 0}
                              </div>
                              {isPaidCert && (
                                <div className="text-[10px] text-emerald-700">
                                  Paid · {String(c.paymentId).slice(0, 18)}
                                </div>
                              )}
                            </td>
                            <td className="py-3 pr-4">
                              <span
                                className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                                  c.status === 'VERIFIED'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                                }`}
                              >
                                {c.status === 'VERIFIED' ? 'VALID' : 'REVOKED'}
                              </span>
                            </td>
                            <td className="py-3">
                              <div className="flex flex-wrap items-center gap-2">
                                {canSyncToStudent && matchedStudent && (
                                  <button
                                    type="button"
                                    disabled={busyId === `sync_${c.certificateId}`}
                                    onClick={async () => {
                                      setBusyId(`sync_${c.certificateId}`);
                                      try {
                                        await adminLinkExistingCertificateToStudent(
                                          c,
                                          matchedStudent
                                        );
                                        await loadAdminData();
                                        notify(
                                          `Linked ${displayId} to ${matchedStudent.fullName}${isPaidCert ? ' and unlocked paid certificate & LOR' : ''}.`
                                        );
                                      } catch (err) {
                                        notify(
                                          err instanceof Error
                                            ? err.message
                                            : 'Could not link certificate to student.'
                                        );
                                      } finally {
                                        setBusyId(null);
                                      }
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                                  >
                                    {busyId === `sync_${c.certificateId}` ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                    )}
                                    Sync to Student
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewModalData({
                                      mode: 'issued',
                                      certificate: c,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-slate-50 text-xs font-semibold text-[#0D1326] cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  Preview
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await downloadFromCertificateRecord(
                                      c,
                                      certBranding
                                    );
                                    notify(`Downloaded ${displayId}.pdf`);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#9A144A] text-white text-xs font-semibold hover:bg-[#C2185B] cursor-pointer"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  PDF
                                </button>
                                <a
                                  href={`/verify-certificate?id=${encodeURIComponent(displayId)}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#0D1326] text-xs font-semibold hover:bg-slate-100"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  Verify
                                </a>
                                <button
                                  type="button"
                                  disabled={busyId === `${c.certificateId}_reissue`}
                                  onClick={async () => {
                                    setBusyId(`${c.certificateId}_reissue`);
                                    try {
                                      await adminReissueCertificate(c);
                                      await loadAdminData();
                                      notify(
                                        `Certificate ${displayId} reissued.`
                                      );
                                    } catch (err) {
                                      notify(
                                        err instanceof Error
                                          ? err.message
                                          : 'Could not reissue certificate.'
                                      );
                                    } finally {
                                      setBusyId(null);
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#F2C6D8] bg-[#FDF2F7] text-[#9A144A] text-xs font-semibold hover:bg-[#F9E4EE] cursor-pointer"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  Reissue
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === c.certificateId}
                                  onClick={async () => {
                                    setBusyId(c.certificateId);
                                    try {
                                      const next =
                                        c.status === 'VERIFIED'
                                          ? 'REVOKED'
                                          : 'VERIFIED';
                                      await adminSetCertificateRecordStatus(
                                        c.certificateId,
                                        next
                                      );
                                      await loadAdminData();
                                      notify(`Certificate marked ${next}.`);
                                    } catch (err) {
                                      notify(
                                        err instanceof Error
                                          ? err.message
                                          : 'Could not update certificate status.'
                                      );
                                    } finally {
                                      setBusyId(null);
                                    }
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0D1326] hover:bg-[#F8FAFC] cursor-pointer"
                                >
                                  {c.status === 'VERIFIED' ? 'Revoke' : 'Restore'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 4B: CERTIFICATE NAME CORRECTION REQUESTS */}
          {tab === 'nameCorrections' && (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-[#0D1326]">
                    Certificate Name Correction Requests
                  </h2>
                  <p className="text-xs text-[#64748B] max-w-2xl mt-0.5">
                    Review student requests to fix their certificate display name. Approving updates the verified certificate name (preserving Certificate ID and version history), Recommendation Letter, and student record; rejecting retains the original name and shares your note.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={nameCorrectionQuery}
                      onChange={(e) => setNameCorrectionQuery(e.target.value)}
                      placeholder="Search student, ID, old/new name"
                      className="rounded-lg border border-[#CBD5E1] pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-[#9A144A]"
                    />
                  </div>
                  <select
                    value={nameCorrectionFilter}
                    onChange={(e) =>
                      setNameCorrectionFilter(
                        e.target.value as 'pending' | 'all' | 'approved' | 'rejected'
                      )
                    }
                    className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white"
                  >
                    <option value="pending">
                      Pending Review ({pendingNameCorrectionsCount})
                    </option>
                    <option value="all">
                      All Requests ({nameCorrectionRequests.length})
                    </option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>

              {filteredNameCorrections.length === 0 ? (
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center text-sm text-[#64748B]">
                  No certificate name correction requests match this filter.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredNameCorrections.map((req) => {
                    const matchedStudent = students.find(
                      (s) => s.studentId === req.studentId
                    );
                    const matchedCert = certificates.find(
                      (c) =>
                        c.certificateId === req.certificateId ||
                        c.studentId === req.studentId
                    );
                    const noteDraft = nameCorrectionNoteDrafts[req.requestId] ?? '';
                    const isBusy = busyId === `ncr_${req.requestId}`;

                    const handleDecision = async (decision: 'approved' | 'rejected') => {
                      if (decision === 'rejected' && noteDraft.trim().length < 3) {
                        notify(
                          'Please enter an explanation note (at least 3 characters) before rejecting a request.'
                        );
                        return;
                      }
                      setBusyId(`ncr_${req.requestId}`);
                      try {
                        await adminReviewNameCorrectionRequest({
                          requestId: req.requestId,
                          decision,
                          adminNote: noteDraft,
                        });
                        await loadAdminData();
                        notify(
                          decision === 'approved'
                            ? `Approved name update to "${req.requestedName}" and synced verified credential records.`
                            : `Rejected name correction request ${req.requestId}; original name retained.`
                        );
                      } catch (err) {
                        notify(
                          err instanceof Error
                            ? err.message
                            : 'Failed to process certificate name correction review.'
                        );
                      } finally {
                        setBusyId(null);
                      }
                    };

                    return (
                      <div
                        key={req.requestId}
                        className={`rounded-xl border p-4 sm:p-5 space-y-3 ${
                          req.status === 'pending'
                            ? 'border-amber-300 bg-amber-50/30'
                            : 'border-[#E2E8F0] bg-white'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-sm text-[#0D1326]">
                                {matchedStudent?.fullName || req.studentName}
                              </span>
                              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#FCE7F3] text-[#9A144A]">
                                {req.studentCode}
                              </span>
                              <span className="font-mono text-[11px] text-[#64748B]">
                                #{req.requestId}
                              </span>
                            </div>
                            <div className="text-xs text-[#475569]">
                              {req.studentEmail} · {req.internshipDomain}
                              {req.certificateId
                                ? ` · Cert ID: ${formatCertificateIdDisplay(req.certificateId)}`
                                : matchedCert
                                ? ` · Cert ID: ${formatCertificateIdDisplay(matchedCert.certificateId)}`
                                : ' · Pre-issuance profile correction'}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${
                                req.status === 'approved'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : req.status === 'rejected'
                                  ? 'bg-rose-50 text-rose-800 border-rose-200'
                                  : 'bg-amber-100 text-amber-900 border-amber-300'
                              }`}
                            >
                              {req.status === 'approved' && <CheckCircle2 className="w-3.5 h-3.5" />}
                              {req.status === 'rejected' && <XCircle className="w-3.5 h-3.5" />}
                              {req.status === 'pending' && <Clock className="w-3.5 h-3.5" />}
                              {req.status === 'pending'
                                ? 'Pending Review'
                                : req.status === 'approved'
                                ? 'Approved'
                                : 'Rejected'}
                            </span>
                            <span className="text-[11px] font-mono text-[#64748B]">
                              Submitted: {formatTs(req.submittedAt)}
                            </span>
                          </div>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-3 text-xs">
                          <div className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5">
                            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                              Original / Previous Certificate Name
                            </div>
                            <div className="mt-0.5 font-bold text-[#0D1326]">
                              {req.previousName}
                            </div>
                          </div>
                          <div className="rounded-lg border border-[#D4A024]/70 bg-[#FDF8EC] px-3.5 py-2.5">
                            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9B7421]">
                              Requested Corrected Name
                            </div>
                            <div className="mt-0.5 font-extrabold text-[#9A144A]">
                              {req.requestedName}
                            </div>
                          </div>
                        </div>

                        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#334155]">
                          <strong className="text-[#0D1326]">Student Reason:</strong>{' '}
                          {req.reason}
                        </div>

                        {req.status === 'pending' ? (
                          <div className="pt-1 flex flex-col md:flex-row gap-2.5">
                            <input
                              type="text"
                              maxLength={600}
                              value={noteDraft}
                              onChange={(e) =>
                                setNameCorrectionNoteDrafts((prev) => ({
                                  ...prev,
                                  [req.requestId]: e.target.value,
                                }))
                              }
                              placeholder="Admin note (required for rejection explanation, optional for approval)..."
                              className="flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#9A144A]"
                            />
                            <div className="flex flex-wrap gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDecision('approved')}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                              >
                                {isBusy ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                )}
                                Approve &amp; Regenerate
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDecision('rejected')}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Reject
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#475569]">
                            <div>
                              <strong>Admin Note:</strong> {req.adminNote || '—'}
                            </div>
                            <div className="font-mono text-[11px] text-[#64748B]">
                              Reviewed by {req.reviewedBy || 'Admin'} · {formatTs(req.reviewedAt)}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 4C: CONSULTATION & BUSINESS INQUIRIES */}
          {tab === 'consultations' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
                  <div className="text-xs font-mono text-[#64748B]">
                    Total Inquiries
                  </div>
                  <div className="font-mono text-3xl font-bold text-[#0D1326] mt-1 tabular-nums">
                    {consultationStats.total}
                  </div>
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
                  <div className="text-xs font-mono text-[#64748B]">
                    New Inquiries
                  </div>
                  <div className="font-mono text-3xl font-bold text-[#9A144A] mt-1 tabular-nums">
                    {consultationStats.newCount}
                  </div>
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
                  <div className="text-xs font-mono text-[#64748B]">
                    In-Progress Inquiries
                  </div>
                  <div className="font-mono text-3xl font-bold text-amber-700 mt-1 tabular-nums">
                    {consultationStats.inProgressCount}
                  </div>
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
                  <div className="text-xs font-mono text-[#64748B]">
                    Completed Inquiries
                  </div>
                  <div className="font-mono text-3xl font-bold text-emerald-700 mt-1 tabular-nums">
                    {consultationStats.completedCount}
                  </div>
                </div>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-[#0D1326]">
                      Consultation &amp; Business Inquiries
                    </h2>
                    <p className="text-xs text-[#64748B] max-w-2xl mt-0.5">
                      Live customer inquiries submitted via the homepage Schedule a Consultation form and Contact Us page, synced from Cloud Firestore (<code className="font-mono">consultation_requests</code>).
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={consultationQuery}
                        onChange={(e) => setConsultationQuery(e.target.value)}
                        placeholder="Search ID, name, email, company..."
                        className="rounded-lg border border-[#CBD5E1] pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-[#9A144A]"
                      />
                    </div>
                    <select
                      value={consultationFilter}
                      onChange={(e) =>
                        setConsultationFilter(
                          e.target.value as 'ALL' | ConsultationStatus
                        )
                      }
                      className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white"
                    >
                      <option value="ALL">
                        All Statuses ({consultationStats.total})
                      </option>
                      <option value="NEW">
                        New ({consultationStats.newCount})
                      </option>
                      <option value="IN_PROGRESS">
                        In Progress ({consultationStats.inProgressCount})
                      </option>
                      <option value="COMPLETED">
                        Completed ({consultationStats.completedCount})
                      </option>
                    </select>
                  </div>
                </div>

                {filteredConsultations.length === 0 ? (
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center text-sm text-[#64748B]">
                    No consultation inquiries match the selected search or status filter.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs font-mono uppercase text-[#64748B] border-b border-[#E2E8F0]">
                        <tr>
                          <th className="py-2.5 pr-4">Request ID</th>
                          <th className="py-2.5 pr-4">Name</th>
                          <th className="py-2.5 pr-4">Email</th>
                          <th className="py-2.5 pr-4">Company</th>
                          <th className="py-2.5 pr-4">Project Details</th>
                          <th className="py-2.5 pr-4">Submitted At</th>
                          <th className="py-2.5 pr-4">Status</th>
                          <th className="py-2.5">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]">
                        {filteredConsultations.map((item) => {
                          const isBusy = busyId === `con_${item.requestId}`;
                          const statusLabel =
                            item.status === 'IN_PROGRESS'
                              ? 'In Progress'
                              : item.status === 'COMPLETED'
                              ? 'Completed'
                              : 'New';
                          const statusClass =
                            item.status === 'COMPLETED'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : item.status === 'IN_PROGRESS'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-rose-50 text-[#9A144A] border-rose-200';

                          const handleQuickStatus = async (
                            nextStatus: ConsultationStatus
                          ) => {
                            setBusyId(`con_${item.requestId}`);
                            try {
                              await adminUpdateConsultationRequest({
                                requestId: item.requestId,
                                status: nextStatus,
                                adminNotes: item.adminNotes || '',
                              });
                              await loadAdminData();
                              notify(
                                `Updated inquiry ${item.requestId} to ${
                                  nextStatus === 'IN_PROGRESS'
                                    ? 'In Progress'
                                    : nextStatus === 'COMPLETED'
                                    ? 'Completed'
                                    : 'New'
                                }.`
                              );
                            } catch (err) {
                              notify(
                                err instanceof Error
                                  ? err.message
                                  : 'Failed to update consultation status.'
                              );
                            } finally {
                              setBusyId(null);
                            }
                          };

                          return (
                            <tr key={item.requestId} className="align-top">
                              <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#9A144A] whitespace-nowrap">
                                {item.requestId}
                              </td>
                              <td className="py-3 pr-4 font-semibold text-[#0D1326] whitespace-nowrap">
                                {item.fullName}
                              </td>
                              <td className="py-3 pr-4 text-xs text-[#475569]">
                                <a
                                  href={`mailto:${item.email}`}
                                  className="hover:text-[#9A144A] underline decoration-dotted"
                                >
                                  {item.email}
                                </a>
                              </td>
                              <td className="py-3 pr-4 text-xs text-[#475569]">
                                {item.company || '—'}
                              </td>
                              <td className="py-3 pr-4 text-xs text-[#334155] max-w-[260px]">
                                <div className="line-clamp-2">
                                  {item.details || 'No project details supplied.'}
                                </div>
                                {item.adminNotes && (
                                  <div className="mt-1 text-[11px] text-[#9A144A] font-medium line-clamp-1">
                                    Note: {item.adminNotes}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 pr-4 text-xs font-mono text-[#64748B] whitespace-nowrap">
                                {formatTs(item.submittedAt)}
                              </td>
                              <td className="py-3 pr-4 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusClass}`}
                                >
                                  {statusLabel}
                                </span>
                              </td>
                              <td className="py-3 whitespace-nowrap">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedConsultation(item);
                                      setConsultationNotesDraft(
                                        item.adminNotes || ''
                                      );
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#F2C6D8] bg-[#FDF2F7] text-[#9A144A] text-xs font-semibold hover:bg-[#FCE7F3] cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    View
                                  </button>
                                  {item.status !== 'IN_PROGRESS' && (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() =>
                                        handleQuickStatus('IN_PROGRESS')
                                      }
                                      className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                                    >
                                      Mark In Progress
                                    </button>
                                  )}
                                  {item.status !== 'COMPLETED' && (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() =>
                                        handleQuickStatus('COMPLETED')
                                      }
                                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                                    >
                                      Mark Completed
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() =>
                                      setConfirmDeleteConsultation(item)
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:opacity-50 text-xs font-semibold cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    Delete
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: PAYMENT MANAGEMENT */}
          {tab === 'payments' && (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-[#0D1326]">
                    Razorpay Payment Ledger &amp; Certificate Unlock Status
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Server-verified Razorpay orders, payment signatures, verification timestamps, and certificate unlock statuses.
                  </p>
                </div>
                <select
                  value={paymentFilter}
                  onChange={(e) => setPaymentFilter(e.target.value)}
                  className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white"
                >
                  <option value="">All Payment Statuses</option>
                  <option value="paid">Paid &amp; Verified</option>
                  <option value="created">Pending (Order Created)</option>
                  <option value="failed">Failed / Cancelled</option>
                </select>
              </div>

              {filteredPayments.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  No payment transactions yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs font-mono uppercase text-[#64748B] border-b border-[#E2E8F0]">
                      <tr>
                        <th className="py-2.5 pr-4">Student Name &amp; ID</th>
                        <th className="py-2.5 pr-4">Payment Status</th>
                        <th className="py-2.5 pr-4">Razorpay Order / Payment ID</th>
                        <th className="py-2.5 pr-4">Amount Paid</th>
                        <th className="py-2.5 pr-4">Verified Date</th>
                        <th className="py-2.5 pr-4">Certificate ID</th>
                        <th className="py-2.5">Unlock Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {filteredPayments.map((p) => {
                        const matchedStudent = students.find(
                          (s) => s.studentId === p.studentId
                        );
                        const displayStatus =
                          p.status === 'paid'
                            ? 'paid'
                            : p.status === 'failed'
                            ? 'failed'
                            : 'pending';
                        const isUnlocked =
                          p.status === 'paid' ||
                          p.certificateUnlocked === true ||
                          matchedStudent?.certificateUnlocked === true ||
                          matchedStudent?.paymentStatus === 'paid' ||
                          Boolean(p.certificateId);
                        const certIdDisplay =
                          p.certificateId || matchedStudent?.completionCertId || '';

                        return (
                          <tr key={p.paymentId}>
                            <td className="py-3 pr-4">
                              <div className="font-semibold text-[#0D1326]">
                                {p.studentName}
                              </div>
                              <div className="text-xs font-mono text-[#64748B]">
                                {p.studentCode || matchedStudent?.studentCode || p.studentId}
                              </div>
                              <div className="text-[11px] text-[#64748B]">
                                {p.studentEmail}
                              </div>
                            </td>
                            <td className="py-3 pr-4">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${
                                  displayStatus === 'paid'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : displayStatus === 'failed'
                                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                                }`}
                              >
                                {displayStatus}
                              </span>
                              {p.failureReason && (
                                <div className="text-[11px] text-rose-700 mt-1 max-w-xs">
                                  {p.failureReason}
                                </div>
                              )}
                            </td>
                            <td className="py-3 pr-4 font-mono text-xs">
                              <div className="font-bold text-[#0D1326]">
                                Order: {p.razorpayOrderId}
                              </div>
                              <div className="text-[#64748B]">
                                Pay: {p.razorpayPaymentId || '—'}
                              </div>
                            </td>
                            <td className="py-3 pr-4 font-mono font-bold tabular-nums">
                              ₹{p.amountInr} {p.currency}
                            </td>
                            <td className="py-3 pr-4 text-xs text-[#475569] font-mono">
                              {formatTs(
                                p.verifiedAt || matchedStudent?.paymentVerifiedAt || p.updatedAt
                              )}
                            </td>
                            <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#0D1326]">
                              {certIdDisplay
                                ? formatCertificateIdDisplay(certIdDisplay)
                                : '—'}
                            </td>
                            <td className="py-3">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                  isUnlocked
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : 'bg-slate-100 text-slate-700 border border-slate-200'
                                }`}
                              >
                                {isUnlocked ? (
                                  <>
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                    Unlocked
                                  </>
                                ) : (
                                  <>
                                    <Lock className="w-3.5 h-3.5 text-slate-500" />
                                    Locked
                                  </>
                                )}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 6: SETTINGS & BRANDING */}
          {tab === 'settings' && (
            <>
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 max-w-3xl">
              <h2 className="text-lg font-bold text-[#0D1326] mb-1">
                Website, Fee &amp; Certificate Branding Settings
              </h2>
              <p className="text-xs text-[#64748B] mb-6">
                Changes saved here update{' '}
                <code className="font-mono">settings/public</code> in Cloud Firestore immediately, including the certificate processing fee used by Razorpay and the signatory printed on issued A4 certificates.
              </p>

              <form onSubmit={handleSaveSettings} className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#0D1326] mb-1.5">
                      Certificate Processing Fee (INR ₹)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50000}
                      required
                      value={settingsForm.certificateFeeInr}
                      onChange={(e) =>
                        setSettingsForm((p) => ({
                          ...p,
                          certificateFeeInr: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm font-mono text-[#0D1326]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0D1326] mb-1.5">
                      Company Phone
                    </label>
                    <input
                      type="text"
                      required
                      value={settingsForm.companyPhone}
                      onChange={(e) =>
                        setSettingsForm((p) => ({
                          ...p,
                          companyPhone: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#0D1326] mb-1.5">
                      Company Contact Email
                    </label>
                    <input
                      type="email"
                      required
                      value={settingsForm.companyEmail}
                      onChange={(e) =>
                        setSettingsForm((p) => ({
                          ...p,
                          companyEmail: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0D1326] mb-1.5">
                      Company Website
                    </label>
                    <input
                      type="text"
                      required
                      value={settingsForm.companyWebsite}
                      onChange={(e) =>
                        setSettingsForm((p) => ({
                          ...p,
                          companyWebsite: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0D1326] mb-1.5">
                    Registered Address
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsForm.companyAddress}
                    onChange={(e) =>
                      setSettingsForm((p) => ({
                        ...p,
                        companyAddress: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
                  />
                </div>

                <div className="pt-2 border-t border-[#E2E8F0] grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#0D1326] mb-1.5">
                      Authorized Signatory Name
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={settingsForm.signatoryName}
                      onChange={(e) =>
                        setSettingsForm((p) => ({
                          ...p,
                          signatoryName: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0D1326] mb-1.5">
                      Signatory Title
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={settingsForm.signatoryTitle}
                      onChange={(e) =>
                        setSettingsForm((p) => ({
                          ...p,
                          signatoryTitle: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0D1326] mb-1.5">
                    Certificate Header Subtitle
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={settingsForm.certificateSubtitle}
                    onChange={(e) =>
                      setSettingsForm((p) => ({
                        ...p,
                        certificateSubtitle: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm font-mono text-[#0D1326]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0D1326] mb-2">
                    Active Internship Domains ({settingsForm.domains.length})
                  </label>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {settingsForm.domains.map((dom) => (
                      <span
                        key={dom}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FDF2F7] border border-[#F2C6D8] text-xs font-semibold text-[#9A144A]"
                      >
                        <span>{dom}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setSettingsForm((p) => ({
                              ...p,
                              domains: p.domains.filter((x) => x !== dom),
                            }))
                          }
                          aria-label={`Remove ${dom}`}
                          className="text-rose-600 hover:text-rose-800 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newDomainInput}
                      onChange={(e) => setNewDomainInput(e.target.value)}
                      placeholder="Add a new internship domain (e.g. Cloud & DevOps)"
                      className="flex-1 rounded-xl border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0D1326]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const clean = newDomainInput.trim();
                        if (!clean) return;
                        if (!settingsForm.domains.includes(clean)) {
                          setSettingsForm((p) => ({
                            ...p,
                            domains: [...p.domains, clean],
                          }));
                        }
                        setNewDomainInput('');
                      }}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#FCE7F3] border border-[#F2C6D8] text-xs font-bold text-[#9A144A] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Domain
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] hover:opacity-95 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {savingSettings && (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  )}
                  Save Website &amp; Branding Settings
                </button>
              </form>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 max-w-3xl mt-6">
              <div className="flex items-start justify-between gap-4 mb-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1A1025] to-[#2E0B22] text-[#EBA816] flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#0D1326]">
                      Live Registration Notification Popup
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      Controls the bottom-left live social-proof popup powered strictly by verified recent entries in{' '}
                      <code className="font-mono">internshipStudents</code>. No PII is ever exposed.
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                    liveNotifForm.enabled
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}
                >
                  {liveNotifForm.enabled ? 'ACTIVE' : 'PAUSED'}
                </span>
              </div>

              <form onSubmit={handleSaveLiveNotifSettings} className="space-y-5 mt-5">
                <div className="grid sm:grid-cols-2 gap-4">
                  <label className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={liveNotifForm.enabled}
                      onChange={(e) =>
                        setLiveNotifForm((p) => ({
                          ...p,
                          enabled: e.target.checked,
                        }))
                      }
                      className="mt-1 h-4 w-4 accent-[#9A144A]"
                    />
                    <div>
                      <div className="text-sm font-semibold text-[#0D1326]">
                        Enable Live Registration Popup
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        Display verified recent registration alerts on public pages (hidden during login, modals, portal, and checkout).
                      </p>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={liveNotifForm.allowApplicantNames}
                      onChange={(e) =>
                        setLiveNotifForm((p) => ({
                          ...p,
                          allowApplicantNames: e.target.checked,
                        }))
                      }
                      className="mt-1 h-4 w-4 accent-[#9A144A]"
                    />
                    <div>
                      <div className="text-sm font-semibold text-[#0D1326]">
                        Permit Applicant First Names
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        When off (recommended), displays anonymous copy (&ldquo;A student registered recently&rdquo;). When on, shows only first name for consented records.
                      </p>
                    </div>
                  </label>
                </div>

                <div className="grid sm:grid-cols-2 gap-4 items-end">
                  <div>
                    <label
                      htmlFor="live-notif-frequency"
                      className="block text-xs font-semibold text-[#0D1326] mb-1.5"
                    >
                      Display Frequency Interval
                    </label>
                    <select
                      id="live-notif-frequency"
                      value={liveNotifForm.frequencySeconds}
                      onChange={(e) =>
                        setLiveNotifForm((p) => ({
                          ...p,
                          frequencySeconds: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0D1326]"
                    >
                      <option value={12}>Every 12 seconds</option>
                      <option value={18}>Every 18 seconds (Recommended)</option>
                      <option value={25}>Every 25 seconds</option>
                      <option value={40}>Every 40 seconds</option>
                      <option value={60}>Every 60 seconds</option>
                    </select>
                  </div>
                  <div className="text-xs text-[#64748B]">
                    Storage mode:{' '}
                    <span className="font-mono font-semibold text-[#0D1326]">
                      {liveNotifPersistence === 'firestore'
                        ? 'settings/live_notifications (Firestore)'
                        : 'Session memory (configure Service Account for Firestore sync)'}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-[#0D1326] mb-2">
                    Eligible Internship Domains ({liveNotifForm.allowedDomains.length})
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {Array.from(
                      new Set([...settingsForm.domains, ...INTERNSHIP_DOMAINS])
                    ).map((dom) => {
                      const checked = liveNotifForm.allowedDomains.includes(dom);
                      return (
                        <label
                          key={dom}
                          className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                            checked
                              ? 'bg-[#FDF2F7] border-[#9A144A]/35 text-[#9A144A]'
                              : 'bg-white border-[#E2E8F0] text-[#475569]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const isChecked = e.target.checked;
                              setLiveNotifForm((p) => {
                                const next = isChecked
                                  ? Array.from(new Set([...p.allowedDomains, dom]))
                                  : p.allowedDomains.filter((d) => d !== dom);
                                return { ...p, allowedDomains: next };
                              });
                            }}
                            className="h-3.5 w-3.5 accent-[#9A144A]"
                          />
                          <span>{dom}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingLiveNotif}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#9A144A] hover:bg-[#C2185B] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {savingLiveNotif && (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  )}
                  Save Live Notification Settings
                </button>
              </form>
            </div>

            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 max-w-3xl mt-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1A1025] to-[#2E0B22] text-amber-300 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#0D1326]">
                      Automatic Promotional Rewards Popup
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      Automatically displayed once per visitor session on public Codex Skills pages. Toggle visibility or customize promotional copy below.
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                    rewardsPopupForm.enabled
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}
                >
                  {rewardsPopupForm.enabled ? 'ACTIVE' : 'PAUSED'}
                </span>
              </div>

              <form onSubmit={handleSaveRewardsPopupSettings} className="space-y-5 mt-5">
                <div className="grid sm:grid-cols-2 gap-4 items-center">
                  <label className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rewardsPopupForm.enabled}
                      onChange={(e) =>
                        setRewardsPopupForm((p) => ({
                          ...p,
                          enabled: e.target.checked,
                        }))
                      }
                      className="mt-1 h-4 w-4 accent-[#9A144A]"
                    />
                    <div>
                      <div className="text-sm font-semibold text-[#0D1326]">
                        Enable Automatic Rewards Popup
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        Shows automatically once per browser session after initial page load. Closing prevents re-opening during the same session.
                      </p>
                    </div>
                  </label>

                  <div className="text-xs text-[#64748B]">
                    Storage mode:{' '}
                    <span className="font-mono font-semibold text-[#0D1326]">
                      {rewardsPopupPersistence === 'firestore'
                        ? 'settings/rewards_popup (Firestore)'
                        : 'Session memory (configure Service Account for Firestore sync)'}
                    </span>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="rewards-popup-eyebrow"
                      className="block text-xs font-semibold text-[#0D1326] mb-1.5"
                    >
                      Small Heading
                    </label>
                    <input
                      id="rewards-popup-eyebrow"
                      type="text"
                      maxLength={80}
                      value={rewardsPopupForm.eyebrow}
                      onChange={(e) =>
                        setRewardsPopupForm((p) => ({
                          ...p,
                          eyebrow: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0D1326]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="rewards-popup-heading"
                      className="block text-xs font-semibold text-[#0D1326] mb-1.5"
                    >
                      Main Heading
                    </label>
                    <input
                      id="rewards-popup-heading"
                      type="text"
                      maxLength={100}
                      value={rewardsPopupForm.heading}
                      onChange={(e) =>
                        setRewardsPopupForm((p) => ({
                          ...p,
                          heading: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0D1326]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="rewards-popup-subheading"
                    className="block text-xs font-semibold text-[#0D1326] mb-1.5"
                  >
                    Supporting Text
                  </label>
                  <input
                    id="rewards-popup-subheading"
                    type="text"
                    maxLength={180}
                    value={rewardsPopupForm.subheading}
                    onChange={(e) =>
                      setRewardsPopupForm((p) => ({
                        ...p,
                        subheading: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0D1326]"
                  />
                </div>

                <div className="space-y-3">
                  <div className="text-xs font-semibold text-[#0D1326]">
                    Reward Cards (3 Featured Highlights)
                  </div>
                  <div className="grid gap-3">
                    {rewardsPopupForm.cards.map((card, idx) => (
                      <div
                        key={card.key}
                        className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 grid sm:grid-cols-2 gap-3"
                      >
                        <div>
                          <label
                            htmlFor={`rewards-card-title-${idx}`}
                            className="block text-[11px] font-semibold text-[#475569] mb-1"
                          >
                            Card {idx + 1} Title
                          </label>
                          <input
                            id={`rewards-card-title-${idx}`}
                            type="text"
                            maxLength={80}
                            value={card.title}
                            onChange={(e) => {
                              const nextVal = e.target.value;
                              setRewardsPopupForm((p) => {
                                const nextCards = p.cards.map((item, i) =>
                                  i === idx ? { ...item, title: nextVal } : item
                                ) as RewardsPopupSettings['cards'];
                                return { ...p, cards: nextCards };
                              });
                            }}
                            className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0D1326]"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`rewards-card-desc-${idx}`}
                            className="block text-[11px] font-semibold text-[#475569] mb-1"
                          >
                            Card {idx + 1} Description
                          </label>
                          <input
                            id={`rewards-card-desc-${idx}`}
                            type="text"
                            maxLength={240}
                            value={card.description}
                            onChange={(e) => {
                              const nextVal = e.target.value;
                              setRewardsPopupForm((p) => {
                                const nextCards = p.cards.map((item, i) =>
                                  i === idx
                                    ? { ...item, description: nextVal }
                                    : item
                                ) as RewardsPopupSettings['cards'];
                                return { ...p, cards: nextCards };
                              });
                            }}
                            className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0D1326]"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="rewards-popup-banner"
                    className="block text-xs font-semibold text-[#0D1326] mb-1.5"
                  >
                    Bottom Banner Text
                  </label>
                  <input
                    id="rewards-popup-banner"
                    type="text"
                    maxLength={120}
                    value={rewardsPopupForm.bottomBanner}
                    onChange={(e) =>
                      setRewardsPopupForm((p) => ({
                        ...p,
                        bottomBanner: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0D1326]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={savingRewardsPopup}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#9A144A] hover:bg-[#C2185B] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                  >
                    {savingRewardsPopup && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                    Save Rewards Popup Settings
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setRewardsPopupForm((prev) => ({
                        ...cloneDefaultRewardsPopupSettings(),
                        enabled: prev.enabled,
                      }))
                    }
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#334155] text-sm font-semibold cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Reset Defaults
                  </button>
                </div>
              </form>
            </div>

            {/* AUTHORIZED EMAILS & MOBILE NUMBERS */}
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 max-w-3xl mt-6">
              <div className="flex items-start justify-between gap-4 mb-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#9A144A] text-white flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#0D1326]">
                      Authorized Emails &amp; Mobile Numbers
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      Stored privately in{' '}
                      <code className="font-mono">settings/access_control</code>{' '}
                      (admin-only). Never exposed publicly. Admin sign-in ({CODEX_ENTERPRISE.adminEmail}) is always unaffected.
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                    accessControlForm.enabled
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}
                >
                  {accessControlForm.enabled ? 'RESTRICTED' : 'OPEN'}
                </span>
              </div>

              <form onSubmit={handleSaveAccessControlSettings} className="space-y-5 mt-5">
                <div className="grid gap-3">
                  <label className="flex items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={accessControlForm.enabled}
                      onChange={(e) =>
                        setAccessControlForm((p) => ({
                          ...p,
                          enabled: e.target.checked,
                        }))
                      }
                      className="mt-0.5 h-4 w-4 accent-[#9A144A]"
                    />
                    <div>
                      <div className="text-xs font-bold text-[#0D1326]">
                        Allow Authorized Only
                      </div>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        Only listed emails &amp; numbers can sign in or register.
                      </p>
                    </div>
                  </label>
                </div>

                {accessControlForm.enabled &&
                  accessControlForm.authorizedEmails.length === 0 &&
                  accessControlForm.authorizedPhones.length === 0 &&
                  accessControlEnvCounts.emailsCount === 0 &&
                  accessControlEnvCounts.phonesCount === 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                      <span>
                        Restricted mode is ON with no authorized emails or numbers configured yet. Student login and registration are currently blocked until you add entries below and save.
                      </span>
                    </div>
                  )}

                {/* Authorized Emails Manager */}
                <div className="rounded-xl border border-[#E2E8F0] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#0D1326]">
                      Authorized Email Addresses ({accessControlForm.authorizedEmails.length})
                    </h3>
                    {accessControlEnvCounts.emailsCount > 0 && (
                      <span className="text-[11px] font-mono text-[#9A144A]">
                        +{accessControlEnvCounts.emailsCount} via env
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={newAuthEmailInput}
                      onChange={(e) => setNewAuthEmailInput(e.target.value)}
                      placeholder="authorized@example.com"
                      className="flex-1 rounded-xl border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0D1326]"
                    />
                    <button
                      type="button"
                      onClick={handleAddAuthorizedEmail}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#FCE7F3] border border-[#F2C6D8] text-xs font-bold text-[#9A144A] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Email
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto">
                    {accessControlForm.authorizedEmails.map((em) => (
                      <span
                        key={em}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FDF2F7] border border-[#F2C6D8] text-xs font-mono text-[#0D1326]"
                      >
                        <span>{em}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setAccessControlForm((p) => ({
                              ...p,
                              authorizedEmails: p.authorizedEmails.filter(
                                (x) => x !== em
                              ),
                            }))
                          }
                          aria-label={`Remove ${em}`}
                          className="text-rose-600 hover:text-rose-800 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="pt-1 flex flex-col sm:flex-row gap-2">
                    <textarea
                      rows={2}
                      value={bulkAuthEmailsInput}
                      onChange={(e) => setBulkAuthEmailsInput(e.target.value)}
                      placeholder="Bulk paste emails separated by commas or new lines..."
                      className="flex-1 rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs font-mono text-[#0D1326]"
                    />
                    <button
                      type="button"
                      onClick={handleAddBulkAuthorizedEmails}
                      className="px-3.5 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#9A144A] shrink-0 cursor-pointer"
                    >
                      Add Bulk
                    </button>
                  </div>
                </div>

                {/* Authorized Mobile Numbers Manager */}
                <div className="rounded-xl border border-[#E2E8F0] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#0D1326]">
                      Authorized Mobile Numbers ({accessControlForm.authorizedPhones.length})
                    </h3>
                    {accessControlEnvCounts.phonesCount > 0 && (
                      <span className="text-[11px] font-mono text-[#9A144A]">
                        +{accessControlEnvCounts.phonesCount} via env
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="tel"
                      value={newAuthPhoneInput}
                      onChange={(e) => setNewAuthPhoneInput(e.target.value)}
                      placeholder="+91 98765 43210 or 9876543210"
                      className="flex-1 rounded-xl border border-[#CBD5E1] px-3.5 py-2 text-sm font-mono text-[#0D1326]"
                    />
                    <button
                      type="button"
                      onClick={handleAddAuthorizedPhone}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#FCE7F3] border border-[#F2C6D8] text-xs font-bold text-[#9A144A] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Number
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto">
                    {accessControlForm.authorizedPhones.map((ph) => (
                      <span
                        key={ph}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FDF2F7] border border-[#F2C6D8] text-xs font-mono text-[#0D1326]"
                      >
                        <span>{ph}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setAccessControlForm((p) => ({
                              ...p,
                              authorizedPhones: p.authorizedPhones.filter(
                                (x) => x !== ph
                              ),
                            }))
                          }
                          aria-label={`Remove ${ph}`}
                          className="text-rose-600 hover:text-rose-800 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="pt-1 flex flex-col sm:flex-row gap-2">
                    <textarea
                      rows={2}
                      value={bulkAuthPhonesInput}
                      onChange={(e) => setBulkAuthPhonesInput(e.target.value)}
                      placeholder="Bulk paste phone numbers separated by commas or new lines..."
                      className="flex-1 rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs font-mono text-[#0D1326]"
                    />
                    <button
                      type="button"
                      onClick={handleAddBulkAuthorizedPhones}
                      className="px-3.5 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#9A144A] shrink-0 cursor-pointer"
                    >
                      Add Bulk
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="submit"
                    disabled={savingAccessControl}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] hover:opacity-95 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                  >
                    {savingAccessControl && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                    Save Authorized Access Settings
                  </button>
                  <span className="text-[11px] text-[#64748B] font-mono">
                    Storage:{' '}
                    {accessControlPersistence === 'firestore'
                      ? 'settings/access_control'
                      : 'Session memory'}
                  </span>
                </div>
              </form>
            </div>
          </>
          )}

          {/* TAB: EMPLOYEE MANAGEMENT & ID CARDS */}
          {tab === 'employees' && (
            <AdminEmployeeManagement onNotify={notify} />
          )}

          {/* TAB 7: IMMUTABLE ACTIVITY LOG */}
          {tab === 'logs' && (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-[#0D1326]">
                  Administrator Activity Audit Log
                </h2>
                <p className="text-xs text-[#64748B]">
                  Append-only audit trail recorded in <code className="font-mono">adminActivityLogs</code> for every administrative change.
                </p>
              </div>
              {logs.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  No administrator actions logged yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {logs.map((entry) => (
                    <div
                      key={entry.logId}
                      className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-[#9A144A] text-white font-mono text-[10px] font-bold">
                            {entry.action}
                          </span>
                          <span className="font-mono text-[#0D1326] font-semibold">
                            {entry.targetType}: {entry.targetId}
                          </span>
                        </div>
                        <div className="text-[#475569] mt-1">
                          {entry.details}
                        </div>
                      </div>
                      <div className="sm:text-right font-mono text-[11px] text-[#64748B] shrink-0">
                        <div>{entry.adminEmail}</div>
                        <div>{formatTs(entry.createdAt)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {previewModalData && (
        <div
          className="fixed inset-0 z-50 bg-[#0B0D19]/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Certificate Preview Modal"
        >
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl max-w-4xl w-full p-5 sm:p-6 space-y-4 my-auto">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0D1326]">
                  {previewModalData.mode === 'draft'
                    ? 'Pre-Issuance Certificate Preview'
                    : 'Issued Certificate Preview'}
                </h3>
                <p className="text-xs text-[#64748B]">
                  {previewModalData.mode === 'draft'
                    ? 'Verify student details, domain wording, dates, and branding before issuing a unique Firestore certificate ID.'
                    : `Certificate ID: ${formatCertificateIdDisplay(
                        previewModalData.certificate?.certificateId
                      )}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewModalData(null)}
                className="p-2 rounded-lg border border-[#E2E8F0] hover:bg-slate-50 text-[#475569] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {previewModalData.mode === 'draft' && previewModalData.student ? (
              <CertificatePreview
                studentName={previewModalData.student.fullName}
                studentCode={previewModalData.student.studentCode}
                internshipDomain={previewModalData.student.internshipDomain}
                startDate={previewModalData.student.internshipStartDate}
                endDate={previewModalData.student.internshipEndDate}
                certificateId="CODEX-INT-2026-PREVIEW"
                college={previewModalData.student.college}
                isPreviewDraft
              />
            ) : previewModalData.certificate ? (
              <CertificatePreview
                studentName={previewModalData.certificate.studentName}
                studentCode={previewModalData.certificate.studentCode}
                internshipDomain={previewModalData.certificate.internshipDomain}
                startDate={previewModalData.certificate.startDate}
                endDate={previewModalData.certificate.endDate}
                issueDate={previewModalData.certificate.issueDate}
                certificateId={previewModalData.certificate.certificateId}
                college={previewModalData.certificate.college}
              />
            ) : null}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setPreviewModalData(null)}
                className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#475569] hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
              {previewModalData.mode === 'draft' && previewModalData.student ? (
                <button
                  type="button"
                  disabled={
                    busyId === `issue_${previewModalData.student.studentId}` ||
                    !previewModalData.allTasksApproved
                  }
                  onClick={async () => {
                    const s = previewModalData.student!;
                    setBusyId(`issue_${s.studentId}`);
                    try {
                      const created = await adminIssueCertificateForStudent(
                        s,
                        Boolean(previewModalData.allTasksApproved)
                      );
                      await loadAdminData();
                      setPreviewModalData({
                        mode: 'issued',
                        certificate: created,
                      });
                      notify(
                        `Issued certificate ${created.certificateId} to ${s.fullName}.`
                      );
                    } catch (err) {
                      notify(
                        err instanceof Error
                          ? err.message
                          : 'Could not issue certificate.'
                      );
                    } finally {
                      setBusyId(null);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#9A144A] hover:bg-[#C2185B] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                >
                  <Award className="w-3.5 h-3.5 text-[#E2BE5B]" />
                  Confirm &amp; Issue Certificate
                </button>
              ) : previewModalData.certificate ? (
                <>
                  <a
                    href={`/verify-certificate?id=${encodeURIComponent(
                      formatCertificateIdDisplay(
                        previewModalData.certificate.certificateId
                      )
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-slate-50 text-xs font-semibold text-[#0D1326]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open Verification Page
                  </a>
                  <button
                    type="button"
                    onClick={async () => {
                      await downloadFromCertificateRecord(
                        previewModalData.certificate!,
                        certBranding
                      );
                      notify('Certificate PDF downloaded.');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#9A144A] hover:bg-[#C2185B] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download A4 PDF
                  </button>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {selectedConsultation && (
        <div
          className="fixed inset-0 z-50 bg-[#0B0D19]/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Consultation Inquiry Details"
        >
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl max-w-2xl w-full p-6 space-y-5 my-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-mono font-semibold text-[#9A144A]">
                  {selectedConsultation.requestId}
                </div>
                <h3 className="font-display text-lg font-bold text-[#0D1326] mt-0.5">
                  {selectedConsultation.fullName}
                </h3>
                <p className="text-xs text-[#64748B]">
                  {selectedConsultation.email}
                  {selectedConsultation.company
                    ? ` · ${selectedConsultation.company}`
                    : ''}{' '}
                  · Submitted {formatTs(selectedConsultation.submittedAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedConsultation(null)}
                className="p-2 rounded-lg border border-[#E2E8F0] hover:bg-slate-50 text-[#475569] cursor-pointer"
                aria-label="Close inquiry modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-1.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B] font-semibold">
                Project Details / Customer Requirements ({selectedConsultation.sourcePage})
              </div>
              <p className="text-sm text-[#0D1326] whitespace-pre-wrap leading-relaxed">
                {selectedConsultation.details || 'No project description provided.'}
              </p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="consultation-admin-notes"
                className="block text-xs font-semibold text-[#0D1326]"
              >
                Internal Admin Notes
              </label>
              <textarea
                id="consultation-admin-notes"
                rows={3}
                maxLength={1500}
                value={consultationNotesDraft}
                onChange={(e) => setConsultationNotesDraft(e.target.value)}
                placeholder="Add internal follow-up notes, pricing discussions, or call summary..."
                className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326] focus:outline-none focus:border-[#9A144A]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteConsultation(selectedConsultation);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Inquiry
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {(['NEW', 'IN_PROGRESS', 'COMPLETED'] as ConsultationStatus[]).map(
                  (targetStatus) => (
                    <button
                      key={targetStatus}
                      type="button"
                      disabled={busyId === `con_modal_${selectedConsultation.requestId}`}
                      onClick={async () => {
                        setBusyId(`con_modal_${selectedConsultation.requestId}`);
                        try {
                          await adminUpdateConsultationRequest({
                            requestId: selectedConsultation.requestId,
                            status: targetStatus,
                            adminNotes: consultationNotesDraft,
                          });
                          await loadAdminData();
                          setSelectedConsultation((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  status: targetStatus,
                                  adminNotes: consultationNotesDraft,
                                }
                              : null
                          );
                          notify(
                            `Saved inquiry ${selectedConsultation.requestId} as ${
                              targetStatus === 'IN_PROGRESS'
                                ? 'In Progress'
                                : targetStatus === 'COMPLETED'
                                ? 'Completed'
                                : 'New'
                            }.`
                          );
                        } catch (err) {
                          notify(
                            err instanceof Error
                              ? err.message
                              : 'Could not update consultation inquiry.'
                          );
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-50 ${
                        targetStatus === 'COMPLETED'
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : targetStatus === 'IN_PROGRESS'
                          ? 'bg-amber-600 hover:bg-amber-700 text-white'
                          : 'border border-[#CBD5E1] bg-white hover:bg-slate-50 text-[#0D1326]'
                      }`}
                    >
                      {targetStatus === 'IN_PROGRESS'
                        ? 'Save & Mark In Progress'
                        : targetStatus === 'COMPLETED'
                        ? 'Save & Mark Completed'
                        : 'Save Notes (New)'}
                    </button>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {confirmDeleteConsultation && (
        <div
          className="fixed inset-0 z-50 bg-[#0B0D19]/75 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Consultation Deletion"
        >
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-[#0D1326]">
                  Delete Consultation Inquiry?
                </h3>
                <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                  Are you sure you want to permanently delete{' '}
                  <span className="font-mono font-semibold text-[#0D1326]">
                    {confirmDeleteConsultation.requestId}
                  </span>{' '}
                  from <strong>{confirmDeleteConsultation.fullName}</strong>? This action cannot be undone and will be logged.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteConsultation(null)}
                className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#475569] hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === `con_del_${confirmDeleteConsultation.requestId}`}
                onClick={async () => {
                  const target = confirmDeleteConsultation;
                  setBusyId(`con_del_${target.requestId}`);
                  try {
                    await adminDeleteConsultationRequest(target.requestId);
                    setConfirmDeleteConsultation(null);
                    if (selectedConsultation?.requestId === target.requestId) {
                      setSelectedConsultation(null);
                    }
                    await loadAdminData();
                    notify(`Deleted consultation inquiry ${target.requestId}.`);
                  } catch (err) {
                    notify(
                      err instanceof Error
                        ? err.message
                        : 'Could not delete consultation inquiry.'
                    );
                  } finally {
                    setBusyId(null);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                {busyId === `con_del_${confirmDeleteConsultation.requestId}` && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-[#0B0D19] text-white px-4 py-3 rounded-xl shadow-xl text-sm font-medium border border-[#C2185B]/45"
        >
          <CheckCircle2 className="w-4 h-4 text-[#F472B6] shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
