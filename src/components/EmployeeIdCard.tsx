import { useEffect, useState } from 'react';
import { ShieldCheck, ShieldOff } from 'lucide-react';
import {
  generateEmployeeQrDataUrl,
  getEmployeePhotoDataUrl,
  type EmployeeRecord,
} from '../utils/employees';

interface EmployeeIdCardProps {
  employee: EmployeeRecord;
  photoSrc?: string;
  qrDataUrl?: string;
  className?: string;
}

function getInitials(name: string): string {
  const parts = name
    .replace(/\./g, ' ')
    .split(/\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return 'CS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function EmployeeIdCard({
  employee,
  photoSrc: photoSrcProp,
  qrDataUrl: qrDataUrlProp,
  className = '',
}: EmployeeIdCardProps) {
  const [qrUrl, setQrUrl] = useState(qrDataUrlProp || '');
  const [photoSrc, setPhotoSrc] = useState(photoSrcProp || '');

  useEffect(() => {
    let active = true;
    if (qrDataUrlProp) {
      setQrUrl(qrDataUrlProp);
      return;
    }
    generateEmployeeQrDataUrl(employee.employeeId, 600)
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {
        if (active) setQrUrl('');
      });
    return () => {
      active = false;
    };
  }, [employee.employeeId, qrDataUrlProp]);

  useEffect(() => {
    let active = true;
    if (photoSrcProp !== undefined) {
      setPhotoSrc(photoSrcProp);
      return;
    }
    if (!employee.hasPhoto) {
      setPhotoSrc('');
      return;
    }
    getEmployeePhotoDataUrl(employee)
      .then((src) => {
        if (active) setPhotoSrc(src);
      })
      .catch(() => {
        if (active) setPhotoSrc('');
      });
    return () => {
      active = false;
    };
  }, [employee, photoSrcProp]);

  const isActive = employee.status === 'active';
  const nameLen = employee.fullName.trim().length;
  const nameClass =
    nameLen > 24
      ? 'text-[15px] leading-tight'
      : nameLen > 16
        ? 'text-[17px] leading-tight'
        : 'text-[19px] leading-tight';

  return (
    <div
      className={`relative w-[300px] sm:w-[320px] aspect-[54/85.6] rounded-[18px] p-[2px] shadow-[0_24px_60px_rgba(0,0,0,0.55)] select-none ${className}`}
      style={{
        background:
          'linear-gradient(145deg, #F5D77A 0%, #B38728 28%, #5D4310 52%, #E5C158 76%, #A67C22 100%)',
      }}
      role="region"
      aria-label={`Employee ID card for ${employee.fullName}`}
    >
      {/* Inner obsidian black card body */}
      <div className="relative h-full w-full rounded-[16px] overflow-hidden bg-[#090B0F] flex flex-col justify-between">
        {/* Subtle metallic crown bar */}
        <div
          className="h-2 w-full shrink-0"
          style={{
            background:
              'linear-gradient(90deg, #9A711D 0%, #F5D77A 35%, #D4AF37 60%, #FBF0B7 82%, #A67C22 100%)',
          }}
        />

        {/* Subtle geometric dark luxury accents */}
        <div
          className="pointer-events-none absolute -top-12 -left-12 w-40 h-40 rounded-full opacity-20"
          style={{
            background:
              'radial-gradient(circle, rgba(212,175,55,0.45) 0%, transparent 70%)',
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-16 -right-12 w-44 h-44 rounded-full opacity-15"
          style={{
            background:
              'radial-gradient(circle, rgba(245,215,122,0.4) 0%, transparent 70%)',
          }}
          aria-hidden="true"
        />

        {/* Inner hairline gold border */}
        <div
          className="pointer-events-none absolute inset-[6px] rounded-[12px] border border-[#D4AF37]/35"
          aria-hidden="true"
        />

        {/* Card content */}
        <div className="relative z-10 flex-1 px-5 pt-2.5 pb-2 flex flex-col items-center justify-between text-center">
          {/* Lanyard slot */}
          <div className="w-12 h-2 rounded-full bg-black border border-[#D4AF37]/60 mb-1.5" />

          {/* Header: Official Logo + Company Name */}
          <div className="w-full flex items-center gap-3 pb-2.5 border-b border-[#D4AF37]/35">
            <img
              src="/codex-logo.svg"
              alt="Codex Skills and Technologies logo"
              className="w-10 h-10 rounded-lg border border-[#D4AF37]/60 bg-white/5 shrink-0 object-cover"
            />
            <div className="text-left min-w-0">
              <div className="font-display font-extrabold text-[12.5px] leading-tight tracking-wide text-white truncate">
                CODEX SKILLS
              </div>
              <div className="text-[8.5px] font-bold tracking-[0.18em] text-[#E5C158] leading-tight">
                AND TECHNOLOGIES
              </div>
              <div className="text-[7px] font-mono tracking-[0.16em] text-zinc-400 mt-0.5 uppercase">
                Official Employee ID
              </div>
            </div>
          </div>

          {/* Photo Frame + Status Pill */}
          <div className="relative mt-2.5 mb-2 flex flex-col items-center">
            <div
              className="w-[104px] h-[104px] sm:w-[110px] sm:h-[110px] rounded-full p-[3px] shadow-[0_0_24px_rgba(212,175,55,0.28)]"
              style={{
                background:
                  'linear-gradient(145deg, #F5D77A 0%, #B38728 50%, #FBF0B7 100%)',
              }}
            >
              <div className="w-full h-full rounded-full overflow-hidden bg-[#151921] border-2 border-[#090B0F] flex items-center justify-center">
                {photoSrc ? (
                  <img
                    src={photoSrc}
                    alt={employee.fullName}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <span className="font-display font-bold text-3xl text-[#E5C158] tracking-wider">
                    {getInitials(employee.fullName)}
                  </span>
                )}
              </div>
            </div>

            <div
              className={`-mt-3 px-3 py-0.5 rounded-full text-[9px] font-mono font-bold tracking-[0.16em] uppercase inline-flex items-center gap-1 border shadow-md ${
                isActive
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-400/70'
                  : 'bg-rose-950 text-rose-300 border-rose-400/70'
              }`}
            >
              {isActive ? (
                <ShieldCheck className="w-2.5 h-2.5" />
              ) : (
                <ShieldOff className="w-2.5 h-2.5" />
              )}
              <span>{isActive ? 'ACTIVE' : 'INACTIVE'}</span>
            </div>
          </div>

          {/* Identity Block */}
          <div className="w-full px-1">
            <div
              className={`font-display font-extrabold text-white tracking-wide uppercase break-words ${nameClass}`}
            >
              {employee.fullName}
            </div>
            <div className="mt-1 text-[10px] font-bold tracking-[0.14em] text-[#E5C158] uppercase leading-snug break-words">
              {employee.designation}
            </div>
          </div>

          {/* Metallic Info Box */}
          <div className="w-full mt-2 rounded-xl border border-[#D4AF37]/45 bg-[#12161E]/95 px-3 py-2">
            <div className="text-[7.5px] font-mono tracking-[0.2em] text-zinc-400 uppercase">
              Employee ID
            </div>
            <div className="font-mono font-bold text-[13.5px] sm:text-[14.5px] tracking-[0.06em] text-[#F5D77A] mt-0.5">
              {employee.employeeId}
            </div>
            <div className="mt-1 pt-1 border-t border-[#D4AF37]/20 flex items-center justify-center gap-3 text-[8.5px] font-mono text-zinc-300 uppercase tracking-wider">
              <span>Age: {employee.age}</span>
              <span className="text-[#D4AF37]">•</span>
              <span>{employee.employeeType}</span>
            </div>
          </div>

          {/* Embedded QR Code */}
          <div className="mt-2.5 flex flex-col items-center">
            <div className="w-[82px] h-[82px] sm:w-[88px] sm:h-[88px] rounded-xl bg-white p-1.5 border-2 border-[#D4AF37] shadow-md flex items-center justify-center">
              {qrUrl ? (
                <img
                  src={qrUrl}
                  alt={`QR verification code for ${employee.employeeId}`}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full rounded bg-zinc-100 animate-pulse" />
              )}
            </div>
            <div className="mt-1.5 text-[7.5px] font-mono font-bold tracking-[0.18em] text-[#E5C158] uppercase">
              Scan to Verify Authenticity
            </div>
          </div>
        </div>

        {/* Bottom metallic footer strip */}
        <div
          className="py-1.5 px-3 text-center shrink-0"
          style={{
            background:
              'linear-gradient(90deg, #9A711D 0%, #F5D77A 35%, #D4AF37 60%, #FBF0B7 82%, #A67C22 100%)',
          }}
        >
          <div className="font-mono font-bold text-[8px] tracking-[0.08em] text-[#090B0F] truncate">
            codexskillsandtechnologies.in/team/{employee.employeeId}
          </div>
        </div>
      </div>
    </div>
  );
}
