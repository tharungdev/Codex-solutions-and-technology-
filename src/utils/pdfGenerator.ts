import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import {
  BRAND_ASSETS,
  CODEX_ENTERPRISE,
  computeInclusive30DayPeriod,
  formatCertificateIdDisplay,
  formatInternshipDateDisplay,
  getCertificateDomainContent,
  parseInternshipDate,
  resolveSafeCertificateDates,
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

function drawCodexOfferStamp(
  doc: jsPDF,
  cx: number,
  cy: number,
  scale = 1
): void {
  const NAVY: [number, number, number] = [13, 30, 68];

  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.6 * scale);
  doc.circle(cx, cy, 14.2 * scale, 'S');
  doc.setLineWidth(0.26 * scale);
  doc.circle(cx, cy, 9.6 * scale, 'S');

  const ringText = 'SOLUTIONS AND TECHNOLOGIES';
  const radius = 11.8 * scale;
  const startAngleDeg = 196;
  const endAngleDeg = -16;
  const stepDeg = (endAngleDeg - startAngleDeg) / (ringText.length - 1);

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(4.4 * scale);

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

  doc.setFontSize(5.0 * scale);
  doc.text('*', cx, cy + 12.2 * scale, { align: 'center', baseline: 'middle' });

  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.2 * scale);
  doc.line(cx - 8.2 * scale, cy - 3.2 * scale, cx + 8.2 * scale, cy - 3.2 * scale);
  doc.line(cx - 8.2 * scale, cy + 3.1 * scale, cx + 8.2 * scale, cy + 3.1 * scale);

  drawCodexBrandWordmark(doc, cx - 7.0 * scale, cy + 0.7 * scale, 0.24 * scale);

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.0 * scale);
  doc.text('Kanchipuram', cx, cy + 5.7 * scale, { align: 'center' });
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

interface RichWordToken {
  text: string;
  bold: boolean;
}

function tokenizeRichWords(
  prefix: string,
  boldDomain: string,
  suffix: string
): RichWordToken[] {
  const tokens: RichWordToken[] = [];
  const pushPart = (str: string, bold: boolean) => {
    const parts = str.split(/(\s+)/);
    for (const part of parts) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        tokens.push({ text: ' ', bold: false });
      } else {
        tokens.push({ text: part, bold });
      }
    }
  };
  pushPart(prefix, false);
  pushPart(boldDomain, true);
  pushPart(suffix, false);
  return tokens;
}

function drawCenteredRichPdfLines(
  doc: jsPDF,
  tokens: RichWordToken[],
  cx: number,
  topY: number,
  maxWidthMm: number,
  fontPt: number,
  lineHeightMm: number,
  textColor: [number, number, number],
  boldColor: [number, number, number],
  measureOnly = false
): number {
  doc.setFontSize(fontPt);
  const lines: RichWordToken[][] = [];
  let current: RichWordToken[] = [];
  let currentW = 0;

  const tokenWidth = (tok: RichWordToken) => {
    doc.setFont('times', tok.bold ? 'bold' : 'normal');
    return doc.getTextWidth(tok.text);
  };

  for (const tok of tokens) {
    if (tok.text === ' ' && current.length === 0) continue;
    const w = tokenWidth(tok);
    if (tok.text !== ' ' && current.length > 0 && currentW + w > maxWidthMm) {
      // Trim trailing space on previous line
      while (current.length > 0 && current[current.length - 1].text === ' ') {
        current.pop();
      }
      lines.push(current);
      current = [tok];
      currentW = w;
    } else {
      current.push(tok);
      currentW += w;
    }
  }
  while (current.length > 0 && current[current.length - 1].text === ' ') {
    current.pop();
  }
  if (current.length > 0) lines.push(current);

  if (!measureOnly) {
    const startBaseline = topY + (lines.length === 1 ? lineHeightMm * 1.15 : fontPt * 0.352778 * 0.92);
    lines.forEach((line, lineIdx) => {
      let lineW = 0;
      for (const tok of line) lineW += tokenWidth(tok);
      let x = cx - lineW / 2;
      const y = startBaseline + lineIdx * lineHeightMm;
      for (const tok of line) {
        doc.setFont('times', tok.bold ? 'bold' : 'normal');
        doc.setTextColor(...(tok.bold ? boldColor : textColor));
        doc.text(tok.text, x, y);
        x += doc.getTextWidth(tok.text);
      }
    });
  }

  return lines.length;
}

