import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import {
  BRAND_ASSETS,
  CODEX_ENTERPRISE,
  computeInclusive30DayPeriod,
  formatCertificateIdDisplay,
  formatInternshipDateDisplay,
  getCertificateDomainWording,
  parseInternshipDate,
} from '../data/curriculum';
import type {
  CertificateRecord,
  InternshipStudent,
  RecommendationLetter,
  WebsiteSettings,
} from '../types';

interface LoadedImageAsset {
  dataUrl: string;
  format: 'PNG' | 'JPEG';
  width: number;
  height: number;
}

const imageAssetCache = new Map<string, LoadedImageAsset>();

async function loadImageAsset(src: string): Promise<LoadedImageAsset | null> {
  if (imageAssetCache.has(src)) {
    return imageAssetCache.get(src)!;
  }
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return null;
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx || !canvas.width || !canvas.height) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        const isJpeg = /\.jpe?g$/i.test(src);
        const format: 'PNG' | 'JPEG' = isJpeg ? 'JPEG' : 'PNG';
        const dataUrl = isJpeg
          ? canvas.toDataURL('image/jpeg', 0.96)
          : canvas.toDataURL('image/png');
        const asset: LoadedImageAsset = {
          dataUrl,
          format,
          width: canvas.width,
          height: canvas.height,
        };
        imageAssetCache.set(src, asset);
        resolve(asset);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function toTitleCaseName(raw: string): string {
  const trimmed = (raw || '').trim().replace(/\s+/g, ' ');
  if (!trimmed) return 'Student Name';
  if (trimmed === trimmed.toUpperCase() || trimmed === trimmed.toLowerCase()) {
    return trimmed
      .toLowerCase()
      .split(/\s+/)
      .map((part) =>
        part.length > 0 ? part[0].toUpperCase() + part.slice(1) : ''
      )
      .join(' ');
  }
  return trimmed;
}

function getBaseCanvasNameFontSize(name: string): number {
  const len = name.length;
  if (len <= 14) return 138;
  if (len <= 20) return 120;
  if (len <= 26) return 105;
  if (len <= 33) return 93;
  if (len <= 42) return 81;
  if (len <= 52) return 69;
  return 60;
}

function splitNameIntoTwoBalancedLines(
  ctx: CanvasRenderingContext2D,
  name: string
): [string, string] | null {
  const words = name.split(/\s+/).filter(Boolean);
  if (words.length < 2) return null;

  let bestSplit: [string, string] = [
    words.slice(0, Math.ceil(words.length / 2)).join(' '),
    words.slice(Math.ceil(words.length / 2)).join(' '),
  ];
  let bestMaxWidth = Number.POSITIVE_INFINITY;

  for (let i = 1; i < words.length; i++) {
    const left = words.slice(0, i).join(' ');
    const right = words.slice(i).join(' ');
    const maxW = Math.max(ctx.measureText(left).width, ctx.measureText(right).width);
    if (maxW < bestMaxWidth) {
      bestMaxWidth = maxW;
      bestSplit = [left, right];
    }
  }
  return bestSplit;
}

async function renderGoldCursiveNamePng(
  rawName: string
): Promise<{ dataUrl: string; width: number; height: number } | null> {
  if (typeof document === 'undefined') return null;
  try {
    if (document.fonts) {
      await Promise.race([
        Promise.all([
          typeof document.fonts.load === 'function'
            ? document.fonts.load('48px "Great Vibes"')
            : Promise.resolve(),
          document.fonts.ready || Promise.resolve(),
        ]),
        new Promise((resolve) => setTimeout(resolve, 2500)),
      ]).catch(() => {});
    }

    const name = toTitleCaseName(rawName);
    const canvas = document.createElement('canvas');
    // Exact 660:82 (3x) aspect ratio matching Zone 3 (Y: 266px to 348px) with generous headroom for swashes
    const W = 1980;
    const H = 246;
    const maxTextW = W - 120;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    let fontSize = getBaseCanvasNameFontSize(name);
    const setFont = (px: number) => {
      ctx.font = `${px}px "Great Vibes", "Playfair Display", Georgia, serif`;
    };

    setFont(fontSize);
    while (fontSize > 60 && ctx.measureText(name).width > maxTextW) {
      fontSize -= 3;
      setFont(fontSize);
    }

    const grad = ctx.createLinearGradient(0, 24, 0, H - 24);
    grad.addColorStop(0, '#966510');
    grad.addColorStop(0.45, '#D8A328');
    grad.addColorStop(0.75, '#B58016');
    grad.addColorStop(1, '#8A5B0B');

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = grad;

    if (ctx.measureText(name).width > maxTextW && name.includes(' ')) {
      let wrapSize = 66;
      setFont(wrapSize);
      const lines = splitNameIntoTwoBalancedLines(ctx, name);
      if (lines) {
        while (
          wrapSize > 42 &&
          (ctx.measureText(lines[0]).width > maxTextW ||
            ctx.measureText(lines[1]).width > maxTextW)
        ) {
          wrapSize -= 3;
          setFont(wrapSize);
        }
        const lineStep = wrapSize * 1.18;
        const firstY = H / 2 - lineStep / 2 + 2;
        ctx.fillText(lines[0], W / 2, firstY);
        ctx.fillText(lines[1], W / 2, firstY + lineStep);
      } else {
        ctx.fillText(name, W / 2, H / 2 + 2);
      }
    } else {
      while (fontSize > 36 && ctx.measureText(name).width > maxTextW) {
        fontSize -= 3;
        setFont(fontSize);
      }
      ctx.fillText(name, W / 2, H / 2 + 2);
    }

    return {
      dataUrl: canvas.toDataURL('image/png'),
      width: W,
      height: H,
    };
  } catch {
    return null;
  }
}

function formatDateDisplay(
  input?: string | Date | { toDate?: () => Date; seconds?: number } | null
): string {
  return formatInternshipDateDisplay(input);
}

