import { Award, CheckCircle2, ShieldCheck, X } from 'lucide-react';
import type { CertificatePreference } from '../types';

interface CertificateNoticeModalProps {
  open: boolean;
  certificateFeeInr: number;
  onClose: () => void;
  onChoose: (preference: Exclude<CertificatePreference, 'undecided'>) => void;
}

export function CertificateNoticeModal({
  open,
  certificateFeeInr,
  onClose,
  onChoose,
}: CertificateNoticeModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#07142B]/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="certificate-notice-title"
    >
      <div className="codex-modal-enter bg-white border border-[#C9A23F]/45 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden my-6">
        {/* Top Navy & Gold Accent Strip */}
        <div className="bg-gradient-to-r from-[#07142B] via-[#0B1F44] to-[#132D5E] px-6 py-5 text-white flex items-start justify-between gap-4 border-b-2 border-[#C9A23F]">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#C9A23F]/15 border border-[#C9A23F]/60 text-[#E2BE5B] flex items-center justify-center shrink-0">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#E2BE5B] font-semibold mb-1">
                CODEX SOLUTIONS AND TECHNOLOGIES
              </div>
              <h2
                id="certificate-notice-title"
                className="font-display text-lg sm:text-xl font-bold tracking-tight text-white leading-snug"
              >
                Important Note – Optional Certificate Processing
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close certificate processing notice"
            className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Clean White Corporate Body */}
        <div className="p-6 sm:p-7 space-y-5 bg-white">
          <div className="rounded-xl border border-[#E2D3AA] bg-[#FDF8EC] px-4 py-3.5 text-sm text-[#0B1F44] leading-relaxed">
            &ldquo;Note: Certificate processing is optional. If you wish to receive your completion certificate after successfully finishing the internship, a small administrative processing fee of{' '}
            <strong className="text-[#0B1F44] font-extrabold tabular-nums">
              ₹{certificateFeeInr}
            </strong>{' '}
            will apply.&rdquo;
          </div>

          <ul className="space-y-2.5 text-sm text-[#334155]">
            {[
              'Internship participation is free.',
              'A certificate is optional.',
              `The ₹${certificateFeeInr} fee applies only if the student chooses to receive the completion certificate.`,
              'Students can complete the internship without purchasing a certificate.',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#C9A23F] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 flex items-center gap-2.5 text-xs text-[#475569]">
            <ShieldCheck className="w-4 h-4 text-[#0B1F44] shrink-0" />
            <span>
              No payment is collected during registration. Optional fee processing unlocks only after completing all required internship tasks.
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="button"
              onClick={() => onChoose('free_only')}
              className="flex-1 py-3 px-4 rounded-xl border-2 border-[#0B1F44] bg-white hover:bg-[#F1F5FB] text-[#0B1F44] text-xs sm:text-sm font-bold transition-colors cursor-pointer text-center"
            >
              Continue with Free Internship
            </button>
            <button
              type="button"
              onClick={() => onChoose('requested')}
              className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-[#0B1F44] to-[#132D5E] hover:opacity-95 text-white border border-[#C9A23F]/60 text-xs sm:text-sm font-bold shadow-md transition-opacity cursor-pointer text-center"
            >
              I Understand – Optional Certificate
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
