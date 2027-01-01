import { useState } from 'react';
import {
  ArrowRight,
  Award,
  Gift,
  LogIn,
  PartyPopper,
  Sparkles,
} from 'lucide-react';
import { NewYearFireworksCanvas } from './NewYearFireworksCanvas';
import { useNewYearThemeActive } from '../utils/newYearSchedule';

interface NewYearCelebrationBannerProps {
  certificateFeeInr: number;
  variant?: 'full' | 'compact' | 'portal';
  onStartRegistration?: () => void;
  onOpenLogin?: () => void;
  onOpenCertificateTab?: () => void;
}

export function NewYearCelebrationBanner({
  certificateFeeInr,
  variant = 'full',
  onStartRegistration,
  onOpenLogin,
  onOpenCertificateTab,
}: NewYearCelebrationBannerProps) {
  const newYearThemeActive = useNewYearThemeActive();
  const [burstActive, setBurstActive] = useState(variant === 'full');

  if (!newYearThemeActive) return null;

  if (variant === 'portal') {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-[#22D3EE]/35 bg-[radial-gradient(circle_at_12%_15%,rgba(34,211,238,0.18),transparent_42%),radial-gradient(circle_at_90%_85%,rgba(245,196,81,0.18),transparent_44%),linear-gradient(135deg,#040B1D_0%,#0B1D3F_55%,#081C38_100%)] text-white p-5 sm:p-6 shadow-md">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-[0.16em] text-[#67E8F9] font-semibold">
              <PartyPopper className="w-3.5 h-3.5 text-[#F5C451] shrink-0" />
              <span>Happy New Year 2027 · Special Offer</span>
            </div>
            <h3 className="codex-ny-gold-text font-display text-lg sm:text-xl font-extrabold tracking-tight leading-snug">
              New Year. New Skills. New Opportunities.
            </h3>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              Let&apos;s make 2027 the year you achieve your dreams! Your internship
              is <strong className="text-white">100% free</strong> — upon completing
              all required tasks, the optional QR-verified Completion Certificate
              &amp; LOR can be unlocked via Razorpay for{' '}
              <strong className="text-[#F5C451] tabular-nums">
                ₹{certificateFeeInr}
              </strong>
              .
            </p>
          </div>
          {onOpenCertificateTab && (
            <button
              type="button"
              onClick={onOpenCertificateTab}
              className="self-start lg:self-center inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#F5C451] to-[#FDE68A] hover:brightness-105 text-[#040B1D] text-xs sm:text-sm font-extrabold transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Award className="w-4 h-4 shrink-0" />
              <span>View Certificate Offer</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <section
        aria-label="New Year 2027 Special Offer"
        className="bg-white py-5 sm:py-6 border-b border-[#E2E8F0]"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="relative overflow-hidden rounded-2xl border border-[#22D3EE]/35 bg-[radial-gradient(circle_at_10%_10%,rgba(34,211,238,0.2),transparent_42%),radial-gradient(circle_at_92%_85%,rgba(245,196,81,0.2),transparent_44%),linear-gradient(135deg,#040B1D_0%,#0B1D3F_55%,#081C38_100%)] text-white px-5 py-5 sm:px-7 sm:py-6 shadow-lg">
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.16em] text-[#67E8F9] font-semibold">
                    <Gift className="w-3.5 h-3.5 text-[#F5C451] shrink-0" />
                    New Year Mega Offer 2027
                  </span>
                  <span className="codex-ny-badge inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-[#F5C451] to-[#22D3EE] text-[#040B1D] text-[10px] font-extrabold uppercase tracking-wider">
                    <Sparkles className="w-2.5 h-2.5" />
                    2027 Special
                  </span>
                </div>
                <h2 className="font-display text-lg sm:text-xl font-extrabold text-white tracking-tight">
                  🎉 Happy New Year 2027! — Optional Certificate:{' '}
                  <span className="codex-ny-price-glow text-[#F5C451] tabular-nums">
                    ₹{certificateFeeInr}
                  </span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  New Year. New Skills. New Opportunities. Registration is 100%
                  free; the QR-verified completion certificate is optional and
                  payable via Razorpay after task approval.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                {onStartRegistration && (
                  <button
                    type="button"
                    onClick={onStartRegistration}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#F5C451] to-[#FDE68A] hover:brightness-105 text-[#040B1D] text-xs sm:text-sm font-extrabold transition-all cursor-pointer whitespace-nowrap"
                  >
                    <span>Register Free Now</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                )}
                {onOpenLogin && (
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#22D3EE]/50 bg-white/[0.08] hover:bg-white/[0.15] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <LogIn className="w-3.5 h-3.5 text-[#67E8F9] shrink-0" />
                    <span>Student Portal Login</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Full Homepage Celebration Banner
  return (
    <section
      aria-labelledby="codex-ny2027-banner-heading"
      className="relative overflow-hidden bg-[radial-gradient(circle_at_12%_18%,rgba(34,211,238,0.22),transparent_42%),radial-gradient(circle_at_88%_12%,rgba(245,196,81,0.2),transparent_44%),linear-gradient(145deg,#03091A_0%,#091936_52%,#06203E_100%)] text-white border-b border-[#22D3EE]/25"
    >
      <NewYearFireworksCanvas
        active={burstActive}
        mode="absolute"
        density="subtle"
        durationMs={6500}
        onComplete={() => setBurstActive(false)}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
        <div className="grid lg:grid-cols-12 gap-8 items-center">
          {/* Left: Official New Year 2027 Greeting */}
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-[#67E8F9] font-semibold">
              <PartyPopper className="w-4 h-4 text-[#F5C451] shrink-0" />
              <span>New Year Celebration · 2027</span>
            </div>

            <h2
              id="codex-ny2027-banner-heading"
              className="codex-ny-gold-text font-display text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-[1.1] [text-wrap:balance]"
            >
              🎉 Happy New Year 2027! 🎉
            </h2>

            <div className="space-y-2 text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
              <p>
                Codex Solutions and Technologies wishes you a year filled with
                success, innovation and endless opportunities.
              </p>
              <p className="font-semibold text-[#67E8F9]">
                New Year. New Skills. New Opportunities.
              </p>
              <p className="text-slate-300">
                Let&apos;s make 2027 the year you achieve your dreams!
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              {onStartRegistration && (
                <button
                  type="button"
                  onClick={onStartRegistration}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#F5C451] via-[#FDE68A] to-[#F5C451] hover:brightness-105 text-[#040B1D] text-sm font-extrabold shadow-[0_10px_28px_rgba(245,196,81,0.34)] transition-all cursor-pointer whitespace-nowrap"
                >
                  <span>Register Free Now</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              )}
              {onOpenLogin && (
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border border-[#22D3EE]/50 bg-white/[0.08] hover:bg-white/[0.15] backdrop-blur-md text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <LogIn className="w-4 h-4 text-[#67E8F9] shrink-0" />
                  <span>Student Portal Login</span>
                </button>
              )}
            </div>
          </div>

          {/* Right: New Year Mega Offer 2027 Pricing Showcase (Honest ₹100) */}
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl p-[1.5px] bg-gradient-to-br from-[#F5C451] via-[#22D3EE]/80 to-[#D4A024] shadow-[0_22px_60px_rgba(3,10,24,0.55)]">
              <div className="rounded-[22.5px] bg-[#06122B]/95 backdrop-blur-md p-6 sm:p-7 text-center">
                <div className="flex flex-wrap items-center justify-center gap-2 mb-3">
                  <Gift className="w-4 h-4 text-[#F5C451] shrink-0" />
                  <span className="font-display text-xs sm:text-sm font-extrabold uppercase tracking-[0.1em] text-white">
                    New Year Mega Offer 2027
                  </span>
                </div>

                <span className="codex-ny-badge inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-[#F5C451] to-[#22D3EE] text-[#040B1D] text-[11px] font-extrabold uppercase tracking-wider mb-4">
                  <Sparkles className="w-3 h-3" />
                  Special Offer
                </span>

                <div className="text-sm font-semibold text-cyan-100 flex items-center justify-center gap-1.5">
                  <Award className="w-4 h-4 text-[#22D3EE] shrink-0" />
                  <span>Internship Completion Certificate</span>
                </div>

                <div className="mt-4">
                  <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-cyan-200/80">
                    Special Price
                  </div>
                  <div className="codex-ny-price-glow font-display text-6xl font-black text-[#F5C451] tracking-tight tabular-nums leading-none mt-1.5">
                    ₹{certificateFeeInr}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-white/10 text-xs text-slate-300 leading-relaxed space-y-1">
                  <p className="text-white font-semibold">
                    100% Free Internship Registration &amp; Offer Letter
                  </p>
                  <p>
                    Optional certificate — payable securely via Razorpay only
                    after all required modules are approved.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
