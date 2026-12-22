import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  FileText,
  GraduationCap,
  Loader2,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { CODEX_ENTERPRISE } from '../data/curriculum';
import {
  apiFetchPublicAccessPolicy,
  apiLoginStudent,
  apiRegisterStudent,
} from '../firebase';
import type {
  InternshipDomain,
  InternshipStudent,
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

/* -------------------------------------------------------------------------- */
/* Shared Portal Chrome & Brand Mark                                          */
/* -------------------------------------------------------------------------- */

interface PortalBrandStripProps {
  backHref: string;
  backLabel: string;
  onNavigatePath: (path: string) => void;
}

function PortalSubNav({
  backHref,
  backLabel,
  onNavigatePath,
}: PortalBrandStripProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#DCE7F2]">
      <button
        type="button"
        onClick={() => onNavigatePath(backHref)}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#1E3A5F] hover:text-[#1D4ED8] transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-md"
      >
        <ArrowLeft className="w-4 h-4 shrink-0" />
        <span>{backLabel}</span>
      </button>

      <div className="flex items-center gap-3 text-xs text-[#475569]">
        <span className="font-semibold text-[#0B1F44] tracking-wide whitespace-nowrap">
          CODEX SKILLS
        </span>
        <span aria-hidden="true" className="text-[#94A3B8]">
          ·
        </span>
        <span className="whitespace-nowrap">Solutions and Technologies</span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. Student Portal Landing Page: /student-portal                            */
/* -------------------------------------------------------------------------- */

interface StudentPortalLandingPageProps {
  student: InternshipStudent | null;
  certificateFeeInr: number;
  onNavigatePath: (path: string) => void;
}

export function StudentPortalLandingPage({
  student,
  certificateFeeInr,
  onNavigatePath,
}: StudentPortalLandingPageProps) {
  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#F4F7FB]">
      {/* Top Navy & Royal Blue Hero Header */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#06101F] via-[#0B1F44] to-[#163F9E] text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          aria-hidden="true"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <div className="relative max-w-6xl mx-auto px-5 sm:px-8 pt-12 pb-24 sm:pt-16 sm:pb-28">
          <div className="max-w-2xl codex-modal-enter">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#BFDBFE] mb-4">
              <span className="tracking-wide">CODEX SKILLS</span>
              <span aria-hidden="true">·</span>
              <span>Solutions and Technologies</span>
              <span aria-hidden="true">·</span>
              <span>Student Portal</span>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12] text-balance">
              Your Internship Portal
            </h1>
            <p className="mt-4 text-base sm:text-lg text-[#DBEAFE] leading-relaxed max-w-xl">
              Register as a new intern or sign in to access your assigned modules, submit projects, and download verified credentials.
            </p>
          </div>
        </div>
      </section>

      {/* Two Visually Distinct Option Cards */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 -mt-14 pb-16 sm:pb-24 relative z-10">
        {student && (
          <div className="mb-6 bg-white border border-[#DCE7F2] rounded-xl px-5 py-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 codex-modal-enter">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#0B1F44]">
                Signed in as {student.fullName}
              </p>
              <p className="text-xs text-[#475569] mt-0.5 truncate">
                {student.email} · {student.internshipDomain}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigatePath('/student-dashboard')}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F44] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
            >
              <span>Open Dashboard</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-stretch">
          {/* Card 1: New Student Registration (Deep Navy / Royal Blue Focal Card) */}
          <article className="group flex flex-col justify-between rounded-2xl bg-gradient-to-br from-[#0B1F44] via-[#12316B] to-[#1D4ED8] text-white p-7 sm:p-10 shadow-xl transition-transform duration-200 hover:-translate-y-1 codex-modal-enter">
            <div>
              <div className="w-14 h-14 rounded-xl bg-white/15 flex items-center justify-center mb-7">
                <UserPlus className="w-7 h-7 text-white" />
              </div>

              <div className="text-xs font-medium text-[#BFDBFE] mb-2">
                New Applicants · 100% Free Registration
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white leading-snug">
                New Student Registration
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#E2E8F0] leading-relaxed max-w-md">
                Start your internship journey by registering as a new student.
              </p>

              <ul className="mt-7 pt-6 border-t border-white/15 space-y-3 text-sm text-[#DBEAFE]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#93C5FD] shrink-0 mt-0.5" />
                  <span>Zero registration fee to enroll in your chosen track</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#93C5FD] shrink-0 mt-0.5" />
                  <span>Instant official Offer Letter PDF upon registration</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#93C5FD] shrink-0 mt-0.5" />
                  <span>
                    Optional QR-verified certificate (₹{certificateFeeInr}) after task completion
                  </span>
                </li>
              </ul>
            </div>

            <div className="mt-9">
              <button
                type="button"
                onClick={() => onNavigatePath('/student-register')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-white hover:bg-[#EFF6FF] text-[#0B1F44] text-sm font-bold shadow-md transition-colors cursor-pointer min-h-[48px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#12316B]"
              >
                <span>Register Now</span>
                <ArrowRight className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </div>
          </article>

          {/* Card 2: Student Login (Crisp White Elevated Card) */}
          <article className="group flex flex-col justify-between rounded-2xl bg-white border border-[#DCE7F2] text-[#0B1F44] p-7 sm:p-10 shadow-lg transition-transform duration-200 hover:-translate-y-1 codex-modal-enter">
            <div>
              <div className="w-14 h-14 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center mb-7">
                <LogIn className="w-7 h-7" />
              </div>

              <div className="text-xs font-medium text-[#1D4ED8] mb-2">
                Returning Interns · Direct Access
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1F44] leading-snug">
                Student Login
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#475569] leading-relaxed max-w-md">
                Already registered? Login to access your internship dashboard.
              </p>

              <ul className="mt-7 pt-6 border-t border-[#E2E8F0] space-y-3 text-sm text-[#334155]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                  <span>Sign in with your registered email and mobile number</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                  <span>Track progress, submit projects, and view task feedback</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                  <span>Access Offer Letter, LOR, and verified completion certificate</span>
                </li>
              </ul>
            </div>

            <div className="mt-9">
              <button
                type="button"
                onClick={() => onNavigatePath('/student-login')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-bold shadow-md transition-colors cursor-pointer min-h-[48px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
              >
                <span>Login Now</span>
                <ArrowRight className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </div>
          </article>
        </div>

        {/* Quiet Footer Utility Row */}
        <div className="mt-10 pt-6 border-t border-[#DCE7F2] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs sm:text-sm text-[#475569]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <button
              type="button"
              onClick={() => onNavigatePath('/verify-certificate')}
              className="hover:text-[#1D4ED8] font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              Verify a Certificate
            </button>
            <span aria-hidden="true" className="text-[#CBD5E1]">
              ·
            </span>
            <button
              type="button"
              onClick={() => onNavigatePath('/internships')}
              className="hover:text-[#1D4ED8] font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              Explore Internship Tracks
            </button>
            <span aria-hidden="true" className="text-[#CBD5E1]">
              ·
            </span>
            <button
              type="button"
              onClick={() => onNavigatePath('/')}
              className="hover:text-[#1D4ED8] font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              Back to Home
            </button>
          </div>
          <div>
            Support:{' '}
            <a
              href={`mailto:${CODEX_ENTERPRISE.email}`}
              className="font-semibold text-[#0B1F44] hover:text-[#1D4ED8] hover:underline"
            >
              {CODEX_ENTERPRISE.email}
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Dedicated Registration Page: /student-register                          */
/* -------------------------------------------------------------------------- */

interface StudentRegisterPageProps {
  initialDomain?: InternshipDomain;
  certificateFeeInr: number;
  domains: string[];
  onNavigatePath: (path: string) => void;
  onAuthenticated: (session: StudentSessionData, isNewRegistration: boolean) => void;
}

export function StudentRegisterPage({
  initialDomain,
  certificateFeeInr,
  domains,
  onNavigatePath,
  onAuthenticated,
}: StudentRegisterPageProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [accessPolicy, setAccessPolicy] = useState<PublicAccessPolicy>(
    DEFAULT_PUBLIC_ACCESS_POLICY
  );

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
    void apiFetchPublicAccessPolicy().then((policy) => setAccessPolicy(policy));
    const params =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search)
        : new URLSearchParams();
    const urlRef = (params.get('ref') || '').trim().toUpperCase();
    const urlDomain = (params.get('domain') || '').trim();
    const resolvedDomain =
      initialDomain ||
      (urlDomain && domains.includes(urlDomain) ? urlDomain : undefined);

    setRegForm((prev) => ({
      ...prev,
      internshipDomain:
        resolvedDomain ||
        (domains.length > 0 && !domains.includes(prev.internshipDomain)
          ? domains[0]
          : prev.internshipDomain),
      referredByCode: prev.referredByCode || urlRef,
    }));
  }, [initialDomain, domains]);

  const handleRegMobileChange = (rawValue: string) => {
    const cleaned = sanitizeNationalMobileInput(DEFAULT_PHONE_COUNTRY, rawValue);
    setRegForm((p) => ({
      ...p,
      nationalMobile: cleaned.nationalDigits.slice(0, 10),
    }));
  };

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
        certificatePreference: 'requested',
        referredByCode: regForm.referredByCode.trim().toUpperCase() || undefined,
      });
      onAuthenticated(session, true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Registration could not be completed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#F4F7FB] py-8 sm:py-12 px-4 sm:px-8">
      <div className="max-w-6xl mx-auto">
        <PortalSubNav
          backHref="/student-portal"
          backLabel="Back to Student Portal"
          onNavigatePath={onNavigatePath}
        />

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch codex-modal-enter">
          {/* Left Navy Overview Panel */}
          <aside className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-[#06101F] via-[#0B1F44] to-[#163F9E] text-white p-7 sm:p-9 flex flex-col justify-between shadow-lg">
            <div>
              <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center mb-6">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <p className="text-xs font-medium text-[#BFDBFE] mb-2">
                CODEX SKILLS · Free Internship Program
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight text-balance">
                New Student Registration
              </h1>
              <p className="mt-3 text-sm text-[#DBEAFE] leading-relaxed">
                Enroll in a structured 30-day online virtual internship with guided tasks, project review, and verifiable completion credentials.
              </p>

              <div className="mt-8 pt-6 border-t border-white/15 space-y-5">
                <div className="flex items-start gap-3">
                  <FileText className="w-5 h-5 text-[#93C5FD] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-sm font-semibold text-white">
                      100% Free Registration
                    </h2>
                    <p className="text-xs text-[#CBD5E1] mt-0.5 leading-relaxed">
                      No upfront payment or hidden fees. Receive your official Offer Letter immediately inside your dashboard.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Award className="w-5 h-5 text-[#93C5FD] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-sm font-semibold text-white">
                      Optional Verified Certificate
                    </h2>
                    <p className="text-xs text-[#CBD5E1] mt-0.5 leading-relaxed">
                      After completing all assigned modules, a ₹{certificateFeeInr} certificate processing fee unlocks your QR-verifiable completion certificate.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#93C5FD] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-sm font-semibold text-white">
                      Authorized Student Verification
                    </h2>
                    <p className="text-xs text-[#CBD5E1] mt-0.5 leading-relaxed">
                      Registrations are validated securely against our authorized student email and mobile allowlist.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 text-sm">
              <span className="text-[#DBEAFE]">Already registered?</span>
              <button
                type="button"
                onClick={() => onNavigatePath('/student-login')}
                className="inline-flex items-center gap-1.5 font-semibold text-white hover:text-[#93C5FD] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Login Now</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </aside>

          {/* Right Crisp White Registration Form Card */}
          <section className="lg:col-span-7 rounded-2xl bg-white border border-[#DCE7F2] p-6 sm:p-9 shadow-sm">
            <div className="mb-6">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B1F44] tracking-tight">
                Complete Your Student Profile
              </h2>
              <p className="mt-1 text-sm text-[#475569]">
                Use the official name you want displayed on your Offer Letter and Certificate.
              </p>
            </div>

            {accessPolicy.restrictToAuthorized && (
              <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs sm:text-sm leading-relaxed text-amber-900 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <span>
                  Only authorized email addresses and mobile numbers are permitted to register on this portal.
                </span>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm leading-relaxed text-rose-800 flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="reg-full-name"
                    className="block text-xs font-semibold text-[#0B1F44] mb-1.5"
                  >
                    Full Name *
                  </label>
                  <input
                    id="reg-full-name"
                    type="text"
                    autoComplete="name"
                    required
                    maxLength={120}
                    value={regForm.fullName}
                    onChange={(e) =>
                      setRegForm((p) => ({ ...p, fullName: e.target.value }))
                    }
                    placeholder="Enter your official full name"
                    className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326] placeholder-[#94A3B8] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 transition-colors min-h-[44px]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-mobile"
                    className="block text-xs font-semibold text-[#0B1F44] mb-1.5"
                  >
                    Mobile Number *
                  </label>
                  <div className="flex items-center rounded-xl border border-[#CBD5E1] bg-white focus-within:border-[#1D4ED8] focus-within:ring-2 focus-within:ring-[#1D4ED8]/15 overflow-hidden transition-colors min-h-[44px]">
                    <span
                      className="inline-flex items-center px-3 py-2.5 bg-[#F4F7FB] border-r border-[#CBD5E1] text-xs font-mono font-semibold text-[#0B1F44] shrink-0 select-none self-stretch"
                      aria-label="Country code +91"
                    >
                      +91
                    </span>
                    <input
                      id="reg-mobile"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      required
                      maxLength={10}
                      value={regForm.nationalMobile}
                      onChange={(e) => handleRegMobileChange(e.target.value)}
                      placeholder="9876543210"
                      className="w-full min-w-0 px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0D1326] placeholder-[#94A3B8] focus:outline-none bg-transparent"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-xs font-semibold text-[#0B1F44] mb-1.5"
                >
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={160}
                    value={regForm.email}
                    onChange={(e) =>
                      setRegForm((p) => ({ ...p, email: e.target.value }))
                    }
                    placeholder="student@college.edu"
                    className="w-full rounded-xl border border-[#CBD5E1] pl-10 pr-4 py-2.5 text-sm text-[#0D1326] placeholder-[#94A3B8] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 transition-colors min-h-[44px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="reg-college"
                    className="block text-xs font-semibold text-[#0B1F44] mb-1.5"
                  >
                    College / Institution Name *
                  </label>
                  <input
                    id="reg-college"
                    type="text"
                    autoComplete="organization"
                    required
                    maxLength={160}
                    value={regForm.college}
                    onChange={(e) =>
                      setRegForm((p) => ({ ...p, college: e.target.value }))
                    }
                    placeholder="Engineering College / University"
                    className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326] placeholder-[#94A3B8] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 transition-colors min-h-[44px]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-degree"
                    className="block text-xs font-semibold text-[#0B1F44] mb-1.5"
                  >
                    Degree / Department
                  </label>
                  <input
                    id="reg-degree"
                    type="text"
                    maxLength={120}
                    value={regForm.degree}
                    onChange={(e) =>
                      setRegForm((p) => ({ ...p, degree: e.target.value }))
                    }
                    placeholder="B.E. CSE / B.Tech IT / MCA"
                    className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326] placeholder-[#94A3B8] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 transition-colors min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-domain"
                  className="block text-xs font-semibold text-[#0B1F44] mb-1.5"
                >
                  Internship Domain *
                </label>
                <select
                  id="reg-domain"
                  required
                  value={regForm.internshipDomain}
                  onChange={(e) =>
                    setRegForm((p) => ({
                      ...p,
                      internshipDomain: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0D1326] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 transition-colors min-h-[44px]"
                >
                  {domains.map((dom) => (
                    <option key={dom} value={dom}>
                      {dom}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="reg-details"
                  className="block text-xs font-semibold text-[#0B1F44] mb-1.5"
                >
                  Registration Details (Year / Semester / Goals)
                </label>
                <textarea
                  id="reg-details"
                  rows={3}
                  maxLength={500}
                  value={regForm.registrationDetails}
                  onChange={(e) =>
                    setRegForm((p) => ({
                      ...p,
                      registrationDetails: e.target.value,
                    }))
                  }
                  placeholder="Current year, semester, or learning objectives..."
                  className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326] placeholder-[#94A3B8] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-referral"
                  className="block text-xs font-semibold text-[#0B1F44] mb-1.5"
                >
                  Referral Code (Optional)
                </label>
                <input
                  id="reg-referral"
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
                  className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm font-mono text-[#0D1326] placeholder-[#94A3B8] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 transition-colors min-h-[44px]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#0B1F44] via-[#12316B] to-[#1D4ED8] hover:opacity-95 text-white text-sm font-bold disabled:opacity-60 disabled:cursor-not-allowed transition-opacity cursor-pointer shadow-md min-h-[48px]"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>Registering Account...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4 shrink-0" />
                    <span>Complete Free Registration</span>
                  </>
                )}
              </button>

              <p className="text-xs text-center text-[#64748B] pt-2 leading-relaxed">
                Need help with registration?{' '}
                <a
                  href={`mailto:${CODEX_ENTERPRISE.email}`}
                  className="font-semibold text-[#1D4ED8] hover:underline"
                >
                  {CODEX_ENTERPRISE.email}
                </a>
              </p>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Dedicated Student Login Page: /student-login                            */
/* -------------------------------------------------------------------------- */

interface StudentLoginPageProps {
  onNavigatePath: (path: string) => void;
  onAuthenticated: (session: StudentSessionData, isNewRegistration: boolean) => void;
}

export function StudentLoginPage({
  onNavigatePath,
  onAuthenticated,
}: StudentLoginPageProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [accessPolicy, setAccessPolicy] = useState<PublicAccessPolicy>(
    DEFAULT_PUBLIC_ACCESS_POLICY
  );
  const [loginEmail, setLoginEmail] = useState('');
  const [loginNationalMobile, setLoginNationalMobile] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  useEffect(() => {
    void apiFetchPublicAccessPolicy().then((policy) => setAccessPolicy(policy));
  }, []);

  const handleLoginMobileChange = (rawValue: string) => {
    const cleaned = sanitizeNationalMobileInput(DEFAULT_PHONE_COUNTRY, rawValue);
    setLoginNationalMobile(cleaned.nationalDigits.slice(0, 10));
  };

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

    setLoading(true);
    try {
      const session = await apiLoginStudent(email, phoneResult.e164, rememberMe);
      onAuthenticated(session, false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not log in. Verify your registered email and mobile number.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#F4F7FB] py-8 sm:py-12 px-4 sm:px-8">
      <div className="max-w-5xl mx-auto">
        <PortalSubNav
          backHref="/student-portal"
          backLabel="Back to Student Portal"
          onNavigatePath={onNavigatePath}
        />

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch codex-modal-enter">
          {/* Left Navy Branding Panel */}
          <aside className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-[#06101F] via-[#0B1F44] to-[#163F9E] text-white p-7 sm:p-9 flex flex-col justify-between shadow-lg">
            <div>
              <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center mb-6">
                <Lock className="w-6 h-6 text-white" />
              </div>
              <p className="text-xs font-medium text-[#BFDBFE] mb-2">
                CODEX SKILLS · Student Workspace
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight text-balance">
                Student Login
              </h1>
              <p className="mt-3 text-sm text-[#DBEAFE] leading-relaxed">
                Sign in securely using the email address and mobile number you registered with to continue your internship journey.
              </p>

              <ul className="mt-8 pt-6 border-t border-white/15 space-y-3 text-sm text-[#DBEAFE]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#93C5FD] shrink-0 mt-0.5" />
                  <span>No password or OTP required</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#93C5FD] shrink-0 mt-0.5" />
                  <span>Submit tasks and check completion status</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#93C5FD] shrink-0 mt-0.5" />
                  <span>Download Offer Letter, LOR, and certificates</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-6 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 text-sm">
              <span className="text-[#DBEAFE]">New to Codex?</span>
              <button
                type="button"
                onClick={() => onNavigatePath('/student-register')}
                className="inline-flex items-center gap-1.5 font-semibold text-white hover:text-[#93C5FD] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Register Now</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </aside>

          {/* Right Crisp White Login Form Card */}
          <section className="lg:col-span-7 rounded-2xl bg-white border border-[#DCE7F2] p-6 sm:p-10 shadow-sm flex flex-col justify-center">
            <div className="mb-6">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B1F44] tracking-tight">
                Access Your Internship Dashboard
              </h2>
              <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">
                Enter your registered <strong>email address</strong> and{' '}
                <strong>10-digit mobile number</strong> to continue.
              </p>
            </div>

            {accessPolicy.restrictToAuthorized && (
              <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs sm:text-sm leading-relaxed text-amber-900 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <span>
                  Only authorized email addresses and mobile numbers are permitted to access this portal.
                </span>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm leading-relaxed text-rose-800 flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold text-[#0B1F44] mb-1.5"
                >
                  Registered Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="student@college.edu"
                    className="w-full rounded-xl border border-[#CBD5E1] pl-10 pr-4 py-2.5 text-sm text-[#0D1326] placeholder-[#94A3B8] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 transition-colors min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-mobile"
                  className="block text-xs font-semibold text-[#0B1F44] mb-1.5"
                >
                  Registered Mobile Number *
                </label>
                <div className="flex items-center rounded-xl border border-[#CBD5E1] bg-white focus-within:border-[#1D4ED8] focus-within:ring-2 focus-within:ring-[#1D4ED8]/15 overflow-hidden transition-colors min-h-[44px]">
                  <span
                    className="inline-flex items-center px-3 py-2.5 bg-[#F4F7FB] border-r border-[#CBD5E1] text-xs font-mono font-semibold text-[#0B1F44] shrink-0 select-none self-stretch"
                    aria-label="Country code +91"
                  >
                    +91
                  </span>
                  <input
                    id="login-mobile"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    required
                    maxLength={10}
                    value={loginNationalMobile}
                    onChange={(e) => handleLoginMobileChange(e.target.value)}
                    placeholder="9876543210"
                    className="w-full min-w-0 px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0D1326] placeholder-[#94A3B8] focus:outline-none bg-transparent"
                  />
                </div>
              </div>

              <label
                htmlFor="login-remember-me"
                className="flex items-start gap-3 rounded-xl border border-[#DCE7F2] bg-[#F8FAFC] px-3.5 py-3 cursor-pointer select-none hover:border-[#93C5FD] transition-colors min-h-[44px]"
              >
                <input
                  id="login-remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#94A3B8] text-[#1D4ED8] accent-[#1D4ED8] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/40"
                />
                <span className="leading-snug">
                  <span className="block text-sm font-semibold text-[#0B1F44]">
                    Keep me signed in for 30 days
                  </span>
                  <span className="block text-xs text-[#64748B] mt-0.5">
                    Tick on your personal device. Leave unchecked to sign out when you close your browser.
                  </span>
                </span>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#0B1F44] via-[#12316B] to-[#1D4ED8] hover:opacity-95 text-white text-sm font-bold disabled:opacity-60 disabled:cursor-not-allowed transition-opacity cursor-pointer shadow-md min-h-[48px]"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4 shrink-0" />
                    <span>Login to Dashboard</span>
                  </>
                )}
              </button>
            </form>

            <div className="mt-7 pt-5 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
              <span>
                Need assistance?{' '}
                <a
                  href={`mailto:${CODEX_ENTERPRISE.email}`}
                  className="font-semibold text-[#1D4ED8] hover:underline"
                >
                  {CODEX_ENTERPRISE.email}
                </a>
              </span>
              <button
                type="button"
                onClick={() => onNavigatePath('/student-register')}
                className="font-semibold text-[#0B1F44] hover:text-[#1D4ED8] transition-colors cursor-pointer"
              >
                Create new account
              </button>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
