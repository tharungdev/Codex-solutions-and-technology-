import {
  ArrowRight,
  Briefcase,
  Check,
  Code2,
  ExternalLink,
  Globe,
  Layers,
  Mail,
  ShoppingBag,
  Smartphone,
  Snowflake,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { RealisticSnowfall } from './RealisticSnowfall';
import { ScrollReveal } from './ScrollReveal';
import { SpotlightCard } from './SpotlightCard';

interface WinterSpecialCampaignProps {
  onSelectInquiry: (contextNote: string) => void;
}

const WINTER_PROMO_SERVICES = [
  {
    title: 'Professional Website Development',
    description:
      'Executive brand websites engineered for crisp visual authority, fast performance, and seamless responsiveness across desktop and mobile.',
    badge: 'Exclusive Winter Discounts',
    icon: Globe,
    spanClass: 'lg:col-span-4',
  },
  {
    title: 'Business Website Development',
    description:
      'Conversion-ready company websites structured to showcase your services, build client trust, and drive qualified inbound inquiries.',
    badge: 'Limited-Time Business Offers',
    icon: Briefcase,
    spanClass: 'lg:col-span-4',
  },
  {
    title: 'E-commerce Website Development',
    description:
      'Modern online storefronts crafted with effortless catalog browsing, streamlined checkout journeys, and scalable store management.',
    badge: 'Special Seasonal Offers',
    icon: ShoppingBag,
    spanClass: 'lg:col-span-4',
  },
  {
    title: 'Custom Web Application Development',
    description:
      'Tailored business portals, management platforms, and full-stack cloud web applications engineered around your exact operational workflows.',
    badge: 'Affordable Digital Solutions',
    icon: Code2,
    spanClass: 'lg:col-span-6',
  },
  {
    title: 'Android Mobile Application Development',
    description:
      'Reliable, high-performance Android applications crafted for intuitive touch ergonomics, smooth navigation, and secure cloud connectivity.',
    badge: 'Exclusive Winter Discounts',
    icon: Smartphone,
    spanClass: 'lg:col-span-6',
  },
  {
    title: 'Custom Mobile App Solutions',
    description:
      'End-to-end mobile product engineering from UI/UX architecture and backend API integration to deployment and ongoing feature growth.',
    badge: 'Special Seasonal Offers',
    icon: Layers,
    spanClass: 'lg:col-span-6',
  },
  {
    title: 'Website Maintenance and Technical Support',
    description:
      'Proactive security updates, speed optimization, technical troubleshooting, and reliable ongoing care to keep your platform running smoothly.',
    badge: 'Contact Us for Exclusive Offers',
    icon: Wrench,
    spanClass: 'lg:col-span-6',
  },
] as const;

const PROMO_HIGHLIGHT_PHRASES = [
  'Exclusive Winter Discounts',
  'Special Seasonal Offers',
  'Limited-Time Business Offers',
  'Affordable Digital Solutions',
  'Contact Us for Exclusive Offers',
] as const;

export function WinterSpecialCampaign({
  onSelectInquiry,
}: WinterSpecialCampaignProps) {
  return (
    <section
      id="winter-special-offer"
      aria-label="Winter Special Offer — Website and Mobile App Development Campaign"
      className="relative overflow-hidden bg-gradient-to-br from-[#040B1B] via-[#0A1F46] to-[#0E3170] text-white py-20 sm:py-24 border-y border-[#E5B94C]/30"
    >
      {/* Subtle Ambient Snowfall Layer */}
      <RealisticSnowfall density="rich" tone="dark-bg" className="opacity-75" />

      {/* Deep Royal Blue & Metallic Gold Ambient Studio Lighting */}
      <div
        className="pointer-events-none absolute -top-28 left-1/4 w-[34rem] h-[34rem] rounded-full bg-[#1D4ED8]/25 blur-[120px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-32 right-1/5 w-[32rem] h-[32rem] rounded-full bg-[#E5B94C]/18 blur-[120px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(229,185,76,0.75) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8">
        {/* Top Split Hero: Campaign Copy + Professional Laptop & Smartphone Mockups */}
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Campaign Headline & Promo Highlights */}
          <ScrollReveal className="lg:col-span-6">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#E5B94C]/55 bg-gradient-to-r from-[#E5B94C]/20 via-[#F5C451]/15 to-transparent px-4 py-1.5 shadow-[0_0_24px_rgba(229,185,76,0.22)] mb-5">
              <Sparkles className="w-3.5 h-3.5 text-[#FDE047] shrink-0" />
              <span className="text-[11px] font-mono font-bold uppercase tracking-[0.16em] text-[#FEF08A]">
                Exclusive Winter Discounts · Special Seasonal Offers
              </span>
            </div>

            <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] text-white [text-wrap:balance]">
              ❄️ WINTER SPECIAL OFFER
            </h2>

            <p className="mt-4 font-display text-xl sm:text-2xl font-bold leading-snug bg-gradient-to-r from-[#FEF08A] via-[#F5C451] to-[#E5B94C] bg-clip-text text-transparent [text-wrap:balance]">
              Exclusive Seasonal Discounts on Website &amp; Mobile App Development!
            </p>

            <p className="mt-4 text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl">
              Give your business a powerful digital presence with professional website and mobile application development from{' '}
              <strong className="text-white">CODEX SKILLS</strong>.
            </p>

            {/* Glowing Promotional Highlights */}
            <div className="mt-6 flex flex-wrap gap-2.5">
              {PROMO_HIGHLIGHT_PHRASES.map((phrase) => (
                <span
                  key={phrase}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5B94C]/35 bg-[#081736]/80 px-3 py-1.5 text-xs font-semibold text-[#FEF9C3] shadow-[0_0_16px_rgba(229,185,76,0.12)]"
                >
                  <Snowflake className="w-3 h-3 text-[#F5C451] shrink-0" />
                  <span>{phrase}</span>
                </span>
              ))}
            </div>

            {/* Prominent Call-to-Action Buttons */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  onSelectInquiry(
                    'Winter Special Offer — Free Consultation for Website & Mobile App Development'
                  )
                }
                className="codex-cta-sheen inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#E5B94C] via-[#F5C451] to-[#D4A12A] hover:brightness-105 text-[#06101F] text-sm font-extrabold shadow-[0_12px_32px_rgba(229,185,76,0.34)] transition-all hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
              >
                <span>Get a Free Consultation</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() =>
                  onSelectInquiry(
                    'Winter Special Offer — Request a Custom Quote for Website / Mobile Application Development'
                  )
                }
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#1E40AF] hover:brightness-110 border border-[#60A5FA]/45 text-white text-sm font-bold shadow-lg shadow-blue-950/40 transition-all hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
              >
                <span>Request a Custom Quote</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onSelectInquiry(
                    'Winter Special Offer — Contact CODEX SKILLS Team for Exclusive Seasonal Offers'
                  )
                }
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-white/25 bg-white/[0.06] hover:bg-white/[0.12] hover:border-[#F5C451]/60 text-white text-sm font-semibold transition-all hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
              >
                <span>Contact Our Team</span>
              </button>
            </div>
          </ScrollReveal>

          {/* Right Stage: Precision Laptop & Android Smartphone Mockups */}
          <ScrollReveal direction="up" delayMs={120} className="lg:col-span-6">
            <div className="relative mx-auto max-w-[560px] pt-3 pb-8 sm:pb-10">
              {/* Soft Metallic-Gold Halo behind Devices */}
              <div
                className="pointer-events-none absolute inset-6 rounded-full bg-gradient-to-tr from-[#1D4ED8]/35 via-[#38BDF8]/15 to-[#E5B94C]/30 blur-3xl"
                aria-hidden="true"
              />

              {/* Professional Laptop Mockup */}
              <div className="relative z-10 w-[92%] sm:w-[88%] rounded-t-2xl border-2 border-slate-500/50 bg-[#07142E] shadow-[0_28px_65px_rgba(2,8,23,0.72)] overflow-hidden">
                {/* Laptop Camera Bezel */}
                <div className="flex items-center justify-between px-4 py-2.5 bg-[#0A1B3D] border-b border-white/10">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#F5C451]/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#38BDF8]/75" />
                    <span className="w-2.5 h-2.5 rounded-full bg-white/30" />
                  </div>
                  <div className="px-3 py-0.5 rounded-md bg-white/[0.06] border border-white/10 text-[10px] font-mono text-slate-200 truncate">
                    codexskillsandtechnologies.in
                  </div>
                  <Snowflake className="w-3.5 h-3.5 text-[#F5C451]/80 shrink-0" />
                </div>

                {/* Laptop Screen Interior — Crisp CODEX SKILLS Agency Web UI */}
                <div className="p-4 sm:p-5 bg-gradient-to-br from-[#FFFFFF] via-[#F8FBFF] to-[#EEF5FF] text-[#0A1D3D]">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-md bg-gradient-to-br from-[#0A1F46] to-[#1D4ED8] text-[#F5C451] flex items-center justify-center font-display text-xs font-extrabold">
                        C
                      </span>
                      <span className="font-display text-xs font-extrabold tracking-tight text-[#0A1D3D]">
                        CODEX SKILLS
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[9px] font-semibold text-slate-500">
                      <span>Websites</span>
                      <span>Web Apps</span>
                      <span className="px-2 py-0.5 rounded bg-[#0A1F46] text-[#F5C451]">
                        Get Quote
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl bg-gradient-to-r from-[#061533] via-[#0E2E6B] to-[#1D4ED8] p-4 text-white relative overflow-hidden">
                    <div className="text-[9px] font-mono uppercase tracking-[0.14em] text-[#FEF08A] font-bold">
                      Winter Seasonal Campaign
                    </div>
                    <div className="mt-1 font-display text-sm sm:text-base font-extrabold leading-snug max-w-[230px]">
                      Modern Websites &amp; Custom Web Applications
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <span className="px-2.5 py-1 rounded-md bg-[#F5C451] text-[#06101F] text-[9px] font-extrabold">
                        Business &amp; E-Commerce
                      </span>
                      <span className="px-2.5 py-1 rounded-md bg-white/15 text-white text-[9px] font-semibold">
                        SEO &amp; Support
                      </span>
                    </div>
                  </div>

                  {/* Clean Feature Preview Row inside Laptop */}
                  <div className="mt-3.5 grid grid-cols-3 gap-2.5">
                    {[
                      { label: 'Corporate', sub: 'Fast & Responsive' },
                      { label: 'E-Commerce', sub: 'Smooth Checkout' },
                      { label: 'Cloud App', sub: 'Custom Workflows' },
                    ].map((tile) => (
                      <div
                        key={tile.label}
                        className="rounded-lg border border-slate-200 bg-white p-2.5 shadow-2xs"
                      >
                        <div className="w-5 h-1 rounded-full bg-gradient-to-r from-[#1D4ED8] to-[#E5B94C] mb-1.5" />
                        <div className="text-[10px] font-bold text-[#0A1D3D]">
                          {tile.label}
                        </div>
                        <div className="text-[9px] text-slate-500 leading-tight mt-0.5">
                          {tile.sub}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Metallic Laptop Base Lip */}
              <div className="relative z-10 w-[96%] sm:w-[92%] -ml-[2%] h-3.5 rounded-b-xl bg-gradient-to-b from-slate-300 via-slate-400 to-slate-600 shadow-lg flex items-center justify-center">
                <div className="w-16 h-1 rounded-full bg-slate-700/60" />
              </div>

              {/* Floating Android Smartphone Mockup (Overlapping Bottom-Right Cleanly) */}
              <div className="codex-float-slow relative sm:absolute sm:right-0 sm:bottom-0 z-20 mt-5 sm:mt-0 mx-auto sm:mx-0 w-[195px] sm:w-[196px] rounded-[28px] border-[3px] border-[#E5B94C]/75 bg-[#06122A] p-2 shadow-[0_24px_55px_rgba(2,8,23,0.85)]">
                {/* Speaker Notch */}
                <div className="mx-auto w-14 h-1.5 rounded-full bg-white/20 mb-2" />

                {/* Smartphone Screen */}
                <div className="rounded-[20px] bg-white overflow-hidden text-[#0A1D3D]">
                  <div className="bg-gradient-to-br from-[#0A1F46] via-[#123882] to-[#1D4ED8] p-3 text-white">
                    <div className="flex items-center justify-between text-[8px] font-mono text-[#FEF08A]">
                      <span>ANDROID APP</span>
                      <Smartphone className="w-3 h-3 text-[#F5C451]" />
                    </div>
                    <div className="mt-1 font-display text-xs font-extrabold leading-tight">
                      Custom Mobile App Solutions
                    </div>
                    <div className="mt-2 inline-block px-2 py-0.5 rounded bg-[#F5C451] text-[#06101F] text-[8px] font-extrabold">
                      Special Seasonal Offer
                    </div>
                  </div>

                  <div className="p-2.5 space-y-2 bg-[#F8FBFF]">
                    {[
                      'Native Android Experience',
                      'Real-Time Cloud Sync',
                      'Dedicated App Support',
                    ].map((row) => (
                      <div
                        key={row}
                        className="flex items-center gap-2 rounded-lg bg-white border border-slate-200/90 px-2 py-1.5"
                      >
                        <span className="w-4 h-4 rounded-full bg-[#EEF5FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                          <Check className="w-2.5 h-2.5" />
                        </span>
                        <span className="text-[9.5px] font-semibold text-[#0A1D3D] leading-tight">
                          {row}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>

        {/* Modern Promoted Service Cards Grid (All 7 Services) */}
        <div className="mt-14 sm:mt-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#F5C451] font-bold mb-1.5">
                Limited-Time Business Offers
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Website &amp; Mobile App Services Included
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 max-w-md">
              Select any solution below to request your personalized seasonal offer directly from our engineering team.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-12 gap-4 sm:gap-5">
            {WINTER_PROMO_SERVICES.map((service, idx) => {
              const Icon = service.icon;
              return (
                <ScrollReveal
                  key={service.title}
                  delayMs={(idx % 4) * 65}
                  className={service.spanClass}
                >
                  <SpotlightCard
                    spotlightColor="rgba(245, 196, 81, 0.2)"
                    className="group h-full rounded-2xl border border-[#E5B94C]/25 bg-white/[0.06] backdrop-blur-md hover:border-[#F5C451]/70 hover:bg-white/[0.1] hover:-translate-y-1 shadow-[0_14px_34px_rgba(2,8,23,0.32)] transition-all duration-200 p-6"
                  >
                    <article className="h-full flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between gap-3 mb-4">
                          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#1D4ED8]/45 to-[#0A1F46] border border-[#E5B94C]/40 text-[#F5C451] flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                            <Icon className="w-5 h-5" />
                          </div>
                          <span className="text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[#FEF08A] bg-[#E5B94C]/15 border border-[#E5B94C]/35 rounded-md px-2.5 py-1">
                            {service.badge}
                          </span>
                        </div>

                        <h4 className="font-display text-lg font-bold text-white group-hover:text-[#FEF08A] transition-colors mb-2">
                          {service.title}
                        </h4>
                        <p className="text-sm text-slate-200/90 leading-relaxed mb-5">
                          {service.description}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onSelectInquiry(
                            `Winter Special Offer Inquiry — ${service.title}`
                          )
                        }
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#F5C451] hover:text-[#FEF08A] transition-colors cursor-pointer self-start"
                      >
                        <span>Contact Us for Exclusive Offers</span>
                        <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                      </button>
                    </article>
                  </SpotlightCard>
                </ScrollReveal>
              );
            })}
          </div>
        </div>

        {/* Bottom Corporate Banner & Exact Company Contact Details (No Phone Number) */}
        <ScrollReveal delayMs={80}>
          <div className="mt-10 rounded-2xl border border-[#E5B94C]/35 bg-gradient-to-r from-[#071530]/95 via-[#0B2352]/95 to-[#071530]/95 p-6 sm:p-8 shadow-[0_20px_50px_rgba(2,8,23,0.45)]">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div>
                <div className="text-xs font-mono font-bold uppercase tracking-[0.16em] text-[#F5C451] mb-1.5">
                  Affordable Digital Solutions · Contact Us for Exclusive Offers
                </div>
                <div className="font-display text-lg sm:text-xl font-extrabold text-white tracking-tight">
                  CODEX SKILLS – SOLUTIONS AND TECHNOLOGIES
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-200">
                  <a
                    href="https://codexskillsandtechnologies.in/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#BAE6FD] hover:text-white transition-colors"
                  >
                    <Globe className="w-4 h-4 text-[#F5C451] shrink-0" />
                    <span>https://codexskillsandtechnologies.in/</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-75 shrink-0" />
                  </a>
                  <a
                    href="mailto:info@codexskillsandtechnologies.in"
                    className="inline-flex items-center gap-1.5 text-[#BAE6FD] hover:text-white transition-colors"
                  >
                    <Mail className="w-4 h-4 text-[#F5C451] shrink-0" />
                    <span>info@codexskillsandtechnologies.in</span>
                  </a>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onSelectInquiry(
                      'Winter Special Offer — Request a Custom Quote'
                    )
                  }
                  className="codex-cta-sheen inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#E5B94C] to-[#D4A12A] hover:brightness-105 text-[#06101F] text-xs sm:text-sm font-extrabold transition-all cursor-pointer whitespace-nowrap"
                >
                  <span>Request a Custom Quote</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onSelectInquiry(
                      'Winter Special Offer — Contact Our Team for Exclusive Offers'
                    )
                  }
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/25 bg-white/[0.06] hover:bg-white/[0.12] text-white text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap"
                >
                  <span>Contact Our Team</span>
                </button>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