export async function downloadCompletionCertificatePdf(
  input: CertificatePdfInput | InternshipStudent,
  certIdOverride?: string
): Promise<void> {
  const isCertInput = 'studentName' in input;
  const certId = isCertInput
    ? input.certificateId
    : certIdOverride || input.completionCertId;
  const studentName = (isCertInput ? input.studentName : input.fullName || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase() || 'STUDENT NAME';
  const studentCode = (input.studentCode || 'PENDING').trim().toUpperCase();
  const domain = input.internshipDomain;
  const rawStart = isCertInput ? input.startDate : input.internshipStartDate;
  const rawEnd = isCertInput ? input.endDate : input.internshipEndDate;
  const rawIssue = isCertInput ? input.issueDate : new Date();
  const safeDates = resolveSafeCertificateDates(rawStart, rawEnd, rawIssue);
  const formattedCertId = formatCertificateIdDisplay(certId).toUpperCase();
  const domainContent = getCertificateDomainContent(domain);

  const origin =
    isCertInput && input.verificationBaseUrl
      ? input.verificationBaseUrl
      : typeof window !== 'undefined'
      ? window.location.origin
      : CODEX_ENTERPRISE.officialUrl;

  const verifyUrl = `${origin}/verify-certificate?id=${encodeURIComponent(formattedCertId)}`;

  const [templateAsset, medalAsset, signatureAsset, qrDataUrl] =
    await Promise.all([
      loadImageAsset(BRAND_ASSETS.certificateTemplate),
      loadImageAsset(BRAND_ASSETS.certificateMedal),
      loadImageAsset(BRAND_ASSETS.signature),
      QRCode.toDataURL(verifyUrl, {
        margin: 2,
        width: 800,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#0B1E45',
          light: '#FFFFFF',
        },
      }).catch(() => ''),
    ]);

  // Exact single-page A4 Landscape (297mm x 210mm)
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const PAGE_W = 297;
  const PAGE_H = 210;

  doc.setFillColor(251, 251, 251);
  doc.rect(0, 0, PAGE_W, PAGE_H, 'F');

  // Place spotless A4 frame + centered logos preserving exact aspect ratio (zero crop / zero stretch)
  const tplW = PAGE_W;
  const tplH = templateAsset
    ? tplW * (templateAsset.height / templateAsset.width)
    : PAGE_H;
  const tplX = 0;
  const tplY = (PAGE_H - tplH) / 2;

  const DESIGN_W = 1491;
  const DESIGN_H = 1055;
  const pxX = (px: number) => tplX + (px / DESIGN_W) * tplW;
  const pxY = (px: number) => tplY + (px / DESIGN_H) * tplH;
  const pxW = (px: number) => (px / DESIGN_W) * tplW;
  const pxH = (px: number) => (px / DESIGN_H) * tplH;

  if (templateAsset) {
    doc.addImage(
      templateAsset.dataUrl,
      templateAsset.format,
      tplX,
      tplY,
      tplW,
      tplH,
      undefined,
      'FAST'
    );
  }

  const NAVY: [number, number, number] = [11, 30, 69];
  const INK: [number, number, number] = [18, 38, 74];
  const GOLD: [number, number, number] = [200, 150, 46];
  const GOLD_DARK: [number, number, number] = [184, 130, 29];
  const GOLD_TEXT: [number, number, number] = [154, 111, 24];
  const MUTED: [number, number, number] = [71, 85, 105];

  const centerX = pxX(746);

  const measureSpaced = (text: string, cs: number) =>
    doc.getTextWidth(text) + Math.max(0, text.length - 1) * cs;

  // 3. Company Name: CODEX SKILLS & TECHNOLOGIES (centered, flanked by gold horizontal rules)
  doc.setFont('times', 'bold');
  doc.setFontSize(15.6);
  doc.setTextColor(...NAVY);
  const companyName = CODEX_ENTERPRISE.legalName.toUpperCase();
  const companyCS = 0.88;
  const companyW = measureSpaced(companyName, companyCS);
  const companyY = pxY(240);
  doc.text(companyName, centerX - companyW / 2, companyY, {
    baseline: 'middle',
    charSpace: companyCS,
  });
  const flankGap = pxW(28);
  const companyRuleLen = pxW(132);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.42);
  doc.line(
    centerX - companyW / 2 - flankGap - companyRuleLen,
    companyY,
    centerX - companyW / 2 - flankGap,
    companyY
  );
  doc.line(
    centerX + companyW / 2 + flankGap,
    companyY,
    centerX + companyW / 2 + flankGap + companyRuleLen,
    companyY
  );

  // 4. Main Title: CERTIFICATE (refined ~20% smaller than original oversized heading)
  doc.setFont('times', 'bold');
  doc.setFontSize(55);
  doc.setTextColor(...NAVY);
  const mainTitle = 'CERTIFICATE';
  const mainTitleCS = 2.6;
  const mainTitleW = measureSpaced(mainTitle, mainTitleCS);
  doc.text(mainTitle, centerX - mainTitleW / 2, pxY(316), {
    baseline: 'middle',
    charSpace: mainTitleCS,
  });

  // Subtitle: OF INTERNSHIP COMPLETION (centered, flanked by gold rules)
  doc.setFont('times', 'bold');
  doc.setFontSize(16.2);
  doc.setTextColor(...NAVY);
  const subTitle = 'OF INTERNSHIP COMPLETION';
  const subTitleCS = 0.82;
  const subTitleW = measureSpaced(subTitle, subTitleCS);
  const subTitleY = pxY(383);
  doc.text(subTitle, centerX - subTitleW / 2, subTitleY, {
    baseline: 'middle',
    charSpace: subTitleCS,
  });
  const subRuleLen = pxW(132);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.42);
  doc.line(
    centerX - subTitleW / 2 - flankGap - subRuleLen,
    subTitleY,
    centerX - subTitleW / 2 - flankGap,
    subTitleY
  );
  doc.line(
    centerX + subTitleW / 2 + flankGap,
    subTitleY,
    centerX + subTitleW / 2 + flankGap + subRuleLen,
    subTitleY
  );

  // Lead-in: Presented to
  doc.setFont('times', 'bolditalic');
  doc.setFontSize(17.5);
  doc.setTextColor(...INK);
  doc.text('Presented to', centerX, pxY(436), {
    align: 'center',
    baseline: 'middle',
  });

  // 5. Prominent Dynamic UPPERCASE Serif Student Name (32–38 pt target, dynamically fit)
  doc.setFont('times', 'bold');
  doc.setTextColor(...NAVY);
  const nameLen = studentName.length;
  let nameFontPt =
    nameLen <= 16
      ? 37.5
      : nameLen <= 22
      ? 34
      : nameLen <= 28
      ? 30.5
      : nameLen <= 34
      ? 26.5
      : nameLen <= 42
      ? 23
      : nameLen <= 52
      ? 19.5
      : 16.5;
  const nameCS = nameLen > 32 ? 0.38 : 0.78;
  const maxNameW = pxW(1140);

  doc.setFontSize(nameFontPt);
  while (nameFontPt > 12 && measureSpaced(studentName, nameCS) > maxNameW) {
    nameFontPt -= 0.5;
    doc.setFontSize(nameFontPt);
  }
  const finalNameW = measureSpaced(studentName, nameCS);
  doc.text(studentName, centerX - finalNameW / 2, pxY(503), {
    baseline: 'middle',
    charSpace: nameCS,
  });

  // Crisp Golden Diamond Underline Rule
  const diamondY = pxY(557);
  const diamondR = pxW(7.8);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.46);
  doc.line(pxX(196), diamondY, centerX - pxW(20), diamondY);
  doc.line(centerX + pxW(20), diamondY, pxX(1296), diamondY);
  doc.setFillColor(...GOLD_DARK);
  doc.triangle(
    centerX,
    diamondY - diamondR,
    centerX + diamondR,
    diamondY,
    centerX - diamondR,
    diamondY,
    'F'
  );
  doc.triangle(
    centerX,
    diamondY + diamondR,
    centerX + diamondR,
    diamondY,
    centerX - diamondR,
    diamondY,
    'F'
  );

  // 6. Dynamic Domain Description (13–14.5 pt sentence case + BOLD UPPERCASE Domain Name, up to 3 lines)
  const descTokens = tokenizeRichWords(
    domainContent.prefix,
    domainContent.domainLabel,
    domainContent.suffix
  );
  const descMaxW = pxW(1160);
  let descFontPt =
    domainContent.fullText.length <= 155
      ? 14.1
      : domainContent.fullText.length <= 195
      ? 13.5
      : 13.0;
  let descLineStepMm = descFontPt * 0.352778 * 1.44;
  while (
    descFontPt > 10.8 &&
    drawCenteredRichPdfLines(
      doc,
      descTokens,
      centerX,
      pxY(584),
      descMaxW,
      descFontPt,
      descLineStepMm,
      INK,
      NAVY,
      true
    ) > 3
  ) {
    descFontPt -= 0.4;
    descLineStepMm = descFontPt * 0.352778 * 1.4;
  }
  const descLineCount = drawCenteredRichPdfLines(
    doc,
    descTokens,
    centerX,
    pxY(584),
    descMaxW,
    descFontPt,
    descLineStepMm,
    INK,
    NAVY,
    true
  );
  const totalDescH = descLineCount * descLineStepMm;
  const descCenterY = pxY(620);
  const descStartY = descCenterY - totalDescH / 2;
  drawCenteredRichPdfLines(
    doc,
    descTokens,
    centerX,
    descStartY,
    descMaxW,
    descFontPt,
    descLineStepMm,
    INK,
    NAVY,
    false
  );

  // 7. Golden Outlined Rounded Rectangle: Duration, Period & Issue Date (10 pt)
  const metaY = pxY(703);
  const metaText = `DURATION: ${safeDates.durationLabel.toUpperCase()}   •   INTERNSHIP PERIOD: ${safeDates.startDisplay} – ${safeDates.endDisplay}   •   ISSUED ON: ${safeDates.issueDisplay}`;
  doc.setFont('helvetica', 'bold');
  let metaFontPt = 9.4;
  doc.setFontSize(metaFontPt);
  const maxMetaInnerW = pxW(1180);
  while (metaFontPt > 7.4 && doc.getTextWidth(metaText) > maxMetaInnerW) {
    metaFontPt -= 0.25;
    doc.setFontSize(metaFontPt);
  }
  const metaW = Math.min(pxW(1220), doc.getTextWidth(metaText) + 14);
  const pillH = 7.6;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.38);
  doc.roundedRect(
    centerX - metaW / 2,
    metaY - pillH / 2,
    metaW,
    pillH,
    3.8,
    3.8,
    'FD'
  );
  doc.setTextColor(...NAVY);
  doc.text(metaText, centerX, metaY, { align: 'center', baseline: 'middle' });

  // ================= BALANCED 3-SECTION FOOTER (35% LEFT / 30% CENTER / 35% RIGHT) =================

  // 8. LEFT SECTION (~35%): 25mm x 25mm QR Code + Divider + Readable Non-Truncated Credential Details
  const qrBoxX = pxX(138);
  const qrBoxY = pxY(774);
  const qrBoxSize = 25.0; // exact 25mm x 25mm

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.45);
  doc.rect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 'FD');

  if (qrDataUrl) {
    const pad = 1.0; // combined with QR margin: 2 provides clean white quiet zone
    doc.addImage(
      qrDataUrl,
      'PNG',
      qrBoxX + pad,
      qrBoxY + pad,
      qrBoxSize - pad * 2,
      qrBoxSize - pad * 2,
      undefined,
      'NONE'
    );
  }

  // Vertical Gold Divider
  const dividerX = pxX(280);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.42);
  doc.line(dividerX, pxY(782), dividerX, pxY(892));

  const credX = pxX(296);
  const credMaxW = pxW(280); // keeps clean gap before centered golden medal
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(...GOLD_TEXT);
  doc.text('VERIFIED CREDENTIAL', credX, pxY(792), { charSpace: 0.35 });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(...MUTED);
  doc.text('CERTIFICATE ID:', credX, pxY(812), { charSpace: 0.25 });
  doc.setFont('courier', 'bold');
  let certIdPt = formattedCertId.length <= 18 ? 9.5 : 8.6;
  doc.setFontSize(certIdPt);
  while (certIdPt > 6.5 && doc.getTextWidth(formattedCertId) > credMaxW) {
    certIdPt -= 0.3;
    doc.setFontSize(certIdPt);
  }
  doc.setTextColor(...NAVY);
  doc.text(formattedCertId, credX, pxY(829));

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(...MUTED);
  doc.text('INTERNSHIP ID:', credX, pxY(851), { charSpace: 0.25 });
  doc.setFont('courier', 'bold');
  let internIdPt = studentCode.length <= 18 ? 9.5 : 8.6;
  doc.setFontSize(internIdPt);
  while (internIdPt > 6.5 && doc.getTextWidth(studentCode) > credMaxW) {
    internIdPt -= 0.3;
    doc.setFontSize(internIdPt);
  }
  doc.setTextColor(...NAVY);
  doc.text(studentCode, credX, pxY(868));

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...MUTED);
  doc.text('SCAN TO VERIFY AUTHENTICITY', credX, pxY(890), { charSpace: 0.18 });

  // 9. CENTER SECTION (~30%): Transparent Golden Coding Medal (reduced ~20%, moved clear of bottom border)
  if (medalAsset) {
    const medalSize = pxW(178); // ~35.5mm diameter (20% smaller than original 44.2mm)
    doc.addImage(
      medalAsset.dataUrl,
      medalAsset.format,
      centerX - medalSize / 2,
      pxY(748),
      medalSize,
      medalSize,
      undefined,
      'NONE'
    );
  }

  // 10–12. RIGHT SECTION (~35%): +25% Founder Signature Centered Over Gold Line, THARUN G (15.5pt), FOUNDER & CEO (10pt) & 23.9mm Circular Seal
  const sigCenterX = pxX(1064);
  const sigLineW = pxW(260);

  // Authorised founder signature (+25% larger, exact same transparent PNG asset & vector fallback as Offer Letter)
  if (signatureAsset) {
    const sigW = pxW(256); // ~51mm
    const sigH = sigW * (signatureAsset.height / Math.max(1, signatureAsset.width));
    doc.addImage(
      signatureAsset.dataUrl,
      signatureAsset.format,
      sigCenterX - sigW / 2,
      pxY(846) - sigH,
      sigW,
      sigH,
      undefined,
      'NONE'
    );
  } else {
    drawBlueHandwrittenSignature(doc, sigCenterX - 21.6, pxY(836));
  }

  // Gold horizontal signature line (exact same horizontal center as signature & name)
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.46);
  doc.line(
    sigCenterX - sigLineW / 2,
    pxY(848),
    sigCenterX + sigLineW / 2,
    pxY(848)
  );

  // Signatory Name (15.5 pt bold uppercase) & Designation (10 pt bold uppercase)
  doc.setFont('times', 'bold');
  doc.setFontSize(15.5);
  doc.setTextColor(...NAVY);
  const sigName = (
    (isCertInput && input.signatoryName) ||
    CODEX_ENTERPRISE.signatory
  )
    .trim()
    .toUpperCase();
  const sigNameCS = 0.72;
  const sigNameW = measureSpaced(sigName, sigNameCS);
  doc.text(sigName, sigCenterX - sigNameW / 2, pxY(872), {
    baseline: 'middle',
    charSpace: sigNameCS,
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.8);
  doc.setTextColor(...GOLD_TEXT);
  const sigTitle = (
    (isCertInput && input.signatoryTitle) ||
    'FOUNDER & CEO'
  )
    .trim()
    .toUpperCase();
  const sigTitleCS = 0.65;
  const sigTitleW = measureSpaced(sigTitle, sigTitleCS);
  doc.text(sigTitle, sigCenterX - sigTitleW / 2, pxY(903), {
    baseline: 'middle',
    charSpace: sigTitleCS,
  });

  // Official circular company stamp (23.9mm diameter = 120px, exact match to Offer Letter stamp)
  const sealRadiusMm = pxW(60); // 11.95mm radius => 23.9mm diameter (within 22–25mm spec)
  drawCodexOfferStamp(doc, pxX(1278), pxY(826), sealRadiusMm / 14.2);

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

function drawCenteredRichCanvasLines(
  ctx: CanvasRenderingContext2D,
  tokens: RichWordToken[],
  cx: number,
  topY: number,
  maxWidth: number,
  fontPx: number,
  lineHeightPx: number,
  measureOnly = false
): number {
  const fontFor = (bold: boolean) =>
    `${bold ? 700 : 400} ${fontPx}px "Playfair Display", Georgia, "Times New Roman", serif`;

  const lines: RichWordToken[][] = [];
  let current: RichWordToken[] = [];
  let currentW = 0;

  for (const tok of tokens) {
    if (tok.text === ' ' && current.length === 0) continue;
    ctx.font = fontFor(tok.bold);
    const w = ctx.measureText(tok.text).width;
    if (tok.text !== ' ' && current.length > 0 && currentW + w > maxWidth) {
      while (current.length > 0 && current[current.length - 1].text === ' ') {
        current.pop();
      }
      lines.push(current);
      current = [tok];
      currentW = w;
    } else {
      current.push(tok);
      currentW += w;
    }
  }
  while (current.length > 0 && current[current.length - 1].text === ' ') {
    current.pop();
  }
  if (current.length > 0) lines.push(current);

  if (!measureOnly) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    lines.forEach((line, i) => {
      let lineW = 0;
      for (const tok of line) {
        ctx.font = fontFor(tok.bold);
        lineW += ctx.measureText(tok.text).width;
      }
      let x = cx - lineW / 2;
      const y = topY + i * lineHeightPx;
      for (const tok of line) {
        ctx.font = fontFor(tok.bold);
        ctx.fillStyle = tok.bold ? '#0B1E45' : '#12264A';
        ctx.fillText(tok.text, x, y);
        x += ctx.measureText(tok.text).width;
      }
    });
  }

  return lines.length;
}

