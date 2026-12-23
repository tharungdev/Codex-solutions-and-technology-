import { useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Snowflake, X } from 'lucide-react';

export type SnowThrowPhase = 'idle' | 'throwing' | 'splat' | 'popup';

interface SnowThrowOfferPopupProps {
  phase: SnowThrowPhase;
  origin: { x: number; y: number } | null;
  regularFeeInr: number;
  offerFeeInr: number;
  onClose: () => void;
  onRegister: () => void;
}

const SNOW_SHARDS = [
  { x: -120, y: -74, size: 12 },
  { x: 118, y: -62, size: 10 },
  { x: -96, y: 82, size: 14 },
  { x: 104, y: 78, size: 11 },
  { x: 8, y: -122, size: 13 },
  { x: -14, y: 118, size: 9 },
  { x: -144, y: 10, size: 10 },
  { x: 148, y: -4, size: 12 },
  { x: -64, y: -108, size: 8 },
  { x: 68, y: 106, size: 8 },
];

export function SnowThrowOfferPopup({
  phase,
  origin,
  regularFeeInr,
  offerFeeInr,
  onClose,
  onRegister,
}: SnowThrowOfferPopupProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (phase !== 'popup') return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [phase, onClose]);

  if (!mounted || phase === 'idle') return null;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
  const dx = origin ? Math.round(origin.x - vw / 2) : 0;
  const dy = origin ? Math.round(origin.y - vh / 2) : 120;

  const savings = Math.max(0, regularFeeInr - offerFeeInr);
  const discountPct =
    savings > 0 ? Math.round((savings / regularFeeInr) * 100) : 0;

  const throwStyle = {
    '--throw-dx': `${dx}px`,
    '--throw-dy': `${dy}px`,
  } as CSSProperties;

  return createPortal(
    <div
      className="fixed inset-0 z-[72] print:hidden pointer-events-none"
      aria-live={phase === 'popup' ? 'polite' : 'off'}
    >
      {/* Phase 1: Snowball launched straight toward the viewer's display */}
      {phase === 'throwing' && (
        <div
          className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        >
          <div
            style={throwStyle}
            className="codex-snowball-at-screen h-44 w-44 sm:h-52 sm:w-52 rounded-full bg-[radial-gradient(circle_at_34%_30%,#FFFFFF_0%,#F0F9FF_52%,#BAE6FD_84%,#7DD3FC_100%)] shadow-[0_18px_48px_rgba(186,230,253,0.72),inset_-10px_-14px_24px_rgba(56,189,248,0.28)]"
          />
        </div>
      )}

      {/* Phase 2: Snow splat bursting across the glass before the offer appears */}
      {(phase === 'splat' || phase === 'popup') && (
        <div
          className={`fixed inset-0 transition-opacity duration-300 ${
            phase === 'popup'
              ? 'pointer-events-auto bg-[#06101F]/48 backdrop-blur-[2px] opacity-100'
              : 'pointer-events-none bg-transparent opacity-100'
          }`}
          onClick={phase === 'popup' ? onClose : undefined}
        >
          {/* Soft radial snow splash SVG */}
          {phase === 'splat' && (
            <div
              className="pointer-events-none fixed left-1/2 top-1/2"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 280 280"
                className="codex-screen-splat h-72 w-72 sm:h-96 sm:w-96"
              >
                <defs>
                  <radialGradient id="codexSplatCore" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
                    <stop offset="68%" stopColor="#E0F2FE" stopOpacity="0.88" />
                    <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <path
                  d="M140 28 C156 54 184 44 192 74 C222 68 232 96 218 122 C252 130 248 162 222 170 C242 198 214 224 186 208 C176 244 146 250 132 222 C110 250 82 232 88 202 C54 208 42 180 64 158 C34 146 42 114 70 112 C56 80 86 58 108 76 C110 42 130 34 140 28 Z"
                  fill="url(#codexSplatCore)"
                />
                <circle cx="96" cy="52" r="8" fill="#FFFFFF" opacity="0.9" />
                <circle cx="212" cy="70" r="7" fill="#F0F9FF" opacity="0.85" />
                <circle cx="236" cy="186" r="9" fill="#FFFFFF" opacity="0.88" />
                <circle cx="58" cy="194" r="6.5" fill="#E0F2FE" opacity="0.85" />
              </svg>

              {SNOW_SHARDS.map((shard, idx) => (
                <span
                  key={idx}
                  style={
                    {
                      '--shard-x': `${shard.x}px`,
                      '--shard-y': `${shard.y}px`,
                      width: `${shard.size}px`,
                      height: `${shard.size}px`,
                    } as CSSProperties
                  }
                  className="codex-shard-burst absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/95 shadow-[0_0_10px_rgba(255,255,255,0.9)]"
                />
              ))}
            </div>
          )}

          {/* Phase 3: High-converting frosted limited-sale popup */}
          {phase === 'popup' && (
            <div className="fixed inset-0 flex items-center justify-center p-4 sm:p-6 pointer-events-none">
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="snow-offer-popup-title"
                onClick={(e) => e.stopPropagation()}
                className="codex-offer-pop-in pointer-events-auto relative w-full max-w-md overflow-hidden rounded-2xl border border-sky-200/35 bg-[radial-gradient(circle_at_12%_0%,rgba(125,211,252,0.28),transparent_48%),radial-gradient(circle_at_88%_100%,rgba(245,196,81,0.18),transparent_52%),linear-gradient(150deg,#06101F_0%,#0B1F3A_55%,#0F2C4D_100%)] p-6 sm:p-7 text-white shadow-[0_28px_72px_rgba(6,16,31,0.58)]"
              >
                {/* Crisp snow-drift top highlight */}
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-200/80 to-transparent"
                  aria-hidden="true"
                />

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close limited offer popup"
                  className="absolute right-3.5 top-3.5 inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-200"
                >
                  <X className="h-5 w-5" />
                </button>

                {/* Unboxed metadata kicker */}
                <div className="flex flex-wrap items-center gap-2 pr-10 text-xs font-medium text-sky-200/95">
                  <Snowflake className="h-4 w-4 text-sky-300 shrink-0" aria-hidden="true" />
                  <span className="font-semibold text-white">Winter Flash Drop</span>
                  <span className="text-sky-200/45" aria-hidden="true">·</span>
                  <span className="text-[#F5C451] font-semibold">Limited Time</span>
                </div>

                <h2
                  id="snow-offer-popup-title"
                  className="mt-3 font-display text-2xl sm:text-[26px] font-extrabold tracking-tight text-white leading-tight [text-wrap:balance]"
                >
                  Don&apos;t Let This Snow Deal Melt!
                </h2>

                <p className="mt-2.5 text-sm text-slate-200/95 leading-relaxed">
                  Our winter batch is filling fast. Register free right now for your{' '}
                  <strong className="text-white">30-day internship &amp; instant Offer Letter</strong>,
                  and lock the Christmas certificate rate before it jumps back up.
                </p>

                {/* Clean hairline pricing bar */}
                <div className="mt-5 flex items-center justify-between gap-4 border-y border-amber-200/20 py-4 tabular-nums">
                  <div>
                    <div className="text-[11px] font-medium text-sky-200/85">
                      Certificate + LOR Rate
                    </div>
                    <div className="mt-0.5 text-xs font-semibold text-amber-200">
                      {savings > 0
                        ? `Save ₹${savings} (${discountPct}% Off) · Ends 31 Dec`
                        : 'Christmas Special Rate · Ends 31 Dec'}
                    </div>
                  </div>
                  <div className="flex items-baseline gap-2 shrink-0">
                    {savings > 0 && (
                      <span className="text-base font-semibold text-slate-400 line-through decoration-rose-400/90 decoration-2">
                        ₹{regularFeeInr}
                      </span>
                    )}
                    <span className="font-display text-3xl font-extrabold text-[#F5C451]">
                      ₹{offerFeeInr}
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onRegister();
                    }}
                    className="codex-cta-sheen flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0F4C81] hover:brightness-110 px-5 py-3 text-sm font-bold text-white border border-sky-300/30 shadow-lg shadow-sky-950/45 transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-200"
                  >
                    <span>Claim Free Seat &amp; Lock ₹{offerFeeInr}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[44px] inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] px-4 py-2.5 text-xs sm:text-sm font-semibold text-sky-100 hover:text-white transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-200"
                  >
                    Maybe later
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>,
    document.body
  );
}
