import { useEffect, useRef } from 'react';

interface RealisticSnowfallProps {
  density?: 'subtle' | 'rich' | 'abundant';
  tone?: 'dark-bg' | 'mixed';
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
  depth: number; // 0 = distant micro crystal, 1 = mid soft flake, 2 = foreground bokeh, 3 = delicate 6-point crystal
  rotation: number;
  rotationSpeed: number;
  warmTint: boolean;
}

function createFlake(
  width: number,
  height: number,
  initialScatter: boolean
): SnowflakeParticle {
  const roll = Math.random();
  const depth = roll < 0.44 ? 0 : roll < 0.76 ? 1 : roll < 0.9 ? 2 : 3;

  const radius =
    depth === 0
      ? 0.8 + Math.random() * 1.0
      : depth === 1
      ? 1.7 + Math.random() * 1.6
      : depth === 2
      ? 3.2 + Math.random() * 2.8
      : 3.4 + Math.random() * 2.6;

  const speedY =
    depth === 0
      ? 16 + Math.random() * 16
      : depth === 1
      ? 28 + Math.random() * 24
      : depth === 2
      ? 44 + Math.random() * 28
      : 22 + Math.random() * 18;

  const opacity =
    depth === 0
      ? 0.28 + Math.random() * 0.34
      : depth === 1
      ? 0.52 + Math.random() * 0.36
      : depth === 2
      ? 0.2 + Math.random() * 0.24
      : 0.48 + Math.random() * 0.34;

  return {
    x: Math.random() * width,
    y: initialScatter
      ? Math.random() * height
      : -radius * 3 - Math.random() * 32,
    radius,
    speedY,
    driftAmplitude:
      depth === 0
        ? 8 + Math.random() * 10
        : depth === 1
        ? 16 + Math.random() * 18
        : 22 + Math.random() * 24,
    driftFrequency: 0.38 + Math.random() * 0.6,
    phase: Math.random() * Math.PI * 2,
    opacity,
    depth,
    rotation: Math.random() * Math.PI * 2,
    rotationSpeed: (Math.random() - 0.5) * 0.9,
    warmTint: Math.random() < 0.16,
  };
}

function drawCrystalStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  strokeStyle: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = Math.max(0.75, radius * 0.18);
  ctx.lineCap = 'round';

  for (let i = 0; i < 3; i += 1) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(-radius, 0);
    ctx.lineTo(radius, 0);
    ctx.stroke();

    // Fine crystalline side branches
    const branchPos = radius * 0.55;
    const branchLen = radius * 0.28;
    ctx.beginPath();
    ctx.moveTo(branchPos, 0);
    ctx.lineTo(branchPos + branchLen * 0.65, branchLen * 0.7);
    ctx.moveTo(branchPos, 0);
    ctx.lineTo(branchPos + branchLen * 0.65, -branchLen * 0.7);
    ctx.moveTo(-branchPos, 0);
    ctx.lineTo(-branchPos - branchLen * 0.65, branchLen * 0.7);
    ctx.moveTo(-branchPos, 0);
    ctx.lineTo(-branchPos - branchLen * 0.65, -branchLen * 0.7);
    ctx.stroke();
  }
  ctx.restore();
}

export function RealisticSnowfall({
  density = 'rich',
  tone = 'dark-bg',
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
    const isLowEndDevice =
      typeof navigator !== 'undefined' &&
      ((typeof navigator.hardwareConcurrency === 'number' &&
        navigator.hardwareConcurrency <= 2) ||
        Boolean(
          (navigator as Navigator & { connection?: { saveData?: boolean } })
            .connection?.saveData
        ));
    const shouldAnimate = !prefersReducedMotion && !isLowEndDevice;

    let width = 0;
    let height = 0;
    let flakes: SnowflakeParticle[] = [];
    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;

    const computeCount = (w: number, h: number) => {
      if (isLowEndDevice) {
        return 14;
      }
      const isMobile = w < 640;
      const area = (w * h) / 10000;
      if (isMobile) {
        if (density === 'abundant') {
          return Math.max(48, Math.min(78, Math.round(area * 1.9)));
        }
        return Math.max(20, Math.min(38, Math.round(area * 1.0)));
      }
      if (density === 'abundant') {
        return Math.max(70, Math.min(210, Math.round(area * 2.45)));
      }
      if (density === 'rich') {
        return Math.max(52, Math.min(155, Math.round(area * 1.85)));
      }
      return Math.max(32, Math.min(95, Math.round(area * 1.05)));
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

      // Organic winter breeze with secondary cross-gust
      const windGust =
        Math.sin(elapsed * 0.32) * 14 + Math.cos(elapsed * 0.17) * 8;

      for (let i = 0; i < flakes.length; i += 1) {
        const f = flakes[i];
        if (!prefersReducedMotion) {
          f.y += f.speedY * dtSec;
          f.rotation += f.rotationSpeed * dtSec;
          const sway =
            Math.sin(elapsed * f.driftFrequency + f.phase) *
            f.driftAmplitude *
            dtSec;
          const depthFactor =
            f.depth === 0 ? 0.38 : f.depth === 1 ? 0.72 : f.depth === 3 ? 0.6 : 1.05;
          f.x += sway + windGust * depthFactor * dtSec;

          if (f.y > height + f.radius * 4) {
            flakes[i] = createFlake(width, height, false);
            continue;
          }
          if (f.x > width + f.radius * 5) f.x = -f.radius * 4;
          if (f.x < -f.radius * 5) f.x = width + f.radius * 4;
        }

        const r = f.radius;
        const opacityScale = tone === 'mixed' ? 0.68 : 1;
        const alpha = Math.min(1, f.opacity * opacityScale);

        // In mixed-background mode (over both light & dark sections), use cool glacier-ice sky tint
        const baseColor =
          tone === 'mixed'
            ? '147, 197, 253'
            : f.warmTint
            ? '255, 248, 228'
            : '240, 249, 255';

        if (f.depth === 3) {
          drawCrystalStar(
            ctx,
            f.x,
            f.y,
            r,
            f.rotation,
            `rgba(${baseColor}, ${alpha.toFixed(3)})`
          );
        } else if (f.depth === 0) {
          ctx.fillStyle = `rgba(${baseColor}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const grad = ctx.createRadialGradient(
            f.x,
            f.y,
            0,
            f.x,
            f.y,
            r * 1.5
          );
          grad.addColorStop(0, `rgba(${baseColor}, ${alpha.toFixed(3)})`);
          grad.addColorStop(
            0.55,
            `rgba(${baseColor}, ${(alpha * 0.52).toFixed(3)})`
          );
          grad.addColorStop(1, `rgba(${baseColor}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(f.x, f.y, r * 1.5, 0, Math.PI * 2);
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
            if (!shouldAnimate) drawFrame(0);
          })
        : null;
    observer?.observe(canvas);

    if (!shouldAnimate) {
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
  }, [density, tone]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
