import { useEffect, useRef } from 'react';
import { useNewYearThemeActive } from '../utils/newYearSchedule';

interface NewYearFireworksCanvasProps {
  active: boolean;
  /** Increment to trigger a fresh cracker volley without remounting the canvas. */
  replayKey?: number;
  /** How long the auto-launched cracker volley runs before calming down (ms). */
  durationMs?: number;
  /** Keep the overlay mounted after the volley so taps always pop sky crackers. */
  persistent?: boolean;
  /** Allow tapping/clicking anywhere on the viewport to pop a sky cracker (fixed mode only). */
  interactiveTap?: boolean;
  /** Use 'fixed' for full-viewport overlay or 'absolute' inside a container. */
  mode?: 'fixed' | 'absolute';
  /** Lower density when rendered inside a banner, modal, or form/dashboard view. */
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
  drag: number;
  gravity: number;
  crackle?: boolean;
  twinkle?: boolean;
}

interface Rocket {
  x: number;
  y: number;
  vy: number;
  vx: number;
  targetY: number;
  color: string;
  trail: Array<{ x: number; y: number }>;
  style: 'peony' | 'willow' | 'crackler';
}

interface BurstFlash {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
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

const FESTIVE_COLORS_DARK_LIGHT = [
  '#F5C451', // Rich gold
  '#F59E0B', // Deep amber gold (visible on white pages too)
  '#FDE68A', // Champagne gold
  '#06B6D4', // Vivid cyan
  '#22D3EE', // Bright cyan
  '#0284C7', // Crisp royal cyan-blue
  '#E11D48', // Festive crimson spark
];

export function NewYearFireworksCanvas({
  active,
  replayKey = 0,
  durationMs = 9500,
  persistent = false,
  interactiveTap = false,
  mode = 'fixed',
  density = 'normal',
  className = '',
  onComplete,
}: NewYearFireworksCanvasProps) {
  const newYearThemeActive = useNewYearThemeActive();
  const effectiveActive = active && newYearThemeActive;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const triggerVolleyRef = useRef<(() => void) | null>(null);

  // Trigger a fresh cracker volley when replayKey changes without tearing down the canvas
  useEffect(() => {
    if (effectiveActive && replayKey > 0) {
      triggerVolleyRef.current?.();
    }
  }, [effectiveActive, replayKey]);

  useEffect(() => {
    if (!effectiveActive || typeof window === 'undefined') return;

    const prefersReducedMotion =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      if (!persistent) onCompleteRef.current?.();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let width = 0;
    let height = 0;

    const applyCanvasSize = (w: number, h: number) => {
      width = Math.max(1, w);
      height = Math.max(1, h);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const resize = (force = false) => {
      let nextW: number;
      let nextH: number;
      if (mode === 'fixed') {
        nextW = window.innerWidth;
        // Pad height slightly on fixed mobile overlay so collapsing URL bars never clip or wipe
        nextH = window.innerHeight;
      } else {
        const parent = canvas.parentElement;
        nextW = parent?.clientWidth || window.innerWidth;
        nextH = parent?.clientHeight || 420;
      }

      if (!force && mode === 'fixed' && width > 0) {
        const widthChanged = Math.abs(nextW - width) > 2;
        const majorHeightChange = Math.abs(nextH - height) > 180;
        // Ignore mobile browser URL-bar height changes triggered during scroll!
        if (!widthChanged && !majorHeightChange) {
          return;
        }
      }

      applyCanvasSize(nextW, nextH);
    };

    resize(true);
    const onResize = () => resize(false);
    const onOrientation = () => {
      window.setTimeout(() => resize(true), 120);
    };
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onOrientation, { passive: true });

    const sparks: Spark[] = [];
    const rockets: Rocket[] = [];
    const flashes: BurstFlash[] = [];
    const rings: Array<{ x: number; y: number; r: number; maxR: number; color: string; alpha: number }> = [];
    const confetti: ConfettiPiece[] = [];

    const isSubtle = density === 'subtle';
    const maxRockets = isSubtle ? 2 : 4;
    const maxConfetti = isSubtle ? 18 : 38;
    const maxSparks = isSubtle ? 220 : 440;
    const styles: Array<'peony' | 'willow' | 'crackler'> = [
      'peony',
      'willow',
      'crackler',
    ];

    const pickColor = () =>
      FESTIVE_COLORS_DARK_LIGHT[
        Math.floor(Math.random() * FESTIVE_COLORS_DARK_LIGHT.length)
      ];

    const spawnCracklePop = (x: number, y: number, color: string) => {
      if (sparks.length >= maxSparks) return;
      const count = 4 + Math.floor(Math.random() * 4);
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 0.9 + Math.random() * 1.9;
        sparks.push({
          x,
          y,
          trailX: x,
          trailY: y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0,
          maxLife: 16 + Math.random() * 14,
          size: 1.1 + Math.random() * 1.1,
          color: i % 2 === 0 ? '#FFFFFF' : color,
          alpha: 1,
          drag: 0.93,
          gravity: 0.06,
          twinkle: true,
        });
      }
    };

    const spawnBurst = (
      cx: number,
      cy: number,
      color: string,
      style: 'peony' | 'willow' | 'crackler' = 'peony',
      isTap = false
    ) => {
      // Keep particles bounded so rapid taps stay silky smooth at 60fps
      if (sparks.length > maxSparks - 40) {
        sparks.splice(0, sparks.length - (maxSparks - 60));
      }

      const secondary = pickColor();
      const baseCount = isTap
        ? isSubtle
          ? 28
          : 44
        : style === 'willow'
        ? isSubtle
          ? 22
          : 36
        : isSubtle
        ? 26
        : 44;

      if (flashes.length < 12) {
        flashes.push({
          x: cx,
          y: cy,
          radius: 6,
          maxRadius: isTap ? 96 : isSubtle ? 54 : 84,
          color,
          alpha: isTap ? 0.72 : isSubtle ? 0.42 : 0.62,
        });
      }

      if (isTap && rings.length < 8) {
        rings.push({
          x: cx,
          y: cy,
          r: 6,
          maxR: isSubtle ? 64 : 108,
          color,
          alpha: 0.75,
        });
      }

      for (let i = 0; i < baseCount; i++) {
        const angle =
          (Math.PI * 2 * i) / baseCount + (Math.random() - 0.5) * 0.24;
        const speedBase =
          style === 'willow'
            ? isSubtle
              ? 1.5
              : 2.0
            : isTap
            ? 2.2
            : isSubtle
            ? 1.7
            : 2.4;
        const speedVar =
          style === 'willow'
            ? isSubtle
              ? 2.2
              : 3.4
            : isTap
            ? 4.6
            : isSubtle
            ? 2.6
            : 4.2;
        const speed = speedBase + Math.random() * speedVar;
        sparks.push({
          x: cx,
          y: cy,
          trailX: cx,
          trailY: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife:
            style === 'willow'
              ? 56 + Math.random() * 32
              : 42 + Math.random() * 26,
          size:
            style === 'willow'
              ? 1.5 + Math.random() * 1.4
              : isTap
              ? 2.0 + Math.random() * 2.1
              : 1.8 + Math.random() * 2.0,
          color:
            style === 'willow'
              ? i % 4 === 0
                ? '#FDE68A'
                : '#F59E0B'
              : i % 3 === 0
              ? secondary
              : color,
          alpha: 1,
          drag: style === 'willow' ? 0.976 : 0.962,
          gravity: style === 'willow' ? 0.088 : 0.052,
          crackle: style === 'crackler' && i % 4 === 0,
          twinkle: style === 'crackler' || isTap || i % 5 === 0,
        });
      }

      if (!isSubtle && (style === 'peony' || isTap)) {
        const innerCount = isTap ? 18 : 14;
        for (let j = 0; j < innerCount; j++) {
          const angle = (Math.PI * 2 * j) / innerCount;
          const speed = 1.0 + Math.random() * 1.7;
          sparks.push({
            x: cx,
            y: cy,
            trailX: cx,
            trailY: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 0,
            maxLife: 28 + Math.random() * 14,
            size: 1.6,
            color: j % 2 === 0 ? '#FFFFFF' : '#FDE68A',
            alpha: 1,
            drag: 0.95,
            gravity: 0.04,
            twinkle: true,
          });
        }
      }
    };

    const spawnRocket = (limit = maxRockets) => {
      if (rockets.length >= limit) return;
      const style = styles[Math.floor(Math.random() * styles.length)];
      rockets.push({
        x: width * (0.08 + Math.random() * 0.84),
        y: height + 10,
        vx: (Math.random() - 0.5) * 1.4,
        vy: -(isSubtle ? 6.2 : 8.2 + Math.random() * 3.4),
        targetY: height * (0.12 + Math.random() * 0.36),
        color: pickColor(),
        trail: [],
        style,
      });
    };

    const seedConfetti = () => {
      if (confetti.length >= maxConfetti) return;
      const needed = maxConfetti - confetti.length;
      for (let i = 0; i < needed; i++) {
        confetti.push({
          x: Math.random() * width,
          y: -Math.random() * height * 0.85,
          vx: (Math.random() - 0.5) * 0.95,
          vy: 1.2 + Math.random() * 1.6,
          w: 4.5 + Math.random() * 4.5,
          h: 7.5 + Math.random() * 4.5,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.14,
          color: FESTIVE_COLORS_DARK_LIGHT[i % FESTIVE_COLORS_DARK_LIGHT.length],
          swayPhase: Math.random() * Math.PI * 2,
        });
      }
    };

    let volleyStart = performance.now();
    let lastRocketAt = volleyStart;
    let lastAmbientAt = volleyStart;
    let rafId = 0;
    let cancelled = false;
    const fadeStartMs = Math.max(2400, durationMs - 1800);

    const launchOpeningVolley = () => {
      volleyStart = performance.now();
      lastRocketAt = volleyStart;
      seedConfetti();
      spawnBurst(width * 0.18, height * 0.28, '#F59E0B', 'peony');
      spawnBurst(width * 0.82, height * 0.24, '#06B6D4', 'crackler');
      if (!isSubtle) {
        spawnBurst(width * 0.5, height * 0.2, '#F5C451', 'willow');
      }
      ensureLoop();
    };

    const tick = (now: number) => {
      if (cancelled) return;

      if (document.hidden) {
        rafId = 0;
        return;
      }

      const elapsed = now - volleyStart;
      ctx.clearRect(0, 0, width, height);

      // In persistent mode, never fade to 0 — keep bright full opacity for taps & ambient sky crackers
      const fadeProgress = persistent
        ? 0
        : elapsed <= fadeStartMs
        ? 0
        : Math.min(
            1,
            (elapsed - fadeStartMs) / Math.max(1, durationMs - fadeStartMs)
          );
      const globalAlpha = Math.max(0, 1 - fadeProgress);

      const inOpeningVolley = elapsed < durationMs - 2200;
      const interval = isSubtle ? 920 : 580;

      if (inOpeningVolley && now - lastRocketAt > interval) {
        spawnRocket(maxRockets);
        if (!isSubtle && Math.random() > 0.45) spawnRocket(maxRockets);
        lastRocketAt = now;
      } else if (persistent && !inOpeningVolley) {
        // Gentle continuous ambient sky crackers across the entire website while scrolling/browsing
        const ambientInterval = isSubtle ? 3200 : 1900;
        if (now - lastAmbientAt > ambientInterval) {
          spawnRocket(isSubtle ? 1 : 2);
          lastAmbientAt = now;
        }
      }

      ctx.save();
      ctx.globalAlpha = globalAlpha;

      // Draw expanding shockwave rings for tapped sky crackers
      for (let i = rings.length - 1; i >= 0; i--) {
        const rg = rings[i];
        rg.r += (rg.maxR - rg.r) * 0.14;
        rg.alpha *= 0.88;
        if (rg.alpha <= 0.03) {
          rings.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = globalAlpha * rg.alpha;
        ctx.strokeStyle = rg.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw burst glow flashes
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.radius += (f.maxRadius - f.radius) * 0.18;
        f.alpha *= 0.86;
        if (f.alpha <= 0.02) {
          flashes.splice(i, 1);
          continue;
        }
        const grad = ctx.createRadialGradient(
          f.x,
          f.y,
          0,
          f.x,
          f.y,
          f.radius
        );
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(0.32, f.color);
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = globalAlpha * f.alpha;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Update & draw rising rockets with glowing ember tails
      ctx.globalAlpha = globalAlpha;
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 7) r.trail.shift();

        r.x += r.vx;
        r.y += r.vy;
        r.vy *= 0.99;

        for (let t = 0; t < r.trail.length; t++) {
          const pt = r.trail[t];
          const frac = (t + 1) / r.trail.length;
          ctx.globalAlpha = globalAlpha * frac * 0.65;
          ctx.fillStyle = t > r.trail.length - 3 ? '#FDE68A' : r.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 1.1 + frac * 1.4, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalAlpha = globalAlpha;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = r.color;
        ctx.fill();

        if (r.y <= r.targetY || r.vy >= -1.4) {
          spawnBurst(r.x, r.y, r.color, r.style);
          rockets.splice(i, 1);
        }
      }

      // Update & draw cracker sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.trailX = s.x;
        s.trailY = s.y;
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= s.drag;
        s.vy = s.vy * s.drag + s.gravity;
        s.life += 1;
        s.alpha = Math.max(0, 1 - s.life / s.maxLife);

        if (s.crackle && s.life > s.maxLife * 0.72) {
          s.crackle = false;
          spawnCracklePop(s.x, s.y, s.color);
        }

        if (s.life >= s.maxLife) {
          sparks.splice(i, 1);
          continue;
        }

        const twinkleBoost =
          s.twinkle && s.life > s.maxLife * 0.45 && s.life % 4 < 2
            ? 0.45
            : 1;
        ctx.globalAlpha = globalAlpha * s.alpha * twinkleBoost;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.trailX, s.trailY);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
      }

      // Update & draw lightweight fluttering confetti
      ctx.globalAlpha = globalAlpha * 0.8;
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
          if (inOpeningVolley) {
            c.y = -14;
            c.x = Math.random() * width;
          } else {
            confetti.splice(i, 1);
          }
        }
      }

