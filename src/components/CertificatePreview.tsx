import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  BRAND_ASSETS,
  CODEX_ENTERPRISE,
  formatCertificateIdDisplay,
  getCertificateDomainContent,
  resolveSafeCertificateDates,
} from '../data/curriculum';
import {
  CERT_CANVAS_H,
  CERT_CANVAS_W,
  CERT_LAYOUT,
  formatUpperStudentName,
  getBaseUpperNameFontPx,
  getCredentialIdFontPx,
  getDescBaseFontPx,
  getNameLetterSpacingPx,
} from '../data/certificateLayout';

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

const SERIF_FONT = "'Playfair Display', Georgia, 'Times New Roman', serif";
const SANS_FONT = "'DM Sans', system-ui, -apple-system, sans-serif";
const MONO_FONT = "'JetBrains Mono', ui-monospace, 'Courier New', monospace";

const useIsoLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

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

  const [scale, setScale] = useState<number>(1);
  const [hasMeasured, setHasMeasured] = useState<boolean>(false);
  const [qrDataUrl, setQrDataUrl] = useState('');

  const displayCertId = formatCertificateIdDisplay(certificateId).toUpperCase();
  const displayInternId = (studentCode || 'PENDING').trim().toUpperCase();
  const safeDates = resolveSafeCertificateDates(startDate, endDate, issueDate);
  const domainContent = getCertificateDomainContent(internshipDomain);
  const upperName = formatUpperStudentName(studentName);
  const baseNameFont = getBaseUpperNameFontPx(upperName);
  const nameLetterSpacing = getNameLetterSpacingPx(upperName);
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

  // Fit student name in unscaled 1123x794 coordinates (never depends on viewport or zoom)
  useIsoLayoutEffect(() => {
    let cancelled = false;
    const fitName = () => {
      const el = nameRef.current;
      if (!el || cancelled) return;
      const prevSize = el.style.fontSize;
      const prevSpacing = el.style.letterSpacing;
      let size = baseNameFont;
      el.style.letterSpacing = `${nameLetterSpacing}px`;
      el.style.fontSize = `${size}px`;
      while (
        size > CERT_LAYOUT.studentName.minFontPx &&
        el.scrollWidth > CERT_LAYOUT.studentName.maxTextWidth
      ) {
        size -= 0.75;
        el.style.fontSize = `${size}px`;
      }
      el.style.fontSize = prevSize;
      el.style.letterSpacing = prevSpacing;
      if (!cancelled) {
        setNameFontPx((curr) => (Math.abs(curr - size) < 0.15 ? curr : size));
      }
    };

    fitName();
    if (typeof document !== 'undefined' && document.fonts) {
      document.fonts.ready?.then(fitName).catch(() => {});
      if (typeof document.fonts.load === 'function') {
        document.fonts
          .load('700 50px "Playfair Display"')
          .then(fitName)
          .catch(() => {});
      }
    }
    return () => {
      cancelled = true;
    };
  }, [baseNameFont, nameLetterSpacing, upperName]);

  // Fit internship description inside fixed 900px internal width (<= 80px tall, up to 3 lines)
  useIsoLayoutEffect(() => {
    let cancelled = false;
    const fitDesc = () => {
      const el = descRef.current;
      if (!el || cancelled) return;
      const prevSize = el.style.fontSize;
      let size = baseDescFont;
      el.style.fontSize = `${size}px`;
      while (
        size > CERT_LAYOUT.description.minFontPx &&
        el.scrollHeight > CERT_LAYOUT.description.maxHeightPx
      ) {
        size -= 0.45;
        el.style.fontSize = `${size}px`;
      }
      el.style.fontSize = prevSize;
      if (!cancelled) {
        setDescFontPx((curr) => (Math.abs(curr - size) < 0.15 ? curr : size));
      }
    };

    fitDesc();
    if (typeof document !== 'undefined' && document.fonts) {
      document.fonts.ready?.then(fitDesc).catch(() => {});
      if (typeof document.fonts.load === 'function') {
        document.fonts
          .load('400 19px "Playfair Display"')
          .then(fitDesc)
          .catch(() => {});
      }
    }
    return () => {
      cancelled = true;
    };
  }, [baseDescFont, domainContent.fullText]);

  // Uniformly scale the entire 1123x794 canvas to fit the responsive outer wrapper
  useIsoLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        const nextScale = width / CERT_CANVAS_W;
        setScale((curr) => (Math.abs(curr - nextScale) < 0.0005 ? curr : nextScale));
        setHasMeasured(true);
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    window.addEventListener('resize', updateScale, { passive: true });
    const vv = window.visualViewport;
    vv?.addEventListener('resize', updateScale, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateScale);
      vv?.removeEventListener('resize', updateScale);
    };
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

  const L = CERT_LAYOUT;
  const scaledHeight = CERT_CANVAS_H * scale;

  return (
    <div
      ref={containerRef}
      className={`codex-cert-scope relative w-full overflow-hidden rounded-xl bg-[#FBFBFB] shadow-xl select-none ${className}`}
      style={{
        width: '100%',
        height: hasMeasured ? `${scaledHeight}px` : undefined,
        aspectRatio: `${CERT_CANVAS_W} / ${CERT_CANVAS_H}`,
        boxShadow: '0 0 0 1px rgba(200, 150, 46, 0.45), 0 20px 25px -5px rgba(15, 23, 42, 0.1), 0 8px 10px -6px rgba(15, 23, 42, 0.1)',
        boxSizing: 'border-box',
        WebkitTextSizeAdjust: '100%',
        textSizeAdjust: '100%',
      }}
    >
      {/* Fixed 1123 x 794 internal A4 landscape canvas — scaled uniformly as one document */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: `${CERT_CANVAS_W}px`,
          height: `${CERT_CANVAS_H}px`,
          flexShrink: 0,
          backgroundColor: '#FBFBFB',
          transformOrigin: 'top left',
          transform: `scale(${scale})`,
          boxSizing: 'border-box',
          WebkitTextSizeAdjust: '100%',
          textSizeAdjust: '100%',
          contain: 'layout style',
          fontSize: '16px',
          lineHeight: 'normal',
        }}
      >
        {/* Clean A4 Landscape Security Frame + Centered MSME | Meta Tech Provider | StartupTN Logos */}
        <img
          src={BRAND_ASSETS.certificateTemplate}
          alt="Codex Skills & Technologies Certificate of Internship Completion"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: `${CERT_CANVAS_W}px`,
            height: `${CERT_CANVAS_H}px`,
            objectFit: 'fill',
            pointerEvents: 'none',
            userSelect: 'none',
            display: 'block',
          }}
          draggable={false}
        />

        {/* Company Name: CODEX SKILLS & TECHNOLOGIES (centered, flanked by gold horizontal rules) */}
        <div
          style={{
            position: 'absolute',
            left: `${L.company.left}px`,
            top: `${L.company.top}px`,
            width: `${L.company.width}px`,
            height: `${L.company.height}px`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: `${L.company.ruleWidth}px`,
              height: `${L.company.ruleThickness}px`,
              backgroundColor: '#C8962E',
              flexShrink: 0,
            }}
          />
          <span
            style={{
              marginLeft: `${L.company.ruleGap}px`,
              marginRight: `${L.company.ruleGap}px`,
              fontFamily: SERIF_FONT,
              fontSize: `${L.company.fontSizePx}px`,
              fontWeight: 700,
              letterSpacing: `${L.company.letterSpacingPx}px`,
              lineHeight: 1,
              color: '#0B1E45',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
            }}
          >
            {CODEX_ENTERPRISE.legalName}
          </span>
          <span
            aria-hidden="true"
            style={{
              width: `${L.company.ruleWidth}px`,
              height: `${L.company.ruleThickness}px`,
              backgroundColor: '#C8962E',
              flexShrink: 0,
            }}
          />
        </div>

        {/* Main Title: CERTIFICATE */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: `${L.title.top}px`,
            width: `${CERT_CANVAS_W}px`,
            height: `${L.title.height}px`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontFamily: SERIF_FONT,
              fontSize: `${L.title.fontSizePx}px`,
              fontWeight: 700,
              letterSpacing: `${L.title.letterSpacingPx}px`,
              lineHeight: 1,
              color: '#0B1E45',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
            }}
          >
            CERTIFICATE
          </div>
        </div>

        {/* Subtitle: OF INTERNSHIP COMPLETION (flanked by gold horizontal rules) */}
        <div
          style={{
            position: 'absolute',
            left: `${L.subtitle.left}px`,
            top: `${L.subtitle.top}px`,
            width: `${L.subtitle.width}px`,
            height: `${L.subtitle.height}px`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: `${L.subtitle.ruleWidth}px`,
              height: `${L.subtitle.ruleThickness}px`,
              backgroundColor: '#C8962E',
              flexShrink: 0,
            }}
          />
          <span
            style={{
              marginLeft: `${L.subtitle.ruleGap}px`,
              marginRight: `${L.subtitle.ruleGap}px`,
              fontFamily: SERIF_FONT,
              fontSize: `${L.subtitle.fontSizePx}px`,
              fontWeight: 700,
              letterSpacing: `${L.subtitle.letterSpacingPx}px`,
              lineHeight: 1,
              color: '#0B1E45',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
            }}
          >
            OF INTERNSHIP COMPLETION
          </span>
          <span
            aria-hidden="true"
            style={{
              width: `${L.subtitle.ruleWidth}px`,
              height: `${L.subtitle.ruleThickness}px`,
              backgroundColor: '#C8962E',
              flexShrink: 0,
            }}
          />
        </div>

        {/* Lead-in: Presented to */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: `${L.presentedTo.top}px`,
            width: `${CERT_CANVAS_W}px`,
            height: `${L.presentedTo.height}px`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
          }}
        >
          <span
            style={{
              fontFamily: SERIF_FONT,
              fontSize: `${L.presentedTo.fontSizePx}px`,
              fontStyle: 'italic',
              fontWeight: 600,
              letterSpacing: `${L.presentedTo.letterSpacingPx}px`,
              lineHeight: 1,
              color: '#12264A',
              whiteSpace: 'nowrap',
            }}
          >
            Presented to
          </span>
        </div>

        {/* Prominent Dynamic UPPERCASE Serif Student Name */}
        <div
          style={{
            position: 'absolute',
            left: `${L.studentName.boxLeft}px`,
            top: `${L.studentName.boxTop}px`,
            width: `${L.studentName.boxWidth}px`,
            height: `${L.studentName.boxHeight}px`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            overflow: 'hidden',
          }}
        >
          <div
            ref={nameRef}
            style={{
              fontFamily: SERIF_FONT,
              fontSize: `${nameFontPx}px`,
              fontWeight: 700,
              letterSpacing: `${nameLetterSpacing}px`,
              lineHeight: 1,
              color: '#0B1E45',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
              paddingLeft: `${L.studentName.paddingX}px`,
              paddingRight: `${L.studentName.paddingX}px`,
            }}
          >
            {upperName}
          </div>
        </div>

        {/* Crisp Golden Diamond Underline Rule */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: `${L.diamondRule.left}px`,
            top: `${L.diamondRule.top}px`,
            width: `${L.diamondRule.width}px`,
            height: `${L.diamondRule.height}px`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span
            style={{
              flex: 1,
              height: `${L.diamondRule.thickness}px`,
              backgroundColor: '#C8962E',
            }}
          />
          <span
            style={{
              width: `${L.diamondRule.diamondSize}px`,
              height: `${L.diamondRule.diamondSize}px`,
              marginLeft: '10.5px',
              marginRight: '10.5px',
              backgroundColor: '#B8821D',
              transform: 'rotate(45deg)',
              flexShrink: 0,
            }}
          />
          <span
            style={{
              flex: 1,
              height: `${L.diamondRule.thickness}px`,
              backgroundColor: '#C8962E',
            }}
          />
        </div>

        {/* Dynamic Domain Description — fixed 900px internal width, centered, immune to zoom/viewport reflow */}
        <div
          style={{
            position: 'absolute',
            left: `${L.description.left}px`,
            top: `${L.description.top}px`,
            width: `${L.description.width}px`,
            height: `${L.description.height}px`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
          }}
        >
          <p
            ref={descRef}
            style={{
              width: `${L.description.width}px`,
              minWidth: `${L.description.width}px`,
              maxWidth: `${L.description.width}px`,
              margin: 0,
              padding: 0,
              flexShrink: 0,
              fontFamily: SERIF_FONT,
              fontSize: `${descFontPx}px`,
              fontWeight: 400,
              lineHeight: L.description.lineHeightRatio,
              color: '#12264A',
              textAlign: 'center',
              whiteSpace: 'normal',
              wordBreak: 'normal',
              overflowWrap: 'normal',
              maxHeight: '1000000px',
              WebkitTextSizeAdjust: '100%',
              textSizeAdjust: '100%',
            }}
          >
            {domainContent.prefix}
            <strong
              style={{
                fontWeight: 700,
                color: '#0B1E45',
                letterSpacing: '0.35px',
              }}
            >
              {domainContent.domainLabel}
            </strong>
            {domainContent.suffix}
          </p>
        </div>

        {/* Golden Outlined Rounded Rectangle: Duration, Period & Issue Date */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: `${L.datesPill.top}px`,
            width: `${CERT_CANVAS_W}px`,
            height: `${L.datesPill.height}px`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: `${L.datesPill.gapPx}px`,
              height: `${L.datesPill.pillHeightPx}px`,
              paddingLeft: `${L.datesPill.paddingX}px`,
              paddingRight: `${L.datesPill.paddingX}px`,
              borderRadius: '9999px',
              backgroundColor: '#F8FAFC',
              border: `${L.datesPill.borderWidth}px solid #C8962E`,
              color: '#0B1E45',
              fontFamily: SANS_FONT,
              fontSize: `${L.datesPill.fontSizePx}px`,
              fontWeight: 700,
              letterSpacing: `${L.datesPill.letterSpacingPx}px`,
              lineHeight: 1,
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
              boxShadow: '0 1px 2px rgba(11, 30, 69, 0.06)',
            }}
          >
            <span>
              DURATION: {safeDates.durationLabel.toUpperCase()}
            </span>
            <span
              aria-hidden="true"
              style={{
                color: '#C8962E',
                fontSize: `${L.datesPill.dotSizePx}px`,
                lineHeight: 1,
              }}
            >
              •
            </span>
            <span>
              INTERNSHIP PERIOD:{' '}
              <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                {safeDates.startDisplay} – {safeDates.endDisplay}
              </span>
            </span>
            <span
              aria-hidden="true"
              style={{
                color: '#C8962E',
                fontSize: `${L.datesPill.dotSizePx}px`,
                lineHeight: 1,
              }}
            >
              •
            </span>
            <span>
              ISSUED ON:{' '}
              <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                {safeDates.issueDisplay}
              </span>
            </span>
          </div>
        </div>

        {/* ================= BALANCED 3-SECTION FOOTER ================= */}

        {/* LEFT SECTION: 25mm x 25mm QR Code */}
        <div
          style={{
            position: 'absolute',
            left: `${L.qr.left}px`,
            top: `${L.qr.top}px`,
            width: `${L.qr.size}px`,
            height: `${L.qr.size}px`,
            backgroundColor: '#FFFFFF',
            border: `${L.qr.borderWidth}px solid #C8962E`,
            padding: `${L.qr.padPx}px`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 1px 3px rgba(11, 30, 69, 0.08)',
          }}
        >
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`Verification QR Code for ${displayCertId}`}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                display: 'block',
              }}
              draggable={false}
            />
          ) : (
            <div
              style={{
                fontFamily: MONO_FONT,
                fontSize: '9px',
                color: '#64748B',
                textAlign: 'center',
              }}
            >
              QR CODE
            </div>
          )}
        </div>

        {/* Vertical Gold Divider */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: `${L.qr.dividerX}px`,
            top: `${L.qr.dividerTop}px`,
            width: `${L.qr.dividerWidth}px`,
            height: `${L.qr.dividerBottom - L.qr.dividerTop}px`,
            backgroundColor: '#C8962E',
          }}
        />

        {/* Readable Credential Details (zero truncation, fixed pixel coordinates) */}
        <div
          style={{
            position: 'absolute',
            left: `${L.qr.credLeft}px`,
            top: `${L.qr.top}px`,
            width: `${L.qr.credWidth}px`,
            height: `${L.qr.size}px`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: '5px',
            textAlign: 'left',
          }}
        >
          <div
            style={{
              fontFamily: SANS_FONT,
              fontSize: `${L.qr.badgeSizePx}px`,
              fontWeight: 700,
              letterSpacing: '1.1px',
              lineHeight: 1.1,
              color: '#9A6F18',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
            }}
          >
            {isPreviewDraft ? 'PREVIEW DRAFT' : 'VERIFIED CREDENTIAL'}
          </div>

          <div style={{ lineHeight: 1.18 }}>
            <div
              style={{
                fontFamily: SANS_FONT,
                fontSize: `${L.qr.labelSizePx}px`,
                fontWeight: 600,
                letterSpacing: '0.8px',
                color: '#475569',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap',
              }}
            >
              CERTIFICATE ID:
            </div>
            <div
              style={{
                fontFamily: MONO_FONT,
                fontSize: `${getCredentialIdFontPx(displayCertId)}px`,
                fontWeight: 700,
                color: '#0B1E45',
                whiteSpace: 'nowrap',
              }}
            >
              {displayCertId}
            </div>
          </div>

          <div style={{ lineHeight: 1.18 }}>
            <div
              style={{
                fontFamily: SANS_FONT,
                fontSize: `${L.qr.labelSizePx}px`,
                fontWeight: 600,
                letterSpacing: '0.8px',
                color: '#475569',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap',
              }}
            >
              INTERNSHIP ID:
            </div>
            <div
              style={{
                fontFamily: MONO_FONT,
                fontSize: `${getCredentialIdFontPx(displayInternId)}px`,
                fontWeight: 700,
                color: '#0B1E45',
                whiteSpace: 'nowrap',
              }}
            >
              {displayInternId}
            </div>
          </div>

          <div
            style={{
              fontFamily: SANS_FONT,
              fontSize: `${L.qr.captionSizePx}px`,
              fontWeight: 600,
              letterSpacing: '0.35px',
              lineHeight: 1.1,
              color: '#475569',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
            }}
          >
            SCAN TO VERIFY AUTHENTICITY
          </div>
        </div>

        {/* CENTER SECTION: Transparent Golden Coding Medal */}
        <img
          src={BRAND_ASSETS.certificateMedal}
          alt="Codex Golden Medal"
          style={{
            position: 'absolute',
            left: `${L.medal.left}px`,
            top: `${L.medal.top}px`,
            width: `${L.medal.size}px`,
            height: `${L.medal.size}px`,
            objectFit: 'contain',
            pointerEvents: 'none',
            userSelect: 'none',
            display: 'block',
          }}
          draggable={false}
        />

        {/* RIGHT SECTION: Founder Signature, Gold Line, THARUN G, FOUNDER & CEO & 25mm Corporate Seal */}
        <img
          src={BRAND_ASSETS.signature}
          alt={`Authorised Signature of ${resolvedSignatory}`}
          style={{
            position: 'absolute',
            left: `${L.signatory.centerX - L.signatory.sigWidth / 2}px`,
            top: `${L.signatory.sigBottomY - L.signatory.sigHeight}px`,
            width: `${L.signatory.sigWidth}px`,
            height: `${L.signatory.sigHeight}px`,
            objectFit: 'contain',
            objectPosition: 'bottom center',
            pointerEvents: 'none',
            userSelect: 'none',
            display: 'block',
          }}
          draggable={false}
        />

        {/* Metallic Gold Signature Line */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: `${L.signatory.centerX - L.signatory.lineWidth / 2}px`,
            top: `${L.signatory.lineY}px`,
            width: `${L.signatory.lineWidth}px`,
            height: `${L.signatory.lineThickness}px`,
            backgroundColor: '#C8962E',
          }}
        />

        {/* Founder Name & Designation */}
        <div
          style={{
            position: 'absolute',
            left: `${L.signatory.centerX - L.signatory.lineWidth / 2 - L.signatory.textBoxExtraWidth / 2}px`,
            top: `${L.signatory.nameTop}px`,
            width: `${L.signatory.lineWidth + L.signatory.textBoxExtraWidth}px`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontFamily: SERIF_FONT,
              fontSize: `${L.signatory.nameFontPx}px`,
              fontWeight: 700,
              letterSpacing: `${L.signatory.nameLetterSpacingPx}px`,
              lineHeight: 1.15,
              color: '#0B1E45',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
            }}
          >
            {resolvedSignatory}
          </div>
          <div
            style={{
              marginTop: '3px',
              fontFamily: SANS_FONT,
              fontSize: `${L.signatory.titleFontPx}px`,
              fontWeight: 700,
              letterSpacing: `${L.signatory.titleLetterSpacingPx}px`,
              lineHeight: 1.15,
              color: '#9A6F18',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
            }}
          >
            {resolvedSignatoryTitle}
          </div>
        </div>

        {/* Official Corporate Seal (uploaded transparent PNG, 25mm diameter = 94.5px) */}
        <img
          src={BRAND_ASSETS.certificateSeal}
          alt="Codex Skills & Technologies Official Corporate Seal"
          style={{
            position: 'absolute',
            left: `${L.seal.left}px`,
            top: `${L.seal.top}px`,
            width: `${L.seal.size}px`,
            height: `${L.seal.size}px`,
            objectFit: 'contain',
            pointerEvents: 'none',
            userSelect: 'none',
            display: 'block',
          }}
          draggable={false}
        />
      </div>
    </div>
  );
}
