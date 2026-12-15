import { BRAND_ASSETS, CODEX_ENTERPRISE } from '../data/curriculum';

export interface ReelChapter {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  narration: string;
  startSec: number;
  endSec: number;
}

export const SCENE_DURATION_SEC = 10;
export const REEL_DURATION_SEC = SCENE_DURATION_SEC * 6; // 60 seconds
export const REEL_WIDTH = 1920;
export const REEL_HEIGHT = 1080;

export const REEL_CHAPTERS: ReelChapter[] = [
  {
    id: 'vision',
    number: '01',
    title: 'Brand Vision',
    subtitle: 'Precision engineering for modern digital growth',
    narration:
      'Welcome to Codex Solutions and Technologies, where precision engineering builds digital systems made to scale.',
    startSec: 0,
    endSec: 10,
  },
  {
    id: 'capabilities',
    number: '02',
    title: 'Core Capabilities',
    subtitle: 'Eight end-to-end engineering & AI services',
    narration:
      'From custom websites and Android apps to AI automation and cloud platforms, we deliver eight complete technology services.',
    startSec: 10,
    endSec: 20,
  },
  {
    id: 'craft',
    number: '03',
    title: 'Product Craft',
    subtitle: 'Built for speed, security & seamless UX',
    narration:
      'Every product is built for fast performance, secure cloud architecture, smooth payments, and an effortless mobile experience.',
    startSec: 20,
    endSec: 30,
  },
  {
    id: 'global',
    number: '04',
    title: 'Global Delivery',
    subtitle: 'From Kanchipuram HQ to 10+ global markets',
    narration:
      'From our headquarters in Kanchipuram, Tamil Nadu, our engineering team delivers production software across ten global markets.',
    startSec: 30,
    endSec: 40,
  },
  {
    id: 'trust',
    number: '05',
    title: 'Verified Trust',
    subtitle: 'MSME registered & StartupTN recognized',
    narration:
      'Officially MSME registered and StartupTN recognized, Codex pairs verified enterprise trust with industry-ready technical training.',
    startSec: 40,
    endSec: 50,
  },
  {
    id: 'action',
    number: '06',
    title: 'Partner With Us',
    subtitle: 'Launch your next platform with Codex',
    narration:
      'Ready to launch your next website, mobile app, or digital platform? Partner with Codex Solutions and Technologies today.',
    startSec: 50,
    endSec: 60,
  },
];

export interface ReelRenderSettings {
  companyEmail: string;
  companyPhone: string;
  domainCount: number;
  showCaptions?: boolean;
}

export interface ReelBrandAssets {
  worldMap: HTMLImageElement | null;
  msmeLogo: HTMLImageElement | null;
  startupTnLogo: HTMLImageElement | null;
}

const WORLD_MAP_URL =
  '/assets/aistudio/istockphoto-1513137219-612x612_029b8b84.jpg';

export function loadReelBrandAssets(
  onReady: (assets: ReelBrandAssets) => void
): () => void {
  let cancelled = false;
  const assets: ReelBrandAssets = {
    worldMap: null,
    msmeLogo: null,
    startupTnLogo: null,
  };

  const loadOne = (
    src: string,
    key: keyof ReelBrandAssets
  ) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      assets[key] = img;
      onReady({ ...assets });
    };
    img.src = src;
  };

  loadOne(WORLD_MAP_URL, 'worldMap');
  loadOne(BRAND_ASSETS.msmeOfficial, 'msmeLogo');
  loadOne(BRAND_ASSETS.startupTn, 'startupTnLogo');

  return () => {
    cancelled = true;
  };
}

interface AmbientParticle {
  x: number;
  y: number;
  r: number;
  speedY: number;
  driftX: number;
  phase: number;
  alpha: number;
  gold: boolean;
}

