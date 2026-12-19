import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  Bot,
  Check,
  Code2,
  Cpu,
  Globe,
  Layers,
  ShieldCheck,
  Smartphone,
  Workflow,
} from 'lucide-react';
import { RealisticSnowfall } from './RealisticSnowfall';
import { ScrollReveal } from './ScrollReveal';

interface FlagshipShowcaseSectionProps {
  onRequestConsultation: () => void;
  onExploreInternships: () => void;
}

interface CapabilityPillar {
  id: 'fullstack' | 'ai' | 'mobile' | 'academy';
  number: string;
  label: string;
  title: string;
  summary: string;
  outcomes: string[];
  ctaLabel: string;
  ctaTarget: 'contact' | 'academy';
}

const CAPABILITY_PILLARS: CapabilityPillar[] = [
  {
    id: 'fullstack',
    number: '01',
    label: 'Web & Cloud Architecture',
    title: 'Production-Ready Full-Stack Platforms',
    summary:
      'We architect fast React, TypeScript, and serverless edge applications designed for clean SEO crawlability, instant global response, and long-term maintainability.',
    outcomes: [
      'Edge-accelerated web apps & business portals',
      'Role-based cloud security rules & audit logs',
      'Integrated payment gateways & automated PDFs',
    ],
    ctaLabel: 'Start a Web Project',
    ctaTarget: 'contact',
  },
  {
    id: 'ai',
    number: '02',
    label: 'AI & Process Automation',
    title: 'Practical AI Workflows That Save Hours',
    summary:
      'Replace repetitive manual handoffs with reliable automated pipelines — from smart intake routing and document verification to secure server-proxied AI tools.',
    outcomes: [
      'Automated onboarding & verification pipelines',
      'Server-side AI integration without exposed keys',
      'Real-time operational triggers & notifications',
    ],
    ctaLabel: 'Automate Your Workflow',
    ctaTarget: 'contact',
  },
  {
    id: 'mobile',
    number: '03',
    label: 'Mobile & Product UI/UX',
    title: 'Responsive Cross-Device Experiences',
    summary:
      'Interfaces crafted first for clarity, touch ergonomics, and speed — ensuring every customer action feels effortless across desktop, tablet, and mobile screens.',
    outcomes: [
      'Mobile-first responsive layouts & PWA ergonomics',
      'Accessible typography & crisp component systems',
      'Unified API state across web and mobile views',
    ],
    ctaLabel: 'Design Your Product',
    ctaTarget: 'contact',
  },
  {
    id: 'academy',
    number: '04',
    label: 'IT Training & Virtual Internships',
    title: 'End-to-End Student Talent Pipeline',
    summary:
      'Our MSME-registered virtual internship portal guides students through real-world software builds, fast link verification, and QR-verifiable completion credentials.',
    outcomes: [
      'Instant official Offer Letter PDF on free signup',
      'Guided project tracks across modern tech stacks',
      'QR-verified A4 Certificate & Letter of Recommendation',
    ],
    ctaLabel: 'Explore Internship Tracks',
    ctaTarget: 'academy',
  },
];

