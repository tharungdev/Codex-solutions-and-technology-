import { CODEX_ENTERPRISE } from '../data/curriculum';

export interface ReelChapter {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  startSec: number;
  endSec: number;
}

export const REEL_DURATION_SEC = 36;
export const REEL_WIDTH = 1920;
export const REEL_HEIGHT = 1080;

export const REEL_CHAPTERS: ReelChapter[] = [
  {
    id: 'vision',
    number: '01',
    title: 'Brand Vision',
    subtitle: 'Engineering digital systems that scale',
    startSec: 0,
    endSec: 6,
  },
  {
    id: 'capabilities',
    number: '02',
    title: 'Core Capabilities',
    subtitle: '8 full-cycle engineering & AI services',
    startSec: 6,
    endSec: 12,
  },
  {
    id: 'craft',
    number: '03',
    title: 'Product Craft',
    subtitle: 'Web, mobile & secure cloud architecture',
    startSec: 12,
    endSec: 18,
  },
  {
    id: 'global',
    number: '04',
    title: 'Global Delivery',
    subtitle: 'Built in India, trusted across 9+ markets',
    startSec: 18,
    endSec: 24,
  },
  {
    id: 'trust',
    number: '05',
    title: 'Verified Trust',
    subtitle: 'MSME registered & StartupTN recognized',
    startSec: 24,
    endSec: 30,
  },
  {
    id: 'action',
    number: '06',
    title: 'Partner With Us',
    subtitle: 'Launch your next platform with Codex',
    startSec: 30,
    endSec: 36,
  },
];

export interface ReelRenderSettings {
  companyEmail: string;
  companyPhone: string;
  domainCount: number;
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

const AMBIENT_PARTICLES: AmbientParticle[] = Array.from({ length: 68 }, (_, i) => {
  const seed = (i * 9301 + 49297) % 233280;
  const r1 = seed / 233280;
  const seed2 = (seed * 9301 + 49297) % 233280;
  const r2 = seed2 / 233280;
  const seed3 = (seed2 * 9301 + 49297) % 233280;
  const r3 = seed3 / 233280;
  return {
    x: r1 * REEL_WIDTH,
    y: r2 * REEL_HEIGHT,
    r: 1.2 + r3 * 2.8,
    speedY: 16 + r1 * 34,
    driftX: (r2 - 0.5) * 24,
    phase: r3 * Math.PI * 2,
    alpha: 0.16 + r3 * 0.42,
    gold: i % 9 === 0,
  };
});

// Smooth easing curves for cinema-grade motion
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
  const fadeIn = easeOutCubic(localT / 0.55);
  const fadeOut = easeOutCubic((duration - localT) / 0.5);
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

function drawBackdrop(ctx: CanvasRenderingContext2D, t: number, sceneIndex: number) {
  // Deep Arctic Midnight gradient base
  const bg = ctx.createLinearGradient(0, 0, REEL_WIDTH, REEL_HEIGHT);
  bg.addColorStop(0, '#040B16');
  bg.addColorStop(0.5, '#08182E');
  bg.addColorStop(1, '#0C2545');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, REEL_WIDTH, REEL_HEIGHT);

  // Subtle shifting aurora / glacier atmospheric glow
  const driftX = Math.sin(t * 0.35 + sceneIndex) * 180;
  const driftY = Math.cos(t * 0.28 + sceneIndex * 0.7) * 90;

  const orb1 = ctx.createRadialGradient(
    REEL_WIDTH * 0.24 + driftX,
    REEL_HEIGHT * 0.22 + driftY,
    40,
    REEL_WIDTH * 0.24 + driftX,
    REEL_HEIGHT * 0.22 + driftY,
    680
  );
  orb1.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
  orb1.addColorStop(0.5, 'rgba(15, 76, 129, 0.12)');
  orb1.addColorStop(1, 'rgba(6, 16, 31, 0)');
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, REEL_WIDTH, REEL_HEIGHT);

  const orb2 = ctx.createRadialGradient(
    REEL_WIDTH * 0.78 - driftX * 0.7,
    REEL_HEIGHT * 0.74 - driftY * 0.6,
    40,
    REEL_WIDTH * 0.78 - driftX * 0.7,
    REEL_HEIGHT * 0.74 - driftY * 0.6,
    620
  );
  orb2.addColorStop(0, 'rgba(245, 196, 81, 0.11)');
  orb2.addColorStop(0.45, 'rgba(29, 111, 165, 0.10)');
  orb2.addColorStop(1, 'rgba(6, 16, 31, 0)');
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, REEL_WIDTH, REEL_HEIGHT);

  // Precision architectural grid
  ctx.save();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.045)';
  ctx.lineWidth = 1;
  const gridStep = 96;
  const offsetX = ((t * 14) % gridStep) - gridStep;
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

  // Gentle crystalline snowfall particles
  ctx.save();
  for (const p of AMBIENT_PARTICLES) {
    const py = (p.y + t * p.speedY) % (REEL_HEIGHT + 40) - 20;
    const px =
      (p.x + Math.sin(t * 0.9 + p.phase) * 28 + t * p.driftX * 0.25 + REEL_WIDTH) %
      REEL_WIDTH;
    ctx.beginPath();
    ctx.arc(px, py, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.gold
      ? `rgba(245, 196, 81, ${p.alpha * 0.75})`
      : `rgba(224, 242, 254, ${p.alpha})`;
    ctx.fill();
  }
  ctx.restore();
}

