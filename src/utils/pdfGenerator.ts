import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import {
  CODEX_ENTERPRISE,
  getCertificateDomainWording,
} from '../data/curriculum';
import type {
  CertificateRecord,
  InternshipStudent,
  WebsiteSettings,
} from '../types';

function formatDateDisplay(input?: string | Date | null): string {
  if (!input) {
    return formatDateGB(new Date());
  }
  if (input instanceof Date) {
    return formatDateGB(input);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(input)) {
    const [y, m, d] = input.split('-');
    return `${d}/${m}/${y}`;
  }
  const parsed = new Date(input);
  if (!Number.isNaN(parsed.getTime())) {
    return formatDateGB(parsed);
  }
  return input;
}

function formatDateGB(date: Date): string {
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
}

function parseTimestamp(
  val?: { toDate?: () => Date; seconds?: number } | string | null
): Date {
  if (!val) return new Date();
  if (typeof val === 'string') {
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? new Date() : d;
  }
  if (typeof val.toDate === 'function') return val.toDate();
  if (typeof val.seconds === 'number') return new Date(val.seconds * 1000);
  return new Date();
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
  // Royal blue fountain-pen style signature "Tharun G."
  doc.setDrawColor(30, 64, 175);
  doc.setLineCap('round');
  doc.setLineJoin('round');

  // "T" horizontal top sweep + stem
  doc.setLineWidth(0.55);
  doc.lines([[10, -1.6, 17, -2.5, 22, -2.1]], x, y - 7.5);
  doc.lines([[-1.2, 3.2, -2.1, 7.2, -3.4, 10.2]], x + 10.2, y - 8.2);

  // "harun" flowing cursive loop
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

  // "G" capital + descending underline tail + dot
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
  doc.circle(cx, cy, 15.8, 'S');
  doc.setLineWidth(0.28);
  doc.circle(cx, cy, 10.6, 'S');

  // Curved circular header text along top arc
  const ringText = 'SOLUTIONS AND TECHNOLOGIES';
  const radius = 13.1;
  const startAngleDeg = 196;
  const endAngleDeg = -16;
  const stepDeg = (endAngleDeg - startAngleDeg) / (ringText.length - 1);

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(4.9);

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

  // Bottom star inside ring
  doc.setFontSize(5.5);
  doc.text('*', cx, cy + 13.7, { align: 'center', baseline: 'middle' });

  // Center horizontal dividers + CODEX wordmark + location
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.22);
  doc.line(cx - 9.2, cy - 3.6, cx + 9.2, cy - 3.6);
  doc.line(cx - 9.2, cy + 3.4, cx + 9.2, cy + 3.4);

  drawCodexBrandWordmark(doc, cx - 7.8, cy + 0.8, 0.27);

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.4);
  doc.text('Kanchipuram', cx, cy + 6.3, { align: 'center' });
}

function drawMsmeLockup(doc: jsPDF, cx: number, cy: number): void {
  const NAVY: [number, number, number] = [13, 30, 68];
  const GOLD_DARK: [number, number, number] = [184, 134, 42];
  const GOLD_LIGHT: [number, number, number] = [217, 170, 68];

  // Ashoka Lion Capital vector silhouette
  doc.setFillColor(...GOLD_DARK);
  // Top crown domes (3 lions)
  doc.circle(cx - 2.3, cy - 11.2, 1.35, 'F');
  doc.circle(cx + 2.3, cy - 11.2, 1.35, 'F');
  doc.circle(cx, cy - 12.2, 1.65, 'F');
  // Torso pillar
  doc.roundedRect(cx - 3.0, cy - 10.6, 6.0, 5.2, 1.2, 1.2, 'F');
  // Pedestal abacus bar
  doc.setFillColor(...GOLD_LIGHT);
  doc.roundedRect(cx - 4.2, cy - 5.4, 8.4, 1.8, 0.5, 0.5, 'F');
  doc.setFillColor(...GOLD_DARK);
  doc.circle(cx, cy - 4.5, 0.65, 'F');
  // Base bell pedestal
  doc.triangle(cx - 4.4, cy - 2.1, cx + 4.4, cy - 2.1, cx, cy - 3.8, 'F');

  // Bold MSME title
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14.5);
  doc.text('MSME', cx, cy + 3.5, { align: 'center' });

  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.35);
  doc.line(cx - 17, cy + 5.1, cx + 17, cy + 5.1);

  doc.setFontSize(4.35);
  doc.text('MICRO, SMALL & MEDIUM ENTERPRISES', cx, cy + 7.4, {
    align: 'center',
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.3);
  doc.setTextColor(71, 85, 105);
  doc.text(CODEX_ENTERPRISE.udyamNumber, cx, cy + 10.0, {
    align: 'center',
  });
}

