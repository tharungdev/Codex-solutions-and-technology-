import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  BRAND_ASSETS,
  CODEX_ENTERPRISE,
  formatCertificateIdDisplay,
  getCertificateDomainContent,
  resolveSafeCertificateDates,
} from '../data/curriculum';

export interface CertificatePreviewProps {
  studentName: string;
  studentCode: string;
  internshipDomain: string;
  startDate?: string | null;
  endDate?: string | null;
  issueDate?: string | null;
  certificateId?: string | null;
  college?: string | null;
  signatoryName?: string | null;
  signatoryTitle?: string | null;
  isPreviewDraft?: boolean;
  className?: string;
}

const DESIGN_WIDTH = 1491;
const DESIGN_HEIGHT = 1055; // Exact A4 landscape (297mm x 210mm) ratio
const CENTER_X = 746;

// Right footer signatory axis (signature + gold line + founder name + designation share exact same center)
const SIG_CENTER_X = 1064;
const SIG_WIDTH = 256; // +25% vs previous 204px (~51mm on A4)
const SIG_HEIGHT = 85; // preserves exact 491:164 (~3:1) aspect ratio
const SIG_LINE_WIDTH = 260;

// Dynamic name auto-fit width inside decorative borders
const NAME_BOX_MAX_WIDTH = 1140;

function formatUpperStudentName(raw: string): string {
  const cleaned = (raw || '').trim().replace(/\s+/g, ' ');
  return (cleaned || 'STUDENT NAME').toUpperCase();
}

/**
 * Target 32–38 pt (57–67 px on 1491px design canvas) for short/normal names,
 * dynamically stepped down for longer names so surnames and initials are never truncated.
 */
function getBaseUpperNameFontPx(name: string): number {
  const len = name.length;
  if (len <= 16) return 66; // ~37.3 pt
  if (len <= 22) return 60; // ~33.9 pt
  if (len <= 28) return 54; // ~30.5 pt
  if (len <= 34) return 46; // ~26 pt
  if (len <= 42) return 40; // ~22.6 pt
  if (len <= 52) return 34; // ~19.2 pt
  return 28; // ~15.8 pt
}

/**
 * Target 13–14.5 pt (23–25.7 px) comfortable reading size for description body.
 */
function getDescBaseFontPx(fullLength: number): number {
  if (fullLength <= 155) return 25; // ~14.1 pt
  if (fullLength <= 195) return 23.8; // ~13.4 pt
  return 22.8; // ~12.9 pt
}

/**
 * Auto-fits long certificate/internship IDs cleanly without truncation.
 */
function getCredentialIdFontPx(value: string): number {
  const len = value.length;
  if (len <= 18) return 16.5; // ~9.3 pt
  if (len <= 22) return 14.5; // ~8.2 pt
  if (len <= 26) return 13; // ~7.3 pt
  return 11.5; // ~6.5 pt
}