function drawFrameChrome(
  ctx: CanvasRenderingContext2D,
  sceneIndex: number,
  t: number
) {
  const chapter = REEL_CHAPTERS[sceneIndex] ?? REEL_CHAPTERS[0];

  // Top subtle editorial header
  ctx.save();
  ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
  ctx.font = '600 18px "JetBrains Mono", ui-monospace, monospace';
  ctx.letterSpacing = '3px';
  ctx.fillText('CODEX SOLUTIONS AND TECHNOLOGIES', 96, 74);

  // Top-right chapter indicator
  const rightText = `${chapter.number} / 06  ·  ${chapter.title.toUpperCase()}`;
  const metrics = ctx.measureText(rightText);
  ctx.fillStyle = 'rgba(245, 196, 81, 0.88)';
  ctx.fillText(rightText, REEL_WIDTH - 96 - metrics.width, 74);

  // Subtle top hairline divider
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(96, 98);
  ctx.lineTo(REEL_WIDTH - 96, 98);
  ctx.stroke();

  // Subtle corner framing marks (cinematic viewfinder precision)
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 2;
  const corner = 24;
  // Top-left
  ctx.beginPath();
  ctx.moveTo(46, 46 + corner);
  ctx.lineTo(46, 46);
  ctx.lineTo(46 + corner, 46);
  ctx.stroke();
  // Top-right
  ctx.beginPath();
  ctx.moveTo(REEL_WIDTH - 46 - corner, 46);
  ctx.lineTo(REEL_WIDTH - 46, 46);
  ctx.lineTo(REEL_WIDTH - 46, 46 + corner);
  ctx.stroke();
  // Bottom-left
  ctx.beginPath();
  ctx.moveTo(46, REEL_HEIGHT - 110 - corner);
  ctx.lineTo(46, REEL_HEIGHT - 110);
  ctx.lineTo(46 + corner, REEL_HEIGHT - 110);
  ctx.stroke();
  // Bottom-right
  ctx.beginPath();
  ctx.moveTo(REEL_WIDTH - 46 - corner, REEL_HEIGHT - 110);
  ctx.lineTo(REEL_WIDTH - 46, REEL_HEIGHT - 110);
  ctx.lineTo(REEL_WIDTH - 46, REEL_HEIGHT - 110 - corner);
  ctx.stroke();

  // Animated laser pulse along the top hairline
  const pulseX = 96 + ((t * 280) % (REEL_WIDTH - 192));
  const beam = ctx.createLinearGradient(pulseX - 120, 98, pulseX + 120, 98);
  beam.addColorStop(0, 'rgba(56, 189, 248, 0)');
  beam.addColorStop(0.5, 'rgba(56, 189, 248, 0.85)');
  beam.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.strokeStyle = beam;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(Math.max(96, pulseX - 120), 98);
  ctx.lineTo(Math.min(REEL_WIDTH - 96, pulseX + 120), 98);
  ctx.stroke();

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

  // Outer rotating precision ring
  ctx.save();
  ctx.rotate(t * 0.28);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
  ctx.lineWidth = 2;
  ctx.setLineDash([16, 12]);
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.88 * easeOutExpo(progress), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Inner counter-rotating champagne ring
  ctx.save();
  ctx.rotate(-t * 0.22);
  ctx.strokeStyle = 'rgba(245, 196, 81, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 18]);
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.72 * easeOutExpo(progress), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Rounded glacier shield emblem
  const s = size * easeOutExpo(progress);
  const half = s / 2;
  const grad = ctx.createLinearGradient(-half, -half, half, half);
  grad.addColorStop(0, '#0F4C81');
  grad.addColorStop(0.55, '#1D6FA5');
  grad.addColorStop(1, '#0A2540');
  drawRoundedRect(ctx, -half, -half, s, s, s * 0.24);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.stroke();

  // Stylized geometric "C>" monogram
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(4, s * 0.085);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(-s * 0.04, 0, s * 0.24, Math.PI * 0.28, Math.PI * 1.72);
  ctx.stroke();

  // Accent chevron dot
  ctx.fillStyle = '#F5C451';
  ctx.beginPath();
  ctx.arc(s * 0.16, 0, s * 0.07, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// SCENE 1 (0–6s): Cinematic Brand Opening
function renderScene1Vision(
  ctx: CanvasRenderingContext2D,
  localT: number,
  t: number
) {
  const alpha = sceneEnvelope(localT, 6);
  ctx.save();
  ctx.globalAlpha = alpha;

  const emblemP = easeOutExpo(localT / 1.4);
  drawCodexEmblem(ctx, REEL_WIDTH * 0.5, 310, 152, emblemP, t);

  // Kicker text
  const p1 = easeOutCubic((localT - 0.35) / 0.7);
  ctx.save();
  ctx.globalAlpha = alpha * p1;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#38BDF8';
  ctx.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('OFFICIAL COMPANY PROFILE FILM', REEL_WIDTH * 0.5, 454 + (1 - p1) * 24);

  // Hero Display Title
  const p2 = easeOutExpo((localT - 0.55) / 0.9);
  ctx.globalAlpha = alpha * p2;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 84px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'Engineering Digital Systems',
    REEL_WIDTH * 0.5,
    558 + (1 - p2) * 34
  );

  // Glacier gradient second line
  const titleGrad = ctx.createLinearGradient(540, 600, 1380, 660);
  titleGrad.addColorStop(0, '#BAE6FD');
  titleGrad.addColorStop(0.55, '#38BDF8');
  titleGrad.addColorStop(1, '#F5C451');
  ctx.fillStyle = titleGrad;
  ctx.fillText('Built to Scale Worldwide.', REEL_WIDTH * 0.5, 656 + (1 - p2) * 38);

  // Subtitle
  const p3 = easeOutCubic((localT - 1.1) / 0.85);
  ctx.globalAlpha = alpha * p3;
  ctx.fillStyle = 'rgba(226, 232, 240, 0.84)';
  ctx.font = '500 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'Web Platforms  ·  Mobile Apps  ·  AI Automation  ·  Enterprise Cloud  ·  IT Internships',
    REEL_WIDTH * 0.5,
    742 + (1 - p3) * 20
  );

  // Clean unboxed trust line
  const p4 = easeOutCubic((localT - 1.55) / 0.8);
  ctx.globalAlpha = alpha * p4;
  ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
  ctx.font = '600 20px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(
    `MSME REGISTERED (${CODEX_ENTERPRISE.udyamNumber})   ·   STARTUPTN RECOGNIZED   ·   TAMIL NADU, INDIA`,
    REEL_WIDTH * 0.5,
    828 + (1 - p4) * 16
  );
  ctx.restore();

  ctx.restore();
}