function drawVectorStamp(doc: jsPDF, cx: number, cy: number): void {
  const NAVY: [number, number, number] = [11, 31, 68];
  const GOLD: [number, number, number] = [184, 138, 66];

  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.7);
  doc.circle(cx, cy, 12.5, 'S');
  doc.setLineWidth(0.25);
  doc.circle(cx, cy, 10.6, 'S');
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(4.6);
  doc.text('CODEX SKILLS', cx, cy - 2.4, { align: 'center' });
  doc.text('& TECHNOLOGIES', cx, cy + 0.8, { align: 'center' });
  doc.setFontSize(3.9);
  doc.setTextColor(...GOLD);
  doc.text('KANCHIPURAM | MSME', cx, cy + 4.8, { align: 'center' });
}

function drawGoldSeal(doc: jsPDF, x: number, y: number): void {
  const NAVY: [number, number, number] = [11, 31, 68];
  const GOLD: [number, number, number] = [201, 162, 63];

  doc.setFillColor(...GOLD);
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    const b = a + Math.PI / 24;
    doc.triangle(
      x + Math.cos(a) * 13.5,
      y + Math.sin(a) * 13.5,
      x + Math.cos(b) * 10.5,
      y + Math.sin(b) * 10.5,
      x + Math.cos(a + Math.PI / 12) * 13.5,
      y + Math.sin(a + Math.PI / 12) * 13.5,
      'F'
    );
  }
  doc.circle(x, y, 11, 'F');
  doc.setFillColor(...NAVY);
  doc.circle(x, y, 9.6, 'F');
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.4);
  doc.circle(x, y, 8, 'S');
  doc.setTextColor(...GOLD);
  doc.setFont('times', 'bold');
  doc.setFontSize(15);
  doc.text('C', x, y + 2.4, { align: 'center' });
  doc.setFontSize(3.6);
  doc.setFont('helvetica', 'bold');
  doc.text('CODEX VERIFIED', x, y + 6.2, { align: 'center' });
}

