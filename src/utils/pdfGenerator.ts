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

  const formattedCertId = (certId || 'CDX/CERT/2026/000001')
    .replace(/^CDX[_-]CERT[_-]/i, 'CDX/CERT/')
    .replace(/_/g, '/');

  const origin =
    isCertInput && input.verificationBaseUrl
      ? input.verificationBaseUrl
      : typeof window !== 'undefined'
      ? window.location.origin
      : `https://${CODEX_ENTERPRISE.website}`;

  const verifyUrl = `${origin}/verify-certificate?id=${encodeURIComponent(formattedCertId)}`;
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
  const BURGUNDY: [number, number, number] = [154, 20, 74]; // #9A144A
  const BURGUNDY_DARK: [number, number, number] = [139, 21, 56]; // #8B1538
  const GOLD: [number, number, number] = [201, 162, 63]; // #C9A23F
  const GOLD_DARK: [number, number, number] = [155, 116, 33];
  const INK: [number, number, number] = [15, 23, 42];
  const MUTED: [number, number, number] = [100, 116, 139];

  // Clean White Background
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, W, H, 'F');

  // Top-Right Corner Modern Burgundy & Gold Geometric Accents
  doc.setFillColor(...BURGUNDY);
  doc.triangle(252, 0, 297, 0, 297, 45, 'F');
  doc.setFillColor(...GOLD);
  doc.triangle(247, 0, 252, 0, 297, 45, 'F');
  doc.triangle(297, 45, 297, 50, 247, 0, 'F');
  doc.setFillColor(255, 255, 255);
  doc.triangle(264, 0, 297, 0, 297, 33, 'F');
  doc.setFillColor(...BURGUNDY_DARK);
  doc.triangle(276, 0, 297, 0, 297, 21, 'F');

  // Bottom-Left Corner Modern Burgundy & Gold Geometric Accents
  doc.setFillColor(...BURGUNDY);
  doc.triangle(0, 165, 0, 210, 45, 210, 'F');
  doc.setFillColor(...GOLD);
  doc.triangle(0, 165, 0, 160, 50, 210, 'F');
  doc.triangle(0, 165, 50, 210, 45, 210, 'F');
  doc.setFillColor(255, 255, 255);
  doc.triangle(0, 177, 0, 210, 33, 210, 'F');
  doc.setFillColor(...BURGUNDY_DARK);
  doc.triangle(0, 189, 0, 210, 21, 210, 'F');

  // Thin Double-Line Gold Border
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.65);
  doc.rect(8, 8, W - 16, H - 16);
  doc.setLineWidth(0.25);
  doc.rect(10.5, 10.5, W - 21, H - 21);

  // Top-Left: Company Logo and Branding
  doc.setFillColor(...NAVY);
  doc.roundedRect(17, 15, 11, 11, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('C', 22.5, 22.8, { align: 'center' });

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('CODEX', 31, 21.5);

  doc.setTextColor(...BURGUNDY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.text('SOLUTIONS AND TECHNOLOGIES', 31, 25.8);

  doc.setTextColor(...MUTED);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.2);
  doc.text('TECHNOLOGY • TRAINING • CAREERS', 31, 29.5);

  // Top-Right: MSME & Udyam Authorized Lockup
  drawMsmeLockup(doc, 262, 22);

  // Large Centered Heading: CERTIFICATE
  doc.setTextColor(...BURGUNDY);
  doc.setFont('times', 'bold');
  doc.setFontSize(33);
  doc.text('CERTIFICATE', cx, 48, { align: 'center' });

  // Subtitle: OF INTERNSHIP COMPLETION
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.8);
  doc.text('OF INTERNSHIP COMPLETION', cx, 55, { align: 'center' });

  // Gold Divider Under Subtitle
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.4);
  doc.line(cx - 32, 58.5, cx + 32, 58.5);

  // Recipient Intro Line
  doc.setTextColor(...MUTED);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.2);
  doc.text('This certificate is proudly awarded to', cx, 68, { align: 'center' });

  // Student Full Name in Large Elegant Serif Typography
  doc.setTextColor(...NAVY);
  doc.setFont('times', 'bold');
  doc.setFontSize(26);
  doc.text(studentName.toUpperCase(), cx, 80, { align: 'center' });

  // Underline under Student Name
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.45);
  doc.line(cx - 50, 83.5, cx + 50, 83.5);

  // Certificate Description Paragraphs (Exact requested wording)
  doc.setTextColor(...INK);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.8);

  const para1 = `for successfully completing the 1-Month ${domain} Internship at Codex Solutions and Technologies from ${startDate} to ${endDate}.`;
  const para2 = 'During this internship, the candidate successfully completed the assigned tasks and demonstrated dedication, technical knowledge, practical skills and a commitment to learning.';
  const para3 = `We congratulate ${studentName} on this achievement and wish them continued success in their professional journey.`;

  const lines1 = doc.splitTextToSize(para1, 218);
  doc.text(lines1, cx, 91.5, { align: 'center', lineHeightFactor: 1.35 });

  const lines2 = doc.splitTextToSize(para2, 218);
  doc.text(lines2, cx, 100.5, { align: 'center', lineHeightFactor: 1.35 });

  const lines3 = doc.splitTextToSize(para3, 218);
  doc.text(lines3, cx, 109.5, { align: 'center', lineHeightFactor: 1.35 });

  // College & Student Registration Metadata Strip
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Registered Institution: ${college}   •   Student Code: ${studentCode}`,
    cx,
    120,
    { align: 'center' }
  );

  // Bottom Section:
  // 1. Authorized Digital Signature (Tharun G, Founder & CEO)
  const sigX = 50;
  drawBlueHandwrittenSignature(doc, sigX - 22, 141);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.45);
  doc.line(sigX - 26, 149, sigX + 26, 149);

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(signatoryName.toUpperCase(), sigX, 154, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...MUTED);
  doc.text(signatoryTitle, sigX, 158.5, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(...GOLD_DARK);
  doc.text('AUTHORIZED SIGNATORY', sigX, 163, { align: 'center' });

  // 2. Issue Date & Certificate ID Details
  const detX = 94;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(...NAVY);
  doc.text('Date of issue :', detX, 143);
  doc.setFont('helvetica', 'normal');
  doc.text(issueDate, detX + 22, 143);

  doc.setFont('helvetica', 'bold');
  doc.text('Certificate ID :', detX, 149);
  doc.setFont('courier', 'bold');
  doc.setTextColor(...BURGUNDY);
  doc.text(formattedCertId, detX + 22, 149);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...NAVY);
  doc.text('Enterprise :', detX, 155);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...MUTED);
  doc.text('CODEX SKILLS & TECHNOLOGIES', detX + 22, 155);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...NAVY);
  doc.text('Udyam Reg. :', detX, 161);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...MUTED);
  doc.text(CODEX_ENTERPRISE.udyamNumber, detX + 22, 161);

  // 3. Functional QR Code (links to /verify-certificate?id=...)
  if (qrDataUrl) {
    const qrX = 176;
    const qrY = 136;
    doc.setFillColor(255, 255, 255);
    doc.rect(qrX - 1, qrY - 1, 26, 26, 'F');
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.35);
    doc.rect(qrX - 1, qrY - 1, 26, 26, 'S');
    doc.addImage(qrDataUrl, 'PNG', qrX, qrY, 24, 24);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(...NAVY);
    doc.text('SCAN TO VERIFY', qrX + 12, qrY + 28.5, { align: 'center' });
  }

  // 4. Official Company Stamp and Gold Seal
  drawVectorStamp(doc, 224, 149);
  drawGoldSeal(doc, 258, 149);

  // 5. Very Bottom Office & Online Verification Footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `CODEX SOLUTIONS AND TECHNOLOGIES • Registered Office: ${CODEX_ENTERPRISE.address} • Public Verification: ${origin}/verify-certificate?id=${formattedCertId}`,
    cx,
    196,
    { align: 'center' }
  );

  const safeName = studentName.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '');
  const fileCertId = formattedCertId.replace(/\//g, '_');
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