// SCENE 2 (6–12s): 8 Core Capabilities Architectural Matrix
function renderScene2Capabilities(
  ctx: CanvasRenderingContext2D,
  localT: number,
  t: number
) {
  const alpha = sceneEnvelope(localT, 6);
  ctx.save();
  ctx.globalAlpha = alpha;

  const headP = easeOutExpo(localT / 0.85);
  ctx.fillStyle = '#38BDF8';
  ctx.font = '700 20px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('02. ENTERPRISE CAPABILITIES', 110, 190 + (1 - headP) * 20);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 62px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Eight Production Engineering Pillars', 110, 264 + (1 - headP) * 28);

  ctx.fillStyle = 'rgba(203, 213, 225, 0.85)';
  ctx.font = '400 25px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'From responsive web platforms to server-secured AI workflows — built end-to-end with clean code.',
    110,
    316 + (1 - headP) * 20
  );

  const pillars = [
    { num: '01', name: 'Web Engineering', desc: 'React, TypeScript & SEO-first platforms' },
    { num: '02', name: 'Mobile Applications', desc: 'Fluid cross-platform touch experiences' },
    { num: '03', name: 'Custom Software', desc: 'CRMs, SaaS portals & internal tools' },
    { num: '04', name: 'UI / UX Architecture', desc: 'Conversion-focused design systems' },
    { num: '05', name: 'AI Integration', desc: 'Smart workflows & server-proxied models' },
    { num: '06', name: 'Process Automation', desc: 'Automated PDFs, QR & webhook flows' },
    { num: '07', name: 'Cloud & Edge Systems', desc: 'Serverless APIs, Firebase & payments' },
    { num: '08', name: 'Technical Consulting', desc: 'Audits, architecture & security hardening' },
  ];

  const cols = 4;
  const cardW = 402;
  const cardH = 224;
  const gapX = 28;
  const gapY = 28;
  const startX = 110;
  const startY = 376;

  // Highlight sweep across cards
  const activeIdx = Math.floor((localT / 5.4) * pillars.length) % pillars.length;

  pillars.forEach((item, i) => {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const x = startX + col * (cardW + gapX);
    const y = startY + row * (cardH + gapY);

    const delay = 0.25 + i * 0.14;
    const p = easeOutExpo((localT - delay) / 0.75);
    const isHighlight = i === activeIdx;

    ctx.save();
    ctx.globalAlpha = alpha * p;
    ctx.translate(0, (1 - p) * 32);

    drawRoundedRect(ctx, x, y, cardW, cardH, 20);
    ctx.fillStyle = isHighlight
      ? 'rgba(15, 76, 129, 0.52)'
      : 'rgba(10, 29, 55, 0.72)';
    ctx.fill();
    ctx.lineWidth = isHighlight ? 2.5 : 1.5;
    ctx.strokeStyle = isHighlight
      ? 'rgba(56, 189, 248, 0.9)'
      : 'rgba(186, 230, 253, 0.16)';
    ctx.stroke();

    // Animated top accent line on active card
    if (isHighlight) {
      const shimmer = (Math.sin(t * 5) + 1) * 0.5;
      const g = ctx.createLinearGradient(x + 24, y, x + cardW - 24, y);
      g.addColorStop(0, 'rgba(56, 189, 248, 0.1)');
      g.addColorStop(0.5, `rgba(245, 196, 81, ${0.55 + shimmer * 0.35})`);
      g.addColorStop(1, 'rgba(56, 189, 248, 0.1)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 24, y + 1);
      ctx.lineTo(x + cardW - 24, y + 1);
      ctx.stroke();
    }

    ctx.fillStyle = isHighlight ? '#F5C451' : '#38BDF8';
    ctx.font = '700 20px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(item.num, x + 28, y + 48);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(item.name, x + 28, y + 104);

    ctx.fillStyle = 'rgba(203, 213, 225, 0.85)';
    ctx.font = '400 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(item.desc, x + 28, y + 150);

    // Subtle progress bar motif at card bottom
    drawRoundedRect(ctx, x + 28, y + 184, cardW - 56, 6, 3);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    drawRoundedRect(
      ctx,
      x + 28,
      y + 184,
      (cardW - 56) * (isHighlight ? 0.92 : 0.48),
      6,
      3
    );
    ctx.fillStyle = isHighlight ? '#F5C451' : 'rgba(56, 189, 248, 0.55)';
    ctx.fill();

    ctx.restore();
  });

  ctx.restore();
}

