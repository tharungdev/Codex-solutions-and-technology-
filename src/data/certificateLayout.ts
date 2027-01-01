/**
 * Single source of truth for the A4 Landscape Internship Certificate coordinate system.
 * Fixed internal canvas: 1123 x 794 px (exact A4 landscape 297mm x 210mm ratio at 96 DPI).
 *
 * Shared identically by:
 * - CertificatePreview.tsx (scales the entire 1123x794 canvas uniformly via CSS transform)
 * - downloadCompletionCertificatePdf (maps 1123x794 directly to unscaled 297mm x 210mm)
 * - downloadCompletionCertificatePng (renders 1123x794 at high-res print scale)
 */

export const CERT_CANVAS_W = 1123;
export const CERT_CANVAS_H = 794;
export const CERT_PAGE_W_MM = 297;
export const CERT_PAGE_H_MM = 210;

export const CERT_CENTER_X = 562;

// Right footer signatory vertical axis (signature, gold line, founder name & title share exact center)
const SIG_CENTER_X = 801.4;
const SIG_WIDTH = 192.8;
const SIG_HEIGHT = 64.4;
const SIG_LINE_WIDTH = 195.8;

export const CERT_LAYOUT = {
  company: {
    top: 165.6,
    height: 30,
    centerY: 180.6,
    left: 120.5,
    width: 882.7,
    fontSizePx: 21.1,
    fontSizePt: 15.6,
    letterSpacingPx: 3.38,
    charSpaceMm: 0.88,
    ruleWidth: 99.4,
    ruleGap: 21.1,
    ruleThickness: 1.5,
  },
  title: {
    top: 199,
    height: 75,
    centerY: 236.5,
    fontSizePx: 72.3,
    fontSizePt: 55,
    letterSpacingPx: 8.68,
    charSpaceMm: 2.6,
  },
  subtitle: {
    top: 274,
    height: 29,
    centerY: 288.5,
    left: 120.5,
    width: 882.7,
    fontSizePx: 21.8,
    fontSizePt: 16.2,
    letterSpacingPx: 3.27,
    charSpaceMm: 0.82,
    ruleWidth: 99.4,
    ruleGap: 21.1,
    ruleThickness: 1.5,
  },
  presentedTo: {
    top: 313,
    height: 30,
    centerY: 328,
    fontSizePx: 23.3,
    fontSizePt: 17.5,
    letterSpacingPx: 0.7,
  },
  studentName: {
    boxLeft: 125,
    boxTop: 346,
    boxWidth: 874,
    boxHeight: 62,
    centerY: 377,
    maxTextWidth: 858,
    minFontPx: 16.5,
    minFontPt: 12,
    paddingX: 9,
  },
  diamondRule: {
    left: 147.6,
    right: 976.1,
    top: 413,
    width: 828.5,
    height: 12,
    centerY: 419,
    thickness: 1.66,
    diamondSize: 8.3,
    diamondGap: 15,
  },
  description: {
    // Fixed 900px internal text area, horizontally centered inside the ~1002px golden inner frame
    left: CERT_CENTER_X - 450,
    width: 900,
    top: 429,
    height: 76,
    centerY: 467,
    maxHeightPx: 80,
    lineHeightRatio: 1.4,
    minFontPx: 14.4,
    minFontPt: 10.8,
    maxLines: 3,
  },
  datesPill: {
    top: 515,
    height: 29,
    centerY: 529.5,
    maxWidth: 919,
    maxInnerTextWidth: 888,
    fontSizePx: 12.4,
    fontSizePt: 9.4,
    minFontPx: 9.8,
    minFontPt: 7.4,
    letterSpacingPx: 0.62,
    paddingX: 21,
    gapPx: 12,
    dotSizePx: 13.5,
    borderWidth: 1.36,
    pillHeightPx: 27.1,
    pillHeightMm: 7.6,
  },
  qr: {
    left: 104,
    top: 583,
    size: 94.5, // exact 25.0mm x 25.0mm on A4 landscape
    borderWidth: 1.5,
    padPx: 3.5,
    dividerX: 211,
    dividerTop: 588.5,
    dividerBottom: 671.3,
    dividerWidth: 1.5,
    credLeft: 223,
    credWidth: 211,
    badgeTop: 589,
    badgeSizePx: 11.3,
    labelSizePx: 10.2,
    captionSizePx: 9.4,
    certIdLabelY: 609,
    certIdValueY: 622,
    internIdLabelY: 639,
    internIdValueY: 652,
    captionY: 669,
  },
  medal: {
    size: 134, // ~35.4mm diameter
    left: Math.round(CERT_CENTER_X - 67),
    top: 563,
  },
  signatory: {
    centerX: SIG_CENTER_X,
    sigWidth: SIG_WIDTH,
    sigHeight: SIG_HEIGHT,
    sigBottomY: 636.7,
    lineY: 638.2,
    lineWidth: SIG_LINE_WIDTH,
    lineThickness: 1.66,
    nameTop: 646,
    nameCenterY: 656.5,
    nameFontPx: 20.7,
    nameFontPt: 15.5,
    nameLetterSpacingPx: 2.07,
    nameCharSpaceMm: 0.72,
    titleTop: 672,
    titleCenterY: 680,
    titleFontPx: 13.5,
    titleFontPt: 9.8,
    titleLetterSpacingPx: 2.16,
    titleCharSpaceMm: 0.65,
    textBoxExtraWidth: 18,
  },
  seal: {
    size: 94.5, // exact 25.0mm diameter on A4 landscape
    left: 915.75,
    top: 574.75,
    centerX: 963,
    centerY: 622,
    diameterMm: 25.0,
  },
} as const;

export function formatUpperStudentName(raw: string): string {
  const cleaned = (raw || '').trim().replace(/\s+/g, ' ');
  return (cleaned || 'STUDENT NAME').toUpperCase();
}

/**
 * Target 32-38 pt (49.7px on 1123px canvas) for short/normal names,
 * dynamically stepped down for longer names so surnames & initials never truncate.
 */
export function getBaseUpperNameFontPx(name: string): number {
  const len = name.length;
  if (len <= 16) return 49.7; // ~37.3 pt
  if (len <= 22) return 45.2; // ~33.9 pt
  if (len <= 28) return 40.7; // ~30.5 pt
  if (len <= 34) return 34.6; // ~26 pt
  if (len <= 42) return 30.1; // ~22.6 pt
  if (len <= 52) return 25.6; // ~19.2 pt
  return 21.1; // ~15.8 pt
}

export function getNameLetterSpacingPx(name: string): number {
  return name.length > 32 ? 1.1 : 2.8;
}

/**
 * Target 13-14.5 pt (17.2-18.8 px on 1123px canvas) comfortable reading size.
 */
export function getDescBaseFontPx(fullLength: number): number {
  if (fullLength <= 155) return 18.8; // ~14.1 pt
  if (fullLength <= 195) return 17.9; // ~13.4 pt
  return 17.2; // ~12.9 pt
}

/**
 * Auto-fits long certificate/internship IDs cleanly without truncation.
 */
export function getCredentialIdFontPx(value: string): number {
  const len = value.length;
  if (len <= 18) return 12.4; // ~9.3 pt
  if (len <= 22) return 10.9; // ~8.2 pt
  if (len <= 26) return 9.8; // ~7.3 pt
  return 8.6; // ~6.5 pt
}
