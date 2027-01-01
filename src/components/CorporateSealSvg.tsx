import { useId } from 'react';

/**
 * Reusable scalable vector SVG generator for the official
 * CODEX SKILLS & TECHNOLOGIES corporate circular stamp.
 * Royal navy-blue (#102A56), transparent background, perfect 1:1 aspect ratio.
 */

export const CORPORATE_SEAL_COLOR = '#102A56';

export interface SealPoint {
  x: number;
  y: number;
}

export interface SealLaurelGeometry {
  stems: Array<{ p0: SealPoint; ctrl: SealPoint; p1: SealPoint; svgPath: string }>;
  leaves: Array<{
    p0: SealPoint;
    cLeft: SealPoint;
    tip: SealPoint;
    cRight: SealPoint;
    svgPath: string;
  }>;
}

export function buildFivePointStarPoints(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
): SealPoint[] {
  const pts: SealPoint[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push({
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    });
  }
  return pts;
}

function pointsToSvgPath(pts: SealPoint[]): string {
  return `M ${pts.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' L ')} Z`;
}

function buildLaurelLeaf(
  cx: number,
  cy: number,
  length: number,
  width: number,
  angleDeg: number
) {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const pt = (lx: number, ly: number): SealPoint => ({
    x: cx + lx * cos - ly * sin,
    y: cy + lx * sin + ly * cos,
  });
  const p0 = pt(0, 0);
  const cLeft = pt(length * 0.42, -width);
  const tip = pt(length, 0);
  const cRight = pt(length * 0.42, width);
  const svgPath = [
    `M ${p0.x.toFixed(2)},${p0.y.toFixed(2)}`,
    `Q ${cLeft.x.toFixed(2)},${cLeft.y.toFixed(2)} ${tip.x.toFixed(2)},${tip.y.toFixed(2)}`,
    `Q ${cRight.x.toFixed(2)},${cRight.y.toFixed(2)} ${p0.x.toFixed(2)},${p0.y.toFixed(2)}`,
    'Z',
  ].join(' ');
  return { p0, cLeft, tip, cRight, svgPath };
}

function buildSymmetricalLaurelGeometry(): SealLaurelGeometry {
  const stems: SealLaurelGeometry['stems'] = [];
  const leaves: SealLaurelGeometry['leaves'] = [];
  const cx = 120;
  const cy = 110;

  for (const side of [-1, 1] as const) {
    // Graceful curving stem kept cleanly inside inner circle (r <= 58px vs r=64.5 border)
    const p0: SealPoint = { x: cx + side * 9, y: cy + 23 };
    const ctrl: SealPoint = { x: cx + side * 46, y: cy + 14 };
    const p1: SealPoint = { x: cx + side * 37, y: cy - 26 };
    stems.push({
      p0,
      ctrl,
      p1,
      svgPath: `M ${p0.x.toFixed(2)},${p0.y.toFixed(2)} Q ${ctrl.x.toFixed(2)},${ctrl.y.toFixed(2)} ${p1.x.toFixed(2)},${p1.y.toFixed(2)}`,
    });

    // 5 balanced pairs of sculpted laurel leaves curving up around the </> emblem
    const nodes: Array<{
      x: number;
      y: number;
      outAngle: number;
      inAngle: number;
      len: number;
      wid: number;
    }> = [
      { x: 20, y: 17, outAngle: 156, inAngle: 112, len: 9.8, wid: 3.5 },
      { x: 29, y: 10, outAngle: 140, inAngle: 94, len: 10.6, wid: 3.7 },
      { x: 35, y: 0, outAngle: 122, inAngle: 76, len: 10.8, wid: 3.7 },
      { x: 38, y: -10, outAngle: 104, inAngle: 58, len: 10.0, wid: 3.4 },
      { x: 37, y: -20, outAngle: 88, inAngle: 46, len: 9.0, wid: 3.1 },
    ];

    for (const n of nodes) {
      const px = cx + side * n.x;
      const py = cy + n.y;
      const outDeg = side === -1 ? -n.outAngle : -(180 - n.outAngle);
      const inDeg = side === -1 ? -n.inAngle : -(180 - n.inAngle);
      leaves.push(buildLaurelLeaf(px, py, n.len, n.wid, outDeg));
      leaves.push(buildLaurelLeaf(px, py, n.len * 0.88, n.wid * 0.9, inDeg));
    }

    // Terminal apex leaf at top of each laurel branch
    const tipDeg = side === -1 ? -58 : -122;
    leaves.push(buildLaurelLeaf(p1.x, p1.y, 8.2, 2.4, tipDeg));
  }

  return { stems, leaves };
}

