import React, { useEffect, useState } from 'react';
import { Award, Briefcase, FileCheck2, MessageSquareCode, Sparkles, X } from 'lucide-react';
import placementKitImg from '../assets/images/reward_placement_kit_1796917107151.jpg';
import atsResumeImg from '../assets/images/reward_ats_resume_1796916062674.jpg';
import interviewKitImg from '../assets/images/reward_interview_kit_1796916164060.jpg';
import type {
  RewardsPopupIllustrationKey,
  RewardsPopupSettings,
} from '../utils/rewardsPopup';

interface AutomaticRewardsPopupProps {
  open: boolean;
  settings: RewardsPopupSettings;
  onClose: () => void;
}

const CARD_ARTWORK: Record<
  RewardsPopupIllustrationKey,
  { src: string; alt: string; accentClass: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  placement_kit: {
    src: placementKitImg,
    alt: 'Top Company Placement Kit career preparation bundle',
    accentClass: 'from-amber-400/40 via-fuchsia-500/30 to-purple-600/30',
    Icon: Briefcase,
  },
  ats_resume: {
    src: atsResumeImg,
    alt: 'Professional ATS-friendly resume templates',
    accentClass: 'from-fuchsia-500/40 via-purple-500/35 to-amber-400/30',
    Icon: FileCheck2,
  },
  interview_questions: {
    src: interviewKitImg,
    alt: 'Curated top technical and HR interview questions kit',
    accentClass: 'from-purple-500/40 via-amber-400/35 to-fuchsia-500/30',
    Icon: MessageSquareCode,
  },
};

