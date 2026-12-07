import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Lightbulb,
  X,
} from 'lucide-react';
import type { TourStep } from '../data/tourData';

interface GuidedTourOverlayProps {
  active: boolean;
  currentStep: TourStep;
  totalSteps: number;
  onNext: () => void;
  onPrev: () => void;
  onSkip: () => void;
}

interface CardCoords {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
  transform?: string;
}

export function GuidedTourOverlay({
  active,
  currentStep,
  totalSteps,
  onNext,
  onPrev,
  onSkip,
}: GuidedTourOverlayProps) {
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardPlacement, setCardPlacement] = useState<CardCoords>({});

  // Locate and track target element bounding box
  useEffect(() => {
    if (!active) {
      setTargetRect(null);
      return;
    }

    let retryCount = 0;
    const maxRetries = 15;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;

    const locateTarget = () => {
      const el = document.querySelector(currentStep.targetSelector);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const updateRect = () => {
          const rect = el.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            setTargetRect(rect);
          }
        };
        updateRect();
        // Give time for smooth scrolling to settle
        settleTimer = setTimeout(updateRect, 300);
      } else if (retryCount < maxRetries) {
        retryCount += 1;
        retryTimer = setTimeout(locateTarget, 100);
      } else {
        // Fallback to center if element not in DOM
        setTargetRect(null);
      }
    };

    locateTarget();

    const handleScrollOrResize = () => {
      const el = document.querySelector(currentStep.targetSelector);
      if (el) {
        const rect = el.getBoundingClientRect();
        setTargetRect(rect);
      }
    };

    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);

    return () => {
      if (retryTimer) clearTimeout(retryTimer);
      if (settleTimer) clearTimeout(settleTimer);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [active, currentStep]);

  // Keyboard navigation
  useEffect(() => {
    if (!active) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        onNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (currentStep.stepNumber > 1) {
          onPrev();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onSkip();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [active, currentStep, onNext, onPrev, onSkip]);

  // Calculate card position on desktop relative to targetRect
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isMobile = window.innerWidth < 640;
    if (isMobile || !targetRect) {
      setCardPlacement({});
      return;
    }

    const cardWidth = 420;
    const cardHeight = 260;
    const margin = 16;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let preferred = currentStep.preferredPlacement || 'bottom';
    const spaceBelow = vh - targetRect.bottom;
    const spaceAbove = targetRect.top;

    if (preferred === 'bottom' && spaceBelow < cardHeight + margin && spaceAbove > cardHeight) {
      preferred = 'top';
    } else if (preferred === 'top' && spaceAbove < cardHeight + margin && spaceBelow > cardHeight) {
      preferred = 'bottom';
    }

    const coords: CardCoords = {};
    if (preferred === 'top') {
      coords.top = Math.max(margin, targetRect.top - cardHeight - margin);
      coords.left = Math.min(
        vw - cardWidth - margin,
        Math.max(margin, targetRect.left + targetRect.width / 2 - cardWidth / 2)
      );
    } else if (preferred === 'bottom') {
      coords.top = Math.min(vh - cardHeight - margin, targetRect.bottom + margin);
      coords.left = Math.min(
        vw - cardWidth - margin,
        Math.max(margin, targetRect.left + targetRect.width / 2 - cardWidth / 2)
      );
    } else if (preferred === 'left') {
      coords.left = Math.max(margin, targetRect.left - cardWidth - margin);
      coords.top = Math.min(
        vh - cardHeight - margin,
        Math.max(margin, targetRect.top + targetRect.height / 2 - cardHeight / 2)
      );
    } else {
      coords.top = Math.min(vh - cardHeight - margin, targetRect.bottom + margin);
      coords.left = Math.min(
        vw - cardWidth - margin,
        Math.max(margin, targetRect.left + targetRect.width / 2 - cardWidth / 2)
      );
    }

    setCardPlacement(coords);
  }, [targetRect, currentStep]);

  if (!active) return null;

  const isLastStep = currentStep.stepNumber === totalSteps;
  const progressPercent = Math.round((currentStep.stepNumber / totalSteps) * 100);

  return (
    <div className="fixed inset-0 z-50 pointer-events-none select-none">
      {/* Dark backdrop cutout with spotlight */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-auto"
        aria-hidden="true"
      >
        <defs>
          <mask id="codexTourMask">
            <rect width="100%" height="100%" fill="white" />
            {targetRect && (
              <rect
                x={targetRect.left - 6}
                y={targetRect.top - 6}
                width={targetRect.width + 12}
                height={targetRect.height + 12}
                rx={14}
                ry={14}
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="#0D101B"
          fillOpacity={0.72}
          mask="url(#codexTourMask)"
          onClick={onNext}
        />
      </svg>

      {/* Target Glowing Pulsing Ring */}
      {targetRect && (
        <div
          className="fixed pointer-events-none transition-all duration-300 ease-out rounded-2xl border-2 border-[#FB3768] shadow-[0_0_0_4px_rgba(251,55,104,0.35),0_0_35px_rgba(194,24,91,0.55)] z-50"
          style={{
            top: targetRect.top - 6,
            left: targetRect.left - 6,
            width: targetRect.width + 12,
            height: targetRect.height + 12,
          }}
        >
          {/* Animated beacon badge */}
          <span className="absolute -top-3.5 -right-3.5 flex h-7 w-7">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FB3768] opacity-75"></span>
            <span className="relative inline-flex rounded-full h-7 w-7 bg-gradient-to-br from-[#FB3768] to-[#9A144A] text-white text-xs font-black items-center justify-center shadow-md">
              {currentStep.stepNumber}
            </span>
          </span>
        </div>
      )}

      {/* Explanation Tooltip Card */}
      <div
        ref={cardRef}
        role="dialog"
        aria-label={`Tour step ${currentStep.stepNumber} of ${totalSteps}: ${currentStep.title}`}
        className="pointer-events-auto fixed z-50 transition-all duration-300 ease-out w-[calc(100vw-2rem)] sm:w-[430px] max-w-lg"
        style={
          cardPlacement.top !== undefined
            ? {
                top: `${cardPlacement.top}px`,
                left: `${cardPlacement.left}px`,
              }
            : {
                bottom: '1rem',
                left: '50%',
                transform: 'translateX(-50%)',
              }
        }
      >
        <div className="bg-white border-2 border-[#F3DCE7] rounded-3xl shadow-2xl overflow-hidden p-5 sm:p-6 backdrop-blur-xl">
          {/* Card Header & Step Counter */}
          <div className="flex items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#FDF2F6] border border-[#F3DCE7] text-[#9A144A] font-mono text-xs font-bold tabular-nums">
                Step {currentStep.stepNumber} of {totalSteps}
              </span>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748B] font-semibold truncate max-w-[170px]">
                {currentStep.category}
              </span>
            </div>

            <button
              type="button"
              onClick={onSkip}
              aria-label="Close tour"
              className="p-1 rounded-lg text-[#64748B] hover:text-[#9A144A] hover:bg-[#FDF2F6] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Animated Progress Bar */}
          <div className="h-1.5 w-full bg-[#F1F5F9] rounded-full overflow-hidden mb-4 border border-[#ECE8F0]">
            <div
              className="h-full bg-gradient-to-r from-[#FB3768] via-[#C2185B] to-[#9A144A] rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Title & Body */}
          <div className="space-y-2 mb-4">
            <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#0D1326] flex items-center gap-2">
              <Compass className="w-4 h-4 text-[#C2185B] shrink-0" />
              <span>{currentStep.title}</span>
            </h3>
            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
              {currentStep.description}
            </p>
          </div>

          {/* Helpful Tip */}
          {currentStep.tip && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 mb-4 flex items-start gap-2 text-xs text-amber-950">
              <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>Tip:</strong> {currentStep.tip}
              </span>
            </div>
          )}

          {/* Footer Navigation Buttons */}
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#ECE8F0]">
            <button
              type="button"
              onClick={onSkip}
              className="text-xs font-semibold text-[#64748B] hover:text-[#9A144A] transition-colors cursor-pointer"
            >
              Skip Tour
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentStep.stepNumber === 1}
                onClick={onPrev}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0D1326] hover:bg-[#FDF2F6] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Previous
              </button>

              <button
                type="button"
                onClick={onNext}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] hover:opacity-95 text-white text-xs font-bold shadow-sm transition-opacity cursor-pointer"
              >
                <span>{isLastStep ? 'Finish Tour' : 'Next'}</span>
                {isLastStep ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <ArrowRight className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
