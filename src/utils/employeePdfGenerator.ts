import { jsPDF } from 'jspdf';
import {
  buildEmployeeQrUrl,
  generateEmployeeQrDataUrl,
  type EmployeeRecord,
} from './employees';

/**
 * CR80 Standard Vertical ID Card dimensions in millimeters (ISO/IEC 7810 ID-1).
 * 54mm wide × 85.6mm tall — print-ready proportions for PVC badges and lanyards.
 */
export const ID_CARD_WIDTH_MM = 54;
export const ID_CARD_HEIGHT_MM = 85.6;

async function rasterizeImageToDataUrl(
  src: string,
  widthPx: number,
  heightPx: number
): Promise<string | null> {
  if (!src) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = widthPx;
        canvas.height = heightPx;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        const natW = img.naturalWidth || img.width || widthPx;
        const natH = img.naturalHeight || img.height || heightPx;
        const scale = Math.max(widthPx / natW, heightPx / natH);
        const drawW = natW * scale;
        const drawH = natH * scale;
        ctx.drawImage(img, (widthPx - drawW) / 2, (heightPx - drawH) / 2, drawW, drawH);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawMetallicGoldAccentBar(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  const stops = 16;
  const sliceW = w / stops;
  for (let i = 0; i < stops; i++) {
    const t = i / (stops - 1);
    const wave = Math.sin(t * Math.PI);
    const r = Math.round(170 + 75 * wave);
    const g = Math.round(132 + 83 * wave);
    const b = Math.round(42 + 82 * wave);
    doc.setFillColor(r, g, b);
    doc.rect(x + i * sliceW, y, sliceW + 0.15, h, 'F');
  }
}

function drawRoundedGoldRect(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  lineWidth: number
): void {
  doc.setDrawColor(212, 175, 55);
  doc.setLineWidth(lineWidth);
  doc.roundedRect(x, y, w, h, r, r, 'S');
}

function fitFontSize(
  doc: jsPDF,
  text: string,
  maxWidth: number,
  startSize: number,
  minSize: number
): number {
  let size = startSize;
  while (size > minSize) {
    doc.setFontSize(size);
    if (doc.getTextWidth(text) <= maxWidth) return size;
    size -= 0.4;
  }
  return minSize;
}

/**
 * Draws the unique metallic-gold circular Codex Skills & Technologies emblem
 * directly via high-res canvas rasterization so the CR80 PDF matches the digital
 * card emblem crisply without ever exposing personal face photos.
 */
async function renderEmblemPng(employeeId: string, sizePx = 560): Promise<string | null> {
  if (typeof document === 'undefined') return null;
  try {
    const suffixMatch = employeeId.match(/(\d{3})$/);
    const bottomText = suffixMatch
      ? `OFFICIAL ID • ${suffixMatch[1]}`
      : 'VERIFIED PERSONNEL';
    const seedNum = suffixMatch ? Number(suffixMatch[1]) : 0;

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 200 200">
      <defs>
        <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FBF0B7" />
          <stop offset="28%" stop-color="#E5C158" />
          <stop offset="55%" stop-color="#B38728" />
          <stop offset="82%" stop-color="#F5D77A" />
          <stop offset="100%" stop-color="#8E6A1C" />
        </linearGradient>
        <radialGradient id="d" cx="42%" cy="32%" r="72%">
          <stop offset="0%" stop-color="#1D222D" />
          <stop offset="55%" stop-color="#0D1016" />
          <stop offset="100%" stop-color="#050608" />
        </radialGradient>
        <path id="ta" d="M 28,100 A 72,72 0 1,1 172,100" fill="none" />
        <path id="ba" d="M 172,100 A 72,72 0 1,1 28,100" fill="none" />
      </defs>
      <circle cx="100" cy="100" r="97" fill="url(#g)" />
      <circle cx="100" cy="100" r="91" fill="#07090C" />
      <circle cx="100" cy="100" r="86.5" fill="none" stroke="url(#g)" stroke-width="1.2" stroke-opacity="0.7" />
      <g transform="rotate(${seedNum % 10} 100 100)">
        ${Array.from({ length: 36 })
          .map((_, idx) => {
            const angle = idx * 10;
            const isMajor = idx % 3 === 0;
            return `<line x1="100" y1="${isMajor ? 15.5 : 17.5}" x2="100" y2="21" stroke="#E5C158" stroke-opacity="${isMajor ? 0.68 : 0.32}" stroke-width="${isMajor ? 1.3 : 0.8}" transform="rotate(${angle} 100 100)" />`;
          })
          .join('')}
      </g>
      <circle cx="100" cy="100" r="61" fill="url(#d)" />
      <circle cx="100" cy="100" r="59" fill="none" stroke="url(#g)" stroke-width="1.6" />
      <circle cx="100" cy="100" r="53.5" fill="none" stroke="#D4AF37" stroke-width="0.7" stroke-opacity="0.45" stroke-dasharray="2 3" />
      <text fill="#F5D77A" font-size="10.2" font-weight="800" letter-spacing="2.2" font-family="Helvetica, Arial, sans-serif">
        <textPath href="#ta" startOffset="50%" text-anchor="middle">CODEX SKILLS &amp; TECH</textPath>
      </text>
      <text fill="#E5C158" font-size="8.8" font-weight="700" letter-spacing="2.0" font-family="Courier, monospace">
        <textPath href="#ba" startOffset="50%" text-anchor="middle">${bottomText}</textPath>
      </text>
      <polygon points="27,96 31,100 27,104 23,100" fill="#F5D77A" />
      <polygon points="173,96 177,100 173,104 169,100" fill="#F5D77A" />
      <polygon points="100,56 135,76 135,116 100,136 65,116 65,76" fill="#090B0F" fill-opacity="0.75" stroke="url(#g)" stroke-width="1.4" stroke-opacity="0.55" />
      <path d="M121.5 81.5c-4.9-6.6-12.9-10.4-22.4-10.4-17.2 0-29.5 12.6-29.5 30.1s12.3 30.1 29.5 30.1c9.8 0 18-4.1 23-11.2l11.9 9c-7.9 11.2-20.5 17.5-35.5 17.5-26.8 0-45.9-18.9-45.9-45.4s19.1-45.4 45.9-45.4c14.8 0 27.1 6 35 16.7l-12 9z" transform="translate(100 100) scale(0.62) translate(-96 -101)" fill="url(#g)" />
      <text x="100" y="129.5" text-anchor="middle" fill="#FBF0B7" font-size="6.6" font-weight="800" letter-spacing="2.4" font-family="Courier, monospace">CODEX</text>
    </svg>`;

    const dataUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    return await rasterizeImageToDataUrl(dataUri, sizePx, sizePx);
  } catch {
    return null;
  }
}

/**
 * Generates and downloads a print-ready CR80 vertical black-and-metallic-gold
 * PDF Employee ID Card with the unique official Codex company emblem, dynamic
 * text fitting, and high-resolution QR code pointing to production domain.
 */
export async function downloadEmployeeIdCardPdf(
  employee: EmployeeRecord,
  options?: { qrDataUrl?: string }
): Promise<void> {
  const qrUrl = buildEmployeeQrUrl(employee.employeeId);
  const [qrDataUrl, logoPng, emblemPng] = await Promise.all([
    options?.qrDataUrl
      ? Promise.resolve(options.qrDataUrl)
      : generateEmployeeQrDataUrl(employee.employeeId, 900),
    rasterizeImageToDataUrl('/codex-logo.svg', 256, 256),
    renderEmblemPng(employee.employeeId, 560),
  ]);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [ID_CARD_WIDTH_MM, ID_CARD_HEIGHT_MM],
    compress: true,
  });

  doc.setProperties({
    title: `${employee.fullName} — Employee ID Card (${employee.employeeId})`,
    subject: 'Official Corporate Employee Identity Card',
    author: employee.companyName,
  });

  const W = ID_CARD_WIDTH_MM;
  const H = ID_CARD_HEIGHT_MM;

  // Premium obsidian black canvas
  doc.setFillColor(9, 11, 15);
  doc.rect(0, 0, W, H, 'F');

  // Subtle dark slate upper glow band
  doc.setFillColor(16, 20, 27);
  doc.rect(0, 0, W, 30, 'F');

  // Subtle corner diagonal metallic accents
  doc.setFillColor(24, 21, 14);
  doc.triangle(0, 0, 22, 0, 0, 18, 'F');
  doc.triangle(W, H, W - 20, H, W, H - 16, 'F');

  // Outer & inner metallic gold frames
  drawRoundedGoldRect(doc, 1.5, 1.5, W - 3, H - 3, 2.2, 0.45);
  doc.setDrawColor(145, 115, 42);
  doc.setLineWidth(0.18);
  doc.roundedRect(2.4, 2.4, W - 4.8, H - 4.8, 1.6, 1.6, 'S');

  // Top metallic gold crown bar
  drawMetallicGoldAccentBar(doc, 1.5, 1.5, W - 3, 1.9);

  // Lanyard punch indicator
  doc.setFillColor(5, 6, 8);
  doc.setDrawColor(175, 140, 52);
  doc.setLineWidth(0.2);
  doc.roundedRect(W / 2 - 4.5, 4.4, 9, 1.6, 0.8, 0.8, 'FD');

  // Official Company Logo + Name header
  if (logoPng) {
    doc.addImage(logoPng, 'PNG', 5.2, 7.6, 7.4, 7.4);
  } else {
    doc.setFillColor(212, 175, 55);
    doc.roundedRect(5.2, 7.6, 7.4, 7.4, 1.4, 1.4, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(9, 11, 15);
    doc.text('C', 8.9, 12.6, { align: 'center' });
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(255, 255, 255);
  doc.text('CODEX SKILLS', 14.3, 10.6);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.3);
  doc.setTextColor(229, 193, 88);
  doc.text('AND TECHNOLOGIES', 14.3, 13.0);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(3.9);
  doc.setTextColor(170, 176, 186);
  doc.text('OFFICIAL EMPLOYEE IDENTITY', 14.3, 15.1);

  // Thin metallic divider
  drawMetallicGoldAccentBar(doc, 4.8, 17.0, W - 9.6, 0.35);

  // Unique Company Emblem Seal (replaces employee face photo)
  const emblemCx = W / 2;
  const emblemCy = 29.8;
  const emblemR = 11.2;

  if (emblemPng) {
    doc.addImage(
      emblemPng,
      'PNG',
      emblemCx - emblemR,
      emblemCy - emblemR,
      emblemR * 2,
      emblemR * 2
    );
  } else {
    doc.setFillColor(212, 175, 55);
    doc.circle(emblemCx, emblemCy, emblemR, 'F');
    doc.setFillColor(12, 15, 20);
    doc.circle(emblemCx, emblemCy, emblemR - 1.0, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    doc.setTextColor(235, 200, 96);
    doc.text('C', emblemCx, emblemCy + 3.2, { align: 'center' });
  }

  // Active / Inactive status pill overlapping lower edge of emblem
  const isActive = employee.status === 'active';
  const badgeW = isActive ? 14.8 : 17.4;
  const badgeH = 3.5;
  const badgeX = W / 2 - badgeW / 2;
  const badgeY = emblemCy + emblemR - 2.0;
  doc.setFillColor(isActive ? 16 : 127, isActive ? 110 : 29, isActive ? 68 : 29);
  doc.setDrawColor(isActive ? 74 : 248, isActive ? 222 : 113, isActive ? 128 : 113);
  doc.setLineWidth(0.22);
  doc.roundedRect(badgeX, badgeY, badgeW, badgeH, 1.75, 1.75, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(4.2);
  doc.setTextColor(255, 255, 255);
  doc.text(isActive ? 'ACTIVE' : 'INACTIVE', W / 2, badgeY + 2.45, {
    align: 'center',
  });

  // Employee Full Name (dynamic fit for long names)
  const nameUpper = employee.fullName.toUpperCase();
  const maxTextW = W - 8.8;
  doc.setFont('helvetica', 'bold');
  const nameSize = fitFontSize(doc, nameUpper, maxTextW, 9.6, 5.8);
  doc.setFontSize(nameSize);
  doc.setTextColor(255, 255, 255);
  const nameLines = doc.splitTextToSize(nameUpper, maxTextW).slice(0, 2) as string[];
  const nameStartY = 46.2;
  doc.text(nameLines, W / 2, nameStartY, { align: 'center' });

  // Designation (dynamic fit / wrap)
  const desigY = nameLines.length > 1 ? 51.4 : 49.4;
  doc.setFont('helvetica', 'bold');
  const desigUpper = employee.designation.toUpperCase();
  const desigSize = fitFontSize(doc, desigUpper, maxTextW, 5.1, 3.8);
  doc.setFontSize(desigSize);
  doc.setTextColor(235, 199, 95);
  const desigLines = doc.splitTextToSize(desigUpper, maxTextW).slice(0, 2) as string[];
  doc.text(desigLines, W / 2, desigY, { align: 'center' });

  // Thin info panel for ID, Age & Type
  const infoTopY = desigY + (desigLines.length > 1 ? 4.4 : 2.8);
  doc.setFillColor(17, 21, 28);
  doc.setDrawColor(168, 134, 48);
  doc.setLineWidth(0.2);
  doc.roundedRect(4.8, infoTopY, W - 9.6, 9.2, 1.3, 1.3, 'FD');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(3.7);
  doc.setTextColor(175, 182, 192);
  doc.text('EMPLOYEE ID', W / 2, infoTopY + 2.5, { align: 'center' });

  doc.setFont('courier', 'bold');
  doc.setFontSize(6.6);
  doc.setTextColor(246, 216, 122);
  doc.text(employee.employeeId, W / 2, infoTopY + 5.4, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(3.9);
  doc.setTextColor(208, 214, 224);
  doc.text(
    `AGE: ${employee.age}   |   TYPE: ${employee.employeeType.toUpperCase()}`,
    W / 2,
    infoTopY + 7.9,
    { align: 'center' }
  );

  // Embedded high-resolution QR code card
  const qrBoxSize = 16.0;
  const qrBoxX = W / 2 - qrBoxSize / 2;
  const qrBoxY = infoTopY + 10.6;
  const safeQrY = Math.min(qrBoxY, H - 22.8);

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(212, 175, 55);
  doc.setLineWidth(0.32);
  doc.roundedRect(qrBoxX - 0.9, safeQrY - 0.9, qrBoxSize + 1.8, qrBoxSize + 1.8, 1.2, 1.2, 'FD');
  doc.addImage(qrDataUrl, 'PNG', qrBoxX, safeQrY, qrBoxSize, qrBoxSize);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(3.6);
  doc.setTextColor(229, 193, 88);
  doc.text('SCAN TO VERIFY AUTHENTICITY', W / 2, safeQrY + qrBoxSize + 2.8, {
    align: 'center',
  });

  // Bottom bar
  drawMetallicGoldAccentBar(doc, 1.5, H - 4.1, W - 3, 2.6);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(3.5);
  doc.setTextColor(12, 14, 18);
  doc.text(qrUrl.replace('https://', ''), W / 2, H - 2.45, {
    align: 'center',
  });

  const safeFileName = employee.fullName
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  doc.save(`${employee.employeeId}_${safeFileName || 'employee'}_ID_Card.pdf`);
}
