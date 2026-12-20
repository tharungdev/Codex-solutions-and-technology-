import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  Info,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { CODEX_ENTERPRISE } from '../data/curriculum';
import {
  apiFetchPublicAccessPolicy,
  apiLoginStudent,
  apiRegisterStudent,
} from '../firebase';
import type {
  CertificatePreference,
  InternshipDomain,
  StudentSessionData,
} from '../types';
import {
  DEFAULT_PUBLIC_ACCESS_POLICY,
  type PublicAccessPolicy,
} from '../utils/accessControl';
import {
  buildE164Phone,
  DEFAULT_PHONE_COUNTRY,
  sanitizeNationalMobileInput,
} from '../utils/phoneCountries';
import { TurnstileWidget } from './TurnstileWidget';

export type AuthModalTab = 'login' | 'register';

interface AuthModalProps {
  open: boolean;
  initialTab?: AuthModalTab;
  initialDomain?: InternshipDomain;
  certificatePreference?: CertificatePreference;
  certificateFeeInr?: number;
  domains: string[];
  onClose: () => void;
  onAuthenticated: (session: StudentSessionData, isNewRegistration: boolean) => void;
}

export function AuthModal({
  open,
  initialTab = 'login',
  initialDomain,
  certificatePreference = 'requested',
  certificateFeeInr = 100,
  domains,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [activeTab, setActiveTab] = useState<AuthModalTab>(initialTab);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [accessPolicy, setAccessPolicy] = useState<PublicAccessPolicy>(
    DEFAULT_PUBLIC_ACCESS_POLICY
  );
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const overlayRef = useRef<HTMLDivElement | null>(null);

  // Login fields (single consistent +91 format — no OTP, no password, no Google Sign-In)
  const [loginEmail, setLoginEmail] = useState('');
  const [loginNationalMobile, setLoginNationalMobile] = useState('');

  // Registration fields (single mobile field with consistent +91 format)
  const [regForm, setRegForm] = useState({
    fullName: '',
    email: '',
    nationalMobile: '',
    college: '',
    degree: '',
    internshipDomain:
      initialDomain || domains[0] || 'Full Stack Web Development',
    registrationDetails: '',
    referredByCode: '',
  });

  useEffect(() => {
    if (!open) {
      setErrorMsg('');
      return;
    }
    setActiveTab(initialTab);
    setErrorMsg('');
    setTurnstileToken('');
    setTurnstileResetKey((k) => k + 1);
    void apiFetchPublicAccessPolicy().then((policy) => setAccessPolicy(policy));
    const urlRef =
      typeof window !== 'undefined'
        ? (new URLSearchParams(window.location.search).get('ref') || '')
            .trim()
            .toUpperCase()
        : '';
    setRegForm((prev) => ({
      ...prev,
      internshipDomain:
        initialDomain ||
        (domains.length > 0 && !domains.includes(prev.internshipDomain)
          ? domains[0]
          : prev.internshipDomain),
      referredByCode: prev.referredByCode || urlRef,
    }));
  }, [open, initialTab, initialDomain, domains]);

  // Lock background page scroll while modal is open and reset dialog scroll when opening or switching tabs
  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (open && overlayRef.current) {
      overlayRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [open, activeTab]);

  if (!open) return null;

  const handleLoginMobileChange = (rawValue: string) => {
    const cleaned = sanitizeNationalMobileInput(DEFAULT_PHONE_COUNTRY, rawValue);
    setLoginNationalMobile(cleaned.nationalDigits.slice(0, 10));
  };

  const handleRegMobileChange = (rawValue: string) => {
    const cleaned = sanitizeNationalMobileInput(DEFAULT_PHONE_COUNTRY, rawValue);
    setRegForm((p) => ({
      ...p,
      nationalMobile: cleaned.nationalDigits.slice(0, 10),
    }));
  };

  // Direct Student Login: Registered Email + Registered Mobile Number (NO OTP, NO password)
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const email = loginEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErrorMsg('Please enter a valid registered email address.');
      return;
    }

    const phoneResult = buildE164Phone(
      DEFAULT_PHONE_COUNTRY,
      loginNationalMobile
    );
    if (!phoneResult.valid) {
      setErrorMsg(
        phoneResult.error || 'Please enter your 10-digit registered mobile number.'
      );
      return;
    }

    if (accessPolicy.requireCaptchaOnAuth && !turnstileToken) {
      setErrorMsg('Please complete the security verification before signing in.');
      return;
    }

    setLoading(true);
    try {
      const session = await apiLoginStudent(
        email,
        phoneResult.e164,
        accessPolicy.requireCaptchaOnAuth ? turnstileToken : undefined
      );
      if (accessPolicy.requireCaptchaOnAuth) {
        setTurnstileToken('');
        setTurnstileResetKey((k) => k + 1);
      }
      onAuthenticated(session, false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not log in. Verify your registered email and mobile number.'
      );
      if (accessPolicy.requireCaptchaOnAuth) {
        setTurnstileToken('');
        setTurnstileResetKey((k) => k + 1);
      }
    } finally {
      setLoading(false);
    }
  };

  // Direct Student Registration: 100% Free registration (NO payment during registration, NO OTP)
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const fullName = regForm.fullName.trim();
    const email = regForm.email.trim();
    const college = regForm.college.trim();
    if (fullName.length < 2) {
      setErrorMsg('Please enter your full name (minimum 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (college.length < 2) {
      setErrorMsg('Please enter your college or institution name.');
      return;
    }

    const phoneResult = buildE164Phone(
      DEFAULT_PHONE_COUNTRY,
      regForm.nationalMobile
    );
    if (!phoneResult.valid) {
      setErrorMsg(
        phoneResult.error || 'Enter a valid 10-digit mobile number.'
      );
      return;
    }

    if (accessPolicy.requireCaptchaOnAuth && !turnstileToken) {
      setErrorMsg('Please complete the security verification before registering.');
      return;
    }

    setLoading(true);
    try {
      const session = await apiRegisterStudent({
        fullName,
        email,
        mobile: phoneResult.e164,
        countryCode: '+91',
        nationalMobile: phoneResult.nationalMobile,
        college,
        degree: regForm.degree.trim(),
        internshipDomain: regForm.internshipDomain,
        registrationDetails: regForm.registrationDetails.trim(),
        certificatePreference: certificatePreference || 'requested',
        referredByCode: regForm.referredByCode.trim().toUpperCase() || undefined,
        ...(accessPolicy.requireCaptchaOnAuth
          ? {
              turnstileToken,
            }
          : {}),
      });
      if (accessPolicy.requireCaptchaOnAuth) {
        setTurnstileToken('');
        setTurnstileResetKey((k) => k + 1);
      }
      onAuthenticated(session, true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Registration could not be completed. Please try again.'
      );
      if (accessPolicy.requireCaptchaOnAuth) {
        setTurnstileToken('');
        setTurnstileResetKey((k) => k + 1);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 bg-[#06101F]/80 backdrop-blur-sm overflow-y-auto overscroll-contain"
    >
      <div className="min-h-full w-full flex flex-col items-center justify-start px-3 py-4 sm:px-6 sm:py-8">
        <div className="codex-modal-enter my-auto bg-white border border-[#DCE7F2] rounded-2xl max-w-xl w-full shadow-2xl">
          {/* Top Burgundy/Slate Header */}
          <div className="bg-gradient-to-r from-[#06101F] via-[#0E2A47] to-[#0F4C81] px-5 sm:px-6 py-5 text-white flex items-start justify-between gap-4 border-b border-[#1D6FA5]/40 rounded-t-2xl">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#BAE6FD] font-semibold leading-normal">
                  CODEX SOLUTIONS &amp; TECHNOLOGIES
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#E0F2FE]/20 text-[#BAE6FD] border border-[#BAE6FD]/30 whitespace-nowrap leading-normal">
                  <ShieldCheck className="w-2.5 h-2.5 shrink-0" />
                  Verified Portal
                </span>
              </div>
              <h2
                id="auth-modal-title"
                className="font-display text-lg sm:text-xl font-bold tracking-tight text-white leading-snug"
              >
                {activeTab === 'login'
                  ? 'Student Portal Sign In'
                  : 'Free Internship Registration'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close portal dialog"
              className="p-2 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Mode Switcher */}
          <div className="px-5 sm:px-6 pt-5 pb-3">
            <div
              role="tablist"
              aria-label="Student authentication mode"
              className="grid grid-cols-2 gap-2 p-1.5 rounded-xl bg-[#F4F9FD] border border-[#D2E5F5]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'login'}
                onClick={() => {
                  setActiveTab('login');
                  setErrorMsg('');
                  setTurnstileToken('');
                  setTurnstileResetKey((k) => k + 1);
                }}
                className={`min-h-[44px] py-2.5 px-3 sm:px-4 rounded-lg text-xs sm:text-sm leading-snug font-semibold transition-all cursor-pointer flex items-center justify-center gap-2 text-center ${
                  activeTab === 'login'
                    ? 'bg-[#0F4C81] text-white shadow-sm'
                    : 'text-[#475569] hover:text-[#0F4C81] hover:bg-white/70'
                }`}
              >
                <Lock className="w-4 h-4 shrink-0" />
                <span className="leading-snug">Student Login</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'register'}
                onClick={() => {
                  setActiveTab('register');
                  setErrorMsg('');
                  setTurnstileToken('');
                  setTurnstileResetKey((k) => k + 1);
                }}
                className={`min-h-[44px] py-2.5 px-3 sm:px-4 rounded-lg text-xs sm:text-sm leading-snug font-semibold transition-all cursor-pointer flex items-center justify-center gap-2 text-center ${
                  activeTab === 'register'
                    ? 'bg-[#0F4C81] text-white shadow-sm'
                    : 'text-[#475569] hover:text-[#0F4C81] hover:bg-white/70'
                }`}
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                <span className="leading-snug">New Registration</span>
              </button>
            </div>
          </div>

          <div className="px-5 sm:px-6 pt-3 pb-6">
            {accessPolicy.restrictToAuthorized && (
              <div className="mb-3.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <span>
                  Only authorized email addresses and mobile numbers are permitted to access this portal.
                </span>
              </div>
            )}
            {errorMsg && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-relaxed text-rose-800 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            {activeTab === 'login' ? (
            /* ============================================================ */
            /* STUDENT LOGIN: REGISTERED EMAIL + MOBILE (NO OTP / NO PWD)   */
            /* ============================================================ */
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                Sign in with your registered <strong>email address</strong> and{' '}
                <strong>mobile number</strong> to access your internship dashboard, submit tasks, and download your certificate.
              </p>

              <div>
                <label className="block text-xs font-semibold text-[#0D1326] mb-1.5">
                  Registered Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="student@college.edu"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#CBD5E1] text-sm text-[#0D1326] focus:outline-none focus:border-[#0F4C81]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0D1326] mb-1.5">
                  Registered Mobile Number *
                </label>
                <div className="flex items-center rounded-xl border border-[#CBD5E1] bg-white focus-within:border-[#0F4C81] overflow-hidden">
                  <span
                    className="inline-flex items-center px-3 py-2.5 bg-[#F4F9FD] border-r border-[#CBD5E1] text-xs font-mono font-semibold text-[#0D1326] shrink-0 select-none"
                    aria-label="Country code +91"
                  >
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    maxLength={10}
                    value={loginNationalMobile}
                    onChange={(e) => handleLoginMobileChange(e.target.value)}
                    placeholder="9876543210"
                    className="w-full min-w-0 px-3.5 py-2.5 text-sm font-mono text-[#0D1326] focus:outline-none bg-transparent"
                  />
                </div>
              </div>

              {accessPolicy.requireCaptchaOnAuth && (
                <TurnstileWidget
                  key="turnstile-student-login"
                  siteKey={accessPolicy.turnstileSiteKey}
                  action="student_login"
                  resetKey={turnstileResetKey}
                  disabled={loading}
                  onTokenChange={setTurnstileToken}
                />
              )}

              <button
                type="submit"
                disabled={loading || (accessPolicy.requireCaptchaOnAuth && !turnstileToken)}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#1D6FA5] to-[#0F4C81] hover:opacity-95 text-white text-sm font-semibold disabled:opacity-60 disabled:cursor-not-allowed transition-opacity cursor-pointer shadow-md"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="w-4 h-4" />
                    <span>Sign In to Student Portal</span>
                  </>
                )}
              </button>

              <div className="rounded-xl border border-[#D2E5F5] bg-[#F4F9FD] p-3.5 flex items-start gap-2.5 text-[11px] text-[#1E3A5F] leading-relaxed">
                <Info className="w-4 h-4 text-[#0F4C81] shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="font-bold text-[#1E3A5F]">
                    Your Internship. Your Journey. Your Access.
                  </div>
                  <p>
                    Continue with the email address and mobile number you used during registration to securely access your Codex Solutions internship portal. Support:{' '}
                    <a
                      href={`mailto:${CODEX_ENTERPRISE.email}`}
                      className="font-semibold text-[#0F4C81] hover:underline"
                    >
                      {CODEX_ENTERPRISE.email}
                    </a>
                  </p>
                </div>
              </div>
            </form>
          ) : (
            /* ============================================================ */
            /* STUDENT REGISTRATION: 100% FREE DIRECT ENROLLMENT            */
            /* ============================================================ */
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div className="rounded-xl border border-[#D2E5F5] bg-[#F4F9FD] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#0D1326]">
                <Award className="w-4 h-4 text-[#0F4C81] shrink-0 mt-0.5" />
                <span>
                  <strong>100% Free Internship Registration:</strong> No registration fee or upfront payment. After completing all assigned tasks, a ₹{certificateFeeInr} certificate processing fee is required to receive your official completion certificate.
                </span>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={regForm.fullName}
                    onChange={(e) =>
                      setRegForm((p) => ({ ...p, fullName: e.target.value }))
                    }
                    placeholder="Enter your official full name"
                    className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326] focus:outline-none focus:border-[#0F4C81]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                    Mobile Number *
                  </label>
                  <div className="flex items-center rounded-xl border border-[#CBD5E1] bg-white focus-within:border-[#0F4C81] overflow-hidden">
                    <span
                      className="inline-flex items-center px-3 py-2.5 bg-[#F4F9FD] border-r border-[#CBD5E1] text-xs font-mono font-semibold text-[#0D1326] shrink-0 select-none"
                      aria-label="Country code +91"
                    >
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      required
                      maxLength={10}
                      value={regForm.nationalMobile}
                      onChange={(e) => handleRegMobileChange(e.target.value)}
                      placeholder="9876543210"
                      className="w-full min-w-0 px-3 py-2.5 text-sm font-mono text-[#0D1326] focus:outline-none bg-transparent"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  maxLength={160}
                  value={regForm.email}
                  onChange={(e) =>
                    setRegForm((p) => ({ ...p, email: e.target.value }))
                  }
                  placeholder="student@college.edu"
                  className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326] focus:outline-none focus:border-[#0F4C81]"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                    College / Institution Name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={regForm.college}
                    onChange={(e) =>
                      setRegForm((p) => ({ ...p, college: e.target.value }))
                    }
                    placeholder="Engineering College / University"
                    className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326] focus:outline-none focus:border-[#0F4C81]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                    Degree / Department
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={regForm.degree}
                    onChange={(e) =>
                      setRegForm((p) => ({ ...p, degree: e.target.value }))
                    }
                    placeholder="B.E. CSE / B.Tech IT / MCA"
                    className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326] focus:outline-none focus:border-[#0F4C81]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                  Internship Domain *
                </label>
                <select
                  required
                  value={regForm.internshipDomain}
                  onChange={(e) =>
                    setRegForm((p) => ({
                      ...p,
                      internshipDomain: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0D1326] focus:outline-none focus:border-[#0F4C81]"
                >
                  {domains.map((dom) => (
                    <option key={dom} value={dom}>
                      {dom}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                  Registration Details (Year / Semester / Goals)
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={regForm.registrationDetails}
                  onChange={(e) =>
                    setRegForm((p) => ({
                      ...p,
                      registrationDetails: e.target.value,
                    }))
                  }
                  placeholder="Current year, semester, or learning objectives..."
                  className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0D1326] focus:outline-none focus:border-[#0F4C81]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                  Referral Code (Optional)
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={regForm.referredByCode}
                  onChange={(e) =>
                    setRegForm((p) => ({
                      ...p,
                      referredByCode: e.target.value.toUpperCase(),
                    }))
                  }
                  placeholder="e.g. COD-XXXXXXXX"
                  className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2 text-sm font-mono text-[#0D1326] focus:outline-none focus:border-[#0F4C81]"
                />
              </div>

              {accessPolicy.requireCaptchaOnAuth && (
                <TurnstileWidget
                  key="turnstile-student-register"
                  siteKey={accessPolicy.turnstileSiteKey}
                  action="student_register"
                  resetKey={turnstileResetKey}
                  disabled={loading}
                  onTokenChange={setTurnstileToken}
                />
              )}

              <button
                type="submit"
                disabled={loading || (accessPolicy.requireCaptchaOnAuth && !turnstileToken)}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#1D6FA5] to-[#0F4C81] hover:opacity-95 text-white text-sm font-semibold disabled:opacity-60 disabled:cursor-not-allowed transition-opacity cursor-pointer shadow-md"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Registering Account...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Complete Free Registration</span>
                  </>
                )}
              </button>

              <p className="text-[11px] text-center text-[#64748B] pt-1 leading-relaxed">
                Registration &amp; onboarding inquiries:{' '}
                <a
                  href={`mailto:${CODEX_ENTERPRISE.email}`}
                  className="font-semibold text-[#0F4C81] hover:underline"
                >
                  {CODEX_ENTERPRISE.email}
                </a>
              </p>
            </form>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}
