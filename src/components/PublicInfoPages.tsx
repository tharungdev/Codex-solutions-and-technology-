import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  Building2,
  Check,
  ChevronDown,
  Code2,
  Compass,
  Cpu,
  FileText,
  FolderGit2,
  Globe,
  HelpCircle,
  Layers,
  Loader2,
  Mail,
  MapPin,
  PenTool,
  Phone,
  Scale,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Workflow,
} from 'lucide-react';
import { LinkedInIcon } from './LinkedInIcon';
import { NewYearCelebrationBanner } from './NewYearCelebrationBanner';
import {
  BRAND_ASSETS,
  BUSINESS_DIVISIONS,
  CODEX_ENTERPRISE,
  SERVICE_DETAIL_PAGES,
  SERVICE_OFFERINGS,
  TRACK_MODULES,
  getModulesForDomain,
  type ServiceDetailSpec,
} from '../data/curriculum';
import {
  INTERNSHIP_TRACK_BY_DOMAIN,
  INTERNSHIP_TRACK_CATEGORIES,
  INTERNSHIP_TRACKS,
} from '../data/internshipTracks';
import { submitConsultationRequest } from '../firebase';
import { PUBLIC_FAQ_ITEMS } from '../seo';
import type { InternshipDomain, InternshipStudent, WebsiteSettings } from '../types';
import { CompanyProfileVideo } from './CompanyProfileVideo';
import { CertificatePreview } from './CertificatePreview';
import { OfferLetterPreview } from './OfferLetterPreview';

export interface PublicPageNavProps {
  settings: WebsiteSettings;
  onNavigatePath: (path: string) => void;
  onStartRegistration: (domain?: string) => void;
  onOpenLogin: () => void;
  onNotify: (msg: string) => void;
  onOpenRewards?: () => void;
}

const FULL_SERVICE_LIST: Array<{
  title: string;
  summary: string;
  deliverables: string[];
  icon: typeof Globe;
  detailPath?: string;
}> = [
  {
    title: 'Web Development',
    summary:
      'Responsive business websites, corporate portals, and full-stack React web applications built with semantic HTML, fast loading pipelines, and technical SEO.',
    deliverables: [
      'Full-Stack React + TypeScript Apps',
      'Technical SEO & Schema.org Markup',
      'Responsive UI & Core Web Vitals',
    ],
    icon: Globe,
    detailPath: '/services/web-development',
  },
  {
    title: 'Mobile Application Development',
    summary:
      'Mobile-first web and cross-platform application experiences engineered for reliable touch ergonomics, responsive layouts, and API-driven synchronization.',
    deliverables: [
      'Cross-Platform Interfaces',
      'Mobile-First Touch Ergonomics',
      'Secure Cloud API Sync',
    ],
    icon: Smartphone,
    detailPath: '/services/mobile-app-development',
  },
  {
    title: 'Software Development',
    summary:
      'Custom software systems, tailored CRM platforms, student portals, and role-based operational software aligned to your real internal business workflows.',
    deliverables: [
      'Custom Business Software',
      'Role-Based Access & Portals',
      'Audit-Ready Persistence',
    ],
    icon: Code2,
    detailPath: '/services/software-development',
  },
  {
    title: 'UI/UX Design',
    summary:
      'Structured user journeys, consistent component libraries, crisp accessible typography, and visual product prototypes crafted before implementation.',
    deliverables: [
      'Design Systems & Tokens',
      'Interactive User Flows',
      'Accessibility & Visual Polish',
    ],
    icon: PenTool,
  },
  {
    title: 'AI Integration',
    summary:
      'Practical integration of generative AI capabilities, structured prompt workflows, and intelligent API-backed automation inside production software.',
    deliverables: [
      'LLM API Integrations',
      'Server-Side AI Proxy Safety',
      'Assisted Document Workflows',
    ],
    icon: Bot,
    detailPath: '/services/ai-automation',
  },
  {
    title: 'Automation',
    summary:
      'End-to-end business process automation replacing repetitive manual onboarding, A4 PDF generation, and status verification tasks with reliable pipelines.',
    deliverables: [
      'Document & PDF Pipelines',
      'QR & Registry Automation',
      'Event-Driven Webhooks',
    ],
    icon: Workflow,
    detailPath: '/services/ai-automation',
  },
  {
    title: 'Digital Solutions',
    summary:
      'Integrated cloud databases, serverless edge architectures on Cloudflare Workers, Firebase security hardening, and server-verified Razorpay checkouts.',
    deliverables: [
      'Cloudflare Workers & Edge APIs',
      'Firebase Security Hardening',
      'Razorpay Payment Integration',
    ],
    icon: Layers,
  },
  {
    title: 'Technical Consulting',
    summary:
      'Architecture reviews, stack modernization, platform migrations, security audits, and performance optimization guidance for growing teams.',
    deliverables: [
      'Architecture & Code Audits',
      'Cloud & Stack Advisory',
      'Migration & Scaling Roadmaps',
    ],
    icon: Compass,
  },
];

export function PublicFooter({
  settings,
  onNavigatePath,
}: {
  settings: WebsiteSettings;
  onNavigatePath: (path: string) => void;
}) {
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigatePath(path);
  };

  return (
    <footer className="bg-[#090C14] text-slate-300 py-12 border-t border-[#C2185B]/25">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-8 text-xs">
        <div className="grid md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5 space-y-2">
            <div className="text-white font-display text-sm font-extrabold tracking-tight">
              {CODEX_ENTERPRISE.brand}
            </div>
            <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#FBCFE8] font-semibold">
              {CODEX_ENTERPRISE.tagline}
            </div>
            <p className="text-slate-400 leading-relaxed">
              Registered Enterprise:{' '}
              <span className="text-[#FBCFE8] font-semibold">
                {CODEX_ENTERPRISE.legalName}
              </span>{' '}
              · MSME / Udyam: {CODEX_ENTERPRISE.udyamNumber}
            </p>
            <p className="text-slate-400 leading-relaxed">
              Founder &amp; CEO: {CODEX_ENTERPRISE.signatory} · {settings.companyAddress}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-slate-300">
              <a
                href={`tel:${settings.companyPhone.replace(/\s+/g, '')}`}
                className="hover:text-[#FBCFE8] transition-colors"
              >
                {settings.companyPhone}
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={`mailto:${settings.companyEmail}`}
                className="hover:text-[#FBCFE8] transition-colors"
              >
                {settings.companyEmail}
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={CODEX_ENTERPRISE.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Codex Solutions and Technologies on LinkedIn"
                className="inline-flex items-center gap-1.5 text-[#FBCFE8] hover:underline font-semibold"
              >
                <LinkedInIcon className="w-3.5 h-3.5 shrink-0" />
                <span>LinkedIn Profile</span>
              </a>
            </div>
          </div>

          <nav
            aria-label="Footer navigation"
            className="md:col-span-4 grid grid-cols-2 gap-y-2 gap-x-4 text-slate-300"
          >
            <a href="/" onClick={(e) => handleLink(e, '/')} className="hover:text-[#FBCFE8] transition-colors">
              Home
            </a>
            <a href="/company-profile" onClick={(e) => handleLink(e, '/company-profile')} className="hover:text-[#FBCFE8] transition-colors">
              Company Profile
            </a>
            <a href="/services" onClick={(e) => handleLink(e, '/services')} className="hover:text-[#FBCFE8] transition-colors">
              Services
            </a>
            <a href="/internships" onClick={(e) => handleLink(e, '/internships')} className="hover:text-[#FBCFE8] transition-colors">
              Virtual Internships
            </a>
            <a href="/training" onClick={(e) => handleLink(e, '/training')} className="hover:text-[#FBCFE8] transition-colors">
              IT Training
            </a>
            <a href="/projects" onClick={(e) => handleLink(e, '/projects')} className="hover:text-[#FBCFE8] transition-colors">
              Projects
            </a>
            <a href="/about" onClick={(e) => handleLink(e, '/about')} className="hover:text-[#FBCFE8] transition-colors">
              About Us
            </a>
            <a
              href="/verify-certificate"
              onClick={(e) => handleLink(e, '/verify-certificate')}
              className="hover:text-[#FBCFE8] transition-colors"
            >
              Verify Certificate
            </a>
            <a href="/faq" onClick={(e) => handleLink(e, '/faq')} className="hover:text-[#FBCFE8] transition-colors">
              FAQ
            </a>
            <a href="/contact" onClick={(e) => handleLink(e, '/contact')} className="hover:text-[#FBCFE8] transition-colors">
              Contact
            </a>
            <a href="/privacy-policy" onClick={(e) => handleLink(e, '/privacy-policy')} className="hover:text-[#FBCFE8] transition-colors">
              Privacy Policy
            </a>
            <a href="/terms" onClick={(e) => handleLink(e, '/terms')} className="hover:text-[#FBCFE8] transition-colors">
              Terms &amp; Conditions
            </a>
          </nav>

          <div className="md:col-span-3 flex md:justify-end">
            <div className="inline-flex flex-wrap items-center gap-4 bg-white rounded-xl px-4 py-2.5">
              <img
                src={BRAND_ASSETS.msmeOfficial}
                alt="MSME Registered — Micro, Small & Medium Enterprises Government of India"
                loading="lazy"
                decoding="async"
                className="h-9 w-auto object-contain"
              />
              <span className="h-6 w-px bg-slate-200" aria-hidden="true" />
              <img
                src={BRAND_ASSETS.startupTn}
                alt="StartupTN — Government of Tamil Nadu"
                loading="lazy"
                decoding="async"
                className="h-6 w-auto object-contain"
              />
            </div>
          </div>
        </div>

        <div className="pt-5 border-t border-white/10 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] text-slate-400">
          <span className="font-mono uppercase tracking-[0.14em] text-[#FBCFE8]/80 font-semibold">
            Service Guides:
          </span>
          <a href="/services/web-development" onClick={(e) => handleLink(e, '/services/web-development')} className="hover:text-[#FBCFE8] transition-colors">
            Web Development
          </a>
          <span aria-hidden="true">·</span>
          <a href="/services/software-development" onClick={(e) => handleLink(e, '/services/software-development')} className="hover:text-[#FBCFE8] transition-colors">
            Software Development
          </a>
          <span aria-hidden="true">·</span>
          <a href="/services/mobile-app-development" onClick={(e) => handleLink(e, '/services/mobile-app-development')} className="hover:text-[#FBCFE8] transition-colors">
            Mobile App Development
          </a>
          <span aria-hidden="true">·</span>
          <a href="/services/ai-automation" onClick={(e) => handleLink(e, '/services/ai-automation')} className="hover:text-[#FBCFE8] transition-colors">
            AI &amp; Automation
          </a>
        </div>

        <div className="pt-5 sm:pt-6 border-t border-white/10 text-center space-y-2 px-2">
          <p className="font-display text-[11px] sm:text-xs font-semibold tracking-[0.14em] text-slate-400">
            © 2026 CODEX SOLUTIONS AND TECHNOLOGIES. ALL RIGHTS RESERVED.
          </p>
          <p className="text-xs sm:text-[13px] font-medium tracking-[0.03em] text-[#FBCFE8]/75">
            Innovating today. Engineering tomorrow. Empowering the digital future.
          </p>
        </div>
      </div>
    </footer>
  );
}

