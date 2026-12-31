import { useEffect, useRef } from 'react';

interface NewYearFireworksCanvasProps {
  active: boolean;
  /** How long to launch fireworks & confetti before fading out (ms). */
  durationMs?: number;
  /** Use 'fixed' for full-viewport overlay or 'absolute' inside a container. */
  mode?: 'fixed' | 'absolute';
  /** Lower density when rendered inside a banner or modal card. */
  density?: 'normal' | 'subtle';
  className?: string;
  onComplete?: () => void;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  alpha: number;
  trailX: number;
  trailY: number;
}

interface Rocket {
  x: number;
  y: number;
  vy: number;
  targetY: number;
  color: string;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rotation: number;
  vRot: number;
  color: string;
  swayPhase: number;
}

const FESTIVE_COLORS = [
  '#F5C451', // Rich gold
  '#FDE68A', // Champagne gold
  '#22D3EE', // Crisp cyan
  '#67E8F9', // Bright cyan
  '#38BDF8', // Sky blue
  '#FFFFFF', // Starlight white
];

export function NewYearFireworksCanvas({
  active,
  durationMs = 6500,
  mode = 'fixed',
  density = 'normal',
  className = '',
  onComplete,
}: NewYearFireworksCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!active || typeof window === 'undefined') return;

    const prefersReducedMotion =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      onCompleteRef.current?.();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let width = 0;
    let height = 0;

    const resize = () => {
      if (mode === 'fixed') {
        width = window.innerWidth;
        height = window.innerHeight;
      } else {
        const parent = canvas.parentElement;
        width = parent?.clientWidth || window.innerWidth;
        height = parent?.clientHeight || 420;
      }
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    const sparks: Spark[] = [];
    const rockets: Rocket[] = [];
    const confetti: ConfettiPiece[] = [];
    const isSubtle = density === 'subtle';
    const maxRockets = isSubtle ? 2 : 3;
    const maxConfetti = isSubtle ? 22 : 48;
    const sparkCountPerBurst = isSubtle ? 26 : 44;

    const spawnBurst = (cx: number, cy: number, color: string) => {
      const secondary =
        FESTIVE_COLORS[Math.floor(Math.random() * FESTIVE_COLORS.length)];
      for (let i = 0; i < sparkCountPerBurst; i++) {
        const angle =
          (Math.PI * 2 * i) / sparkCountPerBurst + (Math.random() - 0.5) * 0.25;
        const speed = (isSubtle ? 1.4 : 2.1) + Math.random() * (isSubtle ? 2.4 : 3.8);
        sparks.push({
          x: cx,
          y: cy,
          trailX: cx,
          trailY: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 44 + Math.random() * 28,
          size: 1.5 + Math.random() * 1.9,
          color: i % 3 === 0 ? secondary : color,
          alpha: 1,
        });
      }
    };

    const spawnRocket = () => {
      if (rockets.length >= maxRockets) return;
      rockets.push({
        x: width * (0.14 + Math.random() * 0.72),
        y: height + 10,
        vy: -(isSubtle ? 5.2 : 7.5 + Math.random() * 3.0),
        targetY: height * (0.14 + Math.random() * 0.34),
        color: FESTIVE_COLORS[Math.floor(Math.random() * FESTIVE_COLORS.length)],
      });
    };

    for (let i = 0; i < maxConfetti; i++) {
      confetti.push({
        x: Math.random() * width,
        y: -Math.random() * height * 0.85,
        vx: (Math.random() - 0.5) * 0.9,
        vy: 1.15 + Math.random() * 1.55,
        w: 4 + Math.random() * 4.5,
        h: 7 + Math.random() * 4.5,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.14,
        color: FESTIVE_COLORS[i % FESTIVE_COLORS.length],
        swayPhase: Math.random() * Math.PI * 2,
      });
    }

    // Immediate opening bursts for instant celebratory feedback
    spawnBurst(width * 0.25, height * 0.28, '#F5C451');
    spawnBurst(width * 0.75, height * 0.24, '#22D3EE');

    const startTime = performance.now();
    const fadeStartMs = Math.max(2000, durationMs - 1400);
    let lastRocketAt = startTime;
    let rafId = 0;
    let cancelled = false;

    const tick = (now: number) => {
      if (cancelled) return;
      const elapsed = now - startTime;

      ctx.clearRect(0, 0, width, height);

      const fadeProgress =
        elapsed <= fadeStartMs
          ? 0
          : Math.min(1, (elapsed - fadeStartMs) / Math.max(1, durationMs - fadeStartMs));
      const globalAlpha = Math.max(0, 1 - fadeProgress);

      if (elapsed < durationMs - 2000 && now - lastRocketAt > (isSubtle ? 980 : 680)) {
        spawnRocket();
        if (!isSubtle && Math.random() > 0.55) spawnRocket();
        lastRocketAt = now;
      }

      ctx.save();
      ctx.globalAlpha = globalAlpha;

      // Update & draw rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.y += r.vy;
        r.vy *= 0.992;

        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = r.color;
        ctx.fill();

        if (r.y <= r.targetY || r.vy >= -1.2) {
          spawnBurst(r.x, r.y, r.color);
          rockets.splice(i, 1);
        }
      }

      // Update & draw firework sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.trailX = s.x;
        s.trailY = s.y;
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.968;
        s.vy = s.vy * 0.968 + 0.055;
        s.life += 1;
        s.alpha = Math.max(0, 1 - s.life / s.maxLife);

        if (s.life >= s.maxLife) {
          sparks.splice(i, 1);
          continue;
        }

        ctx.globalAlpha = globalAlpha * s.alpha;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.trailX, s.trailY);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
      }

      // Update & draw lightweight fluttering confetti
      ctx.globalAlpha = globalAlpha * 0.88;
      for (let i = confetti.length - 1; i >= 0; i--) {
        const c = confetti[i];
        c.swayPhase += 0.05;
        c.x += c.vx + Math.sin(c.swayPhase) * 0.65;
        c.y += c.vy;
        c.rotation += c.vRot;

        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rotation);
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
        ctx.restore();

        if (c.y > height + 18) {
          if (elapsed < fadeStartMs - 1000) {
            c.y = -14;
            c.x = Math.random() * width;
          } else {
            confetti.splice(i, 1);
          }
        }
      }

      ctx.restore();

      if (elapsed >= durationMs || (fadeProgress >= 1 && sparks.length === 0)) {
        ctx.clearRect(0, 0, width, height);
        onCompleteRef.current?.();
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      ctx.clearRect(0, 0, width, height);
    };
  }, [active, durationMs, mode, density]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`${
        mode === 'fixed' ? 'fixed inset-0 z-[60]' : 'absolute inset-0 z-0'
      } pointer-events-none select-none ${className}`}
    />
  );
}
