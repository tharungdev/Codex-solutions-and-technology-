import { Award, GraduationCap } from 'lucide-react';

interface GraduationTrackerCardProps {
  approvedCount: number;
  totalCount: number;
  allTasksApproved: boolean;
  paymentPaid: boolean;
  onAction: () => void;
}

export function GraduationTrackerCard({
  approvedCount,
  totalCount,
  allTasksApproved,
  paymentPaid,
  onAction,
}: GraduationTrackerCardProps) {
  const safeTotal = totalCount > 0 ? totalCount : 5;
  const clampedApproved = Math.min(safeTotal, Math.max(0, approvedCount));
  const rawPct = Math.round((clampedApproved / safeTotal) * 100);
  const displayPct = paymentPaid ? 100 : rawPct;

  let statusMessage = 'Keep Going! Your Graduation Is Ahead.';
  let subLabel = `${clampedApproved}/${safeTotal} tasks approved`;

  if (paymentPaid) {
    statusMessage = 'Congratulations, Graduation Completed!';
    subLabel = 'Certificate verified & unlocked';
  } else if (allTasksApproved) {
    statusMessage = 'Ready to Graduate!';
    subLabel = 'All 5 tasks approved — unlock certificate';
  }

  return (
    <button
      type="button"
      onClick={onAction}
      data-tour="tour-graduation-tracker"
      className="w-full text-left rounded-2xl bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 text-white p-4 shadow-md border border-emerald-400/30 hover:brightness-105 transition-all cursor-pointer group"
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            <GraduationCap className="w-4 h-4 text-emerald-50" />
          </span>
          <div className="min-w-0">
            <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-emerald-100/90 font-semibold leading-tight">
              Graduation Tracker
            </div>
            <div className="text-sm font-extrabold tabular-nums leading-tight">
              {displayPct}% Complete
            </div>
          </div>
        </div>
        <span className="w-7 h-7 rounded-lg bg-white/15 border border-white/20 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
          <Award className="w-4 h-4 text-amber-200" />
        </span>
      </div>

      <div
        className="w-full h-2 rounded-full bg-black/25 overflow-hidden mb-2.5"
        role="progressbar"
        aria-valuenow={displayPct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Graduation progress"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-200 via-white to-amber-200 transition-all duration-500"
          style={{ width: `${Math.max(displayPct, 4)}%` }}
        />
      </div>

      <p className="text-xs font-bold leading-snug text-white">
        {statusMessage}
      </p>
      <p className="text-[11px] text-emerald-100/90 mt-1 tabular-nums">
        {subLabel}
      </p>
    </button>
  );
}