export function ServicesPage({
  settings,
  onNavigatePath,
  onStartRegistration,
}: PublicPageNavProps) {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <main className="flex-1">
        <section className="bg-gradient-to-br from-[#0B0D19] via-[#1A1025] to-[#2E0B22] text-white py-16 sm:py-20 border-b border-[#C2185B]/25">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#FBCFE8] font-semibold mb-3">
              Codex Solutions and Technologies · {CODEX_ENTERPRISE.tagline}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight max-w-3xl mb-5">
              Technology Services &amp; Digital Solutions
            </h1>
            <p className="text-base text-slate-200 leading-relaxed max-w-2xl mb-8">
              Codex Solutions and Technologies delivers end-to-end web engineering, mobile application development, custom software, UI/UX design, AI integration, process automation, digital solutions, and technical consulting.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/contact');
                }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] text-white text-sm font-bold"
              >
                Request a Consultation
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="/projects"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/projects');
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/25 bg-white/5 hover:bg-white/10 text-white text-sm font-semibold"
              >
                View Real Systems Built
              </a>
              <a
                href="/internships"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/internships');
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/25 bg-white/5 hover:bg-white/10 text-white text-sm font-semibold"
              >
                Explore Virtual Internships
              </a>
              <a
                href="/company-profile"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/company-profile');
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/25 bg-white/5 hover:bg-white/10 text-white text-sm font-semibold"
              >
                Company Profile
              </a>
            </div>
          </div>
        </section>

        <section className="py-16 sm:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-12">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D1326] mb-3">
                8 Core Engineering &amp; Consulting Capabilities
              </h2>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                Every engagement is structured around maintainable architecture, transparent project milestones, and verifiable production deployment.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {FULL_SERVICE_LIST.map((srv) => {
                const Icon = srv.icon;
                return (
                  <article
                    key={srv.title}
                    className="rounded-2xl border border-[#E2E8F0] bg-white p-6 flex flex-col justify-between hover:border-[#C2185B]/45 transition-colors"
                  >
                    <div>
                      <div className="w-11 h-11 rounded-xl bg-[#FCE7F3] border border-[#F2C6D8] text-[#9A144A] flex items-center justify-center mb-5">
                        <Icon className="w-5 h-5 text-[#C2185B]" />
                      </div>
                      <h3 className="font-display text-lg font-bold text-[#0D1326] mb-2.5">
                        {srv.title}
                      </h3>
                      <p className="text-sm text-[#475569] leading-relaxed mb-5">
                        {srv.summary}
                      </p>
                      <ul className="space-y-2 text-xs text-[#0D1326] font-medium mb-6">
                        {srv.deliverables.map((d) => (
                          <li key={d} className="flex items-center gap-2">
                            <Check className="w-3.5 h-3.5 text-[#C2185B] shrink-0" />
                            <span>{d}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <a
                      href={srv.detailPath || '/contact'}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigatePath(srv.detailPath || '/contact');
                      }}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#9A144A] hover:text-[#C2185B]"
                    >
                      {srv.detailPath ? 'View Service Details' : 'Discuss your project'}
                      <ArrowRight className="w-4 h-4" />
                    </a>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="py-14 bg-[#FDF2F7] border-t border-[#F2C6D8]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-[#0D1326] mb-2">
                Looking for IT Training or Virtual Internships?
              </h2>
              <p className="text-sm text-[#475569] max-w-xl">
                Alongside software delivery, Codex Solutions and Technologies offers project-based IT training and 30-day online virtual internships across 8 domains with free registration.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onStartRegistration()}
                className="px-5 py-3 rounded-xl bg-[#9A144A] hover:bg-[#C2185B] text-white text-sm font-bold cursor-pointer"
              >
                Register Free for Internship
              </button>
              <a
                href="/training"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/training');
                }}
                className="px-5 py-3 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#FCE7F3] text-[#0D1326] text-sm font-semibold"
              >
                Explore Training
              </a>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter settings={settings} onNavigatePath={onNavigatePath} />
    </div>
  );
}

