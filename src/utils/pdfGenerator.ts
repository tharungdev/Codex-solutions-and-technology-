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
  TaskSubmission,
  WebsiteSettings,
} from '../types';
import { resolveLorDocument } from './lorContent';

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
    // Exact 680:88 (3x) aspect ratio matching Zone 3 (Y: 262px to 350px) with generous headroom for swashes
    const W = 2040;
    const H = 264;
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
    while (fontSize > 63 && ctx.measureText(name).width > maxTextW) {
      fontSize -= 3;
      setFont(fontSize);
    }

    const grad = ctx.createLinearGradient(0, 28, 0, H - 28);
    grad.addColorStop(0, '#966510');
    grad.addColorStop(0.45, '#D8A328');
    grad.addColorStop(0.75, '#B58016');
    grad.addColorStop(1, '#8A5B0B');

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = grad;

    if (ctx.measureText(name).width > maxTextW && name.includes(' ')) {
      let wrapSize = 68;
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
        const lineStep = wrapSize * 1.16;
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
  const [msmeAsset, startupTnAsset, signatureAsset] = await Promise.all([
    loadImageAsset(BRAND_ASSETS.msmeOfficial),
    loadImageAsset(BRAND_ASSETS.startupTn),
    loadImageAsset(BRAND_ASSETS.signature),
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

  if (signatureAsset) {
    const sigW = 43.5;
    const sigH = sigW * (signatureAsset.height / Math.max(1, signatureAsset.width));
    doc.addImage(
      signatureAsset.dataUrl,
      signatureAsset.format,
      L + 1.0,
      sy + 19.6 - sigH,
      sigW,
      sigH
    );
  } else {
    drawBlueHandwrittenSignature(doc, L + 2.5, sy + 14.0);
  }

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

  const verifyUrl = `${origin}/verify-certificate?id=${encodeURIComponent(formattedCertId)}`;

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

  // 1. Zone 1 — Top Center Heading: CERTIFICATE (Y: 130px..168px, baseline 162px)
  doc.setTextColor(...NAVY);
  doc.setFont('times', 'bold');
  doc.setFontSize(29);
  drawCenteredSpacedText('CERTIFICATE', centerX, pxY(162), 1.4);

  // 2. Zone 1 — Subtitle: OF INTERNSHIP with flanking gold lines (baseline 188px)
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  const subTotalW = drawCenteredSpacedText('OF INTERNSHIP', centerX, pxY(188), 1.8);
  const subHalfW = subTotalW / 2;
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.38);
  doc.line(centerX - subHalfW - 19, pxY(184.5), centerX - subHalfW - 4, pxY(184.5));
  doc.line(centerX + subHalfW + 4, pxY(184.5), centerX + subHalfW + 19, pxY(184.5));

  // 3. Zone 2 — Presentation Line (baseline 230px — clear 20px+ gap below title)
  doc.setTextColor(...MUTED);
  doc.setFont('times', 'italic');
  doc.setFontSize(11.8);
  doc.text('This certificate is proudly presented to', centerX, pxY(230), {
    align: 'center',
  });

  // 4. Zone 3 — Dedicated Student Name Box (Y: 262px to 350px — Strictly isolated below intro line & above flourish)
  if (cursiveNamePng) {
    const nameBoxW = pxW(680);
    const nameBoxH = pxH(88);
    doc.addImage(
      cursiveNamePng.dataUrl,
      'PNG',
      centerX - nameBoxW / 2,
      pxY(262),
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
    const startBaseline = nameLines.length > 1 ? pxY(296) : pxY(314);
    doc.text(nameLines, centerX, startBaseline, {
      align: 'center',
      lineHeightFactor: 1.2,
    });
  }

  // 5. Zone 4 — Gold Flourish Underline under Name (Y: 360px)
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.45);
  doc.line(centerX - 62, pxY(360), centerX + 62, pxY(360));
  doc.setFillColor(...GOLD);
  doc.circle(centerX, pxY(360), 0.9, 'F');

  // 6. Zone 5 — Domain-Specific Completion Description (top ~378px, baseline 388px)
  doc.setTextColor(...INK);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.2);
  const descLines = doc.splitTextToSize(domainWording, pxW(655));
  const descStartY = pxY(388);
  const descLineStepMm = 10.2 * 0.352778 * 1.48;
  doc.text(descLines, centerX, descStartY, {
    align: 'center',
    lineHeightFactor: 1.48,
  });

  // 7. Zone 5 — Internship Duration & Dates Pill Strip (dynamically positioned below description, above QR box)
  const descLastBaseline =
    descStartY + Math.max(0, descLines.length - 1) * descLineStepMm;
  const metaY = Math.min(pxY(494), Math.max(pxY(464), descLastBaseline + pxH(28)));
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

function triggerCanvasPngDownload(canvas: HTMLCanvasElement, filename: string): void {
  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png', 1.0);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

async function loadHtmlImage(src: string): Promise<HTMLImageElement | null> {
  if (!src || typeof Image === 'undefined') return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawTrackedCenteredCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  letterSpacingPx: number
): number {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) +
    Math.max(0, chars.length - 1) * letterSpacingPx;
  let x = cx - totalWidth / 2;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], x, y);
    x += widths[i] + letterSpacingPx;
  }
  return totalWidth;
}

