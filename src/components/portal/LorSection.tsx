import { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  Loader2,
  Lock,
  Send,
  XCircle,
} from 'lucide-react';
import { apiRequestLor, fetchStudentLor } from '../../portalApi';
import type {
  InternshipStudent,
  RecommendationLetter,
  WebsiteSettings,
} from '../../types';
import { downloadRecommendationLetterPdf } from '../../utils/pdfGenerator';

interface LorSectionProps {
  token: string;
  student: InternshipStudent;
  approvedCount: number;
  totalCount: number;
  allTasksApproved: boolean;
  settings: WebsiteSettings;
  onNotify: (msg: string) => void;
  onGoToTasks: () => void;
}

export function LorSection({
  token,
  student,
  approvedCount,
  totalCount,
  allTasksApproved,
  settings,
  onNotify,
  onGoToTasks,
}: LorSectionProps) {
  const [lor, setLor] = useState<RecommendationLetter | null>(null);
  const [loading, setLoading] = useState(true);
  const [purpose, setPurpose] = useState('Campus Placement / Job Application');
  const [studentNotes, setStudentNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchStudentLor(token)
      .then((rec) => {
        if (!active) return;
        setLor(rec);
        if (rec?.purpose) setPurpose(rec.purpose);
        if (rec?.studentNotes) setStudentNotes(rec.studentNotes);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allTasksApproved) {
      onNotify('Complete and get all 5 assigned tasks approved before requesting a Letter of Recommendation.');
      return;
    }
    setSubmitting(true);
    try {
      const saved = await apiRequestLor(token, student, {
        purpose,
        studentNotes,
      });
      setLor(saved);
      onNotify('Letter of Recommendation request submitted for administrator review.');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to submit LOR request.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!lor || lor.status !== 'approved') return;
    setDownloading(true);
    try {
      await downloadRecommendationLetterPdf(lor, settings);
      onNotify('Official Letter of Recommendation PDF downloaded.');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Could not generate LOR PDF.'
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6" data-tour="tour-portal-lor">
      <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#9A144A] font-semibold">
              Official Credential
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0D1326] mt-1">
              Letter of Recommendation (LOR)
            </h2>
            <p className="text-sm text-[#475569] mt-1 max-w-2xl">
              Request an official Codex Solutions and Technologies Letter of Recommendation signed by our leadership team after completing all five assigned internship tasks.
            </p>
          </div>
          {lor?.status === 'approved' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Approved &amp; Ready
            </span>
          ) : lor?.status === 'requested' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
              <Clock className="w-3.5 h-3.5" />
              Pending Admin Review
            </span>
          ) : lor?.status === 'rejected' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              <XCircle className="w-3.5 h-3.5" />
              Needs Revision
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold">
              {allTasksApproved ? 'Eligible to Request' : 'Locked Until Tasks Approved'}
            </span>
          )}
        </div>

        {/* Eligibility Criteria */}
        <div className="grid sm:grid-cols-3 gap-4 mb-6">
          <div className="rounded-xl border border-[#ECE8F0] bg-[#FAF9FC] p-4">
            <div className="text-xs font-semibold text-[#64748B]">Task Completion</div>
            <div className="mt-1 flex items-center justify-between">
              <span className="text-lg font-extrabold text-[#0D1326] tabular-nums">
                {approvedCount}/{totalCount} Approved
              </span>
              {allTasksApproved ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              ) : (
                <Lock className="w-5 h-5 text-slate-400" />
              )}
            </div>
          </div>
          <div className="rounded-xl border border-[#ECE8F0] bg-[#FAF9FC] p-4">
            <div className="text-xs font-semibold text-[#64748B]">Internship Domain</div>
            <div className="mt-1 text-sm font-bold text-[#0D1326] truncate">
              {student.internshipDomain}
            </div>
            <div className="text-xs font-mono text-[#64748B] mt-0.5">
              ID: {student.studentCode}
            </div>
          </div>
          <div className="rounded-xl border border-[#ECE8F0] bg-[#FAF9FC] p-4">
            <div className="text-xs font-semibold text-[#64748B]">Issuance Policy</div>
            <div className="mt-1 text-sm font-bold text-[#0D1326]">
              Admin Verification Required
            </div>
            <div className="text-xs text-[#64748B] mt-0.5">
              Download unlocks after approval
            </div>
          </div>
        </div>

        {loading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm text-[#64748B]">
            <Loader2 className="w-4 h-4 animate-spin text-[#9A144A]" />
            Loading recommendation status...
          </div>
        ) : lor?.status === 'approved' ? (
          <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/80 via-white to-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <FileCheck2 className="w-5 h-5" />
                </span>
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-emerald-700 font-bold">
                    Approved Reference: {lor.lorCode || student.studentCode}
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#0D1326]">
                    Your Letter of Recommendation Is Ready
                  </h3>
                  <p className="text-xs text-[#475569] mt-0.5">
                    Issued on {lor.issuedDate || 'Verified Date'} • Purpose: {lor.purpose}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={downloading}
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0B1F44] to-[#132D5E] hover:opacity-95 text-white border border-[#C9A23F]/60 text-sm font-bold shadow-sm cursor-pointer disabled:opacity-60"
              >
                {downloading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4 text-[#E2BE5B]" />
                )}
                Download Official LOR PDF
              </button>
            </div>

            {lor.performanceSummary && (
              <div className="rounded-xl bg-white border border-emerald-100 p-4 text-sm text-[#334155]">
                <div className="text-xs font-mono font-semibold text-emerald-800 mb-1">
                  Mentor Evaluation Summary
                </div>
                <p className="leading-relaxed">{lor.performanceSummary}</p>
              </div>
            )}
            {lor.adminRemarks && (
              <div className="rounded-xl bg-[#FAF9FC] border border-[#ECE8F0] p-3.5 text-xs text-[#475569]">
                <span className="font-semibold text-[#0D1326]">Admin Remarks: </span>
                {lor.adminRemarks}
              </div>
            )}
          </div>
        ) : lor?.status === 'requested' ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-amber-900 font-bold">
              <Clock className="w-5 h-5 text-amber-600" />
              Request Submitted — Pending Administrator Review
            </div>
            <p className="text-sm text-[#475569]">
              Our team is reviewing your completed internship tasks and preparing your recommendation letter. Once approved by an administrator, the official PDF download will unlock right here.
            </p>
            <div className="rounded-xl bg-white border border-amber-200/70 p-4 text-xs space-y-1.5 text-[#334155]">
              <div>
                <span className="font-semibold text-[#0D1326]">Purpose: </span>
                {lor.purpose}
              </div>
              {lor.studentNotes && (
                <div>
                  <span className="font-semibold text-[#0D1326]">Your Notes: </span>
                  {lor.studentNotes}
                </div>
              )}
            </div>
          </div>
        ) : !allTasksApproved ? (
          <div className="rounded-2xl border border-[#ECE8F0] bg-[#FAF9FC] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-xl bg-slate-200/80 text-slate-600 flex items-center justify-center shrink-0">
                <Award className="w-5 h-5" />
              </span>
              <div>
                <h3 className="font-bold text-sm text-[#0D1326]">
                  Complete All {totalCount} Tasks to Unlock LOR Requests
                </h3>
                <p className="text-xs text-[#475569] mt-1">
                  You currently have {approvedCount} of {totalCount} tasks approved. Once all five assigned tasks are approved, you can submit your Letter of Recommendation request here.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onGoToTasks}
              className="px-4 py-2.5 rounded-xl bg-[#9A144A] hover:opacity-95 text-white text-xs font-semibold shrink-0 cursor-pointer"
            >
              Continue Tasks
            </button>
          </div>
        ) : (
          <form onSubmit={handleRequestSubmit} className="space-y-4">
            {lor?.status === 'rejected' && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
                <div className="font-bold text-xs uppercase tracking-wider mb-1">
                  Previous Request Feedback
                </div>
                <p>{lor.adminRemarks || 'Please update your request details and resubmit.'}</p>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Purpose of Recommendation *
              </label>
              <input
                type="text"
                required
                maxLength={200}
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="e.g. Campus Placement, Graduate School Application, Software Engineer Role"
                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#9A144A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                Highlights / Project Achievements (Optional)
              </label>
              <textarea
                rows={4}
                maxLength={600}
                value={studentNotes}
                onChange={(e) => setStudentNotes(e.target.value)}
                placeholder="Share key projects, skills, or achievements you would like our mentor team to consider when reviewing your LOR..."
                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#9A144A]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] hover:opacity-95 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              {lor?.status === 'rejected'
                ? 'Resubmit LOR Request'
                : 'Request Letter of Recommendation'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