const AMBIENT_PARTICLES: AmbientParticle[] = Array.from({ length: 76 }, (_, i) => {
  const seed = (i * 9301 + 49297) % 233280;
  const r1 = seed / 233280;
  const seed2 = (seed * 9301 + 49297) % 233280;
  const r2 = seed2 / 233280;
  const seed3 = (seed2 * 9301 + 49297) % 233280;
  const r3 = seed3 / 233280;
  return {
    x: r1 * REEL_WIDTH,
    y: r2 * REEL_HEIGHT,
    r: 1.1 + r3 * 2.7,
    speedY: 14 + r1 * 32,
    driftX: (r2 - 0.5) * 20,
    phase: r3 * Math.PI * 2,
    alpha: 0.14 + r3 * 0.4,
    gold: i % 8 === 0,
  };
});

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutExpo(t: number): number {
  const x = clamp01(t);
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function sceneEnvelope(localT: number, duration: number): number {
  const fadeIn = easeOutCubic(localT / 0.58);
  const fadeOut = easeOutCubic((duration - localT) / 0.55);
  return Math.min(fadeIn, fadeOut);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/**
 * Draws text rising cleanly from a masked baseline clip (broadcast kinetic typography).
 */
function drawMaskedLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  lineHeight: number,
  progress: number,
  align: CanvasTextAlign = 'left'
) {
  const p = easeOutExpo(progress);
  ctx.save();
  ctx.textAlign = align;
  ctx.beginPath();
  ctx.rect(0, y - lineHeight * 0.92, REEL_WIDTH, lineHeight * 1.18);
  ctx.clip();
  ctx.globalAlpha *= p;
  ctx.fillText(text, x, y + (1 - p) * (lineHeight * 0.88));
  ctx.restore();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  align: CanvasTextAlign = 'left'
) {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      lines.push(line);
      line = words[i];
    } else {
      line = testLine;
    }
  }
  if (line) lines.push(line);

  ctx.save();
  ctx.textAlign = align;
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, x, y + idx * lineHeight);
  });
  ctx.restore();
}

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  t: number,
  sceneIndex: number,
  localT: number
) {
  // Deep Obsidian-to-Royal-Midnight studio backdrop
  const bg = ctx.createLinearGradient(0, 0, REEL_WIDTH, REEL_HEIGHT);
  bg.addColorStop(0, '#030914');
  bg.addColorStop(0.48, '#07172F');
  bg.addColorStop(1, '#0B2347');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, REEL_WIDTH, REEL_HEIGHT);

  // Volumetric studio light orbs
  const driftX = Math.sin(t * 0.32 + sceneIndex * 1.1) * 200;
  const driftY = Math.cos(t * 0.25 + sceneIndex * 0.8) * 90;

  const orb1 = ctx.createRadialGradient(
    REEL_WIDTH * 0.22 + driftX,
    REEL_HEIGHT * 0.2 + driftY,
    30,
    REEL_WIDTH * 0.22 + driftX,
    REEL_HEIGHT * 0.2 + driftY,
    720
  );
  orb1.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
  orb1.addColorStop(0.5, 'rgba(15, 76, 129, 0.13)');
  orb1.addColorStop(1, 'rgba(3, 9, 20, 0)');
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, REEL_WIDTH, REEL_HEIGHT);

  const orb2 = ctx.createRadialGradient(
    REEL_WIDTH * 0.8 - driftX * 0.65,
    REEL_HEIGHT * 0.72 - driftY * 0.55,
    30,
    REEL_WIDTH * 0.8 - driftX * 0.65,
    REEL_HEIGHT * 0.72 - driftY * 0.55,
    660
  );
  orb2.addColorStop(0, 'rgba(245, 196, 81, 0.14)');
  orb2.addColorStop(0.48, 'rgba(29, 111, 165, 0.11)');
  orb2.addColorStop(1, 'rgba(3, 9, 20, 0)');
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, REEL_WIDTH, REEL_HEIGHT);

  // Diagonal volumetric light beam sweeping softly across the stage
  ctx.save();
  const beamX = ((t * 140) % (REEL_WIDTH + 900)) - 450;
  const beamGrad = ctx.createLinearGradient(beamX, 0, beamX + 420, REEL_HEIGHT);
  beamGrad.addColorStop(0, 'rgba(186, 230, 253, 0)');
  beamGrad.addColorStop(0.5, 'rgba(186, 230, 253, 0.045)');
  beamGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(beamX, 0);
  ctx.lineTo(beamX + 340, 0);
  ctx.lineTo(beamX + 120, REEL_HEIGHT);
  ctx.lineTo(beamX - 220, REEL_HEIGHT);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Architectural blueprint grid
  ctx.save();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.042)';
  ctx.lineWidth = 1;
  const gridStep = 96;
  const offsetX = ((t * 12) % gridStep) - gridStep;
  for (let x = offsetX; x < REEL_WIDTH + gridStep; x += gridStep) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, REEL_HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y < REEL_HEIGHT; y += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(REEL_WIDTH, y);
    ctx.stroke();
  }
  ctx.restore();

  // Ambient crystalline winter particles
  ctx.save();
  for (const p of AMBIENT_PARTICLES) {
    const py = ((p.y + t * p.speedY) % (REEL_HEIGHT + 40)) - 20;
    const px =
      (p.x +
        Math.sin(t * 0.85 + p.phase) * 26 +
        t * p.driftX * 0.22 +
        REEL_WIDTH) %
      REEL_WIDTH;
    ctx.beginPath();
    ctx.arc(px, py, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.gold
      ? `rgba(245, 196, 81, ${p.alpha * 0.8})`
      : `rgba(224, 242, 254, ${p.alpha})`;
    ctx.fill();
  }
  ctx.restore();

  // Anamorphic light-wipe pulse on scene entry
  if (localT < 0.75) {
    const wipeP = easeOutExpo(localT / 0.75);
    const sweepX = -260 + wipeP * (REEL_WIDTH + 520);
    const flare = ctx.createLinearGradient(sweepX - 180, 0, sweepX + 180, 0);
    flare.addColorStop(0, 'rgba(56, 189, 248, 0)');
    flare.addColorStop(0.5, `rgba(186, 230, 253, ${(1 - wipeP) * 0.18})`);
    flare.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = flare;
    ctx.fillRect(sweepX - 180, 0, 360, REEL_HEIGHT);
  }

  // Subtle cinema edge vignette for depth
  const vignette = ctx.createRadialGradient(
    REEL_WIDTH * 0.5,
    REEL_HEIGHT * 0.48,
    REEL_WIDTH * 0.28,
    REEL_WIDTH * 0.5,
    REEL_HEIGHT * 0.5,
    REEL_WIDTH * 0.68
  );
  vignette.addColorStop(0, 'rgba(3, 9, 20, 0)');
  vignette.addColorStop(1, 'rgba(2, 6, 16, 0.55)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, REEL_WIDTH, REEL_HEIGHT);
}

function drawFrameChrome(
  ctx: CanvasRenderingContext2D,
  sceneIndex: number,
  t: number
) {
  const chapter = REEL_CHAPTERS[sceneIndex] ?? REEL_CHAPTERS[0];

  ctx.save();
  // Subtle top editorial brand bar
  ctx.fillStyle = 'rgba(224, 242, 254, 0.8)';
  ctx.font = '700 17px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('CODEX SOLUTIONS AND TECHNOLOGIES', 96, 68);

  const rightText = `${chapter.number} / 06   ·   ${chapter.title.toUpperCase()}`;
  const metrics = ctx.measureText(rightText);
  ctx.fillStyle = 'rgba(245, 196, 81, 0.92)';
  ctx.fillText(rightText, REEL_WIDTH - 96 - metrics.width, 68);

  // Crisp top hairline divider + sweeping glacier photon
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.15)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(96, 92);
  ctx.lineTo(REEL_WIDTH - 96, 92);
  ctx.stroke();

  const pulseX = 96 + ((t * 260) % (REEL_WIDTH - 192));
  const beam = ctx.createLinearGradient(pulseX - 130, 92, pulseX + 130, 92);
  beam.addColorStop(0, 'rgba(56, 189, 248, 0)');
  beam.addColorStop(0.5, 'rgba(245, 196, 81, 0.85)');
  beam.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.strokeStyle = beam;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(Math.max(96, pulseX - 130), 92);
  ctx.lineTo(Math.min(REEL_WIDTH - 96, pulseX + 130), 92);
  ctx.stroke();

  // Minimalist cinema corner reticles
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.34)';
  ctx.lineWidth = 1.8;
  const c = 22;
  ctx.beginPath();
  ctx.moveTo(44, 44 + c);
  ctx.lineTo(44, 44);
  ctx.lineTo(44 + c, 44);
  ctx.moveTo(REEL_WIDTH - 44 - c, 44);
  ctx.lineTo(REEL_WIDTH - 44, 44);
  ctx.lineTo(REEL_WIDTH - 44, 44 + c);
  ctx.stroke();

  ctx.restore();
}

function drawBroadcastCaptions(
  ctx: CanvasRenderingContext2D,
  sceneIndex: number,
  localT: number
) {
  const chapter = REEL_CHAPTERS[sceneIndex];
  if (!chapter) return;

  const alpha = sceneEnvelope(localT, SCENE_DURATION_SEC);
  ctx.save();
  ctx.globalAlpha = alpha;

  // Sleek cinema subtitle box positioned safely above player controls
  const boxW = 1440;
  const maxTextW = boxW - 72;
  ctx.font = '500 23px "Plus Jakarta Sans", system-ui, sans-serif';
  const needsWrap = ctx.measureText(chapter.narration).width > maxTextW;
  const boxH = needsWrap ? 86 : 64;
  const boxX = (REEL_WIDTH - boxW) / 2;
  const boxY = REEL_HEIGHT - (needsWrap ? 182 : 166);

  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 14);
  ctx.fillStyle = 'rgba(4, 11, 24, 0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.2)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  if (needsWrap) {
    wrapText(ctx, chapter.narration, REEL_WIDTH / 2, boxY + 34, maxTextW, 30, 'center');
  } else {
    ctx.textAlign = 'center';
    ctx.fillText(chapter.narration, REEL_WIDTH / 2, boxY + 40);
  }

  ctx.restore();
}

function drawCodexEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  progress: number,
  t: number
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Soft outer luminous halo
  const halo = ctx.createRadialGradient(0, 0, size * 0.2, 0, 0, size * 1.4);
  halo.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
  halo.addColorStop(0.6, 'rgba(245, 196, 81, 0.08)');
  halo.addColorStop(1, 'rgba(3, 9, 20, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, size * 1.4 * easeOutExpo(progress), 0, Math.PI * 2);
  ctx.fill();

  // Outer rotating precision ring
  ctx.save();
  ctx.rotate(t * 0.3);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
  ctx.lineWidth = 2;
  ctx.setLineDash([18, 12]);
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.9 * easeOutExpo(progress), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Inner counter-rotating champagne ring
  ctx.save();
  ctx.rotate(-t * 0.24);
  ctx.strokeStyle = 'rgba(245, 196, 81, 0.48)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([8, 18]);
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.72 * easeOutExpo(progress), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const s = size * easeOutExpo(progress);
  const half = s / 2;
  const grad = ctx.createLinearGradient(-half, -half, half, half);
  grad.addColorStop(0, '#0F4C81');
  grad.addColorStop(0.55, '#1D6FA5');
  grad.addColorStop(1, '#081D38');
  drawRoundedRect(ctx, -half, -half, s, s, s * 0.24);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
  ctx.stroke();

  // Stylized geometric "C" + gold spark
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(4, s * 0.085);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-s * 0.04, 0, s * 0.24, Math.PI * 0.28, Math.PI * 1.72);
  ctx.stroke();

  ctx.fillStyle = '#F5C451';
  ctx.beginPath();
  ctx.arc(s * 0.16, 0, s * 0.072, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// SCENE 1 (0–7s): Executive Brand Opening
function renderScene1Vision(
  ctx: CanvasRenderingContext2D,
  localT: number,
  t: number
) {
  const alpha = sceneEnvelope(localT, SCENE_DURATION_SEC);
  const zoom = 1.028 - easeOutCubic(localT / SCENE_DURATION_SEC) * 0.028;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(REEL_WIDTH / 2, REEL_HEIGHT / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-REEL_WIDTH / 2, -REEL_HEIGHT / 2);

  drawCodexEmblem(ctx, REEL_WIDTH * 0.5, 290, 146, localT / 1.35, t);

  ctx.fillStyle = '#38BDF8';
  ctx.font = '700 20px "JetBrains Mono", ui-monospace, monospace';
  drawMaskedLine(
    ctx,
    'OFFICIAL CORPORATE FILM  ·  TECHNOLOGY · INNOVATION · SKILLS',
    REEL_WIDTH * 0.5,
    438,
    30,
    (localT - 0.3) / 0.75,
    'center'
  );

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 84px "Plus Jakarta Sans", system-ui, sans-serif';
  drawMaskedLine(
    ctx,
    'Engineering Digital Systems',
    REEL_WIDTH * 0.5,
    542,
    98,
    (localT - 0.5) / 0.95,
    'center'
  );

  const titleGrad = ctx.createLinearGradient(520, 580, 1400, 640);
  titleGrad.addColorStop(0, '#E0F2FE');
  titleGrad.addColorStop(0.5, '#38BDF8');
  titleGrad.addColorStop(1, '#F5C451');
  ctx.fillStyle = titleGrad;
  drawMaskedLine(
    ctx,
    'Built to Scale Worldwide.',
    REEL_WIDTH * 0.5,
    638,
    98,
    (localT - 0.75) / 0.95,
    'center'
  );

  const p3 = easeOutCubic((localT - 1.2) / 0.85);
  ctx.save();
  ctx.globalAlpha = alpha * p3;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
  ctx.font = '500 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'Web Platforms  ·  Android & Mobile Apps  ·  AI Automation  ·  Cloud Systems  ·  IT Internships',
    REEL_WIDTH * 0.5,
    724 + (1 - p3) * 18
  );

  ctx.fillStyle = 'rgba(186, 230, 253, 0.75)';
  ctx.font = '600 19px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(
    `MSME REGISTERED (${CODEX_ENTERPRISE.udyamNumber})   ·   STARTUPTN RECOGNIZED   ·   KANCHIPURAM, INDIA`,
    REEL_WIDTH * 0.5,
    798 + (1 - p3) * 14
  );
  ctx.restore();

  ctx.restore();
}