export function InternshipsPage({
  settings,
  onNavigatePath,
  onStartRegistration,
  onOpenLogin,
  onOpenRewards,
}: PublicPageNavProps) {
  const domains =
    settings.domains.length > 0
      ? settings.domains
      : ['Full Stack Web Development'];
  const [selectedTrack, setSelectedTrack] = useState<InternshipDomain>(domains[0]);
  const trackModules = getModulesForDomain(selectedTrack);
  const selectedTrackSpec = INTERNSHIP_TRACK_BY_DOMAIN[selectedTrack];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <main className="flex-1">
        <section className="relative overflow-hidden bg-gradient-to-br from-[#0B0D19] via-[#1A1025] to-[#2E0B22] text-white py-16 sm:py-20 border-b border-[#C2185B]/25">
          <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8">
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#FBCFE8] font-semibold mb-3">
              Codex Academy · 30-Day Virtual Internship Programs
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight max-w-3xl mb-5">
              Online Virtual Internships Across {domains.length} Technology Tracks
            </h1>
            <p className="text-base text-slate-200 leading-relaxed max-w-2xl mb-8">
              Register 100% free with Codex Solutions and Technologies ({CODEX_ENTERPRISE.legalName}). Receive your official Offer Letter PDF immediately, complete 5 structured modules over 30 days, and optionally unlock your QR-verifiable A4 completion certificate for ₹{settings.certificateFeeInr} via Razorpay upon approval.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onStartRegistration(selectedTrack)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] text-white text-sm font-bold cursor-pointer"
              >
                Register Free Now
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/25 bg-white/5 hover:bg-white/10 text-white text-sm font-semibold cursor-pointer"
              >
                Student Portal Login
              </button>
              <a
                href="/verify-certificate"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/verify-certificate');
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#FBCFE8]/40 bg-[#9A144A]/35 text-white text-sm font-semibold"
              >
                <Award className="w-4 h-4 text-[#FBCFE8]" />
                Verify Certificate
              </a>
              {onOpenRewards && (
                <button
                  type="button"
                  onClick={onOpenRewards}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-amber-300/45 bg-amber-400/15 hover:bg-amber-400/25 text-amber-100 text-sm font-semibold cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  View Student Rewards
                </button>
              )}
            </div>
          </div>
        </section>

        <NewYearCelebrationBanner
          variant="compact"
          certificateFeeInr={settings.certificateFeeInr}
          onStartRegistration={() => onStartRegistration(selectedTrack)}
          onOpenLogin={onOpenLogin}
        />

        <section className="py-12 sm:py-16 bg-white">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D1326] mb-3">
              How the 30-Day Virtual Internship Works
            </h2>
            <p className="text-sm sm:text-base text-[#475569] max-w-2xl mb-8">
              A clear, transparent workflow from free student registration through project submission and public certificate verification.
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  step: '01',
                  title: 'Free Registration & Offer Letter',
                  desc: 'Enroll with your name, email, mobile number, college, and preferred track. Download your personalized Offer Letter PDF in the Student Portal.',
                },
                {
                  step: '02',
                  title: '5 Guided Modules (30 Days)',
                  desc: 'Complete 1 onboarding prerequisite and 4 weekly hands-on project modules tailored to your chosen technology domain.',
                },
                {
                  step: '03',
                  title: 'Submit Project Links',
                  desc: 'Submit your GitHub repository or live deployment links inside your Student Portal for fast review and progress tracking.',
                },
                {
                  step: '04',
                  title: 'Optional QR-Verified Certificate',
                  desc: `After all 5 modules are approved, optionally pay the ₹${settings.certificateFeeInr} processing fee via Razorpay to unlock your QR-verifiable A4 Completion Certificate.`,
                },
              ].map((item) => (
                <article
                  key={item.step}
                  className="rounded-2xl border border-[#E2E8F0] p-6 bg-[#FDFCFE]"
                >
                  <div className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#9A144A] text-white font-mono text-xs font-bold mb-4">
                    {item.step}
                  </div>
                  <h3 className="font-display text-base font-bold text-[#0D1326] mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed">{item.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16 bg-[#FDF2F7] border-y border-[#F2C6D8]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D1326] mb-2">
                  Explore Track Curriculum &amp; Weekly Projects
                </h2>
                <p className="text-sm text-[#475569]">
                  Select any internship domain below to inspect all 5 required modules.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onStartRegistration(selectedTrack)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#9A144A] hover:bg-[#C2185B] text-white text-sm font-semibold cursor-pointer"
              >
                Enroll Free in {selectedTrack}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2 pb-6 border-b border-[#E2E8F0]">
              {domains.map((domain) => (
                <button
                  key={domain}
                  type="button"
                  onClick={() => setSelectedTrack(domain)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    selectedTrack === domain
                      ? 'bg-[#9A144A] text-white'
                      : 'bg-white text-[#475569] border border-[#E2E8F0] hover:text-[#9A144A]'
                  }`}
                >
                  {domain}
                </button>
              ))}
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
              {trackModules.map((mod) => (
                <article
                  key={mod.order}
                  className="rounded-xl p-5 border border-[#E2E8F0] bg-white"
                >
                  <div className="flex items-center justify-between text-xs font-mono text-[#9A144A] font-semibold mb-2">
                    <span>{mod.kind}</span>
                    <span className="text-[#64748B]">0{mod.order} / 05</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0D1326] mb-2">{mod.title}</h3>
                  <p className="text-sm text-[#475569] leading-relaxed">{mod.description}</p>
                </article>
              ))}
            </div>

            {selectedTrackSpec && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white border border-[#F2C6D8] px-5 py-4">
                <p className="text-sm text-[#334155]">
                  Want full syllabus, skills covered, eligibility, and FAQs for{' '}
                  <strong className="text-[#0D1326]">{selectedTrackSpec.domain}</strong>?
                </p>
                <a
                  href={selectedTrackSpec.path}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath(selectedTrackSpec.path);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FCE7F3] hover:bg-[#F2C6D8] text-[#9A144A] text-sm font-semibold transition-colors"
                >
                  Open {selectedTrackSpec.shortName} Page
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            )}
          </div>
        </section>

        {/* Categorized Directory of All 28 Individual Internship Landing Pages */}
        <section className="py-16 bg-white border-b border-[#E2E8F0]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="max-w-3xl mb-10">
              <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#9A144A] font-semibold mb-2">
                Complete Track Directory
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D1326] mb-2">
                All {INTERNSHIP_TRACKS.length} Dedicated Internship Track Pages
              </h2>
              <p className="text-sm sm:text-base text-[#475569]">
                Browse every domain by category for complete weekly assignments, tools practiced, eligibility criteria, and direct track registration.
              </p>
            </div>

            <div className="space-y-10">
              {INTERNSHIP_TRACK_CATEGORIES.map((category) => {
                const tracksInCategory = INTERNSHIP_TRACKS.filter(
                  (t) => t.category === category
                );
                if (tracksInCategory.length === 0) return null;
                return (
                  <div key={category}>
                    <h3 className="font-display text-lg font-bold text-[#0D1326] mb-4 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#9A144A]" />
                      {category}
                      <span className="text-xs font-mono font-semibold text-[#64748B]">
                        ({tracksInCategory.length})
                      </span>
                    </h3>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {tracksInCategory.map((track) => (
                        <a
                          key={track.slug}
                          href={track.path}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigatePath(track.path);
                          }}
                          className="group rounded-xl border border-[#E2E8F0] hover:border-[#9A144A]/50 bg-[#FDFCFE] p-5 transition-all hover:shadow-sm flex flex-col justify-between gap-3"
                        >
                          <div>
                            <h4 className="font-display text-sm sm:text-base font-bold text-[#0D1326] group-hover:text-[#9A144A] mb-1.5">
                              {track.domain}
                            </h4>
                            <p className="text-xs text-[#475569] leading-relaxed line-clamp-2">
                              {track.overview}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A144A]">
                            Explore syllabus &amp; apply
                            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Transparent Program Details, Eligibility, Stipend & Refund Policy */}
        <section className="py-16 bg-white border-b border-[#E2E8F0]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="max-w-3xl mb-10">
              <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#9A144A] font-semibold mb-2">
                Program Transparency &amp; Policies
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D1326] mb-2">
                Eligibility, Outcomes, Pricing &amp; Refund Policy
              </h2>
              <p className="text-sm sm:text-base text-[#475569]">
                Complete factual details about the 30-day virtual internship before you register.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 text-sm">
              {[
                {
                  title: 'Duration & Format',
                  body: '30 days (1 month), fully online and self-paced via the Student Portal. Suitable alongside college schedules.',
                },
                {
                  title: 'Eligibility',
                  body: 'Open to engineering, computer applications, arts & science college students, and recent graduates seeking practical project experience.',
                },
                {
                  title: 'Available Domains',
                  body: domains.join(', ') + '.',
                },
                {
                  title: 'Weekly Tasks & Outcomes',
                  body: '1 onboarding prerequisite plus 4 weekly project tasks building real deliverables you can publish on GitHub or live demos to strengthen your portfolio.',
                },
                {
                  title: 'Application & Offer Letter Process',
                  body: 'Submit the free registration form, sign in with your registered email and mobile number, and download your official Offer Letter PDF immediately.',
                },
                {
                  title: 'Certificate Eligibility',
                  body: 'Submit and receive approval for all 5 required modules (onboarding + 4 weekly tasks) inside the Student Portal.',
                },
                {
                  title: 'Optional Certificate Processing Fee',
                  body: `Registration, curriculum, and task submissions are 100% free. After approval, an optional ₹${settings.certificateFeeInr} processing fee via Razorpay unlocks the QR-verified A4 completion certificate.`,
                },
                {
                  title: 'Stipend Information',
                  body: 'This is an unpaid, skill-focused educational virtual internship unless a separate paid role is explicitly announced.',
                },
                {
                  title: 'Refund & Cancellation Policy',
                  body: `Free registration carries zero cancellation charge. Optional certificate fees are generally non-refundable once the digital credential is issued; verified duplicate or failed Razorpay transactions are reconciled or refunded via ${settings.companyEmail}.`,
                },
              ].map((item) => (
                <article
                  key={item.title}
                  className="rounded-2xl border border-[#E2E8F0] bg-[#FDFCFE] p-6"
                >
                  <h3 className="font-display text-base font-bold text-[#0D1326] mb-2">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                    {item.body}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Watermarked SAMPLE Offer Letter & Certificate Previews (Fictional Data) */}
        <section className="py-16 bg-[#FDF2F7]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
            <div className="max-w-3xl">
              <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#9A144A] font-semibold mb-2">
                Illustrative Credential Previews
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D1326] mb-2">
                Sample Offer Letter &amp; Completion Certificate
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed">
                Preview the official document formats issued through the Student Portal. Both previews below display fictional sample data (<strong className="text-[#0D1326]">Aarav Sharma</strong>) with a <strong className="text-[#0D1326]">SAMPLE</strong> watermark and cannot be verified in the live registry.
              </p>
            </div>

            <div className="grid xl:grid-cols-2 gap-8 items-start">
              {/* Sample Offer Letter */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-[#0D1326]">
                  <span>Sample Internship Offer Letter (A4 Portrait Format)</span>
                  <span className="font-mono text-[#9A144A]">NOT VALID · SAMPLE</span>
                </div>
                <div className="relative overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-sm">
                  <div className="max-h-[520px] overflow-hidden pointer-events-none select-none">
                    <OfferLetterPreview
                      student={
                        {
                          studentId: 'sample-preview',
                          studentCode: 'COD-SAMPLE-000',
                          fullName: 'Aarav Sharma',
                          email: 'sample@example.com',
                          mobile: '0000000000',
                          college: 'Sample Institute of Technology',
                          degree: 'B.E. Computer Science',
                          internshipDomain: selectedTrack,
                          internshipStartDate: '2026-12-01',
                          status: 'ACTIVE',
                          certificateEligible: false,
                          certificateIssued: false,
                          certificateId: null,
                          paymentStatus: 'UNPAID',
                          createdAt: '2026-12-01T00:00:00.000Z',
                          updatedAt: '2026-12-01T00:00:00.000Z',
                        } as unknown as InternshipStudent
                      }
                      settings={settings}
                    />
                  </div>
                  <div
                    className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-white/10"
                    aria-hidden="true"
                  >
                    <span className="rotate-[-28deg] border-4 border-rose-700/70 bg-white/75 px-8 py-2 text-3xl sm:text-5xl font-black tracking-[0.28em] text-rose-700/80 uppercase shadow-sm">
                      SAMPLE
                    </span>
                  </div>
                </div>
              </div>

              {/* Sample Completion Certificate */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-[#0D1326]">
                  <span>Sample Completion Certificate (A4 Landscape Format)</span>
                  <span className="font-mono text-[#9A144A]">NOT VALID · SAMPLE</span>
                </div>
                <div className="relative overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-sm">
                  <div className="pointer-events-none select-none">
                    <CertificatePreview
                      studentName="Aarav Sharma"
                      studentCode="COD-SAMPLE-000"
                      internshipDomain={selectedTrack}
                      startDate="2026-12-01"
                      endDate="2026-12-30"
                      issueDate="2026-12-30"
                      certificateId="CODEX-SAMPLE-00000"
                      isPreviewDraft
                    />
                  </div>
                  <div
                    className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-white/5"
                    aria-hidden="true"
                  >
                    <span className="rotate-[-24deg] border-4 border-rose-700/70 bg-white/75 px-8 py-2 text-3xl sm:text-5xl font-black tracking-[0.28em] text-rose-700/80 uppercase shadow-sm">
                      SAMPLE
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter settings={settings} onNavigatePath={onNavigatePath} />
    </div>
  );
}

export function AboutPage({
  settings,
  onNavigatePath,
  onStartRegistration,
}: PublicPageNavProps) {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <main className="flex-1">
        <section className="bg-gradient-to-br from-[#0B0D19] via-[#1A1025] to-[#2E0B22] text-white py-16 sm:py-20 border-b border-[#C2185B]/25">
          <div className="max-w-5xl mx-auto px-5 sm:px-8">
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#FBCFE8] font-semibold mb-3">
              Official Organization Profile · {CODEX_ENTERPRISE.tagline}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight mb-5">
              About Codex Solutions and Technologies
            </h1>
            <p className="text-base text-slate-200 leading-relaxed max-w-3xl">
              Codex Solutions and Technologies (registered enterprise:{' '}
              <strong className="text-white">{CODEX_ENTERPRISE.legalName}</strong>) is a technology services, IT training, virtual internship, and digital solutions enterprise founded by{' '}
              <strong className="text-white">Tharun G</strong> in Kanchipuram, Tamil Nadu, India.
            </p>
          </div>
        </section>

        <section className="py-16 bg-white">
          <div className="max-w-5xl mx-auto px-5 sm:px-8 space-y-12">
            <div className="grid md:grid-cols-2 gap-8">
              <div className="rounded-2xl border border-[#E2E8F0] p-7">
                <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#9A144A] font-bold mb-3">
                  <Building2 className="w-4 h-4" />
                  Verified Enterprise Details
                </div>
                <h2 className="font-display text-2xl font-extrabold text-[#0D1326] mb-4">
                  Company Identity &amp; Registration
                </h2>
                <dl className="space-y-3 text-sm">
                  <div>
                    <dt className="text-xs font-mono uppercase text-[#64748B]">Brand Name</dt>
                    <dd className="font-semibold text-[#0D1326]">{CODEX_ENTERPRISE.brand}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-mono uppercase text-[#64748B]">Official Tagline</dt>
                    <dd className="font-semibold text-[#9A144A]">{CODEX_ENTERPRISE.tagline}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-mono uppercase text-[#64748B]">Registered Enterprise Name</dt>
                    <dd className="font-semibold text-[#0D1326]">{CODEX_ENTERPRISE.legalName}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-mono uppercase text-[#64748B]">Founder &amp; CEO</dt>
                    <dd className="font-semibold text-[#0D1326]">Tharun G</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-mono uppercase text-[#64748B]">Brand vs. Registered Enterprise</dt>
                    <dd className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                      <strong>{CODEX_ENTERPRISE.brand}</strong> is the public-facing brand operated under the MSME-registered enterprise <strong>{CODEX_ENTERPRISE.legalName}</strong>.
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-mono uppercase text-[#64748B]">MSME / Udyam Registration</dt>
                    <dd className="font-mono font-semibold text-[#9A144A]">
                      {CODEX_ENTERPRISE.udyamNumber}{' '}
                      <a
                        href="https://udyamregistration.gov.in/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-sans text-xs font-medium underline hover:text-[#C2185B]"
                      >
                        (Verify on Udyam Portal)
                      </a>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-mono uppercase text-[#64748B]">Official Website</dt>
                    <dd>
                      <a href={CODEX_ENTERPRISE.officialUrl} className="text-[#9A144A] font-semibold hover:underline">
                        {CODEX_ENTERPRISE.officialUrl}
                      </a>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-mono uppercase text-[#64748B]">Official Email</dt>
                    <dd>
                      <a
                        href={`mailto:${settings.companyEmail}`}
                        className="text-[#9A144A] font-semibold hover:underline break-all"
                      >
                        {settings.companyEmail}
                      </a>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-mono uppercase text-[#64748B]">Official LinkedIn</dt>
                    <dd>
                      <a
                        href={CODEX_ENTERPRISE.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[#9A144A] font-semibold hover:underline"
                      >
                        <LinkedInIcon className="w-4 h-4 shrink-0" />
                        <span>Codex Solutions and Technologies LinkedIn</span>
                      </a>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-mono uppercase text-[#64748B]">Location</dt>
                    <dd className="text-[#475569]">{settings.companyAddress}</dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] bg-[#FDF2F7] p-7 flex flex-col justify-between">
                <div>
                  <h2 className="font-display text-2xl font-extrabold text-[#0D1326] mb-4">
                    Founder &amp; CEO Profile
                  </h2>
                  <div className="space-y-4 text-sm text-[#475569] leading-relaxed">
                    <div>
                      <div className="font-display text-lg font-bold text-[#0D1326]">
                        Tharun G
                      </div>
                      <div className="text-xs font-mono uppercase tracking-wider text-[#9A144A] font-semibold">
                        Founder &amp; Chief Executive Officer
                      </div>
                    </div>
                    <p>
                      Tharun G leads Codex Solutions and Technologies with a dual focus on building dependable full-stack digital systems for businesses and guiding college students through structured, project-driven technical training.
                    </p>
                    <p>
                      Operating from Kanchipuram, Tamil Nadu, the organization integrates modern web engineering, AI automation workflows, cloud databases, and verifiable digital credentialing into every initiative.
                    </p>
                  </div>
                </div>
                <div className="mt-6 pt-5 border-t border-[#F2C6D8] flex flex-wrap items-center gap-4">
                  <img
                    src={BRAND_ASSETS.msmeOfficial}
                    alt="MSME — Micro, Small & Medium Enterprises Government of India"
                    loading="lazy"
                    decoding="async"
                    className="h-12 w-auto object-contain"
                  />
                  <img
                    src={BRAND_ASSETS.startupTn}
                    alt="StartupTN — Government of Tamil Nadu"
                    loading="lazy"
                    decoding="async"
                    className="h-8 w-auto object-contain"
                  />
                </div>
              </div>
            </div>

            {/* Mission, Vision & Business Activities */}
            <div className="grid md:grid-cols-2 gap-6">
              <article className="rounded-2xl border border-[#E2E8F0] p-7 bg-white">
                <p className="text-xs font-mono uppercase tracking-wider text-[#9A144A] font-bold mb-2">
                  Our Mission
                </p>
                <h2 className="font-display text-xl font-extrabold text-[#0D1326] mb-3">
                  Practical Technology &amp; Accessible Skill Development
                </h2>
                <p className="text-sm text-[#475569] leading-relaxed">
                  To engineer reliable, maintainable websites, software applications, AI integrations, and digital automation for organizations while giving aspiring engineers practical project-based training and transparent credential verification.
                </p>
              </article>

              <article className="rounded-2xl border border-[#E2E8F0] p-7 bg-white">
                <p className="text-xs font-mono uppercase tracking-wider text-[#9A144A] font-bold mb-2">
                  Our Vision
                </p>
                <h2 className="font-display text-xl font-extrabold text-[#0D1326] mb-3">
                  Bridging Real Engineering &amp; Industry Readiness
                </h2>
                <p className="text-sm text-[#475569] leading-relaxed">
                  To establish a trusted digital solutions and skill development ecosystem rooted in engineering craftsmanship, ethical pricing, and verifiable outcomes for institutions, businesses, and learners.
                </p>
              </article>
            </div>

            <div>
              <h2 className="font-display text-2xl font-extrabold text-[#0D1326] mb-5">
                Core Business Activities &amp; Company Values
              </h2>
              <div className="grid md:grid-cols-3 gap-5">
                {[
                  {
                    title: 'Technology Services',
                    desc: 'Full-stack web and mobile development, custom software, UI/UX design, AI integration, workflow automation, and technical consulting.',
                  },
                  {
                    title: 'IT Training & Internships',
                    desc: 'Guided project-based skill building and free-to-register 30-day virtual internships across 8 industry domains.',
                  },
                  {
                    title: 'Digital Solutions & Integrity',
                    desc: 'Cloud architectures on Cloudflare and Firebase, fail-closed payment workflows, and open QR-verified credentials built on transparency.',
                  },
                ].map((item) => (
                  <article key={item.title} className="rounded-2xl border border-[#E2E8F0] bg-[#FDFCFE] p-6">
                    <h3 className="font-display text-base font-bold text-[#0D1326] mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#475569] leading-relaxed">{item.desc}</p>
                  </article>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0D1326] mb-1">
                  Explore Our Programs &amp; Services
                </h2>
                <p className="text-sm text-[#475569]">
                  Browse our technical services, explore training and projects, or register free for a 30-day virtual internship.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <a
                  href="/services"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/services');
                  }}
                  className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm font-semibold text-[#0D1326] hover:bg-[#FCE7F3]"
                >
                  View Services
                </a>
                <a
                  href="/projects"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/projects');
                  }}
                  className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm font-semibold text-[#0D1326] hover:bg-[#FCE7F3]"
                >
                  View Projects
                </a>
                <button
                  type="button"
                  onClick={() => onStartRegistration()}
                  className="px-5 py-2.5 rounded-xl bg-[#9A144A] hover:bg-[#C2185B] text-white text-sm font-semibold cursor-pointer"
                >
                  Register Free
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter settings={settings} onNavigatePath={onNavigatePath} />
    </div>
  );
}

export function FaqPage({
  settings,
  onNavigatePath,
}: PublicPageNavProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <main className="flex-1">
        <section className="bg-gradient-to-br from-[#0B0D19] via-[#1A1025] to-[#2E0B22] text-white py-16 border-b border-[#C2185B]/25">
          <div className="max-w-4xl mx-auto px-5 sm:px-8">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-[#FBCFE8] font-semibold mb-3">
              <HelpCircle className="w-4 h-4" />
              Help &amp; Factual Reference
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight mb-4">
              Frequently Asked Questions
            </h1>
            <p className="text-base text-slate-200 leading-relaxed max-w-2xl">
              Clear, factual answers about Codex Solutions and Technologies, virtual internship enrollment, module completion, certificate processing, QR verification, and software development services.
            </p>
          </div>
        </section>

        <section className="py-14 sm:py-16 bg-white">
          <div className="max-w-4xl mx-auto px-5 sm:px-8 space-y-3">
            {PUBLIC_FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <article
                  key={item.question}
                  className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden"
                >
                  <h2 className="text-base font-bold text-[#0D1326]">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenIndex(isOpen ? null : idx)}
                      className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#FDF2F7] transition-colors cursor-pointer"
                    >
                      <span>
                        <span className="block text-[10px] font-mono uppercase tracking-wider text-[#9A144A] mb-0.5">
                          {item.category}
                        </span>
                        {item.question}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#9A144A] shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </h2>
                  <div
                    className={`px-6 pb-5 text-sm text-[#475569] leading-relaxed ${
                      isOpen ? 'block' : 'hidden'
                    }`}
                  >
                    {item.answer}
                  </div>
                </article>
              );
            })}

            <div className="pt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E8F0] mt-8">
              <p className="text-sm text-[#475569]">
                Need direct assistance regarding a project or internship?
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href="/verify-certificate"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/verify-certificate');
                  }}
                  className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm font-semibold text-[#0D1326] hover:bg-[#FCE7F3]"
                >
                  Verify Certificate
                </a>
                <a
                  href="/contact"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/contact');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#9A144A] text-white text-sm font-semibold hover:bg-[#C2185B]"
                >
                  Contact Us
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter settings={settings} onNavigatePath={onNavigatePath} />
    </div>
  );
}

export function ContactPage({
  settings,
  onNavigatePath,
  onNotify,
}: PublicPageNavProps) {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    company: '',
    details: '',
    website: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [lastSubmitAt, setLastSubmitAt] = useState(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    // Silent honeypot spam check
    if (form.website.trim().length > 0) {
      return;
    }
    if (Date.now() - lastSubmitAt < 4000) {
      setSubmitError('Please wait a moment before submitting another inquiry.');
      return;
    }
    setSubmitError('');
    setSubmittedId('');

    const fullName = form.fullName.trim();
    const email = form.email.trim();
    if (fullName.length < 2) {
      const msg = 'Please enter your full name (at least 2 characters).';
      setSubmitError(msg);
      onNotify(msg);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      const msg = 'Please enter a valid email address.';
      setSubmitError(msg);
      onNotify(msg);
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitConsultationRequest({
        fullName,
        email,
        company: form.company,
        details: form.details,
        sourcePage: 'contact_page',
      });
      setLastSubmitAt(Date.now());
      setSubmittedId(res.requestId);
      onNotify(
        `Inquiry ${res.requestId} saved. Our team will respond shortly.`
      );
      setForm({ fullName: '', email: '', company: '', details: '', website: '' });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to save consultation request. Please try again.';
      setSubmitError(msg);
      onNotify(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <main className="flex-1">
        <section className="bg-gradient-to-br from-[#0B0D19] via-[#1A1025] to-[#2E0B22] text-white py-16 border-b border-[#C2185B]/25">
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#FBCFE8] font-semibold mb-3">
              Direct Business &amp; Student Support
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight mb-4">
              Contact Codex Solutions and Technologies
            </h1>
            <p className="text-base text-slate-200 max-w-2xl leading-relaxed">
              Reach our team in Kanchipuram, Tamil Nadu for website development, custom software engineering, digital marketing &amp; SEO consultations, or internship inquiries.
            </p>
          </div>
        </section>

        <section className="py-16 bg-white">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 grid lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 space-y-5">
              <h2 className="font-display text-2xl font-extrabold text-[#0D1326]">
                Official Contact Information
              </h2>
              <div className="space-y-4 text-sm">
                <div className="rounded-xl border border-[#E2E8F0] p-4 flex items-start gap-3">
                  <Mail className="w-5 h-5 text-[#9A144A] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-mono uppercase text-[#64748B]">Email</div>
                    <a
                      href={`mailto:${settings.companyEmail}`}
                      className="font-semibold text-[#0D1326] hover:text-[#9A144A]"
                    >
                      {settings.companyEmail}
                    </a>
                  </div>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] p-4 flex items-start gap-3">
                  <Phone className="w-5 h-5 text-[#9A144A] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-mono uppercase text-[#64748B]">Phone</div>
                    <a
                      href={`tel:${settings.companyPhone.replace(/\s+/g, '')}`}
                      className="font-semibold text-[#0D1326] hover:text-[#9A144A]"
                    >
                      {settings.companyPhone}
                    </a>
                  </div>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] p-4 flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#9A144A] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-mono uppercase text-[#64748B]">Registered Address</div>
                    <div className="text-[#0D1326] font-medium">{settings.companyAddress}</div>
                  </div>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] p-4 flex items-start gap-3">
                  <LinkedInIcon className="w-5 h-5 text-[#9A144A] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-mono uppercase text-[#64748B]">Official LinkedIn Profile</div>
                    <a
                      href={CODEX_ENTERPRISE.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#9A144A] hover:underline break-all"
                    >
                      LinkedIn — Codex Solutions &amp; Technologies
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <form
                onSubmit={handleSubmit}
                className="rounded-2xl border border-[#E2E8F0] bg-[#FDFCFE] p-6 sm:p-8 space-y-4"
              >
                <h2 className="font-display text-2xl font-bold text-[#0D1326]">
                  Schedule a Consultation
                </h2>
                {/* Honeypot spam protection field — hidden from real users */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="contact-website">Website</label>
                  <input
                    id="contact-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.website}
                    onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))}
                  />
                </div>
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold text-[#0D1326] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                    placeholder="Your Full Name"
                    className="w-full rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-sm text-[#0D1326] focus:outline-none focus:border-[#9A144A]"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold text-[#0D1326] mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="name@example.com"
                    className="w-full rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-sm text-[#0D1326] focus:outline-none focus:border-[#9A144A]"
                  />
                </div>
                <div>
                  <label htmlFor="contact-company" className="block text-xs font-semibold text-[#0D1326] mb-1.5">
                    Company or Institution (Optional)
                  </label>
                  <input
                    id="contact-company"
                    type="text"
                    value={form.company}
                    onChange={(e) => setForm((p) => ({ ...p, company: e.target.value }))}
                    placeholder="Organization Name"
                    className="w-full rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-sm text-[#0D1326] focus:outline-none focus:border-[#9A144A]"
                  />
                </div>
                <div>
                  <label htmlFor="contact-details" className="block text-xs font-semibold text-[#0D1326] mb-1.5">
                    Project or Inquiry Details
                  </label>
                  <textarea
                    id="contact-details"
                    rows={4}
                    value={form.details}
                    onChange={(e) => setForm((p) => ({ ...p, details: e.target.value }))}
                    placeholder="Tell us about your website, software, or internship question..."
                    className="w-full rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-sm text-[#0D1326] focus:outline-none focus:border-[#9A144A]"
                  />
                </div>
                {submitError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{submitError}</span>
                  </div>
                )}
                {submittedId && (
                  <div
                    role="status"
                    className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 space-y-0.5"
                  >
                    <div className="font-bold">Consultation Inquiry Saved ✓</div>
                    <div>
                      Reference ID:{' '}
                      <span className="font-mono font-semibold">{submittedId}</span>{' '}
                      · We have logged your request and will get in touch soon.
                    </div>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] hover:opacity-95 disabled:opacity-60 text-white text-sm font-extrabold cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {submitting
                    ? 'Saving Inquiry...'
                    : submittedId
                    ? 'Consultation Inquiry Logged ✓'
                    : 'Send Inquiry'}
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter settings={settings} onNavigatePath={onNavigatePath} />
    </div>
  );
}

export function NotFoundPage({
  settings,
  onNavigatePath,
}: PublicPageNavProps) {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <main className="flex-1 flex items-center justify-center py-20 px-5">
        <div className="max-w-xl w-full text-center rounded-2xl border border-[#E2E8F0] bg-[#FDFCFE] p-8 sm:p-10">
          <div className="w-12 h-12 rounded-full bg-[#FCE7F3] border border-[#F2C6D8] text-[#9A144A] flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-6 h-6" />
          </div>
          <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#9A144A] font-bold mb-2">
            HTTP 404 · Page Not Found
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D1326] mb-3">
            The page you requested could not be found
          </h1>
          <p className="text-sm text-[#475569] leading-relaxed mb-7">
            The link may be outdated or mistyped. Explore the official public sections of Codex Solutions and Technologies below.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigatePath('/');
              }}
              className="px-5 py-2.5 rounded-xl bg-[#9A144A] text-white text-sm font-semibold hover:bg-[#C2185B]"
            >
              Return Home
            </a>
            <a
              href="/services"
              onClick={(e) => {
                e.preventDefault();
                onNavigatePath('/services');
              }}
              className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm font-semibold text-[#0D1326] hover:bg-[#FCE7F3]"
            >
              Services
            </a>
            <a
              href="/internships"
              onClick={(e) => {
                e.preventDefault();
                onNavigatePath('/internships');
              }}
              className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm font-semibold text-[#0D1326] hover:bg-[#FCE7F3]"
            >
              Internships
            </a>
            <a
              href="/verify-certificate"
              onClick={(e) => {
                e.preventDefault();
                onNavigatePath('/verify-certificate');
              }}
              className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm font-semibold text-[#0D1326] hover:bg-[#FCE7F3]"
            >
              Verify Certificate
            </a>
          </div>
        </div>
      </main>
      <PublicFooter settings={settings} onNavigatePath={onNavigatePath} />
    </div>
  );
}

const TRAINING_AREAS = Object.entries(TRACK_MODULES).map(([domain, modules]) => ({
  domain,
  moduleCount: modules.length,
  highlights: modules.slice(1).map((m) => m.title.replace(/^Week\s+\d+\s+—\s+/i, '')),
}));

export function TrainingPage({
  settings,
  onNavigatePath,
  onStartRegistration,
}: PublicPageNavProps) {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <main className="flex-1">
        <section className="bg-gradient-to-br from-[#0B0D19] via-[#1A1025] to-[#2E0B22] text-white py-16 sm:py-20 border-b border-[#C2185B]/25">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#FBCFE8] font-semibold mb-3">
              IT Training &amp; Skill Development · {CODEX_ENTERPRISE.tagline}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight max-w-3xl mb-5">
              Practical IT Training &amp; Project-Based Learning
            </h1>
            <p className="text-base text-slate-200 leading-relaxed max-w-2xl mb-8">
              Our training methodology focuses on hands-on software engineering, structured weekly deliverables, clean repository hygiene, and real-world deployment experience across 8 technical learning areas.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onStartRegistration()}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] text-white text-sm font-bold cursor-pointer"
              >
                Start Free Track Registration
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/contact');
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/25 bg-white/5 hover:bg-white/10 text-white text-sm font-semibold"
              >
                Enquire for Training
              </a>
            </div>
          </div>
        </section>

        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-10">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#9A144A] font-bold mb-2">
                <BookOpen className="w-4 h-4" />
                Project-Based Methodology
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D1326] mb-3">
                How Practical Skill Development Works
              </h2>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                Every curriculum path follows a structured sequence designed to translate conceptual knowledge into working builds.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  step: 'Phase 01',
                  title: 'Track Selection & Onboarding',
                  desc: 'Choose a primary domain, inspect weekly technical specifications, and receive an official onboarding letter through the student portal.',
                },
                {
                  step: 'Phase 02',
                  title: 'Weekly Guided Builds',
                  desc: 'Progress through four sequential hands-on implementation tasks building real UI screens, REST APIs, ML scripts, or marketing audits.',
                },
                {
                  step: 'Phase 03',
                  title: 'Repository & Demo Review',
                  desc: 'Publish source code or live previews via GitHub, Google Drive, or hosted links and submit deliverables directly for milestone approval.',
                },
                {
                  step: 'Phase 04',
                  title: 'Workshops & Optional Credentials',
                  desc: 'Attend live sessions, complete portfolio milestones, and optionally unlock a QR-verified A4 certificate once all 5 modules are approved.',
                },
              ].map((item) => (
                <article
                  key={item.step}
                  className="rounded-2xl border border-[#E2E8F0] p-6 bg-[#FDFCFE]"
                >
                  <div className="text-xs font-mono uppercase tracking-wider text-[#9A144A] font-bold mb-3">
                    {item.step}
                  </div>
                  <h3 className="font-display text-base font-bold text-[#0D1326] mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed">{item.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16 bg-[#FDF2F7] border-y border-[#F2C6D8]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-10">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D1326] mb-2">
                Technical Learning Areas
              </h2>
              <p className="text-sm text-[#475569]">
                Inspect the real engineering deliverables practiced across each 30-day program track.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
              {TRAINING_AREAS.map((area) => {
                const trackSpec = INTERNSHIP_TRACK_BY_DOMAIN[area.domain as InternshipDomain];
                return (
                  <article
                    key={area.domain}
                    className="rounded-2xl border border-[#E2E8F0] bg-white p-5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="text-[11px] font-mono uppercase tracking-wider text-[#9A144A] font-semibold mb-1.5">
                        {area.moduleCount} Structured Modules
                      </div>
                      <h3 className="font-display text-lg font-bold text-[#0D1326] mb-3">
                        {area.domain}
                      </h3>
                      <ul className="space-y-2 text-xs text-[#475569] mb-5">
                        {area.highlights.map((h) => (
                          <li key={h} className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-[#C2185B] shrink-0 mt-0.5" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#F1F5F9]">
                      <button
                        type="button"
                        onClick={() => onStartRegistration(area.domain)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A144A] hover:text-[#C2185B] cursor-pointer"
                      >
                        Enroll Free
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      {trackSpec && (
                        <a
                          href={trackSpec.path}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigatePath(trackSpec.path);
                          }}
                          className="text-xs font-medium text-[#475569] hover:text-[#9A144A] hover:underline"
                        >
                          View syllabus
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="py-14 bg-white border-b border-[#E2E8F0]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#FDFCFE] p-6 sm:p-7">
                <h2 className="font-display text-xl font-extrabold text-[#0D1326] mb-3">
                  Who This Practical Training Is Built For
                </h2>
                <ul className="space-y-2.5 text-sm text-[#475569]">
                  {[
                    'Engineering (B.E./B.Tech), BCA, MCA, B.Sc., and M.Sc. students seeking guided project execution',
                    'Beginners transitioning from classroom theory to working GitHub repositories and deployed demos',
                    'Self-paced learners balancing college classes with flexible 30-day online milestones',
                    'Departments or student clubs looking for structured project-based skill modules',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#C2185B] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#FDF2F7] p-6 sm:p-7">
                <h2 className="font-display text-xl font-extrabold text-[#0D1326] mb-3">
                  Deliverables, Assessment &amp; Verification
                </h2>
                <ul className="space-y-2.5 text-sm text-[#475569]">
                  {[
                    'Module 1 onboarding prerequisite with downloadable official Offer Letter PDF',
                    'Four progressive weekly tasks submitted via GitHub, Google Drive, or live preview links',
                    'Admin review status tracking directly inside the Student Portal workspace',
                    `Optional ₹${settings.certificateFeeInr} QR-verifiable A4 certificate via Razorpay only after all 5 modules are approved`,
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <ShieldCheck className="w-4 h-4 text-[#9A144A] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h2 className="font-display text-xl font-extrabold text-[#0D1326]">
                  All {INTERNSHIP_TRACKS.length} Specialized Training &amp; Internship Tracks
                </h2>
                <a
                  href="/internships"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/internships');
                  }}
                  className="text-sm font-semibold text-[#9A144A] hover:underline"
                >
                  Open full directory →
                </a>
              </div>
              <div className="flex flex-wrap gap-2">
                {INTERNSHIP_TRACKS.map((t) => (
                  <a
                    key={t.slug}
                    href={t.path}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigatePath(t.path);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:border-[#9A144A]/50 hover:bg-[#FDF2F7] text-xs font-medium text-[#0D1326] transition-colors"
                  >
                    {t.shortName}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="py-14 bg-white">
          <div className="max-w-5xl mx-auto px-5 sm:px-8 rounded-2xl border border-[#E2E8F0] bg-[#FDFCFE] p-7 sm:p-9 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-[#0D1326] mb-2">
                Have Questions About Curriculum or Institutional Training?
              </h2>
              <p className="text-sm text-[#475569] max-w-xl">
                Connect with our team for syllabus walkthroughs, custom campus workshops, or free virtual internship onboarding.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <a
                href="/projects"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/projects');
                }}
                className="px-5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm font-semibold text-[#0D1326] hover:bg-[#FCE7F3]"
              >
                See Live Systems
              </a>
              <a
                href="/internships"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/internships');
                }}
                className="px-5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm font-semibold text-[#0D1326] hover:bg-[#FCE7F3]"
              >
                Explore Internships
              </a>
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/contact');
                }}
                className="px-5 py-2.5 rounded-xl bg-[#9A144A] hover:bg-[#C2185B] text-white text-sm font-semibold"
              >
                Contact Team
              </a>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter settings={settings} onNavigatePath={onNavigatePath} />
    </div>
  );
}

const VERIFIED_PLATFORM_SYSTEMS = [
  {
    category: 'Full-Stack EdTech Platform',
    title: 'Codex Student Internship Workspace & Admin Console',
    summary:
      'Production web application powering student enrollment, passwordless HMAC-SHA256 authenticated sessions, task link submission review, live workshop scheduling, support ticketing, and mentor administration.',
    problem:
      'Replaces scattered Google Forms and manual spreadsheets with a unified, role-isolated workspace where students and administrators track onboarding and approvals in real time.',
    highlights: [
      'SHA-256 email index lookup with signed HttpOnly session cookies',
      '5-module submission tracking with admin review feedback and status badges',
      'Integrated name correction request workflow with full audit history',
    ],
    stack: ['React 19', 'TypeScript', 'Cloud Firestore', 'Firebase Auth'],
    icon: Layers,
    actionLabel: 'Explore Internship Portal',
    actionPath: '/internships',
    relatedServiceLabel: 'Custom Software Development',
    relatedServicePath: '/services/software-development',
  },
  {
    category: 'Document Automation & Registry',
    title: 'QR-Verifiable Certificate & A4 Offer Letter PDF Engine',
    summary:
      'Client-side high-resolution A4 landscape certificate generator and A4 portrait Offer Letter / LOR synthesizer paired with an atomic Firestore sequential counter and live public QR credential verification.',
    problem:
      'Eliminates manual PDF editing and credential forgery risks by issuing standardized, uniquely numbered documents that employers and colleges can verify instantaneously online.',
    highlights: [
      'Responsive A4 landscape layout with dynamic name sizing and clean visual zones',
      'Embedded QR code pointing directly to /verify-certificate?id=... lookup',
      'Public registry returns verification metadata without exposing private contacts',
    ],
    stack: ['jsPDF', 'QRCode', 'Cloud Firestore', 'Public Verification API'],
    icon: Sparkles,
    actionLabel: 'Verify a Certificate Live',
    actionPath: '/verify-certificate',
    relatedServiceLabel: 'AI & Automation Services',
    relatedServicePath: '/services/ai-automation',
  },
  {
    category: 'Fintech & Security Engineering',
    title: 'Fail-Closed Razorpay Verification & Worker Backend',
    summary:
      'Server-side payment order creation, Web Crypto HMAC-SHA256 signature validation, and independent Razorpay API status confirmation on Cloudflare Workers ensuring zero unverified certificate unlocks.',
    problem:
      'Prevents client-side tampering or premature feature unlocks by validating every payment cryptographically and reconciling order states strictly on the server.',
    highlights: [
      'Web Crypto HMAC-SHA256 signature verification inside Cloudflare Workers',
      'Independent Razorpay order status lookup before unlocking credentials',
      'Strict CORS, payload limits, and zero secret exposure in frontend bundles',
    ],
    stack: ['Cloudflare Workers', 'Web Crypto API', 'Razorpay Orders API', 'Idempotent Ledger'],
    icon: Cpu,
    actionLabel: 'Discuss Similar Architecture',
    actionPath: '/contact',
    relatedServiceLabel: 'Mobile App Development',
    relatedServicePath: '/services/mobile-app-development',
  },
  {
    category: 'Edge Web Architecture & SEO',
    title: 'Edge-Injected Semantic HTML, Sitemap & AI Discovery Routing',
    summary:
      'Hybrid static asset and edge Worker architecture serving per-route Schema.org JSON-LD graphs, dynamic XML sitemaps, llms.txt discovery profiles, and verified HTTP 404/noindex controls.',
    problem:
      'Solves common single-page application crawlability gaps by delivering unique page titles, canonical URLs, semantic HTML, and real HTTP status codes on the first request.',
    highlights: [
      'Single-hop 301 canonical redirects for trailing slashes and legacy aliases',
      'Automated XML sitemap (44 canonical HTTPS URLs) and robots.txt generation',
      'Compressed responsive media and lazy-loaded chunks for mobile performance',
    ],
    stack: ['Cloudflare Edge Routing', 'Schema.org JSON-LD', 'Sitemap XML', 'Vite + Express'],
    icon: FolderGit2,
    actionLabel: 'Explore Engineering Services',
    actionPath: '/services',
    relatedServiceLabel: 'Web Development Services',
    relatedServicePath: '/services/web-development',
  },
];

export function ProjectsPage({
  settings,
  onNavigatePath,
}: PublicPageNavProps) {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <main className="flex-1">
        <section className="bg-gradient-to-br from-[#0B0D19] via-[#1A1025] to-[#2E0B22] text-white py-16 sm:py-20 border-b border-[#C2185B]/25">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#FBCFE8] font-semibold mb-3">
              Engineering Showcase · {CODEX_ENTERPRISE.tagline}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight max-w-3xl mb-5">
              Real Production Systems Built by Codex Solutions
            </h1>
            <p className="text-base text-slate-200 leading-relaxed max-w-2xl mb-8">
              We showcase verifiable software architecture and working digital capabilities engineered directly within our production ecosystem—built without fictional client claims.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href="/verify-certificate"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/verify-certificate');
                }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] text-white text-sm font-bold"
              >
                Inspect Live Verification Registry
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/contact');
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/25 bg-white/5 hover:bg-white/10 text-white text-sm font-semibold"
              >
                Request Custom Build
              </a>
            </div>
          </div>
        </section>

        <section className="py-16 sm:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-12">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D1326] mb-3">
                Verified Platform Capabilities &amp; Systems
              </h2>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                Each system listed below operates in live production on this platform and demonstrates our engineering standards in security, automation, and cloud delivery.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {VERIFIED_PLATFORM_SYSTEMS.map((proj) => {
                const Icon = proj.icon;
                return (
                  <article
                    key={proj.title}
                    className="rounded-2xl border border-[#E2E8F0] bg-white p-7 flex flex-col justify-between hover:border-[#C2185B]/45 transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3 mb-5">
                        <div className="w-11 h-11 rounded-xl bg-[#FCE7F3] border border-[#F2C6D8] text-[#9A144A] flex items-center justify-center">
                          <Icon className="w-5 h-5 text-[#C2185B]" />
                        </div>
                        <span className="text-[11px] font-mono uppercase tracking-wider text-[#9A144A] font-semibold">
                          {proj.category}
                        </span>
                      </div>
                      <h3 className="font-display text-xl font-bold text-[#0D1326] mb-3">
                        {proj.title}
                      </h3>
                      <p className="text-sm text-[#475569] leading-relaxed mb-4">
                        {proj.summary}
                      </p>
                      <p className="text-xs text-[#334155] leading-relaxed bg-[#FDF2F7] border border-[#F2C6D8] rounded-xl px-4 py-3 mb-4">
                        <strong className="text-[#9A144A]">Operational Challenge Solved:</strong> {proj.problem}
                      </p>
                      <ul className="space-y-1.5 text-xs text-[#475569] mb-5">
                        {proj.highlights.map((h) => (
                          <li key={h} className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-[#C2185B] shrink-0 mt-0.5" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="flex flex-wrap gap-2 mb-6">
                        {proj.stack.map((tech) => (
                          <span
                            key={tech}
                            className="px-2.5 py-1 rounded-lg bg-[#FDF2F7] border border-[#F2C6D8] text-xs font-mono text-[#0D1326]"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#F1F5F9]">
                      <a
                        href={proj.actionPath}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigatePath(proj.actionPath);
                        }}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#9A144A] hover:text-[#C2185B]"
                      >
                        {proj.actionLabel}
                        <ArrowRight className="w-4 h-4" />
                      </a>
                      <a
                        href={proj.relatedServicePath}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigatePath(proj.relatedServicePath);
                        }}
                        className="text-xs font-medium text-[#475569] hover:text-[#9A144A] hover:underline"
                      >
                        {proj.relatedServiceLabel}
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="py-14 bg-[#FDF2F7] border-t border-[#F2C6D8]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-[#0D1326] mb-2">
                Explore Services &amp; Student Engineering Tracks
              </h2>
              <p className="text-sm text-[#475569] max-w-2xl">
                These exact production architectures guide both our client delivery engagements and our practical student training curriculum.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <a
                href="/services"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/services');
                }}
                className="px-5 py-2.5 rounded-xl bg-[#9A144A] hover:bg-[#C2185B] text-white text-sm font-semibold"
              >
                All 8 Services
              </a>
              <a
                href="/training"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/training');
                }}
                className="px-5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#FCE7F3] text-[#0D1326] text-sm font-semibold"
              >
                IT Training
              </a>
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/contact');
                }}
                className="px-5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#FCE7F3] text-[#0D1326] text-sm font-semibold"
              >
                Request Consultation
              </a>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter settings={settings} onNavigatePath={onNavigatePath} />
    </div>
  );
}

export function PrivacyPolicyPage({
  settings,
  onNavigatePath,
}: PublicPageNavProps) {
  const privacyHighlights = [
    {
      title: 'Purpose-Bound Collection',
      detail: 'We gather only the details needed to deliver your program, inquiry, or credential.',
    },
    {
      title: 'Zero Data Brokerage',
      detail: 'Your personal information is never sold, rented, or traded for advertising.',
    },
    {
      title: 'Protected Verification',
      detail: 'Public credential checks confirm authenticity without revealing private contact details.',
    },
    {
      title: 'Secure Checkout Partners',
      detail: 'Optional fee payments run strictly through Razorpay; card and UPI credentials never touch our servers.',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <main className="flex-1">
        <section className="bg-gradient-to-br from-[#0B0D19] via-[#1A1025] to-[#2E0B22] text-white py-14 border-b border-[#C2185B]/25">
          <div className="max-w-4xl mx-auto px-5 sm:px-8">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-[#FBCFE8] font-semibold mb-3">
              <ShieldCheck className="w-4 h-4" />
              Trust, Governance &amp; Privacy Notice
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
              Privacy Policy
            </h1>
            <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
              Our commitment to transparent, respectful, and responsible stewardship of personal information across {CODEX_ENTERPRISE.brand} ({CODEX_ENTERPRISE.legalName}).
            </p>
            <p className="text-xs font-mono text-[#FBCFE8]/90 mt-4">
              Effective Date: December 28, 2026 · Last Reviewed: December 2026 · {CODEX_ENTERPRISE.udyamNumber}
            </p>
          </div>
        </section>

        <section className="py-10 bg-[#FDF2F7] border-b border-[#E2E8F0]">
          <div className="max-w-4xl mx-auto px-5 sm:px-8">
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#9A144A] font-bold mb-4">
              Privacy Commitments at a Glance
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {privacyHighlights.map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-[#E2E8F0] bg-white p-4 flex flex-col gap-1.5"
                >
                  <div className="flex items-center gap-2 text-[#0D1326] font-display text-sm font-bold">
                    <Check className="w-4 h-4 text-[#9A144A] shrink-0" />
                    <span>{item.title}</span>
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-14 bg-white">
          <div className="max-w-4xl mx-auto px-5 sm:px-8 space-y-10 text-sm text-[#475569] leading-relaxed">
            <div className="space-y-2.5">
              <h2 className="font-display text-xl font-bold text-[#0D1326]">
                1. Purpose &amp; Scope
              </h2>
              <p>
                At {CODEX_ENTERPRISE.brand}, operated by the registered enterprise{' '}
                <strong className="text-[#0D1326]">{CODEX_ENTERPRISE.legalName}</strong> ({CODEX_ENTERPRISE.udyamNumber}),
                respecting your privacy is foundational to how we run our technology services, training programs, virtual internships, and verification portals. This Privacy Policy explains—in plain, straightforward language—what information we collect, why we collect it, how we safeguard it, and the choices available to you when you visit{' '}
                <strong className="text-[#0D1326]">{CODEX_ENTERPRISE.officialUrl}</strong> or engage with our programs.
              </p>
              <p>
                This policy applies to website visitors, internship applicants and learners, business consultation inquiries, support correspondents, and anyone using our public certificate or team credential verification pages.
              </p>
            </div>

            <div className="space-y-3">
              <h2 className="font-display text-xl font-bold text-[#0D1326]">
                2. Information You Share With Us
              </h2>
              <p>
                We collect information strictly when you choose to interact with a service or submit a form on our platform:
              </p>
              <ul className="space-y-2 pl-5 list-disc marker:text-[#9A144A]">
                <li>
                  <strong className="text-[#0D1326]">Internship Registration Details:</strong>{' '}
                  Full name, email address, mobile number, college or institution name, academic qualification, chosen internship domain, and any optional professional links (such as LinkedIn or GitHub) you voluntarily include.
                </li>
                <li>
                  <strong className="text-[#0D1326]">Program Activity &amp; Deliverables:</strong>{' '}
                  Project submission links, onboarding confirmations, workshop registrations, name-correction requests, and mentor review feedback generated during your learning journey.
                </li>
                <li>
                  <strong className="text-[#0D1326]">Business &amp; Support Inquiries:</strong>{' '}
                  Contact details, organization name, project descriptions, and messages sent through our consultation form, support desk, email, or phone lines.
                </li>
                <li>
                  <strong className="text-[#0D1326]">Basic Verification Queries:</strong>{' '}
                  Certificate or employee identification numbers entered on our verification portals solely to return authentic status results.
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h2 className="font-display text-xl font-bold text-[#0D1326]">
                3. How We Use Your Information
              </h2>
              <p>
                Every piece of data entrusted to us serves a clear, legitimate operational purpose:
              </p>
              <ul className="space-y-2 pl-5 list-disc marker:text-[#9A144A]">
                <li>Administering internship enrollment, issuing onboarding letters, and providing structured curriculum access.</li>
                <li>Reviewing completed milestones, responding to learner support tickets, and processing accurate credential corrections.</li>
                <li>Generating, delivering, and maintaining authentic QR-verifiable completion certificates and official identification records.</li>
                <li>Evaluating business project inquiries, preparing service proposals, and communicating directly regarding requested engagements.</li>
                <li>Protecting the platform against misuse, unauthorized access, duplicate entries, or fraudulent submissions.</li>
                <li>Meeting applicable accounting, recordkeeping, and legal obligations under Indian law.</li>
              </ul>
              <p className="font-medium text-[#0D1326]">
                We do not sell, lease, or exchange your personal details with advertising networks, lead brokers, or unrelated third parties.
              </p>
            </div>

            <div className="space-y-2.5">
              <h2 className="font-display text-xl font-bold text-[#0D1326]">
                4. Account Access &amp; Data Protection Standards
              </h2>
              <p>
                We apply layered administrative, organizational, and technical safeguards designed to protect your information from unauthorized access, accidental alteration, loss, or improper disclosure. All data transmitted between your device and our platform travels over encrypted connections, and portal sign-ins rely on protected identity verification paired with time-bound active sessions.
              </p>
              <p>
                Internal access is restricted strictly to authorized personnel who require specific records to perform their role—such as reviewing submissions, resolving support requests, or maintaining system reliability—governed by role-based permissions and ongoing oversight. While no online service can guarantee absolute immunity from every unforeseen risk, we continuously review our practices to uphold dependable standards of care.
              </p>
            </div>

            <div className="space-y-2.5">
              <h2 className="font-display text-xl font-bold text-[#0D1326]">
                5. Essential Browser Storage &amp; Preferences
              </h2>
              <p>
                Our website uses minimal, strictly functional browser storage solely to maintain active session continuity and remember basic interface preferences—for example, whether you have already viewed or dismissed the introductory walkthrough guide.
              </p>
              <p>
                We do not deploy intrusive advertising cookies, cross-site behavioral tracking tools, or third-party marketing pixels on this site.
              </p>
            </div>

            <div className="space-y-2.5">
              <h2 className="font-display text-xl font-bold text-[#0D1326]">
                6. Payments &amp; Financial Confidentiality
              </h2>
              <p>
                Registration, curriculum access, and module submissions for our virtual internships are free. When eligible learners choose to complete the optional ₹{settings.certificateFeeInr} INR certificate processing fee, the transaction is handled directly through{' '}
                <strong className="text-[#0D1326]">Razorpay</strong>, an established and secure payment gateway.
              </p>
              <p>
                {CODEX_ENTERPRISE.brand} never collects, sees, or stores debit/credit card numbers, CVV codes, UPI PINs, or net-banking passwords. We retain only limited confirmation records—such as the order identifier, payment reference number, confirmation timestamp, and settlement status—strictly for issuing receipts, verifying completed payments, and reconciling duplicate or failed debits.
              </p>
            </div>

            <div className="space-y-3">
              <h2 className="font-display text-xl font-bold text-[#0D1326]">
                7. Public Credential &amp; Identity Verification
              </h2>
              <p>
                To help universities, employers, and clients confirm authenticity swiftly while safeguarding personal privacy, our public verification portals disclose only essential credential facts:
              </p>
              <ul className="space-y-2 pl-5 list-disc marker:text-[#9A144A]">
                <li>
                  <strong className="text-[#0D1326]">Internship Certificate Verification:</strong>{' '}
                  Entering a valid Certificate ID or scanning its QR code confirms the recipient&apos;s name, institution, internship track, program dates, and issuance status. Private contact details such as email addresses and phone numbers are never shown.
                </li>
                <li>
                  <strong className="text-[#0D1326]">Official Team ID Verification:</strong>{' '}
                  Scanning a company identification QR code verifies the authorized representative&apos;s name, designation, employee ID, company affiliation, and active or inactive status. Personal residential details, private contact information, and personal face photographs are not exposed on public verification pages.
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h2 className="font-display text-xl font-bold text-[#0D1326]">
                8. Trusted Service Providers &amp; Legal Disclosures
              </h2>
              <p>
                We share information only with a narrow set of reputable infrastructure and service partners required to operate our website responsibly—such as managed cloud hosting, secure data storage, email communication services, and Razorpay for optional payment processing. Each partner handles information solely to support the service requested and under appropriate confidentiality expectations.
              </p>
              <p>
                Apart from these operational necessities, information is disclosed only if strictly required by applicable law, lawful regulatory request, court order, or to protect the legal rights, safety, and integrity of our learners, personnel, or platform.
              </p>
            </div>

            <div className="space-y-2.5">
              <h2 className="font-display text-xl font-bold text-[#0D1326]">
                9. Data Retention &amp; Record Stewardship
              </h2>
              <p>
                We retain personal records only for as long as they fulfill a meaningful operational, academic, or legal purpose:
              </p>
              <ul className="space-y-2 pl-5 list-disc marker:text-[#9A144A]">
                <li>Active internship profiles and task submissions are maintained during program participation and reasonable post-completion support.</li>
                <li>Issued certificate verification records remain preserved so graduates, academic institutions, and recruiters can validate credentials reliably over time.</li>
                <li>Financial confirmation references are kept in accordance with applicable statutory accounting and tax requirements.</li>
                <li>General inquiries and consultation requests are retained only as long as needed to address your request and follow up professionally.</li>
              </ul>
            </div>

            <div className="space-y-3">
              <h2 className="font-display text-xl font-bold text-[#0D1326]">
                10. Your Privacy Rights &amp; Choices
              </h2>
              <p>
                Aligned with the principles of responsible digital data governance in India—including the Digital Personal Data Protection (DPDP) framework—you may reach out at any time to exercise the following choices regarding your personal data:
              </p>
              <ul className="space-y-2 pl-5 list-disc marker:text-[#9A144A]">
                <li><strong className="text-[#0D1326]">Access:</strong> Request a clear summary of the personal details we maintain about you.</li>
                <li><strong className="text-[#0D1326]">Correction:</strong> Update inaccurate or outdated contact details, or submit a formal name-correction request for an academic credential.</li>
                <li><strong className="text-[#0D1326]">Communication Preferences:</strong> Opt out of non-essential program announcements or outreach messages.</li>
                <li><strong className="text-[#0D1326]">Erasure &amp; Closure:</strong> Request deletion of eligible personal records, subject to lawful recordkeeping obligations and preserving the integrity of previously issued public verification credentials.</li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h2 className="font-display text-xl font-bold text-[#0D1326]">
                11. Student &amp; Minor Privacy
              </h2>
              <p>
                Our virtual internships, technical training tracks, and digital services are designed primarily for college students, graduates, professionals, and organizational clients. We do not knowingly collect personal information from individuals under the age of 18 without appropriate parental or legal guardian consent. If you believe a minor has submitted personal details in error, please notify us immediately so we can review and remove the record promptly.
              </p>
            </div>

            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-[#0D1326]">
                12. Policy Updates &amp; Grievance Contact
              </h2>
              <p>
                We may refine this Privacy Policy periodically as our programs, digital capabilities, or applicable legal standards evolve. Whenever updates occur, the revised policy will be posted on this page with an updated Effective Date so you always have clear visibility into our current practices.
              </p>
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#FCF7FA] p-6 space-y-3">
                <div className="flex items-center gap-2 text-[#0D1326] font-display text-base font-bold">
                  <Building2 className="w-4 h-4 text-[#9A144A]" />
                  <span>Privacy &amp; Grievance Desk</span>
                </div>
                <p className="text-sm text-[#334155]">
                  For privacy inquiries, data correction requests, or concerns regarding how your information is handled, please contact our team directly. We aim to acknowledge every written request promptly and respond substantively within 5–7 business days.
                </p>
                <div className="grid sm:grid-cols-2 gap-3 text-xs text-[#334155] pt-1">
                  <div className="flex items-start gap-2">
                    <Mail className="w-4 h-4 text-[#9A144A] shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-[#0D1326]">Official Email</div>
                      <a
                        href={`mailto:${settings.companyEmail}`}
                        className="text-[#9A144A] font-semibold hover:underline"
                      >
                        {settings.companyEmail}
                      </a>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Phone className="w-4 h-4 text-[#9A144A] shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-[#0D1326]">Phone Support</div>
                      <span>{settings.companyPhone}</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 sm:col-span-2">
                    <MapPin className="w-4 h-4 text-[#9A144A] shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-[#0D1326]">Registered Office</div>
                      <span>
                        {CODEX_ENTERPRISE.brand} ({CODEX_ENTERPRISE.legalName}) · {CODEX_ENTERPRISE.address}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-[#E2E8F0] flex flex-wrap gap-3 text-xs font-semibold">
              <a href="/terms" onClick={(e) => { e.preventDefault(); onNavigatePath('/terms'); }} className="px-4 py-2 rounded-lg border border-[#E2E8F0] bg-[#FDF2F7] text-[#9A144A] hover:bg-[#FCE7F3]">
                Terms &amp; Conditions
              </a>
              <a href="/verify-certificate" onClick={(e) => { e.preventDefault(); onNavigatePath('/verify-certificate'); }} className="px-4 py-2 rounded-lg border border-[#E2E8F0] bg-[#FDF2F7] text-[#9A144A] hover:bg-[#FCE7F3]">
                Verify Certificate
              </a>
              <a href="/contact" onClick={(e) => { e.preventDefault(); onNavigatePath('/contact'); }} className="px-4 py-2 rounded-lg border border-[#E2E8F0] bg-[#FDF2F7] text-[#9A144A] hover:bg-[#FCE7F3]">
                Contact Us
              </a>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter settings={settings} onNavigatePath={onNavigatePath} />
    </div>
  );
}

export function TermsPage({
  settings,
  onNavigatePath,
}: PublicPageNavProps) {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <main className="flex-1">
        <section className="bg-gradient-to-br from-[#0B0D19] via-[#1A1025] to-[#2E0B22] text-white py-14 border-b border-[#C2185B]/25">
          <div className="max-w-4xl mx-auto px-5 sm:px-8">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-[#FBCFE8] font-semibold mb-3">
              <Scale className="w-4 h-4" />
              Platform &amp; Service Terms
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
              Terms and Conditions
            </h1>
            <p className="text-sm sm:text-base text-slate-200 max-w-2xl">
              Effective Date: December 2026 · {CODEX_ENTERPRISE.brand} ({CODEX_ENTERPRISE.legalName})
            </p>
          </div>
        </section>

        <section className="py-14 bg-white">
          <div className="max-w-4xl mx-auto px-5 sm:px-8 space-y-8 text-sm text-[#475569] leading-relaxed">
            <div>
              <h2 className="font-display text-xl font-bold text-[#0D1326] mb-2">
                1. Technology Services &amp; Consultations
              </h2>
              <p>
                Project scopes, timelines, deliverables, and commercial terms for web development, mobile applications, custom software, UI/UX design, AI integration, automation, digital solutions, and technical consulting are agreed in writing prior to project kickoff.
              </p>
            </div>

            <div>
              <h2 className="font-display text-xl font-bold text-[#0D1326] mb-2">
                2. Virtual Internship Participation
              </h2>
              <p>
                Registration, Offer Letter generation, curriculum access, and task submissions across our 30-day online virtual internship tracks are 100% free with no upfront payment. Students are expected to submit authentic links representing their own completed modules.
              </p>
            </div>

            <div>
              <h2 className="font-display text-xl font-bold text-[#0D1326] mb-2">
                3. Optional Certificate Processing &amp; Verification
              </h2>
              <p>
                Upon approval of all 5 required modules (1 onboarding prerequisite and 4 weekly tasks), eligible students may optionally complete the ₹{settings.certificateFeeInr} certificate processing fee via Razorpay to unlock their downloadable A4 QR-verifiable completion certificate. Certificates are unlocked strictly after server-side cryptographic verification and Razorpay confirmation, and may be revoked if fraudulent submissions are later discovered.
              </p>
            </div>

            <div>
              <h2 className="font-display text-xl font-bold text-[#0D1326] mb-2">
                4. Refund &amp; Cancellation Policy
              </h2>
              <p>
                Internship registration is free with no cancellation penalty. Where an eligible student chooses to pay the optional ₹{settings.certificateFeeInr} certificate processing fee via Razorpay, payments are generally non-refundable once the verified digital certificate is issued. Verified duplicate charges or failed debits where no certificate was unlocked are reconciled or refunded upon emailing{' '}
                <a href={`mailto:${settings.companyEmail}`} className="text-[#9A144A] font-semibold hover:underline">
                  {settings.companyEmail}
                </a>{' '}
                with the Razorpay payment reference ID.
              </p>
            </div>

            <div>
              <h2 className="font-display text-xl font-bold text-[#0D1326] mb-2">
                5. Intellectual Property &amp; Acceptable Use
              </h2>
              <p>
                Website trademarks, curriculum structures, PDF templates, and official verification seals belong to {CODEX_ENTERPRISE.brand}. Automated scraping, unauthorized credential falsification, or attempts to bypass API/Firestore security controls are strictly prohibited.
              </p>
            </div>

            <div>
              <h2 className="font-display text-xl font-bold text-[#0D1326] mb-2">
                6. Governing Jurisdiction &amp; Contact
              </h2>
              <p>
                These terms are governed by applicable Indian law with business headquarters in Kanchipuram, Tamil Nadu, India. Questions may be directed to{' '}
                <a href={`mailto:${settings.companyEmail}`} className="text-[#9A144A] font-semibold hover:underline">
                  {settings.companyEmail}
                </a>
                .
              </p>
            </div>

            <div className="pt-6 border-t border-[#E2E8F0] flex flex-wrap gap-3 text-xs font-semibold">
              <a href="/privacy-policy" onClick={(e) => { e.preventDefault(); onNavigatePath('/privacy-policy'); }} className="px-4 py-2 rounded-lg border border-[#E2E8F0] bg-[#FDF2F7] text-[#9A144A] hover:bg-[#FCE7F3]">
                Privacy Policy
              </a>
              <a href="/internships" onClick={(e) => { e.preventDefault(); onNavigatePath('/internships'); }} className="px-4 py-2 rounded-lg border border-[#E2E8F0] bg-[#FDF2F7] text-[#9A144A] hover:bg-[#FCE7F3]">
                Virtual Internships
              </a>
              <a href="/verify-certificate" onClick={(e) => { e.preventDefault(); onNavigatePath('/verify-certificate'); }} className="px-4 py-2 rounded-lg border border-[#E2E8F0] bg-[#FDF2F7] text-[#9A144A] hover:bg-[#FCE7F3]">
                Verify Certificate
              </a>
              <a href="/contact" onClick={(e) => { e.preventDefault(); onNavigatePath('/contact'); }} className="px-4 py-2 rounded-lg border border-[#E2E8F0] bg-[#FDF2F7] text-[#9A144A] hover:bg-[#FCE7F3]">
                Contact Us
              </a>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter settings={settings} onNavigatePath={onNavigatePath} />
    </div>
  );
}

export function CompanyProfilePage({
  settings,
  onNavigatePath,
  onStartRegistration,
  onNotify,
}: PublicPageNavProps) {
  const serviceDetailMap: Record<string, string> = {
    'Web Development': '/services/web-development',
    'Mobile Application Development': '/services/mobile-app-development',
    'Software Development': '/services/software-development',
    'AI Integration': '/services/ai-automation',
    Automation: '/services/ai-automation',
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <main className="flex-1">
        <section className="bg-gradient-to-br from-[#0B0D19] via-[#1A1025] to-[#2E0B22] text-white py-16 sm:py-20 border-b border-[#C2185B]/25">
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <nav aria-label="Breadcrumb" className="text-xs font-mono text-slate-300 mb-4 flex items-center gap-2">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/');
                }}
                className="hover:text-[#FBCFE8]"
              >
                Home
              </a>
              <span aria-hidden="true">/</span>
              <span className="text-[#FBCFE8]">Company Profile</span>
            </nav>
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#FBCFE8] font-semibold mb-3">
              Authoritative Corporate Profile · {CODEX_ENTERPRISE.tagline}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight max-w-4xl mb-5">
              Codex Solutions and Technologies — Company Profile
            </h1>
            <p className="text-base text-slate-200 leading-relaxed max-w-3xl mb-8">
              <strong className="text-white">{CODEX_ENTERPRISE.brand}</strong> (registered enterprise:{' '}
              <strong className="text-white">{CODEX_ENTERPRISE.legalName}</strong>, MSME{' '}
              <span className="font-mono text-[#FBCFE8]">{CODEX_ENTERPRISE.udyamNumber}</span>), founded by{' '}
              <strong className="text-white">Tharun G</strong> in Kanchipuram, Tamil Nadu, India, operates across three divisions: Technology Services, IT Training &amp; Internships, and Digital Solutions.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href="/services"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/services');
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] text-white text-sm font-bold"
              >
                Explore 8 Core Services
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="/internships"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/internships');
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/25 bg-white/5 hover:bg-white/10 text-white text-sm font-semibold"
              >
                Virtual Internships
              </a>
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/contact');
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/25 bg-white/5 hover:bg-white/10 text-white text-sm font-semibold"
              >
                Contact Organization
              </a>
            </div>
          </div>
        </section>

        {/* Official Animated Company Profile Video */}
        <CompanyProfileVideo
          variant="profile"
          companyEmail={settings.companyEmail}
          companyPhone={settings.companyPhone}
          domainCount={settings.domains?.length || 8}
          onStartProject={() => onNavigatePath('/contact')}
          onNotify={onNotify}
        />

        {/* Official Identity & Founder Summary */}
        <section className="py-14 bg-white border-b border-[#E2E8F0]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 grid md:grid-cols-12 gap-8">
            <div className="md:col-span-7 rounded-2xl border border-[#E2E8F0] p-7">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#9A144A] font-bold mb-3">
                <Building2 className="w-4 h-4" />
                Verified Enterprise Facts
              </div>
              <h2 className="font-display text-2xl font-extrabold text-[#0D1326] mb-5">
                Executive Overview &amp; Leadership
              </h2>
              <dl className="grid sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-xs font-mono uppercase text-[#64748B]">Company Name</dt>
                  <dd className="font-semibold text-[#0D1326]">Codex Solutions and Technologies</dd>
                </div>
                <div>
                  <dt className="text-xs font-mono uppercase text-[#64748B]">Registered Enterprise</dt>
                  <dd className="font-semibold text-[#0D1326]">{CODEX_ENTERPRISE.legalName}</dd>
                </div>
                <div>
                  <dt className="text-xs font-mono uppercase text-[#64748B]">Founder &amp; CEO</dt>
                  <dd className="font-semibold text-[#0D1326]">Tharun G</dd>
                </div>
                <div>
                  <dt className="text-xs font-mono uppercase text-[#64748B]">Tagline</dt>
                  <dd className="font-semibold text-[#9A144A]">{CODEX_ENTERPRISE.tagline}</dd>
                </div>
                <div>
                  <dt className="text-xs font-mono uppercase text-[#64748B]">MSME / Udyam Number</dt>
                  <dd className="font-mono font-semibold text-[#0D1326]">
                    {CODEX_ENTERPRISE.udyamNumber}{' '}
                    <a
                      href="https://udyamregistration.gov.in/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-sans text-xs font-medium text-[#9A144A] underline hover:text-[#C2185B]"
                    >
                      (Verify on Udyam Portal)
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-mono uppercase text-[#64748B]">Official Website</dt>
                  <dd>
                    <a href={CODEX_ENTERPRISE.officialUrl} className="text-[#9A144A] font-semibold hover:underline">
                      {CODEX_ENTERPRISE.website}
                    </a>
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-mono uppercase text-[#64748B]">Brand &amp; Registered Enterprise Relationship</dt>
                  <dd className="text-[#475569]">
                    <strong>{CODEX_ENTERPRISE.brand}</strong> is the public-facing brand and IT services / internship platform operated under the registered MSME enterprise <strong>{CODEX_ENTERPRISE.legalName}</strong>.
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-mono uppercase text-[#64748B]">Headquarters</dt>
                  <dd className="text-[#475569]">{settings.companyAddress}</dd>
                </div>
              </dl>
            </div>

            <div className="md:col-span-5 rounded-2xl border border-[#E2E8F0] bg-[#FDF2F7] p-7 flex flex-col justify-between">
              <div className="space-y-3 text-sm text-[#475569]">
                <h2 className="font-display text-xl font-extrabold text-[#0D1326]">
                  Official Contact &amp; Verification Channels
                </h2>
                <p>
                  Email:{' '}
                  <a href={`mailto:${settings.companyEmail}`} className="font-semibold text-[#9A144A] hover:underline">
                    {settings.companyEmail}
                  </a>
                </p>
                <p>
                  Phone:{' '}
                  <a href={`tel:${settings.companyPhone.replace(/\s+/g, '')}`} className="font-semibold text-[#0D1326] hover:text-[#9A144A]">
                    {settings.companyPhone}
                  </a>
                </p>
                <p>
                  LinkedIn:{' '}
                  <a
                    href={CODEX_ENTERPRISE.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-[#9A144A] hover:underline align-middle"
                  >
                    <LinkedInIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>Official LinkedIn Profile</span>
                  </a>
                </p>
                <p>
                  Credential Registry:{' '}
                  <a
                    href="/verify-certificate"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigatePath('/verify-certificate');
                    }}
                    className="font-semibold text-[#9A144A] hover:underline"
                  >
                    Public QR Certificate Verification
                  </a>
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-[#F2C6D8] flex flex-wrap items-center gap-4">
                <img
                  src={BRAND_ASSETS.msmeOfficial}
                  alt="MSME — Micro, Small & Medium Enterprises Government of India"
                  loading="lazy"
                  decoding="async"
                  className="h-11 w-auto object-contain"
                />
                <img
                  src={BRAND_ASSETS.startupTn}
                  alt="StartupTN — Government of Tamil Nadu"
                  loading="lazy"
                  decoding="async"
                  className="h-7 w-auto object-contain"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Three Business Divisions */}
        <section className="py-14 bg-[#FDF2F7] border-b border-[#F2C6D8]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D1326] mb-3">
              Three Core Business Divisions
            </h2>
            <p className="text-sm sm:text-base text-[#475569] max-w-2xl mb-8">
              Codex Solutions and Technologies organizes client software delivery and technical education across three complementary divisions.
            </p>
            <div className="grid md:grid-cols-3 gap-6">
              {BUSINESS_DIVISIONS.map((div) => (
                <article key={div.number} className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
                  <div className="text-xs font-mono uppercase tracking-wider text-[#9A144A] font-bold mb-1.5">
                    {div.number}
                  </div>
                  <h3 className="font-display text-lg font-extrabold text-[#0D1326] mb-2">
                    {div.name}
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed mb-4">{div.summary}</p>
                  <ul className="space-y-1.5 text-xs text-[#0D1326] font-medium">
                    {div.items.map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-[#C2185B] shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Dedicated Service Links */}
        <section className="py-14 bg-white border-b border-[#E2E8F0]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D1326] mb-2">
                  Technology Services &amp; Dedicated Specifications
                </h2>
                <p className="text-sm text-[#475569] max-w-2xl">
                  Inspect our 8 engineering capabilities or open our focused service guides directly.
                </p>
              </div>
              <a
                href="/services"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/services');
                }}
                className="text-sm font-semibold text-[#9A144A] hover:underline"
              >
                All Services Overview →
              </a>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {SERVICE_OFFERINGS.map((srv) => {
                const targetPath = serviceDetailMap[srv.title] || '/services';
                return (
                  <article key={srv.number} className="rounded-xl border border-[#E2E8F0] p-5 flex flex-col justify-between bg-[#FDFCFE]">
                    <div>
                      <div className="text-xs font-mono font-bold text-[#9A144A] mb-1">{srv.number}</div>
                      <h3 className="font-display text-base font-bold text-[#0D1326] mb-2">{srv.title}</h3>
                      <p className="text-xs text-[#475569] leading-relaxed mb-4">{srv.description}</p>
                    </div>
                    <a
                      href={targetPath}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigatePath(targetPath);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A144A] hover:underline"
                    >
                      {serviceDetailMap[srv.title] ? 'Open Service Page' : 'View in Services'}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Training, Internships & Production Systems */}
        <section className="py-14 bg-white">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 grid md:grid-cols-2 gap-8">
            <div className="rounded-2xl border border-[#F2C6D8] bg-[#FDF2F7] p-7">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#9A144A] font-bold mb-2">
                <Award className="w-4 h-4" />
                Division 02 · Training &amp; Internships
              </div>
              <h2 className="font-display text-xl font-extrabold text-[#0D1326] mb-3">
                30-Day Virtual Internships &amp; IT Training
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed mb-5">
                Students can register 100% free across 8 engineering and digital tracks, receive an instant Offer Letter PDF, complete 5 hands-on modules over 30 days, and optionally unlock a QR-verifiable A4 completion certificate for ₹{settings.certificateFeeInr} via Razorpay.
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onStartRegistration()}
                  className="px-4 py-2.5 rounded-xl bg-[#9A144A] hover:bg-[#C2185B] text-white text-xs font-bold cursor-pointer"
                >
                  Register Free for Internship
                </button>
                <a
                  href="/training"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/training');
                  }}
                  className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0D1326] hover:bg-[#FCE7F3]"
                >
                  IT Training Curriculum
                </a>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-7">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#9A144A] font-bold mb-2">
                <ShieldCheck className="w-4 h-4" />
                Verifiable Production Systems
              </div>
              <h2 className="font-display text-xl font-extrabold text-[#0D1326] mb-3">
                Systems Built &amp; Operated In-House
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed mb-5">
                Every capability published on this domain—including our Student Internship Portal, fail-closed Razorpay verification API on Cloudflare Workers, A4 PDF credential engine, and public Firestore certificate registry—can be inspected directly without exaggerated client claims.
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href="/projects"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/projects');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#0D1326] hover:bg-[#2E0B22] text-white text-xs font-bold"
                >
                  Inspect Projects Showcase
                </a>
                <a
                  href="/verify-certificate"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/verify-certificate');
                  }}
                  className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#0D1326] hover:bg-[#FCE7F3]"
                >
                  Verify a Certificate ID
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter settings={settings} onNavigatePath={onNavigatePath} />
    </div>
  );
}

export function ServiceDetailPage({
  settings,
  serviceKey,
  onNavigatePath,
}: PublicPageNavProps & { serviceKey: ServiceDetailSpec['key'] }) {
  const spec =
    SERVICE_DETAIL_PAGES.find((s) => s.key === serviceKey) ||
    SERVICE_DETAIL_PAGES[0];
  const siblingServices = SERVICE_DETAIL_PAGES.filter((s) => s.key !== spec.key);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <main className="flex-1">
        <section className="bg-gradient-to-br from-[#0B0D19] via-[#1A1025] to-[#2E0B22] text-white py-16 sm:py-20 border-b border-[#C2185B]/25">
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <nav aria-label="Breadcrumb" className="text-xs font-mono text-slate-300 mb-4 flex flex-wrap items-center gap-2">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/');
                }}
                className="hover:text-[#FBCFE8]"
              >
                Home
              </a>
              <span aria-hidden="true">/</span>
              <a
                href="/services"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/services');
                }}
                className="hover:text-[#FBCFE8]"
              >
                Services
              </a>
              <span aria-hidden="true">/</span>
              <span className="text-[#FBCFE8]">{spec.title}</span>
            </nav>
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#FBCFE8] font-semibold mb-3">
              Codex Solutions and Technologies · {CODEX_ENTERPRISE.tagline}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight max-w-4xl mb-4">
              {spec.title} — {spec.headline}
            </h1>
            <p className="text-base text-slate-200 leading-relaxed max-w-3xl mb-8">
              {spec.summary}
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/contact');
                }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] text-white text-sm font-bold"
              >
                Request {spec.title} Consultation
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="/projects"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/projects');
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/25 bg-white/5 hover:bg-white/10 text-white text-sm font-semibold"
              >
                View Production Systems
              </a>
              <a
                href="/company-profile"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/company-profile');
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/25 bg-white/5 hover:bg-white/10 text-white text-sm font-semibold"
              >
                Company Profile
              </a>
            </div>
          </div>
        </section>

        <section className="py-16 bg-white border-b border-[#E2E8F0]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-10">
            <div className="grid md:grid-cols-2 gap-8">
              <div className="rounded-2xl border border-[#E2E8F0] p-7">
                <h2 className="font-display text-2xl font-extrabold text-[#0D1326] mb-4">
                  Engineering Scope
                </h2>
                <ul className="space-y-3 text-sm text-[#475569]">
                  {spec.scope.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#C2185B] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] bg-[#FDF2F7] p-7 flex flex-col justify-between">
                <div>
                  <h2 className="font-display text-2xl font-extrabold text-[#0D1326] mb-4">
                    Core Deliverables
                  </h2>
                  <ul className="space-y-3 text-sm text-[#0D1326] mb-6">
                    {spec.deliverables.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <ShieldCheck className="w-4 h-4 text-[#9A144A] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-[#9A144A] font-semibold mb-2">
                    Primary Engineering Stack
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {spec.stack.map((tech) => (
                      <span
                        key={tech}
                        className="px-3 py-1 rounded-lg bg-white border border-[#F2C6D8] text-xs font-mono text-[#0D1326]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#FDFCFE] p-7">
                <h2 className="font-display text-xl font-extrabold text-[#0D1326] mb-4">
                  Key Business Benefits
                </h2>
                <ul className="space-y-2.5 text-sm text-[#475569]">
                  {spec.benefits.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Sparkles className="w-4 h-4 text-[#9A144A] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-7">
                <h2 className="font-display text-xl font-extrabold text-[#0D1326] mb-4">
                  Ideal Use Cases
                </h2>
                <ul className="space-y-2.5 text-sm text-[#475569]">
                  {spec.useCases.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Compass className="w-4 h-4 text-[#C2185B] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0D1326] mb-5">
                How We Deliver
              </h2>
              <div className="grid md:grid-cols-3 gap-5">
                {spec.process.map((phase) => (
                  <article key={phase.step} className="rounded-2xl border border-[#E2E8F0] bg-[#FDF2F7] p-6">
                    <div className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#9A144A] text-white font-mono text-xs font-bold mb-3">
                      {phase.step}
                    </div>
                    <h3 className="font-display text-base font-bold text-[#0D1326] mb-2">
                      {phase.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                      {phase.detail}
                    </p>
                  </article>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[#F2C6D8] bg-[#1A1025] text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div>
                <h2 className="font-display text-xl font-extrabold mb-1.5">
                  Ready to Scope Your {spec.title} Project?
                </h2>
                <p className="text-sm text-slate-300 max-w-xl">
                  Share your goals for a clear architecture outline, or review our live systems built in-house first.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <a
                  href="/contact"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/contact');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] text-white text-sm font-bold"
                >
                  Schedule Consultation
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="/projects"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/projects');
                  }}
                  className="px-5 py-2.5 rounded-xl border border-white/25 bg-white/5 hover:bg-white/10 text-white text-sm font-semibold"
                >
                  Inspect Projects
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="py-14 bg-[#FDFCFE]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0D1326]">
                Other Dedicated Service Guides
              </h2>
              <a
                href="/services"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/services');
                }}
                className="text-sm font-semibold text-[#9A144A] hover:underline"
              >
                Back to All 8 Services →
              </a>
            </div>
            <div className="grid md:grid-cols-3 gap-5">
              {siblingServices.map((other) => (
                <article key={other.key} className="rounded-xl border border-[#E2E8F0] bg-white p-5 flex flex-col justify-between">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0D1326] mb-2">
                      {other.title}
                    </h3>
                    <p className="text-xs text-[#475569] leading-relaxed mb-4">
                      {other.headline}
                    </p>
                  </div>
                  <a
                    href={other.path}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigatePath(other.path);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A144A] hover:underline"
                  >
                    Read {other.title}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>
      <PublicFooter settings={settings} onNavigatePath={onNavigatePath} />
    </div>
  );
}
