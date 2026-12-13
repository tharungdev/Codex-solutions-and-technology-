import { useRef, type MouseEvent, type ReactNode } from 'react';

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
}

/**
 * Cursor-tracking spotlight container using CSS custom properties so hover
 * illumination runs smoothly on the GPU without triggering React re-renders.
 */
export function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(29, 111, 165, 0.14)',
}: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--spot-x', `${event.clientX - rect.left}px`);
    el.style.setProperty('--spot-y', `${event.clientY - rect.top}px`);
    el.style.setProperty('--spot-color', spotlightColor);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      className={`codex-spotlight-card ${className}`}
    >
      <div className="relative z-[2] h-full flex flex-col justify-between">
        {children}
      </div>
    </div>
  );
}
