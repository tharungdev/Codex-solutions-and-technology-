import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  GraduationCap,
  HelpCircle,
  Layers,
  LogIn,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  CODEX_ENTERPRISE,
} from '../data/curriculum';
import {
  getInternshipTrackBySlug,
  getInternshipTrackFaqs,
  getInternshipTrackModules,
  INTERNSHIP_TRACKS,
  type InternshipTrackSpec,
} from '../data/internshipTracks';
import type { WebsiteSettings } from '../types';
import { PublicFooter } from './PublicInfoPages';
import { RealisticSnowfall } from './RealisticSnowfall';

interface InternshipTrackPageProps {
  track: InternshipTrackSpec;
  settings: WebsiteSettings;
  onNavigatePath: (path: string) => void;
  onStartRegistration: (domain?: string) => void;
  onOpenLogin: () => void;
  onOpenRewards?: () => void;
}

export function InternshipTrackPage({
  track,
  settings,
  onNavigatePath,
  onStartRegistration,
  onOpenLogin,
  onOpenRewards,
}: InternshipTrackPageProps) {
  const modules = getInternshipTrackModules(track);
  const faqs = getInternshipTrackFaqs(track, settings.certificateFeeInr);
  const relatedTracks = track.relatedSlugs
    .map((slug) => getInternshipTrackBySlug(slug))
    .filter((item): item is InternshipTrackSpec => Boolean(item));

  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigatePath(path);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#06101F] via-[#0A1D37] to-[#0E2A47] text-white py-14 sm:py-20 border-b border-[#1D6FA5]/25">
          <RealisticSnowfall density="subtle" className="z-0 opacity-75" />
          <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8">
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-xs text-slate-300 mb-6"
            >
              <a
                href="/"
                onClick={(e) => handleNav(e, '/')}
                className="hover:text-white transition-colors"
              >
                Home
              </a>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <a
                href="/internships"
                onClick={(e) => handleNav(e, '/internships')}
                className="hover:text-white transition-colors"
              >
                Internships
              </a>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-[#BAE6FD] font-semibold">{track.shortName}</span>
            </nav>

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#38BDF8]/40 bg-[#1D6FA5]/20 text-[11px] font-mono uppercase tracking-[0.14em] text-[#BAE6FD] font-semibold mb-4">
              <Layers className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>{track.category} · 30-Day Virtual Internship</span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight max-w-4xl mb-4">
              {track.domain} — Online Virtual Internship
            </h1>

            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-3xl mb-8">
              {track.overview}
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5">
              <button
                type="button"
                onClick={() => onStartRegistration(track.domain)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#06B6D4] hover:brightness-105 text-white text-sm font-bold border border-cyan-200/35 shadow-[0_10px_28px_-6px_rgba(14,165,233,0.5)] transition-all cursor-pointer"
              >
                <GraduationCap className="w-4.5 h-4.5 shrink-0" />
                <span>Register Free for {track.shortName}</span>
              </button>
              <button
                type="button"
                onClick={onOpenLogin}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] backdrop-blur-md text-white text-sm font-semibold border border-sky-200/35 transition-all cursor-pointer"
              >
                <LogIn className="w-4 h-4 text-[#BAE6FD]" />
                <span>Student Portal Login</span>
              </button>
              <a
                href="/verify-certificate"
                onClick={(e) => handleNav(e, '/verify-certificate')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl border border-white/20 hover:bg-white/10 text-slate-100 text-sm font-semibold transition-colors"
              >
                <Award className="w-4 h-4 text-[#BAE6FD]" />
                <span>Verify Certificate</span>
              </a>
            </div>
          </div>
        </section>

        {/* Key Facts Strip */}
        <section className="bg-[#F4F9FD] border-b border-[#DCE7F2] py-6">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 text-sm">
            {[
              { icon: Calendar, label: 'Duration', value: '30 Days (1 Month)' },
              { icon: Clock, label: 'Format', value: 'Online · Self-Paced' },
              { icon: BookOpen, label: 'Modules', value: '5 Guided Tasks' },
              { icon: ShieldCheck, label: 'Registration', value: '₹0 (100% Free)' },
              {
                icon: Award,
                label: 'Certificate Fee',
                value: `Optional ₹${settings.certificateFeeInr}`,
              },
              { icon: GraduationCap, label: 'Stipend', value: 'Unpaid Educational' },
            ].map(({ icon: Icon, label, value }) => (
              <div
                key={label}
                className="rounded-xl bg-white border border-[#DCE7F2] p-3.5 flex flex-col gap-1"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                  <Icon className="w-3.5 h-3.5 text-[#0F4C81]" />
                  <span>{label}</span>
                </div>
                <div className="font-display font-bold text-[#0D1326] text-sm">
                  {value}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Weekly Assignments / Curriculum */}
        <section className="py-14 sm:py-16 bg-white border-b border-[#DCE7F2]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#0F4C81] font-semibold mb-2">
                  Structured Curriculum
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D1326]">
                  5 Weekly Assignments &amp; Project Modules
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onStartRegistration(track.domain)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F4C81] hover:bg-[#1D6FA5] text-white text-sm font-semibold cursor-pointer"
              >
                Start Free Today
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {modules.map((mod) => (
                <article
                  key={mod.order}
                  className="rounded-2xl border border-[#DCE7F2] bg-[#FDFCFE] p-6"
                >
                  <div className="flex items-center justify-between text-xs font-mono font-semibold text-[#0F4C81] mb-2.5">
                    <span>{mod.kind}</span>
                    <span className="text-[#64748B]">0{mod.order} / 05</span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#0D1326] mb-2">
                    {mod.title}
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed">
                    {mod.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Skills Covered & Learning Outcomes */}
        <section className="py-14 sm:py-16 bg-[#F4F9FD] border-b border-[#DCE7F2]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 grid lg:grid-cols-2 gap-8">
            <div className="rounded-2xl bg-white border border-[#DCE7F2] p-6 sm:p-8">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0D1326] mb-5">
                Skills Covered
              </h2>
              <ul className="space-y-3 text-sm text-[#334155]">
                {track.skills.map((skill) => (
                  <li key={skill} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4.5 h-4.5 text-[#0F4C81] shrink-0 mt-0.5" />
                    <span>{skill}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-7 pt-6 border-t border-[#DCE7F2]">
                <h3 className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider font-bold text-[#0F4C81] mb-3">
                  <Wrench className="w-3.5 h-3.5" />
                  Tools &amp; Concepts Practiced
                </h3>
                <div className="flex flex-wrap gap-2">
                  {track.tools.map((tool) => (
                    <span
                      key={tool}
                      className="px-3 py-1 rounded-lg bg-[#EAF4FC] border border-[#D2E5F5] text-xs font-semibold text-[#0F4C81]"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-[#DCE7F2] p-6 sm:p-8">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0D1326] mb-5">
                Learning Outcomes
              </h2>
              <ul className="space-y-3.5 text-sm text-[#334155]">
                {track.outcomes.map((outcome) => (
                  <li key={outcome} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{outcome}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Eligibility & Transparent Fee Disclosure */}
        <section className="py-14 sm:py-16 bg-white border-b border-[#DCE7F2]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 grid lg:grid-cols-2 gap-8">
            <div className="rounded-2xl border border-[#DCE7F2] p-6 sm:p-8 bg-[#FDFCFE]">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0D1326] mb-4">
                Eligibility Requirements
              </h2>
              <ul className="space-y-3 text-sm text-[#334155]">
                {track.eligibility.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#0F4C81] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#D2E5F5] p-6 sm:p-8 bg-[#F4F9FD] space-y-4">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0D1326]">
                Certificate &amp; Fee Disclosure
              </h2>
              <p className="text-sm text-[#334155] leading-relaxed">
                Enrolling in the <strong>{track.domain}</strong> internship is{' '}
                <strong>100% free</strong>. Upon registering, you receive immediate access to your personalized Offer Letter PDF and all 5 guided module instructions inside the Student Portal.
              </p>
              <p className="text-sm text-[#334155] leading-relaxed">
                Once all 5 modules are submitted and approved, you may{' '}
                <strong>optionally</strong> pay the{' '}
                <strong>₹{settings.certificateFeeInr} processing fee</strong> securely via Razorpay to unlock and download your QR-verifiable A4 landscape Completion Certificate PDF issued by{' '}
                {CODEX_ENTERPRISE.brand} ({CODEX_ENTERPRISE.legalName},{' '}
                {CODEX_ENTERPRISE.udyamNumber}).
              </p>
              <p className="text-xs text-[#475569] leading-relaxed">
                No stipend is provided (unpaid educational skill-development program). For refund or billing inquiries, contact{' '}
                <a
                  href={`mailto:${settings.companyEmail}`}
                  className="text-[#0F4C81] font-semibold underline"
                >
                  {settings.companyEmail}
                </a>
                .
              </p>
              {onOpenRewards && (
                <button
                  type="button"
                  onClick={onOpenRewards}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-[#D2E5F5] hover:border-[#0F4C81]/45 text-xs font-semibold text-[#0F4C81] cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>View Included Student Rewards</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Track-Specific FAQ */}
        <section className="py-14 sm:py-16 bg-[#F4F9FD] border-b border-[#DCE7F2]">
          <div className="max-w-5xl mx-auto px-5 sm:px-8">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-[#0F4C81] font-semibold mb-2">
              <HelpCircle className="w-4 h-4" />
              <span>Track Questions</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D1326] mb-8">
              Frequently Asked Questions — {track.shortName}
            </h2>
            <div className="space-y-4">
              {faqs.map((faq) => (
                <article
                  key={faq.question}
                  className="rounded-xl border border-[#DCE7F2] bg-white p-5 sm:p-6"
                >
                  <h3 className="font-display text-base font-bold text-[#0D1326] mb-2">
                    {faq.question}
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed">{faq.answer}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Related Tracks & Directory Link */}
        <section className="py-14 bg-white">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0D1326]">
                Related Internship Tracks
              </h2>
              <a
                href="/internships"
                onClick={(e) => handleNav(e, '/internships')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F4C81] hover:underline"
              >
                <span>Browse All {INTERNSHIP_TRACKS.length} Internship Tracks</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {relatedTracks.map((rel) => (
                <a
                  key={rel.slug}
                  href={rel.path}
                  onClick={(e) => handleNav(e, rel.path)}
                  className="group rounded-2xl border border-[#DCE7F2] hover:border-[#0F4C81]/50 bg-[#FDFCFE] p-6 transition-all hover:shadow-sm"
                >
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#0F4C81] font-semibold mb-2">
                    {rel.category}
                  </div>
                  <h3 className="font-display text-base font-bold text-[#0D1326] group-hover:text-[#0F4C81] mb-2">
                    {rel.domain}
                  </h3>
                  <p className="text-xs text-[#475569] leading-relaxed line-clamp-2 mb-3">
                    {rel.overview}
                  </p>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C81]">
                    View track syllabus
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>
      </main>

      <PublicFooter settings={settings} onNavigatePath={onNavigatePath} />
    </div>
  );
}
