import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  Check,
  ChevronDown,
  Info,
  Loader2,
  Lock,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { apiLoginStudent, apiRegisterStudent } from '../firebase';
import type {
  CertificatePreference,
  InternshipDomain,
  StudentSessionData,
} from '../types';
import {
  buildE164Phone,
  DEFAULT_PHONE_COUNTRY,
  detectCountryFromNetwork,
  detectInitialPhoneCountry,
  PHONE_COUNTRIES,
  sanitizeNationalMobileInput,
  type PhoneCountry,
} from '../utils/phoneCountries';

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
  certificatePreference = 'free_only',
  certificateFeeInr = 100,
  domains,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [activeTab, setActiveTab] = useState<AuthModalTab>(initialTab);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginMobile, setLoginMobile] = useState('');

  // Country code detection (defaults to India +91 whenever uncertain)
  const [selectedCountry, setSelectedCountry] = useState<PhoneCountry>(
    () => detectInitialPhoneCountry().country || DEFAULT_PHONE_COUNTRY
  );
  const [countryTouched, setCountryTouched] = useState(false);
  const [countryDropdownOpen, setCountryDropdownOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const countryDropdownRef = useRef<HTMLDivElement>(null);

  // Registration fields
  const [regForm, setRegForm] = useState({
    fullName: '',
    email: '',
    nationalMobile: '',
    college: '',
    degree: '',
    internshipDomain:
      initialDomain || domains[0] || 'Full Stack Web Development',
    registrationDetails: '',
  });

  useEffect(() => {
    if (!open) {
      setCountryDropdownOpen(false);
      setCountrySearch('');
      setErrorMsg('');
      return;
    }
    setActiveTab(initialTab);
    setErrorMsg('');
    if (initialDomain) {
      setRegForm((prev) => ({ ...prev, internshipDomain: initialDomain }));
    } else if (
      domains.length > 0 &&
      !domains.includes(regForm.internshipDomain)
    ) {
      setRegForm((prev) => ({ ...prev, internshipDomain: domains[0] }));
    }
  }, [open, initialTab, initialDomain, domains]);

  // Background non-blocking IP country check (keeps India +91 if uncertain/offline)
  useEffect(() => {
    if (!open || countryTouched) return;
    const initial = detectInitialPhoneCountry();
    if (initial.confident) {
      setSelectedCountry(initial.country);
      return;
    }
    const controller = new AbortController();
    detectCountryFromNetwork(controller.signal).then((detected) => {
      if (detected && !countryTouched) {
        setSelectedCountry(detected);
      }
    });
    return () => controller.abort();
  }, [open, countryTouched]);

  // Close searchable country menu on outside click / Escape
  useEffect(() => {
    if (!countryDropdownOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        countryDropdownRef.current &&
        !countryDropdownRef.current.contains(e.target as Node)
      ) {
        setCountryDropdownOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCountryDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [countryDropdownOpen]);

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return PHONE_COUNTRIES;
    return PHONE_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.dialCode.includes(q) ||
        c.iso.toLowerCase().includes(q)
    );
  }, [countrySearch]);

  if (!open) return null;

  const handleMobileChange = (rawValue: string) => {
    const cleaned = sanitizeNationalMobileInput(selectedCountry, rawValue);
    if (cleaned.matchedCountry && cleaned.matchedCountry.iso !== selectedCountry.iso) {
      setSelectedCountry(cleaned.matchedCountry);
      setCountryTouched(true);
    }
    setRegForm((p) => ({ ...p, nationalMobile: cleaned.nationalDigits }));
  };

  // Direct Student Login: Authenticates with registered Email + Mobile number (NO OTP, NO password)
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const email = loginEmail.trim();
    const mobile = loginMobile.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErrorMsg('Please enter a valid registered email address.');
      return;
    }
    if (!mobile || mobile.replace(/\D/g, '').length < 8) {
      setErrorMsg('Please enter your registered mobile number.');
      return;
    }

    setLoading(true);
    try {
      const session = await apiLoginStudent(email, mobile);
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

  // Direct Student Registration: Registers with details + phone (NO OTP, NO password)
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

    const phoneResult = buildE164Phone(selectedCountry, regForm.nationalMobile);
    if (!phoneResult.valid) {
      setErrorMsg(phoneResult.error || 'Enter a valid mobile number.');
      return;
    }

    setLoading(true);
    try {
      const session = await apiRegisterStudent({
        fullName,
        email,
        mobile: phoneResult.e164,
        countryCode: phoneResult.countryCode,
        nationalMobile: phoneResult.nationalMobile,
        college,
        degree: regForm.degree.trim(),
        internshipDomain: regForm.internshipDomain,
        registrationDetails: regForm.registrationDetails.trim(),
        certificatePreference,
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
    <div className="fixed inset-0 z-50 bg-[#0D101B]/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="codex-modal-enter bg-white border border-[#ECE8F0] rounded-2xl max-w-xl w-full shadow-2xl overflow-visible my-6">
        {/* Top Burgundy/Slate Header */}
        <div className="bg-gradient-to-r from-[#0D101B] via-[#3A0A1E] to-[#9A144A] px-6 py-5 text-white flex items-start justify-between gap-4 border-b border-[#C2185B]/40 rounded-t-2xl">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#F9A8D4] font-semibold">
                CODEX SOLUTIONS & TECHNOLOGIES
              </span>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-[#FCECF3]/20 text-[#F9A8D4] border border-[#F9A8D4]/30">
                <ShieldCheck className="w-2.5 h-2.5" />
                Verified Portal
              </span>
            </div>
            <h2 className="font-display text-xl font-bold tracking-tight">
              {activeTab === 'login'
                ? 'Student Portal Sign In'
                : 'Internship Program Registration'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close portal dialog"
            className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-6 pt-5">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#FDF7FA] border border-[#F3DCE7]">
            <button
              type="button"
              onClick={() => {
                setActiveTab('login');
                setErrorMsg('');
              }}
              className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                activeTab === 'login'
                  ? 'bg-[#9A144A] text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#9A144A]'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              Student Login
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('register');
                setErrorMsg('');
              }}
              className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                activeTab === 'register'
                  ? 'bg-[#9A144A] text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#9A144A]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              New Registration
            </button>
          </div>
        </div>

        <div className="p-6">
          {errorMsg && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {activeTab === 'login' ? (
            /* ============================================================ */
            /* STUDENT LOGIN: DIRECT EMAIL + MOBILE (NO OTP / NO PASSWORD) */
            /* ============================================================ */
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                Sign in with your registered <strong>email address</strong> and{' '}
                <strong>mobile number</strong> to access your internship dashboard, submit tasks, and view your certificate.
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
                    placeholder="Enter your registered email address"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#CBD5E1] text-sm text-[#0D1326] focus:outline-none focus:border-[#9A144A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0D1326] mb-1.5">
                  Registered Mobile Number *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={loginMobile}
                    onChange={(e) => setLoginMobile(e.target.value)}
                    placeholder="e.g. +919876543210 or 9876543210"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#CBD5E1] text-sm font-mono text-[#0D1326] focus:outline-none focus:border-[#9A144A]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] hover:opacity-95 text-white text-sm font-semibold disabled:opacity-60 transition-opacity cursor-pointer shadow-md"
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

              <div className="rounded-xl border border-[#F3DCE7] bg-[#FDF7FA] p-3.5 flex items-start gap-2.5 text-[11px] text-[#5B213B] leading-relaxed">
                <Info className="w-4 h-4 text-[#9A144A] shrink-0 mt-0.5" />
                <span>
                  <strong>Secure Student Authentication:</strong> Fast, passwordless access verified directly against your Codex Solutions registration in Firebase Firestore.
                </span>
              </div>
            </form>
          ) : (
            /* ============================================================ */
            /* STUDENT REGISTRATION: DIRECT ENROLLMENT                      */
            /* ============================================================ */
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div className="rounded-xl border border-[#F3DCE7] bg-[#FDF7FA] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#0D1326]">
                <Award className="w-4 h-4 text-[#9A144A] shrink-0 mt-0.5" />
                <span>
                  {certificatePreference === 'requested' ? (
                    <>
                      <strong>Internship + Optional Certificate Track:</strong> Participation is 100% free. The optional ₹{certificateFeeInr} completion certificate processing fee applies only after finishing all required tasks.
                    </>
                  ) : (
                    <>
                      <strong>Free Internship Participation:</strong> Register and complete your internship for free. An optional certificate remains available after completion if you decide to request it.
                    </>
                  )}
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
                    className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326] focus:outline-none focus:border-[#9A144A]"
                  />
                </div>
                <div className="relative" ref={countryDropdownRef}>
                  <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                    Mobile Number *
                  </label>
                  <div className="flex items-center rounded-xl border border-[#CBD5E1] bg-white focus-within:border-[#9A144A] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => {
                        setCountryDropdownOpen((prev) => !prev);
                        setCountrySearch('');
                      }}
                      aria-label="Select country dialing code"
                      aria-expanded={countryDropdownOpen}
                      className="flex items-center gap-1 px-2.5 py-2.5 bg-[#FDF7FA] border-r border-[#CBD5E1] text-xs font-mono font-semibold text-[#0D1326] hover:bg-[#FCECF3] shrink-0 cursor-pointer"
                    >
                      <span className="text-sm leading-none" aria-hidden="true">
                        {selectedCountry.flag}
                      </span>
                      <span>{selectedCountry.dialCode}</span>
                      <ChevronDown className="w-3 h-3 text-[#64748B]" />
                    </button>
                    <input
                      type="tel"
                      inputMode="numeric"
                      required
                      maxLength={18}
                      value={regForm.nationalMobile}
                      onChange={(e) => handleMobileChange(e.target.value)}
                      placeholder={selectedCountry.placeholder}
                      className="w-full min-w-0 px-3 py-2.5 text-sm font-mono text-[#0D1326] focus:outline-none bg-transparent"
                    />
                  </div>

                  {countryDropdownOpen && (
                    <div className="absolute right-0 sm:left-0 top-full mt-1.5 w-72 max-w-[calc(100vw-3rem)] rounded-xl border border-[#ECE8F0] bg-white shadow-xl z-50 overflow-hidden">
                      <div className="p-2 border-b border-[#ECE8F0] bg-[#FDF7FA]">
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            autoFocus
                            value={countrySearch}
                            onChange={(e) => setCountrySearch(e.target.value)}
                            placeholder="Search country or +code..."
                            className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg border border-[#CBD5E1] bg-white text-[#0D1326] focus:outline-none focus:border-[#9A144A]"
                          />
                        </div>
                      </div>
                      <ul className="max-h-52 overflow-y-auto py-1 divide-y divide-slate-50">
                        {filteredCountries.length === 0 ? (
                          <li className="px-3 py-2.5 text-xs text-[#64748B]">
                            No matching country found
                          </li>
                        ) : (
                          filteredCountries.map((country) => {
                            const isSelected =
                              country.iso === selectedCountry.iso;
                            return (
                              <li key={country.iso}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedCountry(country);
                                    setCountryTouched(true);
                                    setCountryDropdownOpen(false);
                                    setCountrySearch('');
                                  }}
                                  className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                    isSelected
                                      ? 'bg-[#FDF2F6] text-[#9A144A] font-semibold'
                                      : 'text-[#0D1326] hover:bg-slate-50'
                                  }`}
                                >
                                  <span className="flex items-center gap-2 min-w-0">
                                    <span className="text-sm leading-none shrink-0">
                                      {country.flag}
                                    </span>
                                    <span className="truncate">
                                      {country.name}
                                    </span>
                                  </span>
                                  <span className="flex items-center gap-1.5 font-mono text-[11px] text-[#64748B] shrink-0">
                                    {country.dialCode}
                                    {isSelected && (
                                      <Check className="w-3.5 h-3.5 text-[#9A144A]" />
                                    )}
                                  </span>
                                </button>
                              </li>
                            );
                          })
                        )}
                      </ul>
                    </div>
                  )}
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
                  className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326] focus:outline-none focus:border-[#9A144A]"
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
                    className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326] focus:outline-none focus:border-[#9A144A]"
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
                    className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326] focus:outline-none focus:border-[#9A144A]"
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
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0D1326] focus:outline-none focus:border-[#9A144A]"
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
                  placeholder="Optional: Current year, semester, or learning objectives..."
                  className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0D1326] focus:outline-none focus:border-[#9A144A]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] hover:opacity-95 text-white text-sm font-semibold disabled:opacity-60 transition-opacity cursor-pointer shadow-md"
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
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