      ctx.restore();

      if (!persistent && (elapsed >= durationMs || (fadeProgress >= 1 && sparks.length === 0))) {
        ctx.clearRect(0, 0, width, height);
        rafId = 0;
        onCompleteRef.current?.();
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const ensureLoop = () => {
      if (cancelled || document.hidden || rafId !== 0) return;
      rafId = window.requestAnimationFrame(tick);
    };

    const handleVisibility = () => {
      if (!document.hidden) {
        ensureLoop();
      }
    };

    const handleTap = (e: PointerEvent) => {
      if (!interactiveTap || mode !== 'fixed') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const x = e.clientX;
      const y = e.clientY;
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;

      const style = styles[Math.floor(Math.random() * styles.length)];
      spawnBurst(x, y, pickColor(), style, true);
      ensureLoop();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    if (interactiveTap && mode === 'fixed') {
      window.addEventListener('pointerdown', handleTap, { passive: true });
    }

    triggerVolleyRef.current = launchOpeningVolley;
    launchOpeningVolley();

    return () => {
      cancelled = true;
      triggerVolleyRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onOrientation);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (interactiveTap && mode === 'fixed') {
        window.removeEventListener('pointerdown', handleTap);
      }
      ctx.clearRect(0, 0, width, height);
    };
  }, [effectiveActive, durationMs, persistent, interactiveTap, mode, density]);

  if (!effectiveActive) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`${
        mode === 'fixed'
          ? 'fixed inset-0 z-[60] w-full h-full'
          : 'absolute inset-0 z-0 w-full h-full'
      } pointer-events-none select-none print:hidden ${className}`}
    />
  );
}
