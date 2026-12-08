import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Building2,
  Check,
  ChevronDown,
  Code2,
  Database,
  Globe,
  HelpCircle,
  Mail,
  MapPin,
  Megaphone,
  Phone,
  Share2,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import {
  BRAND_ASSETS,
  CODEX_ENTERPRISE,
  getModulesForDomain,
} from '../data/curriculum';
import { PUBLIC_FAQ_ITEMS } from '../seo';
import type { InternshipDomain, WebsiteSettings } from '../types';

export interface PublicPageNavProps {
  settings: WebsiteSettings;
  onNavigatePath: (path: string) => void;
  onStartRegistration: (domain?: string) => void;
  onOpenLogin: () => void;
  onNotify: (msg: string) => void;
}

const FULL_SERVICE_LIST = [
  {
    title: 'Website Development',
    summary:
      'Responsive business websites, corporate portals, and fast landing pages engineered with clean semantic HTML, mobile-first styling, and technical SEO best practices.',
    deliverables: ['Responsive UI & Core Web Vitals', 'Technical SEO & Schema.org Markup', 'Accessible Semantic Architecture'],
    icon: Globe,
  },
  {
    title: 'Web Applications',
    summary:
      'Interactive React and TypeScript web applications, student or customer workspaces, and role-based workflow portals backed by secure APIs.',
    deliverables: ['React + TypeScript SPAs', 'Role-Based Access Control', 'Real-Time Cloud Synchronization'],
    icon: Code2,
  },
  {
    title: 'Mobile App Development',
    summary:
      'Mobile-first web and cross-platform application experiences engineered for responsive touch ergonomics, reliable performance, and clear user journeys.',
    deliverables: ['Cross-Platform Interfaces', 'Mobile-First Ergonomics', 'API-Driven Sync'],
    icon: Smartphone,
  },
  {
    title: 'Custom Software Development',
    summary:
      'Purpose-built software systems tailored around internal team workflows, document generation, credential verification, and business process automation.',
    deliverables: ['Workflow Automation', 'Payment & API Integrations', 'Audit-Ready Persistence'],
    icon: ShieldCheck,
  },
  {
    title: 'CRM Solutions & Cloud Databases',
    summary:
      'Custom CRM tools, Firebase Authentication, Cloud Firestore rule hardening, Cloudflare Workers APIs, and structured cloud data management.',
    deliverables: ['Firebase Auth & Firestore Rules', 'Cloudflare Workers APIs', 'Customer Pipeline Tracking'],
    icon: Database,
  },
  {
    title: 'Digital Marketing, Technical SEO & UI/UX',
    summary:
      'Structured information architecture, clean UI/UX design systems, technical SEO audits, sitemap and structured data engineering, and content positioning.',
    deliverables: ['Technical SEO & Search Readiness', 'UI/UX Design Systems', 'Social Metadata & Brand Consistency'],
    icon: Megaphone,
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
            <p className="text-slate-400 leading-relaxed">
              Registered Enterprise:{' '}
              <span className="text-[#F9A8D4] font-semibold">
                {CODEX_ENTERPRISE.legalName}
              </span>{' '}
              · MSME / Udyam: {CODEX_ENTERPRISE.udyamNumber}
            </p>
            <p className="text-slate-400 leading-relaxed">
              Founder &amp; CEO: {CODEX_ENTERPRISE.signatory} · {settings.companyAddress}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-slate-300">
              <a
                href={`tel:${settings.companyPhone.replace(/\s+/g, '')}`}
                className="hover:text-[#F9A8D4] transition-colors"
              >
                {settings.companyPhone}
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={`mailto:${settings.companyEmail}`}
                className="hover:text-[#F9A8D4] transition-colors"
              >
                {settings.companyEmail}
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={CODEX_ENTERPRISE.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#F9A8D4] hover:underline font-semibold"
              >
                LinkedIn Profile
              </a>
            </div>
          </div>

          <nav
            aria-label="Footer navigation"
            className="md:col-span-4 grid grid-cols-2 gap-y-2 gap-x-4 text-slate-300"
          >
            <a href="/" onClick={(e) => handleLink(e, '/')} className="hover:text-[#F9A8D4] transition-colors">
              Home
            </a>
            <a href="/services" onClick={(e) => handleLink(e, '/services')} className="hover:text-[#F9A8D4] transition-colors">
              Services
            </a>
            <a href="/internships" onClick={(e) => handleLink(e, '/internships')} className="hover:text-[#F9A8D4] transition-colors">
              Virtual Internships
            </a>
            <a href="/about" onClick={(e) => handleLink(e, '/about')} className="hover:text-[#F9A8D4] transition-colors">
              About Us
            </a>
            <a
              href="/verify-certificate"
              onClick={(e) => handleLink(e, '/verify-certificate')}
              className="hover:text-[#F9A8D4] transition-colors"
            >
              Verify Certificate
            </a>
            <a href="/faq" onClick={(e) => handleLink(e, '/faq')} className="hover:text-[#F9A8D4] transition-colors">
              FAQ
            </a>
            <a href="/contact" onClick={(e) => handleLink(e, '/contact')} className="hover:text-[#F9A8D4] transition-colors">
              Contact
            </a>
          </nav>

          <div className="md:col-span-3 flex md:justify-end">
            <div className="inline-flex flex-wrap items-center gap-4 bg-white rounded-xl px-4 py-2.5">
              <img
                src={BRAND_ASSETS.msmeOfficial}
                alt="MSME Registered — Micro, Small & Medium Enterprises Government of India"
                className="h-9 w-auto object-contain"
              />
              <span className="h-6 w-px bg-slate-200" aria-hidden="true" />
              <img
                src={BRAND_ASSETS.startupTn}
                alt="StartupTN — Government of Tamil Nadu"
                className="h-6 w-auto object-contain"
              />
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>
            © {new Date().getFullYear()} {CODEX_ENTERPRISE.brand}. Official Website:{' '}
            <a href={CODEX_ENTERPRISE.officialUrl} className="text-slate-200 hover:text-[#F9A8D4]">
              {CODEX_ENTERPRISE.website}
            </a>
          </span>
          <span>Kanchipuram, Tamil Nadu, India</span>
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
        <section className="bg-gradient-to-br from-[#0D101B] via-[#1C0A18] to-[#3A0A1E] text-white py-16 sm:py-20 border-b border-[#C2185B]/25">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#F9A8D4] font-semibold mb-3">
              Codex Solutions and Technologies · Enterprise Services
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight max-w-3xl mb-5">
              Web, App &amp; Custom Software Development Services
            </h1>
            <p className="text-base text-slate-200 leading-relaxed max-w-2xl mb-8">
              Codex Solutions and Technologies builds fast, search-ready websites, interactive React web applications, custom software workflows, and cloud-backed digital platforms tailored to startups, institutions, and growing businesses.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/contact');
                }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#FB3768] to-[#C2185B] text-white text-sm font-bold"
              >
                Request a Consultation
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
                Explore Virtual Internships
              </a>
            </div>
          </div>
        </section>

        <section className="py-16 sm:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-12">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D1326] mb-3">
                Core Engineering &amp; Digital Capabilities
              </h2>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                Every solution is built around maintainable architecture, transparent project milestones, and clean deployment practices.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {FULL_SERVICE_LIST.map((srv) => {
                const Icon = srv.icon;
                return (
                  <article
                    key={srv.title}
                    className="rounded-2xl border border-[#ECE8F0] bg-white p-6 flex flex-col justify-between hover:border-[#C2185B]/45 transition-colors"
                  >
                    <div>
                      <div className="w-11 h-11 rounded-xl bg-[#FDF2F6] border border-[#F3DCE7] text-[#9A144A] flex items-center justify-center mb-5">
                        <Icon className="w-5 h-5 text-[#C2185B]" />
                      </div>
                      <h3 className="font-display text-xl font-bold text-[#0D1326] mb-2.5">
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
                      href="/contact"
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigatePath('/contact');
                      }}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#9A144A] hover:text-[#C2185B]"
                    >
                      Discuss your project
                      <ArrowRight className="w-4 h-4" />
                    </a>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="py-14 bg-[#FDF7FA] border-t border-[#F3DCE7]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-[#0D1326] mb-2">
                Looking for Student Technology Training?
              </h2>
              <p className="text-sm text-[#475569] max-w-xl">
                Alongside software delivery, Codex Solutions and Technologies runs 30-day online virtual internship tracks across 8 domains with free registration.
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
                href="/faq"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/faq');
                }}
                className="px-5 py-3 rounded-xl border border-[#ECE8F0] bg-white hover:bg-[#FDF2F6] text-[#0D1326] text-sm font-semibold"
              >
                Read FAQ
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
}: PublicPageNavProps) {
  const domains =
    settings.domains.length > 0
      ? settings.domains
      : ['Full Stack Web Development'];
  const [selectedTrack, setSelectedTrack] = useState<InternshipDomain>(domains[0]);
  const trackModules = getModulesForDomain(selectedTrack);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <main className="flex-1">
        <section className="bg-gradient-to-br from-[#0D101B] via-[#1C0A18] to-[#3A0A1E] text-white py-16 sm:py-20 border-b border-[#C2185B]/25">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#F9A8D4] font-semibold mb-3">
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
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#FB3768] to-[#C2185B] text-white text-sm font-bold cursor-pointer"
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
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#F9A8D4]/40 bg-[#9A144A]/35 text-white text-sm font-semibold"
              >
                <Award className="w-4 h-4 text-[#F9A8D4]" />
                Verify Certificate
              </a>
            </div>
          </div>
        </section>

        <section className="py-16 bg-white">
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
                  className="rounded-2xl border border-[#ECE8F0] p-6 bg-[#FDFCFE]"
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

        <section className="py-16 bg-[#FDF7FA] border-y border-[#F3DCE7]">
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

            <div className="flex flex-wrap gap-2 pb-6 border-b border-[#ECE8F0]">
              {domains.map((domain) => (
                <button
                  key={domain}
                  type="button"
                  onClick={() => setSelectedTrack(domain)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    selectedTrack === domain
                      ? 'bg-[#9A144A] text-white'
                      : 'bg-white text-[#475569] border border-[#ECE8F0] hover:text-[#9A144A]'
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
                  className="rounded-xl p-5 border border-[#ECE8F0] bg-white"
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
        <section className="bg-gradient-to-br from-[#0D101B] via-[#1C0A18] to-[#3A0A1E] text-white py-16 sm:py-20 border-b border-[#C2185B]/25">
          <div className="max-w-5xl mx-auto px-5 sm:px-8">
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#F9A8D4] font-semibold mb-3">
              Official Organization Profile
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight mb-5">
              About Codex Solutions and Technologies
            </h1>
            <p className="text-base text-slate-200 leading-relaxed max-w-3xl">
              Codex Solutions and Technologies (registered enterprise:{' '}
              <strong className="text-white">{CODEX_ENTERPRISE.legalName}</strong>) is a technology services and student skill-development organization founded by{' '}
              <strong className="text-white">Tharun G</strong> in Kanchipuram, Tamil Nadu, India.
            </p>
          </div>
        </section>

        <section className="py-16 bg-white">
          <div className="max-w-5xl mx-auto px-5 sm:px-8 space-y-12">
            <div className="grid md:grid-cols-2 gap-8">
              <div className="rounded-2xl border border-[#ECE8F0] p-7">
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
                    <dt className="text-xs font-mono uppercase text-[#64748B]">Registered Enterprise Name</dt>
                    <dd className="font-semibold text-[#0D1326]">{CODEX_ENTERPRISE.legalName}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-mono uppercase text-[#64748B]">Founder &amp; CEO</dt>
                    <dd className="font-semibold text-[#0D1326]">Tharun G</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-mono uppercase text-[#64748B]">MSME / Udyam Registration</dt>
                    <dd className="font-mono font-semibold text-[#9A144A]">{CODEX_ENTERPRISE.udyamNumber}</dd>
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
                    <dt className="text-xs font-mono uppercase text-[#64748B]">Location</dt>
                    <dd className="text-[#475569]">{settings.companyAddress}</dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-2xl border border-[#ECE8F0] bg-[#FDF7FA] p-7 flex flex-col justify-between">
                <div>
                  <h2 className="font-display text-2xl font-extrabold text-[#0D1326] mb-4">
                    What We Focus On
                  </h2>
                  <div className="space-y-4 text-sm text-[#475569] leading-relaxed">
                    <p>
                      We combine practical software engineering delivery with hands-on virtual internships so both businesses and students benefit from clean, production-oriented execution.
                    </p>
                    <p>
                      For clients, we build responsive websites, React web applications, custom software, CRM integrations, cloud databases, and search-optimized web platforms.
                    </p>
                    <p>
                      For college students and self-learners, our 30-day online virtual internship portal offers structured weekly project modules, instant Offer Letters, and QR-verifiable completion certificates stored in Cloud Firestore.
                    </p>
                  </div>
                </div>
                <div className="mt-6 pt-5 border-t border-[#F3DCE7] flex flex-wrap items-center gap-4">
                  <img
                    src={BRAND_ASSETS.msmeOfficial}
                    alt="MSME — Micro, Small & Medium Enterprises Government of India"
                    className="h-12 w-auto object-contain"
                  />
                  <img
                    src={BRAND_ASSETS.startupTn}
                    alt="StartupTN — Government of Tamil Nadu"
                    className="h-8 w-auto object-contain"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#ECE8F0] p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0D1326] mb-1">
                  Explore Our Programs &amp; Services
                </h2>
                <p className="text-sm text-[#475569]">
                  Browse our technical services, register free for a 30-day virtual internship, or connect directly with our team.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <a
                  href="/services"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/services');
                  }}
                  className="px-4 py-2.5 rounded-xl border border-[#ECE8F0] text-sm font-semibold text-[#0D1326] hover:bg-[#FDF2F6]"
                >
                  View Services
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
        <section className="bg-gradient-to-br from-[#0D101B] via-[#1C0A18] to-[#3A0A1E] text-white py-16 border-b border-[#C2185B]/25">
          <div className="max-w-4xl mx-auto px-5 sm:px-8">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-[#F9A8D4] font-semibold mb-3">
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
                  className="rounded-2xl border border-[#ECE8F0] bg-white overflow-hidden"
                >
                  <h2 className="text-base font-bold text-[#0D1326]">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenIndex(isOpen ? null : idx)}
                      className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#FDF7FA] transition-colors cursor-pointer"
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

            <div className="pt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#ECE8F0] mt-8">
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
                  className="px-4 py-2.5 rounded-xl border border-[#ECE8F0] text-sm font-semibold text-[#0D1326] hover:bg-[#FDF2F6]"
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
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.email.trim()) {
      onNotify('Enter your name and email address to request a consultation.');
      return;
    }
    setSubmitted(true);
    onNotify(
      `Inquiry noted for ${form.fullName.trim()}. You can also email us directly at ${settings.companyEmail}.`
    );
    setForm({ fullName: '', email: '', company: '', details: '' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <main className="flex-1">
        <section className="bg-gradient-to-br from-[#0D101B] via-[#1C0A18] to-[#3A0A1E] text-white py-16 border-b border-[#C2185B]/25">
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#F9A8D4] font-semibold mb-3">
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
                <div className="rounded-xl border border-[#ECE8F0] p-4 flex items-start gap-3">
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
                <div className="rounded-xl border border-[#ECE8F0] p-4 flex items-start gap-3">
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
                <div className="rounded-xl border border-[#ECE8F0] p-4 flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#9A144A] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-mono uppercase text-[#64748B]">Registered Address</div>
                    <div className="text-[#0D1326] font-medium">{settings.companyAddress}</div>
                  </div>
                </div>
                <div className="rounded-xl border border-[#ECE8F0] p-4 flex items-start gap-3">
                  <Share2 className="w-5 h-5 text-[#9A144A] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-mono uppercase text-[#64748B]">Verified Social Profile</div>
                    <a
                      href={CODEX_ENTERPRISE.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#9A144A] hover:underline break-all"
                    >
                      LinkedIn — Codex Skills &amp; Technologies
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <form
                onSubmit={handleSubmit}
                className="rounded-2xl border border-[#ECE8F0] bg-[#FDFCFE] p-6 sm:p-8 space-y-4"
              >
                <h2 className="font-display text-2xl font-bold text-[#0D1326]">
                  Schedule a Consultation
                </h2>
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
                <button
                  type="submit"
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#FB3768] to-[#C2185B] hover:opacity-95 text-white text-sm font-extrabold cursor-pointer"
                >
                  {submitted ? 'Consultation Inquiry Logged ✓' : 'Send Inquiry'}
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
        <div className="max-w-xl w-full text-center rounded-2xl border border-[#ECE8F0] bg-[#FDFCFE] p-8 sm:p-10">
          <div className="w-12 h-12 rounded-full bg-[#FDF2F6] border border-[#F3DCE7] text-[#9A144A] flex items-center justify-center mx-auto mb-4">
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
              className="px-4 py-2.5 rounded-xl border border-[#ECE8F0] bg-white text-sm font-semibold text-[#0D1326] hover:bg-[#FDF2F6]"
            >
              Services
            </a>
            <a
              href="/internships"
              onClick={(e) => {
                e.preventDefault();
                onNavigatePath('/internships');
              }}
              className="px-4 py-2.5 rounded-xl border border-[#ECE8F0] bg-white text-sm font-semibold text-[#0D1326] hover:bg-[#FDF2F6]"
            >
              Internships
            </a>
            <a
              href="/verify-certificate"
              onClick={(e) => {
                e.preventDefault();
                onNavigatePath('/verify-certificate');
              }}
              className="px-4 py-2.5 rounded-xl border border-[#ECE8F0] bg-white text-sm font-semibold text-[#0D1326] hover:bg-[#FDF2F6]"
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
