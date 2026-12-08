import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Gift,
  Loader2,
  Lock,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  apiRequestRewardRedemption,
  fetchActiveCareerRewards,
  fetchStudentRewardRedemptions,
} from '../../portalApi';
import type {
  CareerReward,
  InternshipStudent,
  RewardEligibilityRule,
  RewardRedemption,
} from '../../types';

interface CareerRewardsSectionProps {
  token: string;
  student: InternshipStudent;
  allTasksApproved: boolean;
  paymentPaid: boolean;
  onNotify: (msg: string) => void;
}

const ELIGIBILITY_LABELS: Record<RewardEligibilityRule, string> = {
  all_students: 'All Active Interns',
  tasks_completed: 'All 5 Tasks Approved',
  certificate_verified: 'Verified Completion Certificate',
};

export function CareerRewardsSection({
  token,
  student,
  allTasksApproved,
  paymentPaid,
  onNotify,
}: CareerRewardsSectionProps) {
  const [rewards, setRewards] = useState<CareerReward[]>([]);
  const [redemptions, setRedemptions] = useState<Record<string, RewardRedemption>>({});
  const [loading, setLoading] = useState(true);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [noteByReward, setNoteByReward] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchActiveCareerRewards()
      .then(async (list) => {
        if (!active) return;
        setRewards(list);
        if (list.length > 0) {
          const map = await fetchStudentRewardRedemptions(
            token,
            list.map((r) => r.rewardId)
          );
          if (active) setRedemptions(map);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const checkEligibility = (rule: RewardEligibilityRule): { eligible: boolean; reason: string } => {
    if (rule === 'all_students') {
      return { eligible: true, reason: 'Eligible as an active registered intern' };
    }
    if (rule === 'tasks_completed') {
      return allTasksApproved
        ? { eligible: true, reason: 'Eligible — all 5 assigned tasks are approved' }
        : { eligible: false, reason: 'Complete & get all 5 assigned tasks approved to unlock' };
    }
    return paymentPaid
      ? { eligible: true, reason: 'Eligible — verified completion certificate issued' }
      : { eligible: false, reason: 'Requires verified completion certificate issuance' };
  };

  const handleRedeem = async (reward: CareerReward) => {
    const check = checkEligibility(reward.eligibilityRule);
    if (!check.eligible) {
      onNotify(check.reason);
      return;
    }
    setClaimingId(reward.rewardId);
    try {
      const rec = await apiRequestRewardRedemption(
        token,
        student,
        reward,
        noteByReward[reward.rewardId] || ''
      );
      setRedemptions((prev) => ({ ...prev, [reward.rewardId]: rec }));
      onNotify(`Redemption request submitted for "${reward.title}".`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Could not submit reward redemption.'
      );
    } finally {
      setClaimingId(null);
    }
  };

  return (
    <div className="space-y-6" data-tour="tour-portal-rewards">
      <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#9A144A] font-semibold">
              Student Milestones
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0D1326] mt-1">
              Career Rewards
            </h2>
            <p className="text-sm text-[#475569] mt-1 max-w-2xl">
              Explore official rewards configured by Codex Solutions administrators. Eligibility and redemption statuses sync directly with your Firestore internship progress.
            </p>
          </div>
          <div className="text-right text-xs text-[#64748B]">
            <div className="font-semibold text-[#0D1326]">Your Status</div>
            <div>
              {paymentPaid
                ? 'Certificate Verified'
                : allTasksApproved
                ? 'All 5 Tasks Approved'
                : 'Active Intern'}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#64748B]">
            <Loader2 className="w-4 h-4 animate-spin text-[#9A144A]" />
            Loading configured career rewards...
          </div>
        ) : rewards.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-[#FAF9FC] p-8 text-center">
            <Gift className="w-9 h-9 text-[#9A144A]/70 mx-auto mb-3" />
            <h3 className="font-display text-base font-bold text-[#0D1326]">
              No Career Rewards Configured Yet
            </h3>
            <p className="text-sm text-[#475569] mt-1.5 max-w-md mx-auto">
              Administrators have not published active career rewards at this time. Any rewards added by Codex Solutions will automatically appear here along with your live eligibility status.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {rewards.map((reward) => {
              const { eligible, reason } = checkEligibility(reward.eligibilityRule);
              const redemption = redemptions[reward.rewardId];

              return (
                <div
                  key={reward.rewardId}
                  className="rounded-2xl border border-[#ECE8F0] bg-white p-5 flex flex-col justify-between gap-4 hover:border-[#9A144A]/35 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#9A144A]">
                          {reward.category}
                        </span>
                        <h3 className="font-display text-lg font-bold text-[#0D1326] mt-0.5">
                          {reward.title}
                        </h3>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border shrink-0 ${
                          eligible
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {eligible ? (
                          <Sparkles className="w-3 h-3" />
                        ) : (
                          <Lock className="w-3 h-3" />
                        )}
                        {eligible ? 'Eligible' : 'Not Yet Eligible'}
                      </span>
                    </div>

                    <p className="text-sm text-[#475569] leading-relaxed">
                      {reward.description}
                    </p>

                    <div className="rounded-xl bg-[#FAF9FC] border border-[#ECE8F0] p-3 text-xs space-y-1">
                      <div>
                        <span className="font-semibold text-[#0D1326]">Requirement: </span>
                        <span className="text-[#475569]">
                          {ELIGIBILITY_LABELS[reward.eligibilityRule]}
                        </span>
                      </div>
                      <div className={eligible ? 'text-emerald-700 font-medium' : 'text-[#64748B]'}>
                        {reason}
                      </div>
                      {reward.terms && (
                        <div className="text-[#64748B] pt-1 border-t border-[#ECE8F0]">
                          {reward.terms}
                        </div>
                      )}
                    </div>
                  </div>

                  {redemption ? (
                    <div className="rounded-xl border border-[#ECE8F0] bg-[#FDF7FA] p-3.5 text-xs space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#0D1326]">Redemption Status</span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-semibold ${
                            redemption.status === 'fulfilled' || redemption.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : redemption.status === 'rejected'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {redemption.status === 'fulfilled' || redemption.status === 'approved' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : redemption.status === 'rejected' ? (
                            <XCircle className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          {redemption.status.charAt(0).toUpperCase() + redemption.status.slice(1)}
                        </span>
                      </div>
                      {redemption.adminRemarks && (
                        <p className="text-[#475569]">
                          <strong className="text-[#0D1326]">Admin Note: </strong>
                          {redemption.adminRemarks}
                        </p>
                      )}
                    </div>
                  ) : eligible ? (
                    <div className="space-y-2.5 pt-2 border-t border-[#ECE8F0]">
                      <input
                        type="text"
                        maxLength={250}
                        value={noteByReward[reward.rewardId] || ''}
                        onChange={(e) =>
                          setNoteByReward((prev) => ({
                            ...prev,
                            [reward.rewardId]: e.target.value,
                          }))
                        }
                        placeholder="Optional note for administrator..."
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs focus:outline-none focus:border-[#9A144A]"
                      />
                      <button
                        type="button"
                        disabled={claimingId === reward.rewardId}
                        onClick={() => handleRedeem(reward)}
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] hover:opacity-95 text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                      >
                        {claimingId === reward.rewardId && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        )}
                        Request Reward Redemption
                      </button>
                    </div>
                  ) : (
                    <div className="text-xs text-[#64748B] font-medium pt-2 border-t border-[#ECE8F0]">
                      Meet the eligibility requirement above to unlock redemption.
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