export function CertificatePreview({
  studentName,
  studentCode,
  internshipDomain,
  startDate,
  endDate,
  issueDate,
  certificateId,
  signatoryName,
  signatoryTitle,
  isPreviewDraft = false,
  className = '',
}: CertificatePreviewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const nameRef = useRef<HTMLDivElement | null>(null);
  const descRef = useRef<HTMLParagraphElement | null>(null);

  const [scale, setScale] = useState(1);
  const [qrDataUrl, setQrDataUrl] = useState('');

  const displayCertId = formatCertificateIdDisplay(certificateId).toUpperCase();
  const displayInternId = (studentCode || 'PENDING').trim().toUpperCase();
  const safeDates = resolveSafeCertificateDates(startDate, endDate, issueDate);
  const domainContent = getCertificateDomainContent(internshipDomain);
  const upperName = formatUpperStudentName(studentName);
  const baseNameFont = getBaseUpperNameFontPx(upperName);
  const baseDescFont = getDescBaseFontPx(domainContent.fullText.length);
  const resolvedSignatory = (signatoryName || CODEX_ENTERPRISE.signatory)
    .trim()
    .toUpperCase();
  const resolvedSignatoryTitle = (signatoryTitle || 'FOUNDER & CEO')
    .trim()
    .toUpperCase();

  const [nameFontPx, setNameFontPx] = useState(baseNameFont);
  const [descFontPx, setDescFontPx] = useState(baseDescFont);

  useEffect(() => {
    setNameFontPx(baseNameFont);
  }, [baseNameFont, upperName]);

  useEffect(() => {
    setDescFontPx(baseDescFont);
  }, [baseDescFont, domainContent.fullText]);

  // Fit student name precisely on one balanced line between "Presented to" and the golden diamond rule
  useEffect(() => {
    let cancelled = false;
    const fitName = () => {
      const el = nameRef.current;
      if (!el || cancelled) return;
      const prevSize = el.style.fontSize;
      const prevSpacing = el.style.letterSpacing;
      let size = baseNameFont;
      const letterSpacing = upperName.length > 32 ? '0.03em' : '0.07em';
      el.style.letterSpacing = letterSpacing;
      el.style.fontSize = `${size}px`;
      while (size > 22 && el.scrollWidth > NAME_BOX_MAX_WIDTH) {
        size -= 1;
        el.style.fontSize = `${size}px`;
      }
      el.style.fontSize = prevSize;
      el.style.letterSpacing = prevSpacing;
      if (!cancelled) {
        setNameFontPx((curr) => (curr === size ? curr : size));
      }
    };

    fitName();
    if (typeof document !== 'undefined' && document.fonts) {
      document.fonts.ready?.then(fitName).catch(() => {});
      if (typeof document.fonts.load === 'function') {
        document.fonts
          .load('700 66px "Playfair Display"')
          .then(fitName)
          .catch(() => {});
      }
    }
    return () => {
      cancelled = true;
    };
  }, [baseNameFont, upperName]);

  // Ensure description stays comfortably inside 3 lines (<= 104px tall) above the dates pill
  useEffect(() => {
    let cancelled = false;
    const fitDesc = () => {
      const el = descRef.current;
      if (!el || cancelled) return;
      const prevSize = el.style.fontSize;
      let size = baseDescFont;
      el.style.fontSize = `${size}px`;
      while (size > 19 && el.scrollHeight > 104) {
        size -= 0.6;
        el.style.fontSize = `${size}px`;
      }
      el.style.fontSize = prevSize;
      if (!cancelled) {
        setDescFontPx((curr) => (Math.abs(curr - size) < 0.2 ? curr : size));
      }
    };
    fitDesc();
    if (typeof document !== 'undefined' && document.fonts) {
      document.fonts.ready?.then(fitDesc).catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, [baseDescFont, domainContent.fullText]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setScale(width / DESIGN_WIDTH);
      }
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : CODEX_ENTERPRISE.officialUrl;
    const verifyUrl = `${origin}/verify-certificate?id=${encodeURIComponent(
      displayCertId
    )}`;

    QRCode.toDataURL(verifyUrl, {
      margin: 2,
      width: 640,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0B1E45',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [displayCertId]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden rounded-xl border border-[#C8962E]/45 bg-[#FBFBFB] shadow-xl select-none ${className}`}
      style={{ height: `${Math.round(DESIGN_HEIGHT * scale)}px` }}
    >
      <div
        className="relative origin-top-left bg-[#FBFBFB]"
        style={{
          width: `${DESIGN_WIDTH}px`,
          height: `${DESIGN_HEIGHT}px`,
          transform: `scale(${scale})`,
        }}
      >
        {/* Clean A4 Landscape Security Frame + Centered MSME | Meta Tech Provider | StartupTN Logos */}
        <img
          src={BRAND_ASSETS.certificateTemplate}
          alt="Codex Skills & Technologies Certificate of Internship Completion"
          className="absolute inset-0 w-full h-full object-fill pointer-events-none"
          draggable={false}
        />

        {/* Company Name: CODEX SKILLS & TECHNOLOGIES (centered, flanked by gold horizontal rules) */}
        <div
          className="absolute flex items-center justify-center"
          style={{
            left: '160px',
            top: '220px',
            width: '1172px',
            height: '40px',
          }}
        >
          <span
            className="h-[2px] bg-[#C8962E] shrink-0"
            style={{ width: '132px' }}
            aria-hidden="true"
          />
          <span
            className="mx-7 font-bold uppercase text-[#0B1E45] whitespace-nowrap leading-none"
            style={{
              fontFamily: "'Playfair Display', Georgia, 'Times New Roman', serif",
              fontSize: '28px',
              letterSpacing: '0.16em',
            }}
          >
            {CODEX_ENTERPRISE.legalName}
          </span>
          <span
            className="h-[2px] bg-[#C8962E] shrink-0"
            style={{ width: '132px' }}
            aria-hidden="true"
          />
        </div>

        {/* Main Title: CERTIFICATE (refined ~20% smaller than original oversized template heading) */}
        <div
          className="absolute left-0 right-0 flex items-center justify-center text-center"
          style={{ top: '264px', height: '100px' }}
        >
          <div
            className="font-bold uppercase text-[#0B1E45] leading-none whitespace-nowrap"
            style={{
              fontFamily: "'Playfair Display', Georgia, 'Times New Roman', serif",
              fontSize: '96px',
              letterSpacing: '0.12em',
            }}
          >
            CERTIFICATE
          </div>
        </div>

        {/* Subtitle: OF INTERNSHIP COMPLETION (flanked by gold horizontal rules) */}
        <div
          className="absolute flex items-center justify-center"
          style={{
            left: '160px',
            top: '364px',
            width: '1172px',
            height: '38px',
          }}
        >
          <span
            className="h-[2px] bg-[#C8962E] shrink-0"
            style={{ width: '132px' }}
            aria-hidden="true"
          />
          <span
            className="mx-7 font-bold uppercase text-[#0B1E45] whitespace-nowrap leading-none"
            style={{
              fontFamily: "'Playfair Display', Georgia, 'Times New Roman', serif",
              fontSize: '29px',
              letterSpacing: '0.15em',
            }}
          >
            OF INTERNSHIP COMPLETION
          </span>
          <span
            className="h-[2px] bg-[#C8962E] shrink-0"
            style={{ width: '132px' }}
            aria-hidden="true"
          />
        </div>

        {/* Lead-in: Presented to */}
        <div
          className="absolute left-0 right-0 flex items-center justify-center text-center"
          style={{ top: '416px', height: '40px' }}
        >
          <span
            className="italic font-semibold text-[#12264A] leading-none"
            style={{
              fontFamily: "'Playfair Display', Georgia, 'Times New Roman', serif",
              fontSize: '31px',
              letterSpacing: '0.03em',
            }}
          >
            Presented to
          </span>
        </div>

        {/* Prominent Dynamic UPPERCASE Serif Student Name (32–38 pt target, auto-fitted) */}
        <div
          className="absolute flex items-center justify-center text-center overflow-hidden"
          style={{
            left: `${CENTER_X - 580}px`,
            top: '460px',
            width: '1160px',
            height: '82px',
          }}
        >
          <div
            ref={nameRef}
            className="whitespace-nowrap font-bold uppercase text-[#0B1E45] leading-none px-3"
            style={{
              fontFamily: "'Playfair Display', Georgia, 'Times New Roman', serif",
              fontSize: `${nameFontPx}px`,
              letterSpacing: upperName.length > 32 ? '0.03em' : '0.07em',
            }}
          >
            {upperName}
          </div>
        </div>

        {/* Crisp Golden Diamond Underline Rule */}
        <div
          className="absolute flex items-center justify-center"
          style={{
            left: '196px',
            top: '549px',
            width: '1100px',
            height: '16px',
          }}
          aria-hidden="true"
        >
          <span className="flex-1 h-[2.2px] bg-[#C8962E]" />
          <span
            className="mx-3.5 bg-[#B8821D] rotate-45 shrink-0"
            style={{ width: '11px', height: '11px' }}
          />
          <span className="flex-1 h-[2.2px] bg-[#C8962E]" />
        </div>

        {/* Dynamic Domain Description (13–14.5 pt sentence case + BOLD UPPERCASE domain name, up to 3 lines) */}
        <div
          className="absolute flex items-center justify-center text-center"
          style={{
            left: '150px',
            top: '570px',
            width: '1192px',
            height: '100px',
          }}
        >
          <p
            ref={descRef}
            className="text-[#12264A] max-w-[1160px] leading-[1.4]"
            style={{
              fontFamily: "'Playfair Display', Georgia, 'Times New Roman', serif",
              fontSize: `${descFontPx}px`,
            }}
          >
            {domainContent.prefix}
            <strong className="font-bold text-[#0B1E45] tracking-[0.02em]">
              {domainContent.domainLabel}
            </strong>
            {domainContent.suffix}
          </p>
        </div>

        {/* Golden Outlined Rounded Rectangle: Duration, Period & Issue Date (10–11 pt) */}
        <div
          className="absolute left-0 right-0 flex items-center justify-center"
          style={{ top: '684px', height: '38px' }}
        >
          <div
            className="inline-flex items-center gap-4 px-7 py-1.5 rounded-full bg-[#F8FAFC] border-[1.8px] border-[#C8962E] text-[#0B1E45] uppercase font-bold tracking-[0.05em] whitespace-nowrap shadow-[0_1px_3px_rgba(11,30,69,0.06)]"
            style={{
              fontFamily: "'DM Sans', system-ui, -apple-system, sans-serif",
              fontSize: '16.5px',
            }}
          >
            <span>
              DURATION: <span className="text-[#0B1E45]">{safeDates.durationLabel.toUpperCase()}</span>
            </span>
            <span className="text-[#C8962E] text-[18px] leading-none">•</span>
            <span>
              INTERNSHIP PERIOD:{' '}
              <span className="tabular-nums">
                {safeDates.startDisplay} – {safeDates.endDisplay}
              </span>
            </span>
            <span className="text-[#C8962E] text-[18px] leading-none">•</span>
            <span>
              ISSUED ON: <span className="tabular-nums">{safeDates.issueDisplay}</span>
            </span>
          </div>
        </div>

        {/* ================= BALANCED 3-SECTION FOOTER (35% LEFT / 30% CENTER / 35% RIGHT) ================= */}

        {/* LEFT SECTION (~35%): 25mm x 25mm QR Code + Divider + Readable Credential Details */}
        <div
          className="absolute flex items-center"
          style={{
            left: '138px',
            top: '768px',
            width: '442px',
            height: '138px',
          }}
        >
          {/* Scannable 25mm x 25mm QR Code with crisp white quiet zone */}
          <div
            className="shrink-0 bg-white border-[2px] border-[#C8962E] p-1 flex items-center justify-center shadow-[0_1px_4px_rgba(11,30,69,0.08)]"
            style={{ width: '126px', height: '126px' }}
          >
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`Verification QR Code for ${displayCertId}`}
                className="w-full h-full object-contain"
                draggable={false}
              />
            ) : (
              <div className="text-[12px] font-mono text-[#64748B] text-center">
                QR CODE
              </div>
            )}
          </div>

          {/* Vertical Gold Divider */}
          <div
            className="mx-4 bg-[#C8962E] shrink-0"
            style={{ width: '2px', height: '114px' }}
            aria-hidden="true"
          />

          {/* Readable 9–10.5pt Credential Details (zero truncation for long IDs) */}
          <div className="min-w-0 flex-1 text-left flex flex-col justify-center gap-1.5 leading-snug">
            <div
              className="font-bold uppercase tracking-[0.1em] text-[#9A6F18]"
              style={{
                fontFamily: "'DM Sans', system-ui, sans-serif",
                fontSize: '15px',
              }}
            >
              {isPreviewDraft ? 'PREVIEW DRAFT' : 'VERIFIED CREDENTIAL'}
            </div>

            <div className="leading-tight">
              <div
                className="uppercase tracking-[0.08em] text-[#475569] font-semibold"
                style={{
                  fontFamily: "'DM Sans', system-ui, sans-serif",
                  fontSize: '13.5px',
                }}
              >
                CERTIFICATE ID:
              </div>
              <div
                className="font-mono font-bold text-[#0B1E45] whitespace-nowrap"
                style={{ fontSize: `${getCredentialIdFontPx(displayCertId)}px` }}
              >
                {displayCertId}
              </div>
            </div>

            <div className="leading-tight">
              <div
                className="uppercase tracking-[0.08em] text-[#475569] font-semibold"
                style={{
                  fontFamily: "'DM Sans', system-ui, sans-serif",
                  fontSize: '13.5px',
                }}
              >
                INTERNSHIP ID:
              </div>
              <div
                className="font-mono font-bold text-[#0B1E45] whitespace-nowrap"
                style={{ fontSize: `${getCredentialIdFontPx(displayInternId)}px` }}
              >
                {displayInternId}
              </div>
            </div>

            <div
              className="uppercase font-semibold tracking-[0.04em] text-[#475569]"
              style={{
                fontFamily: "'DM Sans', system-ui, sans-serif",
                fontSize: '12.5px',
              }}
            >
              SCAN TO VERIFY AUTHENTICITY
            </div>
          </div>
        </div>

        {/* CENTER SECTION (~30%): Transparent Golden Coding Medal (reduced ~20%, shifted upward clear of border) */}
        <img
          src={BRAND_ASSETS.certificateMedal}
          alt="Codex Golden Medal"
          className="absolute object-contain pointer-events-none select-none"
          style={{
            left: `${Math.round(CENTER_X - 89)}px`,
            top: '748px',
            width: '178px',
            height: '178px',
          }}
          draggable={false}
        />

        {/* RIGHT SECTION (~35%): +25% Founder Signature Centered Over Gold Line, THARUN G, FOUNDER & CEO & 23.9mm Circular Seal */}
        {/* Authorised Founder Handwritten Signature (Transparent PNG, +25% larger, exact same asset as Offer Letter) */}
        <img
          src={BRAND_ASSETS.signature}
          alt={`Authorised Signature of ${resolvedSignatory}`}
          className="absolute object-contain object-bottom pointer-events-none select-none"
          style={{
            left: `${SIG_CENTER_X - SIG_WIDTH / 2}px`,
            top: `${846 - SIG_HEIGHT}px`,
            width: `${SIG_WIDTH}px`,
            height: `${SIG_HEIGHT}px`,
          }}
          draggable={false}
        />

        {/* Metallic Gold Signature Line — exact same horizontal center as signature & name */}
        <div
          className="absolute bg-[#C8962E]"
          style={{
            left: `${SIG_CENTER_X - SIG_LINE_WIDTH / 2}px`,
            top: '848px',
            width: `${SIG_LINE_WIDTH}px`,
            height: '2.2px',
          }}
          aria-hidden="true"
        />

        {/* Founder Name & Designation (15.5 pt / 10 pt, uppercase, exact same horizontal center) */}
        <div
          className="absolute flex flex-col items-center text-center"
          style={{
            left: `${SIG_CENTER_X - SIG_LINE_WIDTH / 2 - 12}px`,
            top: '858px',
            width: `${SIG_LINE_WIDTH + 24}px`,
          }}
        >
          <div
            className="font-bold uppercase text-[#0B1E45] leading-tight whitespace-nowrap"
            style={{
              fontFamily: "'Playfair Display', Georgia, 'Times New Roman', serif",
              fontSize: '27.5px', // ~15.5 pt
              letterSpacing: '0.1em',
            }}
          >
            {resolvedSignatory}
          </div>
          <div
            className="mt-1 font-bold uppercase text-[#9A6F18] leading-tight whitespace-nowrap"
            style={{
              fontFamily: "'DM Sans', system-ui, sans-serif",
              fontSize: '18px', // ~10.2 pt
              letterSpacing: '0.16em',
            }}
          >
            {resolvedSignatoryTitle}
          </div>
        </div>

        {/* Official Circular Company Stamp (23.9mm = 120px, matches Offer Letter stamp, clear beside signature) */}
        <svg
          viewBox="0 0 120 120"
          className="absolute pointer-events-none opacity-95"
          style={{
            left: '1218px',
            top: '766px',
            width: '120px',
            height: '120px',
          }}
          aria-label="Codex Solutions Official Stamp"
        >
          <defs>
            <path
              id="certOfferStampArc"
              d="M 16,60 A 44,44 0 1,1 104,60 A 44,44 0 1,1 16,60"
            />
          </defs>
          <circle
            cx="60"
            cy="60"
            r="56"
            fill="none"
            stroke="#0D1E44"
            strokeWidth="2.4"
          />
          <circle
            cx="60"
            cy="60"
            r="38"
            fill="none"
            stroke="#0D1E44"
            strokeWidth="1.3"
          />
          <text
            fill="#0D1E44"
            fontSize="8.8"
            fontWeight="700"
            letterSpacing="1.35"
            fontFamily="'DM Sans', system-ui, sans-serif"
          >
            <textPath href="#certOfferStampArc" startOffset="10%">
              SOLUTIONS AND TECHNOLOGIES
            </textPath>
          </text>
          <text
            x="60"
            y="108.5"
            textAnchor="middle"
            fill="#0D1E44"
            fontSize="10"
            fontWeight="700"
          >
            ★
          </text>
          <line x1="27" y1="47" x2="93" y2="47" stroke="#0D1E44" strokeWidth="1.1" />
          <line x1="27" y1="71" x2="93" y2="71" stroke="#0D1E44" strokeWidth="1.1" />
          <text
            x="33"
            y="63.5"
            fill="#0D1E44"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="13.5"
          >
            CODE
          </text>
          <polygon points="73,53 76,53 85,63.5 82,63.5" fill="#0D1E44" />
          <polygon points="71.5,64 74.5,64 88,51 85,51" fill="#EBA816" />
          <text
            x="60"
            y="83"
            textAnchor="middle"
            fill="#0D1E44"
            fontSize="8.5"
            fontWeight="600"
            fontFamily="'DM Sans', system-ui, sans-serif"
          >
            Kanchipuram
          </text>
        </svg>
      </div>
    </div>
  );
}
