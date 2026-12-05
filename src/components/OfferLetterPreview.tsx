import { Globe, Mail, MapPin, Phone } from 'lucide-react';
import { CODEX_ENTERPRISE } from '../data/curriculum';
import type { InternshipStudent, WebsiteSettings } from '../types';

interface OfferLetterPreviewProps {
  student: InternshipStudent;
  settings?: Partial<WebsiteSettings>;
}

function formatDateDisplay(input?: string | Date | null): string {
  if (!input) {
    const d = new Date();
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  }
  if (input instanceof Date) {
    return `${String(input.getDate()).padStart(2, '0')}/${String(input.getMonth() + 1).padStart(2, '0')}/${input.getFullYear()}`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(input)) {
    const [y, m, d] = input.split('-');
    return `${d}/${m}/${y}`;
  }
  const parsed = new Date(input);
  if (!Number.isNaN(parsed.getTime())) {
    return `${String(parsed.getDate()).padStart(2, '0')}/${String(parsed.getMonth() + 1).padStart(2, '0')}/${parsed.getFullYear()}`;
  }
  return input;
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

export function OfferLetterPreview({
  student,
  settings,
}: OfferLetterPreviewProps) {
  const issued = parseTimestamp(student.createdAt);
  const startDisp = student.internshipStartDate
    ? formatDateDisplay(student.internshipStartDate)
    : formatDateDisplay(issued);
  const endDisp = student.internshipEndDate
    ? formatDateDisplay(student.internshipEndDate)
    : formatDateDisplay(new Date(issued.getTime() + 28 * 86400000));
  const cleanCode = student.studentCode.replace(/^COD-/i, '').toUpperCase();
  const internId = `CXS/INTERN/${cleanCode}`;

  const companyPhone = settings?.companyPhone || CODEX_ENTERPRISE.phone;
  const companyWebsite = settings?.companyWebsite || CODEX_ENTERPRISE.website;
  const companyEmail = settings?.companyEmail || CODEX_ENTERPRISE.email;
  const companyAddress = settings?.companyAddress || CODEX_ENTERPRISE.address;
  const signatoryName = settings?.signatoryName || CODEX_ENTERPRISE.signatory;
  const citySummary = companyAddress.includes('Kanchipuram')
    ? 'Kanchipuram – 600096, Tamil Nadu, India.'
    : companyAddress;

  return (
    <div className="relative bg-white border border-[#DCE3EE] rounded-xl shadow-lg overflow-hidden max-w-[820px] mx-auto text-[#182030]">
      {/* Giant Background Watermark X */}
      <svg
        viewBox="0 0 400 320"
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-10 w-[72%] max-w-[520px] opacity-95 select-none"
      >
        <polygon points="90,80 142,80 340,280 288,280" fill="#F1F4F8" />
        <polygon points="78,285 130,285 415,10 363,10" fill="#FDF6E2" />
      </svg>

      {/* Header Band */}
      <div className="relative z-10 px-5 sm:px-9 pt-6 sm:pt-8 pb-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          {/* Left: CODEX Winged-X Logo */}
          <div className="flex flex-col items-start">
            <svg
              viewBox="0 0 230 56"
              className="w-48 sm:w-56 h-auto"
              aria-label="Codex Solutions and Technologies Logo"
            >
              <text
                x="0"
                y="44"
                fill="#0D1E44"
                fontFamily="system-ui, -apple-system, sans-serif"
                fontWeight="900"
                fontSize="45"
                letterSpacing="-1"
              >
                CODE
              </text>
              {/* Navy "\" bar */}
              <polygon points="130,11 140,11 171,44 161,44" fill="#0D1E44" />
              {/* Gold overlapping "/" wing */}
              <polygon points="124,46 135,46 184,3 173,3" fill="#EBA816" />
            </svg>
            <div className="text-[11px] sm:text-xs font-semibold tracking-[0.14em] text-[#0D1E44] -mt-1">
              SOLUTIONS AND TECHNOLOGIES
            </div>
            <div className="text-[9px] sm:text-[10px] tracking-[0.22em] text-[#0D1E44]/85 mt-1 font-medium pl-2">
              BUILD &nbsp;•&nbsp; DEVELOP &nbsp;•&nbsp; INNOVATE
            </div>
          </div>

          {/* Right: Contact Info with Circular Navy Icons */}
          <div className="sm:border-l-2 sm:border-[#EBA816] sm:pl-5 space-y-2 text-xs text-[#182030]">
            <div className="flex items-center gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[#0D1E44] text-white flex items-center justify-center shrink-0">
                <Phone className="w-2.5 h-2.5" />
              </span>
              <span className="font-medium tabular-nums">{companyPhone}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[#0D1E44] text-white flex items-center justify-center shrink-0">
                <Globe className="w-2.5 h-2.5" />
              </span>
              <span>{companyWebsite}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[#0D1E44] text-white flex items-center justify-center shrink-0">
                <Mail className="w-2.5 h-2.5" />
              </span>
              <span>{companyEmail}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[#0D1E44] text-white flex items-center justify-center shrink-0">
                <MapPin className="w-2.5 h-2.5" />
              </span>
              <span>{citySummary}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Header Navy Divider + Slanted Right Gold Ribbon */}
      <div className="relative h-[3px] bg-[#0D1E44]">
        <div
          className="absolute right-0 bottom-0 h-2.5 w-32 sm:w-44 bg-[#EBA816]"
          style={{ clipPath: 'polygon(14% 0, 100% 0, 100% 100%, 0 100%)' }}
        />
      </div>

      {/* Main Content */}
      <div className="relative z-10 px-5 sm:px-9 pt-5 pb-7 space-y-6">
        {/* Metadata Row */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs sm:text-[13px]">
          <div className="space-y-1">
            <div>
              <strong className="text-[#0D1E44]">Intern ID:</strong>{' '}
              <span className="font-mono tabular-nums">{internId}</span>
            </div>
            <div>
              <strong className="text-[#0D1E44]">Date of Issue:</strong>{' '}
              <span className="tabular-nums">{formatDateDisplay(issued)}</span>
            </div>
          </div>
          <div className="sm:text-right max-w-xs leading-snug">
            <div className="font-bold text-[#0D1E44]">
              Codex Solutions and Technologies
            </div>
            <div className="text-[#334155] mt-0.5">{companyAddress}</div>
          </div>
        </div>

        {/* Centered Title with Gold Underline */}
        <div className="text-center pt-1">
          <h3 className="inline-block font-display text-xl sm:text-2xl font-extrabold tracking-wide text-[#0D1E44] pb-1.5 border-b-[2.5px] border-[#EBA816]">
            INTERNSHIP OFFER LETTER
          </h3>
        </div>

        {/* Body Text */}
        <div className="space-y-4 text-xs sm:text-[14px] leading-relaxed text-[#1E293B]">
          <p>
            Dear <strong className="text-[#0D1E44]">{student.fullName.toUpperCase()},</strong>
          </p>

          <p>
            We are pleased to offer you the position of{' '}
            <strong className="text-[#0D1E44]">{student.internshipDomain} Intern</strong> at{' '}
            <strong className="text-[#0D1E44]">Codex Solutions and Technologies</strong>. We are
            delighted to welcome you to our internship program and look forward to supporting your
            learning and professional development.
          </p>

          <p>
            This internship is a{' '}
            <strong className="text-[#0D1E44]">1-Month Virtual Internship Program</strong> with an
            effective duration from <strong className="text-[#0D1E44]">{startDisp}</strong> to{' '}
            <strong className="text-[#0D1E44]">{endDisp}</strong> (28-day program period). It is
            designed to provide practical industry exposure, hands-on project experience, and an
            opportunity to enhance your technical and professional skills through structured
            learning and real-world assignments.
          </p>

          <p>
            You are required to log in to the Codex Solutions Internship Portal to access your
            dashboard, complete the assigned tasks, submit your work, and track your internship
            progress. We encourage you to complete all assigned activities with dedication and
            maintain professional conduct throughout the program.
          </p>

          <p>
            Upon successful completion of all assigned tasks and internship requirements within the
            designated period, you will be awarded an Internship Completion Certificate in
            recognition of your successful participation and accomplishments.
          </p>

          <p>
            We are confident that this internship will be a valuable step in your professional
            journey and wish you a rewarding learning experience with Codex Solutions and
            Technologies.
          </p>
        </div>

        {/* Signature, Circular Stamp & MSME Emblem */}
        <div className="pt-8 flex flex-col sm:flex-row sm:items-end justify-between gap-8">
          <div>
            <div className="text-xs sm:text-sm font-bold text-[#0D1E44] mb-2">
              For Codex Solutions and Technologies,
            </div>

            {/* Handwritten Royal Blue Ink Signature SVG */}
            <svg
              viewBox="0 0 210 60"
              className="w-40 h-12 -mb-1"
              aria-label="Authorized Signature Tharun G."
            >
              <path
                d="M8,16 C28,11 54,8 78,9 M42,10 C38,24 33,38 28,48 M44,38 C49,22 55,14 55,11 C53,22 49,35 50,39 C54,32 58,31 60,38 C64,39 70,32 73,33 C69,34 66,40 73,40 C78,40 82,33 84,32 C82,36 84,40 90,38 C95,36 98,31 101,32 C99,37 103,40 109,37 C114,35 117,31 120,32 C119,36 123,39 129,37 M152,14 C139,12 130,24 132,37 C134,48 148,49 154,39 C157,33 147,33 144,34 M154,34 C153,45 150,53 146,58 C156,53 166,49 175,48"
                fill="none"
                stroke="#1E40AF"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="168" cy="39" r="1.9" fill="#1E40AF" />
            </svg>

            <div className="w-48 h-[2px] bg-[#EBA816] mb-1.5" />
            <div className="text-sm font-extrabold text-[#0D1E44] tracking-wide">
              {signatoryName.toUpperCase()}
            </div>
            <div className="text-xs italic text-[#0D1E44]">
              Founder &amp; Chief Executive Officer
            </div>
            <div className="text-[11px] font-bold tracking-wider text-[#B47812] mt-0.5">
              AUTHORIZED SIGNATORY
            </div>
          </div>

          <div className="flex items-center gap-5 sm:gap-7">
            {/* Circular Rubber Stamp SVG */}
            <svg
              viewBox="0 0 120 120"
              className="w-24 h-24 shrink-0"
              aria-label="Codex Solutions Official Stamp"
            >
              <defs>
                <path
                  id="codexOfferStampArc"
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
              >
                <textPath href="#codexOfferStampArc" startOffset="10%">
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
                fontFamily="system-ui, sans-serif"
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
              >
                Kanchipuram
              </text>
            </svg>

            <div className="h-20 w-[1.5px] bg-[#EBA816]" />

            {/* MSME Emblem */}
            <div className="flex flex-col items-center text-center min-w-[118px]">
              <svg
                viewBox="0 0 64 56"
                className="w-11 h-10 mb-0.5"
                aria-label="MSME Registered Emblem"
              >
                <circle cx="22" cy="14" r="6" fill="#B8862A" />
                <circle cx="42" cy="14" r="6" fill="#B8862A" />
                <circle cx="32" cy="10" r="7.5" fill="#C99636" />
                <rect x="20" y="16" width="24" height="19" rx="5" fill="#B8862A" />
                <rect x="14" y="34" width="36" height="6" rx="2" fill="#D9AA44" />
                <circle cx="32" cy="37" r="2.3" fill="#8C6218" />
                <path d="M16,42 L48,42 L32,52 Z" fill="#B8862A" />
              </svg>
              <div className="text-xl font-black tracking-wide text-[#0D1E44] leading-none">
                MSME
              </div>
              <div className="w-full h-[1.5px] bg-[#0D1E44] my-1" />
              <div className="text-[7px] font-bold tracking-wider text-[#0D1E44] uppercase">
                MICRO, SMALL &amp; MEDIUM ENTERPRISES
              </div>
              <div className="text-[8px] font-medium text-[#334155]">
                सूक्ष्म, लघु एवं मध्यम उद्यम
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Services Line */}
        <div className="pt-6 pb-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] sm:text-xs font-medium text-[#0D1E44]">
          <span>Web Development</span>
          <span className="text-[#EBA816] font-bold">|</span>
          <span>App Development</span>
          <span className="text-[#EBA816] font-bold">|</span>
          <span>Cloud Solutions</span>
          <span className="text-[#EBA816] font-bold">|</span>
          <span>IT Consulting</span>
          <span className="text-[#EBA816] font-bold">|</span>
          <span>Training &amp; Internships</span>
        </div>
      </div>

      {/* Bottom Sweeping Gold & Navy Corner Accent */}
      <div className="relative h-7 bg-white">
        <div
          className="absolute right-0 bottom-0 h-7 w-52 sm:w-72 bg-[#EBA816]"
          style={{ clipPath: 'polygon(22% 100%, 100% 0, 100% 100%)' }}
        />
        <div
          className="absolute right-0 bottom-0 h-5 w-40 sm:w-56 bg-[#0D1E44]"
          style={{ clipPath: 'polygon(28% 100%, 100% 0, 100% 100%)' }}
        />
      </div>
    </div>
  );
}
