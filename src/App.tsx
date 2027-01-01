import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, RefreshCw, WifiOff } from 'lucide-react';
import {
  apiFetchPublicConfig,
  apiFetchRewardsPopupSettings,
  apiLogoutStudent,
  apiRefreshStudentToken,
  apiRestoreStudentSession,
  DEFAULT_PUBLIC_SETTINGS,
  getStudentTokenExpiryMs,
  isStudentTokenExpiringSoon,
  subscribeStudentSessionInvalid,
  subscribeStudentTokenRefresh,
  testConnection,
  waitForFirebaseAuthReady,
} from './firebase';
import type {
  StudentSessionData,
  WebsiteSettings,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar, type AppView } from './components/Navbar';
import { LandingPage } from './components/LandingPage';
import { NewYearOfferPopup } from './components/NewYearOfferPopup';
import { NewYearFireworksCanvas } from './components/NewYearFireworksCanvas';
import { useNewYearThemeActive } from './utils/newYearSchedule';
import type { PortalTab } from './components/StudentPortal';

const StudentPortalLandingPage = lazy(() =>
  import('./components/StudentPortalAuthPages').then((m) => ({
    default: m.StudentPortalLandingPage,
  }))
);
const StudentRegisterPage = lazy(() =>
  import('./components/StudentPortalAuthPages').then((m) => ({
    default: m.StudentRegisterPage,
  }))
);
const StudentLoginPage = lazy(() =>
  import('./components/StudentPortalAuthPages').then((m) => ({
    default: m.StudentLoginPage,
  }))
);
const StudentPortal = lazy(() =>
  import('./components/StudentPortal').then((m) => ({ default: m.StudentPortal }))
);
const CertificateVerificationPage = lazy(() =>
  import('./components/CertificateVerificationPage').then((m) => ({
    default: m.CertificateVerificationPage,
  }))
);
const EmployeeVerificationPage = lazy(() =>
  import('./components/EmployeeVerificationPage').then((m) => ({
    default: m.EmployeeVerificationPage,
  }))
);
const InternshipTrackPage = lazy(() =>
  import('./components/InternshipTrackPage').then((m) => ({
    default: m.InternshipTrackPage,
  }))
);
import { getInternshipTrackBySlug } from './data/internshipTracks';
import {
  AboutPage,
  CompanyProfilePage,
  ContactPage,
  FaqPage,
  InternshipsPage,
  NotFoundPage,
  PrivacyPolicyPage,
  ProjectsPage,
  ServiceDetailPage,
  ServicesPage,
  TermsPage,
  TrainingPage,
} from './components/PublicInfoPages';
import { TourWelcomeModal } from './components/TourWelcomeModal';
import { TourCompletionModal } from './components/TourCompletionModal';
import { GuidedTourOverlay } from './components/GuidedTourOverlay';
import { LiveRegistrationPopup } from './components/LiveRegistrationPopup';
import { AutomaticRewardsPopup } from './components/AutomaticRewardsPopup';
import { FloatingEmailButton } from './components/FloatingEmailButton';
import { ScrollProgressBar } from './components/ScrollProgressBar';
import {
  cloneDefaultRewardsPopupSettings,
  markRewardsPopupSeenInSession,
  type RewardsPopupSettings,
} from './utils/rewardsPopup';
import {
  DEMO_TOUR_CERTIFICATE,
  DEMO_TOUR_STUDENT,
  DEMO_TOUR_TASKS,
  TOUR_STEPS,
} from './data/tourData';
import {
  applyClientSeo,
  resolvePublicRoute,
  type PublicPageKey,
} from './seo';
import {
  broadcastAuthSync,
  buildPortalUrl,
  clearPortalUiState,
  loadPortalUiState,
  parsePortalUrlIntent,
  parseStudentAuthRoute,
  savePortalUiState,
  subscribeAuthSync,
} from './utils/sessionSync';

const TOUR_STORAGE_KEY = 'codex_student_tour_completed_v1';

function pageKeyToView(key: PublicPageKey): AppView {
  return key === 'home' ? 'landing' : key;
}

function viewToPageKey(view: AppView): PublicPageKey {
  if (
    view === 'landing' ||
    view === 'portal' ||
    view === 'student-portal' ||
    view === 'student-register' ||
    view === 'student-login'
  ) {
    return 'home';
  }
  return view;
}

function isStudentAuthView(view: AppView): boolean {
  return (
    view === 'student-portal' ||
    view === 'student-register' ||
    view === 'student-login'
  );
}

function getPrivateViewTitle(view: AppView): string {
  if (view === 'student-register') {
    return 'New Student Registration — Codex Skills & Technologies';
  }
  if (view === 'student-login') {
    return 'Student Login — Codex Skills & Technologies';
  }
  if (view === 'student-portal') {
    return 'Student Portal — Codex Skills & Technologies';
  }
  return 'Student Dashboard — Codex Skills & Technologies';
}