// SCENE 3 (12–18s): Live Product Craft (Desktop Platform + Mobile App Sync)
function renderScene3Craft(
  ctx: CanvasRenderingContext2D,
  localT: number,
  t: number
) {
  const alpha = sceneEnvelope(localT, 6);
  ctx.save();
  ctx.globalAlpha = alpha;

  const leftP = easeOutExpo(localT / 0.9);
  ctx.save();
  ctx.globalAlpha = alpha * leftP;
  ctx.fillStyle = '#38BDF8';
  ctx.font = '700 20px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('03. PRODUCT ARCHITECTURE & UX', 110, 236 + (1 - leftP) * 20);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 62px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Engineered for Speed,', 110, 318 + (1 - leftP) * 24);
  ctx.fillStyle = '#BAE6FD';
  ctx.fillText('Security & Conversion.', 110, 392 + (1 - leftP) * 28);

  ctx.fillStyle = 'rgba(203, 213, 225, 0.85)';
  ctx.font = '400 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('We pair clean interfaces with serverless edge APIs,', 110, 464);
  ctx.fillText('automated checkout, and instant credential workflows.', 110, 502);

  const highlights = [
    'Responsive Web + Mobile Design Systems',
    'Role-Based Cloud Security & Encrypted Data',
    'Razorpay Payments & Automated PDF / QR Engines',
    'Fast Load Times & Technical SEO Foundations',
  ];

  highlights.forEach((h, idx) => {
    const hp = easeOutCubic((localT - 0.55 - idx * 0.22) / 0.6);
    const y = 584 + idx * 66;
    ctx.save();
    ctx.globalAlpha = alpha * hp;
    drawRoundedRect(ctx, 110, y - 24, 34, 34, 9);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Checkmark
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(119, y - 7);
    ctx.lineTo(125, y - 1);
    ctx.lineTo(136, y - 14);
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(h, 164, y);
    ctx.restore();
  });
  ctx.restore();

  // Right stage: Floating Browser + Mobile Mockup synchronized in real time
  const stageP = easeOutExpo((localT - 0.2) / 1.0);
  const floatY = Math.sin(t * 2.0) * 9;

  ctx.save();
  ctx.globalAlpha = alpha * stageP;
  ctx.translate(930 + (1 - stageP) * 60, 198 + floatY);

  // Desktop App Frame
  drawRoundedRect(ctx, 0, 0, 820, 540, 24);
  ctx.fillStyle = 'rgba(8, 22, 42, 0.92)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.24)';
  ctx.stroke();

  // Top browser bar
  drawRoundedRect(ctx, 0, 0, 820, 54, 24);
  ctx.fillStyle = 'rgba(15, 76, 129, 0.35)';
  ctx.fill();
  [28, 52, 76].forEach((dotX, idx) => {
    ctx.beginPath();
    ctx.arc(dotX, 27, 6, 0, Math.PI * 2);
    ctx.fillStyle =
      idx === 0
        ? 'rgba(186, 230, 253, 0.55)'
        : idx === 1
          ? 'rgba(56, 189, 248, 0.55)'
          : 'rgba(245, 196, 81, 0.65)';
    ctx.fill();
  });
  ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
  ctx.font = '600 15px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('codexskillsandtechnologies.in  ·  Production Architecture', 112, 32);

  // Sidebar inside desktop app
  drawRoundedRect(ctx, 24, 78, 176, 434, 14);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    drawRoundedRect(ctx, 42, 106 + i * 52, 140, 28, 8);
    ctx.fillStyle =
      i === 1 ? 'rgba(56, 189, 248, 0.25)' : 'rgba(255, 255, 255, 0.07)';
    ctx.fill();
  }

  // Main Analytics / Growth Curve Card inside desktop app
  drawRoundedRect(ctx, 224, 78, 570, 236, 16);
  ctx.fillStyle = 'rgba(15, 76, 129, 0.22)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#BAE6FD';
  ctx.font = '600 16px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('CLIENT PLATFORM PERFORMANCE & GROWTH', 252, 114);

  // Animated rising SVG-style growth curve
  const curveProg = easeInOutCubic((localT - 0.5) / 2.6);
  const pts: Array<[number, number]> = [
    [256, 276],
    [340, 254],
    [426, 260],
    [514, 208],
    [606, 192],
    [694, 152],
    [762, 134],
  ];
  ctx.save();
  ctx.beginPath();
  ctx.rect(248, 118, 530 * curveProg, 180);
  ctx.clip();

  // Area fill under curve
  ctx.beginPath();
  ctx.moveTo(pts[0][0], 292);
  pts.forEach(([px, py]) => ctx.lineTo(px, py));
  ctx.lineTo(pts[pts.length - 1][0], 292);
  ctx.closePath();
  const areaGrad = ctx.createLinearGradient(0, 130, 0, 294);
  areaGrad.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
  areaGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = areaGrad;
  ctx.fill();

  // Stroke curve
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

  // Bottom 3 module tiles inside desktop frame
  const subLabels = ['Edge APIs', 'Cloud Auth', 'Automated PDFs'];
  subLabels.forEach((lbl, idx) => {
    const tx = 224 + idx * 196;
    drawRoundedRect(ctx, tx, 336, 178, 176, 14);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.14)';
    ctx.stroke();

    ctx.fillStyle = '#38BDF8';
    ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(`0${idx + 1}`, tx + 20, 372);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(lbl, tx + 20, 412);

    drawRoundedRect(ctx, tx + 20, 444, 138, 10, 5);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.fill();
    drawRoundedRect(ctx, tx + 20, 468, 98, 10, 5);
    ctx.fillStyle = 'rgba(245, 196, 81, 0.35)';
    ctx.fill();
  });

  // Floating Synchronized Mobile App Card (overlapping bottom-right cleanly)
  const mobFloat = Math.cos(t * 2.2) * 8;
  ctx.save();
  ctx.translate(648, 256 + mobFloat);
  drawRoundedRect(ctx, 0, 0, 234, 412, 32);
  ctx.fillStyle = '#061326';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
  ctx.stroke();

  // Mobile speaker notch
  drawRoundedRect(ctx, 82, 16, 70, 8, 4);
  ctx.fillStyle = 'rgba(186, 230, 253, 0.28)';
  ctx.fill();

  // Mobile header card
  drawRoundedRect(ctx, 18, 42, 198, 104, 18);
  const mGrad = ctx.createLinearGradient(18, 42, 216, 146);
  mGrad.addColorStop(0, '#0F4C81');
  mGrad.addColorStop(1, '#1D6FA5');
  ctx.fillStyle = mGrad;
  ctx.fill();
  ctx.fillStyle = '#BAE6FD';
  ctx.font = '700 13px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('MOBILE SYNC', 34, 74);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Touch-First UI', 34, 112);

  // Mobile list rows
  for (let r = 0; r < 4; r++) {
    const ry = 166 + r * 54;
    drawRoundedRect(ctx, 18, ry, 198, 42, 12);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.fillStyle = r === 0 ? '#F5C451' : '#38BDF8';
    ctx.beginPath();
    ctx.arc(38, ry + 21, 6, 0, Math.PI * 2);
    ctx.fill();
    drawRoundedRect(ctx, 56, ry + 15, 134 - r * 14, 11, 5);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.36)';
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
  ctx.restore();
}

