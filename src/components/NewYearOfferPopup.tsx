import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  Gift,
  LogIn,
  PartyPopper,
  Sparkles,
  X,
} from 'lucide-react';
import { NewYearFireworksCanvas } from './NewYearFireworksCanvas';
import { useNewYearThemeActive } from '../utils/newYearSchedule';

interface NewYearOfferPopupProps {
  open: boolean;
  certificateFeeInr: number;
  onClose: () => void;
  onStartRegistration: () => void;
  onOpenLogin: () => void;
}

export function NewYearOfferPopup({
  open,
  certificateFeeInr,
  onClose,
  onStartRegistration,
  onOpenLogin,
}: NewYearOfferPopupProps) {
  const newYearThemeActive = useNewYearThemeActive();
  const [burstActive, setBurstActive] = useState(false);

  useEffect(() => {
    if (!newYearThemeActive && open) {
      setBurstActive(false);
      onClose();
      return;
    }
    if (!open || !newYearThemeActive) {
      setBurstActive(false);
      return;
    }
    setBurstActive(true);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, newYearThemeActive, onClose]);

  if (!open || !newYearThemeActive) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto bg-[#030A18]/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="codex-ny2027-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="codex-modal-enter relative w-full max-w-[540px] rounded-3xl p-[1.5px] bg-gradient-to-br from-[#F5C451] via-[#22D3EE] to-[#D4A024] shadow-[0_28px_90px_rgba(3,10,24,0.78)] my-auto">
        <div className="relative overflow-hidden rounded-[22.5px] bg-[radial-gradient(circle_at_15%_10%,rgba(34,211,238,0.22),transparent_44%),radial-gradient(circle_at_88%_15%,rgba(245,196,81,0.22),transparent_42%),linear-gradient(155deg,#040B1D_0%,#0B1D3F_54%,#071630_100%)] text-white px-5 py-6 sm:px-8 sm:py-8">
          {/* Lightweight auto-stopping fireworks inside modal */}
          <NewYearFireworksCanvas
            active={burstActive}
            mode="absolute"
            density="subtle"
            durationMs={6200}
            onComplete={() => setBurstActive(false)}
          />

          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close New Year 2027 offer popup"
            className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="relative z-10 text-center space-y-4">
            {/* Festive Greeting Kicker */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#22D3EE]/45 bg-[#22D3EE]/12 text-[11px] font-mono uppercase tracking-[0.16em] text-[#67E8F9] font-semibold">
              <PartyPopper className="w-3.5 h-3.5 text-[#F5C451] shrink-0" />
              <span>Codex Solutions &amp; Technologies · 2027</span>
            </div>

            <h2
              id="codex-ny2027-modal-title"
              className="codex-ny-gold-text font-display text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight [text-wrap:balance]"
            >
              🎉 Happy New Year 2027! 🎉
            </h2>

            <div className="space-y-1.5 text-xs sm:text-sm text-slate-200 leading-relaxed max-w-md mx-auto">
              <p>
                Codex Solutions and Technologies wishes you a year filled with
                success, innovation and endless opportunities.
              </p>
              <p className="font-semibold text-[#67E8F9] tracking-wide">
                New Year. New Skills. New Opportunities.
              </p>
              <p className="text-slate-300">
                Let&apos;s make 2027 the year you achieve your dreams!
              </p>
            </div>

            {/* Honest New Year Mega Offer 2027 Card */}
            <div className="relative overflow-hidden rounded-2xl border border-[#F5C451]/45 bg-[#06122B]/80 backdrop-blur-md px-4 py-5 sm:px-6">
              <div className="flex flex-wrap items-center justify-center gap-2 mb-2">
                <Gift className="w-4 h-4 text-[#F5C451] shrink-0" />
                <span className="font-display text-xs sm:text-sm font-extrabold tracking-[0.08em] text-white uppercase">
                  New Year Mega Offer 2027
                </span>
                <span className="codex-ny-badge inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#F5C451] to-[#22D3EE] text-[#040B1D] text-[10px] font-extrabold uppercase tracking-wider">
                  <Sparkles className="w-2.5 h-2.5" />
                  Special Offer
                </span>
              </div>

              <div className="text-xs sm:text-sm text-slate-200 font-medium flex items-center justify-center gap-1.5">
                <Award className="w-4 h-4 text-[#67E8F9] shrink-0" />
                <span>Internship Completion Certificate</span>
              </div>

              <div className="mt-3 flex flex-col items-center">
                <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-cyan-200/85">
                  Special Price
                </span>
                <span className="codex-ny-price-glow font-display text-5xl sm:text-6xl font-black tracking-tight text-[#F5C451] tabular-nums leading-none mt-1">
                  ₹{certificateFeeInr}
                </span>
                <p className="mt-2.5 text-[11px] sm:text-xs text-slate-300 leading-relaxed max-w-sm">
                  Internship registration is{' '}
                  <strong className="text-white">100% free</strong>. The QR-verified
                  certificate is <strong className="text-white">completely optional</strong>{' '}
                  and payable via Razorpay only after completing all required tasks.
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartRegistration();
                }}
                className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#F5C451] via-[#FDE68A] to-[#F5C451] hover:brightness-105 text-[#040B1D] text-sm font-extrabold shadow-[0_10px_28px_rgba(245,196,81,0.34)] transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDE68A]"
              >
                <span>Register Free Now</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLogin();
                }}
                className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-[#22D3EE]/50 bg-white/[0.08] hover:bg-white/[0.15] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
              >
                <LogIn className="w-4 h-4 text-[#67E8F9] shrink-0" />
                <span>Student Portal Login</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