export const CORPORATE_SEAL_LEFT_STAR_POINTS = buildFivePointStarPoints(33.5, 120, 6.8, 2.9);
export const CORPORATE_SEAL_RIGHT_STAR_POINTS = buildFivePointStarPoints(206.5, 120, 6.8, 2.9);
const LEFT_STAR_PATH = pointsToSvgPath(CORPORATE_SEAL_LEFT_STAR_POINTS);
const RIGHT_STAR_PATH = pointsToSvgPath(CORPORATE_SEAL_RIGHT_STAR_POINTS);
export const CORPORATE_SEAL_LAUREL = buildSymmetricalLaurelGeometry();

export function buildCorporateSealSvgString(idPrefix = 'codexCorpSeal'): string {
  const topArcId = `${idPrefix}_topArc`;
  const botArcId = `${idPrefix}_botArc`;

  const stemMarkup = CORPORATE_SEAL_LAUREL.stems
    .map(
      (s) =>
        `<path d="${s.svgPath}" fill="none" stroke="${CORPORATE_SEAL_COLOR}" stroke-width="2" stroke-linecap="round"/>`
    )
    .join('');
  const leafMarkup = CORPORATE_SEAL_LAUREL.leaves
    .map((l) => `<path d="${l.svgPath}" fill="${CORPORATE_SEAL_COLOR}"/>`)
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240" preserveAspectRatio="xMidYMid meet">
  <defs>
    <path id="${topArcId}" d="M 38.5,120 A 81.5,81.5 0 1,1 201.5,120"/>
    <path id="${botArcId}" d="M 29.5,120 A 90.5,90.5 0 0,0 210.5,120"/>
  </defs>

  <!-- Bold double-ring outer border -->
  <circle cx="120" cy="120" r="112" fill="none" stroke="${CORPORATE_SEAL_COLOR}" stroke-width="6.4"/>
  <circle cx="120" cy="120" r="102.5" fill="none" stroke="${CORPORATE_SEAL_COLOR}" stroke-width="2.6"/>

  <!-- Fine inner circular border -->
  <circle cx="120" cy="120" r="70" fill="none" stroke="${CORPORATE_SEAL_COLOR}" stroke-width="2.3"/>
  <circle cx="120" cy="120" r="64.5" fill="none" stroke="${CORPORATE_SEAL_COLOR}" stroke-width="1"/>

  <!-- Top curved text: CODEX SKILLS & TECHNOLOGIES -->
  <text fill="${CORPORATE_SEAL_COLOR}" font-family="'DM Sans', 'Helvetica Neue', Arial, sans-serif" font-size="11.8" font-weight="800" letter-spacing="1.05">
    <textPath href="#${topArcId}" startOffset="50%" text-anchor="middle">CODEX SKILLS &amp; TECHNOLOGIES</textPath>
  </text>

  <!-- Bottom curved text (upright left-to-right): KANCHIPURAM • INDIA -->
  <text fill="${CORPORATE_SEAL_COLOR}" font-family="'DM Sans', 'Helvetica Neue', Arial, sans-serif" font-size="11.8" font-weight="800" letter-spacing="1.85">
    <textPath href="#${botArcId}" startOffset="50%" text-anchor="middle">KANCHIPURAM &#8226; INDIA</textPath>
  </text>

  <!-- Symmetrical 5-point divider stars -->
  <path d="${LEFT_STAR_PATH}" fill="${CORPORATE_SEAL_COLOR}"/>
  <path d="${RIGHT_STAR_PATH}" fill="${CORPORATE_SEAL_COLOR}"/>

  <!-- Symmetrical laurel branches -->
  ${stemMarkup}
  ${leafMarkup}

  <!-- Bold custom </> programming symbol -->
  <g fill="none" stroke="${CORPORATE_SEAL_COLOR}" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="108,91 94,103 108,115"/>
    <line x1="124.5" y1="85" x2="115.5" y2="121"/>
    <polyline points="132,91 146,103 132,115"/>
  </g>

  <!-- Bold uppercase CODEX center lettering -->
  <text x="120" y="155" text-anchor="middle" fill="${CORPORATE_SEAL_COLOR}" font-family="'DM Sans', 'Helvetica Neue', Arial, sans-serif" font-size="21" font-weight="800" letter-spacing="3.2">CODEX</text>
</svg>`;
}

export interface CorporateSealSvgProps {
  className?: string;
  style?: React.CSSProperties;
  idPrefix?: string;
}

export function CorporateSealSvg({
  className = '',
  style,
  idPrefix,
}: CorporateSealSvgProps) {
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const prefix = idPrefix || `codexCorpSeal_${reactId}`;
  const topArcId = `${prefix}_topArc`;
  const botArcId = `${prefix}_botArc`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 240 240"
      preserveAspectRatio="xMidYMid meet"
      className={className}
      style={{ aspectRatio: '1 / 1', ...style }}
      role="img"
      aria-label="Codex Skills & Technologies Official Corporate Seal"
    >
      <defs>
        <path id={topArcId} d="M 38.5,120 A 81.5,81.5 0 1,1 201.5,120" />
        <path id={botArcId} d="M 29.5,120 A 90.5,90.5 0 0,0 210.5,120" />
      </defs>

      {/* Bold double-ring outer border */}
      <circle
        cx="120"
        cy="120"
        r="112"
        fill="none"
        stroke={CORPORATE_SEAL_COLOR}
        strokeWidth="6.4"
      />
      <circle
        cx="120"
        cy="120"
        r="102.5"
        fill="none"
        stroke={CORPORATE_SEAL_COLOR}
        strokeWidth="2.6"
      />

      {/* Fine inner circular border */}
      <circle
        cx="120"
        cy="120"
        r="70"
        fill="none"
        stroke={CORPORATE_SEAL_COLOR}
        strokeWidth="2.3"
      />
      <circle
        cx="120"
        cy="120"
        r="64.5"
        fill="none"
        stroke={CORPORATE_SEAL_COLOR}
        strokeWidth="1"
      />

      {/* Top curved text: CODEX SKILLS & TECHNOLOGIES */}
      <text
        fill={CORPORATE_SEAL_COLOR}
        fontFamily="'DM Sans', 'Helvetica Neue', Arial, sans-serif"
        fontSize="11.8"
        fontWeight="800"
        letterSpacing="1.05"
      >
        <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
          CODEX SKILLS &amp; TECHNOLOGIES
        </textPath>
      </text>

      {/* Bottom curved text (upright left-to-right): KANCHIPURAM • INDIA */}
      <text
        fill={CORPORATE_SEAL_COLOR}
        fontFamily="'DM Sans', 'Helvetica Neue', Arial, sans-serif"
        fontSize="11.8"
        fontWeight="800"
        letterSpacing="1.85"
      >
        <textPath href={`#${botArcId}`} startOffset="50%" textAnchor="middle">
          KANCHIPURAM • INDIA
        </textPath>
      </text>

      {/* Symmetrical 5-point divider stars */}
      <path d={LEFT_STAR_PATH} fill={CORPORATE_SEAL_COLOR} />
      <path d={RIGHT_STAR_PATH} fill={CORPORATE_SEAL_COLOR} />

      {/* Symmetrical laurel branches */}
      {CORPORATE_SEAL_LAUREL.stems.map((s, i) => (
        <path
          key={`stem-${i}`}
          d={s.svgPath}
          fill="none"
          stroke={CORPORATE_SEAL_COLOR}
          strokeWidth="2"
          strokeLinecap="round"
        />
      ))}
      {CORPORATE_SEAL_LAUREL.leaves.map((l, i) => (
        <path key={`leaf-${i}`} d={l.svgPath} fill={CORPORATE_SEAL_COLOR} />
      ))}

      {/* Bold custom </> programming symbol */}
      <g
        fill="none"
        stroke={CORPORATE_SEAL_COLOR}
        strokeWidth="5.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <polyline points="108,91 94,103 108,115" />
        <line x1="124.5" y1="85" x2="115.5" y2="121" />
        <polyline points="132,91 146,103 132,115" />
      </g>

      {/* Bold uppercase CODEX center lettering */}
      <text
        x="120"
        y="155"
        textAnchor="middle"
        fill={CORPORATE_SEAL_COLOR}
        fontFamily="'DM Sans', 'Helvetica Neue', Arial, sans-serif"
        fontSize="21"
        fontWeight="800"
        letterSpacing="3.2"
      >
        CODEX
      </text>
    </svg>
  );
}