// SCENE 2 (7–14s): 8 Core Engineering Capabilities
function renderScene2Capabilities(
  ctx: CanvasRenderingContext2D,
  localT: number,
  t: number
) {
  const alpha = sceneEnvelope(localT, SCENE_DURATION_SEC);
  ctx.save();
  ctx.globalAlpha = alpha;

  ctx.fillStyle = '#38BDF8';
  ctx.font = '700 19px "JetBrains Mono", ui-monospace, monospace';
  drawMaskedLine(ctx, '02. ENTERPRISE CAPABILITIES', 110, 174, 28, localT / 0.7);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 58px "Plus Jakarta Sans", system-ui, sans-serif';
  drawMaskedLine(
    ctx,
    'Eight Production Engineering Pillars',
    110,
    244,
    70,
    (localT - 0.15) / 0.85
  );

  ctx.fillStyle = 'rgba(203, 213, 225, 0.86)';
  ctx.font = '400 23px "Plus Jakarta Sans", system-ui, sans-serif';
  drawMaskedLine(
    ctx,
    'From responsive business websites to server-secured AI workflows — engineered end-to-end.',
    110,
    292,
    34,
    (localT - 0.35) / 0.8
  );

  const pillars = [
    { num: '01', name: 'Web Engineering', desc: 'React, TypeScript & SEO platforms' },
    { num: '02', name: 'Mobile Applications', desc: 'Android & cross-platform apps' },
    { num: '03', name: 'Custom Software', desc: 'CRMs, portals & enterprise tools' },
    { num: '04', name: 'UI / UX Architecture', desc: 'Accessible conversion systems' },
    { num: '05', name: 'AI Integration', desc: 'Smart server-secured workflows' },
    { num: '06', name: 'Process Automation', desc: 'Automated PDFs, QR & pipelines' },
    { num: '07', name: 'Cloud & Edge Systems', desc: 'Serverless APIs & payments' },
    { num: '08', name: 'Technical Consulting', desc: 'Security audits & stack advisory' },
  ];

  const cols = 4;
  const cardW = 404;
  const cardH = 216;
  const gapX = 28;
  const gapY = 26;
  const startX = 110;
  const startY = 346;

  const activeIdx = Math.floor((localT / 6.2) * pillars.length) % pillars.length;

  pillars.forEach((item, i) => {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const x = startX + col * (cardW + gapX);
    const y = startY + row * (cardH + gapY);

    const delay = 0.22 + i * 0.12;
    const p = easeOutExpo((localT - delay) / 0.72);
    const isHighlight = i === activeIdx;

    ctx.save();
    ctx.globalAlpha = alpha * p;
    ctx.translate(0, (1 - p) * 30);

    drawRoundedRect(ctx, x, y, cardW, cardH, 20);
    ctx.fillStyle = isHighlight
      ? 'rgba(15, 76, 129, 0.58)'
      : 'rgba(10, 28, 54, 0.76)';
    ctx.fill();
    ctx.lineWidth = isHighlight ? 2.4 : 1.4;
    ctx.strokeStyle = isHighlight
      ? 'rgba(245, 196, 81, 0.85)'
      : 'rgba(186, 230, 253, 0.16)';
    ctx.stroke();

    // Specular highlight bar along top edge
    if (isHighlight) {
      const shimmer = (Math.sin(t * 5) + 1) * 0.5;
      const g = ctx.createLinearGradient(x + 24, y, x + cardW - 24, y);
      g.addColorStop(0, 'rgba(56, 189, 248, 0.1)');
      g.addColorStop(0.5, `rgba(245, 196, 81, ${0.65 + shimmer * 0.35})`);
      g.addColorStop(1, 'rgba(56, 189, 248, 0.1)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 24, y + 1.5);
      ctx.lineTo(x + cardW - 24, y + 1.5);
      ctx.stroke();
    }

    ctx.fillStyle = isHighlight ? '#F5C451' : '#38BDF8';
    ctx.font = '700 19px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(item.num, x + 28, y + 46);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 27px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(item.name, x + 28, y + 98);

    ctx.fillStyle = 'rgba(203, 213, 225, 0.88)';
    ctx.font = '400 19px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(item.desc, x + 28, y + 140);

    drawRoundedRect(ctx, x + 28, y + 174, cardW - 56, 5.5, 3);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    drawRoundedRect(
      ctx,
      x + 28,
      y + 174,
      (cardW - 56) * (isHighlight ? 0.94 : 0.45),
      5.5,
      3
    );
    ctx.fillStyle = isHighlight ? '#F5C451' : 'rgba(56, 189, 248, 0.55)';
    ctx.fill();

    ctx.restore();
  });

  ctx.restore();
}

// SCENE 3 (14–21s): Product Craft (Desktop + Synchronized Mobile)
function renderScene3Craft(
  ctx: CanvasRenderingContext2D,
  localT: number,
  t: number
) {
  const alpha = sceneEnvelope(localT, SCENE_DURATION_SEC);
  ctx.save();
  ctx.globalAlpha = alpha;

  ctx.fillStyle = '#38BDF8';
  ctx.font = '700 19px "JetBrains Mono", ui-monospace, monospace';
  drawMaskedLine(ctx, '03. PRODUCT ARCHITECTURE & UX', 110, 212, 28, localT / 0.7);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 58px "Plus Jakarta Sans", system-ui, sans-serif';
  drawMaskedLine(ctx, 'Engineered for Speed,', 110, 290, 70, (localT - 0.15) / 0.85);
  ctx.fillStyle = '#BAE6FD';
  drawMaskedLine(ctx, 'Security & Conversion.', 110, 360, 70, (localT - 0.3) / 0.85);

  const subP = easeOutCubic((localT - 0.45) / 0.8);
  ctx.save();
  ctx.globalAlpha = alpha * subP;
  ctx.fillStyle = 'rgba(203, 213, 225, 0.88)';
  ctx.font = '400 23px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('We combine crisp corporate interfaces with serverless APIs,', 110, 428);
  ctx.fillText('verified payment pipelines, and scalable cloud architecture.', 110, 464);
  ctx.restore();

  const highlights = [
    'Responsive Web & Mobile Design Systems',
    'Role-Based Cloud Security & Encrypted Rules',
    'Razorpay Checkout & Automated PDF / QR Flows',
    'Fast Core Web Vitals & Technical SEO Built-In',
  ];

  highlights.forEach((h, idx) => {
    const hp = easeOutCubic((localT - 0.6 - idx * 0.22) / 0.6);
    const y = 548 + idx * 64;
    ctx.save();
    ctx.globalAlpha = alpha * hp;
    drawRoundedRect(ctx, 110, y - 24, 34, 34, 9);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 196, 81, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.strokeStyle = '#F5C451';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(119, y - 7);
    ctx.lineTo(125, y - 1);
    ctx.lineTo(136, y - 14);
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '600 23px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(h, 164, y);
    ctx.restore();
  });

  // Right stage: Floating Browser + Mobile App Synchronized Showcase
  const stageP = easeOutExpo((localT - 0.18) / 1.0);
  const floatY = Math.sin(t * 2.0) * 8;

  ctx.save();
  ctx.globalAlpha = alpha * stageP;
  ctx.translate(924 + (1 - stageP) * 58, 178 + floatY);

  // Desktop App Frame
  drawRoundedRect(ctx, 0, 0, 824, 530, 24);
  ctx.fillStyle = 'rgba(7, 20, 40, 0.94)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.25)';
  ctx.stroke();

  // Browser bar
  drawRoundedRect(ctx, 0, 0, 824, 52, 24);
  ctx.fillStyle = 'rgba(15, 76, 129, 0.38)';
  ctx.fill();
  [28, 52, 76].forEach((dotX, idx) => {
    ctx.beginPath();
    ctx.arc(dotX, 26, 6, 0, Math.PI * 2);
    ctx.fillStyle =
      idx === 0 ? '#BAE6FD' : idx === 1 ? '#38BDF8' : '#F5C451';
    ctx.fill();
  });
  ctx.fillStyle = 'rgba(224, 242, 254, 0.8)';
  ctx.font = '600 15px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('codexskillsandtechnologies.in  ·  Production Platform', 112, 31);

  // Sidebar
  drawRoundedRect(ctx, 24, 74, 174, 428, 14);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    drawRoundedRect(ctx, 42, 102 + i * 50, 138, 28, 8);
    ctx.fillStyle =
      i === 1 ? 'rgba(56, 189, 248, 0.28)' : 'rgba(255, 255, 255, 0.07)';
    ctx.fill();
  }

  // Growth Curve Card
  drawRoundedRect(ctx, 222, 74, 574, 232, 16);
  ctx.fillStyle = 'rgba(15, 76, 129, 0.22)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#BAE6FD';
  ctx.font = '600 15px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('PRODUCTION SCALABILITY & CLIENT GROWTH', 248, 110);

  const curveProg = easeInOutCubic((localT - 0.5) / 2.8);
  const pts: Array<[number, number]> = [
    [252, 272],
    [336, 250],
    [422, 256],
    [510, 204],
    [602, 186],
    [690, 148],
    [762, 128],
  ];

  ctx.save();
  ctx.beginPath();
  ctx.rect(244, 114, 534 * curveProg, 180);
  ctx.clip();

  ctx.beginPath();
  ctx.moveTo(pts[0][0], 288);
  pts.forEach(([px, py]) => ctx.lineTo(px, py));
  ctx.lineTo(pts[pts.length - 1][0], 288);
  ctx.closePath();
  const areaGrad = ctx.createLinearGradient(0, 126, 0, 290);
  areaGrad.addColorStop(0, 'rgba(56, 189, 248, 0.38)');
  areaGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = areaGrad;
  ctx.fill();

  ctx.beginPath();
  pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  pts.forEach(([px, py]) => {
    ctx.beginPath();
    ctx.arc(px, py, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = '#F5C451';
    ctx.fill();
  });
  ctx.restore();

  const subLabels = ['Edge APIs', 'Cloud Auth', 'QR Engine'];
  subLabels.forEach((lbl, idx) => {
    const tx = 222 + idx * 196;
    drawRoundedRect(ctx, tx, 326, 178, 176, 14);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.14)';
    ctx.stroke();

    ctx.fillStyle = '#38BDF8';
    ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(`0${idx + 1}`, tx + 20, 362);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(lbl, tx + 20, 402);

    drawRoundedRect(ctx, tx + 20, 434, 138, 9, 5);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.fill();
    drawRoundedRect(ctx, tx + 20, 456, 98, 9, 5);
    ctx.fillStyle = 'rgba(245, 196, 81, 0.42)';
    ctx.fill();
  });

  // Floating Android Mobile Sync Card
  const mobFloat = Math.cos(t * 2.1) * 8;
  ctx.save();
  ctx.translate(652, 244 + mobFloat);
  drawRoundedRect(ctx, 0, 0, 234, 404, 32);
  ctx.fillStyle = '#061224';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(245, 196, 81, 0.72)';
  ctx.stroke();

  drawRoundedRect(ctx, 82, 16, 70, 8, 4);
  ctx.fillStyle = 'rgba(186, 230, 253, 0.3)';
  ctx.fill();

  drawRoundedRect(ctx, 18, 42, 198, 102, 18);
  const mGrad = ctx.createLinearGradient(18, 42, 216, 144);
  mGrad.addColorStop(0, '#0F4C81');
  mGrad.addColorStop(1, '#1D6FA5');
  ctx.fillStyle = mGrad;
  ctx.fill();
  ctx.fillStyle = '#FEF08A';
  ctx.font = '700 12px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('ANDROID & MOBILE', 34, 72);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 21px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Touch-First UX', 34, 108);

  for (let r = 0; r < 4; r++) {
    const ry = 162 + r * 53;
    drawRoundedRect(ctx, 18, ry, 198, 42, 12);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.fillStyle = r === 0 ? '#F5C451' : '#38BDF8';
    ctx.beginPath();
    ctx.arc(38, ry + 21, 6, 0, Math.PI * 2);
    ctx.fill();
    drawRoundedRect(ctx, 56, ry + 15, 134 - r * 14, 11, 5);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.38)';
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
  ctx.restore();
}

