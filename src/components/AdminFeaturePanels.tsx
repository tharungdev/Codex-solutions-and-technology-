import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Download,
  Edit3,
  ExternalLink,
  FileBadge2,
  Gift,
  HelpCircle,
  Loader2,
  Plus,
  RefreshCw,
  Send,
  Share2,
  Trash2,
  Users,
  Video,
  XCircle,
} from 'lucide-react';
import { adminRespondToTicket } from '../firebase';
import {
  adminDeleteCareerReward,
  adminDeletePlacementOpportunity,
  adminDeleteWorkshop,
  adminFetchAllCareerRewards,
  adminFetchAllLors,
  adminFetchAllPlacementOpportunities,
  adminFetchAllReferrals,
  adminFetchAllRewardRedemptions,
  adminFetchAllWorkshopRegistrations,
  adminFetchAllWorkshops,
  adminReviewLor,
  adminSaveCareerReward,
  adminSavePlacementOpportunity,
  adminSaveReferralSettings,
  adminSaveWorkshop,
  adminUpdateReferralStatus,
  adminUpdateRewardRedemption,
  DEFAULT_REFERRAL_SETTINGS,
  fetchReferralSettings,
} from '../portalApi';
import type {
  CareerReward,
  PlacementOpportunity,
  PlacementOpportunityType,
  RecommendationLetter,
  ReferralRecord,
  ReferralSettings,
  ReferralStatus,
  RewardEligibilityRule,
  RewardRedemption,
  RewardRedemptionStatus,
  SupportTicket,
  WebsiteSettings,
  WorkshopRegistration,
  WorkshopSession,
  WorkshopStatus,
} from '../types';
import { downloadRecommendationLetterPdf } from '../utils/pdfGenerator';

interface NotifyProps {
  notify: (msg: string) => void;
}

// ============================================================================
// 1. ADMIN WORKSHOPS & LIVE CLASSES PANEL
// ============================================================================

