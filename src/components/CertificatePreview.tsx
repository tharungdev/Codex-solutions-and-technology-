import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  BRAND_ASSETS,
  CODEX_ENTERPRISE,
  computeInclusive30DayPeriod,
  formatCertificateIdDisplay,
  formatInternshipDateDisplay,
  getCertificateDomainWording,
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

const DESIGN_WIDTH = 1020;
const DESIGN_HEIGHT = 686; // Exact 1529:1029 aspect ratio of certificate-template.png

function toTitleCaseName(raw: string): string {
  const trimmed = (raw || '').trim().replace(/\s+/g, ' ');
  if (!trimmed) return 'Student Name';
  // If user typed all uppercase or all lowercase, convert to graceful Title Case for cursive script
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

function getDynamicNameFontSizePx(name: string): number {
  const len = name.length;
  if (len <= 14) return 45;
  if (len <= 20) return 39;
  if (len <= 26) return 34;
  if (len <= 33) return 30;
  if (len <= 42) return 26;
  if (len <= 52) return 22;
  return 19;
}

const NAME_BOX_MAX_TEXT_WIDTH = 640;
const NAME_BOX_MAX_HEIGHT = 82;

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
  const [scale, setScale] = useState(1);
  const [qrDataUrl, setQrDataUrl] = useState('');

  const displayCertId = formatCertificateIdDisplay(certificateId);
  const period = computeInclusive30DayPeriod(startDate);
  const formattedStart = period.startDisplay;
  const formattedEnd = endDate
    ? formatInternshipDateDisplay(endDate)
    : period.endDisplay;
  const formattedIssue = formatInternshipDateDisplay(issueDate);
  const durationLabel = period.durationLabel;
  const domainDescription = getCertificateDomainWording(internshipDomain);
  const displayName = toTitleCaseName(studentName);
  const baseFontSize = getDynamicNameFontSizePx(displayName);
  const [nameFit, setNameFit] = useState<{ fontSize: number; wrap: boolean }>({
    fontSize: baseFontSize,
    wrap: false,
  });

  useEffect(() => {
    setNameFit({ fontSize: baseFontSize, wrap: false });
  }, [baseFontSize, displayName]);

  // Measure rendered cursive glyphs in a single pass and scale/wrap cleanly inside the dedicated lower name zone
  useEffect(() => {
    let cancelled = false;

    const fitNameInBox = () => {
      const el = nameRef.current;
      if (!el || cancelled) return;

      const prevFontSize = el.style.fontSize;
      const prevWhiteSpace = el.style.whiteSpace;
      const prevLineHeight = el.style.lineHeight;
      const prevMaxWidth = el.style.maxWidth;

      let chosenSize = baseFontSize;
      let chosenWrap = false;

      el.style.whiteSpace = 'nowrap';
      el.style.maxWidth = 'none';
      el.style.lineHeight = '1.22';
      el.style.fontSize = `${chosenSize}px`;

      while (chosenSize > 21 && el.scrollWidth > NAME_BOX_MAX_TEXT_WIDTH) {
        chosenSize = Math.max(21, chosenSize - 1);
        el.style.fontSize = `${chosenSize}px`;
      }

      if (el.scrollWidth > NAME_BOX_MAX_TEXT_WIDTH) {
        if (displayName.includes(' ')) {
          chosenWrap = true;
          el.style.whiteSpace = 'normal';
          el.style.maxWidth = `${NAME_BOX_MAX_TEXT_WIDTH}px`;
          el.style.lineHeight = '1.14';
          chosenSize = Math.min(25, chosenSize + 1);
          el.style.fontSize = `${chosenSize}px`;

          while (
            chosenSize > 14 &&
            (el.scrollHeight > NAME_BOX_MAX_HEIGHT ||
              el.scrollWidth > NAME_BOX_MAX_TEXT_WIDTH)
          ) {
            chosenSize -= 1;
            el.style.fontSize = `${chosenSize}px`;
          }
        } else {
          while (chosenSize > 14 && el.scrollWidth > NAME_BOX_MAX_TEXT_WIDTH) {
            chosenSize -= 1;
            el.style.fontSize = `${chosenSize}px`;
          }
        }
      }

      el.style.fontSize = prevFontSize;
      el.style.whiteSpace = prevWhiteSpace;
      el.style.lineHeight = prevLineHeight;
      el.style.maxWidth = prevMaxWidth;

      if (!cancelled) {
        setNameFit((prev) =>
          prev.fontSize === chosenSize && prev.wrap === chosenWrap
            ? prev
            : { fontSize: chosenSize, wrap: chosenWrap }
        );
      }
    };

    fitNameInBox();

    if (typeof document !== 'undefined' && document.fonts) {
      if (typeof document.fonts.load === 'function') {
        document.fonts
          .load('48px "Great Vibes"')
          .then(fitNameInBox)
          .catch(() => {});
      }
      if (document.fonts.ready) {
        document.fonts.ready.then(fitNameInBox).catch(() => {});
      }
    }

    return () => {
      cancelled = true;
    };
  }, [baseFontSize, displayName]);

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
        : `https://${CODEX_ENTERPRISE.website}`;
    const verifyUrl = `${origin}/verify-certificate?id=${encodeURIComponent(displayCertId)}`;

    QRCode.toDataURL(verifyUrl, {
      margin: 1,
      width: 220,
      color: {
        dark: '#0B2351',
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
      className={`relative w-full overflow-hidden rounded-xl border border-[#D4AF37]/40 bg-white shadow-xl select-none ${className}`}
      style={{ height: `${Math.round(DESIGN_HEIGHT * scale)}px` }}
    >
      <div
        className="relative origin-top-left bg-white"
        style={{
          width: `${DESIGN_WIDTH}px`,
          height: `${DESIGN_HEIGHT}px`,
          transform: `scale(${scale})`,
        }}
      >
        {/* Exact Uploaded Blank Certificate Template (Untouched Background) */}
        <img
          src={BRAND_ASSETS.certificateTemplate}
          alt="Codex Solutions and Technologies Internship Certificate Template"
          className="absolute inset-0 w-full h-full object-fill pointer-events-none"
          draggable={false}
        />

        {/* StartupTN Official Logo Placed Cleanly in Blank Top-Header Space */}
        <div
          className="absolute bg-[#C8962E]/75"
          style={{
            left: '646px',
            top: '50px',
            width: '1.5px',
            height: '76px',
          }}
          aria-hidden="true"
        />
        <div
          className="absolute flex items-center justify-center bg-white/95 rounded px-1.5 py-1"
          style={{
            left: '657px',
            top: '63px',
            width: '150px',
            height: '46px',
          }}
        >
          <img
            src={BRAND_ASSETS.startupTn}
            alt="StartupTN — Government of Tamil Nadu"
            className="w-full h-full object-contain"
            draggable={false}
          />
        </div>

        {/* Dedicated Non-Overlapping Zones for Title, Subtitle, Student Name, and Description */}
        {/* Zone 1: Certificate Title & Subtitle (Y: 130px to 194px) */}
        <div
          className="absolute flex flex-col items-center text-center"
          style={{
            left: '132px',
            top: '130px',
            width: '720px',
          }}
        >
          <div
            className="font-serif font-bold tracking-[0.14em] text-[#0B2351] leading-none"
            style={{ fontSize: '37px' }}
          >
            CERTIFICATE
          </div>

          <div className="flex items-center justify-center gap-3.5 mt-2">
            <span className="h-[1.5px] w-14 bg-gradient-to-r from-transparent to-[#D4A024]" />
            <span
              className="font-sans font-extrabold tracking-[0.32em] text-[#0B2351] uppercase"
              style={{ fontSize: '13px' }}
            >
              OF INTERNSHIP
            </span>
            <span className="h-[1.5px] w-14 bg-gradient-to-l from-transparent to-[#D4A024]" />
          </div>
        </div>

        {/* Zone 2: Presentation Line (Y: 214px to 238px — Clear 20px gap below title) */}
        <div
          className="absolute flex items-center justify-center text-center text-[#475569] italic font-serif"
          style={{
            left: '132px',
            top: '214px',
            width: '720px',
            height: '24px',
            fontSize: '15.5px',
          }}
        >
          This certificate is proudly presented to
        </div>

        {/* Zone 3: Dedicated Student Name Box (Y: 262px to 350px — Strictly Isolated Lower Zone) */}
        <div
          className="absolute flex items-center justify-center text-center overflow-hidden"
          style={{
            left: '152px',
            top: '262px',
            width: '680px',
            height: '88px',
          }}
        >
          <div
            ref={nameRef}
            className={`px-3 py-1 text-center ${
              nameFit.wrap ? 'whitespace-normal' : 'whitespace-nowrap'
            }`}
            style={{
              fontFamily: "'Great Vibes', 'Playfair Display', Georgia, serif",
              fontSize: `${nameFit.fontSize}px`,
              lineHeight: nameFit.wrap ? 1.14 : 1.22,
              background:
                'linear-gradient(180deg, #9A6B13 0%, #D9A528 45%, #8F5F0D 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              color: '#B5831A',
              maxWidth: nameFit.wrap ? `${NAME_BOX_MAX_TEXT_WIDTH}px` : 'none',
            }}
          >
            {displayName}
          </div>
        </div>

        {/* Zone 4: Subtle Gold Flourish Underline (Y: 356px to 364px) */}
        <div
          className="absolute flex items-center justify-center gap-2"
          style={{
            left: '132px',
            top: '356px',
            width: '720px',
            height: '8px',
          }}
        >
          <span className="h-[1.5px] w-44 bg-gradient-to-r from-transparent via-[#D4A024] to-[#D4A024]" />
          <span className="w-1.5 h-1.5 rotate-45 bg-[#D4A024]" />
          <span className="h-[1.5px] w-44 bg-gradient-to-l from-transparent via-[#D4A024] to-[#D4A024]" />
        </div>

        {/* Zone 5: Internship Completion Description & Duration Pill (Y: 378px to 492px) */}
        <div
          className="absolute flex flex-col items-center text-center"
          style={{
            left: '132px',
            top: '378px',
            width: '720px',
          }}
        >
          <p
            className="text-[#1E293B] font-sans leading-[1.5] max-w-[655px]"
            style={{ fontSize: '13.5px' }}
          >
            {domainDescription}
          </p>

          <div
            className="mt-3.5 inline-flex items-center gap-3 px-4 py-1.5 rounded-full bg-[#F8FAFC]/90 border border-[#D4A024]/40 text-[#0B2351] font-sans font-semibold"
            style={{ fontSize: '12px' }}
          >
            <span>
              Duration: <strong className="text-[#0B2351]">{durationLabel}</strong>
            </span>
            <span className="text-[#D4A024]">•</span>
            <span>
              Period: <strong className="tabular-nums">{formattedStart}</strong> to{' '}
              <strong className="tabular-nums">{formattedEnd}</strong>
            </span>
            <span className="text-[#D4A024]">•</span>
            <span>
              Issued: <strong className="tabular-nums">{formattedIssue}</strong>
            </span>
          </div>
        </div>

        {/* Bottom-Left-Center QR Code & Certificate Verification Metadata (Clear of Corner Ribbon & Circular Stamp) */}
        <div
          className="absolute flex items-center gap-3 bg-white/92 rounded-lg border border-[#D4A024]/50 px-2.5 py-2 shadow-xs"
          style={{
            left: '254px',
            top: '512px',
            width: '282px',
          }}
        >
          <div className="w-[82px] h-[82px] shrink-0 rounded border border-[#D4A024]/60 bg-white p-1 flex items-center justify-center">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`Verification QR Code for ${displayCertId}`}
                className="w-full h-full object-contain"
                draggable={false}
              />
            ) : (
              <div className="text-[9px] font-mono text-[#64748B] text-center">
                QR CODE
              </div>
            )}
          </div>

          <div className="text-left min-w-0 flex-1 leading-tight space-y-1">
            <div
              className="font-mono font-bold uppercase tracking-[0.12em] text-[#B5831A]"
              style={{ fontSize: '9px' }}
            >
              {isPreviewDraft ? 'PREVIEW CREDENTIAL' : 'VERIFIED CREDENTIAL'}
            </div>
            <div
              className="font-mono font-bold text-[#0B2351] truncate"
              style={{ fontSize: '11.5px' }}
            >
              {displayCertId}
            </div>
            <div
              className="font-mono text-[#475569] truncate"
              style={{ fontSize: '10px' }}
            >
              Intern ID: {studentCode}
            </div>
            <div
              className="font-mono text-[#475569]"
              style={{ fontSize: '10px' }}
            >
              Issued: {formattedIssue}
            </div>
            <div
              className="font-sans text-[#64748B]"
              style={{ fontSize: '9px' }}
            >
              Scan QR to verify online
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
