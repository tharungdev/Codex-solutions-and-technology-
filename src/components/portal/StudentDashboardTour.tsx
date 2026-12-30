import { useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  X,
} from 'lucide-react';
import type { PortalTab } from '../../types';

export interface DashboardTourStep {
  id: string;
  tab: PortalTab;
  title: string;
  badge: string;
  description: string;
}

export const STUDENT_DASHBOARD_TOUR_STEPS: DashboardTourStep[] = [
  {
    id: 'overview',
    tab: 'dashboard',
    badge: 'WORKSPACE OVERVIEW',
    title: 'Welcome to Your Upgraded Student Dashboard',
    description:
      'Track your 30-day internship timeline, assigned tasks, Offer Letter, Graduation Tracker, workshops, and credentials all from one place.',
  },
  {
    id: 'tasks',
    tab: 'tasks',
    badge: '5 ASSIGNED TASKS',
    title: 'Submit Project Links & Track Approvals',
    description:
      'Complete each assigned domain task and submit your GitHub, Google Drive, or live demo URL. Your Graduation Tracker updates automatically from Firestore.',
  },
  {
    id: 'workshops',
    tab: 'workshops',
    badge: 'LIVE LEARNING',
    title: 'Workshop & Live Class Schedule',
    description:
      'Register for upcoming live mentorship workshops, access meeting links, and replay past session recordings managed by Codex Solutions.',
  },
  {
    id: 'lor',
    tab: 'lor',
    badge: 'OFFICIAL CREDENTIAL',
    title: 'Letter of Recommendation (LOR)',
    description:
      'Once all 5 tasks are approved, request an official Codex Solutions Letter of Recommendation and track its status directly in your dashboard.',
  },
  {
    id: 'certificates',
    tab: 'certificates',
    badge: 'QR VERIFIED CERTIFICATE',
    title: 'Completion Certificate & Verification',
    description:
      'After completing all 5 tasks, unlock your official A4 QR-verified completion certificate through the verified Razorpay processing flow.',
  },
  {
    id: 'rewards',
    tab: 'rewards',
    badge: 'STUDENT MILESTONES',
    title: 'Career Rewards',
    description:
      'View genuinely available career rewards for your program, check your live eligibility based on real progress, and track redemption status.',
  },
  {
    id: 'placement',
    tab: 'placement',
    badge: 'CAREER READINESS',
    title: 'Placement Prep & Opportunities',
    description:
      'Use the resume checklist, interview prep modules, and curated opportunities board to prepare confidently for technical and HR rounds.',
  },
  {
    id: 'refer',
    tab: 'refer',
    badge: 'COMMUNITY REFERRALS',
    title: 'Refer and Earn',
    description:
      'Copy or share your unique referral link with classmates. Registrations using your link are tracked in real time in Firestore.',
  },
  {
    id: 'support-profile',
    tab: 'support',
    badge: 'HELP & ACCOUNT',
    title: 'Support Desk, Profile & Graduation Tracker',
    description:
      'Submit support tickets with full reply threads, review your verified registration profile, and watch your green Graduation Tracker at the bottom of the sidebar reach 100%!',
  },
];

interface StudentDashboardTourProps {
  open: boolean;
  stepIndex: number;
  onStepChange: (nextIndex: number) => void;
  onSelectTab: (tab: PortalTab) => void;
  onClose: () => void;
}

export function StudentDashboardTour({
  open,
  stepIndex,
  onStepChange,
  onSelectTab,
  onClose,
}: StudentDashboardTourProps) {
  const safeIndex = Math.max(
    0,
    Math.min(STUDENT_DASHBOARD_TOUR_STEPS.length - 1, stepIndex)
  );
  const step = STUDENT_DASHBOARD_TOUR_STEPS[safeIndex];
  const isFirst = safeIndex === 0;
  const isLast = safeIndex === STUDENT_DASHBOARD_TOUR_STEPS.length - 1;

  useEffect(() => {
    if (!open || !step) return;
    onSelectTab(step.tab);
  }, [open, step, onSelectTab]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && !isLast) {
        onStepChange(safeIndex + 1);
      } else if (e.key === 'ArrowLeft' && !isFirst) {
        onStepChange(safeIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, isFirst, isLast, safeIndex, onStepChange, onClose]);

  if (!open || !step) return null;

  const pct = Math.round(
    ((safeIndex + 1) / STUDENT_DASHBOARD_TOUR_STEPS.length) * 100
  );

  return (
    <div
      className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[420px] z-50"
      role="dialog"
      aria-label="Student Dashboard Tour"
    >
      <div className="rounded-2xl bg-white border border-[#9A144A]/35 shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-[#0B0D19] via-[#2E0B22] to-[#9A144A] px-5 py-3.5 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Compass className="w-4 h-4 text-[#E2BE5B] shrink-0" />
            <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#E2BE5B] font-bold truncate">
              {step.badge} • {safeIndex + 1}/{STUDENT_DASHBOARD_TOUR_STEPS.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Skip dashboard tour"
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="w-full h-1 bg-[#E2E8F0]">
          <div
            className="h-full bg-gradient-to-r from-[#C2185B] via-[#9A144A] to-[#F5C451] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="p-5 space-y-4">
          <div>
            <h3 className="font-display text-base sm:text-lg font-bold text-[#0D1326]">
              {step.title}
            </h3>
            <p className="text-xs sm:text-sm text-[#475569] mt-1.5 leading-relaxed">
              {step.description}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="text-xs font-semibold text-[#64748B] hover:text-[#0D1326] px-2 py-1.5 cursor-pointer"
            >
              Skip Tour
            </button>

            <div className="flex items-center gap-2">
              {!isFirst && (
                <button
                  type="button"
                  onClick={() => onStepChange(safeIndex - 1)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs font-semibold text-[#0D1326] hover:bg-slate-50 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back
                </button>
              )}
              {isLast ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Finish Tour
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onStepChange(safeIndex + 1)}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] hover:opacity-95 text-white text-xs font-bold cursor-pointer"
                >
                  Next
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