function parseTimestamp(
  val?: { toDate?: () => Date; seconds?: number } | string | null
): Date {
  return parseInternshipDate(val) || new Date();
}

function richParagraph(
  doc: jsPDF,
  segments: Array<[string, boolean]>,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words: Array<{ word: string; bold: boolean }> = [];
  segments.forEach(([text, bold]) => {
    text.split(/(\s+)/).forEach((part) => {
      if (part !== '') {
        words.push({ word: part, bold });
      }
    });
  });

  let cx = x;
  let cy = y;

  words.forEach(({ word, bold }) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    if (/^\s+$/.test(word)) {
      if (cx > x) {
        cx += doc.getTextWidth(' ');
      }
      return;
    }
    const wordWidth = doc.getTextWidth(word);
    if (cx + wordWidth > x + maxWidth && cx > x) {
      cx = x;
      cy += lineHeight;
    }
    doc.text(word, cx, cy);
    cx += wordWidth;
  });

  return cy + lineHeight;
}

/**
 * Draws the CODEX wordmark with the navy + gold diagonal X accent.
 */
function drawCodexBrandWordmark(
  doc: jsPDF,
  x: number,
  baselineY: number,
  scale = 1
): void {
  const NAVY: [number, number, number] = [13, 30, 68];
  const GOLD: [number, number, number] = [235, 168, 22];

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28 * scale);
  doc.text('CODE', x, baselineY);
  const codeWidth = doc.getTextWidth('CODE');

  // Vector X right after CODE
  const xStart = x + codeWidth + 1.4 * scale;
  const xW = 10.2 * scale;
  const xH = 7.4 * scale;
  const yTop = baselineY - xH;
  const yBot = baselineY;

  // Navy "\" stroke
  doc.setFillColor(...NAVY);
  const s = 2.0 * scale;
  doc.triangle(xStart, yTop, xStart + s, yTop, xStart + xW, yBot, 'F');
  doc.triangle(xStart, yTop, xStart + xW - s, yBot, xStart + xW, yBot, 'F');

  // Dynamic extending Gold "/" wing
  doc.setFillColor(...GOLD);
  doc.triangle(
    xStart - 1.2 * scale,
    yBot + 0.6 * scale,
    xStart + 0.9 * scale,
    yBot + 0.6 * scale,
    xStart + xW + 2.6 * scale,
    yTop - 1.8 * scale,
    'F'
  );
  doc.triangle(
    xStart - 1.2 * scale,
    yBot + 0.6 * scale,
    xStart + xW + 0.5 * scale,
    yTop - 1.8 * scale,
    xStart + xW + 2.6 * scale,
    yTop - 1.8 * scale,
    'F'
  );
}

function drawContactCircleIcon(
  doc: jsPDF,
  cx: number,
  cy: number,
  kind: 'phone' | 'web' | 'email' | 'pin'
): void {
  const NAVY: [number, number, number] = [13, 30, 68];
  doc.setFillColor(...NAVY);
  doc.circle(cx, cy, 2.25, 'F');

  doc.setDrawColor(255, 255, 255);
  doc.setFillColor(255, 255, 255);
  doc.setLineWidth(0.24);

  if (kind === 'phone') {
    doc.line(cx - 0.85, cy - 0.8, cx - 0.25, cy - 0.95);
    doc.line(cx - 0.85, cy - 0.8, cx - 0.5, cy + 0.5);
    doc.line(cx - 0.5, cy + 0.5, cx + 0.8, cy + 0.95);
    doc.line(cx + 0.8, cy + 0.95, cx + 0.95, cy + 0.35);
    doc.line(cx + 0.3, cy + 0.35, cx + 0.95, cy + 0.35);
    doc.line(cx - 0.25, cy - 0.95, cx - 0.25, cy - 0.35);
  } else if (kind === 'web') {
    doc.circle(cx, cy, 1.15, 'S');
    doc.line(cx - 1.15, cy, cx + 1.15, cy);
    doc.ellipse(cx, cy, 0.52, 1.15, 'S');
  } else if (kind === 'email') {
    doc.rect(cx - 1.15, cy - 0.8, 2.3, 1.6, 'S');
    doc.line(cx - 1.15, cy - 0.8, cx, cy + 0.15);
    doc.line(cx + 1.15, cy - 0.8, cx, cy + 0.15);
  } else {
    doc.circle(cx, cy - 0.32, 0.72, 'F');
    doc.triangle(cx - 0.68, cy - 0.12, cx + 0.68, cy - 0.12, cx, cy + 1.25, 'F');
    doc.setFillColor(...NAVY);
    doc.circle(cx, cy - 0.34, 0.26, 'F');
  }
}

function drawBlueHandwrittenSignature(doc: jsPDF, x: number, y: number): void {
  doc.setDrawColor(30, 64, 175);
  doc.setLineCap('round');
  doc.setLineJoin('round');

  doc.setLineWidth(0.55);
  doc.lines([[10, -1.6, 17, -2.5, 22, -2.1]], x, y - 7.5);
  doc.lines([[-1.2, 3.2, -2.1, 7.2, -3.4, 10.2]], x + 10.2, y - 8.2);

  doc.setLineWidth(0.45);
  doc.lines(
    [
      [1.2, -3.2, 2.5, -5.6, 2.4, -7.2],
      [-0.4, 2.4, -1.5, 6.2, -1.2, 7.1],
      [1.1, -1.8, 2.2, -2.3, 2.6, 0.1],
      [1.3, 0.2, 2.8, -1.6, 3.5, -1.5],
      [-1.1, 0.2, -1.9, 1.8, 0.2, 1.8],
      [1.5, 0, 2.3, -1.7, 2.7, -1.9],
      [-0.4, 1.1, 0.3, 2.0, 1.7, 1.5],
      [1.1, -0.4, 1.9, -1.8, 2.5, -1.6],
      [-0.3, 1.2, 0.7, 1.9, 2.2, 1.2],
      [1.0, -0.5, 1.9, -1.6, 2.7, -1.4],
      [-0.1, 0.9, 0.8, 1.5, 2.3, 1.1],
    ],
    x + 11.4,
    y + 0.6
  );

  doc.setLineWidth(0.55);
  doc.lines(
    [
      [-3.5, -0.8, -5.8, 2.2, -5.2, 5.8],
      [0.6, 3.2, 4.2, 3.4, 5.5, 0.6],
      [0.8, -1.6, -1.8, -1.3, -2.6, -1.0],
    ],
    x + 39.2,
    y - 7.6
  );
  doc.lines(
    [
      [-0.4, 3.2, -0.9, 6.5, -1.8, 8.8],
      [2.6, -1.2, 5.4, -2.0, 7.5, -2.2],
    ],
    x + 39.6,
    y - 1.6
  );
  doc.setFillColor(30, 64, 175);
  doc.circle(x + 43.2, y - 0.5, 0.42, 'F');
}

