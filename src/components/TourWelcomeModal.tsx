import { ArrowRight, Compass, Sparkles, X } from 'lucide-react';

interface TourWelcomeModalProps {
  open: boolean;
  onStartTour: () => void;
  onSkipTour: () => void;
}

export function TourWelcomeModal({
  open,
  onStartTour,
  onSkipTour,
}: TourWelcomeModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#06101F]/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
      <div className="codex-modal-enter bg-white border border-[#DCE7F2] rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden my-6">
        {/* Navy & Gold Gradient Top Banner */}
        <div className="bg-gradient-to-r from-[#06101F] via-[#2A0817] to-[#0F4C81] px-6 py-6 text-white border-b border-[#1D6FA5]/35 relative">
          <button
            type="button"
            onClick={onSkipTour}
            aria-label="Skip tour"
            className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-[#BAE6FD]/30 text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#BAE6FD] mb-3">
            <Compass className="w-3.5 h-3.5 text-[#38BDF8]" />
            First-Time Student Interactive Guide
          </div>

          <h2 className="font-display text-2xl font-extrabold tracking-tight text-white leading-tight">
            Welcome to Codex Solutions and Technologies!
          </h2>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-7 space-y-5">
          <p className="text-sm text-[#334155] leading-relaxed">
            New here? Let&apos;s take a quick guided tour to help you understand how to register, access your student portal, submit internship tasks, and receive your completion certificate.
          </p>

          <div className="rounded-2xl border border-[#D2E5F5] bg-[#F4F9FD] p-4 space-y-2.5 text-xs text-[#475569]">
            <div className="flex items-center gap-2 text-[#0F4C81] font-bold uppercase tracking-wider text-[11px]">
              <Sparkles className="w-3.5 h-3.5" />
              What You Will Learn in 2 Minutes:
            </div>
            <ul className="space-y-1.5 pl-1">
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1D6FA5] mt-1.5 shrink-0" />
                <span>How to explore 7 in-demand tech tracks and enroll 100% free.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1D6FA5] mt-1.5 shrink-0" />
                <span>Passwordless student login using just your email and mobile number.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1D6FA5] mt-1.5 shrink-0" />
                <span>Downloading your instant Offer Letter and verified task submissions.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1D6FA5] mt-1.5 shrink-0" />
                <span>How optional ₹100 certificate verification works after completion.</span>
              </li>
            </ul>
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onSkipTour}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-[#CBD5E1] text-[#475569] hover:bg-slate-50 text-sm font-semibold transition-colors cursor-pointer text-center"
            >
              Skip Tour
            </button>
            <button
              type="button"
              onClick={onStartTour}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#1D6FA5] to-[#0F4C81] hover:opacity-95 text-white text-sm font-bold shadow-md shadow-[#0F4C81]/25 transition-all cursor-pointer"
            >
              Start Tour
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