// SCENE 4 (18–24s): Global Delivery Network & Impact Metrics
function renderScene4Global(
  ctx: CanvasRenderingContext2D,
  localT: number,
  t: number,
  settings: ReelRenderSettings
) {
  const alpha = sceneEnvelope(localT, 6);
  ctx.save();
  ctx.globalAlpha = alpha;

  const headP = easeOutExpo(localT / 0.85);
  ctx.fillStyle = '#38BDF8';
  ctx.font = '700 20px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('04. GLOBAL DELIVERY NETWORK', 110, 190 + (1 - headP) * 18);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 62px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Built in India. Delivering Worldwide.', 110, 264 + (1 - headP) * 26);

  // Stylized global network map container
  drawRoundedRect(ctx, 110, 314, 1700, 444, 24);
  ctx.fillStyle = 'rgba(8, 24, 46, 0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Subtle latitude/longitude arcs inside map
  ctx.save();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.1)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    const y = 314 + i * 74;
    ctx.beginPath();
    ctx.moveTo(140, y);
    ctx.lineTo(1780, y);
    ctx.stroke();
  }
  for (let i = 1; i < 10; i++) {
    const x = 110 + i * 170;
    ctx.beginPath();
    ctx.moveTo(x, 336);
    ctx.lineTo(x, 736);
    ctx.stroke();
  }
  ctx.restore();

  const hq = { x: 1188, y: 562, label: 'INDIA · HQ (Kanchipuram)' };
  const hubs = [
    { x: 354, y: 454, label: 'United States' },
    { x: 468, y: 398, label: 'Canada' },
    { x: 786, y: 422, label: 'United Kingdom' },
    { x: 896, y: 456, label: 'Germany & EU' },
    { x: 1034, y: 534, label: 'UAE · Dubai' },
    { x: 1384, y: 604, label: 'Singapore' },
    { x: 1560, y: 682, label: 'Australia' },
    { x: 1528, y: 472, label: 'Japan' },
  ];

  // Draw glowing quadratic delivery arcs + travelling signal dots
  hubs.forEach((hub, idx) => {
    const arcP = easeInOutCubic((localT - 0.35 - idx * 0.14) / 1.1);
    const ctrlX = (hq.x + hub.x) / 2;
    const ctrlY = Math.min(hq.y, hub.y) - 110 - (idx % 2) * 32;

    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([8, 8]);
    ctx.lineDashOffset = -t * 36;
    ctx.beginPath();
    ctx.moveTo(hq.x, hq.y);
    ctx.quadraticCurveTo(ctrlX, ctrlY, hub.x, hub.y);
    ctx.stroke();
    ctx.restore();

    // Moving light packet along quadratic Bezier
    const u = (t * 0.55 + idx * 0.17) % 1;
    const px =
      (1 - u) * (1 - u) * hq.x + 2 * (1 - u) * u * ctrlX + u * u * hub.x;
    const py =
      (1 - u) * (1 - u) * hq.y + 2 * (1 - u) * u * ctrlY + u * u * hub.y;

    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#F5C451';
    ctx.fill();

    // Hub pin + crisp label
    ctx.save();
    ctx.globalAlpha = alpha * arcP;
    ctx.beginPath();
    ctx.arc(hub.x, hub.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#38BDF8';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hub.x, hub.y, 14, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.fill();

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(hub.label, hub.x, hub.y + 34);
    ctx.restore();
  });

  // Pulsing India HQ marker
  const pulse = 18 + Math.sin(t * 4) * 6;
  ctx.beginPath();
  ctx.arc(hq.x, hq.y, pulse, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(245, 196, 81, 0.22)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hq.x, hq.y, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#F5C451';
  ctx.fill();

  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 20px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(hq.label, hq.x, hq.y + 42);
  ctx.restore();

  // Bottom 4 crisp numeric proof cards (animated count-up)
  const countP = easeOutExpo((localT - 0.6) / 1.4);
  const metrics = [
    { val: `${Math.round(8 * countP)}+`, label: 'Core Engineering Services' },
    { val: `${Math.round(9 * countP)}+`, label: 'Global Delivery Markets' },
    {
      val: `${Math.round(settings.domainCount * countP)}`,
      label: 'Guided Tech Internship Tracks',
    },
    { val: `${Math.round(100 * countP)}%`, label: 'Custom Production Code' },
  ];

  metrics.forEach((m, i) => {
    const mx = 110 + i * 432;
    const my = 792;
    drawRoundedRect(ctx, mx, my, 404, 152, 18);
    ctx.fillStyle = 'rgba(15, 76, 129, 0.24)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = i === 3 ? '#F5C451' : '#38BDF8';
    ctx.font = '800 54px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(m.val, mx + 30, my + 78);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 21px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(m.label, mx + 30, my + 122);
  });

  ctx.restore();
}

// SCENE 5 (24–30s): Verified Governance, MSME & Academy Ecosystem
function renderScene5Trust(ctx: CanvasRenderingContext2D, localT: number) {
  const alpha = sceneEnvelope(localT, 6);
  ctx.save();
  ctx.globalAlpha = alpha;

  const headP = easeOutExpo(localT / 0.85);
  ctx.fillStyle = '#F5C451';
  ctx.font = '700 20px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('05. VERIFIED GOVERNANCE & CREDENTIALS', 110, 206 + (1 - headP) * 18);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 62px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Registered Enterprise Credibility.', 110, 282 + (1 - headP) * 24);

  const cards = [
    {
      kicker: 'GOVERNMENT OF INDIA',
      title: 'MSME Registered Enterprise',
      detail: `Registration ID: ${CODEX_ENTERPRISE.udyamNumber}`,
      body: 'Officially registered Micro Enterprise operating under transparent compliance and verified legal standing.',
      accent: '#38BDF8',
    },
    {
      kicker: 'TAMIL NADU ECOSYSTEM',
      title: 'StartupTN Recognized',
      detail: `Founded & Led by ${CODEX_ENTERPRISE.signatory}`,
      body: 'Headquartered in Kanchipuram, Tamil Nadu — uniting client software engineering with career-ready technical training.',
      accent: '#F5C451',
    },
    {
      kicker: 'CREDENTIAL INTEGRITY',
      title: 'Public QR Verification',
      detail: 'Offer Letters · Certificates · LORs',
      body: 'Every graduate credential carries an instant QR verification record backed by our live public registry.',
      accent: '#BAE6FD',
    },
  ];

  cards.forEach((c, idx) => {
    const p = easeOutExpo((localT - 0.35 - idx * 0.25) / 0.85);
    const x = 110 + idx * 578;
    const y = 356;
    ctx.save();
    ctx.globalAlpha = alpha * p;
    ctx.translate(0, (1 - p) * 34);

    drawRoundedRect(ctx, x, y, 544, 498, 24);
    ctx.fillStyle = 'rgba(10, 29, 55, 0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.22)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Top bar accent
    drawRoundedRect(ctx, x + 32, y + 36, 72, 6, 3);
    ctx.fillStyle = c.accent;
    ctx.fill();

    ctx.fillStyle = c.accent;
    ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(c.kicker, x + 32, y + 88);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 36px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(c.title, x + 32, y + 148);

    drawRoundedRect(ctx, x + 32, y + 182, 480, 56, 12);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fill();
    ctx.fillStyle = '#BAE6FD';
    ctx.font = '600 20px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(c.detail, x + 52, y + 218);

    // Multi-line wrapped body copy
    ctx.fillStyle = 'rgba(203, 213, 225, 0.88)';
    ctx.font = '400 24px "Plus Jakarta Sans", system-ui, sans-serif';
    wrapText(ctx, c.body, x + 32, y + 292, 480, 38);

    ctx.restore();
  });

  ctx.restore();
}

