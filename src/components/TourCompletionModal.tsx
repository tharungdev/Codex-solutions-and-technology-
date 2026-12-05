import { ArrowRight, Award, CheckCircle2, Globe, Sparkles } from 'lucide-react';

interface TourCompletionModalProps {
  open: boolean;
  onExploreWebsite: () => void;
  onGoToRegistration: () => void;
}

export function TourCompletionModal({
  open,
  onExploreWebsite,
  onGoToRegistration,
}: TourCompletionModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#0D101B]/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
      <div className="codex-modal-enter bg-white border border-[#ECE8F0] rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden my-6 text-center">
        {/* Top Trophy Banner */}
        <div className="bg-gradient-to-r from-[#0D101B] via-[#2A0817] to-[#9A144A] px-6 py-8 text-white border-b border-[#C2185B]/35 flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#EBA816] to-[#C9A23F] text-[#0D101B] flex items-center justify-center shadow-lg mb-4">
            <Award className="w-9 h-9" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-[#F9A8D4]/30 text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#F9A8D4] mb-2">
            <Sparkles className="w-3.5 h-3.5 text-[#EBA816]" />
            Tour Completed Successfully
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Congratulations!
          </h2>
        </div>

        {/* Content */}
        <div className="p-6 sm:p-8 space-y-6">
          <p className="text-sm sm:text-base text-[#334155] leading-relaxed">
            You have completed the Codex Student Portal tour. You are now ready to begin your internship journey.
          </p>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 text-xs text-emerald-950 flex items-center gap-3 text-left">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>
              You can restart this guided tour anytime by clicking the <strong>&ldquo;Guided Tour&rdquo;</strong> button in the navigation bar.
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onExploreWebsite}
              className="w-full sm:w-1/2 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-[#CBD5E1] text-[#0D1326] hover:bg-slate-50 text-sm font-semibold transition-colors cursor-pointer"
            >
              <Globe className="w-4 h-4 text-[#64748B]" />
              Explore Website
            </button>
            <button
              type="button"
              onClick={onGoToRegistration}
              className="w-full sm:w-1/2 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] hover:opacity-95 text-white text-sm font-bold shadow-md shadow-[#9A144A]/25 transition-all cursor-pointer"
            >
              Go to Registration
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
