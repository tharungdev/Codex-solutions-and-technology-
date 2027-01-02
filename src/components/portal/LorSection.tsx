import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Download,
  FileImage,
  FileText,
  Loader2,
  Lock,
  Printer,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { fetchStudentLor } from '../../portalApi';
import { computeInclusive30DayPeriod } from '../../data/curriculum';
import type {
  CertificateRecord,
  CredentialBadgeStatus,
  InternshipStudent,
  RecommendationLetter,
  TaskSubmission,
  WebsiteSettings,
} from '../../types';
import { LorPreview } from '../LorPreview';
import { buildEffectiveLorRecord, resolveLorDocument } from '../../utils/lorContent';
import {
  downloadRecommendationLetterPdf,
  downloadRecommendationLetterPng,
} from '../../utils/pdfGenerator';

interface LorSectionProps {
  token: string;
  student: InternshipStudent;
  tasks: TaskSubmission[];
  certificate: CertificateRecord | null;
  initialLor?: RecommendationLetter | null;
  paymentPaid: boolean;
  settings: WebsiteSettings;
  allTasksApproved: boolean;
  approvedTasksCount: number;
  totalTasksCount: number;
  onNotify: (msg: string) => void;
  onGoToTasks: () => void;
  onGoToCertificates: () => void;
}

function LorStatusPill({ status }: { status: CredentialBadgeStatus }) {
  if (status === 'Issued') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Issued
      </span>
    );
  }
  if (status === 'Processing') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-900 border border-amber-300">
        <Clock className="w-3.5 h-3.5" />
        Processing
      </span>
    );
  }
  if (status === 'Unlocked') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#FDF8EC] text-[#0D1326] border border-[#D4A024]">
        <Sparkles className="w-3.5 h-3.5 text-[#B5831A]" />
        Pay to Unlock
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
      <Lock className="w-3.5 h-3.5" />
      Locked
    </span>
  );
}