function drawRoundedRectPath(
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
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Generates a high-resolution A4 Landscape PNG (2040x1372, 2x print quality)
 * matching the exact layout of CertificatePreview and downloadCompletionCertificatePdf.
 */
export async function downloadCompletionCertificatePng(
  input: CertificatePdfInput | InternshipStudent,
  certIdOverride?: string
): Promise<void> {
  if (typeof document === 'undefined') return;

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
  const verifyUrl = `${origin}/verify-certificate?id=${encodeURIComponent(formattedCertId)}`;

  const [templateImg, startupTnImg, cursiveNamePng, qrDataUrl] =
    await Promise.all([
      loadHtmlImage(BRAND_ASSETS.certificateTemplate),
      loadHtmlImage(BRAND_ASSETS.startupTn),
      renderGoldCursiveNamePng(studentName),
      QRCode.toDataURL(verifyUrl, {
        margin: 1,
        width: 360,
        color: { dark: '#0B2351', light: '#FFFFFF' },
      }).catch(() => ''),
    ]);

  const [cursiveImg, qrImg] = await Promise.all([
    cursiveNamePng ? loadHtmlImage(cursiveNamePng.dataUrl) : Promise.resolve(null),
    qrDataUrl ? loadHtmlImage(qrDataUrl) : Promise.resolve(null),
  ]);

  const SCALE = 2;
  const W = 1020 * SCALE;
  const H = 686 * SCALE;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const sx = (px: number) => px * SCALE;
  const sy = (px: number) => px * SCALE;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  if (templateImg) {
    ctx.drawImage(templateImg, 0, 0, W, H);
  }

  // StartupTN logo in top-right header area (matches PDF & Preview)
  if (startupTnImg) {
    ctx.strokeStyle = '#D4A024';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx(646), sy(50));
    ctx.lineTo(sx(646), sy(126));
    ctx.stroke();

    const maxBoxW = sx(146);
    const maxBoxH = sy(42);
    const ratio = startupTnImg.naturalWidth / Math.max(1, startupTnImg.naturalHeight);
    let drawW = maxBoxW;
    let drawH = drawW / ratio;
    if (drawH > maxBoxH) {
      drawH = maxBoxH;
      drawW = drawH * ratio;
    }
    const drawX = sx(659) + (maxBoxW - drawW) / 2;
    const drawY = sy(65) + (maxBoxH - drawH) / 2;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(drawX - 4, drawY - 4, drawW + 8, drawH + 8);
    ctx.drawImage(startupTnImg, drawX, drawY, drawW, drawH);
  }

  const centerX = sx(492);

  // Zone 1: CERTIFICATE
  ctx.fillStyle = '#0B2351';
  ctx.font = `700 ${Math.round(39 * SCALE)}px Georgia, "Times New Roman", serif`;
  drawTrackedCenteredCanvasText(ctx, 'CERTIFICATE', centerX, sy(162), 5.2 * SCALE);

  // Zone 1: OF INTERNSHIP with flanking gold lines
  ctx.fillStyle = '#0B2351';
  ctx.font = `700 ${Math.round(13.5 * SCALE)}px "Helvetica Neue", Arial, sans-serif`;
  const subW = drawTrackedCenteredCanvasText(
    ctx,
    'OF INTERNSHIP',
    centerX,
    sy(188),
    6.2 * SCALE
  );
  ctx.strokeStyle = '#D4A024';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(centerX - subW / 2 - sx(62), sy(184.5));
  ctx.lineTo(centerX - subW / 2 - sx(14), sy(184.5));
  ctx.moveTo(centerX + subW / 2 + sx(14), sy(184.5));
  ctx.lineTo(centerX + subW / 2 + sx(62), sy(184.5));
  ctx.stroke();

  // Zone 2: Presentation Line
  ctx.fillStyle = '#475569';
  ctx.font = `italic ${Math.round(15.5 * SCALE)}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = 'center';
  ctx.fillText('This certificate is proudly presented to', centerX, sy(230));

  // Zone 3: Dedicated Student Name Box (Y: 262..350)
  if (cursiveImg) {
    const boxW = sx(680);
    const boxH = sy(88);
    ctx.drawImage(cursiveImg, centerX - boxW / 2, sy(262), boxW, boxH);
  } else {
    const formattedName = toTitleCaseName(studentName);
    ctx.fillStyle = '#A87616';
    ctx.font = `italic 700 ${Math.round(38 * SCALE)}px Georgia, "Times New Roman", serif`;
    ctx.textAlign = 'center';
    ctx.fillText(formattedName, centerX, sy(316), sx(640));
  }

  // Zone 4: Gold Flourish Underline (Y: 360)
  ctx.strokeStyle = '#D4A024';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(centerX - sx(210), sy(360));
  ctx.lineTo(centerX + sx(210), sy(360));
  ctx.stroke();
  ctx.fillStyle = '#D4A024';
  ctx.beginPath();
  ctx.arc(centerX, sy(360), 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Zone 5: Domain-Specific Description
  ctx.fillStyle = '#1E293B';
  ctx.font = `400 ${Math.round(13.6 * SCALE)}px "Helvetica Neue", Arial, sans-serif`;
  ctx.textAlign = 'center';
  const descLines = wrapCanvasText(ctx, domainWording, sx(655));
  const descStartY = sy(388);
  const descLineH = 20.5 * SCALE;
  descLines.forEach((line, i) => {
    ctx.fillText(line, centerX, descStartY + i * descLineH);
  });

  // Dates Pill Strip
  const descLastY = descStartY + Math.max(0, descLines.length - 1) * descLineH;
  const metaY = Math.min(sy(494), Math.max(sy(464), descLastY + sy(28)));
  const metaText = `Duration: ${durationLabel}   •   Period: ${startDate} to ${endDate}   •   Issued: ${issueDate}`;
  ctx.font = `700 ${Math.round(11.6 * SCALE)}px "Helvetica Neue", Arial, sans-serif`;
  const metaW = Math.min(sx(640), ctx.measureText(metaText).width + sx(46));
  const pillH = sy(28);
  drawRoundedRectPath(
    ctx,
    centerX - metaW / 2,
    metaY - pillH * 0.68,
    metaW,
    pillH,
    pillH / 2
  );
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();
  ctx.strokeStyle = '#D4A024';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = '#0B2351';
  ctx.textAlign = 'center';
  ctx.fillText(metaText, centerX, metaY);

  // Bottom-Left-Center QR Verification Box
  const boxX = sx(254);
  const boxY = sy(512);
  const boxW = sx(282);
  const boxH = sy(100);
  drawRoundedRectPath(ctx, boxX, boxY, boxW, boxH, 14);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#D4A024';
  ctx.lineWidth = 2;
  ctx.stroke();

  const qrSize = boxH - sy(15);
  const qrX = boxX + sx(7.5);
  const qrY = boxY + sy(7.5);
  if (qrImg) {
    ctx.strokeStyle = '#D4A024';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(qrX - 3, qrY - 3, qrSize + 6, qrSize + 6);
    ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
  }

  const textX = qrX + qrSize + sx(16);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#A87616';
  ctx.font = `700 ${Math.round(8.6 * SCALE)}px "Helvetica Neue", Arial, sans-serif`;
  ctx.fillText('VERIFIED CREDENTIAL', textX, boxY + sy(22));

  ctx.fillStyle = '#0B2351';
  ctx.font = `700 ${Math.round(11 * SCALE)}px "Courier New", monospace`;
  ctx.fillText(formattedCertId, textX, boxY + sy(40));

  ctx.fillStyle = '#475569';
  ctx.font = `400 ${Math.round(9.6 * SCALE)}px "Courier New", monospace`;
  ctx.fillText(`Intern ID: ${studentCode}`, textX, boxY + sy(57));
  ctx.fillText(`Issued: ${issueDate}`, textX, boxY + sy(73));

  ctx.fillStyle = '#64748B';
  ctx.font = `400 ${Math.round(8.8 * SCALE)}px "Helvetica Neue", Arial, sans-serif`;
  ctx.fillText('Scan QR to verify online', textX, boxY + sy(89));

  const safeName = studentName
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  const fileCertId = formattedCertId.replace(/[\/\\]+/g, '_');
  triggerCanvasPngDownload(
    canvas,
    `Codex_Certificate_${safeName || studentCode}_${fileCertId}.png`
  );
}

export async function downloadCertificatePngFromRecord(
  cert: CertificateRecord,
  branding?: {
    signatoryName?: string;
    signatoryTitle?: string;
    certificateSubtitle?: string;
  }
): Promise<void> {
  return downloadCompletionCertificatePng({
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
 * Should only be invoked when server-verified (`lor.status === 'approved'`).
 */
export async function downloadRecommendationLetterPdf(
  lor: RecommendationLetter,
  settings?: Partial<WebsiteSettings>,
  tasks?: TaskSubmission[]
): Promise<void> {
  if (lor.status !== 'approved') {
    throw new Error(
      'Letter of Recommendation can only be downloaded once unlocked and verified.'
    );
  }

  const resolved = resolveLorDocument(lor, settings, tasks);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const W = 210;
  const L = 16;
  const R = W - 16;
  const CW = R - L;

  const NAVY: [number, number, number] = [11, 35, 81];
  const BURGUNDY: [number, number, number] = [154, 20, 74];
  const GOLD: [number, number, number] = [212, 160, 36];
  const INK: [number, number, number] = [30, 41, 59];
  const AMBER_TEXT: [number, number, number] = [168, 118, 22];

  const [msmeAsset, startupTnAsset, signatureAsset] = await Promise.all([
    loadImageAsset(BRAND_ASSETS.msmeOfficial),
    loadImageAsset(BRAND_ASSETS.startupTn),
    loadImageAsset(BRAND_ASSETS.signature),
  ]);

  // Crisp White Page
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, W, 297, 'F');

  // Top Navy / Burgundy / Gold Accent Strip
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, 78, 2.4, 'F');
  doc.setFillColor(...BURGUNDY);
  doc.rect(78, 0, 72, 2.4, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(150, 0, 60, 2.4, 'F');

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
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.0);
  doc.text('SOLUTIONS AND TECHNOLOGIES', L + 2.0, 27.4, { charSpace: 0.45 });
  doc.setTextColor(...BURGUNDY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.text('BUILD   •   DEVELOP   •   INNOVATE', L + 4.2, 33.0, {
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
    { kind: 'phone', text: resolved.companyPhone, y: 12.6 },
    { kind: 'web', text: resolved.companyWebsite, y: 19.3 },
    { kind: 'email', text: resolved.companyEmail, y: 26.0 },
    { kind: 'pin', text: resolved.citySummary, y: 32.7 },
  ];
  contactRows.forEach((row) => {
    drawContactCircleIcon(doc, 136, row.y - 1.0, row.kind);
    doc.setTextColor(...INK);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.3);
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
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  let metaLeftY = 50.5;
  doc.text('LOR Reference:', L, metaLeftY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...INK);
  doc.text(resolved.lorCode, L + 24.5, metaLeftY);

  metaLeftY += 4.8;
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.text('Intern ID:', L, metaLeftY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...INK);
  doc.text(resolved.studentCode, L + 16.5, metaLeftY);

  if (resolved.certificateIdDisplay) {
    metaLeftY += 4.8;
    doc.setTextColor(...NAVY);
    doc.setFont('helvetica', 'bold');
    doc.text('Certificate ID:', L, metaLeftY);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...INK);
    doc.text(resolved.certificateIdDisplay, L + 22.8, metaLeftY);
  }

  metaLeftY += 4.8;
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.text('Date of Issue:', L, metaLeftY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...INK);
  doc.text(resolved.issuedDisplay, L + 22.8, metaLeftY);

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.0);
  doc.text('Codex Solutions and Technologies', R, 50.5, { align: 'right' });

  doc.setTextColor(...INK);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  const formattedRightAddr = resolved.companyAddress.includes('Gandhi Street,')
    ? resolved.companyAddress.replace('Gandhi Street, ', 'Gandhi Street,\n')
    : doc.splitTextToSize(resolved.companyAddress, 82);
  doc.text(formattedRightAddr, R, 55.6, {
    align: 'right',
    lineHeightFactor: 1.28,
  });

  // Main Title
  const titleY = Math.max(76.5, metaLeftY + 11.5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16.2);
  doc.setTextColor(...NAVY);
  const title = 'LETTER OF RECOMMENDATION';
  doc.text(title, W / 2, titleY, { align: 'center' });
  const tw = doc.getTextWidth(title);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.55);
  doc.line(W / 2 - tw / 2, titleY + 2.8, W / 2 + tw / 2, titleY + 2.8);

  // Salutation
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.8);
  doc.setTextColor(...NAVY);
  doc.text('TO WHOM IT MAY CONCERN,', L, titleY + 12.2);

  // Body Paragraphs (strictly grounded in actual student records)
  doc.setFontSize(9.5);
  let y = titleY + 20.0;
  const para = (segs: Array<[string, boolean]>, gap = 3.8) => {
    y = richParagraph(doc, segs, L, y, CW, 4.85);
    y += gap;
  };

  para([
    ['It is our pleasure to formally recommend ', false],
    [resolved.studentName.toUpperCase(), true],
    [' (Intern ID: ', false],
    [resolved.studentCode, true],
    [', ', false],
    [resolved.college, false],
    ['), who successfully completed the ', false],
    [`${resolved.internshipDomain} Internship Program`, true],
    [' at ', false],
    ['Codex Solutions and Technologies', true],
    [' from ', false],
    [resolved.startDisplay, true],
    [' to ', false],
    [resolved.endDisplay, true],
    [` (${resolved.durationLabel}).`, false],
  ]);

  para([
    ['During this structured internship, ', false],
    [resolved.studentName, false],
    [' fulfilled all ', false],
    [`${resolved.approvedTasksCount} verified project submission milestones`, true],
    [' within the ', false],
    [resolved.internshipDomain, true],
    [
      ' track, demonstrating consistent technical execution, structured problem solving, and reliable adherence to review standards.',
      false,
    ],
  ]);

  // Verified Completed Modules Box (if actual titles exist)
  if (resolved.approvedTaskTitles.length > 0 && y < 172) {
    const modCount = resolved.approvedTaskTitles.length;
    const boxH = 7.5 + modCount * 4.5 + 2.5;
    doc.setFillColor(250, 248, 251);
    doc.setDrawColor(230, 223, 234);
    doc.setLineWidth(0.3);
    doc.roundedRect(L, y - 1.5, CW, boxH, 2.2, 2.2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.setTextColor(...BURGUNDY);
    doc.text(
      `VERIFIED COMPLETED PROJECT MODULES (${resolved.approvedTasksCount})`,
      L + 4,
      y + 3.4
    );

    let my = y + 8.0;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.6);
    doc.setTextColor(...INK);
    for (const titleItem of resolved.approvedTaskTitles) {
      doc.setFillColor(...GOLD);
      doc.circle(L + 5.2, my - 1.0, 0.75, 'F');
      doc.text(titleItem.slice(0, 95), L + 8.2, my);
      my += 4.5;
    }
    y += boxH + 4.2;
  }

  doc.setFontSize(9.5);
  para([
    ['Program Evaluation: ', true],
    [resolved.mentorEvaluation, false],
  ]);

  para(
    [
      ['Based on their verified completion of our internship curriculum, we recommend ', false],
      [resolved.studentName, true],
      [' for ', false],
      [resolved.purpose, true],
      [
        ' and wish them continued growth in their academic and professional journey. For official credential confirmation, please contact ',
        false,
      ],
      [resolved.companyEmail, true],
      [
        resolved.certificateIdDisplay
          ? ` or verify Certificate ID ${resolved.certificateIdDisplay} at ${resolved.companyWebsite}/verify-certificate.`
          : '.',
        false,
      ],
    ],
    0
  );

  // Signatory, Official Stamp, MSME & StartupTN Accreditation Block (pinned cleanly above footer)
  const sy = Math.max(226, Math.min(236, y + 8));
  doc.setDrawColor(230, 223, 234);
  doc.setLineWidth(0.3);
  doc.line(L, sy - 4.5, R, sy - 4.5);

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.0);
  doc.text('For Codex Solutions and Technologies,', L, sy);

  if (signatureAsset) {
    const sigW = 42.0;
    const sigH = sigW * (signatureAsset.height / Math.max(1, signatureAsset.width));
    doc.addImage(
      signatureAsset.dataUrl,
      signatureAsset.format,
      L + 1.0,
      sy + 18.4 - sigH,
      sigW,
      sigH
    );
  } else {
    drawBlueHandwrittenSignature(doc, L + 2.5, sy + 13.0);
  }

  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.55);
  doc.line(L, sy + 18.6, L + 52, sy + 18.6);

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.3);
  doc.text(resolved.signatoryName.toUpperCase(), L, sy + 23.2);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.0);
  doc.text(resolved.signatoryTitle, L, sy + 27.4);

  doc.setTextColor(...AMBER_TEXT);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.text('AUTHORIZED SIGNATORY', L, sy + 31.8);

  drawCodexOfferStamp(doc, 98, sy + 17.2);

  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.42);
  doc.line(118.5, sy + 4.5, 118.5, sy + 30.5);

  if (msmeAsset) {
    const msmeW = 26.5;
    const msmeH = msmeW * (msmeAsset.height / msmeAsset.width);
    doc.addImage(
      msmeAsset.dataUrl,
      msmeAsset.format,
      123.5,
      sy + 4.5,
      msmeW,
      msmeH
    );
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.0);
    doc.setTextColor(71, 85, 105);
    doc.text(
      CODEX_ENTERPRISE.udyamNumber,
      123.5 + msmeW / 2,
      sy + 4.5 + msmeH + 3.2,
      { align: 'center' }
    );
  }

  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.42);
  doc.line(154.5, sy + 4.5, 154.5, sy + 30.5);

  if (startupTnAsset) {
    const stnW = 39.0;
    const stnH = stnW * (startupTnAsset.height / startupTnAsset.width);
    const stnY = sy + 17.0 - stnH / 2 - 1.5;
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
    doc.text(
      'TAMIL NADU STARTUP ECOSYSTEM',
      158.5 + stnW / 2,
      stnY + stnH + 4.2,
      { align: 'center' }
    );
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
    `Codex Solutions and Technologies  •  ${resolved.companyWebsite}  •  ${resolved.companyEmail}`,
    W / 2,
    293.3,
    { align: 'center' }
  );

  const safeName = resolved.studentName
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  doc.save(
    `Codex_LOR_${safeName || resolved.studentCode}_${resolved.lorCode}.pdf`
  );
}

/**
 * Generates a high-resolution A4 Portrait PNG (1654x2339, 200 DPI)
 * matching the official Codex Solutions Letter of Recommendation layout.
 */
export async function downloadRecommendationLetterPng(
  lor: RecommendationLetter,
  settings?: Partial<WebsiteSettings>,
  tasks?: TaskSubmission[]
): Promise<void> {
  if (lor.status !== 'approved') {
    throw new Error(
      'Letter of Recommendation can only be downloaded once unlocked and verified.'
    );
  }
  if (typeof document === 'undefined') return;

  const resolved = resolveLorDocument(lor, settings, tasks);
  const [msmeImg, startupTnImg, signatureImg] = await Promise.all([
    loadHtmlImage(BRAND_ASSETS.msmeOfficial),
    loadHtmlImage(BRAND_ASSETS.startupTn),
    loadHtmlImage(BRAND_ASSETS.signature),
  ]);

  if (typeof document.fonts !== 'undefined') {
    try {
      await Promise.race([
        document.fonts.load('400 72px "Great Vibes"'),
        new Promise((r) => setTimeout(r, 900)),
      ]);
    } catch {
      // proceed with script fallback
    }
  }

  const W = 1654;
  const H = 2339;
  const L = 126;
  const R = W - 126;
  const CW = R - L;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // White background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  // Subtle CODEX watermark polygons
  ctx.fillStyle = '#F2F4F8';
  ctx.beginPath();
  ctx.moveTo(640, 1280);
  ctx.lineTo(780, 1280);
  ctx.lineTo(1340, 1860);
  ctx.lineTo(1200, 1860);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FDF7E6';
  ctx.beginPath();
  ctx.moveTo(590, 1880);
  ctx.lineTo(730, 1880);
  ctx.lineTo(1654, 1020);
  ctx.lineTo(1654, 910);
  ctx.closePath();
  ctx.fill();

  // Top Accent Bar (Navy -> Burgundy -> Gold)
  const topGrad = ctx.createLinearGradient(0, 0, W, 0);
  topGrad.addColorStop(0, '#0B2351');
  topGrad.addColorStop(0.55, '#9A144A');
  topGrad.addColorStop(1, '#D4A024');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, W, 20);

  // Header Left: CODE + Winged-X
  ctx.fillStyle = '#0B2351';
  ctx.textAlign = 'left';
  ctx.font = '900 76px "Plus Jakarta Sans", "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('CODE', L, 165);
  const codeW = ctx.measureText('CODE').width;

  const x0 = L + codeW + 2;
  const y0 = 104;
  ctx.fillStyle = '#0B2351';
  ctx.beginPath();
  ctx.moveTo(x0 + 8, y0 + 10);
  ctx.lineTo(x0 + 26, y0 + 10);
  ctx.lineTo(x0 + 66, y0 + 64);
  ctx.lineTo(x0 + 48, y0 + 64);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#D4A024';
  ctx.beginPath();
  ctx.moveTo(x0 + 4, y0 + 64);
  ctx.lineTo(x0 + 20, y0 + 64);
  ctx.lineTo(x0 + 88, y0 - 2);
  ctx.lineTo(x0 + 72, y0 - 2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0B2351';
  ctx.font = '700 22px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('SOLUTIONS AND TECHNOLOGIES', L + 4, 206);
  ctx.fillStyle = '#9A144A';
  ctx.font = '700 18px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('BUILD   •   DEVELOP   •   INNOVATE', L + 6, 240);

  // Vertical Gold Divider
  ctx.strokeStyle = '#D4A024';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(1015, 76);
  ctx.lineTo(1015, 276);
  ctx.stroke();

  // Header Right Contact Info
  const contactLines = [
    resolved.companyPhone,
    resolved.companyWebsite,
    resolved.companyEmail,
    resolved.citySummary,
  ];
  contactLines.forEach((line, idx) => {
    const cy = 108 + idx * 48;
    ctx.fillStyle = '#0B2351';
    ctx.beginPath();
    ctx.arc(1062, cy - 6, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(1062, cy - 6, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#334155';
    ctx.font = '500 23px "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(line, 1090, cy);
  });

  // Horizontal Navy Header Divider + Gold Ribbon
  ctx.fillStyle = '#0B2351';
  ctx.fillRect(0, 326, W, 4);
  ctx.fillStyle = '#D4A024';
  ctx.beginPath();
  ctx.moveTo(1375, 326);
  ctx.lineTo(1408, 310);
  ctx.lineTo(W, 310);
  ctx.lineTo(W, 326);
  ctx.closePath();
  ctx.fill();

  // Document Metadata Row
  let leftMetaY = 396;
  const drawMetaPair = (label: string, val: string, mono = false) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0B2351';
    ctx.font = '700 24px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(label, L, leftMetaY);
    const lw = ctx.measureText(label).width;
    ctx.fillStyle = '#1E293B';
    ctx.font = mono
      ? '600 23px "Courier New", monospace'
      : '400 24px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(val, L + lw + 12, leftMetaY);
    leftMetaY += 38;
  };

  drawMetaPair('LOR Reference:', resolved.lorCode, true);
  drawMetaPair('Intern ID:', resolved.studentCode, true);
  if (resolved.certificateIdDisplay) {
    drawMetaPair('Certificate ID:', resolved.certificateIdDisplay, true);
  }
  drawMetaPair('Date of Issue:', resolved.issuedDisplay, false);

  // Right Company Address
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0B2351';
  ctx.font = '700 26px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('Codex Solutions and Technologies', R, 396);
  ctx.fillStyle = '#475569';
  ctx.font = '400 22px "Helvetica Neue", Arial, sans-serif';
  const addrLines = wrapCanvasText(ctx, resolved.companyAddress, 560);
  addrLines.forEach((line, idx) => {
    ctx.fillText(line, R, 434 + idx * 32);
  });

  // Main Title
  const titleY = Math.max(605, leftMetaY + 55);
  ctx.fillStyle = '#0B2351';
  ctx.font = '800 46px "Plus Jakarta Sans", "Helvetica Neue", Arial, sans-serif';
  drawTrackedCenteredCanvasText(ctx, 'LETTER OF RECOMMENDATION', W / 2, titleY, 4);

  // Gold + Burgundy Divider Under Title
  ctx.strokeStyle = '#D4A024';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 260, titleY + 28);
  ctx.lineTo(W / 2 - 18, titleY + 28);
  ctx.moveTo(W / 2 + 18, titleY + 28);
  ctx.lineTo(W / 2 + 260, titleY + 28);
  ctx.stroke();
  ctx.fillStyle = '#9A144A';
  ctx.save();
  ctx.translate(W / 2, titleY + 28);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-7, -7, 14, 14);
  ctx.restore();

  // Salutation
  let bodyY = titleY + 106;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0B2351';
  ctx.font = '700 27px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('TO WHOM IT MAY CONCERN,', L, bodyY);
  bodyY += 62;

  const drawBodyPara = (text: string, gap = 36) => {
    ctx.fillStyle = '#1E293B';
    ctx.font = '400 27px "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'left';
    const lines = wrapCanvasText(ctx, text, CW);
    for (const line of lines) {
      ctx.fillText(line, L, bodyY);
      bodyY += 43;
    }
    bodyY += gap;
  };

  drawBodyPara(
    `It is our pleasure to formally recommend ${resolved.studentName.toUpperCase()} (Intern ID: ${resolved.studentCode}, ${resolved.college}), who successfully completed the ${resolved.internshipDomain} Internship Program at Codex Solutions and Technologies from ${resolved.startDisplay} to ${resolved.endDisplay} (${resolved.durationLabel}).`
  );

  drawBodyPara(
    `During this structured internship, ${resolved.studentName} fulfilled all ${resolved.approvedTasksCount} verified project submission milestones within the ${resolved.internshipDomain} track, demonstrating consistent technical execution, structured problem solving, and reliable adherence to review standards.`
  );

  if (resolved.approvedTaskTitles.length > 0 && bodyY < 1380) {
    const boxH = 66 + resolved.approvedTaskTitles.length * 40 + 22;
    drawRoundedRectPath(ctx, L, bodyY - 14, CW, boxH, 18);
    ctx.fillStyle = '#FAF8FB';
    ctx.fill();
    ctx.strokeStyle = '#E6DFEA';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#9A144A';
    ctx.font = '700 22px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(
      `VERIFIED COMPLETED PROJECT MODULES (${resolved.approvedTasksCount})`,
      L + 30,
      bodyY + 26
    );

    let modY = bodyY + 66;
    ctx.fillStyle = '#334155';
    ctx.font = '500 24px "Helvetica Neue", Arial, sans-serif';
    for (const item of resolved.approvedTaskTitles) {
      ctx.fillStyle = '#D4A024';
      ctx.beginPath();
      ctx.arc(L + 40, modY - 8, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.fillText(item.slice(0, 88), L + 62, modY);
      modY += 40;
    }
    bodyY += boxH + 34;
  }

  drawBodyPara(`Program Evaluation: ${resolved.mentorEvaluation}`);

  drawBodyPara(
    `Based on their verified completion of our internship curriculum, we recommend ${resolved.studentName} for ${resolved.purpose} and wish them continued growth in their academic and professional journey. For official credential confirmation, please contact ${resolved.companyEmail}${resolved.certificateIdDisplay ? ` or verify Certificate ID ${resolved.certificateIdDisplay} at ${resolved.companyWebsite}/verify-certificate.` : '.'}`,
    0
  );

  // Signature, Circular Seal, MSME & StartupTN Footer Block
  const sy = 1835;
  ctx.strokeStyle = '#E6DFEA';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(L, sy - 34);
  ctx.lineTo(R, sy - 34);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0B2351';
  ctx.font = '700 23px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('For Codex Solutions and Technologies,', L, sy);

  // Official Uploaded Handwritten Signature
  if (signatureImg) {
    const sigW = 295;
    const sigH = sigW * (signatureImg.naturalHeight / Math.max(1, signatureImg.naturalWidth));
    ctx.drawImage(signatureImg, L + 6, sy + 112 - sigH, sigW, sigH);
  } else {
    ctx.fillStyle = '#1755B8';
    ctx.font = '400 72px "Great Vibes", "Brush Script MT", cursive';
    ctx.fillText('Tharun G', L + 10, sy + 92);
  }

  ctx.strokeStyle = '#D4A024';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(L, sy + 114);
  ctx.lineTo(L + 360, sy + 114);
  ctx.stroke();

  ctx.fillStyle = '#0B2351';
  ctx.font = '800 24px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(resolved.signatoryName.toUpperCase(), L, sy + 150);
  ctx.fillStyle = '#475569';
  ctx.font = 'italic 21px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(resolved.signatoryTitle, L, sy + 182);
  ctx.fillStyle = '#A87616';
  ctx.font = '700 19px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('AUTHORIZED SIGNATORY', L, sy + 214);

  // Circular Codex Seal
  const sealX = 765;
  const sealY = sy + 108;
  ctx.strokeStyle = '#1E3C7A';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 96, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#D4A024';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 85, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#1E3C7A';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 62, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#0B2351';
  ctx.font = '900 24px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('CODEX', sealX, sealY + 2);
  ctx.fillStyle = '#A87616';
  ctx.font = '700 13px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('OFFICIAL LOR', sealX, sealY + 24);
  ctx.fillStyle = '#1E3C7A';
  ctx.font = '700 11px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('SOLUTIONS & TECH', sealX, sealY - 24);
  ctx.fillText('VERIFIED • TN', sealX, sealY + 46);

  // Dividers + MSME + StartupTN
  ctx.strokeStyle = '#D4A024';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(930, sy + 24);
  ctx.lineTo(930, sy + 205);
  ctx.moveTo(1210, sy + 24);
  ctx.lineTo(1210, sy + 205);
  ctx.stroke();

  if (msmeImg) {
    const mw = 210;
    const mh = mw * (msmeImg.naturalHeight / Math.max(1, msmeImg.naturalWidth));
    const mx = 965;
    const my = sy + 96 - mh / 2;
    ctx.drawImage(msmeImg, mx, my, mw, mh);
    ctx.fillStyle = '#475569';
    ctx.font = '700 14px "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(CODEX_ENTERPRISE.udyamNumber, mx + mw / 2, my + mh + 24);
  }

  if (startupTnImg) {
    const sw = 285;
    const sh = sw * (startupTnImg.naturalHeight / Math.max(1, startupTnImg.naturalWidth));
    const sxPos = 1242;
    const syPos = sy + 96 - sh / 2;
    ctx.drawImage(startupTnImg, sxPos, syPos, sw, sh);
    ctx.fillStyle = '#475569';
    ctx.font = '700 14px "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TAMIL NADU STARTUP ECOSYSTEM', sxPos + sw / 2, syPos + sh + 28);
  }

  // Bottom Navy & Gold Ribbon Footer
  ctx.fillStyle = '#D4A024';
  ctx.fillRect(0, H - 84, W, 10);
  ctx.fillStyle = '#0B2351';
  ctx.fillRect(0, H - 74, W, 74);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '500 22px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    `Codex Solutions and Technologies   •   ${resolved.companyWebsite}   •   ${resolved.companyEmail}`,
    W / 2,
    H - 29
  );

  const safeName = resolved.studentName
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  triggerCanvasPngDownload(
    canvas,
    `Codex_LOR_${safeName || resolved.studentCode}_${resolved.lorCode}.png`
  );
}
