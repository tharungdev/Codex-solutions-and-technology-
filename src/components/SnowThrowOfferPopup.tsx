import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Clock, RotateCcw, Snowflake, X } from 'lucide-react';

export type SnowThrowPhase =
  | 'idle'
  | 'anticipation'
  | 'throwing'
  | 'splat'
  | 'popup';

interface SnowThrowOfferPopupProps {
  phase: SnowThrowPhase;
  origin: { x: number; y: number } | null;
  regularFeeInr: number;
  offerFeeInr: number;
  offerEndMs: number;
  onClose: () => void;
  onRegister: () => void;
  onReplay?: () => void;
  onImpact?: () => void;
}

interface ShardSpec {
  x: number;
  y: number;
  size: number;
  drop: number;
  delay: number;
}

interface BallPose {
  x: number;
  y: number;
  scale: number;
  rotate: number;
  opacity: number;
}

const SNOW_SHARDS: ShardSpec[] = [
  { x: -138, y: -82, size: 12, drop: 44, delay: 0 },
  { x: 132, y: -74, size: 10, drop: 48, delay: 20 },
  { x: -112, y: 78, size: 14, drop: 56, delay: 10 },
  { x: 118, y: 84, size: 11, drop: 52, delay: 30 },
  { x: 12, y: -132, size: 12, drop: 38, delay: 15 },
  { x: -18, y: 122, size: 9, drop: 42, delay: 25 },
  { x: -162, y: 14, size: 11, drop: 46, delay: 18 },
  { x: 164, y: -8, size: 12, drop: 48, delay: 12 },
  { x: -74, y: -118, size: 8, drop: 34, delay: 35 },
  { x: 78, y: 116, size: 8, drop: 40, delay: 28 },
  { x: -56, y: 98, size: 7, drop: 58, delay: 40 },
  { x: 66, y: -102, size: 9, drop: 36, delay: 22 },
  { x: -152, y: -38, size: 7, drop: 50, delay: 32 },
  { x: 148, y: 42, size: 8, drop: 54, delay: 14 },
];

const FLIGHT_DURATION_MS = 820;

function sampleBallPose(
  rawT: number,
  startX: number,
  startY: number,
  endX: number,
  endY: number
): BallPose {
  const t = Math.max(0, Math.min(1, rawT));
  // Accelerating ease-in toward the camera glass
  const eased = Math.pow(t, 1.38);
  const x = startX + (endX - startX) * eased;
  const arcLift = Math.min(130, Math.max(60, Math.abs(endY - startY) * 0.35 + 65));
  const y = startY + (endY - startY) * eased - arcLift * 4 * t * (1 - t);
  const scale = 0.16 + 1.12 * Math.pow(t, 1.55);
  const rotate = -35 + 365 * t;
  const opacity = t < 0.08 ? t / 0.08 : t > 0.9 ? (1 - t) / 0.1 : 1;
  return { x, y, scale, rotate, opacity };
}

function getRemainingParts(endMs: number, nowMs: number) {
  const diff = endMs - nowMs;
  if (diff <= 0) return { expired: true, d: '00', h: '00', m: '00', s: '00' };
  const total = Math.floor(diff / 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    expired: false,
    d: pad(Math.floor(total / 86400)),
    h: pad(Math.floor((total % 86400) / 3600)),
    m: pad(Math.floor((total % 3600) / 60)),
    s: pad(total % 60),
  };
}

