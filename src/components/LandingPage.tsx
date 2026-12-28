import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  Check,
  ChevronRight,
  Code2,
  Compass,
  ExternalLink,
  FolderGit2,
  Globe,
  GraduationCap,
  Layers,
  Loader2,
  LogIn,
  Mail,
  Megaphone,
  PenTool,
  Phone,
  QrCode,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Target,
  TrendingUp,
  Workflow,
} from 'lucide-react';
import {
  BRAND_ASSETS,
  CODEX_ENTERPRISE,
  computeInclusive30DayPeriod,
  formatCertificateIdDisplay,
  formatInternshipDateDisplay,
  getModulesForDomain,
} from '../data/curriculum';
import { INTERNSHIP_TRACKS } from '../data/internshipTracks';
import {
  submitConsultationRequest,
  verifyCertificateById,
} from '../firebase';
import {
  AcademicReachSection,
  TechnologiesMarqueeSection,
} from './BrandMarquees';
import { LinkedInIcon } from './LinkedInIcon';
import { PUBLIC_FAQ_ITEMS } from '../seo';
import { PublicFooter } from './PublicInfoPages';
import { RealisticSnowfall } from './RealisticSnowfall';
import { WinterInternshipNote } from './WinterInternshipNote';
import { AnimatedCounter, ScrollReveal } from './ScrollReveal';
import { FlagshipShowcaseSection } from './FlagshipShowcaseSection';
import { SpotlightCard } from './SpotlightCard';
import { CompanyProfileVideo } from './CompanyProfileVideo';
import { GlobalDeliveryMap } from './GlobalDeliveryMap';
import type {
  CertificateRecord,
  InternshipDomain,
  WebsiteSettings,
} from '../types';

interface LandingPageProps {
  settings: WebsiteSettings;
  initialVerifyId?: string;
  onOpenLogin: () => void;
  onStartRegistration: (domain?: string) => void;
  onNavigatePath?: (path: string) => void;
  onNotify: (msg: string) => void;
}

const HERO_FEATURED_TRACKS: Array<{
  tag: string;
  title: string;
  domain: InternshipDomain;
  meta: string;
}> = [
  {
    tag: 'REACT & NODE.JS',
    title: 'Full Stack Web Development',
    domain: 'Full Stack Web Development',
    meta: '4 Modules · Capstone Track',
  },
  {
    tag: 'PYTHON & NEURAL NETS',
    title: 'AI & Machine Learning',
    domain: 'AI & Machine Learning',
    meta: '4 Modules · Capstone Track',
  },
  {
    tag: 'MODERN FRONTEND',
    title: 'Web Development',
    domain: 'Web Development',
    meta: '4 Modules · Capstone Track',
  },
  {
    tag: 'ANALYTICS & SQL',
    title: 'Data Science',
    domain: 'Data Science',
    meta: '4 Modules · Capstone Track',
  },
];

const REFERENCE_SERVICES: Array<{
  title: string;
  desc: string;
  icon: typeof Globe;
  detailPath?: string;
}> = [
  {
    title: 'Web Development',
    desc: 'Responsive corporate websites, portals, and full-stack React applications engineered with semantic HTML, fast loading pipelines, and technical SEO.',
    icon: Globe,
    detailPath: '/services/web-development',
  },
  {
    title: 'Mobile Application Development',
    desc: 'Mobile-first web and cross-platform application experiences crafted for reliable touch ergonomics, responsive layouts, and API synchronization.',
    icon: Smartphone,
    detailPath: '/services/mobile-app-development',
  },
  {
    title: 'Software Development',
    desc: 'Custom CRM platforms, student portals, and role-based operational software aligned cleanly with your internal business workflows.',
    icon: Code2,
    detailPath: '/services/software-development',
  },
  {
    title: 'UI/UX Design',
    desc: 'Structured user journeys, consistent component libraries, crisp accessible typography, and visual product prototypes before rollout.',
    icon: PenTool,
  },
  {
    title: 'AI Integration',
    desc: 'Practical integration of generative AI capabilities, structured prompt workflows, and server-proxied intelligent assistants inside software.',
    icon: Bot,
    detailPath: '/services/ai-automation',
  },
  {
    title: 'Automation',
    desc: 'End-to-end business process automation replacing manual onboarding, A4 PDF generation, and QR verification with dependable pipelines.',
    icon: Workflow,
    detailPath: '/services/ai-automation',
  },
  {
    title: 'Digital Solutions',
    desc: 'Integrated cloud databases, serverless edge architectures on Cloudflare Workers, Firebase security rules, and Razorpay checkout flows.',
    icon: Layers,
  },
  {
    title: 'Technical Consulting',
    desc: 'Architecture reviews, stack selection, security hardening audits, and Core Web Vitals optimization guidance for growing teams.',
    icon: Compass,
  },
];

const COMMITMENT_ITEMS = [
  {
    num: '01',
    title: 'Result Focused',
    desc: 'We focus on measurable engineering outcomes that drive real operational growth for your business.',
  },
  {
    num: '02',
    title: 'Reliable & Secure',
    desc: 'Your data and application workflows are protected with structured role-based rules and transparent processes.',
  },
  {
    num: '03',
    title: 'Skilled Execution',
    desc: 'Dedicated engineering attention focused on clean TypeScript codebases, predictable releases, and maintainable systems.',
  },
  {
    num: '04',
    title: 'Innovative Approach',
    desc: 'We apply modern full-stack frameworks, edge computing, and AI integration to solve real business challenges.',
  },
  {
    num: '05',
    title: 'On-Time Delivery',
    desc: 'We value clear project scopes and structured milestone delivery without compromising stability.',
  },
  {
    num: '06',
    title: 'Ongoing Support',
    desc: 'Dedicated post-launch maintenance, technical assistance, and continuous performance optimization.',
  },
];

const PRIMARY_INDUSTRIES = [
  'Education',
  'Healthcare',
  'Retail & E-Commerce',
  'Corporate & Enterprises',
  'Startups',
  'Real Estate & Construction',
  'Food & Hospitality',
  'Events & Entertainment',
];

const EXTRA_INDUSTRIES = [
  'FinTech & Banking',
  'Logistics & Supply Chain',
  'SaaS & Cloud Platforms',
  'Manufacturing & IoT',
];

const ROTATING_CLIENT_SPECIALTIES = [
  'Web & Full-Stack Platforms',
  'AI Integration & Automation',
  'Custom Business Software',
  'Mobile Applications',
  'Virtual Tech Internships',
];