// SCENE 6 (30–36s): Executive Closing CTA
function renderScene6Action(
  ctx: CanvasRenderingContext2D,
  localT: number,
  t: number,
  settings: ReelRenderSettings
) {
  const alpha = sceneEnvelope(localT, 6);
  ctx.save();
  ctx.globalAlpha = alpha;

  // Radiant center spotlight ring
  const ringScale = easeOutExpo(localT / 1.1);
  ctx.save();
  ctx.translate(REEL_WIDTH * 0.5, 480);
  const halo = ctx.createRadialGradient(0, 0, 40, 0, 0, 520 * ringScale);
  halo.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
  halo.addColorStop(0.55, 'rgba(15, 76, 129, 0.12)');
  halo.addColorStop(1, 'rgba(6, 16, 31, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 520 * ringScale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawCodexEmblem(ctx, REEL_WIDTH * 0.5, 272, 124, ringScale, t);

  const p1 = easeOutExpo((localT - 0.25) / 0.85);
  ctx.save();
  ctx.globalAlpha = alpha * p1;
  ctx.textAlign = 'center';

  ctx.fillStyle = '#F5C451';
  ctx.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(
    'START YOUR NEXT DIGITAL PROJECT',
    REEL_WIDTH * 0.5,
    404 + (1 - p1) * 18
  );

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 78px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'Let’s Build Something Remarkable.',
    REEL_WIDTH * 0.5,
    502 + (1 - p1) * 28
  );

  const p2 = easeOutCubic((localT - 0.65) / 0.8);
  ctx.globalAlpha = alpha * p2;
  ctx.fillStyle = 'rgba(203, 213, 225, 0.9)';
  ctx.font = '500 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'Custom Web Apps · Mobile Products · AI Automation · Dedicated Engineering Partner',
    REEL_WIDTH * 0.5,
    576 + (1 - p2) * 18
  );

  // Contact strip inside video closing card
  const p3 = easeOutExpo((localT - 1.0) / 0.85);
  ctx.globalAlpha = alpha * p3;
  drawRoundedRect(ctx, 310, 646, 1300, 128, 22);
  ctx.fillStyle = 'rgba(10, 29, 55, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#38BDF8';
  ctx.font = '700 28px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(CODEX_ENTERPRISE.website, REEL_WIDTH * 0.5, 700);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '500 23px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    `${settings.companyEmail}   ·   ${settings.companyPhone}   ·   Kanchipuram, Tamil Nadu`,
    REEL_WIDTH * 0.5,
    746
  );
  ctx.restore();

  ctx.restore();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(' ');
  let line = '';
  let currentY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
  }
}