export function LorSection({
  token,
  student,
  tasks,
  certificate,
  initialLor = null,
  paymentPaid,
  settings,
  allTasksApproved,
  approvedTasksCount,
  totalTasksCount,
  onNotify,
  onGoToTasks,
  onGoToCertificates,
}: LorSectionProps) {
  const [fetchedLor, setFetchedLor] = useState<RecommendationLetter | null>(
    initialLor
  );
  const [loading, setLoading] = useState(!initialLor && token !== 'demo-tour-token');
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingPng, setDownloadingPng] = useState(false);

  const isDemo = token === 'demo-tour-token';

  useEffect(() => {
    if (initialLor) {
      setFetchedLor(initialLor);
      setLoading(false);
    }
  }, [initialLor]);

  useEffect(() => {
    if (isDemo) {
      setLoading(false);
      return;
    }
    let mounted = true;
    fetchStudentLor(token)
      .then((rec) => {
        if (mounted && rec) setFetchedLor(rec);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [token, isDemo, paymentPaid]);

  const effectiveLor = buildEffectiveLorRecord({
    student,
    lor: fetchedLor || initialLor,
    certificate,
    tasks,
    paymentPaid,
  });

  const isUnlocked = Boolean(effectiveLor && effectiveLor.status === 'approved');
  const lorBadgeStatus: CredentialBadgeStatus = isUnlocked
    ? 'Issued'
    : (fetchedLor?.status || effectiveLor?.status || student.lorStatus) === 'requested'
    ? 'Processing'
    : allTasksApproved
    ? 'Unlocked'
    : 'Locked';

  const period = computeInclusive30DayPeriod(
    effectiveLor?.internshipStartDate || student.internshipStartDate
  );
  const approvedTasks = tasks
    .filter((t) => t.status === 'approved')
    .sort((a, b) => a.order - b.order);
  const approvedTaskTitles =
    effectiveLor && effectiveLor.approvedTaskTitles?.length
      ? effectiveLor.approvedTaskTitles
      : approvedTasks.map((t) => t.title).filter(Boolean);
  const resolvedDoc =
    isUnlocked && effectiveLor
      ? resolveLorDocument(effectiveLor, settings, tasks)
      : null;

  const handlePrintLor = () => {
    if (!effectiveLor || effectiveLor.status !== 'approved' || typeof window === 'undefined') {
      return;
    }
    document.body.classList.add('codex-printing-doc');
    const cleanup = () => {
      document.body.classList.remove('codex-printing-doc');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => {
      window.print();
      setTimeout(cleanup, 1200);
    }, 60);
  };

  const handleDownloadPdf = async () => {
    if (!effectiveLor || effectiveLor.status !== 'approved') return;
    setDownloadingPdf(true);
    try {
      await downloadRecommendationLetterPdf(effectiveLor, settings, tasks);
      onNotify('Official A4 Letter of Recommendation PDF downloaded.');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to generate LOR PDF.'
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadPng = async () => {
    if (!effectiveLor || effectiveLor.status !== 'approved') return;
    setDownloadingPng(true);
    try {
      await downloadRecommendationLetterPng(effectiveLor, settings, tasks);
      onNotify('High-resolution Letter of Recommendation PNG image downloaded.');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to generate LOR PNG image.'
      );
    } finally {
      setDownloadingPng(false);
    }
  };

  if (loading && !isUnlocked) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 flex items-center justify-center gap-2 text-sm text-[#475569]">
        <Loader2 className="w-4 h-4 animate-spin text-[#9A144A]" />
        Checking your Letter of Recommendation status...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.16em] font-bold text-[#9A144A]">
              Official Credential · Codex Solutions &amp; Technologies
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0D1326]">
                Recommendation Letter
              </h2>
              <LorStatusPill status={lorBadgeStatus} />
            </div>
            <p className="text-sm text-[#475569] max-w-2xl">
              {isUnlocked
                ? 'Your official Codex Solutions and Technologies Letter of Recommendation has been verified and issued. Print, save as A4 PDF, or download PNG below.'
                : allTasksApproved
                ? 'You have completed all required tasks and unlocked eligibility. Complete the certificate processing verification or wait for administrator approval to issue your official LOR.'
                : 'Your official signed Letter of Recommendation unlocks once all required internship modules are approved and verified under program rules.'}
            </p>
          </div>

          {isUnlocked && effectiveLor && (
            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={handlePrintLor}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#9A144A] hover:bg-[#7E103C] text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print / Save PDF
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={downloadingPdf || downloadingPng}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#9A144A] hover:bg-[#C2185B] text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-60 cursor-pointer border border-[#D4A024]/60"
              >
                {downloadingPdf ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#E2BE5B]" />
                ) : (
                  <Download className="w-4 h-4 text-[#E2BE5B]" />
                )}
                Download PDF
              </button>
              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={downloadingPng || downloadingPdf}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#FCE7F3] text-[#0D1326] text-sm font-semibold shadow-2xs transition-colors disabled:opacity-60 cursor-pointer"
              >
                {downloadingPng ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileImage className="w-4 h-4 text-[#9A144A]" />
                )}
                PNG
              </button>
            </div>
          )}
        </div>

        {/* Dynamic Recommendation Letter Summary Grid */}
        <div className="pt-4 border-t border-[#E5DCE6] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl bg-[#FAF8FB] border border-[#E2E8F0] px-3.5 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
              Student Name
            </div>
            <div className="mt-0.5 font-bold text-[#0D1326] truncate">
              {effectiveLor?.studentName || student.fullName}
            </div>
          </div>
          <div className="rounded-xl bg-[#FAF8FB] border border-[#E2E8F0] px-3.5 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
              Internship Domain
            </div>
            <div className="mt-0.5 font-bold text-[#0D1326] truncate">
              {effectiveLor?.internshipDomain || student.internshipDomain}
            </div>
          </div>
          <div className="rounded-xl bg-[#FAF8FB] border border-[#E2E8F0] px-3.5 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
              Internship Duration
            </div>
            <div className="mt-0.5 font-semibold text-[#0D1326]">
              {period.durationLabel} ({period.startDisplay} – {period.endDisplay})
            </div>
          </div>
          <div className="rounded-xl bg-[#FAF8FB] border border-[#E2E8F0] px-3.5 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
              Tasks Completed
            </div>
            <div className="mt-0.5 font-bold text-[#0D1326]">
              {approvedTasksCount} of {totalTasksCount} Approved Milestones
            </div>
          </div>
          <div className="rounded-xl bg-[#FAF8FB] border border-[#E2E8F0] px-3.5 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
              Recommendation Letter ID
            </div>
            <div className="mt-0.5 font-mono font-bold text-[#9A144A] truncate">
              {isUnlocked && effectiveLor
                ? effectiveLor.lorCode
                : student.lorCode || 'Issued Upon Approval'}
            </div>
          </div>
          <div className="rounded-xl bg-[#FDF8EC] border border-[#E2D3AA] px-3.5 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9B7421]">
              Issue Date
            </div>
            <div className="mt-0.5 font-semibold text-[#0D1326] inline-flex items-center gap-1.5">
              {isUnlocked && effectiveLor ? (
                <>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{effectiveLor.issuedDate}</span>
                </>
              ) : (
                <span>Pending Issuance</span>
              )}
            </div>
          </div>
        </div>

        {/* Performance Evaluation & Verified Task List */}
        {(resolvedDoc?.mentorEvaluation ||
          effectiveLor?.performanceSummary ||
          approvedTaskTitles.length > 0) && (
          <div className="rounded-xl border border-[#E5DCE6] bg-[#FAF9FC] p-4 space-y-2.5">
            <div className="text-[11px] font-mono uppercase tracking-[0.14em] font-bold text-[#9A144A]">
              Performance Evaluation &amp; Completed Modules
            </div>
            <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
              {resolvedDoc?.mentorEvaluation ||
                effectiveLor?.performanceSummary ||
                (approvedTasksCount > 0
                  ? `${student.fullName} has completed ${approvedTasksCount} of ${totalTasksCount} verified project milestones in ${student.internshipDomain}.`
                  : `Performance evaluation will be compiled once internship project modules are reviewed and approved.`)}
            </p>
            {approvedTaskTitles.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {approvedTaskTitles.map((title, idx) => (
                  <span
                    key={`${title}-${idx}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#E2E8F0] text-[11px] font-medium text-[#0D1326]"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D4A024]" />
                    {title}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Unlocked A4 Portrait Live Preview */}
      {isUnlocked && effectiveLor ? (
        <div className="space-y-4">
          <div className="codex-print-target">
            <LorPreview
              lor={effectiveLor}
              settings={settings}
              tasks={tasks}
              onNotify={onNotify}
            />
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-sm text-[#334155]">
              <div className="w-9 h-9 rounded-xl bg-[#FCE7F3] border border-[#F2C6D8] text-[#9A144A] flex items-center justify-center shrink-0">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <div className="font-semibold text-[#0D1326]">
                  Also unlocked: Completion Certificate
                </div>
                <div className="text-xs text-[#64748B]">
                  View or download your QR-verified A4 landscape certificate in PDF or PNG.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onGoToCertificates}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E5DCE6] bg-[#FAF8FB] hover:bg-[#FCE7F3] text-xs font-semibold text-[#9A144A] cursor-pointer"
            >
              Open Certificate Tab
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : !allTasksApproved ? (
        /* Locked — Tasks Not Yet Completed */
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 text-center max-w-2xl mx-auto">
          <div className="w-12 h-12 rounded-2xl bg-[#FCE7F3] border border-[#F2C6D8] text-[#9A144A] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="mt-4 font-display text-lg font-bold text-[#0D1326]">
            Complete All {totalTasksCount} Internship Tasks First
          </h3>
          <p className="mt-2 text-sm text-[#475569]">
            You currently have{' '}
            <strong className="text-[#0D1326]">
              {approvedTasksCount} of {totalTasksCount}
            </strong>{' '}
            project modules approved. Finish all assigned modules to become eligible
            for both your Completion Certificate and official Letter of Recommendation.
          </p>
          <div className="mt-5">
            <button
              type="button"
              onClick={onGoToTasks}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#9A144A] hover:bg-[#C2185B] text-white text-sm font-semibold cursor-pointer"
            >
              Continue Internship Tasks
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        /* Locked — Tasks Done, Waiting for Verified Certificate Processing Payment */
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 text-center max-w-2xl mx-auto space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#0D1326]">
              Unlock Your Certificate + Letter of Recommendation Together
            </h3>
            <p className="mt-2 text-sm text-[#475569] leading-relaxed">
              All {totalTasksCount} internship modules are approved! Complete the one-time{' '}
              <strong className="text-[#0D1326]">
                ₹{settings.certificateFeeInr} certificate processing fee
              </strong>{' '}
              via Razorpay to immediately unlock both your QR-verified Completion
              Certificate and signed Letter of Recommendation (PDF &amp; PNG).
            </p>
          </div>

          {effectiveLor?.status === 'requested' && (
            <div className="inline-flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs text-amber-800">
              <Clock className="w-4 h-4 shrink-0" />
              Your earlier LOR request is on file and will unlock automatically once payment is verified.
            </div>
          )}

          <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onGoToCertificates}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#9A144A] hover:bg-[#C2185B] text-white text-sm font-semibold shadow-sm cursor-pointer"
            >
              Pay ₹{settings.certificateFeeInr} &amp; Unlock Certificate + LOR
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