function drawCodexOfferStamp(doc: jsPDF, cx: number, cy: number): void {
  const NAVY: [number, number, number] = [13, 30, 68];

  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.6);
  doc.circle(cx, cy, 14.2, 'S');
  doc.setLineWidth(0.26);
  doc.circle(cx, cy, 9.6, 'S');

  const ringText = 'SOLUTIONS AND TECHNOLOGIES';
  const radius = 11.8;
  const startAngleDeg = 196;
  const endAngleDeg = -16;
  const stepDeg = (endAngleDeg - startAngleDeg) / (ringText.length - 1);

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(4.4);

  for (let i = 0; i < ringText.length; i++) {
    const ch = ringText[i];
    if (ch === ' ') continue;
    const deg = startAngleDeg + i * stepDeg;
    const rad = (deg * Math.PI) / 180;
    const tx = cx + Math.cos(rad) * radius;
    const ty = cy - Math.sin(rad) * radius;
    doc.text(ch, tx, ty, {
      align: 'center',
      baseline: 'middle',
      angle: deg - 90,
    });
  }

  doc.setFontSize(5.0);
  doc.text('*', cx, cy + 12.2, { align: 'center', baseline: 'middle' });

  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.2);
  doc.line(cx - 8.2, cy - 3.2, cx + 8.2, cy - 3.2);
  doc.line(cx - 8.2, cy + 3.1, cx + 8.2, cy + 3.1);

  drawCodexBrandWordmark(doc, cx - 7.0, cy + 0.7, 0.24);

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.0);
  doc.text('Kanchipuram', cx, cy + 5.7, { align: 'center' });
}