// SCENE 4 (21–28s): Global Delivery Network over Real World Map Silhouette
function renderScene4Global(
  ctx: CanvasRenderingContext2D,
  localT: number,
  t: number,
  settings: ReelRenderSettings,
  assets: ReelBrandAssets
) {
  const alpha = sceneEnvelope(localT, SCENE_DURATION_SEC);
  ctx.save();
  ctx.globalAlpha = alpha;

  ctx.fillStyle = '#38BDF8';
  ctx.font = '700 19px "JetBrains Mono", ui-monospace, monospace';
  drawMaskedLine(ctx, '04. GLOBAL DELIVERY NETWORK', 110, 174, 28, localT / 0.7);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 56px "Plus Jakarta Sans", system-ui, sans-serif';
  drawMaskedLine(
    ctx,
    'Built in India. Delivering Worldwide.',
    110,
    240,
    68,
    (localT - 0.15) / 0.85
  );

  // Map Theater Box (exact 3:2 proportion inside 1700x484 frame -> map drawn cleanly centered)
  const boxX = 110;
  const boxY = 278;
  const boxW = 1700;
  const boxH = 468;

  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Compute exact 3:2 map rect inside box
  const mapH = boxH - 16;
  const mapW = mapH * 1.5; // 678px wide -> let's widen cleanly by cropping top/bottom whitespace of the 3:2 image
  // Actually let's draw the map wider across the center while maintaining exact aspect ratio!
  const drawW = 880;
  const drawH = drawW / 1.5; // 586.6px -> centered vertically so top/bottom white margins clip gracefully inside box!
  const mapX = boxX + (boxW - drawW) / 2;
  const mapY = boxY + (boxH - drawH) / 2;

  ctx.save();
  drawRoundedRect(ctx, boxX + 2, boxY + 2, boxW - 4, boxH - 4, 22);
  ctx.clip();

  // Subtle icy ocean tint behind white map
  ctx.fillStyle = '#F8FBFF';
  ctx.fillRect(boxX, boxY, boxW, boxH);

  if (assets.worldMap) {
    ctx.save();
    ctx.globalAlpha = 0.94;
    ctx.drawImage(assets.worldMap, mapX, mapY, drawW, drawH);
    ctx.restore();
  }

  // Exact mapped coordinates using same 0..1 percentages as GlobalDeliveryMap
  const toCanvas = (px: number, py: number) => ({
    x: mapX + px * drawW,
    y: mapY + py * drawH,
  });

  const hq = toCanvas(0.72, 0.498);
  const hubs = [
    { ...toCanvas(0.183, 0.245), label: 'Canada' },
    { ...toCanvas(0.157, 0.352), label: 'United States' },
    { ...toCanvas(0.447, 0.255), label: 'United Kingdom' },
    { ...toCanvas(0.495, 0.28), label: 'Germany' },
    { ...toCanvas(0.465, 0.31), label: 'France' },
    { ...toCanvas(0.62, 0.44), label: 'UAE' },
    { ...toCanvas(0.795, 0.545), label: 'Malaysia' },
    { ...toCanvas(0.804, 0.568), label: 'Singapore' },
    { ...toCanvas(0.885, 0.352), label: 'Japan' },
    { ...toCanvas(0.892, 0.72), label: 'Australia' },
  ];

  // Animated Bezier delivery arcs + glowing light packets
  hubs.forEach((hub, idx) => {
    const arcP = easeInOutCubic((localT - 0.3 - idx * 0.12) / 1.0);
    const ctrlX = (hq.x + hub.x) / 2;
    const ctrlY = Math.min(hq.y, hub.y) - 66 - (idx % 3) * 18;

    ctx.save();
    ctx.strokeStyle = 'rgba(2, 132, 199, 0.65)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = -t * 38;
    ctx.beginPath();
    ctx.moveTo(hq.x, hq.y);
    ctx.quadraticCurveTo(ctrlX, ctrlY, hub.x, hub.y);
    ctx.stroke();
    ctx.restore();

    const u = (t * 0.6 + idx * 0.14) % 1;
    const px =
      (1 - u) * (1 - u) * hq.x + 2 * (1 - u) * u * ctrlX + u * u * hub.x;
    const py =
      (1 - u) * (1 - u) * hq.y + 2 * (1 - u) * u * ctrlY + u * u * hub.y;

    ctx.beginPath();
    ctx.arc(px, py, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = '#F59E0B';
    ctx.fill();

    ctx.save();
    ctx.globalAlpha = alpha * arcP;
    ctx.beginPath();
    ctx.arc(hub.x, hub.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#0F4C81';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  });

  // Pulsing India HQ marker
  const pulse = 14 + Math.sin(t * 4.2) * 5;
  ctx.beginPath();
  ctx.arc(hq.x, hq.y, pulse, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hq.x, hq.y, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#0F4C81';
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Left & Right clean editorial legend callouts inside white map canvas
  drawRoundedRect(ctx, boxX + 26, boxY + 26, 320, 128, 16);
  ctx.fillStyle = '#06101F';
  ctx.fill();
  ctx.fillStyle = '#38BDF8';
  ctx.font = '700 14px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('HEADQUARTERS', boxX + 48, boxY + 58);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Kanchipuram, India', boxX + 48, boxY + 92);
  ctx.fillStyle = '#BAE6FD';
  ctx.font = '500 16px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Global Delivery Center', boxX + 48, boxY + 124);

  drawRoundedRect(ctx, boxX + boxW - 356, boxY + 26, 330, 128, 16);
  ctx.fillStyle = '#F0F7FD';
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#0F4C81';
  ctx.font = '700 14px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('ACTIVE CLIENT MARKETS', boxX + boxW - 334, boxY + 58);
  ctx.fillStyle = '#0D1326';
  ctx.font = '600 16px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('US · Canada · UK · Germany · France', boxX + boxW - 334, boxY + 90);
  ctx.fillText('UAE · Singapore · Malaysia · Japan · AU', boxX + boxW - 334, boxY + 118);

  ctx.restore(); // end map clip

  // Suppress unused variable warning for mapW cleanly
  void mapW;

  // Bottom 4 proof counters (positioned cleanly above captions bar)
  const countP = easeOutExpo((localT - 0.5) / 1.4);
  const metrics = [
    { val: `${Math.round(8 * countP)}+`, label: 'Core Tech Services' },
    { val: `${Math.round(10 * countP)}+`, label: 'Global Delivery Markets' },
    { val: `${Math.round(settings.domainCount * countP)}`, label: 'Guided Internship Tracks' },
    { val: `${Math.round(100 * countP)}%`, label: 'Custom Production Code' },
  ];

  metrics.forEach((m, i) => {
    const mx = 110 + i * 432;
    const my = 770;
    drawRoundedRect(ctx, mx, my, 404, 118, 16);
    ctx.fillStyle = 'rgba(15, 76, 129, 0.28)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.2)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = i === 3 ? '#F5C451' : '#38BDF8';
    ctx.font = '800 44px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(m.val, mx + 26, my + 60);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 19px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(m.label, mx + 26, my + 96);
  });

  ctx.restore();
}

// SCENE 5 (28–35s): Verified Governance with Real MSME & StartupTN Logos
function renderScene5Trust(
  ctx: CanvasRenderingContext2D,
  localT: number,
  assets: ReelBrandAssets
) {
  const alpha = sceneEnvelope(localT, SCENE_DURATION_SEC);
  ctx.save();
  ctx.globalAlpha = alpha;

  ctx.fillStyle = '#F5C451';
  ctx.font = '700 19px "JetBrains Mono", ui-monospace, monospace';
  drawMaskedLine(ctx, '05. VERIFIED GOVERNANCE & CREDENTIALS', 110, 186, 28, localT / 0.7);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 58px "Plus Jakarta Sans", system-ui, sans-serif';
  drawMaskedLine(
    ctx,
    'Registered Enterprise Credibility.',
    110,
    256,
    70,
    (localT - 0.15) / 0.85
  );

  const cards = [
    {
      kicker: 'GOVERNMENT OF INDIA',
      title: 'MSME Registered',
      detail: CODEX_ENTERPRISE.udyamNumber,
      body: 'Officially registered Micro Enterprise operating with verified compliance and transparent client engagement.',
      accent: '#38BDF8',
      logo: assets.msmeLogo,
    },
    {
      kicker: 'TAMIL NADU ECOSYSTEM',
      title: 'StartupTN Recognized',
      detail: `Founder & CEO · ${CODEX_ENTERPRISE.signatory}`,
      body: 'Headquartered in Kanchipuram, Tamil Nadu — uniting production client software with structured IT mentorship.',
      accent: '#F5C451',
      logo: assets.startupTnLogo,
    },
    {
      kicker: 'CREDENTIAL INTEGRITY',
      title: 'Public QR Registry',
      detail: 'Offer Letters · Certificates · LORs',
      body: 'Every certificate and recommendation record is instantly verifiable online through our public QR registry.',
      accent: '#BAE6FD',
      logo: null,
    },
  ];

  cards.forEach((c, idx) => {
    const p = easeOutExpo((localT - 0.3 - idx * 0.24) / 0.85);
    const x = 110 + idx * 578;
    const y = 312;
    ctx.save();
    ctx.globalAlpha = alpha * p;
    ctx.translate(0, (1 - p) * 32);

    drawRoundedRect(ctx, x, y, 544, 540, 24);
    ctx.fillStyle = 'rgba(10, 28, 54, 0.86)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.22)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Top accent bar
    drawRoundedRect(ctx, x + 32, y + 32, 74, 6, 3);
    ctx.fillStyle = c.accent;
    ctx.fill();

    ctx.fillStyle = c.accent;
    ctx.font = '700 17px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(c.kicker, x + 32, y + 78);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 34px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(c.title, x + 32, y + 128);

    // Logo plaque (real MSME / StartupTN image or crisp QR icon matrix)
    drawRoundedRect(ctx, x + 32, y + 158, 480, 120, 16);
    ctx.fillStyle = c.logo ? '#FFFFFF' : 'rgba(15, 76, 129, 0.28)';
    ctx.fill();

    if (c.logo) {
      const maxW = 360;
      const maxH = 86;
      const ratio = Math.min(maxW / c.logo.width, maxH / c.logo.height);
      const dw = c.logo.width * ratio;
      const dh = c.logo.height * ratio;
      ctx.drawImage(
        c.logo,
        x + 32 + (480 - dw) / 2,
        y + 158 + (120 - dh) / 2,
        dw,
        dh
      );
    } else {
      // Crisp stylized QR emblem graphic
      const qx = x + 232;
      const qy = y + 178;
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 4;
      drawRoundedRect(ctx, qx, qy, 80, 80, 10);
      ctx.stroke();
      ctx.fillStyle = '#F5C451';
      ctx.fillRect(qx + 12, qy + 12, 20, 20);
      ctx.fillRect(qx + 48, qy + 12, 20, 20);
      ctx.fillRect(qx + 12, qy + 48, 20, 20);
      ctx.fillStyle = '#BAE6FD';
      ctx.fillRect(qx + 46, qy + 46, 22, 22);
    }

    drawRoundedRect(ctx, x + 32, y + 300, 480, 52, 12);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.fillStyle = '#BAE6FD';
    ctx.font = '600 19px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(c.detail, x + 52, y + 333);

    ctx.fillStyle = 'rgba(203, 213, 225, 0.9)';
    ctx.font = '400 22px "Plus Jakarta Sans", system-ui, sans-serif';
    wrapText(ctx, c.body, x + 32, y + 398, 480, 35);

    ctx.restore();
  });

  ctx.restore();
}

// SCENE 6 (35–42s): Executive Closing CTA
function renderScene6Action(
  ctx: CanvasRenderingContext2D,
  localT: number,
  t: number,
  settings: ReelRenderSettings
) {
  const alpha = sceneEnvelope(localT, SCENE_DURATION_SEC);
  ctx.save();
  ctx.globalAlpha = alpha;

  const ringScale = easeOutExpo(localT / 1.1);
  ctx.save();
  ctx.translate(REEL_WIDTH * 0.5, 440);
  const halo = ctx.createRadialGradient(0, 0, 40, 0, 0, 540 * ringScale);
  halo.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
  halo.addColorStop(0.55, 'rgba(245, 196, 81, 0.12)');
  halo.addColorStop(1, 'rgba(3, 9, 20, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 540 * ringScale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawCodexEmblem(ctx, REEL_WIDTH * 0.5, 254, 122, ringScale, t);

  ctx.fillStyle = '#F5C451';
  ctx.font = '700 21px "JetBrains Mono", ui-monospace, monospace';
  drawMaskedLine(
    ctx,
    'START YOUR NEXT DIGITAL PROJECT',
    REEL_WIDTH * 0.5,
    388,
    32,
    (localT - 0.2) / 0.75,
    'center'
  );

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 76px "Plus Jakarta Sans", system-ui, sans-serif';
  drawMaskedLine(
    ctx,
    'Let’s Build Something Remarkable.',
    REEL_WIDTH * 0.5,
    482,
    92,
    (localT - 0.35) / 0.9,
    'center'
  );

  const p2 = easeOutCubic((localT - 0.7) / 0.8);
  ctx.save();
  ctx.globalAlpha = alpha * p2;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(203, 213, 225, 0.92)';
  ctx.font = '500 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'Web Platforms · Android & Mobile Apps · AI Automation · Dedicated Engineering Partner',
    REEL_WIDTH * 0.5,
    552 + (1 - p2) * 16
  );

  const p3 = easeOutExpo((localT - 1.0) / 0.85);
  ctx.globalAlpha = alpha * p3;
  drawRoundedRect(ctx, 310, 616, 1300, 124, 22);
  ctx.fillStyle = 'rgba(9, 25, 49, 0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 196, 81, 0.52)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#38BDF8';
  ctx.font = '700 28px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(CODEX_ENTERPRISE.website, REEL_WIDTH * 0.5, 668);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '500 23px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    `${settings.companyEmail}   ·   ${settings.companyPhone}   ·   Kanchipuram, Tamil Nadu`,
    REEL_WIDTH * 0.5,
    714
  );
  ctx.restore();

  ctx.restore();
}

export function renderCompanyReelFrame(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  settings: ReelRenderSettings,
  assets: ReelBrandAssets = {
    worldMap: null,
    msmeLogo: null,
    startupTnLogo: null,
  },
  ambientTimeSec?: number
) {
  const wrappedT =
    ((timeSec % REEL_DURATION_SEC) + REEL_DURATION_SEC) % REEL_DURATION_SEC;
  const motionT =
    typeof ambientTimeSec === 'number' && Number.isFinite(ambientTimeSec)
      ? ambientTimeSec
      : wrappedT;
  const sceneIndex = Math.min(5, Math.floor(wrappedT / SCENE_DURATION_SEC));
  const localT = wrappedT - sceneIndex * SCENE_DURATION_SEC;

  drawBackdrop(ctx, motionT, sceneIndex, localT);
  drawFrameChrome(ctx, sceneIndex, motionT);

  if (sceneIndex === 0) {
    renderScene1Vision(ctx, localT, motionT);
  } else if (sceneIndex === 1) {
    renderScene2Capabilities(ctx, localT, motionT);
  } else if (sceneIndex === 2) {
    renderScene3Craft(ctx, localT, motionT);
  } else if (sceneIndex === 3) {
    renderScene4Global(ctx, localT, motionT, settings, assets);
  } else if (sceneIndex === 4) {
    renderScene5Trust(ctx, localT, assets);
  } else {
    renderScene6Action(ctx, localT, motionT, settings);
  }

  if (settings.showCaptions !== false) {
    drawBroadcastCaptions(ctx, sceneIndex, localT);
  }
}

/**
 * Broadcast-grade Web Audio API corporate soundtrack synthesizer.
 * Features warm studio pad chords, deep sub-bass root, subtle scene transition chimes,
 * automatic audio ducking while the voiceover narrates, AND optional MediaStream export.
 */
export class CorporateAmbientAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private streamDest: MediaStreamAudioDestinationNode | null = null;
  private oscillators: OscillatorNode[] = [];
  private currentScene = -1;
  private enabled = false;
  private ducked = false;

  private ensureContext() {
    if (typeof window === 'undefined' || this.ctx) return;
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtor) return;

    this.ctx = new AudioCtor();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1050, this.ctx.currentTime);

    this.masterGain.connect(filter);
    filter.connect(this.ctx.destination);

    // Optional stream destination so exported .webm videos include the studio score
    if (typeof this.ctx.createMediaStreamDestination === 'function') {
      this.streamDest = this.ctx.createMediaStreamDestination();
      filter.connect(this.streamDest);
    }

    // 4-voice lush corporate cinema pad (sub bass + root + fifth + major seventh)
    const baseFreqs = [65.41, 130.81, 196.0, 246.94];
    const gains = [0.28, 0.24, 0.16, 0.11];
    this.oscillators = baseFreqs.map((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const voiceGain = this.ctx!.createGain();
      osc.type = idx <= 1 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, this.ctx!.currentTime);
      voiceGain.gain.setValueAtTime(gains[idx], this.ctx!.currentTime);
      osc.connect(voiceGain);
      voiceGain.connect(this.masterGain!);
      osc.start();
      return osc;
    });
  }

  private applyGain(rampSec = 0.45) {
    if (!this.masterGain || !this.ctx) return;
    const target = !this.enabled ? 0.0001 : this.ducked ? 0.032 : 0.088;
    this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.masterGain.gain.linearRampToValueAtTime(
      target,
      this.ctx.currentTime + rampSec
    );
  }

  public start() {
    this.ensureContext();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.enabled = true;
    this.applyGain(0.6);
  }

  public setDucking(duck: boolean) {
    this.ducked = duck;
    if (this.enabled) {
      this.applyGain(0.28);
    }
  }

  public getSharedNodes(): {
    ctx: AudioContext | null;
    streamDest: MediaStreamAudioDestinationNode | null;
  } {
    this.ensureContext();
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return {
      ctx: this.ctx,
      streamDest: this.streamDest,
    };
  }

  public getAudioStream(): MediaStream | null {
    this.ensureContext();
    return this.streamDest?.stream ?? null;
  }

  public setScene(sceneIndex: number) {
    if (!this.enabled || !this.ctx || sceneIndex === this.currentScene) return;
    this.currentScene = sceneIndex;

    const chords: number[][] = [
      [65.41, 130.81, 196.0, 246.94], // Cmaj7
      [73.42, 146.83, 220.0, 261.63], // Dm7
      [82.41, 164.81, 246.94, 293.66], // Em7
      [87.31, 174.61, 261.63, 329.63], // Fmaj7
      [98.0, 196.0, 293.66, 369.99], // Gmaj7
      [65.41, 130.81, 196.0, 261.63], // C major resolve
    ];
    const target = chords[sceneIndex % chords.length];
    const now = this.ctx.currentTime;
    this.oscillators.forEach((osc, i) => {
      if (target[i]) {
        osc.frequency.exponentialRampToValueAtTime(target[i], now + 0.95);
      }
    });

    // Subtle crystalline scene transition chime
    if (this.masterGain) {
      const chime = this.ctx.createOscillator();
      const chimeGain = this.ctx.createGain();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(target[3] * 2, now);
      chimeGain.gain.setValueAtTime(0.0001, now);
      chimeGain.gain.linearRampToValueAtTime(0.04, now + 0.08);
      chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
      chime.connect(chimeGain);
      chimeGain.connect(this.masterGain);
      chime.start(now);
      chime.stop(now + 0.95);
    }
  }

  public pause() {
    this.enabled = false;
    this.applyGain(0.3);
  }

  public dispose() {
    this.pause();
    this.oscillators.forEach((osc) => {
      try {
        osc.stop();
      } catch {
        // already stopped
      }
    });
    this.oscillators = [];
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.masterGain = null;
    this.streamDest = null;
  }
}