export function SnowThrowOfferPopup({
  phase,
  origin,
  regularFeeInr,
  offerFeeInr,
  offerEndMs,
  onClose,
  onRegister,
  onReplay,
  onImpact,
}: SnowThrowOfferPopupProps) {
  const [mounted, setMounted] = useState(false);
  const [closing, setClosing] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [flightT, setFlightT] = useState(0);

  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const onImpactRef = useRef(onImpact);
  onImpactRef.current = onImpact;

  useEffect(() => {
    setMounted(true);
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  // Bulletproof requestAnimationFrame flight engine (works identically on iOS Safari, Android Chrome, and Desktop)
  useEffect(() => {
    if (phase !== 'throwing') {
      setFlightT(0);
      return;
    }

    let rafId = 0;
    let finished = false;
    const startTs = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTs) / FLIGHT_DURATION_MS);
      setFlightT(progress);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else if (!finished) {
        finished = true;
        onImpactRef.current?.();
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [phase]);

  const triggerClose = useCallback(() => {
    if (closing) return;
    setClosing(true);
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setClosing(false);
      onClose();
      return;
    }
    closeTimerRef.current = window.setTimeout(() => {
      setClosing(false);
      onClose();
    }, 200);
  }, [closing, onClose]);

  useEffect(() => {
    if (phase !== 'popup') {
      setClosing(false);
      setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
      return;
    }
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus({ preventScroll: true });
    }, 60);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        triggerClose();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [phase, triggerClose]);

  const handleCardMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 5.2,
      ry: (px - 0.5) * 6.4,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
    });
  };

  const resetTilt = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  if (!mounted || phase === 'idle') return null;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
  const startX = origin ? origin.x : vw * 0.68;
  const startY = origin ? origin.y : vh * 0.62;
  const endX = vw / 2;
  const endY = vh / 2;

  const mainBall = sampleBallPose(flightT, startX, startY, endX, endY);
  const wakeOne = sampleBallPose(flightT - 0.055, startX, startY, endX, endY);
  const wakeTwo = sampleBallPose(flightT - 0.11, startX, startY, endX, endY);

  const savings = Math.max(0, regularFeeInr - offerFeeInr);
  const discountPct =
    savings > 0 ? Math.round((savings / regularFeeInr) * 100) : 0;
  const remaining = getRemainingParts(offerEndMs, nowMs);

  const tiltStyle = {
    transform: `perspective(960px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
    backgroundImage: `radial-gradient(280px circle at ${tilt.gx}% ${tilt.gy}%, rgba(186,230,253,0.16), transparent 62%), radial-gradient(circle at 12% 0%, rgba(125,211,252,0.26), transparent 48%), radial-gradient(circle at 88% 100%, rgba(245,196,81,0.18), transparent 52%), linear-gradient(150deg, #06101F 0%, #0B1F3A 55%, #0F2C4D 100%)`,
  } as CSSProperties;

  return createPortal(
    <div
      className="fixed inset-0 z-[90] print:hidden pointer-events-none"
      aria-live={phase === 'popup' ? 'polite' : 'off'}
    >
      {/* Stage 0: Anticipation star glint right on the snow character's raised mitten */}
      {phase === 'anticipation' && (
        <div
          style={{ left: `${startX}px`, top: `${startY}px` }}
          className="codex-snow-anticipation pointer-events-none fixed"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 48 48"
            className="h-14 w-14 drop-shadow-[0_0_16px_rgba(255,251,235,1)]"
          >
            <path
              d="M24 2 L28 18 L46 24 L28 30 L24 46 L20 30 L2 24 L20 18 Z"
              fill="#FFFBEB"
            />
          </svg>
        </div>
      )}

      {/* Stage 1: Exact-coordinate rAF parabolic snowball flying straight through the display */}
      {phase === 'throwing' && (
        <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
          {/* Wake mote 2 (furthest behind) */}
          {flightT > 0.11 && (
            <div
              style={{
                left: 0,
                top: 0,
                opacity: wakeTwo.opacity * 0.34,
                transform: `translate3d(${wakeTwo.x}px, ${wakeTwo.y}px, 0) translate(-50%, -50%) scale(${wakeTwo.scale * 0.9})`,
              }}
              className="fixed h-44 w-44 sm:h-52 sm:w-52 rounded-full bg-sky-200/70 blur-[10px]"
            />
          )}
          {/* Wake mote 1 (closer behind) */}
          {flightT > 0.055 && (
            <div
              style={{
                left: 0,
                top: 0,
                opacity: wakeOne.opacity * 0.5,
                transform: `translate3d(${wakeOne.x}px, ${wakeOne.y}px, 0) translate(-50%, -50%) scale(${wakeOne.scale * 0.95})`,
              }}
              className="fixed h-44 w-44 sm:h-52 sm:w-52 rounded-full bg-white/80 blur-[4px]"
            />
          )}
          {/* Primary volumetric snowball */}
          <div
            style={{
              left: 0,
              top: 0,
              opacity: mainBall.opacity,
              transform: `translate3d(${mainBall.x}px, ${mainBall.y}px, 0) translate(-50%, -50%) scale(${mainBall.scale}) rotate(${mainBall.rotate}deg)`,
            }}
            className="fixed h-44 w-44 sm:h-52 sm:w-52 rounded-full bg-[radial-gradient(circle_at_30%_26%,#FFFFFF_0%,#F0F9FF_48%,#BAE6FD_78%,#7DD3FC_100%)] shadow-[0_22px_54px_rgba(186,230,253,0.85),0_0_32px_rgba(253,230,138,0.42),inset_-12px_-16px_28px_rgba(14,116,144,0.22),inset_10px_8px_22px_rgba(255,251,235,0.58)]"
          >
            <span className="absolute left-[26%] top-[34%] h-4 w-5 rounded-full bg-sky-200/45 blur-[2px]" />
            <span className="absolute right-[24%] top-[52%] h-5 w-4 rounded-full bg-sky-300/35 blur-[2px]" />
            <span className="absolute left-[42%] bottom-[22%] h-3.5 w-6 rounded-full bg-white/70 blur-[1px]" />
          </div>
        </div>
      )}

      {/* Stage 2 & 3: Glass impact splat + crystalline fractures + interactive frosted popup */}
      {(phase === 'splat' || phase === 'popup') && (
        <div
          className={`fixed inset-0 transition-opacity duration-250 ${
            phase === 'popup'
              ? `pointer-events-auto bg-[#06101F]/54 backdrop-blur-[3px] ${
                  closing ? 'opacity-0' : 'opacity-100'
                }`
              : 'pointer-events-none bg-transparent opacity-100'
          }`}
          onClick={phase === 'popup' ? triggerClose : undefined}
        >
          {/* Glass impact recoil burst */}
          {phase === 'splat' && (
            <div
              className="codex-impact-recoil pointer-events-none fixed left-1/2 top-1/2"
              aria-hidden="true"
            >
              {/* Expanding frosted shockwave ring */}
              <div className="codex-frost-ring absolute left-0 top-0 h-56 w-56 rounded-full border-2 border-sky-100/85 shadow-[0_0_28px_rgba(186,230,253,0.85)]" />

              {/* Radial snow splat + etched ice crystal fractures */}
              <svg
                viewBox="0 0 300 300"
                className="codex-screen-splat h-72 w-72 sm:h-[400px] sm:w-[400px]"
              >
                <defs>
                  <radialGradient id="codexSplatCoreV2" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
                    <stop offset="62%" stopColor="#E0F2FE" stopOpacity="0.92" />
                    <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <g stroke="#E0F2FE" strokeWidth="1.6" strokeLinecap="round" opacity="0.72">
                  <line x1="150" y1="150" x2="150" y2="26" />
                  <line x1="150" y1="150" x2="254" y2="76" />
                  <line x1="150" y1="150" x2="270" y2="188" />
                  <line x1="150" y1="150" x2="196" y2="270" />
                  <line x1="150" y1="150" x2="70" y2="246" />
                  <line x1="150" y1="150" x2="34" y2="132" />
                  <line x1="150" y1="150" x2="74" y2="56" />
                </g>
                <path
                  d="M150 32 C166 58 196 48 204 80 C236 74 246 102 232 130 C266 138 262 172 236 180 C256 210 226 236 196 220 C186 258 156 264 142 236 C118 264 88 246 94 214 C58 220 46 190 68 168 C38 154 46 122 76 120 C62 86 92 64 116 82 C118 46 138 38 150 32 Z"
                  fill="url(#codexSplatCoreV2)"
                />
                <circle cx="102" cy="54" r="8.5" fill="#FFFFFF" opacity="0.92" />
                <circle cx="226" cy="72" r="7.5" fill="#F0F9FF" opacity="0.88" />
                <circle cx="250" cy="198" r="9" fill="#FFFFFF" opacity="0.9" />
                <circle cx="62" cy="204" r="6.5" fill="#E0F2FE" opacity="0.86" />
              </svg>

              {/* Gravity-drifting snow droplets */}
              {SNOW_SHARDS.map((shard, idx) => (
                <span
                  key={idx}
                  style={
                    {
                      '--shard-x': `${shard.x}px`,
                      '--shard-y': `${shard.y}px`,
                      '--shard-drop': `${shard.drop}px`,
                      animationDelay: `${shard.delay}ms`,
                      width: `${shard.size}px`,
                      height: `${shard.size}px`,
                    } as CSSProperties
                  }
                  className="codex-shard-burst absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/95 shadow-[0_0_10px_rgba(255,255,255,0.92)]"
                />
              ))}
            </div>
          )}

          {/* Frosted Interactive Limited-Sale Card */}
          {phase === 'popup' && (
            <div className="fixed inset-0 flex items-center justify-center p-4 sm:p-6 pointer-events-none">
              <div
                ref={cardRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="snow-offer-popup-title"
                onClick={(e) => e.stopPropagation()}
                onMouseMove={handleCardMouseMove}
                onMouseLeave={resetTilt}
                style={tiltStyle}
                className={`${
                  closing ? 'codex-offer-melt-out' : 'codex-offer-pop-in'
                } pointer-events-auto relative w-full max-w-md overflow-hidden rounded-2xl border border-sky-200/35 p-6 sm:p-7 text-white shadow-[0_32px_80px_rgba(6,16,31,0.62)] transition-transform duration-150 ease-out`}
              >
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-100/90 to-transparent"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute -left-10 -top-10 h-28 w-28 rounded-full bg-sky-100/20 blur-2xl"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute -bottom-10 -right-10 h-28 w-28 rounded-full bg-amber-200/15 blur-2xl"
                  aria-hidden="true"
                />

                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={triggerClose}
                  aria-label="Close limited offer popup"
                  className="absolute right-3.5 top-3.5 inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-200"
                >
                  <X className="h-5 w-5" />
                </button>

                <div className="relative z-10 flex flex-wrap items-center gap-2 pr-10 text-xs font-medium text-sky-200/95">
                  <Snowflake className="h-4 w-4 text-sky-300 shrink-0" aria-hidden="true" />
                  <span className="font-semibold text-white">Winter Sale</span>
                  <span className="text-sky-200/45" aria-hidden="true">·</span>
                  <span className="text-[#F5C451] font-semibold">Limited Batch</span>
                </div>

                <h2
                  id="snow-offer-popup-title"
                  className="relative z-10 mt-3 font-display text-2xl sm:text-[28px] font-extrabold tracking-tight text-white leading-[1.14] [text-wrap:balance]"
                >
                  Fresh Drop. Fast Melt.
                </h2>

                <p className="relative z-10 mt-2.5 text-sm text-slate-200/95 leading-relaxed">
                  Winter Batch 2026 is live — start your{' '}
                  <strong className="text-white">30-day internship free</strong>{' '}
                  today and freeze your official certificate fee at just{' '}
                  <strong className="text-[#F5C451] tabular-nums">₹{offerFeeInr}</strong>{' '}
                  before the seasonal window closes.
                </p>

                <div className="relative z-10 mt-5 border-y border-amber-200/20 py-4 space-y-3 tabular-nums">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-[11px] font-medium text-sky-200/85">
                        Certificate + LOR Processing Fee
                      </div>
                      <div className="mt-0.5 text-xs font-semibold text-amber-200">
                        {savings > 0
                          ? `Save ₹${savings} (${discountPct}% Off)`
                          : 'Christmas Special Rate'}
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

                  <div className="flex items-center justify-between gap-2 text-xs text-sky-200/90">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-[#F5C451] shrink-0" aria-hidden="true" />
                      <span>{remaining.expired ? 'Closing soon' : 'Ends 31 Dec (IST)'}</span>
                    </span>
                    {!remaining.expired && (
                      <span className="font-mono font-semibold tracking-tight text-white">
                        {remaining.d}d : {remaining.h}h : {remaining.m}m : {remaining.s}s
                      </span>
                    )}
                  </div>
                </div>

                <div className="relative z-10 mt-3.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-sky-100/80">
                  <span>Instant Offer Letter</span>
                  <span className="text-white/30" aria-hidden="true">·</span>
                  <span>QR-Verified Certificate</span>
                  <span className="text-white/30" aria-hidden="true">·</span>
                  <span>MSME Registered</span>
                </div>

                <div className="relative z-10 mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      triggerClose();
                      onRegister();
                    }}
                    className="codex-cta-sheen flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0F4C81] hover:brightness-110 px-5 py-3 text-sm font-bold text-white border border-sky-300/30 shadow-lg shadow-sky-950/45 transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-200"
                  >
                    <span>Freeze My ₹{offerFeeInr} Rate</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={triggerClose}
                    className="min-h-[44px] inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] px-4 py-2.5 text-xs sm:text-sm font-semibold text-sky-100 hover:text-white transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-200"
                  >
                    Maybe later
                  </button>
                </div>

                {onReplay && (
                  <div className="relative z-10 mt-3 flex justify-center">
                    <button
                      type="button"
                      onClick={onReplay}
                      className="inline-flex items-center gap-1.5 text-[11px] font-medium text-sky-200/70 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-200 rounded px-2 py-1"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>Replay snowball throw</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>,
    document.body
  );
}