export async function downloadOfferLetterPdf(
  student: InternshipStudent,
  settings?: Partial<WebsiteSettings>
): Promise<void> {
  const [msmeAsset, startupTnAsset] = await Promise.all([
    loadImageAsset(BRAND_ASSETS.msmeOfficial),
    loadImageAsset(BRAND_ASSETS.startupTn),
  ]);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const W = 210;
  const L = 12;
  const R = 198;
  const CW = R - L;
  const NAVY: [number, number, number] = [13, 30, 68];
  const GOLD: [number, number, number] = [235, 168, 22];
  const AMBER_TEXT: [number, number, number] = [180, 120, 18];
  const INK: [number, number, number] = [24, 32, 48];

  const issued = parseTimestamp(student.createdAt);
  const period = computeInclusive30DayPeriod(student.internshipStartDate || issued);
  const startDisp = period.startDisplay;
  const endDisp = period.endDisplay;
  const issuedDisp = formatDateDisplay(issued);
  const cleanCode = student.studentCode.replace(/^COD-/i, '').toUpperCase();
  const internId = `CXS/INTERN/${cleanCode}`;

  const companyPhone = settings?.companyPhone || CODEX_ENTERPRISE.phone;
  const companyWebsite = settings?.companyWebsite || CODEX_ENTERPRISE.website;
  const companyEmail = settings?.companyEmail || CODEX_ENTERPRISE.email;
  const companyAddress = settings?.companyAddress || CODEX_ENTERPRISE.address;
  const signatoryName = settings?.signatoryName || CODEX_ENTERPRISE.signatory;
  const cityPinSummary = companyAddress.includes('Kanchipuram')
    ? 'Kanchipuram – 600096, Tamil Nadu, India.'
    : companyAddress;

  // Clean White Page
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, W, 297, 'F');

  // Giant subtle background "X" watermark matching the CODEX mark
  doc.setFillColor(242, 244, 248);
  doc.triangle(78, 174, 96, 174, 172, 252, 'F');
  doc.triangle(78, 174, 154, 252, 172, 252, 'F');
  doc.setFillColor(253, 247, 230);
  doc.triangle(72, 254, 90, 254, 210, 148, 'F');
  doc.triangle(72, 254, 210, 134, 210, 148, 'F');

  // Top Header Left: CODEX Logo with Gold Winged X
  drawCodexBrandWordmark(doc, L + 1.5, 21.5, 1.0);
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.text('SOLUTIONS AND TECHNOLOGIES', L + 2.0, 27.4, { charSpace: 0.45 });
  doc.setFontSize(6.6);
  doc.text('BUILD   •   DEVELOP   •   INNOVATE', L + 4.8, 33.0, {
    charSpace: 0.45,
  });

  // Top Header Vertical Gold Divider
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.45);
  doc.line(129, 10, 129, 36.5);

  // Top Header Right: Contact Rows with Navy Circle Icons
  const contactRows: Array<{
    kind: 'phone' | 'web' | 'email' | 'pin';
    text: string;
    y: number;
  }> = [
    { kind: 'phone', text: companyPhone, y: 12.6 },
    { kind: 'web', text: companyWebsite, y: 19.3 },
    { kind: 'email', text: companyEmail, y: 26.0 },
    { kind: 'pin', text: cityPinSummary, y: 32.7 },
  ];

  contactRows.forEach((row) => {
    drawContactCircleIcon(doc, 136, row.y - 1.0, row.kind);
    doc.setTextColor(...INK);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(row.text, 141.5, row.y);
  });

  // Horizontal Navy Header Divider + Right Slanted Gold Ribbon Tab
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.55);
  doc.line(0, 42.5, W, 42.5);
  doc.setFillColor(...GOLD);
  doc.triangle(174, 42.5, 179, 40.3, W, 40.3, 'F');
  doc.triangle(174, 42.5, W, 42.5, W, 40.3, 'F');

  // Metadata Row Below Divider
  doc.setTextColor(...INK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.text('Intern ID:', L, 51.5);
  doc.setFont('helvetica', 'normal');
  doc.text(internId, L + 16.5, 51.5);

  doc.setFont('helvetica', 'bold');
  doc.text('Date of Issue:', L, 56.8);
  doc.setFont('helvetica', 'normal');
  doc.text(issuedDisp, L + 22.5, 56.8);

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.text('Codex Solutions and Technologies', R, 51.5, { align: 'right' });

  doc.setTextColor(...INK);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.4);
  const formattedRightAddr = companyAddress.includes('Gandhi Street,')
    ? companyAddress.replace('Gandhi Street, ', 'Gandhi Street,\n')
    : doc.splitTextToSize(companyAddress, 82);
  doc.text(formattedRightAddr, R, 56.8, {
    align: 'right',
    lineHeightFactor: 1.28,
  });

  // Main Title with Gold Underline
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17.5);
  doc.setTextColor(...NAVY);
  const title = 'INTERNSHIP OFFER LETTER';
  doc.text(title, W / 2, 76.0, { align: 'center' });
  const tw = doc.getTextWidth(title);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.55);
  doc.line(W / 2 - tw / 2, 79.0, W / 2 + tw / 2, 79.0);

  // Salutation
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.2);
  doc.setTextColor(...INK);
  doc.text('Dear ', L, 89.5);
  const dearW = doc.getTextWidth('Dear ');
  doc.setFont('helvetica', 'bold');
  doc.text(`${student.fullName.toUpperCase()},`, L + dearW, 89.5);

  // Body Paragraphs
  doc.setFontSize(9.9);
  let y = 99.5;
  const para = (segs: Array<[string, boolean]>, gap = 4.0) => {
    y = richParagraph(doc, segs, L, y, CW, 5.05);
    y += gap;
  };

  para([
    ['We are pleased to offer you the position of ', false],
    [`${student.internshipDomain} Intern`, true],
    [' at ', false],
    ['Codex Solutions and Technologies', true],
    [
      '. We are delighted to welcome you to our internship program and look forward to supporting your learning and professional development.',
      false,
    ],
  ]);

  para([
    ['This internship is a ', false],
    ['30-Day (1-Month) Virtual Internship Program', true],
    [' with an effective duration from ', false],
    [startDisp, true],
    [' to ', false],
    [endDisp, true],
    [
      ` (${period.durationLabel}). It is designed to provide practical industry exposure, hands-on project experience, and an opportunity to enhance your technical and professional skills through structured learning and real-world assignments.`,
      false,
    ],
  ]);

  para([
    [
      'You are required to log in to the Codex Solutions Internship Portal to access your dashboard, complete the assigned tasks, submit your work, and track your internship progress. We encourage you to complete all assigned activities with dedication and maintain professional conduct throughout the program.',
      false,
    ],
  ]);

  para([
    [
      'Upon successful completion of all assigned tasks and internship requirements within the designated period, you will be awarded an Internship Completion Certificate in recognition of your successful participation and accomplishments.',
      false,
    ],
  ]);

  para(
    [
      [
        'We are confident that this internship will be a valuable step in your professional journey and wish you a rewarding learning experience with Codex Solutions and Technologies.',
        false,
      ],
    ],
    0
  );

  // Signatory, Official Stamp, Realistic MSME & StartupTN Accreditation Block
  const sy = Math.max(216, Math.min(224, y + 12));
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.4);
  doc.text('For Codex Solutions and Technologies,', L, sy);

  drawBlueHandwrittenSignature(doc, L + 2.5, sy + 14.0);

  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.55);
  doc.line(L, sy + 19.8, L + 52, sy + 19.8);

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.6);
  doc.text(signatoryName.toUpperCase(), L, sy + 24.6);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.3);
  doc.text('Founder & Chief Executive Officer', L, sy + 29.0);

  doc.setTextColor(...AMBER_TEXT);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.text('AUTHORIZED SIGNATORY', L, sy + 33.6);

  // Circular Codex Stamp
  drawCodexOfferStamp(doc, 98, sy + 18.5);

  // Vertical Gold Divider
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.42);
  doc.line(118.5, sy + 5.5, 118.5, sy + 32.0);

  // Realistic MSME Official Emblem (exact natural aspect ratio)
  if (msmeAsset) {
    const msmeW = 26.5;
    const msmeH = msmeW * (msmeAsset.height / msmeAsset.width);
    doc.addImage(
      msmeAsset.dataUrl,
      msmeAsset.format,
      123.5,
      sy + 5.5,
      msmeW,
      msmeH
    );
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.0);
    doc.setTextColor(71, 85, 105);
    doc.text(CODEX_ENTERPRISE.udyamNumber, 123.5 + msmeW / 2, sy + 5.5 + msmeH + 3.2, {
      align: 'center',
    });
  } else {
    doc.setTextColor(...NAVY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('MSME', 136, sy + 18, { align: 'center' });
    doc.setFontSize(5.2);
    doc.text(CODEX_ENTERPRISE.udyamNumber, 136, sy + 23, { align: 'center' });
  }

  // Vertical Gold Divider between MSME & StartupTN
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.42);
  doc.line(154.5, sy + 5.5, 154.5, sy + 32.0);

  // StartupTN Official Logo (Government of Tamil Nadu, exact natural aspect ratio)
  if (startupTnAsset) {
    const stnW = 39.0;
    const stnH = stnW * (startupTnAsset.height / startupTnAsset.width);
    const stnY = sy + 18.5 - stnH / 2 - 1.5;
    doc.addImage(
      startupTnAsset.dataUrl,
      startupTnAsset.format,
      158.5,
      stnY,
      stnW,
      stnH
    );
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.0);
    doc.setTextColor(71, 85, 105);
    doc.text('TAMIL NADU STARTUP ECOSYSTEM', 158.5 + stnW / 2, stnY + stnH + 4.2, {
      align: 'center',
    });
  }

  // Bottom Services Bar with Gold Separators
  const services = [
    'Web Development',
    'App Development',
    'Cloud Solutions',
    'IT Consulting',
    'Training & Internships',
  ];
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  const sep = '   |   ';
  const totalSvcW = services.reduce(
    (acc, item, idx) =>
      acc +
      doc.getTextWidth(item) +
      (idx < services.length - 1 ? doc.getTextWidth(sep) : 0),
    0
  );
  let sx = (W - totalSvcW) / 2;
  const svcY = 278.5;

  services.forEach((item, idx) => {
    doc.setTextColor(...NAVY);
    doc.text(item, sx, svcY);
    sx += doc.getTextWidth(item);
    if (idx < services.length - 1) {
      const gapHalf = doc.getTextWidth('   ');
      sx += gapHalf;
      doc.setDrawColor(...GOLD);
      doc.setLineWidth(0.4);
      doc.line(sx + 0.5, svcY - 2.9, sx + 0.5, svcY + 0.7);
      sx += doc.getTextWidth('|') + gapHalf;
    }
  });

  // Bottom Sweeping Gold & Navy Ribbon Wave
  doc.setFillColor(...GOLD);
  doc.triangle(138, 297, 210, 281.5, 210, 297, 'F');
  doc.setFillColor(...NAVY);
  doc.triangle(155, 297, 210, 286.2, 210, 297, 'F');

  doc.save(`Codex_Solutions_Offer_Letter_${student.studentCode}.pdf`);
}

