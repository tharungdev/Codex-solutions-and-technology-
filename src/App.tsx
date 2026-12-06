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
import { TourWelcomeModal } from './components/TourWelcomeModal';
import { TourCompletionModal } from './components/TourCompletionModal';
import { GuidedTourOverlay } from './components/GuidedTourOverlay';
import {
  DEMO_TOUR_CERTIFICATE,
  DEMO_TOUR_STUDENT,
  DEMO_TOUR_TASKS,
  TOUR_STEPS,
} from './data/tourData';

const TOUR_STORAGE_KEY = 'codex_student_tour_completed_v1';

function AppShell() {
  const [view, setView] = useState<AppView>('landing');
  const [initializing, setInitializing] = useState(true);
  const [settings, setSettings] = useState<WebsiteSettings>(
    DEFAULT_PUBLIC_SETTINGS
  );
  const [razorpayKeyId, setRazorpayKeyId] = useState('');
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);

  // In-memory student session & notice acknowledgement (never persisted to storage)
  const [studentSession, setStudentSession] =
    useState<StudentSessionData | null>(null);
  const [certificateNoticeAck, setCertificateNoticeAck] = useState<Exclude<
    CertificatePreference,
    'undecided'
  > | null>(null);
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
    useState<CertificatePreference>('free_only');
  const [initialVerifyId, setInitialVerifyId] = useState('');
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

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const pathname = window.location.pathname;
      const params = new URLSearchParams(window.location.search);
      const verifyParam = params.get('verify') || params.get('id');
      if (verifyParam) {
        setInitialVerifyId(verifyParam.trim());
      }
      if (
        pathname.startsWith('/verify-certificate') ||
        pathname === '/verify.html' ||
        pathname === '/verify' ||
        verifyParam
      ) {
        setView('verify');
      }
    }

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
          // Check for first-time visitor tour
          try {
            const hasSeen = localStorage.getItem(TOUR_STORAGE_KEY);
            if (!hasSeen) {
              // Delay slightly so layout stabilizes before showing welcome modal
              setTimeout(() => {
                setTourWelcomeOpen(true);
              }, 500);
            }
          } catch {
            // LocalStorage might be restricted
          }
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  const handleOpenLogin = () => {
    if (studentSession) {
      setView('portal');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setAuthInitialTab('login');
    setAuthModalOpen(true);
  };

  const handleStartRegistration = (
    domain?: string,
    suggestedPreference: Exclude<CertificatePreference, 'undecided'> = 'free_only'
  ) => {
    if (studentSession) {
      setView('portal');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!certificateNoticeAck) {
      setPendingRegDomain(domain);
      setNoticeModalOpen(true);
      return;
    }
    setAuthInitialDomain(domain);
    setAuthCertPreference(suggestedPreference || certificateNoticeAck);
    setAuthInitialTab('register');
    setAuthModalOpen(true);
  };

  const handleChooseNotice = (
    choice: Exclude<CertificatePreference, 'undecided'>
  ) => {
    setCertificateNoticeAck(choice);
    setNoticeModalOpen(false);
    setAuthInitialDomain(pendingRegDomain);
    setAuthCertPreference(choice);
    setAuthInitialTab('register');
    setAuthModalOpen(true);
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
    setView('landing');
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
      // Completed all 13 steps!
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

  return (
    <div className="min-h-screen bg-white text-[#0D1326]">
      {view !== 'portal' && (
        <Navbar
          currentView={view}
          student={studentSession?.student || null}
          onNavigateView={(next) => {
            setView(next);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenPortal={handleOpenLogin}
          onStartFreeInternship={() => handleStartRegistration(undefined, 'free_only')}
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
          onNavigateHome={() => {
            setView('landing');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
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
              setView('landing');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
          onNotify={notify}
          controlledTab={tourActive && currentStep?.portalTab ? currentStep.portalTab : portalTabOverride}
          onControlledTabChange={setPortalTabOverride}
          onStartTour={handleStartTour}
        />
      ) : (
        <LandingPage
          settings={settings}
          initialVerifyId={initialVerifyId}
          onOpenLogin={handleOpenLogin}
          onStartRegistration={handleStartRegistration}
          onNotify={notify}
        />
      )}

      <CertificateNoticeModal
        open={noticeModalOpen}
        certificateFeeInr={settings.certificateFeeInr}
        onClose={() => setNoticeModalOpen(false)}
        onChoose={handleChooseNotice}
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
          setView('landing');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onGoToRegistration={() => {
          setTourCompletionOpen(false);
          setView('landing');
          handleStartRegistration();
        }}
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