export const AutomaticRewardsPopup: React.FC<AutomaticRewardsPopupProps> = ({
  open,
  settings,
  onClose,
}) => {
  const [entered, setEntered] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!open) {
      setEntered(false);
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      setEntered(true);
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-5 transition-opacity duration-300 ease-out motion-reduce:transition-none ${
        entered ? 'opacity-100' : 'opacity-0'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="codex-rewards-popup-title"
      aria-describedby="codex-rewards-popup-subtitle"
    >
      {/* Translucent deep backdrop */}
      <div
        className="absolute inset-0 bg-[#03040A]/80 backdrop-blur-md"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Glowing neon & metallic gold outer rim */}
      <div
        className={`relative z-10 w-full max-w-[360px] sm:max-w-[540px] md:max-w-[660px] rounded-[20px] p-[1.5px] bg-gradient-to-br from-fuchsia-500/85 via-purple-500/70 to-amber-400/90 shadow-[0_20px_60px_rgba(124,58,237,0.36),0_0_32px_rgba(232,121,249,0.2)] transition-all duration-300 ease-out motion-reduce:transition-none motion-reduce:transform-none ${
          entered
            ? 'opacity-100 scale-100 translate-y-0'
            : 'opacity-0 scale-95 translate-y-3'
        }`}
      >
        {/* Main dark navy & obsidian card */}
        <div className="relative max-h-[84dvh] overflow-y-auto overflow-x-hidden rounded-[18.5px] bg-[radial-gradient(circle_at_18%_0%,rgba(168,85,247,0.24),transparent_44%),radial-gradient(circle_at_84%_12%,rgba(217,70,239,0.2),transparent_42%),radial-gradient(circle_at_50%_100%,rgba(245,196,81,0.16),transparent_52%),linear-gradient(165deg,#060812_0%,#0B1228_48%,#070A16_100%)] text-white">
          {/* Decorative digital circuit pattern — top-left */}
          <svg
            className="pointer-events-none absolute -left-2 -top-2 h-28 w-32 opacity-20 sm:h-32 sm:w-40"
            viewBox="0 0 220 180"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M0 32 H54 L74 52 H126 M0 68 H36 L58 90 H94 L112 72 H152 M18 0 V32 M86 0 V26 L104 44 H168"
              stroke="url(#codexCircuitTopLeft)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <circle cx="126" cy="52" r="3" fill="#E879F9" />
            <circle cx="152" cy="72" r="3" fill="#F5C451" />
            <circle cx="168" cy="44" r="2.5" fill="#A855F7" />
            <circle cx="54" cy="32" r="2" fill="#F5C451" />
            <defs>
              <linearGradient
                id="codexCircuitTopLeft"
                x1="0"
                y1="0"
                x2="170"
                y2="90"
                gradientUnits="userSpaceOnUse"
              >
                <stop stopColor="#E879F9" />
                <stop offset="0.55" stopColor="#8B5CF6" />
                <stop offset="1" stopColor="#F5C451" />
              </linearGradient>
            </defs>
          </svg>

          {/* Decorative digital circuit pattern — bottom-right */}
          <svg
            className="pointer-events-none absolute -bottom-2 -right-2 h-28 w-32 opacity-20 sm:h-32 sm:w-40"
            viewBox="0 0 220 180"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M220 148 H162 L142 128 H84 M220 112 H180 L158 90 H112 L94 108 H52 M194 180 V148 M124 180 V152 L106 134 H46"
              stroke="url(#codexCircuitBottomRight)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <circle cx="84" cy="128" r="3" fill="#F5C451" />
            <circle cx="52" cy="108" r="3" fill="#E879F9" />
            <circle cx="46" cy="134" r="2.5" fill="#A855F7" />
            <defs>
              <linearGradient
                id="codexCircuitBottomRight"
                x1="220"
                y1="180"
                x2="45"
                y2="90"
                gradientUnits="userSpaceOnUse"
              >
                <stop stopColor="#F5C451" />
                <stop offset="0.5" stopColor="#D946EF" />
                <stop offset="1" stopColor="#7C3AED" />
              </linearGradient>
            </defs>
          </svg>

          {/* Subtle top gold light line */}
          <div
            className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-amber-300/80 to-transparent"
            aria-hidden="true"
          />

          {/* Top-right Close (X) button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rewards popup"
            className="absolute right-2.5 top-2.5 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-amber-300/40 bg-[#0D142B]/90 text-white shadow-[0_0_16px_rgba(232,121,249,0.28)] transition-all duration-200 hover:scale-105 hover:border-amber-300 hover:bg-[#192347] hover:text-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 cursor-pointer sm:right-3 sm:top-3"
          >
            <X className="h-4 w-4" strokeWidth={2.4} />
          </button>

          {/* Content wrapper */}
          <div className="relative z-10 px-3.5 pb-3.5 pt-3.5 sm:px-5 sm:pb-5 sm:pt-4.5">
            {/* Codex Skills brand signature */}
            <div className="mb-1.5 flex items-center justify-center gap-1.5 pr-8 sm:pr-0">
              <span className="flex h-5 w-5 items-center justify-center rounded border border-amber-300/45 bg-gradient-to-br from-amber-300/20 via-fuchsia-500/20 to-purple-700/30 text-amber-300">
                <Award className="h-3 w-3" />
              </span>
              <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-amber-200/90">
                CODEX SKILLS
              </span>
            </div>

            {/* Header copy */}
            <div className="mx-auto max-w-lg text-center">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.24em] text-amber-300">
                {settings.eyebrow}
              </p>

              <h2
                id="codex-rewards-popup-title"
                className="mt-1 bg-gradient-to-b from-white via-[#FFF2C6] to-[#E5A92E] bg-clip-text font-serif text-lg font-extrabold uppercase leading-[1.12] tracking-[0.04em] text-transparent drop-shadow-[0_2px_14px_rgba(245,196,81,0.25)] sm:text-2xl"
              >
                {settings.heading}
              </h2>

              <div
                className="mx-auto mt-1.5 h-[1.5px] w-16 rounded-full bg-gradient-to-r from-fuchsia-500 via-amber-300 to-purple-500"
                aria-hidden="true"
              />

              <p
                id="codex-rewards-popup-subtitle"
                className="mt-1.5 text-xs font-medium leading-snug text-[#D8DFF8] sm:text-[13px]"
              >
                {settings.subheading}
              </p>
            </div>

            {/* 3 Reward Cards — horizontal compact rows on mobile, compact 3-col grid on desktop */}
            <div className="mt-3 grid grid-cols-1 gap-2 sm:mt-4 md:grid-cols-3 md:gap-2.5">
              {settings.cards.map((card) => {
                const art = CARD_ARTWORK[card.key];
                const FallbackIcon = art.Icon;
                const imgFailed = Boolean(failedImages[card.key]);

                return (
                  <article
                    key={card.key}
                    className="group relative flex flex-row items-center gap-3 overflow-hidden rounded-xl border border-purple-400/25 bg-[linear-gradient(180deg,rgba(17,24,52,0.92)_0%,rgba(9,13,30,0.96)_100%)] p-2 shadow-[0_8px_20px_rgba(3,5,14,0.48)] transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-300/55 hover:shadow-[0_12px_26px_rgba(168,85,247,0.24)] md:flex-col md:items-stretch md:gap-0 md:p-2.5"
                  >
                    {/* Subtle card corner glow */}
                    <div
                      className={`pointer-events-none absolute -right-8 -top-8 h-20 w-20 rounded-full bg-gradient-to-br ${art.accentClass} opacity-40 blur-2xl transition-opacity duration-200 group-hover:opacity-70`}
                      aria-hidden="true"
                    />

                    {/* Reward Artwork */}
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-amber-300/20 bg-[#070B19] md:h-24 md:w-full">
                      {!imgFailed ? (
                        <img
                          src={art.src}
                          alt={art.alt}
                          loading="lazy"
                          decoding="async"
                          onError={() =>
                            setFailedImages((prev) => ({
                              ...prev,
                              [card.key]: true,
                            }))
                          }
                          className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.04]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#121B3D] via-[#1E143D] to-[#0A0F24]">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-300/45 bg-amber-400/10 text-amber-300">
                            <FallbackIcon className="h-4 w-4" />
                          </div>
                        </div>
                      )}
                      <div
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090D1E]/70 via-transparent to-transparent"
                        aria-hidden="true"
                      />
                    </div>

                    {/* Card Text */}
                    <div className="relative flex min-w-0 flex-1 flex-col text-left md:mt-2 md:text-center">
                      <h3 className="text-[11.5px] font-extrabold uppercase leading-tight tracking-[0.05em] text-amber-300 sm:text-xs">
                        {card.title}
                      </h3>
                      <p className="mt-1 text-[11px] leading-snug text-[#CBD5F0]">
                        {card.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Bottom Banner */}
            <div className="relative mt-3 overflow-hidden rounded-xl border border-amber-300/45 bg-[linear-gradient(90deg,rgba(168,85,247,0.24)_0%,rgba(217,70,239,0.24)_35%,rgba(245,196,81,0.22)_70%,rgba(168,85,247,0.24)_100%)] px-3 py-2 text-center shadow-[0_0_20px_rgba(245,196,81,0.14)] sm:mt-3.5 sm:px-4">
              <div className="flex items-center justify-center gap-1.5">
                <Sparkles
                  className="hidden h-3.5 w-3.5 shrink-0 text-amber-300 sm:block"
                  aria-hidden="true"
                />
                <p className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[#FFF3C9] sm:text-xs">
                  {settings.bottomBanner}
                </p>
                <Sparkles
                  className="hidden h-3.5 w-3.5 shrink-0 text-fuchsia-300 sm:block"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