export interface CertificatePdfInput {
  certificateId: string;
  studentName: string;
  studentCode: string;
  college: string;
  internshipDomain: string;
  startDate?: string;
  endDate?: string;
  issueDate?: string;
  verificationBaseUrl?: string;
  signatoryName?: string;
  signatoryTitle?: string;
  certificateSubtitle?: string;
}

export async function downloadCompletionCertificatePdf(
  input: CertificatePdfInput | InternshipStudent,
  certIdOverride?: string
): Promise<void> {
  const isCertInput = 'studentName' in input;
  const certId = isCertInput
    ? input.certificateId
    : certIdOverride || input.completionCertId;
  const studentName = isCertInput ? input.studentName : input.fullName;
  const studentCode = input.studentCode;
  const domain = input.internshipDomain;
  const rawStart = isCertInput ? input.startDate : input.internshipStartDate;
  const period = computeInclusive30DayPeriod(rawStart);
  const startDate = period.startDisplay;
  const endDate = period.endDisplay;
  const issueDate = formatDateDisplay(isCertInput ? input.issueDate : new Date());
  const durationLabel = period.durationLabel;
  const formattedCertId = formatCertificateIdDisplay(certId);
  const domainWording = getCertificateDomainWording(domain);

  const origin =
    isCertInput && input.verificationBaseUrl
      ? input.verificationBaseUrl
      : typeof window !== 'undefined'
      ? window.location.origin
      : `https://${CODEX_ENTERPRISE.website}`;

  const verifyUrl = `${origin}/verify.html?id=${encodeURIComponent(formattedCertId)}`;

  const [templateAsset, startupTnAsset, cursiveNamePng, qrDataUrl] =
    await Promise.all([
      loadImageAsset(BRAND_ASSETS.certificateTemplate),
      loadImageAsset(BRAND_ASSETS.startupTn),
      renderGoldCursiveNamePng(studentName),
      QRCode.toDataURL(verifyUrl, {
        margin: 1,
        width: 360,
        color: {
          dark: '#0B2351',
          light: '#FFFFFF',
        },
      }).catch(() => ''),
    ]);

  // Exact A4 Landscape (297mm x 210mm)
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const PAGE_W = 297;
  const PAGE_H = 210;

  // Clean white page
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, PAGE_W, PAGE_H, 'F');

  // Place the uploaded blank certificate template preserving exact aspect ratio (zero crop / zero distortion)
  const tplW = PAGE_W;
  const tplH = templateAsset
    ? tplW * (templateAsset.height / templateAsset.width)
    : 199.88;
  const tplX = 0;
  const tplY = (PAGE_H - tplH) / 2;

  // Helper converting CertificatePreview 1020x686 coordinates to exact PDF mm inside the template box
  const pxX = (px: number) => tplX + (px / 1020) * tplW;
  const pxY = (px: number) => tplY + (px / 686) * tplH;
  const pxW = (px: number) => (px / 1020) * tplW;
  const pxH = (px: number) => (px / 686) * tplH;

  if (templateAsset) {
    doc.addImage(
      templateAsset.dataUrl,
      templateAsset.format,
      tplX,
      tplY,
      tplW,
      tplH
    );
  }

  const NAVY: [number, number, number] = [11, 35, 81];
  const GOLD: [number, number, number] = [212, 160, 36];
  const GOLD_DARK: [number, number, number] = [168, 118, 22];
  const INK: [number, number, number] = [30, 41, 59];
  const MUTED: [number, number, number] = [71, 85, 105];

  // Top Header: Gold Divider + StartupTN Logo in the exact blank space between Meta Tech Provider & Gold Rosette
  if (startupTnAsset) {
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.35);
    doc.line(pxX(646), pxY(50), pxX(646), pxY(126));

    const maxBoxW = pxW(146);
    const maxBoxH = pxH(42);
    const ratio = startupTnAsset.width / startupTnAsset.height;
    let drawW = maxBoxW;
    let drawH = drawW / ratio;
    if (drawH > maxBoxH) {
      drawH = maxBoxH;
      drawW = drawH * ratio;
    }
    const drawX = pxX(659) + (maxBoxW - drawW) / 2;
    const drawY = pxY(65) + (maxBoxH - drawH) / 2;

    doc.setFillColor(255, 255, 255);
    doc.rect(drawX - 1, drawY - 1, drawW + 2, drawH + 2, 'F');
    doc.addImage(
      startupTnAsset.dataUrl,
      startupTnAsset.format,
      drawX,
      drawY,
      drawW,
      drawH
    );
  }

  // Visual center of the gold frame (matches CertificatePreview left:132 + width:720 => center 492)
  const centerX = pxX(492);

  // Helper to horizontally center text with charSpace (jsPDF does not include charSpace in align:'center' width)
  const drawCenteredSpacedText = (
    text: string,
    cx: number,
    y: number,
    charSpaceMm: number
  ) => {
    const baseW = doc.getTextWidth(text);
    const extraW = Math.max(0, text.length - 1) * charSpaceMm;
    const totalW = baseW + extraW;
    doc.text(text, cx - totalW / 2, y, { charSpace: charSpaceMm });
    return totalW;
  };

  // 1. Zone 1 — Top Center Heading: CERTIFICATE (Y: 134px..172px, baseline 166px)
  doc.setTextColor(...NAVY);
  doc.setFont('times', 'bold');
  doc.setFontSize(30);
  drawCenteredSpacedText('CERTIFICATE', centerX, pxY(166), 1.4);

  // 2. Zone 1 — Subtitle: OF INTERNSHIP with flanking gold lines (baseline 192px)
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  const subTotalW = drawCenteredSpacedText('OF INTERNSHIP', centerX, pxY(192), 1.8);
  const subHalfW = subTotalW / 2;
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.38);
  doc.line(centerX - subHalfW - 19, pxY(188.5), centerX - subHalfW - 4, pxY(188.5));
  doc.line(centerX + subHalfW + 4, pxY(188.5), centerX + subHalfW + 19, pxY(188.5));

  // 3. Zone 2 — Presentation Line (baseline 234px — clear 20px+ gap below title)
  doc.setTextColor(...MUTED);
  doc.setFont('times', 'italic');
  doc.setFontSize(11.8);
  doc.text('This certificate is proudly presented to', centerX, pxY(234), {
    align: 'center',
  });

  // 4. Zone 3 — Dedicated Student Name Box (Y: 266px to 348px — Strictly isolated below intro line & above flourish)
  if (cursiveNamePng) {
    const nameBoxW = pxW(660);
    const nameBoxH = pxH(82);
    doc.addImage(
      cursiveNamePng.dataUrl,
      'PNG',
      centerX - nameBoxW / 2,
      pxY(266),
      nameBoxW,
      nameBoxH
    );
  } else {
    const formattedName = toTitleCaseName(studentName);
    let fallbackFontPt =
      formattedName.length > 44
        ? 18
        : formattedName.length > 34
        ? 21
        : formattedName.length > 26
        ? 24
        : formattedName.length > 18
        ? 27
        : 30;
    doc.setTextColor(...GOLD_DARK);
    doc.setFont('times', 'bolditalic');
    doc.setFontSize(fallbackFontPt);
    const maxFallbackW = pxW(640);
    while (fallbackFontPt > 16 && doc.getTextWidth(formattedName) > maxFallbackW) {
      fallbackFontPt -= 1;
      doc.setFontSize(fallbackFontPt);
    }
    const nameLines = doc.splitTextToSize(formattedName, maxFallbackW);
    const startBaseline = nameLines.length > 1 ? pxY(298) : pxY(314);
    doc.text(nameLines, centerX, startBaseline, {
      align: 'center',
      lineHeightFactor: 1.2,
    });
  }

  // 5. Zone 4 — Gold Flourish Underline under Name (Y: 358px)
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.45);
  doc.line(centerX - 62, pxY(358), centerX + 62, pxY(358));
  doc.setFillColor(...GOLD);
  doc.circle(centerX, pxY(358), 0.9, 'F');

  // 6. Zone 5 — Domain-Specific Completion Description (top ~376px, baseline 386px)
  doc.setTextColor(...INK);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.2);
  const descLines = doc.splitTextToSize(domainWording, pxW(655));
  const descStartY = pxY(386);
  const descLineStepMm = 10.2 * 0.352778 * 1.48;
  doc.text(descLines, centerX, descStartY, {
    align: 'center',
    lineHeightFactor: 1.48,
  });

  // 7. Zone 5 — Internship Duration & Dates Pill Strip (dynamically positioned below description, above QR box)
  const descLastBaseline =
    descStartY + Math.max(0, descLines.length - 1) * descLineStepMm;
  const metaY = Math.min(pxY(494), Math.max(pxY(462), descLastBaseline + pxH(28)));
  const metaText = `Duration: ${durationLabel}   •   Period: ${startDate} to ${endDate}   •   Issued: ${issueDate}`;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  const metaW = Math.min(pxW(640), doc.getTextWidth(metaText) + 14);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(212, 160, 36);
  doc.setLineWidth(0.28);
  doc.roundedRect(centerX - metaW / 2, metaY - 5.2, metaW, 8.2, 4, 4, 'FD');
  doc.setTextColor(...NAVY);
  doc.text(metaText, centerX, metaY, { align: 'center' });

  // 8. Bottom-Left-Center QR Verification Box (Clear of Corner Ribbon & Circular Stamp)
  const boxX = pxX(254);
  const boxY = pxY(512);
  const boxW = pxW(282);
  const boxH = pxH(100);

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(212, 160, 36);
  doc.setLineWidth(0.32);
  doc.roundedRect(boxX, boxY, boxW, boxH, 2.2, 2.2, 'FD');

  if (qrDataUrl) {
    const qrSize = boxH - 4.4;
    const qrX = boxX + 2.2;
    const qrY = boxY + 2.2;
    doc.setDrawColor(212, 160, 36);
    doc.setLineWidth(0.2);
    doc.rect(qrX - 0.5, qrY - 0.5, qrSize + 1, qrSize + 1, 'S');
    doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
  }

  const textX = boxX + (boxH - 4.4) + 5.2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.4);
  doc.setTextColor(...GOLD_DARK);
  doc.text('VERIFIED CREDENTIAL', textX, boxY + 6.4);

  doc.setFont('courier', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...NAVY);
  doc.text(formattedCertId, textX, boxY + 11.6);

  doc.setFont('courier', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(...MUTED);
  doc.text(`Intern ID: ${studentCode}`, textX, boxY + 16.6);
  doc.text(`Issued: ${issueDate}`, textX, boxY + 21.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Scan QR to verify online', textX, boxY + 25.8);

  const safeName = studentName
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  const fileCertId = formattedCertId.replace(/[\/\\]+/g, '_');
  doc.save(`Codex_Certificate_${safeName || studentCode}_${fileCertId}.pdf`);
}

export async function downloadFromCertificateRecord(
  cert: CertificateRecord,
  branding?: {
    signatoryName?: string;
    signatoryTitle?: string;
    certificateSubtitle?: string;
  }
): Promise<void> {
  return downloadCompletionCertificatePdf({
    certificateId: cert.certificateId,
    studentName: cert.studentName,
    studentCode: cert.studentCode,
    college: cert.college,
    internshipDomain: cert.internshipDomain,
    startDate: cert.startDate,
    endDate: cert.endDate,
    issueDate: cert.issueDate,
    signatoryName: branding?.signatoryName,
    signatoryTitle: branding?.signatoryTitle,
    certificateSubtitle: branding?.certificateSubtitle,
  });
}

/**
 * Generates an official A4 Portrait Codex Solutions Letter of Recommendation PDF.
 * Should only be invoked after administrator approval (`lor.status === 'approved'`).
 */
export async function downloadRecommendationLetterPdf(
  lor: RecommendationLetter,
  settings?: Partial<WebsiteSettings>
): Promise<void> {
  if (lor.status !== 'approved') {
    throw new Error('Letter of Recommendation can only be downloaded after administrator approval.');
  }

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const W = 210;
  const L = 16;
  const R = W - 16;
  const CW = R - L;

  const companyPhone = settings?.companyPhone || CODEX_ENTERPRISE.phone;
  const companyWebsite = settings?.companyWebsite || CODEX_ENTERPRISE.website;
  const companyEmail = settings?.companyEmail || CODEX_ENTERPRISE.email;
  const companyAddress = settings?.companyAddress || CODEX_ENTERPRISE.address;
  const signatoryName = settings?.signatoryName || CODEX_ENTERPRISE.signatory;
  const signatoryTitle = settings?.signatoryTitle || 'Founder & Chief Executive Officer';

  const period = computeInclusive30DayPeriod(lor.internshipStartDate);
  const startDisp = formatInternshipDateDisplay(period.startIso);
  const endDisp = formatInternshipDateDisplay(period.endIso);
  const issuedDisp = formatInternshipDateDisplay(
    lor.issuedDate || new Date().toISOString().slice(0, 10)
  );
  const cityPinSummary = companyAddress.includes('Chennai')
    ? 'Chennai, Tamil Nadu - 600054'
    : companyAddress.slice(0, 44);

  const NAVY: [number, number, number] = [11, 35, 81];
  const GOLD: [number, number, number] = [212, 160, 36];
  const INK: [number, number, number] = [30, 41, 59];
  const AMBER_TEXT: [number, number, number] = [168, 118, 22];

  const [msmeAsset, startupTnAsset] = await Promise.all([
    loadImageAsset(BRAND_ASSETS.msmeOfficial),
    loadImageAsset(BRAND_ASSETS.startupTn),
  ]);

  // Crisp White Page
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, W, 297, 'F');

  // Subtle CODEX watermark
  doc.setFillColor(242, 244, 248);
  doc.triangle(78, 174, 96, 174, 172, 252, 'F');
  doc.triangle(78, 174, 154, 252, 172, 252, 'F');
  doc.setFillColor(253, 247, 230);
  doc.triangle(72, 254, 90, 254, 210, 148, 'F');
  doc.triangle(72, 254, 210, 134, 210, 148, 'F');

  // Header Left
  drawCodexBrandWordmark(doc, L + 1.5, 21.5, 1.0);
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.text('SOLUTIONS AND TECHNOLOGIES', L + 2.0, 27.4, { charSpace: 0.45 });
  doc.setFontSize(6.6);
  doc.text('BUILD   •   DEVELOP   •   INNOVATE', L + 4.8, 33.0, {
    charSpace: 0.45,
  });

  // Vertical Gold Divider
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.45);
  doc.line(129, 10, 129, 36.5);

  // Header Right Contact Info
  const contactRows: Array<{
    kind: 'phone' | 'web' | 'email' | 'pin';
    text: string;
    y: number;
  }> = [
    { kind: 'phone', text: companyPhone, y: 12.6 },
    { kind: 'web', text: companyWebsite, y: 19.3 },
    { kind: 'email', text: companyEmail, y: 26.0 },
    { kind: 'pin', text: cityPinSummary, y: 32.7 },
  ];
  contactRows.forEach((row) => {
    drawContactCircleIcon(doc, 136, row.y - 1.0, row.kind);
    doc.setTextColor(...INK);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(row.text, 141.5, row.y);
  });

  // Horizontal Navy Header Divider + Right Slanted Gold Ribbon Tab
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.55);
  doc.line(0, 42.5, W, 42.5);
  doc.setFillColor(...GOLD);
  doc.triangle(174, 42.5, 179, 40.3, W, 40.3, 'F');
  doc.triangle(174, 42.5, W, 42.5, W, 40.3, 'F');

  // Reference & Date Row
  doc.setTextColor(...INK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.text('LOR Ref:', L, 51.5);
  doc.setFont('helvetica', 'normal');
  doc.text(lor.lorCode || lor.studentCode, L + 16.5, 51.5);

  doc.setFont('helvetica', 'bold');
  doc.text('Intern ID:', L, 56.8);
  doc.setFont('helvetica', 'normal');
  doc.text(lor.studentCode, L + 17.5, 56.8);

  doc.setFont('helvetica', 'bold');
  doc.text('Date of Issue:', L, 62.1);
  doc.setFont('helvetica', 'normal');
  doc.text(issuedDisp, L + 22.5, 62.1);

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.text('Codex Solutions and Technologies', R, 51.5, { align: 'right' });

  doc.setTextColor(...INK);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.4);
  const formattedRightAddr = companyAddress.includes('Gandhi Street,')
    ? companyAddress.replace('Gandhi Street, ', 'Gandhi Street,\n')
    : doc.splitTextToSize(companyAddress, 82);
  doc.text(formattedRightAddr, R, 56.8, {
    align: 'right',
    lineHeightFactor: 1.28,
  });

  // Main Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16.8);
  doc.setTextColor(...NAVY);
  const title = 'LETTER OF RECOMMENDATION';
  doc.text(title, W / 2, 76.5, { align: 'center' });
  const tw = doc.getTextWidth(title);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.55);
  doc.line(W / 2 - tw / 2, 79.5, W / 2 + tw / 2, 79.5);

  // Salutation
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.2);
  doc.setTextColor(...NAVY);
  doc.text('TO WHOM IT MAY CONCERN,', L, 90.0);

  // Body Paragraphs
  doc.setFontSize(9.8);
  let y = 99.0;
  const para = (segs: Array<[string, boolean]>, gap = 4.2) => {
    y = richParagraph(doc, segs, L, y, CW, 5.05);
    y += gap;
  };

  para([
    ['It is our pleasure to recommend ', false],
    [lor.studentName.toUpperCase(), true],
    [' (Intern ID: ', false],
    [lor.studentCode, true],
    [', ', false],
    [lor.college || 'Academic Institution', false],
    ['), who successfully completed the ', false],
    [`${lor.internshipDomain} Virtual Internship Program`, true],
    [' at ', false],
    ['Codex Solutions and Technologies', true],
    [' from ', false],
    [startDisp, true],
    [' to ', false],
    [endDisp, true],
    ['.', false],
  ]);

  para([
    ['During the course of the ', false],
    [`${period.durationLabel} structured internship`, true],
    [
      ', the candidate completed all five assigned technical project milestones and demonstrated strong dedication, analytical problem-solving, clean implementation discipline, and timely delivery across every review stage.',
      false,
    ],
  ]);

  if (lor.performanceSummary && lor.performanceSummary.trim().length > 0) {
    para([
      ['Mentor Evaluation: ', true],
      [lor.performanceSummary.trim(), false],
    ]);
  } else {
    para([
      [
        `Throughout their engagement in ${lor.internshipDomain}, ${lor.studentName} exhibited professionalism, curiosity, and readiness to collaborate effectively in real-world engineering workflows.`,
        false,
      ],
    ]);
  }

  para(
    [
      [
        `We confidently recommend ${lor.studentName} for `,
        false,
      ],
      [lor.purpose || 'academic and professional opportunities', true],
      [
        ' and wish them continued success in all future endeavors. Should you require verification of this recommendation, please contact us using our official email address listed above.',
        false,
      ],
    ],
    0
  );

  // Signatory, Official Stamp, MSME & StartupTN Accreditation Block
  const sy = Math.max(212, Math.min(224, y + 12));
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.4);
  doc.text('For Codex Solutions and Technologies,', L, sy);

  drawBlueHandwrittenSignature(doc, L + 2.5, sy + 14.0);

  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.55);
  doc.line(L, sy + 19.8, L + 52, sy + 19.8);

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.6);
  doc.text(signatoryName.toUpperCase(), L, sy + 24.6);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.3);
  doc.text(signatoryTitle, L, sy + 29.0);

  doc.setTextColor(...AMBER_TEXT);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.text('AUTHORIZED SIGNATORY', L, sy + 33.6);

  drawCodexOfferStamp(doc, 98, sy + 18.5);

  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.42);
  doc.line(118.5, sy + 5.5, 118.5, sy + 32.0);

  if (msmeAsset) {
    const msmeW = 26.5;
    const msmeH = msmeW * (msmeAsset.height / msmeAsset.width);
    doc.addImage(
      msmeAsset.dataUrl,
      msmeAsset.format,
      123.5,
      sy + 5.5,
      msmeW,
      msmeH
    );
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.0);
    doc.setTextColor(71, 85, 105);
    doc.text(CODEX_ENTERPRISE.udyamNumber, 123.5 + msmeW / 2, sy + 5.5 + msmeH + 3.2, {
      align: 'center',
    });
  }

  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.42);
  doc.line(154.5, sy + 5.5, 154.5, sy + 32.0);

  if (startupTnAsset) {
    const stnW = 39.0;
    const stnH = stnW * (startupTnAsset.height / startupTnAsset.width);
    const stnY = sy + 18.5 - stnH / 2 - 1.5;
    doc.addImage(
      startupTnAsset.dataUrl,
      startupTnAsset.format,
      158.5,
      stnY,
      stnW,
      stnH
    );
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.0);
    doc.setTextColor(71, 85, 105);
    doc.text('TAMIL NADU STARTUP ECOSYSTEM', 158.5 + stnW / 2, stnY + stnH + 4.2, {
      align: 'center',
    });
  }

  // Bottom Navy & Gold Ribbon Footer
  doc.setFillColor(...NAVY);
  doc.rect(0, 287.5, W, 9.5, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(0, 286.2, W, 1.3, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(
    `Codex Solutions and Technologies  •  ${companyWebsite}  •  ${companyEmail}`,
    W / 2,
    293.3,
    { align: 'center' }
  );

  const safeName = lor.studentName
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  doc.save(`Codex_LOR_${safeName || lor.studentCode}_${lor.lorCode || lor.studentCode}.pdf`);
}