export function AdminWorkshopsPanel({
  domains,
  notify,
}: NotifyProps & { domains: string[] }) {
  const [workshops, setWorkshops] = useState<WorkshopSession[]>([]);
  const [registrations, setRegistrations] = useState<WorkshopRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [domain, setDomain] = useState('All Domains');
  const [instructor, setInstructor] = useState('Codex Mentor Team');
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('06:00 PM IST');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [meetingUrl, setMeetingUrl] = useState('');
  const [recordingUrl, setRecordingUrl] = useState('');
  const [status, setStatus] = useState<WorkshopStatus>('upcoming');
  const [isPublished, setIsPublished] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [wList, rList] = await Promise.all([
        adminFetchAllWorkshops(),
        adminFetchAllWorkshopRegistrations(),
      ]);
      setWorkshops(wList);
      setRegistrations(rList);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load workshops.');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void load();
  }, [load]);

  const resetForm = () => {
    setEditingId(undefined);
    setTitle('');
    setDescription('');
    setDomain('All Domains');
    setInstructor('Codex Mentor Team');
    setScheduledDate('');
    setScheduledTime('06:00 PM IST');
    setDurationMinutes(60);
    setMeetingUrl('');
    setRecordingUrl('');
    setStatus('upcoming');
    setIsPublished(true);
  };

  const handleEdit = (w: WorkshopSession) => {
    setEditingId(w.workshopId);
    setTitle(w.title);
    setDescription(w.description);
    setDomain(w.domain || 'All Domains');
    setInstructor(w.instructor || 'Codex Mentor Team');
    setScheduledDate(w.scheduledDate);
    setScheduledTime(w.scheduledTime);
    setDurationMinutes(w.durationMinutes || 60);
    setMeetingUrl(w.meetingUrl || '');
    setRecordingUrl(w.recordingUrl || '');
    setStatus(w.status);
    setIsPublished(w.isPublished);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminSaveWorkshop({
        workshopId: editingId,
        title,
        description,
        domain,
        instructor,
        scheduledDate,
        scheduledTime,
        durationMinutes,
        meetingUrl,
        recordingUrl,
        status,
        isPublished,
      });
      notify(editingId ? 'Workshop updated.' : 'Workshop session created.');
      resetForm();
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save workshop.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Video className="w-5 h-5 text-[#9A144A]" />
            <div>
              <h2 className="text-lg font-bold text-[#0D1326]">
                {editingId ? 'Edit Workshop / Live Class' : 'Schedule Workshop or Live Class'}
              </h2>
              <p className="text-xs text-[#64748B]">
                Published sessions appear immediately in the Student Dashboard under Workshop &amp; Live Class.
              </p>
            </div>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#475569] cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Session Title *
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Full Stack Deployment & Git Workflow Live Session"
                className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Instructor / Mentor
              </label>
              <input
                type="text"
                maxLength={120}
                value={instructor}
                onChange={(e) => setInstructor(e.target.value)}
                placeholder="Codex Mentor Team"
                className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0D1326] mb-1">
              Session Description
            </label>
            <textarea
              rows={2}
              maxLength={1200}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Topics covered, prerequisites, and practical takeaways..."
              className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
            />
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Target Domain
              </label>
              <select
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2.5 text-sm bg-white text-[#0D1326]"
              >
                <option value="All Domains">All Domains</option>
                {domains.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Date *
              </label>
              <input
                type="date"
                required
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm font-mono text-[#0D1326]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Time *
              </label>
              <input
                type="text"
                required
                maxLength={32}
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                placeholder="06:00 PM IST"
                className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Duration (Minutes)
              </label>
              <input
                type="number"
                min={5}
                max={600}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm font-mono text-[#0D1326]"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Live Meeting URL (Google Meet / Zoom / Teams)
              </label>
              <input
                type="url"
                maxLength={500}
                value={meetingUrl}
                onChange={(e) => setMeetingUrl(e.target.value)}
                placeholder="https://meet.google.com/..."
                className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Recording URL (for Completed Sessions)
              </label>
              <input
                type="url"
                maxLength={500}
                value={recordingUrl}
                onChange={(e) => setRecordingUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#0D1326]">Status:</span>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as WorkshopStatus)}
                  className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-xs font-semibold bg-white"
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="live">Live Now</option>
                  <option value="completed">Completed / Previous</option>
                </select>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0D1326] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="rounded border-[#CBD5E1] accent-[#9A144A]"
                />
                Visible to Students (Published)
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              {editingId ? 'Save Changes' : 'Create Workshop'}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-[#0D1326]">
            Scheduled Sessions ({workshops.length})
          </h3>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#ECE8F0] text-xs font-semibold text-[#475569] hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-[#64748B]">Loading workshops...</p>
        ) : workshops.length === 0 ? (
          <p className="text-sm text-[#64748B]">No workshops created yet.</p>
        ) : (
          <div className="space-y-3">
            {workshops.map((w) => {
              const regs = registrations.filter(
                (r) => r.workshopId === w.workshopId && r.status === 'registered'
              );
              const isOpen = expandedId === w.workshopId;
              return (
                <div
                  key={w.workshopId}
                  className="rounded-xl border border-[#ECE8F0] p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[#0D1326]">{w.title}</span>
                        <span
                          className={`text-[11px] font-mono uppercase px-2 py-0.5 rounded-full font-semibold ${
                            w.status === 'live'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : w.status === 'upcoming'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-slate-100 text-slate-700 border border-slate-200'
                          }`}
                        >
                          {w.status}
                        </span>
                        {!w.isPublished && (
                          <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                            Draft
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#475569]">
                        {w.scheduledDate} · {w.scheduledTime} ({w.durationMinutes} min) ·{' '}
                        {w.domain} · Instructor: {w.instructor}
                      </div>
                      {w.description && (
                        <p className="text-xs text-[#64748B]">{w.description}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isOpen ? null : w.workshopId)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FDF7FA] border border-[#F3DCE7] text-xs font-semibold text-[#9A144A] cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5" />
                        {regs.length} Registered
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEdit(w)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0D1326] hover:bg-slate-50 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await adminDeleteWorkshop(w.workshopId);
                            notify('Workshop removed.');
                            await load();
                          } catch (err) {
                            notify(err instanceof Error ? err.message : 'Delete failed.');
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="pt-2.5 border-t border-[#ECE8F0]">
                      <div className="text-xs font-semibold text-[#0D1326] mb-2">
                        Registered Students ({regs.length})
                      </div>
                      {regs.length === 0 ? (
                        <p className="text-xs text-[#64748B]">
                          No student registrations for this session yet.
                        </p>
                      ) : (
                        <div className="grid sm:grid-cols-2 gap-2">
                          {regs.map((r) => (
                            <div
                              key={r.registrationId}
                              className="rounded-lg border border-[#ECE8F0] bg-[#F8FAFC] px-3 py-2 text-xs"
                            >
                              <div className="font-semibold text-[#0D1326]">
                                {r.studentName}{' '}
                                <span className="font-mono text-[#9A144A]">
                                  ({r.studentCode})
                                </span>
                              </div>
                              <div className="text-[#64748B]">
                                {r.studentEmail} · {r.internshipDomain}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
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

// ============================================================================
// 2. ADMIN CAREER REWARDS & REDEMPTIONS PANEL
// ============================================================================

export function AdminRewardsPanel({ notify }: NotifyProps) {
  const [rewards, setRewards] = useState<CareerReward[]>([]);
  const [redemptions, setRedemptions] = useState<RewardRedemption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Career Benefit');
  const [eligibilityRule, setEligibilityRule] =
    useState<RewardEligibilityRule>('tasks_completed');
  const [terms, setTerms] = useState('');
  const [isActive, setIsActive] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [rList, redList] = await Promise.all([
        adminFetchAllCareerRewards(),
        adminFetchAllRewardRedemptions(),
      ]);
      setRewards(rList);
      setRedemptions(redList);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load career rewards.');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void load();
  }, [load]);

  const resetForm = () => {
    setEditingId(undefined);
    setTitle('');
    setDescription('');
    setCategory('Career Benefit');
    setEligibilityRule('tasks_completed');
    setTerms('');
    setIsActive(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminSaveCareerReward({
        rewardId: editingId,
        title,
        description,
        category,
        eligibilityRule,
        terms,
        isActive,
      });
      notify(editingId ? 'Career reward updated.' : 'Career reward created.');
      resetForm();
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save reward.');
    } finally {
      setSaving(false);
    }
  };

  const handleRedemptionAction = async (
    redemptionId: string,
    status: RewardRedemptionStatus,
    fallbackRemarks: string
  ) => {
    try {
      await adminUpdateRewardRedemption(
        redemptionId,
        status,
        remarksMap[redemptionId] ?? fallbackRemarks
      );
      notify(`Redemption marked ${status}.`);
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update redemption.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Gift className="w-5 h-5 text-[#9A144A]" />
            <div>
              <h2 className="text-lg font-bold text-[#0D1326]">
                {editingId ? 'Edit Career Reward' : 'Configure Career Reward'}
              </h2>
              <p className="text-xs text-[#64748B]">
                Only rewards explicitly configured here are shown to students. Eligibility is checked against real Firestore progress.
              </p>
            </div>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#475569] cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Reward Title *
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. 1-on-1 Resume Review Session"
                className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Category
              </label>
              <input
                type="text"
                maxLength={80}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Mentorship, Portfolio Review, Career Kit"
                className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0D1326] mb-1">
              Description *
            </label>
            <textarea
              rows={2}
              required
              minLength={3}
              maxLength={1200}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain clearly what this career reward provides and how it is delivered..."
              className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Eligibility Requirement
              </label>
              <select
                value={eligibilityRule}
                onChange={(e) =>
                  setEligibilityRule(e.target.value as RewardEligibilityRule)
                }
                className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2.5 text-sm bg-white text-[#0D1326]"
              >
                <option value="all_students">All Active Interns</option>
                <option value="tasks_completed">
                  All 5 Assigned Tasks Approved
                </option>
                <option value="certificate_verified">
                  Verified Certificate Payment Completed
                </option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Terms / Redemption Instructions (Optional)
              </label>
              <input
                type="text"
                maxLength={600}
                value={terms}
                onChange={(e) => setTerms(e.target.value)}
                placeholder="Subject to admin verification and slot availability."
                className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0D1326] cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-[#CBD5E1] accent-[#9A144A]"
              />
              Active &amp; Visible to Students
            </label>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              {editingId ? 'Save Reward' : 'Create Reward'}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-[#0D1326]">
            Configured Rewards ({rewards.length})
          </h3>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#ECE8F0] text-xs font-semibold text-[#475569] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {rewards.length === 0 ? (
          <p className="text-sm text-[#64748B]">No career rewards configured yet.</p>
        ) : (
          <div className="space-y-3">
            {rewards.map((r) => (
              <div
                key={r.rewardId}
                className="rounded-xl border border-[#ECE8F0] p-4 flex flex-wrap items-start justify-between gap-3"
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#0D1326]">{r.title}</span>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#FDF7FA] border border-[#F3DCE7] text-[#9A144A]">
                      {r.category}
                    </span>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-[#475569]">
                      Rule: {r.eligibilityRule}
                    </span>
                    {!r.isActive && (
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-rose-50 text-rose-700">
                        Inactive
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#475569]">{r.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(r.rewardId);
                      setTitle(r.title);
                      setDescription(r.description);
                      setCategory(r.category);
                      setEligibilityRule(r.eligibilityRule);
                      setTerms(r.terms || '');
                      setIsActive(r.isActive);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0D1326] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await adminDeleteCareerReward(r.rewardId);
                        notify('Career reward deleted.');
                        await load();
                      } catch (err) {
                        notify(err instanceof Error ? err.message : 'Delete failed.');
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6 space-y-4">
        <h3 className="font-bold text-[#0D1326]">
          Student Redemption Requests ({redemptions.length})
        </h3>
        {redemptions.length === 0 ? (
          <p className="text-sm text-[#64748B]">
            No student reward redemption requests submitted yet.
          </p>
        ) : (
          <div className="space-y-3">
            {redemptions.map((req) => (
              <div
                key={req.redemptionId}
                className="rounded-xl border border-[#ECE8F0] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-[#0D1326]">{req.rewardTitle}</div>
                    <div className="text-xs text-[#475569]">
                      {req.studentName} ({req.studentCode}) · {req.studentEmail} ·{' '}
                      {req.internshipDomain}
                    </div>
                    {req.studentNote && (
                      <p className="text-xs text-[#64748B] mt-1">
                        Student Note: {req.studentNote}
                      </p>
                    )}
                  </div>
                  <span className="text-xs font-mono uppercase px-2.5 py-0.5 rounded-full border border-[#ECE8F0] bg-[#F8FAFC] font-semibold">
                    {req.status}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={remarksMap[req.redemptionId] ?? req.adminRemarks ?? ''}
                    onChange={(e) =>
                      setRemarksMap((prev) => ({
                        ...prev,
                        [req.redemptionId]: e.target.value,
                      }))
                    }
                    placeholder="Admin remarks or fulfillment instructions..."
                    className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-xs text-[#0D1326]"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {(['approved', 'fulfilled', 'rejected'] as RewardRedemptionStatus[]).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            void handleRedemptionAction(
                              req.redemptionId,
                              st,
                              req.adminRemarks || ''
                            )
                          }
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                            st === 'fulfilled'
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                              : st === 'approved'
                              ? 'bg-[#0B1F44] text-white hover:bg-[#132D5E]'
                              : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                          }`}
                        >
                          {st}
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 3. ADMIN PLACEMENT OPPORTUNITIES PANEL
// ============================================================================

export function AdminPlacementPanel({
  domains,
  notify,
}: NotifyProps & { domains: string[] }) {
  const [items, setItems] = useState<PlacementOpportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [location, setLocation] = useState('Remote / India');
  const [domain, setDomain] = useState('All Domains');
  const [opportunityType, setOpportunityType] =
    useState<PlacementOpportunityType>('full_time');
  const [experienceLevel, setExperienceLevel] = useState('Fresher / Intern');
  const [description, setDescription] = useState('');
  const [applyUrl, setApplyUrl] = useState('');
  const [deadline, setDeadline] = useState('');
  const [isActive, setIsActive] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await adminFetchAllPlacementOpportunities());
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load opportunities.');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void load();
  }, [load]);

  const resetForm = () => {
    setEditingId(undefined);
    setTitle('');
    setCompany('');
    setLocation('Remote / India');
    setDomain('All Domains');
    setOpportunityType('full_time');
    setExperienceLevel('Fresher / Intern');
    setDescription('');
    setApplyUrl('');
    setDeadline('');
    setIsActive(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminSavePlacementOpportunity({
        opportunityId: editingId,
        title,
        company,
        location,
        domain,
        opportunityType,
        experienceLevel,
        description,
        applyUrl,
        deadline,
        isActive,
      });
      notify(editingId ? 'Opportunity updated.' : 'Placement opportunity posted.');
      resetForm();
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save opportunity.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-[#9A144A]" />
            <div>
              <h2 className="text-lg font-bold text-[#0D1326]">
                {editingId ? 'Edit Placement Opportunity' : 'Post Career / Placement Opportunity'}
              </h2>
              <p className="text-xs text-[#64748B]">
                Share curated internship, apprentice, or entry-level job openings in the Student Placement Hub.
              </p>
            </div>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#475569] cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Role Title *
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Junior Frontend Developer"
                className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Company / Organization *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Partner Tech Pvt Ltd"
                className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Location
              </label>
              <input
                type="text"
                maxLength={120}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Chennai / Remote"
                className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Domain
              </label>
              <select
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2.5 text-sm bg-white text-[#0D1326]"
              >
                <option value="All Domains">All Domains</option>
                {domains.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Opportunity Type
              </label>
              <select
                value={opportunityType}
                onChange={(e) =>
                  setOpportunityType(e.target.value as PlacementOpportunityType)
                }
                className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2.5 text-sm bg-white text-[#0D1326]"
              >
                <option value="full_time">Full-Time</option>
                <option value="internship">Internship</option>
                <option value="part_time">Part-Time</option>
                <option value="freelance">Freelance</option>
                <option value="apprenticeship">Apprenticeship</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Experience Level
              </label>
              <input
                type="text"
                maxLength={80}
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                placeholder="Fresher / 0-1 yrs"
                className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0D1326] mb-1">
              Role Summary &amp; Required Skills *
            </label>
            <textarea
              rows={2}
              required
              minLength={5}
              maxLength={1200}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Outline key skills, selection stages, and eligibility criteria..."
              className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Official Application URL
              </label>
              <input
                type="url"
                maxLength={500}
                value={applyUrl}
                onChange={(e) => setApplyUrl(e.target.value)}
                placeholder="https://company.com/careers/..."
                className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Application Deadline (Optional)
              </label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm font-mono text-[#0D1326]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0D1326] cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-[#CBD5E1] accent-[#9A144A]"
              />
              Active Listing
            </label>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              {editingId ? 'Save Opportunity' : 'Publish Opportunity'}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-[#0D1326]">
            Published Opportunities ({items.length})
          </h3>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#ECE8F0] text-xs font-semibold text-[#475569] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {items.length === 0 ? (
          <p className="text-sm text-[#64748B]">No placement opportunities listed yet.</p>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.opportunityId}
                className="rounded-xl border border-[#ECE8F0] p-4 flex flex-wrap items-start justify-between gap-3"
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#0D1326]">{item.title}</span>
                    <span className="text-xs font-semibold text-[#9A144A]">
                      @ {item.company}
                    </span>
                    <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded bg-slate-100 text-[#475569]">
                      {item.opportunityType.replace('_', ' ')}
                    </span>
                    {!item.isActive && (
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-rose-50 text-rose-700">
                        Inactive
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#64748B]">
                    {item.location} · {item.domain} · {item.experienceLevel}
                    {item.deadline ? ` · Deadline: ${item.deadline}` : ''}
                  </div>
                  <p className="text-xs text-[#475569]">{item.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  {item.applyUrl && (
                    <a
                      href={item.applyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#ECE8F0] text-xs font-semibold text-[#0B1F44]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Link
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(item.opportunityId);
                      setTitle(item.title);
                      setCompany(item.company);
                      setLocation(item.location);
                      setDomain(item.domain);
                      setOpportunityType(item.opportunityType);
                      setExperienceLevel(item.experienceLevel);
                      setDescription(item.description);
                      setApplyUrl(item.applyUrl);
                      setDeadline(item.deadline || '');
                      setIsActive(item.isActive);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0D1326] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await adminDeletePlacementOpportunity(item.opportunityId);
                        notify('Opportunity removed.');
                        await load();
                      } catch (err) {
                        notify(err instanceof Error ? err.message : 'Delete failed.');
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 4. ADMIN LETTER OF RECOMMENDATION (LOR) APPROVAL PANEL
// ============================================================================

export function AdminLorPanel({
  settings,
  notify,
}: NotifyProps & { settings: WebsiteSettings }) {
  const [lors, setLors] = useState<RecommendationLetter[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [summaryDrafts, setSummaryDrafts] = useState<Record<string, string>>({});
  const [remarksDrafts, setRemarksDrafts] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setLors(await adminFetchAllLors());
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load LOR requests.');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FileBadge2 className="w-5 h-5 text-[#9A144A]" />
          <div>
            <h2 className="text-lg font-bold text-[#0D1326]">
              Letter of Recommendation (LOR) Requests ({lors.length})
            </h2>
            <p className="text-xs text-[#64748B]">
              Review eligible intern requests, customize mentor evaluation notes, and approve to unlock official A4 LOR PDF downloads.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#ECE8F0] text-xs font-semibold text-[#475569] cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-[#64748B]">Loading LOR requests...</p>
      ) : lors.length === 0 ? (
        <p className="text-sm text-[#64748B]">
          No Letter of Recommendation requests submitted by students yet.
        </p>
      ) : (
        <div className="space-y-4">
          {lors.map((lor) => {
            const isBusy = busyId === lor.studentId;
            return (
              <div
                key={lor.studentId}
                className="rounded-xl border border-[#ECE8F0] p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[#0D1326]">
                        {lor.studentName}
                      </span>
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#FDF2F6] text-[#9A144A]">
                        {lor.studentCode}
                      </span>
                      {lor.lorCode && (
                        <span className="font-mono text-xs px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                          {lor.lorCode}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#475569] mt-0.5">
                      {lor.studentEmail} · {lor.college} · {lor.internshipDomain} (
                      {lor.internshipStartDate} → {lor.internshipEndDate})
                    </div>
                    <div className="text-xs text-[#0D1326] mt-1.5">
                      <span className="font-semibold">Purpose:</span> {lor.purpose}
                    </div>
                    {lor.studentNotes && (
                      <div className="text-xs text-[#64748B] mt-0.5">
                        <span className="font-semibold">Student Highlights:</span>{' '}
                        {lor.studentNotes}
                      </div>
                    )}
                  </div>

                  <span
                    className={`text-xs font-mono uppercase px-2.5 py-1 rounded-full font-semibold ${
                      lor.status === 'approved'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : lor.status === 'rejected'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {lor.status}
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-[#ECE8F0]">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                      Mentor Performance Summary (printed on official LOR PDF)
                    </label>
                    <textarea
                      rows={2}
                      maxLength={1200}
                      value={
                        summaryDrafts[lor.studentId] ?? lor.performanceSummary ?? ''
                      }
                      onChange={(e) =>
                        setSummaryDrafts((prev) => ({
                          ...prev,
                          [lor.studentId]: e.target.value,
                        }))
                      }
                      placeholder="Optional custom evaluation paragraph printed inside the LOR..."
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs text-[#0D1326]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                      Admin Review Remarks (visible to student in dashboard)
                    </label>
                    <textarea
                      rows={2}
                      maxLength={800}
                      value={remarksDrafts[lor.studentId] ?? lor.adminRemarks ?? ''}
                      onChange={(e) =>
                        setRemarksDrafts((prev) => ({
                          ...prev,
                          [lor.studentId]: e.target.value,
                        }))
                      }
                      placeholder="Approval note or reason for rejection..."
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs text-[#0D1326]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={async () => {
                      setBusyId(lor.studentId);
                      try {
                        await adminReviewLor(
                          lor,
                          'approved',
                          remarksDrafts[lor.studentId] ?? lor.adminRemarks ?? '',
                          summaryDrafts[lor.studentId] ?? lor.performanceSummary ?? ''
                        );
                        notify(`Approved LOR for ${lor.studentName}.`);
                        await load();
                      } catch (err) {
                        notify(err instanceof Error ? err.message : 'Approval failed.');
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Approve &amp; Issue LOR
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={async () => {
                      setBusyId(lor.studentId);
                      try {
                        await adminReviewLor(
                          lor,
                          'rejected',
                          remarksDrafts[lor.studentId] ?? lor.adminRemarks ?? '',
                          summaryDrafts[lor.studentId] ?? lor.performanceSummary ?? ''
                        );
                        notify(`LOR request rejected for ${lor.studentName}.`);
                        await load();
                      } catch (err) {
                        notify(err instanceof Error ? err.message : 'Action failed.');
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject
                  </button>

                  {lor.status === 'approved' && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await downloadRecommendationLetterPdf(lor, settings);
                          notify('Official LOR PDF downloaded.');
                        } catch (err) {
                          notify(
                            err instanceof Error ? err.message : 'PDF generation failed.'
                          );
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B1F44] hover:bg-[#132D5E] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download LOR PDF
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 5. ADMIN REFERRAL PROGRAM SETTINGS & TRACKING PANEL
// ============================================================================

export function AdminReferralsPanel({ notify }: NotifyProps) {
  const [settings, setSettings] = useState<ReferralSettings>(
    DEFAULT_REFERRAL_SETTINGS
  );
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cfg, list] = await Promise.all([
        fetchReferralSettings(),
        adminFetchAllReferrals(),
      ]);
      setSettings(cfg);
      setReferrals(list);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load referrals.');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await adminSaveReferralSettings({
        isEnabled: settings.isEnabled,
        programTitle: settings.programTitle,
        eligibilityRules: settings.eligibilityRules,
        rewardDescription: settings.rewardDescription,
        terms: settings.terms,
      });
      notify('Referral program configuration saved to Firestore.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save referral settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Share2 className="w-5 h-5 text-[#9A144A]" />
          <div>
            <h2 className="text-lg font-bold text-[#0D1326]">
              Refer &amp; Earn Program Configuration
            </h2>
            <p className="text-xs text-[#64748B]">
              Controls the published eligibility rules and benefit description visible in the Student Dashboard. Rewards are never auto-issued without admin review.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveSettings} className="space-y-4">
          <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#0D1326] cursor-pointer">
            <input
              type="checkbox"
              checked={settings.isEnabled}
              onChange={(e) =>
                setSettings((p) => ({ ...p, isEnabled: e.target.checked }))
              }
              className="rounded border-[#CBD5E1] accent-[#9A144A] w-4 h-4"
            />
            Enable Active Referral Rewards Program
          </label>

          <div>
            <label className="block text-xs font-semibold text-[#0D1326] mb-1">
              Program Title
            </label>
            <input
              type="text"
              maxLength={120}
              value={settings.programTitle}
              onChange={(e) =>
                setSettings((p) => ({ ...p, programTitle: e.target.value }))
              }
              className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Eligibility Rules
              </label>
              <textarea
                rows={3}
                maxLength={1000}
                value={settings.eligibilityRules}
                onChange={(e) =>
                  setSettings((p) => ({
                    ...p,
                    eligibilityRules: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Configured Reward / Benefit Description
              </label>
              <textarea
                rows={3}
                maxLength={1000}
                value={settings.rewardDescription}
                onChange={(e) =>
                  setSettings((p) => ({
                    ...p,
                    rewardDescription: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0D1326] mb-1">
              Terms &amp; Conditions
            </label>
            <textarea
              rows={2}
              maxLength={1000}
              value={settings.terms}
              onChange={(e) =>
                setSettings((p) => ({ ...p, terms: e.target.value }))
              }
              className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0D1326]"
            />
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
          >
            {savingSettings && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Referral Settings
          </button>
        </form>
      </div>

      <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-[#0D1326]">
            Tracked Student Referrals ({referrals.length})
          </h3>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#ECE8F0] text-xs font-semibold text-[#475569] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {referrals.length === 0 ? (
          <p className="text-sm text-[#64748B]">
            No referral signups recorded yet.
          </p>
        ) : (
          <div className="space-y-3">
            {referrals.map((ref) => (
              <div
                key={ref.referralId}
                className="rounded-xl border border-[#ECE8F0] p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[#0D1326]">
                      Referred Student: {ref.referredStudentName}{' '}
                      <span className="font-mono text-xs text-[#9A144A]">
                        ({ref.referredStudentCode})
                      </span>
                    </div>
                    <div className="text-xs text-[#475569]">
                      Referrer Code:{' '}
                      <span className="font-mono font-semibold text-[#0B1F44]">
                        {ref.referralCode}
                      </span>{' '}
                      · Domain: {ref.referredDomain}
                    </div>
                  </div>
                  <span className="text-xs font-mono uppercase px-2.5 py-0.5 rounded-full border border-[#ECE8F0] bg-[#F8FAFC] font-semibold">
                    {ref.status}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={noteDrafts[ref.referralId] ?? ref.adminNote ?? ''}
                    onChange={(e) =>
                      setNoteDrafts((p) => ({
                        ...p,
                        [ref.referralId]: e.target.value,
                      }))
                    }
                    placeholder="Admin verification note..."
                    className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-xs text-[#0D1326]"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {(['eligible', 'approved', 'rejected'] as ReferralStatus[]).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={async () => {
                            try {
                              await adminUpdateReferralStatus(
                                ref,
                                st,
                                noteDrafts[ref.referralId] ?? ref.adminNote ?? ''
                              );
                              notify(`Referral marked ${st}.`);
                              await load();
                            } catch (err) {
                              notify(
                                err instanceof Error
                                  ? err.message
                                  : 'Could not update referral.'
                              );
                            }
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                            st === 'approved'
                              ? 'bg-emerald-600 text-white'
                              : st === 'eligible'
                              ? 'bg-[#0B1F44] text-white'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {st}
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 6. ADMIN SUPPORT TICKETS CONVERSATION PANEL
// ============================================================================

export function AdminSupportPanel({
  tickets,
  onRefresh,
  notify,
}: NotifyProps & {
  tickets: SupportTicket[];
  onRefresh: () => Promise<void>;
}) {
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'open' | 'resolved'>('all');

  const visible = tickets.filter((t) =>
    filter === 'all' ? true : t.status === filter
  );

  const sendReply = async (
    ticketId: string,
    status: 'open' | 'resolved',
    fallback: string
  ) => {
    const reply = (replyDrafts[ticketId] ?? fallback).trim();
    if (!reply && status === 'open') {
      notify('Enter a message to reply to the student.');
      return;
    }
    setBusyId(ticketId);
    try {
      await adminRespondToTicket(ticketId, status, reply);
      setReplyDrafts((prev) => ({ ...prev, [ticketId]: '' }));
      await onRefresh();
      notify(
        status === 'resolved'
          ? 'Reply sent and ticket marked resolved.'
          : 'Reply sent to student (ticket kept open).'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update ticket.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-[#9A144A]" />
          <div>
            <h2 className="text-lg font-bold text-[#0D1326]">
              Student Support Desk ({tickets.length})
            </h2>
            <p className="text-xs text-[#64748B]">
              View full student support conversation threads, post follow-up responses, or resolve tickets.
            </p>
          </div>
        </div>
        <select
          value={filter}
          onChange={(e) =>
            setFilter(e.target.value as 'all' | 'open' | 'resolved')
          }
          className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white"
        >
          <option value="all">All Tickets ({tickets.length})</option>
          <option value="open">
            Open ({tickets.filter((t) => t.status === 'open').length})
          </option>
          <option value="resolved">
            Resolved ({tickets.filter((t) => t.status === 'resolved').length})
          </option>
        </select>
      </div>

      {visible.length === 0 ? (
        <p className="text-sm text-[#64748B]">
          No support tickets in this filter.
        </p>
      ) : (
        <div className="space-y-4">
          {visible.map((tkt) => {
            const thread =
              Array.isArray(tkt.messages) && tkt.messages.length > 0
                ? tkt.messages
                : [
                    { sender: 'student' as const, text: tkt.message, sentAt: '' },
                    ...(tkt.adminReply
                      ? [
                          {
                            sender: 'admin' as const,
                            text: tkt.adminReply,
                            sentAt: '',
                          },
                        ]
                      : []),
                  ];

            return (
              <div
                key={tkt.ticketId}
                className="rounded-xl border border-[#ECE8F0] p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-mono text-[#64748B]">
                      {tkt.studentName} ({tkt.studentEmail})
                    </div>
                    <div className="font-bold text-[#0D1326]">{tkt.subject}</div>
                  </div>
                  <span
                    className={`text-xs font-mono uppercase px-2.5 py-0.5 rounded-full font-semibold ${
                      tkt.status === 'resolved'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {tkt.status}
                  </span>
                </div>

                <div className="space-y-2 bg-[#F8FAFC] rounded-xl p-3 border border-[#ECE8F0]">
                  {thread.map((m, idx) => (
                    <div
                      key={`${tkt.ticketId}_msg_${idx}`}
                      className={`rounded-lg px-3 py-2 text-xs ${
                        m.sender === 'admin'
                          ? 'bg-[#FDF2F6] border border-[#F3DCE7] text-[#0D1326]'
                          : 'bg-white border border-[#ECE8F0] text-[#334155]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="font-semibold text-[11px] uppercase tracking-wide text-[#9A144A]">
                          {m.sender === 'admin' ? 'Codex Support' : tkt.studentName}
                        </span>
                        {m.sentAt && (
                          <span className="font-mono text-[10px] text-[#64748B]">
                            {m.sentAt.slice(0, 16).replace('T', ' ')}
                          </span>
                        )}
                      </div>
                      <p className="whitespace-pre-wrap">{m.text}</p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={replyDrafts[tkt.ticketId] ?? ''}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({
                        ...prev,
                        [tkt.ticketId]: e.target.value,
                      }))
                    }
                    placeholder="Write response to student..."
                    className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0D1326]"
                  />
                  <button
                    type="button"
                    disabled={busyId === tkt.ticketId}
                    onClick={() =>
                      void sendReply(tkt.ticketId, 'open', tkt.adminReply || '')
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-slate-50 text-xs font-semibold text-[#0D1326] cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Send Reply (Keep Open)
                  </button>
                  <button
                    type="button"
                    disabled={busyId === tkt.ticketId}
                    onClick={() =>
                      void sendReply(
                        tkt.ticketId,
                        'resolved',
                        tkt.adminReply || 'Resolved by Codex Support.'
                      )
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#9A144A] hover:bg-[#C2185B] text-white text-xs font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Reply &amp; Resolve
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
