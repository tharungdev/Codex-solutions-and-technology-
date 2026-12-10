import {
  ArrowRight,
  Award,
  CheckCircle2,
  FileText,
  Plus,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { formatCertificateIdDisplay } from '../../data/curriculum';

interface CertificateLorUnlockModalProps {
  open: boolean;
  mode: 'unlocked' | 'eligible';
  studentName: string;
  certificateId?: string;
  lorCode?: string;
  feeInr?: number;
  onClose: () => void;
  onOpenCertificate: () => void;
  onOpenLor: () => void;
}

export function CertificateLorUnlockModal({
  open,
  mode,
  studentName,
  certificateId,
  lorCode,
  feeInr = 100,
  onClose,
  onOpenCertificate,
  onOpenLor,
}: CertificateLorUnlockModalProps) {
  if (!open) return null;

  const isUnlocked = mode === 'unlocked';
  const formattedCertId = certificateId
    ? formatCertificateIdDisplay(certificateId)
    : '';
  const firstName = studentName.trim().split(/\s+/)[0] || studentName;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040917]/80 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="codex-cert-lor-modal-title"
    >
      <div className="relative w-full max-w-[460px] rounded-[26px] bg-gradient-to-b from-[#0A1530] via-[#071024] to-[#050B1A] p-[1.5px] shadow-[0_24px_80px_rgba(0,0,0,0.65)] my-auto">
        {/* Outer gold rim highlight */}
        <div className="relative rounded-[25px] border border-[#D4A024]/65 bg-gradient-to-b from-[#0C1938] via-[#081228] to-[#050C1D] px-5 pt-7 pb-6 sm:px-7 sm:pt-8 sm:pb-7 overflow-hidden">
          {/* Subtle top golden radial glow */}
          <div
            className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-80 h-44 rounded-full blur-3xl opacity-35"
            style={{
              background:
                'radial-gradient(circle, rgba(245,196,81,0.85) 0%, rgba(154,20,74,0.25) 55%, transparent 75%)',
            }}
          />

          {/* Subtle corner golden shimmer lines */}
          <div className="pointer-events-none absolute top-0 left-10 right-10 h-[1.5px] bg-gradient-to-r from-transparent via-[#F5C451] to-transparent opacity-90" />
          <div className="pointer-events-none absolute bottom-0 left-12 right-12 h-[1px] bg-gradient-to-r from-transparent via-[#D4A024]/70 to-transparent" />

          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup"
            className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-full bg-white text-[#0B1835] hover:bg-[#F8FAFC] shadow-md flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>

          {/* Header */}
          <div className="relative z-10 text-center">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#F5C451]">
              <Sparkles className="w-3.5 h-3.5" />
              {isUnlocked
                ? `CONGRATULATIONS, ${firstName.toUpperCase()}`
                : 'YOU CAN NOW CLAIM'}
            </div>

            <h2
              id="codex-cert-lor-modal-title"
              className="mt-2 font-display text-[30px] sm:text-[34px] font-black tracking-[0.06em] text-white leading-[1.06]"
            >
              CERTIFICATE
            </h2>
            <div className="mt-1 flex items-center justify-center gap-2.5">
              <span className="w-8 h-8 rounded-full border-2 border-[#E7B53E] bg-[#162244] text-[#F5C451] flex items-center justify-center shadow-[0_0_16px_rgba(245,196,81,0.35)]">
                <Plus className="w-4 h-4 stroke-[3]" />
              </span>
              <span className="font-display text-[32px] sm:text-[36px] font-black tracking-[0.08em] bg-gradient-to-b from-[#FCE18A] via-[#EAB73D] to-[#C88B14] bg-clip-text text-transparent leading-none">
                LOR
              </span>
            </div>

            {/* Banner Strip */}
            <div className="mt-3.5 mx-auto inline-flex items-center justify-center rounded-xl border border-[#3B5998]/60 bg-[#132652]/85 px-3.5 py-2 text-[11px] sm:text-[12px] font-bold tracking-[0.08em] text-white shadow-inner">
              {isUnlocked
                ? 'YOUR CERTIFICATE & LETTER OF RECOMMENDATION ARE READY!'
                : `UNLOCK BOTH WITH ₹${feeInr} PROCESSING FEE`}
            </div>

            <p className="mt-3 text-xs sm:text-[13px] leading-relaxed text-[#CBD5E1] max-w-sm mx-auto">
              {isUnlocked
                ? 'Congratulations! Your Certificate and Letter of Recommendation Are Ready! Both verified Codex Solutions credentials are unlocked for PDF & PNG download.'
                : 'You have completed all 5 internship modules. Complete the one-time verification fee to unlock both your QR-verified Certificate and official Letter of Recommendation.'}
            </p>
          </div>

          {/* Two Separate Feature Panels with + Connector */}
          <div className="relative z-10 mt-5 grid grid-cols-2 gap-3 sm:gap-3.5 items-stretch">
            {/* Certificate Panel */}
            <div className="rounded-2xl border border-[#3B5CA8]/55 bg-gradient-to-b from-[#10204A]/90 to-[#09132B]/95 p-3.5 sm:p-4 text-center flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-gradient-to-b from-[#2B4EA2] to-[#162B66] border border-[#6C93EA]/60 flex items-center justify-center text-white shadow-[0_0_20px_rgba(79,129,240,0.45)]">
                <Award className="w-6 h-6" />
              </div>
              <div className="mt-3 text-xs sm:text-[13px] font-extrabold tracking-[0.08em] text-[#7DA8FF] uppercase">
                CERTIFICATE
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[#CBD5E1]">
                QR-verified A4 landscape internship certificate with MSME &amp; StartupTN accreditation.
              </p>
              {isUnlocked && formattedCertId && (
                <div className="mt-auto pt-2.5 w-full">
                  <div className="rounded-lg bg-[#081228] border border-[#2C4786]/60 px-2 py-1 font-mono text-[10px] text-[#93C5FD] truncate">
                    {formattedCertId}
                  </div>
                </div>
              )}
            </div>

            {/* Center Plus Connector */}
            <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#09132A] border-2 border-[#E5B23A] text-[#F5C451] flex items-center justify-center shadow-[0_0_18px_rgba(245,196,81,0.45)]">
              <Plus className="w-4 h-4 stroke-[3]" />
            </div>

            {/* LOR Panel */}
            <div className="rounded-2xl border border-[#D4A024]/55 bg-gradient-to-b from-[#261F14]/85 to-[#0D1324]/95 p-3.5 sm:p-4 text-center flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-gradient-to-b from-[#F5C451] to-[#C68A13] border border-[#FCE69B] flex items-center justify-center text-[#0A142D] shadow-[0_0_20px_rgba(245,196,81,0.45)]">
                <FileText className="w-6 h-6" />
              </div>
              <div className="mt-3 text-xs sm:text-[13px] font-extrabold tracking-[0.06em] text-[#F5C451] uppercase leading-tight">
                LETTER OF RECOMMENDATION
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[#E2E8F0]">
                Signed official Codex Solutions LOR tailored to your completed modules in PDF &amp; PNG.
              </p>
              {isUnlocked && lorCode && (
                <div className="mt-auto pt-2.5 w-full">
                  <div className="rounded-lg bg-[#0A1120] border border-[#D4A024]/45 px-2 py-1 font-mono text-[10px] text-[#FDE68A] truncate">
                    {lorCode}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Highlight Status Bar */}
          <div className="relative z-10 mt-4 rounded-xl border border-[#D4A024]/40 bg-[#0D1936]/90 px-3.5 py-2.5 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#E5A92A]/20 border border-[#E5A92A]/60 text-[#F5C451] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0 text-left">
              <div className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#F5C451]">
                {isUnlocked
                  ? 'BOTH CREDENTIALS UNLOCKED'
                  : 'COMPLETE NOW & UNLOCK BOTH'}
              </div>
              <div className="text-[11px] text-[#CBD5E1]">
                {isUnlocked
                  ? 'Verified by Codex Solutions and Technologies • Download anytime.'
                  : 'One verified payment unlocks both your Certificate and LOR automatically.'}
              </div>
            </div>
          </div>

          {/* Mini Trust Row */}
          <div className="relative z-10 mt-3 flex items-center justify-center gap-4 text-[11px] text-[#94A3B8]">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#F5C451]" />
              Verified
            </span>
            <span className="text-white/20">|</span>
            <span>PDF &amp; PNG Ready</span>
            <span className="text-white/20">|</span>
            <span>Codex Official</span>
          </div>

          {/* Primary Gold CTA + Secondary Quick Jump */}
          <div className="relative z-10 mt-5 space-y-2.5">
            <button
              type="button"
              onClick={onOpenCertificate}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#E5A01D] via-[#F2B830] to-[#DF9312] hover:from-[#F2B129] hover:to-[#E89F1B] text-[#0B162E] font-extrabold text-sm py-3.5 px-5 shadow-[0_10px_28px_rgba(232,165,24,0.38)] transition-all cursor-pointer"
            >
              {isUnlocked ? 'Open Certificate & LOR' : 'Open Certificate Tab'}
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </button>

            {isUnlocked && (
              <button
                type="button"
                onClick={onOpenLor}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4A024]/50 bg-white/5 hover:bg-white/10 text-[#FDE68A] font-semibold text-xs py-2.5 px-4 transition-colors cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                Go Directly to Letter of Recommendation
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
