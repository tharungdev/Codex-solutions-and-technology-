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
  isPreviewDraft?: boolean;
  className?: string;
}

const DESIGN_WIDTH = 1491;
const DESIGN_HEIGHT = 1055; // Exact A4 landscape aspect ratio of certificate-template-v3.jpg
const CENTER_X = 746; // Visual center of template gold diamond line & medal

const NAME_BOX_MAX_WIDTH = 1060;

function formatUpperStudentName(raw: string): string {
  const cleaned = (raw || '').trim().replace(/\s+/g, ' ');
  return (cleaned || 'STUDENT NAME').toUpperCase();
}

function getBaseUpperNameFontPx(name: string): number {
  const len = name.length;
  if (len <= 14) return 40;
  if (len <= 20) return 37;
  if (len <= 28) return 33;
  if (len <= 36) return 29;
  if (len <= 46) return 25;
  if (len <= 58) return 21;
  return 18;
}

function getDescBaseFontPx(fullLength: number): number {
  if (fullLength <= 150) return 20.5;
  if (fullLength <= 185) return 19.2;
  if (fullLength <= 220) return 18;
  return 16.8;
}

export function CertificatePreview({
  studentName,
  studentCode,
  internshipDomain,
  startDate,
  endDate,
  issueDate,
  certificateId,
  isPreviewDraft = false,
  className = '',
}: CertificatePreviewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const nameRef = useRef<HTMLDivElement | null>(null);
  const descRef = useRef<HTMLParagraphElement | null>(null);

  const [scale, setScale] = useState(1);
  const [qrDataUrl, setQrDataUrl] = useState('');

  const displayCertId = formatCertificateIdDisplay(certificateId);
  const displayInternId = (studentCode || 'PENDING').trim().toUpperCase();
  const safeDates = resolveSafeCertificateDates(startDate, endDate, issueDate);
  const domainContent = getCertificateDomainContent(internshipDomain);
  const upperName = formatUpperStudentName(studentName);
  const baseNameFont = getBaseUpperNameFontPx(upperName);
  const baseDescFont = getDescBaseFontPx(domainContent.fullText.length);

  const [nameFontPx, setNameFontPx] = useState(baseNameFont);
  const [descFontPx, setDescFontPx] = useState(baseDescFont);

  useEffect(() => {
    setNameFontPx(baseNameFont);
  }, [baseNameFont, upperName]);

  useEffect(() => {
    setDescFontPx(baseDescFont);
  }, [baseDescFont, domainContent.fullText]);

  // Fit student name precisely on a single balanced line between "Presented to" and the gold line
  useEffect(() => {
    let cancelled = false;
    const fitName = () => {
      const el = nameRef.current;
      if (!el || cancelled) return;
      const prevSize = el.style.fontSize;
      const prevSpacing = el.style.letterSpacing;
      let size = baseNameFont;
      const letterSpacing = upperName.length > 34 ? '0.04em' : '0.08em';
      el.style.letterSpacing = letterSpacing;
      el.style.fontSize = `${size}px`;
      while (size > 15 && el.scrollWidth > NAME_BOX_MAX_WIDTH) {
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
          .load('700 40px "Playfair Display"')
          .then(fitName)
          .catch(() => {});
      }
    }
    return () => {
      cancelled = true;
    };
  }, [baseNameFont, upperName]);

  // Ensure description never grows taller than 76px (staying comfortably above the dates strip & golden medal)
  useEffect(() => {
    let cancelled = false;
    const fitDesc = () => {
      const el = descRef.current;
      if (!el || cancelled) return;
      const prevSize = el.style.fontSize;
      let size = baseDescFont;
      el.style.fontSize = `${size}px`;
      while (size > 14 && el.scrollHeight > 74) {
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
      margin: 1,
      width: 360,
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
      className={`relative w-full overflow-hidden rounded-xl border border-[#C8962E]/45 bg-[#FBFBFC] shadow-xl select-none ${className}`}
      style={{ height: `${Math.round(DESIGN_HEIGHT * scale)}px` }}
    >
      <div
        className="relative origin-top-left bg-[#FBFBFC]"
        style={{
          width: `${DESIGN_WIDTH}px`,
          height: `${DESIGN_HEIGHT}px`,
          transform: `scale(${scale})`,
        }}
      >
        {/* Clean Uploaded A4 Landscape Certificate Template (MSME, Meta Tech Provider, StartupTN, Borders, Title, Presented to, Gold Line & Medal) */}
        <img
          src={BRAND_ASSETS.certificateTemplate}
          alt="Codex Skills & Technologies Certificate of Internship Completion"
          className="absolute inset-0 w-full h-full object-fill pointer-events-none"
          draggable={false}
        />

        {/* Zone 2: Dynamic UPPERCASE Serif Student Name — Centered strictly between "Presented to" (y:502) and Gold Diamond Line (y:561) */}
        <div
          className="absolute flex items-center justify-center text-center overflow-hidden"
          style={{
            left: `${CENTER_X - 550}px`,
            top: '504px',
            width: '1100px',
            height: '56px',
          }}
        >
          <div
            ref={nameRef}
            className="whitespace-nowrap font-bold uppercase text-[#0B1E45] leading-none px-4"
            style={{
              fontFamily: "'Playfair Display', Georgia, 'Times New Roman', serif",
              fontSize: `${nameFontPx}px`,
              letterSpacing: upperName.length > 34 ? '0.04em' : '0.08em',
            }}
          >
            {upperName}
          </div>
        </div>

        {/* Zone 4: Dynamic Domain Description (Sentence Case + BOLD UPPERCASE Domain Name) & DD/MM/YYYY Dates Strip */}
        <div
          className="absolute flex flex-col items-center justify-start text-center"
          style={{
            left: '158px',
            top: '600px',
            width: '1176px',
            height: '118px',
          }}
        >
          <div
            className="flex items-center justify-center w-full"
            style={{ height: '76px' }}
          >
            <p
              ref={descRef}
              className="text-[#12264A] max-w-[1110px] leading-[1.38]"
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

          <div
            className="mt-1.5 inline-flex items-center gap-3.5 px-5 py-1 rounded-full bg-[#F8FAFC]/95 border border-[#C8962E]/45 text-[#0B1E45] uppercase font-semibold tracking-[0.06em]"
            style={{
              fontFamily: "'DM Sans', system-ui, -apple-system, sans-serif",
              fontSize: '12px',
            }}
          >
            <span>
              DURATION: <strong>{safeDates.durationLabel.toUpperCase()}</strong>
            </span>
            <span className="text-[#C8962E]">•</span>
            <span>
              PERIOD:{' '}
              <strong className="tabular-nums">
                {safeDates.startDisplay} TO {safeDates.endDisplay}
              </strong>
            </span>
            <span className="text-[#C8962E]">•</span>
            <span>
              ISSUED: <strong className="tabular-nums">{safeDates.issueDisplay}</strong>
            </span>
          </div>
        </div>

        {/* Zone 5: Bottom-Left Real QR Code & Credential Verification Details (Aligned vertically with Medal Center y:843) */}
        <div
          className="absolute flex items-center"
          style={{
            left: '162px',
            top: '785px',
            width: '434px',
            height: '116px',
          }}
        >
          {/* Scannable QR Code */}
          <div
            className="shrink-0 bg-white border-[1.8px] border-[#C8962E] p-1.5 flex items-center justify-center shadow-[0_1px_4px_rgba(11,30,69,0.08)]"
            style={{ width: '112px', height: '112px' }}
          >
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`Verification QR Code for ${displayCertId}`}
                className="w-full h-full object-contain"
                draggable={false}
              />
            ) : (
              <div className="text-[10px] font-mono text-[#64748B] text-center">
                QR CODE
              </div>
            )}
          </div>

          {/* Vertical Gold Divider */}
          <div
            className="mx-4 bg-[#C8962E]/85 shrink-0"
            style={{ width: '1.8px', height: '98px' }}
            aria-hidden="true"
          />

          {/* Credential Metadata (Zero SAMPLE text on legitimate certificates) */}
          <div className="min-w-0 flex-1 text-left flex flex-col justify-center gap-1.5 leading-tight">
            <div
              className="font-semibold uppercase tracking-[0.14em] text-[#9A6F18]"
              style={{
                fontFamily: "'DM Sans', system-ui, sans-serif",
                fontSize: '10px',
              }}
            >
              {isPreviewDraft ? 'PREVIEW DRAFT' : 'VERIFIED CREDENTIAL'}
            </div>

            <div>
              <div
                className="uppercase tracking-[0.12em] text-[#475569] font-semibold"
                style={{
                  fontFamily: "'DM Sans', system-ui, sans-serif",
                  fontSize: '9.5px',
                }}
              >
                CERTIFICATE ID
              </div>
              <div
                className="font-mono font-bold text-[#0B1E45] truncate"
                style={{ fontSize: '14px' }}
              >
                {displayCertId}
              </div>
            </div>

            <div>
              <div
                className="uppercase tracking-[0.12em] text-[#475569] font-semibold"
                style={{
                  fontFamily: "'DM Sans', system-ui, sans-serif",
                  fontSize: '9.5px',
                }}
              >
                INTERNSHIP ID
              </div>
              <div
                className="font-mono font-bold text-[#0B1E45] truncate"
                style={{ fontSize: '13.5px' }}
              >
                {displayInternId}
              </div>
            </div>

            <div
              className="text-[#64748B]"
              style={{
                fontFamily: "'DM Sans', system-ui, sans-serif",
                fontSize: '10px',
              }}
            >
              Scan QR to verify online
            </div>
          </div>
        </div>

        {/* Zone 7: Bottom-Right Official Seal, Authorised Founder Signature, THARUN G & FOUNDER & CEO (Symmetrical with Left Block) */}
        <div
          className="absolute"
          style={{
            left: '910px',
            top: '762px',
            width: '416px',
            height: '150px',
          }}
        >
          {/* Official Circular Company Stamp (matches Offer Letter stamp) */}
          <svg
            viewBox="0 0 120 120"
            className="absolute pointer-events-none opacity-90"
            style={{
              left: '296px',
              top: '2px',
              width: '74px',
              height: '74px',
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
              strokeWidth="2.2"
            />
            <circle
              cx="60"
              cy="60"
              r="38"
              fill="none"
              stroke="#0D1E44"
              strokeWidth="1.2"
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
            <line x1="27" y1="47" x2="93" y2="47" stroke="#0D1E44" strokeWidth="1" />
            <line x1="27" y1="71" x2="93" y2="71" stroke="#0D1E44" strokeWidth="1" />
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
              fontWeight="500"
              fontFamily="'DM Sans', system-ui, sans-serif"
            >
              Kanchipuram
            </text>
          </svg>

          {/* Authorised Founder Handwritten Signature (Same asset & seated look as Offer Letter) */}
          <img
            src={BRAND_ASSETS.signature}
            alt="Authorised Signature of Tharun G"
            className="absolute object-contain object-left pointer-events-none select-none"
            style={{
              left: '58px',
              top: '13px',
              width: '204px',
              height: '68px',
            }}
            draggable={false}
          />

          {/* Metallic Gold Signature Line */}
          <div
            className="absolute bg-[#C8962E]"
            style={{
              left: '26px',
              top: '82px',
              width: '364px',
              height: '1.8px',
            }}
            aria-hidden="true"
          />

          {/* Signatory Name & Title in CAPITAL LETTERS */}
          <div
            className="absolute left-0 right-0 flex flex-col items-center text-center"
            style={{ top: '92px' }}
          >
            <div
              className="font-bold uppercase text-[#0B1E45] leading-tight tracking-[0.14em]"
              style={{
                fontFamily: "'Playfair Display', Georgia, 'Times New Roman', serif",
                fontSize: '18.5px',
              }}
            >
              {CODEX_ENTERPRISE.signatory}
            </div>
            <div
              className="mt-1 font-bold uppercase text-[#9A6F18] leading-tight tracking-[0.2em]"
              style={{
                fontFamily: "'DM Sans', system-ui, sans-serif",
                fontSize: '11.5px',
              }}
            >
              FOUNDER &amp; CEO
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