export function renderCompanyReelFrame(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  settings: ReelRenderSettings
) {
  const wrappedT = ((timeSec % REEL_DURATION_SEC) + REEL_DURATION_SEC) % REEL_DURATION_SEC;
  const sceneIndex = Math.min(5, Math.floor(wrappedT / 6));
  const localT = wrappedT - sceneIndex * 6;

  drawBackdrop(ctx, wrappedT, sceneIndex);
  drawFrameChrome(ctx, sceneIndex, wrappedT);

  if (sceneIndex === 0) {
    renderScene1Vision(ctx, localT, wrappedT);
  } else if (sceneIndex === 1) {
    renderScene2Capabilities(ctx, localT, wrappedT);
  } else if (sceneIndex === 2) {
    renderScene3Craft(ctx, localT, wrappedT);
  } else if (sceneIndex === 3) {
    renderScene4Global(ctx, localT, wrappedT, settings);
  } else if (sceneIndex === 4) {
    renderScene5Trust(ctx, localT);
  } else {
    renderScene6Action(ctx, localT, wrappedT, settings);
  }
}

/**
 * Lightweight, zero-dependency Web Audio API corporate ambient score generator.
 * Synthesizes warm, subtle glass-pad chords that respond smoothly to scene shifts
 * when the visitor explicitly enables audio.
 */