/**
 * Generates a high-resolution A4 Landscape PNG (2982x2110, 2x print quality)
 * matching the exact layout of CertificatePreview and downloadCompletionCertificatePdf.
 */
export async function downloadCompletionCertificatePng(
  input: CertificatePdfInput | InternshipStudent,
  certIdOverride?: string
): Promise<void> {
  if (typeof document === 'undefined') return;

  if (document.fonts && document.fonts.ready) {
    await Promise.race([
      Promise.all([
        typeof document.fonts.load === 'function'
          ? document.fonts.load('700 40px "Playfair Display"')
          : Promise.resolve(),
        document.fonts.ready,
      ]),
      new Promise((resolve) => setTimeout(resolve, 2500)),
    ]).catch(() => {});
  }

  const isCertInput = 'studentName' in input;
  const certId = isCertInput
    ? input.certificateId
    : certIdOverride || input.completionCertId;
  const studentName = (isCertInput ? input.studentName : input.fullName || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase() || 'STUDENT NAME';
  const studentCode = (input.studentCode || 'PENDING').trim().toUpperCase();
  const domain = input.internshipDomain;
  const rawStart = isCertInput ? input.startDate : input.internshipStartDate;
  const rawEnd = isCertInput ? input.endDate : input.internshipEndDate;
  const rawIssue = isCertInput ? input.issueDate : new Date();
  const safeDates = resolveSafeCertificateDates(rawStart, rawEnd, rawIssue);
  const formattedCertId = formatCertificateIdDisplay(certId).toUpperCase();
  const domainContent = getCertificateDomainContent(domain);

  const origin =
    isCertInput && input.verificationBaseUrl
      ? input.verificationBaseUrl
      : typeof window !== 'undefined'
      ? window.location.origin
      : CODEX_ENTERPRISE.officialUrl;
  const verifyUrl = `${origin}/verify-certificate?id=${encodeURIComponent(formattedCertId)}`;

  const [templateImg, medalImg, signatureImg, qrDataUrl] = await Promise.all([
    loadHtmlImage(BRAND_ASSETS.certificateTemplate),
    loadHtmlImage(BRAND_ASSETS.certificateMedal),
    loadHtmlImage(BRAND_ASSETS.signature),
    QRCode.toDataURL(verifyUrl, {
      margin: 2,
      width: 800,
      errorCorrectionLevel: 'M',
      color: { dark: '#0B1E45', light: '#FFFFFF' },
    }).catch(() => ''),
  ]);
  const qrImg = qrDataUrl ? await loadHtmlImage(qrDataUrl) : null;

  const SCALE = 2;
  const W = 1491 * SCALE;
  const H = 1055 * SCALE;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const sx = (px: number) => px * SCALE;
  const sy = (px: number) => px * SCALE;

  ctx.fillStyle = '#FBFBFB';
  ctx.fillRect(0, 0, W, H);

  if (templateImg) {
    ctx.drawImage(templateImg, 0, 0, W, H);
  }

  const centerX = sx(746);

  // 3. Company Name: CODEX SKILLS & TECHNOLOGIES (flanked by gold horizontal rules)
  ctx.fillStyle = '#0B1E45';
  ctx.font = `700 ${Math.round(28 * SCALE)}px "Playfair Display", Georgia, "Times New Roman", serif`;
  ctx.textBaseline = 'middle';
  const companyW = drawTrackedCenteredCanvasText(
    ctx,
    CODEX_ENTERPRISE.legalName.toUpperCase(),
    centerX,
    sy(240),
    4.5 * SCALE
  );
  ctx.strokeStyle = '#C8962E';
  ctx.lineWidth = 2.0 * SCALE;
  ctx.beginPath();
  ctx.moveTo(centerX - companyW / 2 - sx(160), sy(240));
  ctx.lineTo(centerX - companyW / 2 - sx(28), sy(240));
  ctx.moveTo(centerX + companyW / 2 + sx(28), sy(240));
  ctx.lineTo(centerX + companyW / 2 + sx(160), sy(240));
  ctx.stroke();

  // 4. Main Title: CERTIFICATE (~20% smaller than original)
  ctx.fillStyle = '#0B1E45';
  ctx.font = `700 ${Math.round(96 * SCALE)}px "Playfair Display", Georgia, "Times New Roman", serif`;
  drawTrackedCenteredCanvasText(ctx, 'CERTIFICATE', centerX, sy(314), 11.5 * SCALE);

  // Subtitle: OF INTERNSHIP COMPLETION (flanked by gold rules)
  ctx.font = `700 ${Math.round(29 * SCALE)}px "Playfair Display", Georgia, "Times New Roman", serif`;
  const subW = drawTrackedCenteredCanvasText(
    ctx,
    'OF INTERNSHIP COMPLETION',
    centerX,
    sy(383),
    4.4 * SCALE
  );
  ctx.strokeStyle = '#C8962E';
  ctx.lineWidth = 2.0 * SCALE;
  ctx.beginPath();
  ctx.moveTo(centerX - subW / 2 - sx(160), sy(383));
  ctx.lineTo(centerX - subW / 2 - sx(28), sy(383));
  ctx.moveTo(centerX + subW / 2 + sx(28), sy(383));
  ctx.lineTo(centerX + subW / 2 + sx(160), sy(383));
  ctx.stroke();

  // Lead-in: Presented to
  ctx.fillStyle = '#12264A';
  ctx.font = `italic 600 ${Math.round(31 * SCALE)}px "Playfair Display", Georgia, "Times New Roman", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Presented to', centerX, sy(436));

  // 5. Prominent Dynamic UPPERCASE Serif Student Name (32–38 pt target)
  const nameLen = studentName.length;
  let nameFontPx =
    nameLen <= 16
      ? 66
      : nameLen <= 22
      ? 60
      : nameLen <= 28
      ? 54
      : nameLen <= 34
      ? 46
      : nameLen <= 42
      ? 40
      : nameLen <= 52
      ? 34
      : 28;
  const nameTracking = (nameLen > 32 ? 1.5 : 3.6) * SCALE;
  ctx.fillStyle = '#0B1E45';
  const maxNameW = sx(1140);
  while (nameFontPx > 22) {
    ctx.font = `700 ${Math.round(nameFontPx * SCALE)}px "Playfair Display", Georgia, "Times New Roman", serif`;
    const chars = Array.from(studentName);
    const totalW =
      chars.reduce((sum, ch) => sum + ctx.measureText(ch).width, 0) +
      Math.max(0, chars.length - 1) * nameTracking;
    if (totalW <= maxNameW) break;
    nameFontPx -= 1;
  }
  ctx.font = `700 ${Math.round(nameFontPx * SCALE)}px "Playfair Display", Georgia, "Times New Roman", serif`;
  ctx.textBaseline = 'middle';
  drawTrackedCenteredCanvasText(ctx, studentName, centerX, sy(501), nameTracking);

  // Golden Diamond Underline Rule
  ctx.strokeStyle = '#C8962E';
  ctx.lineWidth = 2.2 * SCALE;
  ctx.beginPath();
  ctx.moveTo(sx(196), sy(557));
  ctx.lineTo(centerX - sx(20), sy(557));
  ctx.moveTo(centerX + sx(20), sy(557));
  ctx.lineTo(sx(1296), sy(557));
  ctx.stroke();
  ctx.save();
  ctx.translate(centerX, sy(557));
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#B8821D';
  ctx.fillRect(-sx(5.5), -sx(5.5), sx(11), sx(11));
  ctx.restore();

  // 6. Dynamic Description (13–14.5 pt sentence case + BOLD UPPERCASE domain label, up to 3 lines)
  const descTokens = tokenizeRichWords(
    domainContent.prefix,
    domainContent.domainLabel,
    domainContent.suffix
  );
  let descPx =
    domainContent.fullText.length <= 155
      ? 25
      : domainContent.fullText.length <= 195
      ? 23.8
      : 22.8;
  while (
    descPx > 19 &&
    drawCenteredRichCanvasLines(
      ctx,
      descTokens,
      centerX,
      sy(582),
      sx(1160),
      descPx * SCALE,
      descPx * 1.42 * SCALE,
      true
    ) > 3
  ) {
    descPx -= 0.8;
  }
  const descLineCount = drawCenteredRichCanvasLines(
    ctx,
    descTokens,
    centerX,
    sy(582),
    sx(1160),
    descPx * SCALE,
    descPx * 1.42 * SCALE,
    true
  );
  const descTopY = sy(620) - (descLineCount * descPx * 1.42 * SCALE) / 2;
  drawCenteredRichCanvasLines(
    ctx,
    descTokens,
    centerX,
    descTopY,
    sx(1160),
    descPx * SCALE,
    descPx * 1.42 * SCALE,
    false
  );

  // 7. Golden Outlined Rounded Rectangle: Duration, Period & Issue Date (10 pt)
  const metaY = sy(703);
  const metaText = `DURATION: ${safeDates.durationLabel.toUpperCase()}   •   INTERNSHIP PERIOD: ${safeDates.startDisplay} – ${safeDates.endDisplay}   •   ISSUED ON: ${safeDates.issueDisplay}`;
  let metaFontPx = 16.5;
  ctx.font = `700 ${Math.round(metaFontPx * SCALE)}px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
  while (metaFontPx > 13 && ctx.measureText(metaText).width > sx(1180)) {
    metaFontPx -= 0.5;
    ctx.font = `700 ${Math.round(metaFontPx * SCALE)}px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
  }
  const metaW = Math.min(sx(1220), ctx.measureText(metaText).width + sx(56));
  const pillH = sy(36);
  drawRoundedRectPath(
    ctx,
    centerX - metaW / 2,
    metaY - pillH / 2,
    metaW,
    pillH,
    pillH / 2
  );
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();
  ctx.strokeStyle = '#C8962E';
  ctx.lineWidth = 1.8 * SCALE;
  ctx.stroke();
  ctx.fillStyle = '#0B1E45';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(metaText, centerX, metaY);

  // 8. LEFT SECTION (~35%): 25mm x 25mm QR Code & Readable Credential Verification Details
  const qrBoxX = sx(138);
  const qrBoxY = sy(774);
  const qrBoxSize = sx(126); // ~25mm
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);
  ctx.strokeStyle = '#C8962E';
  ctx.lineWidth = 2.0 * SCALE;
  ctx.strokeRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);
  if (qrImg) {
    const pad = sx(4);
    ctx.drawImage(
      qrImg,
      qrBoxX + pad,
      qrBoxY + pad,
      qrBoxSize - pad * 2,
      qrBoxSize - pad * 2
    );
  }

  ctx.strokeStyle = '#C8962E';
  ctx.lineWidth = 2.0 * SCALE;
  ctx.beginPath();
  ctx.moveTo(sx(280), sy(782));
  ctx.lineTo(sx(280), sy(892));
  ctx.stroke();

  const credX = sx(296);
  const credMaxW = sx(280);
  const fitIdFont = (val: string, startPx: number) => {
    let sz = startPx;
    ctx.font = `700 ${Math.round(sz * SCALE)}px "Courier New", monospace`;
    while (sz > 11 && ctx.measureText(val).width > credMaxW) {
      sz -= 0.5;
      ctx.font = `700 ${Math.round(sz * SCALE)}px "Courier New", monospace`;
    }
    return sz;
  };
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#9A6F18';
  ctx.font = `700 ${Math.round(15 * SCALE)}px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
  ctx.fillText('VERIFIED CREDENTIAL', credX, sy(794));

  ctx.fillStyle = '#475569';
  ctx.font = `700 ${Math.round(13.5 * SCALE)}px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
  ctx.fillText('CERTIFICATE ID:', credX, sy(814));
  ctx.fillStyle = '#0B1E45';
  fitIdFont(formattedCertId, formattedCertId.length <= 18 ? 16.5 : 14.5);
  ctx.fillText(formattedCertId, credX, sy(832));

  ctx.fillStyle = '#475569';
  ctx.font = `700 ${Math.round(13.5 * SCALE)}px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
  ctx.fillText('INTERNSHIP ID:', credX, sy(854));
  ctx.fillStyle = '#0B1E45';
  fitIdFont(studentCode, studentCode.length <= 18 ? 16.5 : 14.5);
  ctx.fillText(studentCode, credX, sy(872));

  ctx.fillStyle = '#475569';
  ctx.font = `700 ${Math.round(12.5 * SCALE)}px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
  ctx.fillText('SCAN TO VERIFY AUTHENTICITY', credX, sy(894));

  // 9. CENTER SECTION (~30%): Transparent Golden Coding Medal (reduced ~20%, clear of bottom border)
  if (medalImg) {
    const medalSize = sx(178);
    ctx.drawImage(medalImg, centerX - medalSize / 2, sy(748), medalSize, medalSize);
  }

  // 10–12. RIGHT SECTION (~35%): +25% Signature Centered Over Gold Line, THARUN G (15.5pt), FOUNDER & CEO (10pt) & 23.9mm Circular Seal
  const sigCenterX = sx(1064);
  const sigLineW = sx(260);

  if (signatureImg) {
    const sigW = sx(256);
    const sigH =
      sigW * (signatureImg.naturalHeight / Math.max(1, signatureImg.naturalWidth));
    ctx.drawImage(signatureImg, sigCenterX - sigW / 2, sy(846) - sigH, sigW, sigH);
  } else {
    // Fallback handwritten blue signature strokes matching Offer Letter PDF fallback
    ctx.save();
    const ox = sigCenterX - sx(108);
    const oy = sy(836);
    const mmToPx = (mm: number) => (mm / 297) * W;
    const p = (dx: number, dy: number) => [ox + mmToPx(dx), oy + mmToPx(dy)] as const;
    ctx.strokeStyle = '#1E40AF';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = mmToPx(0.55);
    ctx.beginPath();
    ctx.moveTo(...p(0, -7.5));
    ctx.bezierCurveTo(...p(10, -9.1), ...p(17, -10.0), ...p(22, -9.6));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(...p(10.2, -8.2));
    ctx.bezierCurveTo(...p(9.0, -5.0), ...p(8.1, -1.0), ...p(6.8, 2.0));
    ctx.stroke();
    ctx.lineWidth = mmToPx(0.45);
    ctx.beginPath();
    let cx = 11.4;
    let cy = 0.6;
    ctx.moveTo(...p(cx, cy));
    const strokes: [number, number, number, number, number, number][] = [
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
    ];
    for (const [c1x, c1y, c2x, c2y, ex, ey] of strokes) {
      ctx.bezierCurveTo(
        ...p(cx + c1x, cy + c1y),
        ...p(cx + c2x, cy + c2y),
        ...p(cx + ex, cy + ey)
      );
      cx += ex;
      cy += ey;
    }
    ctx.stroke();
    ctx.lineWidth = mmToPx(0.55);
    ctx.beginPath();
    cx = 39.2;
    cy = -7.6;
    ctx.moveTo(...p(cx, cy));
    const gTop: [number, number, number, number, number, number][] = [
      [-3.5, -0.8, -5.8, 2.2, -5.2, 5.8],
      [0.6, 3.2, 4.2, 3.4, 5.5, 0.6],
      [0.8, -1.6, -1.8, -1.3, -2.6, -1.0],
    ];
    for (const [c1x, c1y, c2x, c2y, ex, ey] of gTop) {
      ctx.bezierCurveTo(
        ...p(cx + c1x, cy + c1y),
        ...p(cx + c2x, cy + c2y),
        ...p(cx + ex, cy + ey)
      );
      cx += ex;
      cy += ey;
    }
    ctx.stroke();
    ctx.beginPath();
    cx = 39.6;
    cy = -1.6;
    ctx.moveTo(...p(cx, cy));
    const gTail: [number, number, number, number, number, number][] = [
      [-0.4, 3.2, -0.9, 6.5, -1.8, 8.8],
      [2.6, -1.2, 5.4, -2.0, 7.5, -2.2],
    ];
    for (const [c1x, c1y, c2x, c2y, ex, ey] of gTail) {
      ctx.bezierCurveTo(
        ...p(cx + c1x, cy + c1y),
        ...p(cx + c2x, cy + c2y),
        ...p(cx + ex, cy + ey)
      );
      cx += ex;
      cy += ey;
    }
    ctx.stroke();
    ctx.fillStyle = '#1E40AF';
    ctx.beginPath();
    ctx.arc(...p(43.2, -0.5), mmToPx(0.42), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.strokeStyle = '#C8962E';
  ctx.lineWidth = 2.2 * SCALE;
  ctx.beginPath();
  ctx.moveTo(sigCenterX - sigLineW / 2, sy(848));
  ctx.lineTo(sigCenterX + sigLineW / 2, sy(848));
  ctx.stroke();

  const sigNamePng = (
    (isCertInput && input.signatoryName) ||
    CODEX_ENTERPRISE.signatory
  )
    .trim()
    .toUpperCase();
  const sigTitlePng = (
    (isCertInput && input.signatoryTitle) ||
    'FOUNDER & CEO'
  )
    .trim()
    .toUpperCase();
  ctx.fillStyle = '#0B1E45';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.round(27.5 * SCALE)}px "Playfair Display", Georgia, serif`;
  drawTrackedCenteredCanvasText(ctx, sigNamePng, sigCenterX, sy(872), 2.8 * SCALE);

  ctx.fillStyle = '#9A6F18';
  ctx.font = `700 ${Math.round(18 * SCALE)}px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
  drawTrackedCenteredCanvasText(ctx, sigTitlePng, sigCenterX, sy(903), 2.8 * SCALE);

  // Official Offer-Letter Circular Stamp (23.9mm diameter = 120px)
  const sealCx = sx(1278);
  const sealCy = sy(826);
  const sealR = sx(60);
  const stampScale = sealR / 56;
  ctx.save();
  ctx.globalAlpha = 0.95;
  ctx.translate(sealCx, sealCy);
  ctx.scale(stampScale, stampScale);

  ctx.strokeStyle = '#0D1E44';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.stroke();

  const stampRingText = 'SOLUTIONS AND TECHNOLOGIES';
  const startRad = (196 * Math.PI) / 180;
  const endRad = (-16 * Math.PI) / 180;
  const stepRad = (endRad - startRad) / (stampRingText.length - 1);
  ctx.fillStyle = '#0D1E44';
  ctx.font = '700 8.8px "DM Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < stampRingText.length; i++) {
    const ch = stampRingText[i];
    if (ch === ' ') continue;
    const ang = startRad + i * stepRad;
    ctx.save();
    ctx.rotate(Math.PI / 2 - ang);
    ctx.translate(0, -45);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  }

  ctx.font = '700 10px "DM Sans", system-ui, sans-serif';
  ctx.fillText('★', 0, 48.5);

  ctx.strokeStyle = '#0D1E44';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-33, -13);
  ctx.lineTo(33, -13);
  ctx.moveTo(-33, 11);
  ctx.lineTo(33, 11);
  ctx.stroke();

  ctx.fillStyle = '#0D1E44';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '900 13.5px system-ui, -apple-system, sans-serif';
  ctx.fillText('CODE', -27, 3.5);

  ctx.fillStyle = '#0D1E44';
  ctx.beginPath();
  ctx.moveTo(13, -7);
  ctx.lineTo(16, -7);
  ctx.lineTo(25, 3.5);
  ctx.lineTo(22, 3.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#EBA816';
  ctx.beginPath();
  ctx.moveTo(11.5, 4);
  ctx.lineTo(14.5, 4);
  ctx.lineTo(28, -9);
  ctx.lineTo(25, -9);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0D1E44';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '600 8.5px "DM Sans", system-ui, sans-serif';
  ctx.fillText('Kanchipuram', 0, 23);
  ctx.restore();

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
