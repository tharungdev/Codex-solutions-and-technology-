import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import {
  apiFetchPublicConfig,
  DEFAULT_PUBLIC_SETTINGS,
  testConnection,
} from './firebase';
import type {
  CertificatePreference,
  StudentSessionData,
  WebsiteSettings,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar, type AppView } from './components/Navbar';
import { LandingPage } from './components/LandingPage';
import { AuthModal, type AuthModalTab } from './components/AuthModal';
import { CertificateNoticeModal } from './components/CertificateNoticeModal';
import { StudentPortal, type PortalTab } from './components/StudentPortal';
import { CertificateVerificationPage } from './components/CertificateVerificationPage';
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

const TOUR_STORAGE_KEY = 'codex_student_tour_completed_v1';

function pageKeyToView(key: PublicPageKey): AppView {
  return key === 'home' ? 'landing' : key;
}

function viewToPageKey(view: AppView): PublicPageKey {
  if (view === 'landing' || view === 'portal') return 'home';
  return view;
}

function AppShell() {
  const initialRoute =
    typeof window !== 'undefined'
      ? resolvePublicRoute(window.location.pathname, window.location.search)
      : { key: 'home' as PublicPageKey };

  const [view, setView] = useState<AppView>(pageKeyToView(initialRoute.key));
  const [initializing, setInitializing] = useState(true);
  const [settings, setSettings] = useState<WebsiteSettings>(
    DEFAULT_PUBLIC_SETTINGS
  );
  const [razorpayKeyId, setRazorpayKeyId] = useState('');
  const [razorpayConfigured, setRazorpayConfigured] = useState(true);

  // In-memory student session & registration popup state (never persisted to storage)
  const [studentSession, setStudentSession] =
    useState<StudentSessionData | null>(null);
  const [noticeModalOpen, setNoticeModalOpen] = useState(false);
  const [pendingRegDomain, setPendingRegDomain] = useState<string | undefined>(
    undefined
  );

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState<AuthModalTab>('login');
  const [authInitialDomain, setAuthInitialDomain] = useState<
    string | undefined
  >(undefined);
  const [authCertPreference, setAuthCertPreference] =
    useState<CertificatePreference>('requested');
  const [initialVerifyId, setInitialVerifyId] = useState(
    initialRoute.verifyId || ''
  );
  const [toastMsg, setToastMsg] = useState('');

  // Interactive Guided Tour State
  const [tourWelcomeOpen, setTourWelcomeOpen] = useState(false);
  const [tourCompletionOpen, setTourCompletionOpen] = useState(false);
  const [tourActive, setTourActive] = useState(false);
  const [tourStepIndex, setTourStepIndex] = useState(0);
  const [portalTabOverride, setPortalTabOverride] = useState<PortalTab | undefined>(
    undefined
  );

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
      const resolved = resolvePublicRoute(
        window.location.pathname,
        window.location.search
      );
      if (resolved.verifyId) {
        setInitialVerifyId(resolved.verifyId);
      }
      setView(pageKeyToView(resolved.key));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      const resolved = resolvePublicRoute(
        window.location.pathname,
        window.location.search
      );
      if (resolved.verifyId) {
        setInitialVerifyId(resolved.verifyId);
      }
      setView(pageKeyToView(resolved.key));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Keep document title, meta description, canonical URL, Open Graph, Twitter Card & JSON-LD synced
  useEffect(() => {
    const isPrivatePortal = view === 'portal';
    applyClientSeo(viewToPageKey(view), isPrivatePortal);
  }, [view]);

  useEffect(() => {
    let mounted = true;
    Promise.all([testConnection(), apiFetchPublicConfig()])
      .then(([, cfg]) => {
        if (!mounted) return;
        setSettings(cfg.settings);
        setRazorpayKeyId(cfg.razorpayKeyId);
        setRazorpayConfigured(cfg.razorpayConfigured);
      })
      .finally(() => {
        if (mounted) {
          setInitializing(false);
          // Check for first-time visitor tour only on the main home landing page
          if (initialRoute.key === 'home') {
            try {
              const hasSeen = localStorage.getItem(TOUR_STORAGE_KEY);
              if (!hasSeen) {
                setTimeout(() => {
                  setTourWelcomeOpen(true);
                }, 500);
              }
            } catch {
              // LocalStorage might be restricted
            }
          }
        }
      });

    return () => {
      mounted = false;
    };
  }, [initialRoute.key]);

  const handleOpenLogin = () => {
    if (studentSession) {
      setView('portal');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setNoticeModalOpen(false);
    setAuthInitialTab('login');
    setAuthModalOpen(true);
  };

  const handleStartRegistration = (domain?: string) => {
    if (studentSession) {
      setView('portal');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setAuthModalOpen(false);
    setPendingRegDomain(domain);
    setNoticeModalOpen(true);
  };

  const handleContinueFreeRegistration = () => {
    setNoticeModalOpen(false);
    setAuthInitialDomain(pendingRegDomain);
    setAuthCertPreference('requested');
    setAuthInitialTab('register');
    setAuthModalOpen(true);
  };

  const handleExploreInternship = () => {
    setNoticeModalOpen(false);
    setAuthModalOpen(false);
    if (view !== 'landing') {
      navigateToPath('/internships');
    } else {
      document.getElementById('academy')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleAuthenticated = (
    session: StudentSessionData,
    isNewRegistration: boolean
  ) => {
    setStudentSession(session);
    setAuthModalOpen(false);
    setView('portal');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    notify(
      isNewRegistration
        ? `Welcome ${session.student.fullName}! Your Offer Letter is ready in your Student Dashboard.`
        : `Signed in as ${session.student.fullName}.`
    );
  };

  const handleSessionUpdate = (next: Omit<StudentSessionData, 'token'>) => {
    setStudentSession((prev) => (prev ? { token: prev.token, ...next } : null));
  };

  const handleSignOut = () => {
    setStudentSession(null);
    navigateToPath('/');
    notify('Signed out of Student Workspace.');
  };

  // Guided Tour Handlers
  const handleStartTour = () => {
    setTourWelcomeOpen(false);
    setTourCompletionOpen(false);
    setAuthModalOpen(false);
    setNoticeModalOpen(false);
    setTourStepIndex(0);
    setPortalTabOverride(undefined);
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
  const publicPageProps = {
    settings,
    onNavigatePath: navigateToPath,
    onStartRegistration: handleStartRegistration,
    onOpenLogin: handleOpenLogin,
    onNotify: notify,
  };

  return (
    <div className="min-h-screen bg-white text-[#0D1326]">
      {view !== 'portal' && (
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

      {initializing ? (
        <div className="min-h-[60vh] flex items-center justify-center gap-3 text-sm text-[#475569]">
          <Loader2 className="w-5 h-5 animate-spin text-[#9A144A]" />
          <span>Loading CODEX SOLUTIONS AND TECHNOLOGIES...</span>
        </div>
      ) : view === 'verify' ? (
        <CertificateVerificationPage
          initialId={initialVerifyId}
          onNavigateHome={() => navigateToPath('/')}
          onOpenPortal={handleOpenLogin}
        />
      ) : (view === 'portal' && studentSession) || (tourActive && currentStep?.view === 'portal') ? (
        <StudentPortal
          token={studentSession?.token || 'demo-tour-token'}
          student={studentSession?.student || DEMO_TOUR_STUDENT}
          tasks={studentSession?.tasks || DEMO_TOUR_TASKS}
          payments={studentSession?.payments || []}
          certificate={studentSession ? studentSession.certificate : DEMO_TOUR_CERTIFICATE}
          tickets={studentSession?.tickets || []}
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
          controlledTab={tourActive && currentStep?.portalTab ? currentStep.portalTab : portalTabOverride}
          onControlledTabChange={setPortalTabOverride}
          onStartTour={handleStartTour}
        />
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

      <CertificateNoticeModal
        open={noticeModalOpen}
        certificateFeeInr={settings.certificateFeeInr}
        onClose={() => setNoticeModalOpen(false)}
        onContinueRegistration={handleContinueFreeRegistration}
        onExploreInternship={handleExploreInternship}
      />

      <AuthModal
        open={authModalOpen}
        initialTab={authInitialTab}
        initialDomain={authInitialDomain}
        certificatePreference={authCertPreference}
        certificateFeeInr={settings.certificateFeeInr}
        domains={settings.domains}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />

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

      <LiveRegistrationPopup
        suppressed={
          initializing ||
          view === 'portal' ||
          authModalOpen ||
          noticeModalOpen ||
          tourActive ||
          tourWelcomeOpen ||
          tourCompletionOpen
        }
      />

      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-[#0D101B] text-white px-4 py-3 rounded-xl shadow-xl text-sm font-medium border border-[#C2185B]/45"
        >
          <CheckCircle2 className="w-4 h-4 text-[#FB3768] shrink-0" />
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