export class CorporateAmbientAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oscillators: OscillatorNode[] = [];
  private currentScene = -1;
  private enabled = false;

  public start() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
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
      filter.frequency.setValueAtTime(920, this.ctx.currentTime);

      this.masterGain.connect(filter);
      filter.connect(this.ctx.destination);

      // 3-voice warm corporate synth pad
      const baseFreqs = [130.81, 196.0, 246.94];
      this.oscillators = baseFreqs.map((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const voiceGain = this.ctx!.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, this.ctx!.currentTime);
        voiceGain.gain.setValueAtTime(idx === 0 ? 0.35 : 0.18, this.ctx!.currentTime);
        osc.connect(voiceGain);
        voiceGain.connect(this.masterGain!);
        osc.start();
        return osc;
      });
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.enabled = true;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.linearRampToValueAtTime(0.085, this.ctx.currentTime + 0.6);
    }
  }

  public setScene(sceneIndex: number) {
    if (!this.enabled || !this.ctx || sceneIndex === this.currentScene) return;
    this.currentScene = sceneIndex;

    // Subtle uplifting cinematic chord progression across the 6 scenes
    const chords: number[][] = [
      [130.81, 196.0, 246.94], // Cmaj7
      [146.83, 220.0, 261.63], // Dm7
      [164.81, 246.94, 293.66], // Em7
      [174.61, 261.63, 329.63], // Fmaj7
      [196.0, 293.66, 369.99], // Gmaj7
      [130.81, 196.0, 261.63], // C resolve
    ];
    const target = chords[sceneIndex % chords.length];
    const now = this.ctx.currentTime;
    this.oscillators.forEach((osc, i) => {
      if (target[i]) {
        osc.frequency.exponentialRampToValueAtTime(target[i], now + 0.9);
      }
    });
  }

  public pause() {
    this.enabled = false;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 0.35);
    }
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
  }
}