export type StudioVoicePersona = 'kore' | 'charon';

export const STUDIO_VOICE_OPTIONS: ReadonlyArray<{
  id: StudioVoicePersona;
  label: string;
  shortLabel: string;
}> = [
  { id: 'kore', label: 'Studio Female (Kore)', shortLabel: 'Female Voice' },
  { id: 'charon', label: 'Executive Male (Charon)', shortLabel: 'Male Voice' },
];

export interface VoiceoverStatus {
  state: 'idle' | 'loading' | 'speaking' | 'error';
  error?: string;
}

/**
 * Broadcast-grade studio voiceover player backed by server-side Gemini 3.8 TTS WAV audio.
 * Routes decoded studio audio through Web Audio API with vocal mastering compression,
 * seamless next-scene prefetching, automatic soundtrack ducking, and direct inclusion
 * inside exported HD .webm videos.
 */
export class CorporateVoiceoverDirector {
  private enabled = false;
  private voice: StudioVoicePersona = 'kore';
  private lastSpokenScene = -1;
  private playToken = 0;

  private fallbackCtx: AudioContext | null = null;
  private activeCtx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private connectedStreamDest: MediaStreamAudioDestinationNode | null = null;

  private activeSource: AudioBufferSourceNode | null = null;
  private activeGain: GainNode | null = null;

