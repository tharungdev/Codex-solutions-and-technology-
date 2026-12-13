import { useEffect, useRef } from 'react';

interface RealisticSnowfallProps {
  density?: 'subtle' | 'rich';
  className?: string;
}

interface SnowflakeParticle {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftAmplitude: number;
  driftFrequency: number;
  phase: number;
  opacity: number;
  depth: number; // 0 = distant micro crystal, 1 = mid flake, 2 = soft foreground bokeh
  warmTint: boolean;
}

function createFlake(
  width: number,
  height: number,
  initialScatter: boolean
): SnowflakeParticle {
  const depthRoll = Math.random();
  const depth = depthRoll < 0.55 ? 0 : depthRoll < 0.88 ? 1 : 2;

  const radius =
    depth === 0
      ? 0.7 + Math.random() * 0.9
      : depth === 1
      ? 1.5 + Math.random() * 1.4
      : 3.0 + Math.random() * 2.4;

  const speedY =
    depth === 0
      ? 14 + Math.random() * 14
      : depth === 1
      ? 26 + Math.random() * 22
      : 42 + Math.random() * 26;

  const opacity =
    depth === 0
      ? 0.22 + Math.random() * 0.3
      : depth === 1
      ? 0.45 + Math.random() * 0.35
      : 0.16 + Math.random() * 0.22;

  return {
    x: Math.random() * width,
    y: initialScatter ? Math.random() * height : -radius * 3 - Math.random() * 24,
    radius,
    speedY,
    driftAmplitude:
      depth === 0
        ? 6 + Math.random() * 8
        : depth === 1
        ? 14 + Math.random() * 16
        : 20 + Math.random() * 22,
    driftFrequency: 0.35 + Math.random() * 0.55,
    phase: Math.random() * Math.PI * 2,
    opacity,
    depth,
    warmTint: Math.random() < 0.18,
  };
}

export function RealisticSnowfall({
  density = 'subtle',
  className = '',
}: RealisticSnowfallProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let flakes: SnowflakeParticle[] = [];
    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;

    const computeCount = (w: number, h: number) => {
      const area = (w * h) / 10000;
      const factor = density === 'rich' ? 1.55 : 0.72;
      const maxCount = density === 'rich' ? 115 : 68;
      const minCount = density === 'rich' ? 38 : 22;
      return Math.max(minCount, Math.min(maxCount, Math.round(area * factor)));
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = computeCount(width, height);
      if (flakes.length === 0) {
        flakes = Array.from({ length: targetCount }, () =>
          createFlake(width, height, true)
        );
      } else if (flakes.length < targetCount) {
        while (flakes.length < targetCount) {
          flakes.push(createFlake(width, height, true));
        }
      } else if (flakes.length > targetCount) {
        flakes = flakes.slice(0, targetCount);
      }
    };

    const drawFrame = (dtSec: number) => {
      if (width === 0 || height === 0) return;
      ctx.clearRect(0, 0, width, height);

      // Gentle ambient winter breeze gust
      const windGust =
        Math.sin(elapsed * 0.28) * 11 + Math.cos(elapsed * 0.13) * 6;

      for (let i = 0; i < flakes.length; i += 1) {
        const f = flakes[i];
        if (!prefersReducedMotion) {
          f.y += f.speedY * dtSec;
          const sway =
            Math.sin(elapsed * f.driftFrequency + f.phase) *
            f.driftAmplitude *
            dtSec;
          const depthWind =
            windGust * (f.depth === 0 ? 0.35 : f.depth === 1 ? 0.7 : 1.0) * dtSec;
          f.x += sway + depthWind;

          if (f.y > height + f.radius * 3) {
            flakes[i] = createFlake(width, height, false);
            continue;
          }
          if (f.x > width + f.radius * 4) f.x = -f.radius * 3;
          if (f.x < -f.radius * 4) f.x = width + f.radius * 3;
        }

        const r = f.radius;
        const baseColor = f.warmTint ? '255, 247, 224' : '236, 246, 255';

        if (f.depth === 0) {
          ctx.fillStyle = `rgba(${baseColor}, ${f.opacity.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Soft radial bokeh falloff for realistic photographic depth of field
          const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r * 1.45);
          grad.addColorStop(0, `rgba(${baseColor}, ${f.opacity.toFixed(3)})`);
          grad.addColorStop(
            0.55,
            `rgba(${baseColor}, ${(f.opacity * 0.55).toFixed(3)})`
          );
          grad.addColorStop(1, `rgba(${baseColor}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(f.x, f.y, r * 1.45, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    resize();
    drawFrame(0);

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            resize();
            if (prefersReducedMotion) drawFrame(0);
          })
        : null;
    observer?.observe(canvas);

    if (prefersReducedMotion) {
      return () => {
        observer?.disconnect();
      };
    }

    const tick = (now: number) => {
      if (document.visibilityState === 'visible') {
        const dtSec = Math.min((now - lastTs) / 1000, 0.05);
        elapsed += dtSec;
        drawFrame(dtSec);
      }
      lastTs = now;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