function AppShell() {
  const initialPathname =
    typeof window !== 'undefined' ? window.location.pathname : '/';
  const initialSearch =
    typeof window !== 'undefined' ? window.location.search : '';
  const initialStudentAuthView = parseStudentAuthRoute(initialPathname);
  const initialPortalIntent = initialStudentAuthView
    ? { isPortal: false as const }
    : parsePortalUrlIntent(initialPathname, initialSearch);
  const initialRoute =
    initialStudentAuthView || initialPortalIntent.isPortal
      ? { key: 'home' as PublicPageKey }
      : resolvePublicRoute(initialPathname, initialSearch);
  const initialDomainFromQuery =
    typeof window !== 'undefined'
      ? (new URLSearchParams(initialSearch).get('domain') || '').trim() || undefined
      : undefined;

  const [view, setView] = useState<AppView>(
    initialStudentAuthView
      ? initialStudentAuthView
      : initialPortalIntent.isPortal
      ? 'portal'
      : pageKeyToView(initialRoute.key)
  );
  const [initializing, setInitializing] = useState(true);
  const [restoreNetworkError, setRestoreNetworkError] = useState(false);
  const [retryingRestore, setRetryingRestore] = useState(false);
  const [settings, setSettings] = useState<WebsiteSettings>(
    DEFAULT_PUBLIC_SETTINGS
  );
  const [razorpayKeyId, setRazorpayKeyId] = useState('');
  const [razorpayConfigured, setRazorpayConfigured] = useState(true);

  // In-memory student session (never persisted in localStorage; restored securely via HttpOnly cookie)
  const [studentSession, setStudentSession] =
    useState<StudentSessionData | null>(null);
  const studentSessionRef = useRef<StudentSessionData | null>(null);
  studentSessionRef.current = studentSession;

  const [regDomainHint, setRegDomainHint] = useState<string | undefined>(
    initialDomainFromQuery
  );
  const [initialVerifyId, setInitialVerifyId] = useState(
    initialRoute.verifyId || ''
  );
  const [initialEmployeeId, setInitialEmployeeId] = useState(
    initialRoute.employeeId || ''
  );
  const [activeTrackSlug, setActiveTrackSlug] = useState<string | undefined>(
    initialRoute.trackSlug
  );
  const [toastMsg, setToastMsg] = useState('');

  // Interactive Guided Tour State
  const [tourWelcomeOpen, setTourWelcomeOpen] = useState(false);
  const [tourCompletionOpen, setTourCompletionOpen] = useState(false);
  const [tourActive, setTourActive] = useState(false);
  const [tourStepIndex, setTourStepIndex] = useState(0);
  const [portalTabOverride, setPortalTabOverride] = useState<PortalTab | undefined>(
    initialPortalIntent.tab
  );
  const [portalTaskOrderOverride, setPortalTaskOrderOverride] = useState<
    number | undefined
  >(initialPortalIntent.taskOrder);
  const [pendingPortalReturn, setPendingPortalReturn] = useState<boolean>(
    initialPortalIntent.isPortal
  );

  // Rewards Popup (NEVER auto-opens on public pages; opens after successful registration or via dedicated Rewards button)
  const [rewardsPopupSettings, setRewardsPopupSettings] =
    useState<RewardsPopupSettings>(() => cloneDefaultRewardsPopupSettings());
  const [rewardsPopupOpen, setRewardsPopupOpen] = useState(false);

  // Automatically expire all fireworks & New Year 2027 themes after 11:59:59 PM IST (1 Jan 2027)
  const newYearThemeActive = useNewYearThemeActive();

  // New Year 2027 Offer Popup (shows once per session on public pages, never on login/register/portal/admin)
  const [newYearPopupOpen, setNewYearPopupOpen] = useState(false);
  // Site-wide New Year 2027 crackers (blow across the entire website on load & page navigation, independent of popup)
  const [newYearFireworksActive, setNewYearFireworksActive] = useState(false);
  const [newYearFireworksKey, setNewYearFireworksKey] = useState(0);

  const viewRef = useRef<AppView>(view);
  viewRef.current = view;

  // Trigger a fresh cracker volley across the entire website on load and when changing pages (while active)
  useEffect(() => {
    if (typeof window === 'undefined' || initializing) return;
    if (!newYearThemeActive) {
      setNewYearFireworksActive(false);
      setNewYearPopupOpen(false);
      return;
    }
    setNewYearFireworksActive(true);
    setNewYearFireworksKey((k) => k + 1);
  }, [initializing, view, newYearThemeActive]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (initializing || !newYearThemeActive) return;
    if (
      view === 'portal' ||
      view === 'team-verify' ||
      isStudentAuthView(view) ||
      rewardsPopupOpen ||
      tourActive ||
      tourWelcomeOpen ||
      tourCompletionOpen
    ) {
      return;
    }

    const storageKey = 'codex_newyear_2027_popup_seen';
    let alreadySeen = false;
    try {
      alreadySeen = window.sessionStorage.getItem(storageKey) === '1';
    } catch {
      alreadySeen = false;
    }
    if (alreadySeen) return;

    const timer = window.setTimeout(() => {
      if (
        viewRef.current === 'portal' ||
        viewRef.current === 'team-verify' ||
        isStudentAuthView(viewRef.current)
      ) {
        return;
      }
      try {
        window.sessionStorage.setItem(storageKey, '1');
      } catch {
        // ignore storage errors
      }
      setNewYearPopupOpen(true);
    }, 1800);

    return () => window.clearTimeout(timer);
  }, [
    initializing,
    newYearThemeActive,
    view,
    rewardsPopupOpen,
    tourActive,
    tourWelcomeOpen,
    tourCompletionOpen,
  ]);

  const notify = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? '' : curr));
    }, 3800);
  }, []);

  const navigateToPath = useCallback((targetPath: string) => {
    const cleanTarget = targetPath.startsWith('/') ? targetPath : `/${targetPath}`;
    if (typeof window !== 'undefined') {
      if (window.location.pathname + window.location.search !== cleanTarget) {
        window.history.pushState({}, '', cleanTarget);
      }
      const studentAuthView = parseStudentAuthRoute(window.location.pathname);
      if (studentAuthView) {
        if (studentAuthView === 'student-register') {
          const dom = (
            new URLSearchParams(window.location.search).get('domain') || ''
          ).trim();
          setRegDomainHint(dom || undefined);
        }
        setView(studentAuthView);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const portalIntent = parsePortalUrlIntent(
        window.location.pathname,
        window.location.search
      );
      if (portalIntent.isPortal) {
        setPortalTabOverride(portalIntent.tab);
        setPortalTaskOrderOverride(portalIntent.taskOrder);
        setPendingPortalReturn(true);
        setView('portal');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const resolved = resolvePublicRoute(
        window.location.pathname,
        window.location.search
      );
      if (resolved.verifyId) {
        setInitialVerifyId(resolved.verifyId);
      }
      setInitialEmployeeId(resolved.employeeId || '');
      setActiveTrackSlug(resolved.trackSlug);
      setView(pageKeyToView(resolved.key));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      const studentAuthView = parseStudentAuthRoute(window.location.pathname);
      if (studentAuthView) {
        if (studentAuthView === 'student-register') {
          const dom = (
            new URLSearchParams(window.location.search).get('domain') || ''
          ).trim();
          setRegDomainHint(dom || undefined);
        }
        setView(studentAuthView);
        return;
      }
      const portalIntent = parsePortalUrlIntent(
        window.location.pathname,
        window.location.search
      );
      if (portalIntent.isPortal) {
        setPortalTabOverride(portalIntent.tab);
        setPortalTaskOrderOverride(portalIntent.taskOrder);
        setPendingPortalReturn(true);
        setView('portal');
        return;
      }
      const resolved = resolvePublicRoute(
        window.location.pathname,
        window.location.search
      );
      if (resolved.verifyId) {
        setInitialVerifyId(resolved.verifyId);
      }
      setInitialEmployeeId(resolved.employeeId || '');
      setActiveTrackSlug(resolved.trackSlug);
      setView(pageKeyToView(resolved.key));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Keep document title, meta description, canonical URL, Open Graph, Twitter Card & JSON-LD synced
  useEffect(() => {
    const isPrivatePortal = view === 'portal' || isStudentAuthView(view);
    applyClientSeo(
      viewToPageKey(view),
      isPrivatePortal,
      activeTrackSlug,
      isPrivatePortal ? getPrivateViewTitle(view) : undefined
    );
  }, [view, activeTrackSlug]);

  // Startup: fetch public config, rewards metadata, and restore student session without blocking public first paint
  useEffect(() => {
    let mounted = true;
    Promise.all([
      waitForFirebaseAuthReady(),
      testConnection(),
      apiFetchPublicConfig(),
      apiRestoreStudentSession(),
      apiFetchRewardsPopupSettings(),
    ])
      .then(([, , cfg, restoreResult, rewardsCfg]) => {
        if (!mounted) return;
        setSettings(cfg.settings);
        setRazorpayKeyId(cfg.razorpayKeyId);
        setRazorpayConfigured(cfg.razorpayConfigured);
        setRewardsPopupSettings(rewardsCfg);

        if (restoreResult.status === 'restored') {
          setStudentSession(restoreResult.session);
          setRestoreNetworkError(false);
          const savedUi = loadPortalUiState(
            restoreResult.session.student.studentId
          );
          if (initialPortalIntent.isPortal) {
            if (!initialPortalIntent.tab && savedUi?.tab) {
              setPortalTabOverride(savedUi.tab);
            }
            if (
              !initialPortalIntent.taskOrder &&
              typeof savedUi?.activeTaskIndex === 'number'
            ) {
              setPortalTaskOrderOverride(savedUi.activeTaskIndex + 1);
            }
          } else if (
            initialStudentAuthView === 'student-login' ||
            initialStudentAuthView === 'student-register'
          ) {
            const targetTab = savedUi?.tab || 'dashboard';
            const targetTaskOrder =
              typeof savedUi?.activeTaskIndex === 'number'
                ? savedUi.activeTaskIndex + 1
                : undefined;
            setPortalTabOverride(targetTab);
            setPortalTaskOrderOverride(targetTaskOrder);
            if (typeof window !== 'undefined') {
              window.history.replaceState(
                {},
                '',
                buildPortalUrl(
                  targetTab,
                  targetTab === 'tasks' ? targetTaskOrder : undefined
                )
              );
            }
            setView('portal');
          }
        } else if (restoreResult.status === 'network_error') {
          setRestoreNetworkError(true);
        } else {
          setStudentSession(null);
          setRestoreNetworkError(false);
          if (initialPortalIntent.isPortal) {
            setPendingPortalReturn(true);
            if (typeof window !== 'undefined') {
              window.history.replaceState({}, '', '/student-login');
            }
            setView('student-login');
          }
        }
      })
      .finally(() => {
        if (!mounted) return;
        setInitializing(false);
      });

    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleOpenRewards = useCallback(() => {
    setRewardsPopupOpen(true);
  }, []);

  const handleCloseRewardsPopup = useCallback(() => {
    markRewardsPopupSeenInSession();
    setRewardsPopupOpen(false);
  }, []);

  // Subscribe to background token refreshes & genuine session invalidations
  useEffect(() => {
    const unsubRefresh = subscribeStudentTokenRefresh((newToken) => {
      setStudentSession((prev) =>
        prev ? { ...prev, token: newToken } : prev
      );
    });

    const unsubInvalid = subscribeStudentSessionInvalid((reason) => {
      const current = studentSessionRef.current;
      const isInactiveAccount =
        typeof reason === 'string' && reason.toLowerCase().includes('inactive');
      const tokenExp = current ? getStudentTokenExpiryMs(current.token) : null;
      const tokenStillValid = Boolean(tokenExp && tokenExp > Date.now());

      // Never evict a student whose in-memory token is still valid unless the server explicitly deactivated their account
      if (current && tokenStillValid && !isInactiveAccount) {
        return;
      }

      setStudentSession(null);
      // Keep non-sensitive portal UI state (tab, task index, drafts, pendingOrderId) so the student returns to the exact section after signing back in
      if (viewRef.current === 'portal') {
        setPendingPortalReturn(true);
        if (typeof window !== 'undefined') {
          window.history.replaceState({}, '', '/student-login');
        }
        setView('student-login');
      }
      notify(reason || 'Your session has expired. Please log in again.');
    });

    return () => {
      unsubRefresh();
      unsubInvalid();
    };
  }, [notify]);

  // Proactive background token refresh & online/visibility/bfcache recovery (never destroys session on transient errors)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const refreshIfNeeded = async (reloadBundle = false) => {
      const current = studentSessionRef.current;
      if (!current) {
        if (reloadBundle && viewRef.current === 'portal') {
          const restored = await apiRestoreStudentSession();
          if (restored.status === 'restored') {
            setStudentSession(restored.session);
            setRestoreNetworkError(false);
          } else if (restored.status === 'network_error') {
            setRestoreNetworkError(true);
          } else {
            setRestoreNetworkError(false);
          }
        }
        return;
      }

      if (isStudentTokenExpiringSoon(current.token)) {
        try {
          await apiRefreshStudentToken(current.token, { skipInvalidation: true });
        } catch {
          // Transient error handled safely without logging student out
        }
      }

      if (reloadBundle) {
        const latestToken = studentSessionRef.current?.token || current.token;
        const restored = await apiRestoreStudentSession(latestToken);
        if (restored.status === 'restored') {
          setStudentSession(restored.session);
          setRestoreNetworkError(false);
        } else if (restored.status === 'unauthenticated') {
          const reason = (restored.reason || '').toLowerCase();
          const isInactive = reason.includes('inactive');
          const tokenExp = getStudentTokenExpiryMs(latestToken);
          const tokenExpired = !tokenExp || tokenExp <= Date.now();
          // Only redirect to login if the account is deactivated or the access token itself is genuinely expired
          if (isInactive || tokenExpired) {
            setStudentSession(null);
            if (viewRef.current === 'portal') {
              setPendingPortalReturn(true);
              if (typeof window !== 'undefined') {
                window.history.replaceState({}, '', '/student-login');
              }
              setView('student-login');
            }
          }
        }
      }
    };

    const intervalId = window.setInterval(() => {
      void refreshIfNeeded(false);
    }, 10 * 60 * 1000);

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void refreshIfNeeded(false);
      }
    };

    const onPageShow = (event: PageTransitionEvent) => {
      // Handle Android Chrome / mobile Safari bfcache restore when returning from UPI apps
      if (event.persisted || viewRef.current === 'portal') {
        void refreshIfNeeded(true);
      }
    };

    const onOnline = () => {
      void refreshIfNeeded(true);
    };

    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('online', onOnline);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  // Multi-tab authentication & progress sync across browser tabs
  useEffect(() => {
    return subscribeAuthSync((evt) => {
      if (evt.type === 'LOGOUT') {
        const sid = evt.studentId || studentSessionRef.current?.student.studentId;
        setStudentSession(null);
        setPortalTabOverride(undefined);
        setPortalTaskOrderOverride(undefined);
        clearPortalUiState(sid);
        if (viewRef.current === 'portal') {
          navigateToPath('/');
        }
        notify('Signed out in another browser tab.');
        return;
      }

      if (evt.type === 'LOGIN' || evt.type === 'SESSION_SYNC') {
        void apiRestoreStudentSession().then((res) => {
          if (res.status === 'restored') {
            setStudentSession(res.session);
            setRestoreNetworkError(false);
            if (
              viewRef.current === 'student-login' ||
              viewRef.current === 'student-register'
            ) {
              navigateToPath('/student-dashboard');
            }
          }
        });
      }
    });
  }, [navigateToPath, notify]);

  const handleRetrySessionRestore = async () => {
    setRetryingRestore(true);
    try {
      const res = await apiRestoreStudentSession();
      if (res.status === 'restored') {
        setStudentSession(res.session);
        setRestoreNetworkError(false);
        notify('Student session restored.');
      } else if (res.status === 'network_error') {
        setRestoreNetworkError(true);
        notify('Still unable to reach the server. Please check your connection.');
      } else {
        setStudentSession(null);
        setRestoreNetworkError(false);
        setPendingPortalReturn(true);
        navigateToPath('/student-login');
      }
    } finally {
      setRetryingRestore(false);
    }
  };

  const handleOpenLogin = () => {
    if (studentSession) {
      const savedUi = loadPortalUiState(studentSession.student.studentId);
      const nextTab = portalTabOverride || savedUi?.tab || 'dashboard';
      const nextTaskOrder =
        portalTaskOrderOverride ??
        (typeof savedUi?.activeTaskIndex === 'number'
          ? savedUi.activeTaskIndex + 1
          : undefined);
      setPortalTabOverride(nextTab);
      setPortalTaskOrderOverride(nextTaskOrder);
      if (typeof window !== 'undefined') {
        window.history.pushState(
          {},
          '',
          buildPortalUrl(nextTab, nextTab === 'tasks' ? nextTaskOrder : undefined)
        );
      }
      setView('portal');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    navigateToPath('/student-portal');
  };

  const handleStartRegistration = (domain?: string) => {
    if (studentSession) {
      handleOpenLogin();
      return;
    }
    setRegDomainHint(domain);
    const target = domain
      ? `/student-register?domain=${encodeURIComponent(domain)}`
      : '/student-register';
    navigateToPath(target);
  };

  const handleAuthenticated = (
    session: StudentSessionData,
    isNewRegistration: boolean
  ) => {
    setStudentSession(session);
    setRestoreNetworkError(false);

    const savedUi = loadPortalUiState(session.student.studentId);
    const targetTab: PortalTab = pendingPortalReturn
      ? portalTabOverride || savedUi?.tab || 'dashboard'
      : savedUi?.tab || 'dashboard';
    const targetTaskOrder = pendingPortalReturn
      ? portalTaskOrderOverride ??
        (typeof savedUi?.activeTaskIndex === 'number'
          ? savedUi.activeTaskIndex + 1
          : undefined)
      : typeof savedUi?.activeTaskIndex === 'number'
      ? savedUi.activeTaskIndex + 1
      : undefined;

    setPortalTabOverride(targetTab);
    setPortalTaskOrderOverride(targetTaskOrder);
    setPendingPortalReturn(false);
    savePortalUiState(session.student.studentId, {
      tab: targetTab,
      activeTaskIndex:
        typeof targetTaskOrder === 'number' && targetTaskOrder >= 1
          ? targetTaskOrder - 1
          : undefined,
    });

    if (typeof window !== 'undefined') {
      window.history.pushState(
        {},
        '',
        buildPortalUrl(targetTab, targetTab === 'tasks' ? targetTaskOrder : undefined)
      );
    }

    setView('portal');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    broadcastAuthSync('LOGIN', session.student.studentId);
    if (isNewRegistration && rewardsPopupSettings.enabled) {
      setRewardsPopupOpen(true);
    }
    notify(
      isNewRegistration
        ? `Welcome ${session.student.fullName}! Your Offer Letter is ready in your Student Dashboard.`
        : `Signed in as ${session.student.fullName}.`
    );
  };

  const handleSessionUpdate = (next: Omit<StudentSessionData, 'token'>) => {
    setStudentSession((prev) => {
      if (!prev) return null;
      const nextPayments =
        Array.isArray(next.payments) && next.payments.length > 0
          ? next.payments
          : prev.payments;
      const alreadyVerifiedPaid =
        prev.student.paymentStatus === 'paid' ||
        prev.student.certificatePaymentStatus === 'paid' ||
        prev.student.certificateUnlocked === true ||
        prev.student.certificateStatus === 'Issued';
      const nextCert =
        next.certificate ??
        (alreadyVerifiedPaid && prev.certificate ? prev.certificate : null);
      const nextLor =
        next.lor !== undefined && next.lor !== null
          ? next.lor
          : prev.lor?.status === 'approved'
          ? prev.lor
          : next.lor !== undefined
          ? next.lor
          : prev.lor;
      return {
        token: prev.token,
        ...next,
        payments: nextPayments,
        certificate: nextCert,
        lor: nextLor,
        nameCorrections:
          next.nameCorrections !== undefined
            ? next.nameCorrections
            : prev.nameCorrections,
      };
    });
  };

  const handleSignOut = () => {
    const sid = studentSession?.student.studentId;
    setStudentSession(null);
    setPortalTabOverride(undefined);
    setPortalTaskOrderOverride(undefined);
    setPendingPortalReturn(false);
    clearPortalUiState(sid);
    void apiLogoutStudent();
    broadcastAuthSync('LOGOUT', sid);
    navigateToPath('/');
    notify('Signed out of Student Workspace.');
  };

  const handlePortalRouteChange = useCallback(
    (nextTab: PortalTab, taskOrder?: number) => {
      if (tourActive || viewRef.current !== 'portal' || !studentSessionRef.current) {
        return;
      }
      const nextUrl = buildPortalUrl(nextTab, taskOrder);
      if (
        typeof window !== 'undefined' &&
        window.location.pathname + window.location.search !== nextUrl
      ) {
        window.history.replaceState({}, '', nextUrl);
      }
    },
    [tourActive]
  );

  // Guided Tour Handlers
  const handleStartTour = () => {
    setTourWelcomeOpen(false);
    setTourCompletionOpen(false);
    setTourStepIndex(0);
    setPortalTabOverride(undefined);
    setPortalTaskOrderOverride(undefined);
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    setView('landing');
    setTourActive(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTourNext = () => {
    if (tourStepIndex < TOUR_STEPS.length - 1) {
      const nextIndex = tourStepIndex + 1;
      const nextStep = TOUR_STEPS[nextIndex];
      setTourStepIndex(nextIndex);
      if (nextStep.view === 'portal' && view !== 'portal') {
        setView('portal');
      } else if (nextStep.view === 'landing' && view !== 'landing') {
        setView('landing');
      }
    } else {
      setTourActive(false);
      try {
        localStorage.setItem(TOUR_STORAGE_KEY, 'completed');
      } catch {
        // ignore
      }
      if (!studentSession) {
        setView('landing');
      }
      setTourCompletionOpen(true);
    }
  };

  const handleTourPrev = () => {
    if (tourStepIndex > 0) {
      const prevIndex = tourStepIndex - 1;
      const prevStep = TOUR_STEPS[prevIndex];
      setTourStepIndex(prevIndex);
      if (prevStep.view === 'landing' && view !== 'landing') {
        setView('landing');
      } else if (prevStep.view === 'portal' && view !== 'portal') {
        setView('portal');
      }
    }
  };

  const handleTourSkip = () => {
    setTourActive(false);
    try {
      localStorage.setItem(TOUR_STORAGE_KEY, 'skipped');
    } catch {
      // ignore
    }
    if (!studentSession && view === 'portal') {
      setView('landing');
    }
  };

  const currentStep = tourActive ? TOUR_STEPS[tourStepIndex] : null;
  const activeTrack =
    view === 'internship-detail' ? getInternshipTrackBySlug(activeTrackSlug) : undefined;
  const publicPageProps = {
    settings,
    onNavigatePath: navigateToPath,
    onStartRegistration: handleStartRegistration,
    onOpenLogin: handleOpenLogin,
    onNotify: notify,
    onOpenRewards: handleOpenRewards,
  };

  const showPortalWorkspace =
    (view === 'portal' && studentSession) ||
    (tourActive && currentStep?.view === 'portal');

  // Redirect already-authenticated students away from standalone login/register pages
  useEffect(() => {
    if (initializing || !studentSession) return;
    if (view === 'student-login' || view === 'student-register') {
      const savedUi = loadPortalUiState(studentSession.student.studentId);
      const nextTab = savedUi?.tab || 'dashboard';
      const nextTaskOrder =
        typeof savedUi?.activeTaskIndex === 'number'
          ? savedUi.activeTaskIndex + 1
          : undefined;
      setPortalTabOverride(nextTab);
      setPortalTaskOrderOverride(nextTaskOrder);
      if (typeof window !== 'undefined') {
        window.history.replaceState(
          {},
          '',
          buildPortalUrl(nextTab, nextTab === 'tasks' ? nextTaskOrder : undefined)
        );
      }
      setView('portal');
    }
  }, [initializing, studentSession, view]);

  return (
    <div className="min-h-screen bg-white text-[#0D1326]">
      {!showPortalWorkspace && view !== 'team-verify' && (
        <Navbar
          currentView={view}
          student={studentSession?.student || null}
          onNavigatePath={navigateToPath}
          onOpenPortal={handleOpenLogin}
          onStartFreeInternship={() => handleStartRegistration()}
          onSignOut={handleSignOut}
          onStartTour={handleStartTour}
        />
      )}

      {initializing && view === 'portal' ? (
        <div className="min-h-[65vh] flex flex-col items-center justify-center gap-3 text-sm text-[#475569] px-4 text-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#9A144A]" />
          <div className="font-medium text-[#0D1326]">
            Restoring your Student Workspace session...
          </div>
          <p className="text-xs text-[#64748B] max-w-sm">
            Verifying your internship workspace, tasks, and progress securely.
          </p>
        </div>
      ) : view === 'verify' ? (
        <Suspense
          fallback={
            <div className="min-h-[60vh] flex items-center justify-center gap-2.5 text-sm text-[#475569]">
              <Loader2 className="w-5 h-5 animate-spin text-[#9A144A]" />
              <span>Loading Certificate Verification Registry...</span>
            </div>
          }
        >
          <CertificateVerificationPage
            initialId={initialVerifyId}
            onNavigateHome={() => navigateToPath('/')}
            onOpenPortal={handleOpenLogin}
          />
        </Suspense>
      ) : view === 'team-verify' ? (
        <Suspense
          fallback={
            <div className="min-h-screen bg-[#07090C] flex items-center justify-center gap-2.5 text-sm text-[#F5D77A]">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Loading Official Employee Verification...</span>
            </div>
          }
        >
          <EmployeeVerificationPage
            employeeId={initialEmployeeId}
            onNavigateHome={() => navigateToPath('/')}
          />
        </Suspense>
      ) : showPortalWorkspace ? (
        <Suspense
          fallback={
            <div className="min-h-[70vh] flex items-center justify-center gap-2.5 text-sm text-[#475569]">
              <Loader2 className="w-5 h-5 animate-spin text-[#9A144A]" />
              <span>Loading Student Workspace...</span>
            </div>
          }
        >
          <StudentPortal
            token={studentSession?.token || 'demo-tour-token'}
            student={studentSession?.student || DEMO_TOUR_STUDENT}
            tasks={studentSession?.tasks || DEMO_TOUR_TASKS}
            payments={studentSession?.payments || []}
            certificate={studentSession ? studentSession.certificate : DEMO_TOUR_CERTIFICATE}
            lor={studentSession?.lor ?? null}
            tickets={studentSession?.tickets || []}
            nameCorrections={studentSession?.nameCorrections || []}
            settings={settings}
            razorpayKeyId={razorpayKeyId}
            razorpayConfigured={razorpayConfigured}
            onSessionUpdate={studentSession ? handleSessionUpdate : () => {}}
            onSignOut={studentSession ? handleSignOut : handleTourSkip}
            onBackToSite={() => {
              if (tourActive) {
                handleTourSkip();
              } else {
                navigateToPath('/');
              }
            }}
            onNotify={notify}
            controlledTab={
              tourActive && currentStep?.portalTab
                ? currentStep.portalTab
                : portalTabOverride
            }
            onControlledTabChange={setPortalTabOverride}
            initialTaskOrder={portalTaskOrderOverride}
            onPortalRouteChange={handlePortalRouteChange}
            onStartTour={handleStartTour}
            onOpenRewards={handleOpenRewards}
          />
        </Suspense>
      ) : view === 'portal' && restoreNetworkError ? (
        <div className="min-h-[65vh] flex items-center justify-center px-4 py-12">
          <div className="max-w-md w-full bg-white border border-[#E2E8F0] rounded-2xl p-6 text-center shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
              <WifiOff className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-display text-xl font-bold text-[#0D1326]">
                Connection Interrupted
              </h1>
              <p className="text-sm text-[#475569]">
                We could not reach the session server due to a temporary network issue. Your saved workspace session has been kept safe.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                disabled={retryingRestore}
                onClick={handleRetrySessionRestore}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#9A144A] hover:bg-[#C2185B] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw
                  className={`w-4 h-4 ${retryingRestore ? 'animate-spin' : ''}`}
                />
                {retryingRestore ? 'Restoring...' : 'Retry Session Restore'}
              </button>
              <button
                type="button"
                onClick={() => navigateToPath('/')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#CBD5E1] text-sm font-semibold text-[#0D1326] hover:bg-slate-50 cursor-pointer"
              >
                Back to Home
              </button>
            </div>
          </div>
        </div>
      ) : view === 'portal' ? (
        <Suspense
          fallback={
            <div className="min-h-[65vh] flex items-center justify-center gap-2.5 text-sm text-[#475569]">
              <Loader2 className="w-5 h-5 animate-spin text-[#9A144A]" />
              <span>Loading Student Login...</span>
            </div>
          }
        >
          <StudentLoginPage
            onNavigatePath={navigateToPath}
            onAuthenticated={handleAuthenticated}
          />
        </Suspense>
      ) : view === 'student-portal' ? (
        <Suspense
          fallback={
            <div className="min-h-[65vh] flex items-center justify-center gap-2.5 text-sm text-[#475569]">
              <Loader2 className="w-5 h-5 animate-spin text-[#9A144A]" />
              <span>Loading Student Portal...</span>
            </div>
          }
        >
          <StudentPortalLandingPage
            student={studentSession?.student || null}
            certificateFeeInr={settings.certificateFeeInr}
            onNavigatePath={navigateToPath}
          />
        </Suspense>
      ) : view === 'student-register' ? (
        <Suspense
          fallback={
            <div className="min-h-[65vh] flex items-center justify-center gap-2.5 text-sm text-[#475569]">
              <Loader2 className="w-5 h-5 animate-spin text-[#9A144A]" />
              <span>Loading Student Registration...</span>
            </div>
          }
        >
          <StudentRegisterPage
            initialDomain={regDomainHint}
            certificateFeeInr={settings.certificateFeeInr}
            domains={settings.domains}
            onNavigatePath={navigateToPath}
            onAuthenticated={handleAuthenticated}
          />
        </Suspense>
      ) : view === 'student-login' ? (
        <Suspense
          fallback={
            <div className="min-h-[65vh] flex items-center justify-center gap-2.5 text-sm text-[#475569]">
              <Loader2 className="w-5 h-5 animate-spin text-[#9A144A]" />
              <span>Loading Student Login...</span>
            </div>
          }
        >
          <StudentLoginPage
            onNavigatePath={navigateToPath}
            onAuthenticated={handleAuthenticated}
          />
        </Suspense>
      ) : view === 'company-profile' ? (
        <CompanyProfilePage {...publicPageProps} />
      ) : view === 'services' ? (
        <ServicesPage {...publicPageProps} />
      ) : view === 'service-web' ||
        view === 'service-software' ||
        view === 'service-mobile' ||
        view === 'service-ai-automation' ? (
        <ServiceDetailPage {...publicPageProps} serviceKey={view} />
      ) : view === 'internships' ? (
        <InternshipsPage {...publicPageProps} />
      ) : view === 'internship-detail' && activeTrack ? (
        <Suspense
          fallback={
            <div className="min-h-[60vh] flex items-center justify-center gap-2.5 text-sm text-[#475569]">
              <Loader2 className="w-5 h-5 animate-spin text-[#9A144A]" />
              <span>Loading {activeTrack.shortName} Internship Track...</span>
            </div>
          }
        >
          <InternshipTrackPage
            track={activeTrack}
            settings={settings}
            onNavigatePath={navigateToPath}
            onStartRegistration={handleStartRegistration}
            onOpenLogin={handleOpenLogin}
            onOpenRewards={handleOpenRewards}
          />
        </Suspense>
      ) : view === 'training' ? (
        <TrainingPage {...publicPageProps} />
      ) : view === 'projects' ? (
        <ProjectsPage {...publicPageProps} />
      ) : view === 'about' ? (
        <AboutPage {...publicPageProps} />
      ) : view === 'faq' ? (
        <FaqPage {...publicPageProps} />
      ) : view === 'contact' ? (
        <ContactPage {...publicPageProps} />
      ) : view === 'privacy-policy' ? (
        <PrivacyPolicyPage {...publicPageProps} />
      ) : view === 'terms' ? (
        <TermsPage {...publicPageProps} />
      ) : view === 'not-found' ? (
        <NotFoundPage {...publicPageProps} />
      ) : (
        <LandingPage
          settings={settings}
          initialVerifyId={initialVerifyId}
          onOpenLogin={handleOpenLogin}
          onStartRegistration={handleStartRegistration}
          onNavigatePath={navigateToPath}
          onNotify={notify}
        />
      )}

      {/* 1. Welcome Popup for Guided Tour */}
      <TourWelcomeModal
        open={tourWelcomeOpen}
        onStartTour={handleStartTour}
        onSkipTour={() => {
          setTourWelcomeOpen(false);
          try {
            localStorage.setItem(TOUR_STORAGE_KEY, 'skipped');
          } catch {
            // ignore
          }
        }}
      />

      {/* 2. Interactive Guided Tour Spotlight & Controller */}
      {tourActive && currentStep && (
        <GuidedTourOverlay
          active={tourActive}
          currentStep={currentStep}
          totalSteps={TOUR_STEPS.length}
          onNext={handleTourNext}
          onPrev={handleTourPrev}
          onSkip={handleTourSkip}
        />
      )}

      {/* 3. Completion Popup when tour is finished */}
      <TourCompletionModal
        open={tourCompletionOpen}
        onExploreWebsite={() => {
          setTourCompletionOpen(false);
          navigateToPath('/');
        }}
        onGoToRegistration={() => {
          setTourCompletionOpen(false);
          navigateToPath('/');
          handleStartRegistration();
        }}
      />

      {view !== 'portal' && view !== 'team-verify' && !isStudentAuthView(view) && (
        <ScrollProgressBar />
      )}

      <AutomaticRewardsPopup
        open={rewardsPopupOpen}
        settings={rewardsPopupSettings}
        onClose={handleCloseRewardsPopup}
      />

      {newYearThemeActive && (
        <>
          <NewYearFireworksCanvas
            active={newYearFireworksActive}
            replayKey={newYearFireworksKey}
            mode="fixed"
            persistent
            interactiveTap
            density={
              view === 'portal' || view === 'team-verify' || isStudentAuthView(view)
                ? 'subtle'
                : 'normal'
            }
            durationMs={
              view === 'portal' || view === 'team-verify' || isStudentAuthView(view)
                ? 5500
                : 9500
            }
          />

          <NewYearOfferPopup
            open={newYearPopupOpen}
            certificateFeeInr={settings.certificateFeeInr}
            onClose={() => setNewYearPopupOpen(false)}
            onStartRegistration={() => handleStartRegistration()}
            onOpenLogin={handleOpenLogin}
          />
        </>
      )}

      <LiveRegistrationPopup
        suppressed={
          initializing ||
          view === 'portal' ||
          view === 'team-verify' ||
          isStudentAuthView(view) ||
          rewardsPopupOpen ||
          newYearPopupOpen ||
          tourActive ||
          tourWelcomeOpen ||
          tourCompletionOpen
        }
      />

      <FloatingEmailButton
        email={settings.companyEmail}
        suppressed={
          initializing ||
          view === 'portal' ||
          view === 'team-verify' ||
          rewardsPopupOpen ||
          newYearPopupOpen ||
          tourActive ||
          tourWelcomeOpen ||
          tourCompletionOpen
        }
      />

      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-20 right-4 sm:bottom-20 sm:right-5 z-50 flex items-center gap-2.5 bg-[#0B0D19] text-white px-4 py-3 rounded-xl shadow-xl text-sm font-medium border border-[#C2185B]/45 max-w-[calc(100vw-2rem)]"
        >
          <CheckCircle2 className="w-4 h-4 text-[#F472B6] shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
