import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Info,
  Loader2,
  Share2,
  Users,
} from 'lucide-react';
import {
  DEFAULT_REFERRAL_SETTINGS,
  fetchStudentReferralData,
} from '../../portalApi';
import type {
  InternshipStudent,
  ReferralCodeIndex,
  ReferralRecord,
  ReferralSettings,
} from '../../types';

interface ReferEarnSectionProps {
  token: string;
  student: InternshipStudent;
  onNotify: (msg: string) => void;
}

export function ReferEarnSection({
  token,
  student,
  onNotify,
}: ReferEarnSectionProps) {
  const [loading, setLoading] = useState(true);
  const [codeIndex, setCodeIndex] = useState<ReferralCodeIndex | null>(null);
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [settings, setSettings] = useState<ReferralSettings>(
    DEFAULT_REFERRAL_SETTINGS
  );
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const referralCode = student.studentCode;
  const referralLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?ref=${encodeURIComponent(referralCode)}`
      : `https://codexsolutions.in/?ref=${encodeURIComponent(referralCode)}`;

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchStudentReferralData(token, student)
      .then((res) => {
        if (!active) return;
        setCodeIndex(res.codeIndex);
        setReferrals(res.referrals);
        setSettings(res.settings);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, student]);

  const copyText = async (text: string, type: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'code') {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 2000);
        onNotify('Referral code copied to clipboard.');
      } else {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
        onNotify('Shareable referral link copied to clipboard.');
      }
    } catch {
      onNotify('Copy failed — please select and copy the text manually.');
    }
  };

  const handleNativeShare = async () => {
    const shareText = `Join the free 30-day virtual internship program at Codex Solutions and Technologies using my referral code ${referralCode}: ${referralLink}`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Codex Solutions Internship Referral',
          text: shareText,
          url: referralLink,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    copyText(referralLink, 'link');
  };

  const totalReferrals = Math.max(
    Number(codeIndex?.referralCount || 0),
    referrals.length
  );
  const verifiedReferrals = Number(codeIndex?.verifiedCount || 0);

  return (
    <div className="space-y-6" data-tour="tour-portal-refer">
      {/* Header & Referral Code Card */}
      <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#9A144A] font-semibold">
              Student Community
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0D1326] mt-1">
              {settings.programTitle || 'Refer and Earn'}
            </h2>
            <p className="text-sm text-[#475569] mt-1 max-w-2xl">
              Share your unique Codex Solutions referral link with classmates and peers. Registrations using your link are tracked directly in Firebase Firestore.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold ${
              settings.isEnabled
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                settings.isEnabled ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            />
            {settings.isEnabled
              ? 'Program Active'
              : 'Tracking Active • Rewards Not Configured'}
          </span>
        </div>

        {/* Code & Link Box */}
        <div className="grid lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 rounded-2xl bg-gradient-to-br from-[#0B1F44] to-[#132D5E] text-white p-5 border border-[#C9A23F]/40 flex flex-col justify-between gap-3">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#E2BE5B] font-semibold">
                Your Unique Referral Code
              </div>
              <div className="font-mono text-2xl font-extrabold tracking-wider mt-1.5">
                {referralCode}
              </div>
            </div>
            <button
              type="button"
              onClick={() => copyText(referralCode, 'code')}
              className="inline-flex items-center justify-center gap-2 py-2 px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              {copiedCode ? (
                <Check className="w-3.5 h-3.5 text-emerald-300" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#E2BE5B]" />
              )}
              {copiedCode ? 'Copied Code' : 'Copy Referral Code'}
            </button>
          </div>

          <div className="lg:col-span-8 rounded-2xl border border-[#ECE8F0] bg-[#FAF9FC] p-5 flex flex-col justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-[#0D1326] mb-1">
                Shareable Registration Link
              </div>
              <div className="rounded-xl bg-white border border-[#CBD5E1] px-3.5 py-2.5 text-xs font-mono text-[#334155] break-all">
                {referralLink}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => copyText(referralLink, 'link')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] hover:opacity-95 text-white text-xs font-semibold cursor-pointer"
              >
                {copiedLink ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedLink ? 'Link Copied' : 'Copy Referral Link'}
              </button>
              <button
                type="button"
                onClick={handleNativeShare}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-slate-50 text-[#0D1326] text-xs font-semibold cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5 text-[#9A144A]" />
                Share Link
              </button>
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-[#ECE8F0] p-4">
            <div className="text-xs text-[#64748B] font-medium">
              Total Tracked Referrals
            </div>
            <div className="text-2xl font-extrabold text-[#0D1326] mt-1 tabular-nums">
              {totalReferrals}
            </div>
          </div>
          <div className="rounded-xl border border-[#ECE8F0] p-4">
            <div className="text-xs text-[#64748B] font-medium">
              Admin-Verified Referrals
            </div>
            <div className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">
              {verifiedReferrals}
            </div>
          </div>
          <div className="rounded-xl border border-[#ECE8F0] p-4">
            <div className="text-xs text-[#64748B] font-medium">
              Reward Issuance Mode
            </div>
            <div className="text-sm font-bold text-[#0D1326] mt-1.5">
              Admin-Verified Rules Only
            </div>
          </div>
        </div>
      </div>

      {/* Admin-Configured Eligibility & Terms */}
      <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-[#0D1326]">
          <Info className="w-4 h-4 text-[#9A144A]" />
          Program Eligibility &amp; Terms (Admin-Managed)
        </div>
        <div className="grid md:grid-cols-3 gap-4 text-xs sm:text-sm">
          <div className="rounded-xl bg-[#FAF9FC] border border-[#ECE8F0] p-4 space-y-1">
            <div className="font-bold text-[#0D1326]">Configured Benefits</div>
            <p className="text-[#475569] leading-relaxed">
              {settings.rewardDescription}
            </p>
          </div>
          <div className="rounded-xl bg-[#FAF9FC] border border-[#ECE8F0] p-4 space-y-1">
            <div className="font-bold text-[#0D1326]">Eligibility Rules</div>
            <p className="text-[#475569] leading-relaxed">
              {settings.eligibilityRules}
            </p>
          </div>
          <div className="rounded-xl bg-[#FAF9FC] border border-[#ECE8F0] p-4 space-y-1">
            <div className="font-bold text-[#0D1326]">Verification Terms</div>
            <p className="text-[#475569] leading-relaxed">{settings.terms}</p>
          </div>
        </div>
      </div>

      {/* Referral Tracking List */}
      <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6">
        <h3 className="font-display text-base font-bold text-[#0D1326] mb-4 flex items-center gap-2">
          <Users className="w-4 h-4 text-[#9A144A]" />
          Your Tracked Referrals
        </h3>

        {loading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-sm text-[#64748B]">
            <Loader2 className="w-4 h-4 animate-spin text-[#9A144A]" />
            Loading referral history...
          </div>
        ) : referrals.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#FAF9FC] p-6 text-center text-sm text-[#64748B]">
            No students have registered with your referral code yet. Share your link above to track referrals in real time.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#ECE8F0] text-[#64748B]">
                  <th className="py-2.5 pr-4 font-semibold">Referred Student</th>
                  <th className="py-2.5 pr-4 font-semibold">Internship Domain</th>
                  <th className="py-2.5 pr-4 font-semibold">Status</th>
                  <th className="py-2.5 font-semibold">Admin Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE8F0]">
                {referrals.map((ref) => (
                  <tr key={ref.referralId}>
                    <td className="py-3 pr-4 font-semibold text-[#0D1326]">
                      {ref.referredStudentName}
                    </td>
                    <td className="py-3 pr-4 text-[#475569]">
                      {ref.referredDomain}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          ref.status === 'approved'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : ref.status === 'eligible'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : ref.status === 'rejected'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {ref.status === 'approved' && (
                          <CheckCircle2 className="w-3 h-3" />
                        )}
                        {ref.status.charAt(0).toUpperCase() + ref.status.slice(1)}
                      </span>
                    </td>
                    <td className="py-3 text-[#64748B]">
                      {ref.adminNote || 'Pending admin review'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
