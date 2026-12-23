import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Award, Clock, Snowflake } from 'lucide-react';
import christmasTreeImg from '../assets/images/christmas_tree_winter_offer_1797171373885.jpg';
import { RealisticSnowfall } from './RealisticSnowfall';
import { SnowPlayCharacters } from './SnowPlayCharacters';
import {
  SnowThrowOfferPopup,
  type SnowThrowPhase,
} from './SnowThrowOfferPopup';

interface WinterInternshipNoteProps {
  domainCount: number;
  selectedTrack?: string;
  certificateFeeInr?: number;
  onApply: () => void;
  onExploreTracks?: () => void;
}

const REGULAR_CERTIFICATE_FEE_INR = 249;
const WINTER_OFFER_END_MS = Date.parse('2026-12-31T23:59:59+05:30');
const SNOW_THROW_SEEN_KEY = 'codex_snowball_offer_seen_v1';

interface CountdownState {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

function getOfferCountdown(nowMs: number): CountdownState {
  const diff = WINTER_OFFER_END_MS - nowMs;
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, expired: false };
}

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

export function WinterInternshipNote({
  domainCount,
  selectedTrack,
  certificateFeeInr = 100,
  onApply,
  onExploreTracks,
}: WinterInternshipNoteProps) {
  const [treeImgFailed, setTreeImgFailed] = useState(false);
  const [countdown, setCountdown] = useState<CountdownState>(() =>
    getOfferCountdown(Date.now())
  );
  const [throwPhase, setThrowPhase] = useState<SnowThrowPhase>('idle');
  const [throwOrigin, setThrowOrigin] = useState<{ x: number; y: number } | null>(
    null
  );
  const treeSceneRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);
  const autoTriggeredRef = useRef(false);

  const clearThrowTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const launchSnowThrow = useCallback(
    (forceReplay = false) => {
      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const el = treeSceneRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        setThrowOrigin({
          x: rect.left + rect.width * 0.28,
          y: rect.top + rect.height * 0.72,
        });
      } else {
        setThrowOrigin(null);
      }

      clearThrowTimers();

      if (reducedMotion) {
        if (forceReplay) {
          setThrowPhase('popup');
        }
        return;
      }

      setThrowPhase('anticipation');
      const throwTimer = window.setTimeout(() => {
        setThrowPhase('throwing');
      }, 280);
      const splatTimer = window.setTimeout(() => {
        setThrowPhase('splat');
        if (forceReplay) {
          try {
            navigator.vibrate?.([14, 22, 8]);
          } catch {
            // Haptics unavailable on this device/browser
          }
        }
      }, 1060);
      const popupTimer = window.setTimeout(() => {
        setThrowPhase('popup');
      }, 1720);
      timersRef.current = [throwTimer, splatTimer, popupTimer];
    },
    [clearThrowTimers]
  );

  const handleClosePopup = useCallback(() => {
    clearThrowTimers();
    setThrowPhase('idle');
  }, [clearThrowTimers]);

  useEffect(() => {
    const update = () => {
      setCountdown(getOfferCountdown(Date.now()));
    };
    const intervalId = window.setInterval(update, 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    return () => {
      clearThrowTimers();
    };
  }, [clearThrowTimers]);

  useEffect(() => {
    const el = treeSceneRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    let alreadySeen = false;
    try {
      alreadySeen = window.sessionStorage.getItem(SNOW_THROW_SEEN_KEY) === '1';
    } catch {
      alreadySeen = false;
    }
    if (alreadySeen) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        if (!visible || autoTriggeredRef.current) return;
        autoTriggeredRef.current = true;
        observer.disconnect();
        try {
          window.sessionStorage.setItem(SNOW_THROW_SEEN_KEY, '1');
        } catch {
          // Ignore storage errors (private mode / blocked storage)
        }
        const startTimer = window.setTimeout(() => {
          launchSnowThrow(false);
        }, 1600);
        timersRef.current.push(startTimer);
      },
      { threshold: 0.35 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, [launchSnowThrow]);

  const offerFee =
    Number.isFinite(certificateFeeInr) && certificateFeeInr > 0
      ? Math.round(certificateFeeInr)
      : 100;
  const savingsInr = Math.max(0, REGULAR_CERTIFICATE_FEE_INR - offerFee);
  const discountPct =
    savingsInr > 0
      ? Math.round((savingsInr / REGULAR_CERTIFICATE_FEE_INR) * 100)
      : 0;

  return (
    <section
      id="winter-internship-note"
      aria-labelledby="winter-internship-heading"
      className="bg-white pt-8 pb-4 sm:pt-10 sm:pb-6"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="relative overflow-hidden rounded-2xl border border-sky-200/25 bg-[radial-gradient(circle_at_10%_0%,rgba(125,211,252,0.22),transparent_46%),radial-gradient(circle_at_68%_100%,rgba(245,196,81,0.16),transparent_48%),linear-gradient(135deg,#06101F_0%,#0B1F3A_52%,#0F2C4D_100%)] text-white shadow-[0_24px_60px_rgba(6,16,31,0.24)]">
          {/* Crisp top frost-and-champagne horizon hairline */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 z-30 h-px bg-gradient-to-r from-transparent via-amber-200/75 to-transparent"
            aria-hidden="true"
          />

          <div className="relative z-10 grid lg:grid-cols-12 items-stretch">
            {/* Left Editorial Dispatch & Winter Christmas Offer Column */}
            <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
              <div>
                {/* Clean unboxed metadata kicker */}
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium tracking-wide text-sky-200/95 mb-3">
                  <Snowflake
                    className="w-4 h-4 text-sky-300 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-semibold text-white">Winter Offer</span>
                  <span className="text-sky-200/45" aria-hidden="true">
                    ·
                  </span>
                  <span>Christmas Special 2026</span>
                  <span className="text-sky-200/45" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#F5C451] font-semibold tabular-nums">
                    ₹{REGULAR_CERTIFICATE_FEE_INR} → ₹{offerFee}
                  </span>
                </div>

                <h2
                  id="winter-internship-heading"
                  className="font-display text-2xl sm:text-[32px] font-extrabold tracking-tight text-white leading-[1.14] [text-wrap:balance]"
                >
                  Winter Christmas Offer —{' '}
                  <span className="text-[#F5C451]">
                    Now Available for ₹{offerFee}
                  </span>
                </h2>

                <p className="mt-3 text-sm sm:text-[15px] text-slate-200/90 leading-relaxed max-w-2xl">
                  Turn your winter break into verified engineering projects across{' '}
                  <span className="text-white font-semibold tabular-nums">
                    {domainCount}
                  </span>{' '}
                  guided tracks. Internship registration is 100% free with an
                  instant Offer Letter — and for this Christmas season, the
                  regular ₹{REGULAR_CERTIFICATE_FEE_INR} certificate processing
                  fee is now available for just ₹{offerFee}.
                </p>

                {/* Festive Certificate Pricing Highlight (hairline gold divider) */}
                <div className="mt-6 pt-5 pb-5 border-y border-amber-200/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-amber-200/95">
                      <Award
                        className="w-4 h-4 text-[#F5C451] shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        Official QR-Verified Certificate + Letter of Recommendation
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs sm:text-[13px] text-slate-300 leading-relaxed max-w-md">
                      Zero upfront fee at enrollment. Complete your tasks first,
                      then unlock both credentials at the ₹{offerFee} Christmas
                      rate.
                    </p>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <div className="flex sm:justify-end items-baseline gap-2.5 tabular-nums">
                      {savingsInr > 0 && (
                        <span className="text-lg sm:text-xl font-semibold text-slate-400 line-through decoration-rose-400/90 decoration-2">
                          ₹{REGULAR_CERTIFICATE_FEE_INR}
                        </span>
                      )}
                      <span className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F5C451]">
                        ₹{offerFee}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] font-medium text-sky-200/95 tabular-nums">
                      {savingsInr > 0
                        ? `Now Available for ₹${offerFee} · Save ₹${savingsInr} (${discountPct}% Off)`
                        : 'Christmas Special Certificate Processing Fee'}
                    </div>
                  </div>
                </div>

                {/* Live Winter Offer Countdown (clean hairline row, zero pill clutter) */}
                <div
                  className="pt-4 pb-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
                  aria-live="off"
                >
                  <div className="flex items-center gap-2 text-xs font-medium text-sky-200/90">
                    <Clock
                      className="w-3.5 h-3.5 text-[#F5C451] shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      {countdown.expired
                        ? 'Winter Offer ends soon — check current rate at checkout'
                        : 'Offer ends 31 Dec 2026 (IST)'}
                    </span>
                  </div>

                  {!countdown.expired && (
                    <div
                      className="flex items-center gap-2 sm:gap-3 font-mono tabular-nums text-white"
                      role="timer"
                      aria-label={`Winter offer ends in ${countdown.days} days, ${countdown.hours} hours, ${countdown.minutes} minutes, ${countdown.seconds} seconds`}
                    >
                      {[
                        { val: padTwo(countdown.days), unit: 'd' },
                        { val: padTwo(countdown.hours), unit: 'h' },
                        { val: padTwo(countdown.minutes), unit: 'm' },
                        { val: padTwo(countdown.seconds), unit: 's' },
                      ].map((part, idx) => (
                        <div key={part.unit} className="inline-flex items-baseline gap-0.5">
                          <span className="text-base sm:text-lg font-bold tracking-tight text-[#F5C451]">
                            {part.val}
                          </span>
                          <span className="text-[11px] font-medium text-sky-200/80">
                            {part.unit}
                          </span>
                          {idx < 3 && (
                            <span
                              className="ml-1.5 sm:ml-2.5 text-white/25"
                              aria-hidden="true"
                            >
                              :
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Unboxed Hairline Cohort Details & Primary Action */}
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-0">
                  <div className="sm:pr-5">
                    <div className="text-[11px] font-medium text-sky-200/80">
                      Cohort Window
                    </div>
                    <div className="mt-0.5 text-sm font-semibold text-white tabular-nums">
                      Dec 2026 – Jan 2027
                    </div>
                  </div>
                  <div className="sm:px-5 sm:border-l sm:border-white/12">
                    <div className="text-[11px] font-medium text-sky-200/80">
                      Internship Registration
                    </div>
                    <div className="mt-0.5 text-sm font-semibold text-white">
                      100% Free Entry
                    </div>
                  </div>
                  <div className="sm:pl-5 sm:border-l sm:border-white/12">
                    <div className="text-[11px] font-medium text-sky-200/80">
                      Program Format
                    </div>
                    <div className="mt-0.5 text-sm font-semibold text-white tabular-nums">
                      30 Days · Self-Paced
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onApply}
                    className="codex-cta-sheen min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0F4C81] hover:brightness-110 text-white text-sm font-bold tracking-tight transition-all duration-150 cursor-pointer shadow-lg shadow-sky-950/45 border border-sky-300/25 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-200"
                  >
                    <span>Register Free &amp; Lock ₹{offerFee} Offer</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>

                  {onExploreTracks && (
                    <button
                      type="button"
                      onClick={onExploreTracks}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.09] text-xs sm:text-sm font-semibold text-sky-100 hover:text-white transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-200"
                    >
                      <span>
                        Explore{' '}
                        {selectedTrack ? `${selectedTrack} & all` : 'all'}{' '}
                        <span className="tabular-nums">{domainCount}</span> tracks
                      </span>
                      <span aria-hidden="true">→</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Right Christmas Tree Scene + Two Animated Characters Playing in Full Snow */}
            <div
              ref={treeSceneRef}
              onClick={() => launchSnowThrow(true)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  launchSnowThrow(true);
                }
              }}
              aria-label="Play snowball throw animation to view the limited Winter Offer"
              title="Tap to watch the snow doll throw a limited offer"
              className="lg:col-span-5 relative min-h-[380px] sm:min-h-[420px] lg:min-h-full overflow-hidden border-t lg:border-t-0 lg:border-l border-white/10 bg-[#050C1B] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-200"
            >
              {!treeImgFailed ? (
                <img
                  src={christmasTreeImg}
                  alt="Snow-covered Nordic spruce Christmas tree illuminated with warm golden lights and crimson ornaments with two animated characters playing in the snow"
                  referrerPolicy="no-referrer"
                  loading="eager"
                  onError={() => setTreeImgFailed(true)}
                  className="absolute inset-0 h-full w-full object-cover object-[50%_22%]"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-[#071124] via-[#0E1E3A] to-[#050C1B] p-8 pb-32 text-center">
                  <div>
                    <Snowflake className="mx-auto h-10 w-10 text-amber-300/90 mb-3" />
                    <div className="font-display text-lg font-bold text-white">
                      Winter Christmas Offer
                    </div>
                    <div className="text-xs text-amber-200/90 mt-1 tabular-nums">
                      ₹{REGULAR_CERTIFICATE_FEE_INR} · Now ₹{offerFee}
                    </div>
                  </div>
                </div>
              )}

              {/* Subtle blend edge & top caption legibility scrim */}
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B1933]/55 via-transparent to-transparent"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#040915]/88 via-[#040915]/48 to-transparent"
                aria-hidden="true"
              />

              {/* Top greeting caption — leaves full bottom snow bank completely clear for the animated characters */}
              <div className="relative z-20 p-5 sm:p-6">
                <div className="text-[11px] font-medium tracking-wide text-amber-200/95">
                  Season&apos;s Greetings · Winter Offer
                </div>
                <div className="mt-1 text-sm font-semibold text-white leading-snug tabular-nums">
                  {savingsInr > 0 && (
                    <span className="text-slate-300/80 line-through decoration-rose-400/90 mr-1.5">
                      ₹{REGULAR_CERTIFICATE_FEE_INR}
                    </span>
                  )}
                  <span className="text-[#F5C451] font-bold">
                    Now Available for ₹{offerFee}
                  </span>
                </div>
              </div>

              {/* Twinkling tree lights, deep snow drift & two animated characters playing snowball */}
              <SnowPlayCharacters />

              {/* Extra concentrated snowfall directly across the Christmas tree & characters */}
              <RealisticSnowfall density="abundant" className="z-20" />
            </div>
          </div>

          {/* Live full snowfall drifting across the entire winter offer card */}
          <RealisticSnowfall density="abundant" className="z-30 opacity-90" />
        </div>
      </div>

      {/* Snowball flying through the display + frosted limited-sale popup */}
      <SnowThrowOfferPopup
        phase={throwPhase}
        origin={throwOrigin}
        regularFeeInr={REGULAR_CERTIFICATE_FEE_INR}
        offerFeeInr={offerFee}
        offerEndMs={WINTER_OFFER_END_MS}
        onClose={handleClosePopup}
        onRegister={onApply}
        onReplay={() => launchSnowThrow(true)}
      />
    </section>
  );
}
