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
  Layers,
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
import { verifyCertificateById } from '../firebase';
import {
  AcademicReachSection,
  TechnologiesMarqueeSection,
} from './BrandMarquees';
import { LinkedInIcon } from './LinkedInIcon';
import { PUBLIC_FAQ_ITEMS } from '../seo';
import { PublicFooter } from './PublicInfoPages';
import { WinterInternshipNote } from './WinterInternshipNote';
import { RealisticSnowfall } from './RealisticSnowfall';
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

const GLOBAL_HUBS = [
  { label: 'CA Canada', x: 255, y: 122 },
  { label: 'US United States', x: 240, y: 175 },
  { label: 'GB United Kingdom', x: 465, y: 112 },
  { label: 'FR France', x: 478, y: 145 },
  { label: 'DE Germany', x: 515, y: 125 },
  { label: 'AE UAE', x: 605, y: 205 },
  { label: 'SG Singapore', x: 730, y: 252 },
  { label: 'MY Malaysia', x: 725, y: 235 },
  { label: 'AU Australia', x: 825, y: 315 },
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
  });
  const [consultSubmitted, setConsultSubmitted] = useState(false);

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
    `SPECIAL NOTE · Winter Internship 2026 Opened — Christmas Certificate Offer: ₹249 Now Just ₹${settings.certificateFeeInr}`,
    `CODEX SOLUTIONS AND TECHNOLOGIES · Virtual Internship Admissions Open Across ${domains.length} Tech Tracks`,
    '100% Free Internship Registration — Complete All Assigned Tasks & Earn Your Official Completion Certificate',
    'Passwordless Student Portal Login via Registered Email & Mobile Number',
    `Govt. MSME Registered Enterprise (${CODEX_ENTERPRISE.legalName}) · ${CODEX_ENTERPRISE.udyamNumber}`,
    `QR-Verifiable A4 Landscape Completion Certificates (Christmas Offer ₹${settings.certificateFeeInr}, Regular ₹249 via Razorpay)`,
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

  const handleConsultSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!consultForm.fullName.trim() || !consultForm.email.trim()) {
      onNotify('Enter your name and email address to schedule a consultation.');
      return;
    }
    setConsultSubmitted(true);
    onNotify(
      `Consultation request logged for ${consultForm.fullName.trim()}. Reach us directly at ${settings.companyEmail}.`
    );
    setConsultForm({ fullName: '', email: '', company: '', details: '' });
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const trackModules = getModulesForDomain(selectedTrack);

  return (
    <main>
      {/* 1. Dark Burgundy & Rose-Crimson Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0D101B] via-[#1C0A18] to-[#3A0A1E] text-white border-b border-[#C2185B]/25">
        <div
          className="pointer-events-none absolute -top-28 right-0 w-[460px] h-[460px] rounded-full opacity-25 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(251,55,104,0.85) 0%, rgba(154,20,74,0) 70%)',
          }}
          aria-hidden="true"
        />
        <RealisticSnowfall density="subtle" className="z-0 opacity-85" />

        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-24 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6" data-tour="tour-home">
            <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#FB3768]/40 bg-[#C2185B]/15 text-[11px] font-mono uppercase tracking-[0.14em] text-[#F9A8D4] font-semibold mb-6">
              <Sparkles className="w-3.5 h-3.5 text-[#FB3768]" />
              <span>{CODEX_ENTERPRISE.brand}</span>
              <span className="text-white/40" aria-hidden="true">·</span>
              <span className="text-white">{CODEX_ENTERPRISE.tagline}</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight leading-[1.08] text-white mb-5">
              Build Job-Ready Tech Skills –{' '}
              <span className="text-[#FB3768]">Virtual Internship 2026</span>
            </h1>

            <p className="text-base text-slate-200 leading-relaxed max-w-xl mb-7">
              <strong className="text-white">{CODEX_ENTERPRISE.brand}</strong>{' '}
              (Certificate Enterprise:{' '}
              <span className="text-[#F9A8D4] font-semibold">
                {CODEX_ENTERPRISE.legalName}
              </span>
              ) delivers Technology Services, IT Training &amp; Internships, and Digital Solutions. Enroll in our 30-day (1-Month) virtual program with instant Offer Letters, 1–2 minute task link review, and official QR-verifiable A4 completion certificates.
            </p>

            <div data-tour="tour-free-internship" className="grid sm:grid-cols-2 gap-x-6 gap-y-3 mb-8 text-sm text-slate-100">
              {[
                '100% Free Internship Registration',
                'Email & Mobile Student Login (No Passwords)',
                'Task Link Review Within 1–2 Minutes',
                'QR-Verified A4 Completion Certificate',
              ].map((item) => (
                <div key={item} className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#C2185B]/25 border border-[#FB3768]/60 text-[#F9A8D4] flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </span>
                  <span className="font-medium">{item}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-tour="tour-register-cta"
                onClick={() => onStartRegistration(selectedTrack)}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#FB3768] to-[#C2185B] hover:opacity-95 text-white text-sm font-extrabold transition-opacity cursor-pointer shadow-lg shadow-[#9A144A]/35"
              >
                Register Free
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                data-tour="tour-certificate-info"
                onClick={() => scrollToSection('academy')}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-[#F9A8D4]/40 bg-[#9A144A]/35 hover:bg-[#9A144A]/55 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <Award className="w-4 h-4 text-[#F9A8D4]" />
                Explore Internship
              </button>
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-white/25 bg-white/5 hover:bg-white/10 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Student Login
              </button>
            </div>

            {/* Official Government Recognition Strip: Realistic MSME & StartupTN */}
            <div className="mt-7 inline-flex flex-wrap items-center gap-4 rounded-xl bg-white/95 border border-white/20 px-4 py-2.5 shadow-lg">
              <div className="flex items-center gap-2.5 pr-3 border-r border-slate-200">
                <img
                  src={BRAND_ASSETS.msmeOfficial}
                  alt="MSME — Micro, Small & Medium Enterprises Government of India"
                  className="h-10 w-auto object-contain"
                />
                <div className="text-left leading-tight">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#0D1326]">
                    MSME Registered
                  </div>
                  <div className="text-[10px] font-mono font-semibold text-[#9A144A]">
                    {CODEX_ENTERPRISE.udyamNumber}
                  </div>
                </div>
              </div>
              <div className="flex items-center">
                <img
                  src={BRAND_ASSETS.startupTn}
                  alt="StartupTN — Government of Tamil Nadu"
                  className="h-7 sm:h-8 w-auto object-contain"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="grid sm:grid-cols-2 gap-4">
              {HERO_FEATURED_TRACKS.map((card) => (
                <button
                  key={card.title}
                  type="button"
                  onClick={() => {
                    setSelectedTrack(card.domain);
                    scrollToSection('academy');
                  }}
                  className="text-left rounded-2xl border border-white/15 bg-white/[0.06] backdrop-blur-md hover:border-[#FB3768]/70 hover:bg-white/[0.1] p-6 transition-all flex flex-col justify-between min-h-[154px] cursor-pointer group"
                >
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-[0.12em] font-semibold mb-2 text-[#F9A8D4]">
                      {card.tag}
                    </div>
                    <h2 className="font-display text-lg font-bold text-white group-hover:text-[#F9A8D4] transition-colors">
                      {card.title}
                    </h2>
                  </div>
                  <div className="mt-6 flex items-center justify-between text-xs">
                    <span className="text-slate-300">{card.meta}</span>
                    <span className="font-semibold text-[#FB3768]">
                      Explore →
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Rolling Announcements Marquee */}
      <div
        className="codex-marquee-wrap bg-[#3A0A1E] text-white overflow-hidden whitespace-nowrap border-b border-[#C2185B]/35 py-2.5 text-[11px] font-mono font-semibold tracking-[0.12em] uppercase"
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
                  <Megaphone className="w-3.5 h-3.5 text-[#FB3768] shrink-0" />
                  <span>{msg}</span>
                  <span className="text-[#F9A8D4]/50" aria-hidden="true">
                    ·
                  </span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Special Seasonal Dispatch: Winter Internship 2026 Opened + Christmas Offer */}
      <WinterInternshipNote
        domainCount={domains.length}
        selectedTrack={selectedTrack}
        certificateFeeInr={settings.certificateFeeInr}
        onApply={() => onStartRegistration(selectedTrack)}
        onExploreTracks={() => scrollToSection('academy')}
      />

      {/* 2. Our Services 3x2 White Grid */}
      <section id="services" className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#9A144A] font-semibold mb-2">
              Enterprise Solutions
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0D1326] mb-3">
              Our Services
            </h2>
            <p className="text-[#475569] text-base leading-relaxed">
              Empowering businesses with innovative technology solutions designed to enhance efficiency, accelerate growth, and create lasting digital impact.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
            {REFERENCE_SERVICES.map((srv) => {
              const Icon = srv.icon;
              return (
                <article
                  key={srv.title}
                  className="rounded-2xl border border-[#ECE8F0] bg-white p-6 hover:border-[#C2185B]/50 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="w-11 h-11 rounded-xl bg-[#FDF2F6] border border-[#F3DCE7] text-[#9A144A] flex items-center justify-center mb-5">
                      <Icon className="w-5 h-5 text-[#C2185B]" />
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
                      className="inline-flex items-center gap-1 text-sm font-semibold text-[#9A144A] hover:text-[#C2185B] transition-colors self-start"
                    >
                      Explore service
                      <ChevronRight className="w-4 h-4 text-[#FB3768]" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => scrollToSection('contact')}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-[#9A144A] hover:text-[#C2185B] transition-colors cursor-pointer self-start"
                    >
                      Request details
                      <ChevronRight className="w-4 h-4 text-[#FB3768]" />
                    </button>
                  )}
                </article>
              );
            })}
          </div>

          <div className="mt-10 grid md:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-[#F3DCE7] bg-[#FDF7FA] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#9A144A] font-semibold mb-1">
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
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#ECE8F0] hover:border-[#C2185B] text-sm font-semibold text-[#0D1326] whitespace-nowrap shrink-0"
              >
                Explore Training
                <ArrowRight className="w-4 h-4 text-[#C2185B]" />
              </a>
            </div>

            <div className="rounded-2xl border border-[#F3DCE7] bg-[#FDF7FA] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#9A144A] font-semibold mb-1">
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
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#ECE8F0] hover:border-[#C2185B] text-sm font-semibold text-[#0D1326] whitespace-nowrap shrink-0"
              >
                View Projects
                <ArrowRight className="w-4 h-4 text-[#C2185B]" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 3. SEO & Content Authority Split Section */}
      <section className="py-20 bg-[#FDF7FA] border-y border-[#F3DCE7]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5">
            <div className="inline-block px-3.5 py-1.5 rounded-lg border border-[#F3DCE7] bg-white text-xs font-semibold text-[#9A144A] mb-5">
              Digital Marketing &amp; SEO Authority
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0D1326] leading-[1.12] mb-5">
              Dominate Search Rankings with Our{' '}
              <span className="text-[#C2185B]">SEO &amp; Content Framework</span>
            </h2>
            <p className="text-[#475569] text-base leading-relaxed mb-8">
              We implement cutting-edge keyword strategies and optimize code structure to place your business at the top of search engine results. More visibility means more targeted traffic, higher authority, and increased leads.
            </p>
            <button
              type="button"
              onClick={() => scrollToSection('contact')}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] hover:opacity-95 text-white text-sm font-semibold transition-opacity cursor-pointer"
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
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#ECE8F0] bg-white p-6 flex items-start gap-4 hover:border-[#C2185B]/50 transition-colors"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#9A144A] text-white flex items-center justify-center shrink-0">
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
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Why Work With Us */}
      <section id="about" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="inline-block px-3.5 py-1.5 rounded-lg border border-[#F3DCE7] bg-[#FDF2F6] text-xs font-semibold text-[#9A144A] mb-5">
              Why Work With Us
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0D1326] leading-[1.1] mb-4">
              Your Success is{' '}
              <span className="text-[#C2185B]">Our Commitment</span>
            </h2>
            <p className="text-[#475569] text-base leading-relaxed mb-6">
              We go beyond delivering services — we build long-term partnerships that help your business grow, scale, and succeed.
            </p>

            <div className="rounded-xl border border-dashed border-[#C2185B]/50 bg-[#FDF7FA] p-5 mb-5">
              <div className="text-sm font-bold text-[#0D1326] mb-1">
                Our Core Philosophy · {CODEX_ENTERPRISE.tagline}
              </div>
              <p className="text-sm text-[#475569] leading-relaxed">
                Great digital solutions combine structured architecture, creativity, and practical engineering discipline designed for sustainable growth.
              </p>
            </div>

            <div className="rounded-xl border border-[#ECE8F0] bg-white p-4 mb-7 flex items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#9A144A] font-semibold">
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
                  className="text-xs font-semibold text-[#9A144A] hover:underline whitespace-nowrap"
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
                  className="text-[11px] font-medium text-[#475569] hover:text-[#9A144A] whitespace-nowrap"
                >
                  About Us →
                </a>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => scrollToSection('services')}
                className="px-6 py-3 rounded-xl bg-[#0D1326] hover:bg-[#3A0A1E] text-white text-sm font-semibold transition-colors cursor-pointer"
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
                className="px-5 py-3 rounded-xl border border-[#ECE8F0] hover:border-[#C2185B] bg-white text-sm font-semibold text-[#0D1326] transition-colors"
              >
                Full Services Page
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-5">
            {COMMITMENT_ITEMS.map((item) => (
              <div
                key={item.num}
                className="rounded-2xl border border-[#ECE8F0] border-t-2 border-t-[#C2185B] bg-white p-6 hover:shadow-sm transition-shadow"
              >
                <div className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#9A144A] text-white font-mono text-xs font-bold mb-4 tabular-nums">
                  {item.num}
                </div>
                <h3 className="font-display text-lg font-bold text-[#0D1326] mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-[#475569] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Academic Reach & Technologies Marquees */}
      <AcademicReachSection />
      <TechnologiesMarqueeSection />

      {/* 5. Global Reach Vector Map */}
      <section className="py-20 bg-[#FDF7FA] border-t border-[#F3DCE7]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0D1326] mb-3">
              Delivering Technology Worldwide
            </h2>
            <p className="text-[#475569] text-base leading-relaxed">
              <strong className="text-[#0D1326]">
                {CODEX_ENTERPRISE.brand}
              </strong>{' '}
              delivers technology and digital solutions to clients across global markets from our Kanchipuram headquarters.
            </p>
          </div>

          <div className="rounded-3xl border border-[#ECE8F0] bg-white p-4 sm:p-8 shadow-xs overflow-hidden">
            <svg
              viewBox="0 0 1000 420"
              className="w-full h-auto"
              role="img"
              aria-label="Global delivery map centered on Codex Solutions Headquarters in Kanchipuram, India"
            >
              <g fill="#E2E8F0">
                <path d="M115,90 L280,75 L320,120 L290,190 L225,220 L185,190 L145,140 Z" />
                <path d="M250,235 L320,255 L345,320 L300,395 L265,375 L255,305 Z" />
                <path d="M445,85 L560,80 L575,140 L515,155 L455,145 Z" />
                <path d="M455,165 L560,165 L590,235 L545,335 L495,330 L450,245 Z" />
                <path d="M565,75 L820,85 L845,165 L765,240 L675,245 L625,215 L575,165 Z" />
                <path d="M775,280 L875,275 L890,340 L815,355 L770,320 Z" />
              </g>

              <g
                fill="none"
                stroke="#C2185B"
                strokeWidth="1.6"
                strokeDasharray="5 5"
                opacity="0.8"
              >
                {GLOBAL_HUBS.map((hub) => {
                  const midX = (665 + hub.x) / 2;
                  const midY =
                    Math.min(665, hub.y) > 200
                      ? 150
                      : Math.min(200, hub.y) - 35;
                  return (
                    <path
                      key={hub.label}
                      d={`M665,200 Q${midX},${midY} ${hub.x},${hub.y}`}
                    />
                  );
                })}
              </g>

              {GLOBAL_HUBS.map((hub) => (
                <g key={hub.label}>
                  <circle cx={hub.x} cy={hub.y} r="5" fill="#9A144A" />
                  <rect
                    x={hub.x - 42}
                    y={hub.y + 8}
                    width="84"
                    height="18"
                    rx="4"
                    fill="#FFFFFF"
                    stroke="#ECE8F0"
                  />
                  <text
                    x={hub.x}
                    y={hub.y + 20}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="600"
                    fill="#0D1326"
                  >
                    {hub.label}
                  </text>
                </g>
              ))}

              <g>
                <circle
                  cx="665"
                  cy="200"
                  r="14"
                  fill="#FB3768"
                  opacity="0.22"
                />
                <circle cx="665" cy="200" r="6" fill="#9A144A" />
                <rect
                  x="612"
                  y="214"
                  width="106"
                  height="26"
                  rx="6"
                  fill="#FFFFFF"
                  stroke="#9A144A"
                />
                <text
                  x="665"
                  y="225"
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight="800"
                  fill="#0D1326"
                >
                  INDIA · HQ
                </text>
                <text
                  x="665"
                  y="235"
                  textAnchor="middle"
                  fontSize="7.5"
                  fill="#9A144A"
                >
                  Kanchipuram, Tamil Nadu
                </text>
              </g>
            </svg>
          </div>
        </div>
      </section>

      {/* 6. Industries We Serve + Registered Enterprise Accreditation */}
      <section
        id="industries"
        className="py-16 bg-white border-t border-[#ECE8F0]"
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
                className="rounded-xl border border-[#ECE8F0] bg-white px-5 py-4 flex items-center gap-3 hover:border-[#C2185B]/50 transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-[#C2185B] shrink-0" />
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
              className="px-6 py-2.5 rounded-full border border-[#ECE8F0] bg-white hover:bg-[#FDF2F6] text-sm font-semibold text-[#0D1326] transition-colors cursor-pointer"
            >
              {showMoreIndustries ? 'Show Less' : 'See More'}
            </button>
          </div>

          <div className="mt-16 pt-12 border-t border-[#ECE8F0] text-center">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#9A144A] font-semibold mb-7">
              Government Recognition, Enterprise Registration &amp; Signatory Details
            </p>
            <div className="grid sm:grid-cols-3 gap-5 max-w-5xl mx-auto">
              <div className="px-6 py-5 rounded-xl border border-[#ECE8F0] bg-white shadow-2xs flex flex-col items-center justify-center text-center">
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
                <div className="text-xs font-mono text-[#9A144A] font-semibold mt-1">
                  {CODEX_ENTERPRISE.udyamNumber}
                </div>
              </div>

              <div className="px-6 py-5 rounded-xl border border-[#ECE8F0] bg-white shadow-2xs flex flex-col items-center justify-center text-center">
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

              <div className="px-6 py-5 rounded-xl border border-[#F3DCE7] bg-[#FDF2F6] flex flex-col items-center justify-center text-center">
                <div className="text-[11px] font-mono uppercase tracking-widest text-[#9A144A] font-bold mb-1.5">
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
        className="py-20 bg-[#FDF7FA] border-y border-[#F3DCE7]"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6 mb-8">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#9A144A] font-semibold mb-2">
                Codex Academy Curriculum
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0D1326]">
                Guided internship tracks.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onStartRegistration(selectedTrack)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] hover:opacity-95 text-white text-sm font-semibold transition-opacity cursor-pointer"
            >
              Enroll Free in {selectedTrack}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-2 pb-6 border-b border-[#ECE8F0]">
            {domains.map((domain) => {
              const active = selectedTrack === domain;
              return (
                <button
                  key={domain}
                  type="button"
                  onClick={() => setSelectedTrack(domain)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#9A144A] text-white shadow-xs'
                      : 'bg-white text-[#475569] border border-[#ECE8F0] hover:text-[#9A144A]'
                  }`}
                >
                  {domain}
                </button>
              );
            })}
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
            {trackModules.map((mod) => (
              <div
                key={mod.order}
                className="rounded-xl p-5 border border-[#ECE8F0] bg-white hover:border-[#C2185B]/50 transition-colors"
              >
                <div className="flex items-center justify-between text-xs font-mono text-[#9A144A] font-semibold mb-2">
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
            ))}
          </div>
        </div>
      </section>

      {/* 8. Public Certificate Verification & QR Lookup */}
      <section id="verify" className="py-20 bg-white">
        <div className="max-w-3xl mx-auto px-5 sm:px-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.16em] text-[#9A144A] font-semibold mb-2">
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
            className="bg-[#FDF7FA] border border-[#F3DCE7] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#9A144A] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={certQuery}
                onChange={(e) => setCertQuery(e.target.value)}
                placeholder="Enter Certificate ID (e.g. CODEX-INT-2026-00001)"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-sm font-mono text-[#0D1326] focus:outline-none focus:border-[#9A144A]"
              />
            </div>
            <button
              type="submit"
              disabled={verifying || !certQuery.trim()}
              className="px-5 py-2.5 rounded-lg bg-[#9A144A] text-white text-sm font-semibold hover:bg-[#C2185B] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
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
                      href={`/verify.html?id=${encodeURIComponent(normalizedCertId)}`}
                      className="inline-block text-[#9A144A] underline font-sans font-semibold pt-1"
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
          <div className="rounded-2xl bg-gradient-to-r from-[#0D101B] via-[#3A0A1E] to-[#9A144A] border border-[#C2185B]/40 text-white p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#F9A8D4] font-semibold mb-2">
                CODEX SOLUTIONS AND TECHNOLOGIES · STUDENT PORTAL
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mb-3">
                Join our Free Virtual Internship — earn your QR-verified A4 certificate on completion.
              </h2>
              <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
                Internship registration and participation are 100% free with no upfront payment. Sign in seamlessly with your registered email and mobile number, complete all required tasks, and pay the ₹{settings.certificateFeeInr} certificate processing fee via Razorpay to receive your official QR-verified A4 completion certificate.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onStartRegistration(selectedTrack)}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white text-[#9A144A] hover:bg-[#FDF2F6] text-sm font-extrabold whitespace-nowrap transition-colors cursor-pointer"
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
        </div>
      </section>

      {/* Factual Frequently Asked Questions (Matches FAQPage Schema.org JSON-LD) */}
      <section
        id="faq"
        className="py-20 bg-[#FDF7FA] border-t border-[#F3DCE7]"
        aria-labelledby="faq-section-heading"
      >
        <div className="max-w-5xl mx-auto px-5 sm:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#9A144A] font-semibold mb-2">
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
                className="rounded-2xl border border-[#ECE8F0] bg-white p-6"
              >
                <div className="text-[10px] font-mono uppercase tracking-wider text-[#9A144A] font-bold mb-1.5">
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
              className="px-5 py-2.5 rounded-xl border border-[#ECE8F0] bg-white hover:bg-[#FDF2F6] text-sm font-semibold text-[#0D1326] transition-colors"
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
              className="px-5 py-2.5 rounded-xl bg-[#9A144A] hover:bg-[#C2185B] text-white text-sm font-semibold transition-colors"
            >
              Open Certificate Verification
            </a>
          </div>
        </div>
      </section>

      {/* 9. Dark Burgundy Corporate Consultation Section */}
      <section
        id="contact"
        className="py-20 bg-gradient-to-br from-[#0D101B] via-[#19070F] to-[#3A0A1E] text-white border-t border-[#C2185B]/25"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6">
            <div className="inline-block px-3.5 py-1.5 rounded-lg bg-[#C2185B] text-white text-xs font-bold mb-6">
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
                  <span className="w-6 h-6 rounded-full border border-[#FB3768]/60 bg-[#C2185B]/20 text-[#F9A8D4] flex items-center justify-center shrink-0 mt-0.5">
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
                className="rounded-xl border border-white/15 bg-white/[0.05] hover:border-[#FB3768]/60 hover:bg-white/[0.08] px-4 py-3 flex items-center gap-3 transition-colors group"
              >
                <span className="w-9 h-9 rounded-lg bg-[#C2185B]/25 border border-[#FB3768]/40 text-[#F9A8D4] flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    Official Email
                  </span>
                  <span className="block text-xs sm:text-sm font-semibold text-white group-hover:text-[#F9A8D4] truncate">
                    {settings.companyEmail}
                  </span>
                </span>
              </a>

              <a
                href={CODEX_ENTERPRISE.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-white/15 bg-white/[0.05] hover:border-[#FB3768]/60 hover:bg-white/[0.08] px-4 py-3 flex items-center justify-between gap-3 transition-colors group"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-[#0A66C2]/25 border border-[#38BDF8]/30 text-[#F9A8D4] group-hover:text-white flex items-center justify-center shrink-0">
                    <LinkedInIcon className="w-4 h-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      Official LinkedIn
                    </span>
                    <span className="block text-xs sm:text-sm font-semibold text-white group-hover:text-[#F9A8D4] truncate">
                      Connect on LinkedIn
                    </span>
                  </span>
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#F9A8D4] shrink-0" />
              </a>

              <a
                href={`tel:${settings.companyPhone.replace(/\s+/g, '')}`}
                className="sm:col-span-2 rounded-xl border border-white/10 bg-white/[0.03] hover:border-[#FB3768]/50 px-4 py-2.5 flex items-center gap-2.5 text-xs text-slate-300 hover:text-white transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-[#F9A8D4] shrink-0" />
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
                  className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#FB3768]"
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
                  className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#FB3768]"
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
                  className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#FB3768]"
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
                  className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#FB3768]"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#FB3768] to-[#C2185B] hover:opacity-95 text-white text-sm font-extrabold transition-opacity cursor-pointer"
              >
                {consultSubmitted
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
