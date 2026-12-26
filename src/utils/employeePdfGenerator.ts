import { jsPDF } from 'jspdf';
import {
  buildEmployeeQrUrl,
  generateEmployeeQrDataUrl,
  getEmployeePhotoDataUrl,
  type EmployeeRecord,
} from './employees';

/**
 * CR80 Standard Vertical ID Card dimensions in millimeters (ISO/IEC 7810 ID-1).
 * 54mm wide × 85.6mm tall — print-ready proportions for PVC badges and lanyards.
 */
export const ID_CARD_WIDTH_MM = 54;
export const ID_CARD_HEIGHT_MM = 85.6;

function safeInitials(name: string): string {
  const parts = name
    .replace(/\./g, ' ')
    .split(/\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return 'CS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

async function rasterizeImageToDataUrl(
  src: string,
  widthPx: number,
  heightPx: number,
  isCircular = false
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
        if (isCircular) {
          ctx.beginPath();
          ctx.arc(widthPx / 2, heightPx / 2, Math.min(widthPx, heightPx) / 2, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
        }
        const natW = img.naturalWidth || img.width || widthPx;
        const natH = img.naturalHeight || img.height || heightPx;
        const scale = Math.max(widthPx / natW, heightPx / natH);
        const drawW = natW * scale;
        const drawH = natH * scale;
        const dx = (widthPx - drawW) / 2;
        const dy = isCircular ? (heightPx - drawH) * 0.25 : (heightPx - drawH) / 2;
        ctx.drawImage(img, dx, dy, drawW, drawH);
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
 * Generates and downloads a print-ready CR80 vertical black-and-metallic-gold
 * PDF Employee ID Card with official logo, aligned employee photo, dynamic
 * text fitting, and high-resolution QR code pointing to production domain.
 */
export async function downloadEmployeeIdCardPdf(
  employee: EmployeeRecord,
  options?: { photoSrc?: string; qrDataUrl?: string }
): Promise<void> {
  const qrUrl = buildEmployeeQrUrl(employee.employeeId);
  const qrDataUrl =
    options?.qrDataUrl || (await generateEmployeeQrDataUrl(employee.employeeId, 900));
  const rawPhoto =
    options?.photoSrc !== undefined
      ? options.photoSrc
      : await getEmployeePhotoDataUrl(employee);

  const [logoPng, photoPng] = await Promise.all([
    rasterizeImageToDataUrl('/codex-logo.svg', 256, 256, false),
    rawPhoto ? rasterizeImageToDataUrl(rawPhoto, 480, 480, true) : Promise.resolve(null),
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
  const brandLine1 = 'CODEX SKILLS';
  doc.setFontSize(7.6);
  doc.setTextColor(255, 255, 255);
  doc.text(brandLine1, 14.3, 10.6);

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

  // Employee Photo circular double-gold frame
  const photoCx = W / 2;
  const photoCy = 29.8;
  const photoR = 10.4;

  // Outer glow ring
  doc.setFillColor(212, 175, 55);
  doc.circle(photoCx, photoCy, photoR + 0.9, 'F');
  doc.setFillColor(12, 15, 20);
  doc.circle(photoCx, photoCy, photoR + 0.35, 'F');

  if (photoPng) {
    doc.addImage(
      photoPng,
      'PNG',
      photoCx - photoR,
      photoCy - photoR,
      photoR * 2,
      photoR * 2
    );
  } else {
    doc.setFillColor(24, 28, 36);
    doc.circle(photoCx, photoCy, photoR, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    doc.setTextColor(235, 200, 96);
    doc.text(safeInitials(employee.fullName), photoCx, photoCy + 2.0, {
      align: 'center',
    });
  }

  // Active / Inactive status pill overlapping lower edge of photo ring
  const isActive = employee.status === 'active';
  const badgeW = isActive ? 14.8 : 17.4;
  const badgeH = 3.5;
  const badgeX = W / 2 - badgeW / 2;
  const badgeY = photoCy + photoR - 1.5;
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
  const nameStartY = 45.6;
  doc.text(nameLines, W / 2, nameStartY, { align: 'center' });

  // Designation (dynamic fit / wrap)
  const desigY = nameLines.length > 1 ? 51.0 : 49.0;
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
  const qrBoxSize = 16.4;
  const qrBoxX = W / 2 - qrBoxSize / 2;
  const qrBoxY = infoTopY + 10.6;
  const safeQrY = Math.min(qrBoxY, H - 23.0);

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
  doc.text(
    qrUrl.replace('https://', ''),
    W / 2,
    H - 2.45,
    { align: 'center' }
  );

  const safeFileName = employee.fullName
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  doc.save(`${employee.employeeId}_${safeFileName || 'employee'}_ID_Card.pdf`);
}
