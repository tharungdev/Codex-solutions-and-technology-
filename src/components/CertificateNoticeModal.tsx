import { Award, CheckCircle2, Compass, ShieldCheck, X } from 'lucide-react';

interface CertificateNoticeModalProps {
  open: boolean;
  certificateFeeInr: number;
  onClose: () => void;
  onContinueRegistration: () => void;
  onExploreInternship: () => void;
}

export function CertificateNoticeModal({
  open,
  certificateFeeInr,
  onClose,
  onContinueRegistration,
  onExploreInternship,
}: CertificateNoticeModalProps) {
  if (!open) return null;

  const bulletPoints = [
    'Internship registration is 100% FREE.',
    'No registration fee or upfront payment.',
    'Complete all assigned internship tasks.',
    `After successfully completing all required tasks, a ₹${certificateFeeInr} certificate processing fee must be paid to receive your official internship completion certificate.`,
    'The certificate includes a unique ID and QR-code verification.',
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#07142B]/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="free-internship-popup-title"
    >
      <div className="codex-modal-enter bg-white border border-[#C9A23F]/45 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden my-6">
        {/* Top Navy & Gold Corporate Header */}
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
                id="free-internship-popup-title"
                className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-white leading-snug"
              >
                FREE INTERNSHIP PROGRAM
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close free internship program notice"
            className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Clean White Corporate Body */}
        <div className="p-6 sm:p-7 space-y-5 bg-white">
          <p className="text-sm sm:text-[15px] font-semibold text-[#0B1F44] leading-relaxed">
            Start your professional journey with Codex Solutions and Technologies!
          </p>

          <ul className="space-y-3 text-sm text-[#334155]">
            {bulletPoints.map((item) => (
              <li key={item} className="flex items-start gap-2.5 leading-relaxed">
                <CheckCircle2 className="w-4 h-4 text-[#0F4C81] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="rounded-xl border border-[#E2D3AA] bg-[#FDF8EC] px-4 py-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-[#0B1F44]">
            <ShieldCheck className="w-4 h-4 text-[#C9A23F] shrink-0 mt-0.5" />
            <div className="space-y-1 leading-relaxed">
              {certificateFeeInr < 249 && (
                <div className="text-xs font-bold text-[#0F4C81] tabular-nums">
                  Christmas Special Offer: Certificate processing reduced from{' '}
                  <span className="line-through text-slate-500">₹249</span> to{' '}
                  <span>just ₹{certificateFeeInr}</span>
                </div>
              )}
              <span className="block font-medium">
                Join us and develop your practical skills! No payment is collected during registration — the ₹{certificateFeeInr} certificate fee is paid only after completing all internship tasks.
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="button"
              onClick={onContinueRegistration}
              className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-[#1D6FA5] to-[#0F4C81] hover:opacity-95 text-white text-xs sm:text-sm font-bold shadow-md transition-opacity cursor-pointer text-center whitespace-nowrap"
            >
              Continue Free Registration
            </button>
            <button
              type="button"
              onClick={onExploreInternship}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl border-2 border-[#0B1F44] bg-white hover:bg-[#F1F5FB] text-[#0B1F44] text-xs sm:text-sm font-bold transition-colors cursor-pointer text-center whitespace-nowrap"
            >
              <Compass className="w-4 h-4 shrink-0" />
              <span>Explore Internship</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