export function LandingPage({
  settings,
  initialVerifyId = '',
  onOpenLogin,
  onStartRegistration,
  onNavigatePath,
  onNotify,
}: LandingPageProps) {
  const domains =
    settings.domains.length > 0
      ? settings.domains
      : ['Full Stack Web Development'];
  const [selectedTrack, setSelectedTrack] = useState<InternshipDomain>(
    domains[0]
  );
  const [showMoreIndustries, setShowMoreIndustries] = useState(false);

  const [certQuery, setCertQuery] = useState(initialVerifyId);
  const [verifying, setVerifying] = useState(false);
  const [verifyChecked, setVerifyChecked] = useState(false);
  const [verifiedCert, setVerifiedCert] = useState<CertificateRecord | null>(
    null
  );

  const [consultForm, setConsultForm] = useState({
    fullName: '',
    email: '',
    company: '',
    details: '',
    website: '',
  });
  const [consultSubmitting, setConsultSubmitting] = useState(false);
  const [consultSubmittedId, setConsultSubmittedId] = useState('');
  const [consultError, setConsultError] = useState('');
  const [lastSubmitAt, setLastSubmitAt] = useState(0);
  const [specialtyIdx, setSpecialtyIdx] = useState(0);

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setSpecialtyIdx((prev) => (prev + 1) % ROTATING_CLIENT_SPECIALTIES.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (domains.length > 0 && !domains.includes(selectedTrack)) {
      setSelectedTrack(domains[0]);
    }
  }, [domains, selectedTrack]);

  useEffect(() => {
    if (!initialVerifyId) return;
    let active = true;
    setCertQuery(initialVerifyId);
    setVerifying(true);
    setVerifyChecked(false);
    verifyCertificateById(initialVerifyId)
      .then((rec) => {
        if (!active) return;
        setVerifiedCert(rec);
        setVerifyChecked(true);
        setTimeout(() => {
          document
            .getElementById('verify')
            ?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
      })
      .finally(() => {
        if (active) setVerifying(false);
      });
    return () => {
      active = false;
    };
  }, [initialVerifyId]);

  const rollingMessages = [
    `${CODEX_ENTERPRISE.brand} · IT Services, Software Development & Practical Internships in India`,
    `Virtual Internship Admissions Open Across ${domains.length} Technology Tracks (30-Day Program)`,
    '100% Free Internship Registration — Complete All 5 Assigned Modules for Eligibility',
    'Passwordless Student Portal Login via Registered Email & Mobile Number',
    `Registered Enterprise: ${CODEX_ENTERPRISE.legalName} · MSME ${CODEX_ENTERPRISE.udyamNumber}`,
    `Winter Christmas Offer: Regular Certificate Fee ₹249 — Now Available for ₹${settings.certificateFeeInr} via Razorpay`,
  ];

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = certQuery.trim();
    if (!trimmed) return;
    setVerifying(true);
    setVerifyChecked(false);
    try {
      const record = await verifyCertificateById(trimmed);
      setVerifiedCert(record);
    } finally {
      setVerifying(false);
      setVerifyChecked(true);
    }
  };

  const handleConsultSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (consultSubmitting) return;
    // Silent honeypot spam check (bots commonly fill hidden "website" fields)
    if (consultForm.website.trim().length > 0) {
      return;
    }
    const now = Date.now();
    if (now - lastSubmitAt < 4000) {
      const msg = 'Please wait a moment before submitting another request.';
      setConsultError(msg);
      return;
    }
    setConsultError('');
    setConsultSubmittedId('');

    const fullName = consultForm.fullName.trim();
    const email = consultForm.email.trim();
    if (fullName.length < 2) {
      const msg = 'Please enter your full name (at least 2 characters).';
      setConsultError(msg);
      onNotify(msg);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      const msg = 'Please enter a valid email address.';
      setConsultError(msg);
      onNotify(msg);
      return;
    }

    setConsultSubmitting(true);
    try {
      const res = await submitConsultationRequest({
        fullName,
        email,
        company: consultForm.company,
        details: consultForm.details,
        sourcePage: 'landing_consultation',
      });
      setLastSubmitAt(Date.now());
      setConsultSubmittedId(res.requestId);
      onNotify(
        `Consultation request ${res.requestId} saved. Our team will contact you soon.`
      );
      setConsultForm({ fullName: '', email: '', company: '', details: '', website: '' });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to save consultation request. Please try again.';
      setConsultError(msg);
      onNotify(msg);
    } finally {
      setConsultSubmitting(false);
    }
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const trackModules = getModulesForDomain(selectedTrack);

  return (
    <main>
      {/* 1. Arctic Midnight & Glacier Frost Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#06101F] via-[#0A1D37] to-[#0E2A47] text-white border-b border-[#1D6FA5]/25">
        <div
          className="codex-aurora-glow pointer-events-none absolute -top-28 right-0 w-[520px] h-[520px] rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(56,189,248,0.5) 0%, rgba(14,42,71,0) 70%)',
          }}
          aria-hidden="true"
        />
        <div
          className="codex-aurora-glow pointer-events-none absolute -bottom-32 -left-16 w-[440px] h-[440px] rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(29,111,165,0.42) 0%, rgba(6,16,31,0) 72%)',
            animationDelay: '-6s',
          }}
          aria-hidden="true"
        />
        <RealisticSnowfall density="abundant" className="z-0 opacity-95" />

        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-24 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6" data-tour="tour-home">
            <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#38BDF8]/40 bg-[#1D6FA5]/15 text-[11px] font-mono uppercase tracking-[0.14em] text-[#BAE6FD] font-semibold mb-5">
              <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>{CODEX_ENTERPRISE.brand}</span>
              <span className="text-white/40" aria-hidden="true">·</span>
              <span className="text-white">{CODEX_ENTERPRISE.tagline}</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[50px] font-extrabold tracking-tight leading-[1.08] text-white mb-4">
              Build Skills. Gain Experience.{' '}
              <span className="text-[#38BDF8]">Shape Your Future.</span>
            </h1>

            <div className="mb-5 flex flex-wrap items-center gap-2 text-sm text-sky-100/90">
              <span className="text-slate-300 font-medium">
                Focused on
              </span>
              <span
                key={specialtyIdx}
                className="codex-word-rotate font-display font-bold text-[#F5C451] underline decoration-[#38BDF8]/60 underline-offset-4"
              >
                {ROTATING_CLIENT_SPECIALTIES[specialtyIdx]}
              </span>
            </div>

            <p className="text-base sm:text-[17px] text-slate-200 leading-relaxed max-w-xl mb-7">
              Practical internships, industry-focused training and innovative technology solutions for students and businesses.
            </p>

            <div data-tour="tour-free-internship" className="grid sm:grid-cols-2 gap-x-6 gap-y-3 mb-8 text-sm text-slate-100">
              {[
                '100% Free Internship Registration',
                '30-Day Project-Based Learning Tracks',
                'Instant Offer Letter & Portal Access',
                'QR-Verified A4 Completion Certificate',
              ].map((item) => (
                <div key={item} className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#1D6FA5]/25 border border-[#38BDF8]/60 text-[#BAE6FD] flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </span>
                  <span className="font-medium">{item}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href="/internships"
                data-tour="tour-certificate-info"
                onClick={(e) => {
                  if (onNavigatePath) {
                    e.preventDefault();
                    onNavigatePath('/internships');
                  }
                }}
                className="codex-cta-sheen inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0F4C81] hover:brightness-110 text-white text-sm font-extrabold transition-all shadow-lg shadow-[#0F4C81]/45 border border-sky-300/25"
              >
                Explore Internships
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="/services"
                onClick={(e) => {
                  if (onNavigatePath) {
                    e.preventDefault();
                    onNavigatePath('/services');
                  }
                }}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-[#BAE6FD]/40 bg-[#0F4C81]/40 hover:bg-[#0F4C81]/65 text-white text-sm font-semibold transition-all hover:-translate-y-0.5"
              >
                Explore IT Services
              </a>
              <a
                href="/verify-certificate"
                onClick={(e) => {
                  if (onNavigatePath) {
                    e.preventDefault();
                    onNavigatePath('/verify-certificate');
                  }
                }}
                className="inline-flex items-center gap-2 px-4 py-3.5 rounded-xl border border-white/25 bg-white/5 hover:bg-white/12 text-white text-sm font-semibold transition-all hover:-translate-y-0.5"
              >
                <Award className="w-4 h-4 text-[#BAE6FD]" />
                Verify Certificate
              </a>
              <a
                href="/contact"
                onClick={(e) => {
                  if (onNavigatePath) {
                    e.preventDefault();
                    onNavigatePath('/contact');
                  }
                }}
                className="inline-flex items-center gap-2 px-4 py-3.5 rounded-xl border border-white/20 hover:border-white/40 bg-transparent text-slate-100 hover:text-white text-sm font-semibold transition-all"
              >
                Contact Us
              </a>
            </div>

            <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <button
                type="button"
                data-tour="tour-register-cta"
                onClick={() => onStartRegistration(selectedTrack)}
                className="group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#06B6D4] text-white text-sm font-bold tracking-wide border border-cyan-200/35 shadow-[0_10px_28px_-6px_rgba(14,165,233,0.55)] hover:shadow-[0_14px_34px_-4px_rgba(56,189,248,0.68)] hover:brightness-105 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A1D37]"
              >
                <GraduationCap className="w-4.5 h-4.5 shrink-0 text-white transition-transform duration-200 group-hover:scale-110" />
                <span>Register Free for 30-Day Internship</span>
              </button>
              <button
                type="button"
                onClick={onOpenLogin}
                className="group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] backdrop-blur-md text-white text-sm font-semibold tracking-wide border border-sky-200/35 hover:border-sky-200/65 shadow-[0_8px_24px_-8px_rgba(6,16,31,0.55)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BAE6FD] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A1D37]"
              >
                <LogIn className="w-4 h-4 shrink-0 text-[#BAE6FD] transition-transform duration-200 group-hover:translate-x-0.5" />
                <span>Student Portal Login</span>
              </button>
            </div>

            {/* Official Government Recognition Strip: Realistic MSME & StartupTN */}
            <div className="mt-7 inline-flex flex-wrap items-center gap-4 rounded-xl bg-white/95 border border-white/20 px-4 py-2.5 shadow-lg">
              <div className="flex items-center gap-2.5 pr-3 border-r border-slate-200">
                <img
                  src={BRAND_ASSETS.msmeOfficial}
                  alt="MSME — Micro, Small & Medium Enterprises Government of India"
                  decoding="async"
                  className="h-10 w-auto object-contain"
                />
                <div className="text-left leading-tight">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#0D1326]">
                    MSME Registered
                  </div>
                  <div className="text-[10px] font-mono font-semibold text-[#0F4C81]">
                    {CODEX_ENTERPRISE.udyamNumber}
                  </div>
                </div>
              </div>
              <div className="flex items-center">
                <img
                  src={BRAND_ASSETS.startupTn}
                  alt="StartupTN — Government of Tamil Nadu"
                  decoding="async"
                  className="h-7 sm:h-8 w-auto object-contain"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="grid sm:grid-cols-2 gap-4">
              {HERO_FEATURED_TRACKS.map((card, idx) => (
                <ScrollReveal key={card.title} delayMs={idx * 75} direction="up">
                  <SpotlightCard
                    spotlightColor="rgba(56, 189, 248, 0.24)"
                    className="h-full rounded-2xl border border-white/15 bg-white/[0.06] backdrop-blur-md hover:border-[#38BDF8]/75 hover:bg-white/[0.11] hover:-translate-y-1 hover:shadow-[0_18px_38px_rgba(2,132,199,0.22)] transition-all duration-200"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTrack(card.domain);
                        scrollToSection('academy');
                      }}
                      className="w-full h-full text-left p-6 flex flex-col justify-between min-h-[154px] cursor-pointer group"
                    >
                      <div>
                        <div className="text-[11px] font-mono uppercase tracking-[0.12em] font-semibold mb-2 text-[#BAE6FD]">
                          {card.tag}
                        </div>
                        <h2 className="font-display text-lg font-bold text-white group-hover:text-[#BAE6FD] transition-colors">
                          {card.title}
                        </h2>
                      </div>
                      <div className="mt-6 flex items-center justify-between text-xs">
                        <span className="text-slate-300">{card.meta}</span>
                        <span className="font-semibold text-[#38BDF8] transition-transform duration-200 group-hover:translate-x-1">
                          Explore →
                        </span>
                      </div>
                    </button>
                  </SpotlightCard>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Rolling Announcements Marquee */}
      <div
        className="codex-marquee-wrap bg-[#0E2A47] text-white overflow-hidden whitespace-nowrap border-b border-[#1D6FA5]/35 py-2.5 text-[11px] font-mono font-semibold tracking-[0.12em] uppercase"
        aria-label="Codex Solutions updates"
      >
        <div className="codex-marquee-track items-center">
          {[0, 1].map((dup) => (
            <div
              key={dup}
              className="inline-flex items-center"
              aria-hidden={dup === 1}
            >
              {rollingMessages.map((msg) => (
                <span
                  key={`${dup}-${msg}`}
                  className="inline-flex items-center gap-3 px-6"
                >
                  <Megaphone className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                  <span>{msg}</span>
                  <span className="text-[#BAE6FD]/50" aria-hidden="true">
                    ·
                  </span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Winter Christmas Offer — ₹249 Now Available for ₹100 with Christmas Tree & Snow Play Characters */}
      <WinterInternshipNote
        domainCount={domains.length}
        selectedTrack={selectedTrack}
        certificateFeeInr={settings.certificateFeeInr}
        onApply={() => onStartRegistration(selectedTrack)}
        onExploreTracks={() => scrollToSection('academy')}
      />

      {/* Verified Company Transparency Band */}
      <section
        id="transparency"
        aria-labelledby="company-transparency-heading"
        className="bg-white pt-12 pb-6"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="rounded-2xl border border-[#DCE7F2] bg-[#F4F9FD] p-6 sm:p-8">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-[#D2E5F5]">
              <div className="max-w-3xl">
                <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#0F4C81] font-semibold mb-1.5">
                  Company Transparency &amp; Registered Identity
                </p>
                <h2
                  id="company-transparency-heading"
                  className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0D1326]"
                >
                  Verified Enterprise Details
                </h2>
                <p className="mt-2 text-sm text-[#475569] leading-relaxed">
                  <strong className="text-[#0D1326]">{CODEX_ENTERPRISE.brand}</strong> is the public-facing brand and IT services / internship platform operated under the registered MSME enterprise{' '}
                  <strong className="text-[#0D1326]">{CODEX_ENTERPRISE.legalName}</strong>.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <a
                  href="/company-profile"
                  onClick={(e) => {
                    if (onNavigatePath) {
                      e.preventDefault();
                      onNavigatePath('/company-profile');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#DCE7F2] hover:border-[#0F4C81] text-xs sm:text-sm font-semibold text-[#0D1326]"
                >
                  Company Profile
                  <ArrowRight className="w-4 h-4 text-[#0F4C81]" />
                </a>
                <a
                  href="/verify-certificate"
                  onClick={(e) => {
                    if (onNavigatePath) {
                      e.preventDefault();
                      onNavigatePath('/verify-certificate');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F4C81] hover:bg-[#1D6FA5] text-xs sm:text-sm font-semibold text-white"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Verify Certificate
                </a>
              </div>
            </div>

            <dl className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-6 text-sm">
              <div>
                <dt className="text-[11px] font-mono uppercase tracking-wider text-[#64748B] font-semibold">
                  Brand &amp; Registered Enterprise
                </dt>
                <dd className="mt-1 font-bold text-[#0D1326]">
                  {CODEX_ENTERPRISE.brand}
                </dd>
                <dd className="text-xs text-[#475569] mt-0.5">
                  Registered as {CODEX_ENTERPRISE.legalName}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-mono uppercase tracking-wider text-[#64748B] font-semibold">
                  Founder &amp; MSME / Udyam
                </dt>
                <dd className="mt-1 font-bold text-[#0D1326]">
                  Founder &amp; CEO: {CODEX_ENTERPRISE.signatory}
                </dd>
                <dd className="text-xs font-mono text-[#0F4C81] font-semibold mt-0.5">
                  {CODEX_ENTERPRISE.udyamNumber}{' '}
                  <a
                    href="https://udyamregistration.gov.in/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-sans font-medium underline hover:text-[#1D6FA5]"
                  >
                    (Udyam Portal)
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-mono uppercase tracking-wider text-[#64748B] font-semibold">
                  Official Contact
                </dt>
                <dd className="mt-1">
                  <a
                    href={`mailto:${settings.companyEmail}`}
                    className="font-semibold text-[#0F4C81] hover:underline break-all"
                  >
                    {settings.companyEmail}
                  </a>
                </dd>
                <dd className="text-xs text-[#475569] mt-0.5">
                  <a href={`tel:${settings.companyPhone.replace(/\s+/g, '')}`} className="hover:text-[#0F4C81]">
                    {settings.companyPhone}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-mono uppercase tracking-wider text-[#64748B] font-semibold">
                  Location
                </dt>
                <dd className="mt-1 text-xs sm:text-sm text-[#0D1326] leading-snug">
                  {settings.companyAddress}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Verified Program & Service Summary Bar (Factual Metrics Only) */}
      <section className="bg-white pt-4 pb-2" aria-label="Program and service overview">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <ScrollReveal direction="up">
            <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#DCE7F2] rounded-2xl bg-[#F4F9FD] divide-y lg:divide-y-0 lg:divide-x divide-[#DCE7F2] overflow-hidden">
              <div className="p-5 sm:p-6">
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F4C81]">
                  <AnimatedCounter target={8} suffix=" Services" />
                </div>
                <div className="mt-1 text-xs sm:text-sm font-semibold text-[#0D1326]">
                  IT &amp; Software Offerings
                </div>
                <div className="text-[11px] text-[#64748B] mt-0.5">
                  Web, Mobile, Software &amp; AI
                </div>
              </div>
              <div className="p-5 sm:p-6 border-l lg:border-l-0 border-[#DCE7F2]">
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F4C81]">
                  <AnimatedCounter target={30} suffix=" Days" />
                </div>
                <div className="mt-1 text-xs sm:text-sm font-semibold text-[#0D1326]">
                  Virtual Internship Duration
                </div>
                <div className="text-[11px] text-[#64748B] mt-0.5">
                  1 Onboarding + 4 Weekly Tasks
                </div>
              </div>
              <div className="p-5 sm:p-6">
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F4C81]">
                  <AnimatedCounter target={domains.length} suffix=" Tracks" />
                </div>
                <div className="mt-1 text-xs sm:text-sm font-semibold text-[#0D1326]">
                  Guided Career Internships
                </div>
                <div className="text-[11px] text-[#64748B] mt-0.5">
                  Offer Letter &amp; QR Verification
                </div>
              </div>
              <div className="p-5 sm:p-6 border-l lg:border-l-0 border-[#DCE7F2]">
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F4C81]">
                  <AnimatedCounter target={100} suffix="% Free" />
                </div>
                <div className="mt-1 text-xs sm:text-sm font-semibold text-[#0D1326]">
                  Internship Registration
                </div>
                <div className="text-[11px] text-[#64748B] mt-0.5">
                  Optional ₹{settings.certificateFeeInr} Certificate Fee
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 2. Our Services 4x2 White Grid */}
      <section id="services" className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <ScrollReveal className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#0F4C81] font-semibold mb-2">
              Enterprise Solutions
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0D1326] mb-3">
              Our Services
            </h2>
            <p className="text-[#475569] text-base leading-relaxed">
              Empowering businesses with innovative technology solutions designed to enhance efficiency, accelerate growth, and create lasting digital impact.
            </p>
          </ScrollReveal>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
            {REFERENCE_SERVICES.map((srv, idx) => {
              const Icon = srv.icon;
              return (
                <ScrollReveal key={srv.title} delayMs={(idx % 4) * 70}>
                  <SpotlightCard
                    spotlightColor="rgba(29, 111, 165, 0.14)"
                    className="group h-full rounded-2xl border border-[#DCE7F2] bg-white p-6 hover:border-[#1D6FA5]/60 hover:shadow-lg hover:shadow-sky-900/5 hover:-translate-y-1 transition-all duration-200"
                  >
                    <article className="h-full flex flex-col justify-between">
                      <div>
                        <div className="w-11 h-11 rounded-xl bg-[#EAF4FC] border border-[#D2E5F5] text-[#0F4C81] flex items-center justify-center mb-5 transition-transform duration-200 group-hover:scale-105 group-hover:bg-[#0F4C81] group-hover:text-white">
                          <Icon className="w-5 h-5 text-[#1D6FA5] group-hover:text-white transition-colors" />
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#0D1326] mb-2.5">
                          {srv.title}
                        </h3>
                        <p className="text-sm text-[#475569] leading-relaxed mb-5">
                          {srv.desc}
                        </p>
                      </div>
                      {srv.detailPath ? (
                        <a
                          href={srv.detailPath}
                          onClick={(e) => {
                            if (onNavigatePath) {
                              e.preventDefault();
                              onNavigatePath(srv.detailPath!);
                            }
                          }}
                          className="inline-flex items-center gap-1 text-sm font-semibold text-[#0F4C81] hover:text-[#1D6FA5] transition-colors self-start"
                        >
                          Explore service
                          <ChevronRight className="w-4 h-4 text-[#0284C7] transition-transform duration-200 group-hover:translate-x-1" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => scrollToSection('contact')}
                          className="inline-flex items-center gap-1 text-sm font-semibold text-[#0F4C81] hover:text-[#1D6FA5] transition-colors cursor-pointer self-start"
                        >
                          Request details
                          <ChevronRight className="w-4 h-4 text-[#0284C7] transition-transform duration-200 group-hover:translate-x-1" />
                        </button>
                      )}
                    </article>
                  </SpotlightCard>
                </ScrollReveal>
              );
            })}
          </div>

          <div className="mt-10 grid md:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-[#D2E5F5] bg-[#F4F9FD] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#0F4C81] font-semibold mb-1">
                  <BookOpen className="w-3.5 h-3.5" />
                  IT Training &amp; Workshops
                </div>
                <h3 className="font-display text-lg font-bold text-[#0D1326]">
                  Hands-On Technical Training Programs
                </h3>
                <p className="text-sm text-[#475569] mt-1">
                  Structured weekly labs across Full Stack Web, Python, Java, UI/UX, AI/ML, and Data Science.
                </p>
              </div>
              <a
                href="/training"
                onClick={(e) => {
                  if (onNavigatePath) {
                    e.preventDefault();
                    onNavigatePath('/training');
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#DCE7F2] hover:border-[#1D6FA5] text-sm font-semibold text-[#0D1326] whitespace-nowrap shrink-0"
              >
                Explore Training
                <ArrowRight className="w-4 h-4 text-[#1D6FA5]" />
              </a>
            </div>

            <div className="rounded-2xl border border-[#D2E5F5] bg-[#F4F9FD] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#0F4C81] font-semibold mb-1">
                  <FolderGit2 className="w-3.5 h-3.5" />
                  Live Architecture Showcase
                </div>
                <h3 className="font-display text-lg font-bold text-[#0D1326]">
                  Engineering Projects &amp; Platform Work
                </h3>
                <p className="text-sm text-[#475569] mt-1">
                  Review our production student workspace, QR/PDF certificate engine, and edge verification systems.
                </p>
              </div>
              <a
                href="/projects"
                onClick={(e) => {
                  if (onNavigatePath) {
                    e.preventDefault();
                    onNavigatePath('/projects');
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#DCE7F2] hover:border-[#1D6FA5] text-sm font-semibold text-[#0D1326] whitespace-nowrap shrink-0"
              >
                View Projects
                <ArrowRight className="w-4 h-4 text-[#1D6FA5]" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Flagship Interactive Engineering & Delivery Showcase */}
      <FlagshipShowcaseSection
        onRequestConsultation={() => scrollToSection('contact')}
        onExploreInternships={() => scrollToSection('academy')}
      />

      {/* 3. SEO & Content Authority Split Section */}
      <section className="py-20 bg-[#F4F9FD] border-y border-[#D2E5F5]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5">
            <div className="inline-block px-3.5 py-1.5 rounded-lg border border-[#D2E5F5] bg-white text-xs font-semibold text-[#0F4C81] mb-5">
              Digital Marketing &amp; SEO Authority
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0D1326] leading-[1.12] mb-5">
              Dominate Search Rankings with Our{' '}
              <span className="text-[#1D6FA5]">SEO &amp; Content Framework</span>
            </h2>
            <p className="text-[#475569] text-base leading-relaxed mb-8">
              We implement cutting-edge keyword strategies and optimize code structure to place your business at the top of search engine results. More visibility means more targeted traffic, higher authority, and increased leads.
            </p>
            <button
              type="button"
              onClick={() => scrollToSection('contact')}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#1D6FA5] to-[#0F4C81] hover:opacity-95 text-white text-sm font-semibold transition-opacity cursor-pointer"
            >
              Audit My Website Ranking
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {[
              {
                icon: Target,
                title: 'Advanced Keyword Optimization',
                desc: 'Targeting high-intent search terms to drive buyer traffic directly to your pages and maximize conversions.',
              },
              {
                icon: Sparkles,
                title: 'High-Performance Content Strategy',
                desc: 'Authoring high-quality content that satisfies search intent, builds trust, and establishes brand authority.',
              },
              {
                icon: TrendingUp,
                title: 'Technical SEO & Speed Optimization',
                desc: 'Achieving fast page load speeds, fully-indexed pages, and clean semantic structures for maximum crawlability.',
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <ScrollReveal key={item.title} delayMs={idx * 80} direction="right">
                  <div className="rounded-2xl border border-[#DCE7F2] bg-white p-6 flex items-start gap-4 hover:border-[#1D6FA5]/60 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
                    <div className="w-11 h-11 rounded-xl bg-[#0F4C81] text-white flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-base font-bold text-[#0D1326] mb-1">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#475569] leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Why Work With Us */}
      <section id="about" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="inline-block px-3.5 py-1.5 rounded-lg border border-[#D2E5F5] bg-[#EAF4FC] text-xs font-semibold text-[#0F4C81] mb-5">
              Why Work With Us
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0D1326] leading-[1.1] mb-4">
              Your Success is{' '}
              <span className="text-[#1D6FA5]">Our Commitment</span>
            </h2>
            <p className="text-[#475569] text-base leading-relaxed mb-6">
              We go beyond delivering services — we build long-term partnerships that help your business grow, scale, and succeed.
            </p>

            <div className="rounded-xl border border-dashed border-[#1D6FA5]/50 bg-[#F4F9FD] p-5 mb-5">
              <div className="text-sm font-bold text-[#0D1326] mb-1">
                Our Core Philosophy · {CODEX_ENTERPRISE.tagline}
              </div>
              <p className="text-sm text-[#475569] leading-relaxed">
                Great digital solutions combine structured architecture, creativity, and practical engineering discipline designed for sustainable growth.
              </p>
            </div>

            <div className="rounded-xl border border-[#DCE7F2] bg-white p-4 mb-7 flex items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#0F4C81] font-semibold">
                  Founder &amp; CEO
                </div>
                <div className="font-display text-base font-bold text-[#0D1326]">
                  Tharun G
                </div>
                <div className="text-xs text-[#475569]">
                  Kanchipuram, Tamil Nadu · MSME {CODEX_ENTERPRISE.udyamNumber}
                </div>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <a
                  href="/company-profile"
                  onClick={(e) => {
                    if (onNavigatePath) {
                      e.preventDefault();
                      onNavigatePath('/company-profile');
                    }
                  }}
                  className="text-xs font-semibold text-[#0F4C81] hover:underline whitespace-nowrap"
                >
                  Company Profile →
                </a>
                <a
                  href="/about"
                  onClick={(e) => {
                    if (onNavigatePath) {
                      e.preventDefault();
                      onNavigatePath('/about');
                    }
                  }}
                  className="text-[11px] font-medium text-[#475569] hover:text-[#0F4C81] whitespace-nowrap"
                >
                  About Us →
                </a>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => scrollToSection('services')}
                className="px-6 py-3 rounded-xl bg-[#0D1326] hover:bg-[#0E2A47] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Discover Our Services
              </button>
              <a
                href="/services"
                onClick={(e) => {
                  if (onNavigatePath) {
                    e.preventDefault();
                    onNavigatePath('/services');
                  }
                }}
                className="px-5 py-3 rounded-xl border border-[#DCE7F2] hover:border-[#1D6FA5] bg-white text-sm font-semibold text-[#0D1326] transition-colors"
              >
                Full Services Page
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-5">
            {COMMITMENT_ITEMS.map((item, idx) => (
              <ScrollReveal key={item.num} delayMs={(idx % 2) * 80}>
                <div className="h-full rounded-2xl border border-[#DCE7F2] border-t-2 border-t-[#1D6FA5] bg-white p-6 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
                  <div className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#0F4C81] text-white font-mono text-xs font-bold mb-4 tabular-nums">
                    {item.num}
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#0D1326] mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Academic Reach & Technologies Marquees */}
      <AcademicReachSection />
      <TechnologiesMarqueeSection />

      {/* 5. Global Reach Live Delivery Map */}
      <GlobalDeliveryMap />

      {/* Official Animated Company Profile Showreel */}
      <CompanyProfileVideo
        variant="homepage"
        companyEmail={settings.companyEmail}
        companyPhone={settings.companyPhone}
        domainCount={domains.length}
        onStartProject={() => scrollToSection('contact')}
        onOpenCompanyProfile={
          onNavigatePath ? () => onNavigatePath('/company-profile') : undefined
        }
        onNotify={onNotify}
      />

      {/* 6. Industries We Serve + Registered Enterprise Accreditation */}
      <section
        id="industries"
        className="py-16 bg-white border-t border-[#DCE7F2]"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0D1326] mb-3">
              Industries We Serve
            </h2>
            <p className="text-[#475569] text-base leading-relaxed">
              We provide specialized technology solutions across a wide range of industries, delivering custom software, marketing strategies, and digital transformation.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              ...PRIMARY_INDUSTRIES,
              ...(showMoreIndustries ? EXTRA_INDUSTRIES : []),
            ].map((industry) => (
              <div
                key={industry}
                className="rounded-xl border border-[#DCE7F2] bg-white px-5 py-4 flex items-center gap-3 hover:border-[#1D6FA5]/50 transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-[#1D6FA5] shrink-0" />
                <span className="text-sm font-semibold text-[#0D1326]">
                  {industry}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-7 text-center">
            <button
              type="button"
              onClick={() => setShowMoreIndustries((prev) => !prev)}
              className="px-6 py-2.5 rounded-full border border-[#DCE7F2] bg-white hover:bg-[#EAF4FC] text-sm font-semibold text-[#0D1326] transition-colors cursor-pointer"
            >
              {showMoreIndustries ? 'Show Less' : 'See More'}
            </button>
          </div>

          <div className="mt-16 pt-12 border-t border-[#DCE7F2] text-center">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#0F4C81] font-semibold mb-7">
              Government Recognition, Enterprise Registration &amp; Signatory Details
            </p>
            <div className="grid sm:grid-cols-3 gap-5 max-w-5xl mx-auto">
              <div className="px-6 py-5 rounded-xl border border-[#DCE7F2] bg-white shadow-2xs flex flex-col items-center justify-center text-center">
                <img
                  src={BRAND_ASSETS.msmeOfficial}
                  alt="MSME — Micro, Small & Medium Enterprises Government of India"
                  loading="lazy"
                  decoding="async"
                  className="h-16 sm:h-20 w-auto object-contain mb-3"
                />
                <div className="font-display text-sm sm:text-base font-extrabold tracking-tight text-[#0D1326]">
                  MSME / Udyam Registered Enterprise
                </div>
                <div className="text-xs font-mono text-[#0F4C81] font-semibold mt-1">
                  {CODEX_ENTERPRISE.udyamNumber}
                </div>
              </div>

              <div className="px-6 py-5 rounded-xl border border-[#DCE7F2] bg-white shadow-2xs flex flex-col items-center justify-center text-center">
                <img
                  src={BRAND_ASSETS.startupTn}
                  alt="StartupTN — Government of Tamil Nadu"
                  loading="lazy"
                  decoding="async"
                  className="h-10 sm:h-12 w-auto max-w-[220px] object-contain mb-4"
                />
                <div className="font-display text-sm sm:text-base font-extrabold tracking-tight text-[#0D1326]">
                  StartupTN Recognized Ecosystem
                </div>
                <div className="text-xs font-mono text-[#475569] mt-1">
                  Government of Tamil Nadu
                </div>
              </div>

              <div className="px-6 py-5 rounded-xl border border-[#D2E5F5] bg-[#EAF4FC] flex flex-col items-center justify-center text-center">
                <div className="text-[11px] font-mono uppercase tracking-widest text-[#0F4C81] font-bold mb-1.5">
                  Authorized Enterprise
                </div>
                <div className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#0D1326]">
                  {CODEX_ENTERPRISE.legalName}
                </div>
                <div className="text-xs font-mono text-[#475569] mt-1.5">
                  Founder &amp; CEO: {CODEX_ENTERPRISE.signatory}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Interactive Codex Academy Track Explorer */}
      <section
        id="academy"
        data-tour="tour-domains"
        className="py-20 bg-[#F4F9FD] border-y border-[#D2E5F5]"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6 mb-8">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#0F4C81] font-semibold mb-2">
                Codex Academy Curriculum
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0D1326]">
                Guided internship tracks.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onStartRegistration(selectedTrack)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#1D6FA5] to-[#0F4C81] hover:opacity-95 text-white text-sm font-semibold transition-opacity cursor-pointer"
            >
              Enroll Free in {selectedTrack}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-2 pb-6 border-b border-[#DCE7F2]">
            {domains.map((domain) => {
              const active = selectedTrack === domain;
              return (
                <button
                  key={domain}
                  type="button"
                  onClick={() => setSelectedTrack(domain)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0F4C81] text-white shadow-xs'
                      : 'bg-white text-[#475569] border border-[#DCE7F2] hover:text-[#0F4C81]'
                  }`}
                >
                  {domain}
                </button>
              );
            })}
          </div>

          <div
            key={selectedTrack}
            className="codex-stage-enter grid md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6"
          >
            {trackModules.map((mod) => (
              <SpotlightCard
                key={mod.order}
                spotlightColor="rgba(29, 111, 165, 0.12)"
                className="h-full rounded-xl p-5 border border-[#DCE7F2] bg-white hover:border-[#1D6FA5]/55 hover:-translate-y-0.5 hover:shadow-md hover:shadow-sky-900/5 transition-all duration-200"
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-mono text-[#0F4C81] font-semibold mb-2">
                    <span>{mod.kind}</span>
                    <span className="text-[#64748B] tabular-nums">
                      0{mod.order} / 05
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#0D1326] mb-2">
                    {mod.title}
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed">
                    {mod.description}
                  </p>
                </div>
              </SpotlightCard>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Public Certificate Verification & QR Lookup */}
      <section id="verify" className="py-20 bg-white">
        <div className="max-w-3xl mx-auto px-5 sm:px-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.16em] text-[#0F4C81] font-semibold mb-2">
              <QrCode className="w-3.5 h-3.5" />
              Credential Registry
            </div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#0D1326] mb-2">
              Verify a Codex Certificate
            </h2>
            <p className="text-sm text-[#475569]">
              Enter a Certificate ID (e.g.{' '}
              <code className="font-mono text-[#0D1326]">
                CODEX-INT-2026-00001
              </code>
              ) or scan a certificate QR code to verify status in Cloud Firestore.
            </p>
          </div>

          <form
            onSubmit={handleVerifySubmit}
            className="bg-[#F4F9FD] border border-[#D2E5F5] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#0F4C81] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={certQuery}
                onChange={(e) => setCertQuery(e.target.value)}
                placeholder="Enter Certificate ID (e.g. CODEX-INT-2026-00001)"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-sm font-mono text-[#0D1326] focus:outline-none focus:border-[#0F4C81]"
              />
            </div>
            <button
              type="submit"
              disabled={verifying || !certQuery.trim()}
              className="px-5 py-2.5 rounded-lg bg-[#0F4C81] text-white text-sm font-semibold hover:bg-[#1D6FA5] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              {verifying ? 'Checking Registry...' : 'Verify Credential'}
            </button>
          </form>

          {verifyChecked && (
            <div className="mt-5">
              {verifiedCert ? (() => {
                const certPeriod = computeInclusive30DayPeriod(verifiedCert.startDate);
                const formattedIssue = formatInternshipDateDisplay(verifiedCert.issueDate);
                const normalizedCertId = formatCertificateIdDisplay(verifiedCert.certificateId);
                return (
                <div
                  className={`rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs border ${
                    verifiedCert.status === 'REVOKED'
                      ? 'bg-rose-50 border-rose-200'
                      : 'bg-emerald-50 border-emerald-200'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <ShieldCheck
                      className={`w-6 h-6 shrink-0 mt-0.5 ${
                        verifiedCert.status === 'REVOKED'
                          ? 'text-rose-700'
                          : 'text-emerald-700'
                      }`}
                    />
                    <div>
                      <div
                        className={`text-xs font-mono uppercase tracking-wider font-semibold ${
                          verifiedCert.status === 'REVOKED'
                            ? 'text-rose-800'
                            : 'text-emerald-800'
                        }`}
                      >
                        {verifiedCert.status === 'REVOKED'
                          ? 'REVOKED CREDENTIAL'
                          : 'VALID DIGITAL CERTIFICATE'}{' '}
                        · {CODEX_ENTERPRISE.brand}
                      </div>
                      <div className="text-lg font-bold text-[#0D1326] mt-0.5">
                        {verifiedCert.studentName}
                      </div>
                      <div className="text-sm text-[#475569]">
                        Domain: {verifiedCert.internshipDomain}
                        {verifiedCert.college
                          ? ` · ${verifiedCert.college}`
                          : ''}
                      </div>
                    </div>
                  </div>
                  <div className="text-left sm:text-right text-xs font-mono text-[#475569] tabular-nums space-y-0.5">
                    <div className="font-bold text-[#0D1326]">
                      ID: {normalizedCertId}
                    </div>
                    <div>
                      {certPeriod.durationLabel} · {certPeriod.startDisplay} to{' '}
                      {certPeriod.endDisplay}
                    </div>
                    <div>Issued: {formattedIssue}</div>
                    <a
                      href={`/verify-certificate?id=${encodeURIComponent(normalizedCertId)}`}
                      className="inline-block text-[#0F4C81] underline font-sans font-semibold pt-1"
                    >
                      Open Full Verification Record →
                    </a>
                  </div>
                </div>
                );
              })() : (
                <div className="bg-white border border-rose-200 rounded-xl p-4 flex items-center gap-3 text-sm text-rose-800">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <span>
                    No certificate record matched that ID. Confirm exact spelling with hyphens.
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Internship Cohort Banner */}
      <section id="internships" className="pb-20 bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#06101F] via-[#0E2A47] to-[#0F4C81] border border-[#1D6FA5]/40 text-white p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <RealisticSnowfall density="rich" className="z-0 opacity-90" />
            <div className="relative z-10 max-w-2xl">
              <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#BAE6FD] font-semibold mb-2">
                CODEX SOLUTIONS AND TECHNOLOGIES · STUDENT PORTAL
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mb-3">
                Join our Free Virtual Internship — earn your QR-verified A4 certificate on completion.
              </h2>
              <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
                Internship registration and participation are 100% free with no upfront payment. Sign in seamlessly with your registered email and mobile number, complete all required tasks, and pay the ₹{settings.certificateFeeInr} certificate processing fee via Razorpay to receive your official QR-verified A4 completion certificate.
              </p>
            </div>
            <div className="relative z-10 flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onStartRegistration(selectedTrack)}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white text-[#0F4C81] hover:bg-[#EAF4FC] text-sm font-extrabold whitespace-nowrap transition-colors cursor-pointer"
              >
                Register Free Now
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border border-white/25 bg-white/5 hover:bg-white/10 text-white text-sm font-bold whitespace-nowrap transition-colors cursor-pointer"
              >
                Student Login
              </button>
            </div>
          </div>

          <nav
            aria-label="All virtual internship tracks"
            className="mt-8 rounded-2xl border border-[#DCE7F2] bg-[#F8FBFE] p-6 sm:p-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h3 className="font-display text-sm sm:text-base font-bold text-[#0D1326]">
                Explore All {INTERNSHIP_TRACKS.length} Virtual Internship Tracks
              </h3>
              <a
                href="/internships"
                onClick={(e) => {
                  if (onNavigatePath) {
                    e.preventDefault();
                    onNavigatePath('/internships');
                  }
                }}
                className="text-xs font-semibold text-[#0F4C81] hover:underline inline-flex items-center gap-1"
              >
                View full catalog
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-2 text-xs">
              {INTERNSHIP_TRACKS.map((track) => (
                <a
                  key={track.slug}
                  href={track.path}
                  onClick={(e) => {
                    if (onNavigatePath) {
                      e.preventDefault();
                      onNavigatePath(track.path);
                    }
                  }}
                  className="text-[#334155] hover:text-[#0F4C81] hover:underline py-0.5 truncate"
                >
                  {track.shortName}
                </a>
              ))}
            </div>
          </nav>
        </div>
      </section>

      {/* Factual Frequently Asked Questions (Matches FAQPage Schema.org JSON-LD) */}
      <section
        id="faq"
        className="py-20 bg-[#F4F9FD] border-t border-[#D2E5F5]"
        aria-labelledby="faq-section-heading"
      >
        <div className="max-w-5xl mx-auto px-5 sm:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#0F4C81] font-semibold mb-2">
              Questions &amp; Answers
            </p>
            <h2
              id="faq-section-heading"
              className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0D1326] mb-3"
            >
              Frequently Asked Questions
            </h2>
            <p className="text-[#475569] text-sm sm:text-base leading-relaxed">
              Clear information on Codex Solutions and Technologies, virtual internship enrollment, project modules, optional certificate processing, and software development services.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {PUBLIC_FAQ_ITEMS.map((item) => (
              <article
                key={item.question}
                className="rounded-2xl border border-[#DCE7F2] bg-white p-6"
              >
                <div className="text-[10px] font-mono uppercase tracking-wider text-[#0F4C81] font-bold mb-1.5">
                  {item.category}
                </div>
                <h3 className="font-display text-base font-bold text-[#0D1326] mb-2">
                  {item.question}
                </h3>
                <p className="text-sm text-[#475569] leading-relaxed">
                  {item.answer}
                </p>
              </article>
            ))}
          </div>

          <div className="mt-8 text-center flex flex-wrap items-center justify-center gap-3">
            <a
              href="/faq"
              onClick={(e) => {
                if (onNavigatePath) {
                  e.preventDefault();
                  onNavigatePath('/faq');
                }
              }}
              className="px-5 py-2.5 rounded-xl border border-[#DCE7F2] bg-white hover:bg-[#EAF4FC] text-sm font-semibold text-[#0D1326] transition-colors"
            >
              View Dedicated FAQ Page
            </a>
            <a
              href="/verify-certificate"
              onClick={(e) => {
                if (onNavigatePath) {
                  e.preventDefault();
                  onNavigatePath('/verify-certificate');
                }
              }}
              className="px-5 py-2.5 rounded-xl bg-[#0F4C81] hover:bg-[#1D6FA5] text-white text-sm font-semibold transition-colors"
            >
              Open Certificate Verification
            </a>
          </div>
        </div>
      </section>

      {/* 9. Arctic Midnight Corporate Consultation Section */}
      <section
        id="contact"
        className="relative overflow-hidden py-20 bg-gradient-to-br from-[#06101F] via-[#0A1D37] to-[#0E2A47] text-white border-t border-[#1D6FA5]/25"
      >
        <RealisticSnowfall density="abundant" className="z-0 opacity-90" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6">
            <div className="inline-block px-3.5 py-1.5 rounded-lg bg-[#1D6FA5] text-white text-xs font-bold mb-6">
              Let&apos;s Collaborate
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] mb-5">
              Ready to Transform Your Business?
            </h2>
            <p className="text-slate-300 text-base leading-relaxed max-w-xl mb-8">
              Partner with {CODEX_ENTERPRISE.brand} to build reliable software, scale your search visibility, and launch engineering talent.
            </p>
            <div className="space-y-4">
              {[
                {
                  title: 'Full-Stack Engineering Teams',
                  desc: 'React, TypeScript, Node.js, and Firebase architectures engineered for scale.',
                },
                {
                  title: 'Dedicated Project Strategists',
                  desc: 'Weekly milestone demos, transparent code quality, and rapid iteration.',
                },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full border border-[#38BDF8]/60 bg-[#1D6FA5]/20 text-[#BAE6FD] flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                  <div>
                    <div className="text-sm font-bold text-white">
                      {item.title}
                    </div>
                    <div className="text-xs text-slate-300">{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 pt-6 border-t border-white/15 grid sm:grid-cols-2 gap-3.5 max-w-xl">
              <a
                href={`mailto:${settings.companyEmail}`}
                className="rounded-xl border border-white/15 bg-white/[0.05] hover:border-[#38BDF8]/60 hover:bg-white/[0.08] px-4 py-3 flex items-center gap-3 transition-colors group"
              >
                <span className="w-9 h-9 rounded-lg bg-[#1D6FA5]/25 border border-[#38BDF8]/40 text-[#BAE6FD] flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    Official Email
                  </span>
                  <span className="block text-xs sm:text-sm font-semibold text-white group-hover:text-[#BAE6FD] truncate">
                    {settings.companyEmail}
                  </span>
                </span>
              </a>

              <a
                href={CODEX_ENTERPRISE.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-white/15 bg-white/[0.05] hover:border-[#38BDF8]/60 hover:bg-white/[0.08] px-4 py-3 flex items-center justify-between gap-3 transition-colors group"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-[#0A66C2]/25 border border-[#38BDF8]/30 text-[#BAE6FD] group-hover:text-white flex items-center justify-center shrink-0">
                    <LinkedInIcon className="w-4 h-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      Official LinkedIn
                    </span>
                    <span className="block text-xs sm:text-sm font-semibold text-white group-hover:text-[#BAE6FD] truncate">
                      Connect on LinkedIn
                    </span>
                  </span>
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#BAE6FD] shrink-0" />
              </a>

              <a
                href={`tel:${settings.companyPhone.replace(/\s+/g, '')}`}
                className="sm:col-span-2 rounded-xl border border-white/10 bg-white/[0.03] hover:border-[#38BDF8]/50 px-4 py-2.5 flex items-center gap-2.5 text-xs text-slate-300 hover:text-white transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-[#BAE6FD] shrink-0" />
                <span>Direct Support Phone:</span>
                <span className="font-mono font-semibold text-white">
                  {settings.companyPhone}
                </span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <form
              onSubmit={handleConsultSubmit}
              className="rounded-2xl border border-white/15 bg-white/[0.05] backdrop-blur-md p-6 sm:p-8 space-y-4"
            >
              <h3 className="font-display text-2xl font-bold text-white mb-2">
                Schedule a Consultation
              </h3>
              {/* Honeypot spam protection field — hidden from real users */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="consult-website">Website</label>
                <input
                  id="consult-website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={consultForm.website}
                  onChange={(e) =>
                    setConsultForm((p) => ({ ...p, website: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={consultForm.fullName}
                  onChange={(e) =>
                    setConsultForm((p) => ({ ...p, fullName: e.target.value }))
                  }
                  placeholder="Student Full Name"
                  className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#38BDF8]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={consultForm.email}
                  onChange={(e) =>
                    setConsultForm((p) => ({ ...p, email: e.target.value }))
                  }
                  placeholder="name@company.com"
                  className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#38BDF8]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Company Name (Optional)
                </label>
                <input
                  type="text"
                  value={consultForm.company}
                  onChange={(e) =>
                    setConsultForm((p) => ({ ...p, company: e.target.value }))
                  }
                  placeholder="Your Company Ltd"
                  className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#38BDF8]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Project Details / Goals
                </label>
                <textarea
                  rows={3}
                  value={consultForm.details}
                  onChange={(e) =>
                    setConsultForm((p) => ({ ...p, details: e.target.value }))
                  }
                  placeholder="Tell us about your project requirements..."
                  className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#38BDF8]"
                />
              </div>
              {consultError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-xs text-rose-100 flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                  <span>{consultError}</span>
                </div>
              )}
              {consultSubmittedId && (
                <div
                  role="status"
                  className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-xs text-emerald-100 space-y-0.5"
                >
                  <div className="font-bold text-white">
                    Consultation Request Saved ✓
                  </div>
                  <div>
                    Reference ID:{' '}
                    <span className="font-mono font-semibold text-emerald-200">
                      {consultSubmittedId}
                    </span>{' '}
                    · We will reach out shortly via {settings.companyEmail}.
                  </div>
                </div>
              )}
              <button
                type="submit"
                disabled={consultSubmitting}
                className="codex-cta-sheen w-full py-3.5 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0F4C81] hover:brightness-110 disabled:opacity-60 text-white text-sm font-extrabold transition-all cursor-pointer shadow-lg shadow-sky-950/40 inline-flex items-center justify-center gap-2"
              >
                {consultSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {consultSubmitting
                  ? 'Saving Consultation Request...'
                  : consultSubmittedId
                  ? 'Consultation Requested ✓'
                  : 'Request Free Consultation'}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Clean Public Corporate Footer with Semantic Internal Links (Zero Admin Links Exposed) */}
      <PublicFooter
        settings={settings}
        onNavigatePath={(path) => {
          if (onNavigatePath) {
            onNavigatePath(path);
          } else {
            window.location.href = path;
          }
        }}
      />
    </main>
  );
}