  private bufferCache = new Map<string, AudioBuffer>();
  private inflightLoads = new Map<string, Promise<AudioBuffer>>();

  private onSpeakingChange?: (speaking: boolean) => void;
  private onStatusChange?: (status: VoiceoverStatus) => void;
  private onSceneCompleted?: (sceneIndex: number) => void;
  private getSharedAudio?: () => {
    ctx: AudioContext | null;
    streamDest: MediaStreamAudioDestinationNode | null;
  };

  constructor(
    callbacks?: {
      onSpeakingChange?: (speaking: boolean) => void;
      onStatusChange?: (status: VoiceoverStatus) => void;
      onSceneCompleted?: (sceneIndex: number) => void;
    },
    getSharedAudio?: () => {
      ctx: AudioContext | null;
      streamDest: MediaStreamAudioDestinationNode | null;
    }
  ) {
    this.onSpeakingChange = callbacks?.onSpeakingChange;
    this.onStatusChange = callbacks?.onStatusChange;
    this.onSceneCompleted = callbacks?.onSceneCompleted;
    this.getSharedAudio = getSharedAudio;
  }

  public isSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return Boolean(
      window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext
    );
  }

  public getVoice(): StudioVoicePersona {
    return this.voice;
  }

  public setVoice(voice: StudioVoicePersona, activeSceneIdx?: number) {
    if (this.voice === voice) return;
    this.voice = voice;
    this.lastSpokenScene = -1;
    if (this.enabled && typeof activeSceneIdx === 'number') {
      void this.speakScene(activeSceneIdx, true);
    }
  }

  private ensureAudioGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    const shared = this.getSharedAudio?.();
    let ctx = shared?.ctx ?? null;
    const streamDest = shared?.streamDest ?? null;

    if (!ctx) {
      if (!this.fallbackCtx) {
        const AudioCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtor) return null;
        this.fallbackCtx = new AudioCtor();
      }
      ctx = this.fallbackCtx;
    }

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    // Re-create mastering compressor if AudioContext changed
    if (this.activeCtx !== ctx || !this.compressor) {
      this.activeCtx = ctx;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-16, ctx.currentTime);
      comp.knee.setValueAtTime(14, ctx.currentTime);
      comp.ratio.setValueAtTime(3.2, ctx.currentTime);
      comp.attack.setValueAtTime(0.006, ctx.currentTime);
      comp.release.setValueAtTime(0.18, ctx.currentTime);
      comp.connect(ctx.destination);
      this.compressor = comp;
      this.connectedStreamDest = null;
    }

    if (streamDest && this.connectedStreamDest !== streamDest && this.compressor) {
      try {
        this.compressor.connect(streamDest);
        this.connectedStreamDest = streamDest;
      } catch {
        // Ignore cross-context connect mismatch if fallback context was used first
      }
    }

    return ctx;
  }

  private async loadSceneBuffer(
    sceneIndex: number,
    voice: StudioVoicePersona
  ): Promise<AudioBuffer> {
    const cacheKey = `${voice}:${sceneIndex}`;
    const cached = this.bufferCache.get(cacheKey);
    if (cached) return cached;

    const existing = this.inflightLoads.get(cacheKey);
    if (existing) return existing;

    const ctx = this.ensureAudioGraph();
    if (!ctx) {
      throw new Error('Web Audio playback is not available in this browser.');
    }

    const loadPromise = (async () => {
      const response = await fetch(
        `/api/reel-voiceover/${sceneIndex}?voice=${encodeURIComponent(voice)}`,
        {
          method: 'GET',
          headers: { Accept: 'audio/wav, application/json' },
        }
      );

      if (!response.ok) {
        let errMessage = `Studio voiceover unavailable (${response.status}).`;
        try {
          const payload = (await response.json()) as { error?: string };
          if (payload?.error) errMessage = payload.error;
        } catch {
          // Non-JSON error body
        }
        throw new Error(errMessage);
      }

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.toLowerCase().includes('audio')) {
        throw new Error('Unexpected response while loading studio voiceover.');
      }

      const arrayBuf = await response.arrayBuffer();
      if (!arrayBuf || arrayBuf.byteLength <= 44) {
        throw new Error('Received empty studio voiceover audio.');
      }

      // Copy buffer before decoding to prevent detachment across retries
      const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
      this.bufferCache.set(cacheKey, decoded);
      return decoded;
    })().finally(() => {
      this.inflightLoads.delete(cacheKey);
    });

    this.inflightLoads.set(cacheKey, loadPromise);
    return loadPromise;
  }

  public prefetchScene(sceneIndex: number) {
    if (sceneIndex < 0 || sceneIndex >= REEL_CHAPTERS.length) return;
    void this.loadSceneBuffer(sceneIndex, this.voice).catch(() => {
      // Silent prefetch — real errors surface when scene is actively requested
    });
  }

  public async preloadAllScenes(): Promise<boolean> {
    try {
      this.ensureAudioGraph();
      for (let idx = 0; idx < REEL_CHAPTERS.length; idx++) {
        await this.loadSceneBuffer(idx, this.voice);
      }
      return true;
    } catch {
      return false;
    }
  }

  private stopActiveSource(fadeMs = 35) {
    const src = this.activeSource;
    const gain = this.activeGain;
    this.activeSource = null;
    this.activeGain = null;

    if (!src) return;
    src.onended = null;

    try {
      if (gain && this.activeCtx) {
        const now = this.activeCtx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
        gain.gain.linearRampToValueAtTime(0.0001, now + fadeMs / 1000);
        src.stop(now + fadeMs / 1000 + 0.01);
      } else {
        src.stop();
      }
    } catch {
      // Source already finished
    }
  }

  public setEnabled(enabled: boolean, currentSceneIdx?: number) {
    this.enabled = enabled;
    if (!enabled) {
      this.stop();
      return;
    }
    this.lastSpokenScene = -1;
    this.ensureAudioGraph();
    if (typeof currentSceneIdx === 'number') {
      void this.speakScene(currentSceneIdx, true);
    }
  }

  public async speakScene(sceneIndex: number, force = false): Promise<void> {
    if (!this.enabled || !this.isSupported()) return;
    if (!force && sceneIndex === this.lastSpokenScene) return;
    if (sceneIndex < 0 || sceneIndex >= REEL_CHAPTERS.length) return;

    this.lastSpokenScene = sceneIndex;
    const token = ++this.playToken;
    const voiceAtStart = this.voice;

    this.stopActiveSource(30);
    this.onSpeakingChange?.(false);

    const cacheKey = `${voiceAtStart}:${sceneIndex}`;
    if (!this.bufferCache.has(cacheKey)) {
      this.onStatusChange?.({ state: 'loading' });
    }

    try {
      const buffer = await this.loadSceneBuffer(sceneIndex, voiceAtStart);
      if (token !== this.playToken || !this.enabled || this.voice !== voiceAtStart) {
        return;
      }

      const ctx = this.ensureAudioGraph();
      if (!ctx || !this.compressor) {
        throw new Error('Audio output could not be initialized.');
      }

      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      if (token !== this.playToken || !this.enabled) {
        return;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const gain = ctx.createGain();
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(1.12, now + 0.035);

      source.connect(gain);
      gain.connect(this.compressor);

      this.activeSource = source;
      this.activeGain = gain;

      source.onended = () => {
        if (this.activeSource === source) {
          this.activeSource = null;
          this.activeGain = null;
          this.onSpeakingChange?.(false);
          this.onStatusChange?.({ state: 'idle' });
          if (token === this.playToken && this.enabled) {
            this.onSceneCompleted?.(sceneIndex);
          }
        }
      };

      source.start(now);
      this.onSpeakingChange?.(true);
      this.onStatusChange?.({ state: 'speaking' });

      // Pre-warm the next scene so scene transitions have zero latency
      const nextScene = (sceneIndex + 1) % REEL_CHAPTERS.length;
      this.prefetchScene(nextScene);
    } catch (err) {
      if (token !== this.playToken) return;
      this.lastSpokenScene = -1;
      this.onSpeakingChange?.(false);
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to play studio voiceover right now.';
      this.onStatusChange?.({ state: 'error', error: message });
    }
  }

  public resetSceneTracking() {
    this.lastSpokenScene = -1;
  }

  public stop() {
    this.playToken++;
    this.lastSpokenScene = -1;
    this.stopActiveSource(25);
    this.onSpeakingChange?.(false);
    this.onStatusChange?.({ state: 'idle' });
  }

  public dispose() {
    this.stop();
    this.bufferCache.clear();
    this.inflightLoads.clear();
    if (this.fallbackCtx) {
      void this.fallbackCtx.close();
      this.fallbackCtx = null;
    }
    this.activeCtx = null;
    this.compressor = null;
    this.connectedStreamDest = null;
  }
}