function FullStackBlueprintStage() {
  const nodes = [
    { icon: Globe, title: 'React + Vite UI', sub: 'Semantic SEO & Responsive' },
    { icon: Cpu, title: 'Edge API Layer', sub: 'Cloudflare Workers & Auth' },
    { icon: Layers, title: 'Cloud Firestore', sub: 'Scoped Role Security' },
    { icon: ShieldCheck, title: 'Verified Delivery', sub: 'Payments, PDF & QR' },
  ];

  return (
    <div className="codex-stage-enter relative flex flex-col justify-between h-full gap-6">
      <div className="flex items-center justify-between text-xs text-sky-200/85 border-b border-white/10 pb-3">
        <span className="font-semibold text-white">Architecture Blueprint</span>
        <span>End-to-End Delivery Flow</span>
      </div>

      <div className="relative py-2">
        {/* Animated flow rail behind desktop 2x2 architecture grid */}
        <svg
          className="pointer-events-none hidden sm:block absolute inset-0 h-full w-full"
          viewBox="0 0 500 220"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M 125 60 H 375 C 405 60 405 160 375 160 H 125"
            stroke="rgba(186,230,253,0.18)"
            strokeWidth="2"
          />
          <path
            d="M 125 60 H 375 C 405 60 405 160 375 160 H 125"
            stroke="url(#codexBlueBeam)"
            strokeWidth="2.5"
            strokeDasharray="16 48"
            className="codex-beam-slide"
          />
          <defs>
            <linearGradient id="codexBlueBeam" x1="0" y1="0" x2="500" y2="220" gradientUnits="userSpaceOnUse">
              <stop stopColor="#38BDF8" />
              <stop offset="1" stopColor="#F5C451" />
            </linearGradient>
          </defs>
        </svg>

        <div className="relative z-10 grid sm:grid-cols-2 gap-4">
          {nodes.map((node, idx) => {
            const Icon = node.icon;
            return (
              <div
                key={node.title}
                style={{ animationDelay: `${idx * 0.45}s` }}
                className="codex-float-slow rounded-xl border border-sky-200/20 bg-[#0A1C36]/90 backdrop-blur-md p-4 flex items-center gap-3.5 shadow-[0_12px_28px_rgba(3,9,22,0.45)]"
              >
                <div className="w-10 h-10 rounded-lg bg-[#0F4C81]/70 border border-sky-300/35 text-sky-200 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">
                    {node.title}
                  </div>
                  <div className="text-xs text-sky-200/80 truncate">
                    {node.sub}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <span>TypeScript · React · Cloudflare Workers · Cloud Firestore</span>
        <span className="text-[#F5C451] font-semibold">Built for Scale</span>
      </div>
    </div>
  );
}

function AiPipelineStage() {
  const steps = [
    {
      step: '01',
      title: 'Structured Client Intake',
      detail: 'Validated form data, webhook events, or customer queries',
    },
    {
      step: '02',
      title: 'Server-Proxied Intelligence',
      detail: 'Secure business logic, classification, and smart summarization',
    },
    {
      step: '03',
      title: 'Automated Execution',
      detail: 'Instant PDF generation, CRM updates, and verified notifications',
    },
  ];

  return (
    <div className="codex-stage-enter flex flex-col justify-between h-full gap-5">
      <div className="flex items-center justify-between text-xs text-sky-200/85 border-b border-white/10 pb-3">
        <span className="font-semibold text-white">Intelligent Automation Flow</span>
        <span>Zero Manual Bottlenecks</span>
      </div>

      <div className="space-y-3.5 my-auto">
        {steps.map((item, idx) => (
          <div key={item.step} className="relative flex items-start gap-4">
            <div className="flex flex-col items-center shrink-0">
              <div className="w-9 h-9 rounded-lg border border-sky-300/40 bg-[#0F4C81]/65 text-[#F5C451] font-mono text-xs font-bold flex items-center justify-center tabular-nums">
                {item.step}
              </div>
              {idx < steps.length - 1 && (
                <div className="w-px h-7 bg-gradient-to-b from-sky-300/60 to-transparent mt-1" />
              )}
            </div>
            <div className="flex-1 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-bold text-white">{item.title}</div>
                <Workflow className="w-4 h-4 text-sky-300/80 shrink-0" />
              </div>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                {item.detail}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <span>Reliable Pipelines · Zero Exposed Secrets</span>
        <span className="text-[#F5C451] font-semibold">Hands-Free Operations</span>
      </div>
    </div>
  );
}

function MobileUiStage() {
  return (
    <div className="codex-stage-enter flex flex-col justify-between h-full gap-5">
      <div className="flex items-center justify-between text-xs text-sky-200/85 border-b border-white/10 pb-3">
        <span className="font-semibold text-white">Multi-Device Responsive Sync</span>
        <span>Desktop · Tablet · Mobile</span>
      </div>

      <div className="relative flex items-end justify-center gap-4 py-3 my-auto">
        {/* Desktop wireframe */}
        <div className="w-full max-w-[290px] rounded-xl border border-sky-200/20 bg-[#0A1C36]/90 p-3.5 shadow-xl">
          <div className="flex items-center gap-1.5 mb-3 pb-2 border-b border-white/10">
            <span className="w-2 h-2 rounded-full bg-sky-300/60" />
            <span className="w-2 h-2 rounded-full bg-amber-300/60" />
            <span className="w-2 h-2 rounded-full bg-white/30" />
            <span className="ml-2 text-[10px] font-mono text-sky-200/75 truncate">
              codex-workspace
            </span>
          </div>
          <div className="space-y-2.5">
            <div className="h-3 w-3/4 rounded bg-sky-200/25" />
            <div className="grid grid-cols-2 gap-2">
              <div className="h-14 rounded-lg border border-sky-300/25 bg-[#0F4C81]/35 p-2 flex flex-col justify-between">
                <Code2 className="w-3.5 h-3.5 text-sky-200" />
                <div className="h-2 w-2/3 rounded bg-white/35" />
              </div>
              <div className="h-14 rounded-lg border border-amber-300/25 bg-amber-400/10 p-2 flex flex-col justify-between">
                <Bot className="w-3.5 h-3.5 text-[#F5C451]" />
                <div className="h-2 w-3/4 rounded bg-amber-200/40" />
              </div>
            </div>
            <div className="h-2.5 w-full rounded bg-white/12" />
            <div className="h-2.5 w-5/6 rounded bg-white/10" />
          </div>
        </div>

        {/* Floating Mobile companion wireframe */}
        <div className="codex-float-slow w-[112px] shrink-0 rounded-2xl border border-sky-300/40 bg-[#061326] p-2.5 shadow-[0_16px_38px_rgba(2,132,199,0.3)]">
          <div className="mx-auto w-8 h-1 rounded-full bg-white/25 mb-2.5" />
          <div className="space-y-2">
            <div className="h-11 rounded-lg bg-gradient-to-br from-[#0284C7]/60 to-[#0F4C81]/80 p-2 flex items-end">
              <Smartphone className="w-3.5 h-3.5 text-white" />
            </div>
            <div className="h-2 w-4/5 rounded bg-sky-200/35" />
            <div className="h-2 w-2/3 rounded bg-white/20" />
            <div className="h-6 w-full rounded-md bg-[#F5C451]/25 border border-[#F5C451]/45" />
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <span>44px Touch Ergonomics · Fluid Layouts</span>
        <span className="text-[#F5C451] font-semibold">Zero Overflow</span>
      </div>
    </div>
  );
}

function AcademyCredentialStage() {
  const milestones = [
    { label: 'Free Enrollment', detail: 'Zero upfront fee across 8 tracks' },
    { label: 'Instant Offer Letter', detail: 'Branded PDF ready immediately' },
    { label: 'Project Link Review', detail: 'Verified in 1–2 minutes' },
    { label: 'QR Certificate + LOR', detail: 'Publicly verifiable credential ID' },
  ];

  return (
    <div className="codex-stage-enter flex flex-col justify-between h-full gap-5">
      <div className="flex items-center justify-between text-xs text-sky-200/85 border-b border-white/10 pb-3">
        <span className="font-semibold text-white">Verified Credential Journey</span>
        <span>MSME &amp; StartupTN Recognized</span>
      </div>

      <div className="grid sm:grid-cols-2 gap-3 my-auto">
        {milestones.map((m, idx) => (
          <div
            key={m.label}
            className="rounded-xl border border-sky-200/20 bg-white/[0.04] p-3.5 flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-bold text-[#F5C451] tabular-nums">
                STEP 0{idx + 1}
              </span>
              <Award className="w-4 h-4 text-sky-300" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">{m.label}</div>
              <div className="text-xs text-slate-300 mt-0.5">{m.detail}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <span>30-Day Virtual Cohort · Self-Paced</span>
        <span className="text-[#F5C451] font-semibold">Free Registration · Self-Paced</span>
      </div>
    </div>
  );
}

export function FlagshipShowcaseSection({
  onRequestConsultation,
  onExploreInternships,
}: FlagshipShowcaseSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % CAPABILITY_PILLARS.length);
    }, 6500);

    return () => window.clearInterval(timer);
  }, [paused]);

  const active = CAPABILITY_PILLARS[activeIndex];

  return (
    <section
      aria-labelledby="flagship-showcase-heading"
      className="py-16 sm:py-20 bg-white"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <ScrollReveal>
          <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className="relative overflow-hidden rounded-3xl border border-sky-200/25 bg-[radial-gradient(circle_at_12%_0%,rgba(56,189,248,0.18),transparent_42%),radial-gradient(circle_at_90%_100%,rgba(245,196,81,0.12),transparent_45%),linear-gradient(145deg,#06101F_0%,#0A1D37_55%,#0E2A47_100%)] text-white shadow-[0_26px_70px_rgba(6,16,31,0.22)]"
          >
            <RealisticSnowfall density="rich" className="z-0 opacity-75" />

            <div className="relative z-10 p-6 sm:p-10 lg:p-12">
              <div className="max-w-2xl mb-8 sm:mb-10">
                <p className="text-xs font-mono uppercase tracking-[0.2em] text-sky-300 font-semibold mb-2">
                  How Codex Engineers Outcomes
                </p>
                <h2
                  id="flagship-showcase-heading"
                  className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-[1.12] [text-wrap:balance]"
                >
                  Interactive look inside our software &amp; training delivery
                </h2>
              </div>

              <div className="grid lg:grid-cols-12 gap-8 items-stretch">
                {/* Left Interactive Pillar Selector */}
                <div className="lg:col-span-5 flex flex-col gap-2.5">
                  {CAPABILITY_PILLARS.map((pillar, idx) => {
                    const isSelected = idx === activeIndex;
                    return (
                      <button
                        key={pillar.id}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        className={`relative text-left rounded-2xl p-4 sm:p-5 border transition-all duration-200 cursor-pointer overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 ${
                          isSelected
                            ? 'border-sky-300/45 bg-white/[0.08] shadow-lg shadow-sky-950/35'
                            : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-baseline gap-3">
                          <span
                            className={`font-mono text-xs font-bold tabular-nums ${
                              isSelected ? 'text-[#F5C451]' : 'text-sky-300/70'
                            }`}
                          >
                            {pillar.number}.
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-[11px] font-medium text-sky-200/80">
                              {pillar.label}
                            </div>
                            <div
                              className={`font-display text-sm sm:text-base font-bold mt-0.5 ${
                                isSelected ? 'text-white' : 'text-slate-200'
                              }`}
                            >
                              {pillar.title}
                            </div>
                          </div>
                        </div>

                        {isSelected && (
                          <div className="mt-3 pl-7 space-y-3">
                            <p className="text-xs sm:text-[13px] text-slate-300 leading-relaxed">
                              {pillar.summary}
                            </p>
                            <ul className="space-y-1.5 text-xs text-sky-100/95">
                              {pillar.outcomes.map((outcome) => (
                                <li
                                  key={outcome}
                                  className="flex items-start gap-2"
                                >
                                  <Check className="w-3.5 h-3.5 text-[#F5C451] shrink-0 mt-0.5" />
                                  <span>{outcome}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Animated auto-advance hairline progress bar */}
                        {isSelected && !paused && (
                          <div
                            key={`progress-${activeIndex}`}
                            className="codex-tab-progress-bar absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[#38BDF8] to-[#F5C451]"
                            aria-hidden="true"
                          />
                        )}
                        {isSelected && paused && (
                          <div
                            className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[#38BDF8] to-[#F5C451]"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Right Live Animated Stage */}
                <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-sky-200/20 bg-[#050E1E]/85 backdrop-blur-md p-6 sm:p-8 min-h-[360px]">
                  <div className="flex-1">
                    {active.id === 'fullstack' && <FullStackBlueprintStage />}
                    {active.id === 'ai' && <AiPipelineStage />}
                    {active.id === 'mobile' && <MobileUiStage />}
                    {active.id === 'academy' && <AcademyCredentialStage />}
                  </div>

                  <div className="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
                    <div className="text-xs text-slate-300">
                      Ready to see how this applies to your goals?
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        active.ctaTarget === 'academy'
                          ? onExploreInternships()
                          : onRequestConsultation()
                      }
                      className="codex-cta-sheen min-h-[42px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0F4C81] hover:brightness-110 text-white text-xs sm:text-sm font-bold transition-all cursor-pointer border border-sky-300/25 whitespace-nowrap"
                    >
                      <span>{active.ctaLabel}</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