export function downloadOfferLetterPdf(
  student: InternshipStudent,
  settings?: Partial<WebsiteSettings>
): void {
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
  const startDisp = student.internshipStartDate
    ? formatDateDisplay(student.internshipStartDate)
    : formatDateGB(issued);
  const endDisp = student.internshipEndDate
    ? formatDateDisplay(student.internshipEndDate)
    : formatDateGB(new Date(issued.getTime() + 28 * 86400000));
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
  doc.text(formatDateGB(issued), L + 22.5, 56.8);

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
  doc.text(formattedRightAddr, R, 56.8, { align: 'right', lineHeightFactor: 1.28 });

  // Main Title with Gold Underline
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17.5);
  doc.setTextColor(...NAVY);
  const title = 'INTERNSHIP OFFER LETTER';
  doc.text(title, W / 2, 77.5, { align: 'center' });
  const tw = doc.getTextWidth(title);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.55);
  doc.line(W / 2 - tw / 2, 80.5, W / 2 + tw / 2, 80.5);

  // Salutation
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.2);
  doc.setTextColor(...INK);
  doc.text('Dear ', L, 91.5);
  const dearW = doc.getTextWidth('Dear ');
  doc.setFont('helvetica', 'bold');
  doc.text(`${student.fullName.toUpperCase()},`, L + dearW, 91.5);

  // Body Paragraphs Matching Executive Offer Letter Layout
  doc.setFontSize(10.0);
  let y = 102.0;
  const para = (segs: Array<[string, boolean]>, gap = 4.2) => {
    y = richParagraph(doc, segs, L, y, CW, 5.15);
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
    ['1-Month Virtual Internship Program', true],
    [' with an effective duration from ', false],
    [startDisp, true],
    [' to ', false],
    [endDisp, true],
    [
      ' (28-day program period). It is designed to provide practical industry exposure, hands-on project experience, and an opportunity to enhance your technical and professional skills through structured learning and real-world assignments.',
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

  // Signatory, Official Stamp & MSME Block
  const sy = Math.max(222, Math.min(229, y + 16));
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('For Codex Solutions and Technologies,', L, sy);

  drawBlueHandwrittenSignature(doc, L + 2.5, sy + 14.5);

  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.55);
  doc.line(L, sy + 20.5, L + 52, sy + 20.5);

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.8);
  doc.text(signatoryName.toUpperCase(), L, sy + 25.5);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.text('Founder & Chief Executive Officer', L, sy + 30.0);

  doc.setTextColor(...AMBER_TEXT);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.text('AUTHORIZED SIGNATORY', L, sy + 34.8);

  // Right Side Stamp + Vertical Gold Divider + MSME Emblem
  drawCodexOfferStamp(doc, 126, sy + 20);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.45);
  doc.line(148.5, sy + 7, 148.5, sy + 33);
  drawMsmeLockup(doc, 175, sy + 22);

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
      acc + doc.getTextWidth(item) + (idx < services.length - 1 ? doc.getTextWidth(sep) : 0),
    0
  );
  let sx = (W - totalSvcW) / 2;
  const svcY = 279;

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
  const isCertInput = 'certificateId' in input;
  const certId = isCertInput
    ? input.certificateId
    : certIdOverride || input.completionCertId;
  const studentName = isCertInput ? input.studentName : input.fullName;
  const studentCode = input.studentCode;
  const college = input.college || 'Academic Institution';
  const domain = input.internshipDomain;
  const startDate = formatDateDisplay(
    isCertInput ? input.startDate : input.internshipStartDate
  );
  const endDate = formatDateDisplay(
    isCertInput ? input.endDate : input.internshipEndDate
  );
  const issueDate = formatDateDisplay(isCertInput ? input.issueDate : new Date());
  const signatoryName =
    (isCertInput && input.signatoryName) || CODEX_ENTERPRISE.signatory;
  const signatoryTitle =
    (isCertInput && input.signatoryTitle) || CODEX_ENTERPRISE.signatoryTitle;
  const subtitle =
    (isCertInput && input.certificateSubtitle) ||
    'TECHNOLOGY   |   TRAINING   |   CAREERS';

  const origin =
    isCertInput && input.verificationBaseUrl
      ? input.verificationBaseUrl
      : typeof window !== 'undefined'
      ? window.location.origin
      : `https://${CODEX_ENTERPRISE.website}`;

  const verifyUrl = `${origin}/?verify=${encodeURIComponent(certId)}`;
  let qrDataUrl = '';
  try {
    qrDataUrl = await QRCode.toDataURL(verifyUrl, {
      margin: 1,
      width: 240,
      color: {
        dark: '#0B1F44',
        light: '#FFFFFF',
      },
    });
  } catch {
    qrDataUrl = '';
  }

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const W = 297;
  const H = 210;
  const cx = W / 2;
  const NAVY: [number, number, number] = [11, 31, 68];
  const GOLD: [number, number, number] = [201, 162, 63];
  const GOLD_DARK: [number, number, number] = [155, 116, 33];
  const INK: [number, number, number] = [18, 24, 43];
  const MUTED: [number, number, number] = [84, 94, 112];
  const PALE: [number, number, number] = [240, 244, 252];
  const CREAM: [number, number, number] = [253, 251, 246];

  // Parchment Cream Background
  doc.setFillColor(...CREAM);
  doc.rect(0, 0, W, H, 'F');

  // Subtle corner guilloche rings
  doc.setDrawColor(232, 221, 198);
  doc.setLineWidth(0.15);
  for (let r = 8; r <= 68; r += 4) {
    doc.circle(0, 0, r, 'S');
    doc.circle(W, H, r, 'S');
  }
  doc.setDrawColor(224, 232, 246);
  for (let r = 6; r <= 44; r += 4) {
    doc.circle(W, 0, r, 'S');
    doc.circle(0, H, r, 'S');
  }

  // Navy & Metallic Gold Triple Border
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(2.4);
  doc.rect(6, 6, W - 12, H - 12);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(1.0);
  doc.rect(10, 10, W - 20, H - 20);
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.25);
  doc.rect(13, 13, W - 26, H - 26);

  // Corner Gold Diamonds
  doc.setFillColor(...GOLD);
  [
    [13, 13],
    [W - 13, 13],
    [13, H - 13],
    [W - 13, H - 13],
  ].forEach(([x, y]) => {
    doc.triangle(x - 3, y, x, y - 3, x + 3, y, 'F');
    doc.triangle(x - 3, y, x, y + 3, x + 3, y, 'F');
  });

  // Side Navy Bars
  doc.setFillColor(...NAVY);
  doc.rect(6, 64, 3.2, 82, 'F');
  doc.rect(W - 9.2, 64, 3.2, 82, 'F');

  // Top Header Crest & Brand Lockup
  doc.setFillColor(...NAVY);
  doc.roundedRect(cx - 56, 17, 9, 9, 2, 2, 'F');
  doc.setTextColor(...GOLD);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('C', cx - 51.5, 23.2, { align: 'center' });

  doc.setTextColor(...NAVY);
  doc.setFont('times', 'bold');
  doc.setFontSize(19.5);
  doc.text(CODEX_ENTERPRISE.brand, cx + 6, 23.8, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...GOLD_DARK);
  doc.text(subtitle, cx, 30.5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(...MUTED);
  doc.text(
    `Certificate Division: ${CODEX_ENTERPRISE.legalName}  •  ${CODEX_ENTERPRISE.address}`,
    cx,
    35.5,
    { align: 'center' }
  );

  // Main Certificate Heading
  doc.setTextColor(...NAVY);
  doc.setFont('times', 'bold');
  doc.setFontSize(31);
  doc.text('CERTIFICATE', cx, 53, { align: 'center' });

  doc.setTextColor(...GOLD_DARK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('OF INTERNSHIP COMPLETION', cx, 60.5, { align: 'center' });

  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.45);
  doc.line(cx - 54, 65, cx - 6, 65);
  doc.line(cx + 6, 65, cx + 54, 65);
  doc.setFillColor(...GOLD);
  doc.triangle(cx - 3, 65, cx, 62.6, cx + 3, 65, 'F');
  doc.triangle(cx - 3, 65, cx, 67.4, cx + 3, 65, 'F');

  // Recipient Name
  doc.setTextColor(...MUTED);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.8);
  doc.text('This certificate is proudly awarded to', cx, 75, { align: 'center' });

  doc.setTextColor(...INK);
  doc.setFont('times', 'bolditalic');
  doc.setFontSize(28);
  doc.text(studentName, cx, 90, { align: 'center' });

  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.55);
  doc.line(74, 94.5, W - 74, 94.5);

  // Dynamic Domain-Specific Paragraph
  const domainBody = getCertificateDomainWording(domain);
  doc.setTextColor(...INK);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.2);
  const bodyLines = doc.splitTextToSize(domainBody, 212);
  doc.text(bodyLines, cx, 102.5, { align: 'center', lineHeightFactor: 1.35 });

  // Metadata Strip (Domain, Duration, Institution, Issue Date)
  const metaY = 123;
  doc.setFillColor(...PALE);
  doc.roundedRect(24, metaY - 6, W - 48, 22, 2.5, 2.5, 'F');
  doc.setDrawColor(214, 224, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(24, metaY - 6, W - 48, 22, 2.5, 2.5, 'S');

  const metaCols: Array<[number, string, string]> = [
    [60, 'INTERNSHIP DOMAIN', domain],
    [130, 'DURATION RECORDED', `${startDate} to ${endDate}`],
    [200, 'INSTITUTION', college],
    [253, 'ISSUE DATE', issueDate],
  ];
  metaCols.forEach(([x, label, val]) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...GOLD_DARK);
    doc.text(label, x, metaY - 0.5, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...NAVY);
    doc.text(doc.splitTextToSize(val, 58), x, metaY + 5, { align: 'center' });
  });

  // Enterprise Registration Footnote Band
  doc.setTextColor(...MUTED);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.text(
    `Registered Enterprise: ${CODEX_ENTERPRISE.legalName}  |  Udyam Reg. No.: ${CODEX_ENTERPRISE.udyamNumber}  |  Registered Office: Kanchipuram, Tamil Nadu`,
    cx,
    146,
    { align: 'center' }
  );

  // Bottom Left: QR Verification Code + Certificate ID Details
  if (qrDataUrl) {
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(22, 154, 30, 30, 1.5, 1.5, 'F');
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.4);
    doc.roundedRect(22, 154, 30, 30, 1.5, 1.5, 'S');
    doc.addImage(qrDataUrl, 'PNG', 23.5, 155.5, 27, 27);
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...NAVY);
  doc.text('Certificate ID:', 56, 161);
  doc.setFont('courier', 'bold');
  doc.setTextColor(...INK);
  doc.text(certId, 56, 166.5);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...NAVY);
  doc.text('Student Code:', 56, 173.5);
  doc.setFont('courier', 'normal');
  doc.setTextColor(...MUTED);
  doc.text(studentCode, 56, 178.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.setTextColor(18, 134, 76);
  doc.text('SCAN QR OR VERIFY ONLINE', 22, 190);

  // Bottom Center: Official Stamp & Metallic Gold Seal
  drawGoldSeal(doc, cx - 8, 171);
  drawVectorStamp(doc, cx + 26, 171);

  // Bottom Right: Authorized Digital Signature
  const sx = 244;
  doc.setFont('times', 'bolditalic');
  doc.setFontSize(22);
  doc.setTextColor(...NAVY);
  doc.text('Tharun G.', sx, 171, { align: 'center' });
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.5);
  doc.line(sx - 34, 175, sx + 34, 175);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...INK);
  doc.text(signatoryName, sx, 180.5, { align: 'center' });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...NAVY);
  doc.text(signatoryTitle, sx, 185.5, { align: 'center' });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...GOLD_DARK);
  doc.text(CODEX_ENTERPRISE.brand, sx, 190.2, { align: 'center' });

  const safeName = studentName.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '');
  doc.save(`Codex_Certificate_${safeName || studentCode}_${certId}.pdf`);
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
