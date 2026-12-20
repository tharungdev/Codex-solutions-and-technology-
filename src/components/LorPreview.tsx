import { useEffect, useRef, useState } from 'react';
import { Globe, Mail, MapPin, Phone } from 'lucide-react';
import { BRAND_ASSETS, CODEX_ENTERPRISE } from '../data/curriculum';
import { resolveLorDocument } from '../utils/lorContent';
import type {
  RecommendationLetter,
  TaskSubmission,
  WebsiteSettings,
} from '../types';

interface LorPreviewProps {
  lor: RecommendationLetter;
  settings?: Partial<WebsiteSettings>;
  tasks?: TaskSubmission[];
}

const LOGICAL_WIDTH = 794;
const LOGICAL_HEIGHT = 1123;

export function LorPreview({ lor, settings, tasks }: LorPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) {
        setScale(Math.min(1, w / LOGICAL_WIDTH));
      }
    };
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const doc = resolveLorDocument(lor, settings, tasks);
  const formattedRightAddr = doc.companyAddress.includes('Gandhi Street,')
    ? doc.companyAddress.replace('Gandhi Street, ', 'Gandhi Street,\n')
    : doc.companyAddress;

  return (
    <div
      ref={containerRef}
      className="w-full overflow-hidden rounded-2xl border border-[#E5DCE6] bg-[#F7F4F7] p-2 sm:p-4 shadow-sm"
    >
      <div
        className="mx-auto relative"
        style={{
          width: `${Math.round(LOGICAL_WIDTH * scale)}px`,
          height: `${Math.round(LOGICAL_HEIGHT * scale)}px`,
        }}
      >
        <div
          className="relative bg-white text-[#1E293B] shadow-[0_14px_40px_rgba(11,35,81,0.12)] border border-[#D4A024]/45 overflow-hidden select-text origin-top-left"
          style={{
            width: `${LOGICAL_WIDTH}px`,
            height: `${LOGICAL_HEIGHT}px`,
            transform: `scale(${scale})`,
            fontFamily: "'Inter', 'Helvetica Neue', Arial, sans-serif",
          }}
        >
          {/* Subtle Background CODEX Winged-X Watermark */}
          <svg
            viewBox="0 0 794 1123"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <polygon points="310,610 375,610 645,890 580,890" fill="#F2F4F8" />
            <polygon points="285,896 350,896 794,495 794,442" fill="#FDF7E6" />
          </svg>

          {/* Top Burgundy & Gold Accent Strip */}
          <div className="relative z-10 h-2.5 w-full bg-gradient-to-r from-[#0B2351] via-[#9A144A] to-[#D4A024]" />

          {/* Letterhead Header */}
          <div className="relative z-10 px-12 pt-7 pb-5 flex items-center justify-between gap-6">
            <div>
              <div className="flex items-center">
                <span
                  className="text-[36px] font-black tracking-[0.06em] text-[#0B2351] leading-none"
                  style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif" }}
                >
                  CODE
                </span>
                <svg
                  viewBox="0 0 64 52"
                  className="w-11 h-9 -ml-0.5 shrink-0"
                  aria-hidden="true"
                >
                  <polygon points="8,7 19,7 44,45 33,45" fill="#0B2351" />
                  <polygon points="5,45 15,45 58,3 48,3" fill="#D4A024" />
                  <polygon points="15,45 21,45 60,7 56,5" fill="#F0C85A" />
                </svg>
              </div>
              <div className="text-[11px] font-bold tracking-[0.22em] text-[#0B2351] mt-1">
                SOLUTIONS AND TECHNOLOGIES
              </div>
              <div className="text-[9px] font-semibold tracking-[0.26em] text-[#9A144A] mt-1">
                BUILD &nbsp;•&nbsp; DEVELOP &nbsp;•&nbsp; INNOVATE
              </div>
            </div>

            <div className="w-[1.5px] h-20 bg-[#D4A024]/80 shrink-0" />

            <div className="space-y-1.5 text-[11px] text-[#334155] min-w-[245px]">
              <div className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#0B2351] text-white flex items-center justify-center shrink-0">
                  <Phone className="w-2.5 h-2.5" />
                </span>
                <span className="font-medium">{doc.companyPhone}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#0B2351] text-white flex items-center justify-center shrink-0">
                  <Globe className="w-2.5 h-2.5" />
                </span>
                <span className="font-medium">{doc.companyWebsite}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#0B2351] text-white flex items-center justify-center shrink-0">
                  <Mail className="w-2.5 h-2.5" />
                </span>
                <span className="font-medium">{doc.companyEmail}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#0B2351] text-white flex items-center justify-center shrink-0">
                  <MapPin className="w-2.5 h-2.5" />
                </span>
                <span className="font-medium">{doc.citySummary}</span>
              </div>
            </div>
          </div>

          {/* Navy Divider + Gold Ribbon Tab */}
          <div className="relative z-10 h-[2px] w-full bg-[#0B2351]">
            <div
              className="absolute right-0 -top-[7px] h-[7px] w-32 bg-[#D4A024]"
              style={{ clipPath: 'polygon(12px 0, 100% 0, 100% 100%, 0 100%)' }}
            />
          </div>

          {/* Document Metadata Row */}
          <div className="relative z-10 px-12 pt-5 pb-3 flex items-start justify-between gap-6 text-[11.5px]">
            <div className="space-y-1">
              <div>
                <span className="font-bold text-[#0B2351]">LOR Reference:</span>{' '}
                <span className="font-mono font-semibold text-[#1E293B]">
                  {doc.lorCode}
                </span>
              </div>
              <div>
                <span className="font-bold text-[#0B2351]">Intern ID:</span>{' '}
                <span className="font-mono text-[#334155]">{doc.studentCode}</span>
              </div>
              {doc.certificateIdDisplay && (
                <div>
                  <span className="font-bold text-[#0B2351]">Certificate ID:</span>{' '}
                  <span className="font-mono text-[#334155]">
                    {doc.certificateIdDisplay}
                  </span>
                </div>
              )}
              <div>
                <span className="font-bold text-[#0B2351]">Date of Issue:</span>{' '}
                <span className="text-[#334155]">{doc.issuedDisplay}</span>
              </div>
            </div>

            <div className="text-right max-w-[290px]">
              <div className="font-bold text-[#0B2351] text-[12.5px]">
                Codex Solutions and Technologies
              </div>
              <div className="text-[11px] text-[#475569] whitespace-pre-line leading-relaxed mt-0.5">
                {formattedRightAddr}
              </div>
            </div>
          </div>

          {/* Title Banner */}
          <div className="relative z-10 px-12 pt-3 pb-4 text-center">
            <h2
              className="text-[23px] font-extrabold tracking-[0.12em] text-[#0B2351] uppercase"
              style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif" }}
            >
              LETTER OF RECOMMENDATION
            </h2>
            <div className="mx-auto mt-2 flex items-center justify-center gap-2">
              <div className="h-[2px] w-28 bg-gradient-to-r from-transparent to-[#D4A024]" />
              <div className="w-2 h-2 rotate-45 bg-[#9A144A]" />
              <div className="h-[2px] w-28 bg-gradient-to-l from-transparent to-[#D4A024]" />
            </div>
          </div>

          {/* Letter Body */}
          <div className="relative z-10 px-12 pt-2 space-y-3.5 text-[13px] leading-[1.68] text-[#1E293B]">
            <p className="font-bold text-[#0B2351] tracking-wide">
              TO WHOM IT MAY CONCERN,
            </p>

            <p>
              It is our pleasure to formally recommend{' '}
              <strong className="text-[#0B2351]">{doc.studentName.toUpperCase()}</strong>{' '}
              (Intern ID: <strong className="text-[#0B2351]">{doc.studentCode}</strong>
              {doc.college ? `, ${doc.college}` : ''}), who successfully completed the{' '}
              <strong className="text-[#0B2351]">
                {doc.internshipDomain} Internship Program
              </strong>{' '}
              at <strong className="text-[#0B2351]">Codex Solutions and Technologies</strong>{' '}
              from <strong className="text-[#0B2351]">{doc.startDisplay}</strong> to{' '}
              <strong className="text-[#0B2351]">{doc.endDisplay}</strong> (
              {doc.durationLabel}).
            </p>

            <p>
              During this structured internship, {doc.studentName} fulfilled all{' '}
              <strong className="text-[#0B2351]">
                {doc.approvedTasksCount} verified project submission milestones
              </strong>{' '}
              within the <strong className="text-[#0B2351]">{doc.internshipDomain}</strong>{' '}
              track, demonstrating consistent technical execution, structured problem
              solving, and reliable adherence to review standards.
            </p>

            {doc.approvedTaskTitles.length > 0 && (
              <div className="rounded-xl border border-[#E6DFEA] bg-[#FAF8FB] px-4 py-3">
                <div className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#9A144A] mb-1.5">
                  Verified Completed Project Modules ({doc.approvedTasksCount})
                </div>
                <ul className="grid grid-cols-1 gap-1 text-[12px] text-[#334155]">
                  {doc.approvedTaskTitles.map((title, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#D4A024] shrink-0" />
                      <span>{title}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p>
              <strong className="text-[#0B2351]">Program Evaluation:</strong>{' '}
              {doc.mentorEvaluation}
            </p>

            <p>
              Based on their verified completion of our internship curriculum, we
              recommend <strong className="text-[#0B2351]">{doc.studentName}</strong> for{' '}
              <strong className="text-[#0B2351]">{doc.purpose}</strong> and wish them
              continued growth in their academic and professional journey. For official
              credential confirmation, please contact{' '}
              <strong className="text-[#0B2351]">{doc.companyEmail}</strong>
              {doc.certificateIdDisplay
                ? ` or verify Certificate ID ${doc.certificateIdDisplay} at ${doc.companyWebsite}/verify-certificate.`
                : '.'}
            </p>
          </div>

          {/* Signature, Circular Seal, MSME & StartupTN Footer Accreditation Block */}
          <div className="absolute left-0 right-0 bottom-12 z-10 px-12">
            <div className="flex items-end justify-between gap-4 pt-3 border-t border-[#E6DFEA]">
              {/* Signatory */}
              <div className="w-[215px]">
                <div className="text-[11px] font-bold text-[#0B2351]">
                  For Codex Solutions and Technologies,
                </div>
                <img
                  src={BRAND_ASSETS.signature}
                  alt="Authorized Signature — Tharun G."
                  className="mt-1.5 mb-0.5 h-11 w-auto object-contain object-left select-none"
                  draggable={false}
                />
                <div className="h-[1.5px] w-44 bg-[#D4A024]" />
                <div className="mt-1.5 text-[11.5px] font-extrabold text-[#0B2351] tracking-wide">
                  {doc.signatoryName.toUpperCase()}
                </div>
                <div className="text-[10px] italic text-[#475569]">
                  {doc.signatoryTitle}
                </div>
                <div className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#A87616] mt-0.5">
                  AUTHORIZED SIGNATORY
                </div>
              </div>

              {/* Official Circular Codex Seal */}
              <div className="shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 110 110" className="w-[92px] h-[92px]" aria-label="Codex Official Seal">
                  <circle cx="55" cy="55" r="50" fill="none" stroke="#1E3C7A" strokeWidth="2.4" />
                  <circle cx="55" cy="55" r="45.5" fill="none" stroke="#D4A024" strokeWidth="1" />
                  <circle cx="55" cy="55" r="32" fill="none" stroke="#1E3C7A" strokeWidth="1.2" />
                  <defs>
                    <path id="lorTopArc" d="M 16,55 A 39,39 0 1,1 94,55" />
                    <path id="lorBotArc" d="M 92,58 A 37,37 0 1,1 18,58" />
                  </defs>
                  <text fill="#1E3C7A" fontSize="6.7" fontWeight="700" letterSpacing="1.1">
                    <textPath href="#lorTopArc" startOffset="50%" textAnchor="middle">
                      CODEX SOLUTIONS &amp; TECH
                    </textPath>
                  </text>
                  <text fill="#1E3C7A" fontSize="6.2" fontWeight="700" letterSpacing="1.1">
                    <textPath href="#lorBotArc" startOffset="50%" textAnchor="middle">
                      VERIFIED • KANCHIPURAM
                    </textPath>
                  </text>
                  <text x="55" y="53" textAnchor="middle" fill="#0B2351" fontSize="11.5" fontWeight="900" letterSpacing="0.8">
                    CODEX
                  </text>
                  <text x="55" y="64" textAnchor="middle" fill="#A87616" fontSize="6.2" fontWeight="700" letterSpacing="0.8">
                    OFFICIAL LOR
                  </text>
                </svg>
              </div>

              <div className="w-[1px] h-20 bg-[#D4A024]/70 shrink-0" />

              {/* MSME Official Logo */}
              <div className="flex flex-col items-center text-center w-[112px]">
                <img
                  src={BRAND_ASSETS.msmeOfficial}
                  alt="MSME Registered"
                  loading="lazy"
                  decoding="async"
                  className="h-12 w-auto object-contain"
                />
                <div className="mt-1 text-[7.5px] font-bold text-[#475569] tracking-tight">
                  {CODEX_ENTERPRISE.udyamNumber}
                </div>
              </div>

              <div className="w-[1px] h-20 bg-[#D4A024]/70 shrink-0" />

              {/* StartupTN Official Logo */}
              <div className="flex flex-col items-center text-center w-[138px]">
                <img
                  src={BRAND_ASSETS.startupTn}
                  alt="StartupTN"
                  loading="lazy"
                  decoding="async"
                  className="h-10 w-auto object-contain"
                />
                <div className="mt-1.5 text-[7.5px] font-bold text-[#475569] tracking-tight">
                  TAMIL NADU STARTUP ECOSYSTEM
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Navy & Gold Ribbon Footer */}
          <div className="absolute bottom-0 left-0 right-0 z-10">
            <div className="h-1 bg-[#D4A024]" />
            <div className="bg-[#0B2351] px-8 py-2.5 text-center text-[10px] text-white/95 tracking-wide">
              Codex Solutions and Technologies &nbsp;•&nbsp; {doc.companyWebsite} &nbsp;•&nbsp;{' '}
              {doc.companyEmail}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
