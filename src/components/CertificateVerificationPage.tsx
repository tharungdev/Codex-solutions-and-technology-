import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Download,
  Loader2,
  Search,
  Share2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  apiFetchPublicAccessPolicy,
  verifyCertificateById,
} from '../firebase';
import { downloadFromCertificateRecord } from '../utils/pdfGenerator';
import {
  BRAND_ASSETS,
  CODEX_ENTERPRISE,
  computeInclusive30DayPeriod,
  formatCertificateIdDisplay,
  formatInternshipDateDisplay,
} from '../data/curriculum';
import {
  DEFAULT_PUBLIC_ACCESS_POLICY,
  type PublicAccessPolicy,
} from '../utils/accessControl';
import { TurnstileWidget } from './TurnstileWidget';
import { CertificatePreview } from './CertificatePreview';
import { LinkedInIcon } from './LinkedInIcon';
import type { CertificateRecord } from '../types';

interface CertificateVerificationPageProps {
  initialId?: string;
  onNavigateHome: () => void;
  onOpenPortal: () => void;
}

export function CertificateVerificationPage({
  initialId = '',
  onNavigateHome,
  onOpenPortal,
}: CertificateVerificationPageProps) {
  const [certQuery, setCertQuery] = useState(initialId);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [record, setRecord] = useState<CertificateRecord | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [accessPolicy, setAccessPolicy] = useState<PublicAccessPolicy>(
    DEFAULT_PUBLIC_ACCESS_POLICY
  );
  const [policyLoaded, setPolicyLoaded] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [verifyError, setVerifyError] = useState('');

  useEffect(() => {
    void apiFetchPublicAccessPolicy().then((policy) => {
      setAccessPolicy(policy);
      setPolicyLoaded(true);
    });
  }, []);

  const performLookup = async (idToSearch: string, skipCaptchaCheck = false) => {
    const trimmed = idToSearch.trim();
    if (!trimmed) return;
    if (
      !skipCaptchaCheck &&
      accessPolicy.requireCaptchaOnVerify &&
      !turnstileToken
    ) {
      setVerifyError('Please complete the security verification before checking a certificate.');
      return;
    }

    setVerifyError('');
    setLoading(true);
    setHasSearched(false);
    try {
      const result = await verifyCertificateById(
        trimmed,
        accessPolicy.requireCaptchaOnVerify ? turnstileToken : undefined
      );
      setRecord(result);
      setHasSearched(true);
    } catch (err) {
      setRecord(null);
      setVerifyError(
        err instanceof Error
          ? err.message
          : 'Unable to verify certificate right now. Please try again.'
      );
    } finally {
      setLoading(false);
      if (accessPolicy.requireCaptchaOnVerify) {
        setTurnstileToken('');
        setTurnstileResetKey((k) => k + 1);
      }
    }
  };

  useEffect(() => {
    if (!initialId) return;
    setCertQuery(initialId);
    if (policyLoaded && !accessPolicy.requireCaptchaOnVerify) {
      void performLookup(initialId, true);
    }
  }, [initialId, policyLoaded, accessPolicy.requireCaptchaOnVerify]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(certQuery);
  };

  const displayCertId = record?.certificateId
    ? formatCertificateIdDisplay(record.certificateId)
    : certQuery.trim().toUpperCase();

  const period = record ? computeInclusive30DayPeriod(record.startDate) : null;
  const durationLabel = period ? period.durationLabel : '30 Days (1 Month)';
  const formattedStartDate = period ? period.startDisplay : '—';
  const formattedEndDate = period ? period.endDisplay : '—';
  const formattedIssueDate = record?.issueDate
    ? formatInternshipDateDisplay(record.issueDate)
    : '—';

  const handleShare = async () => {
    const formattedId = (displayCertId || certQuery).trim();
    const url = `${window.location.origin}/verify.html?id=${encodeURIComponent(formattedId)}`;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch {
      // ignore
    }
  };

  const handleDownloadPdf = async () => {
    if (!record || record.status === 'REVOKED') return;
    setDownloading(true);
    try {
      await downloadFromCertificateRecord(record);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFCFE] text-[#0D1326] flex flex-col justify-between">
      {/* Top Corporate Navigation Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#DCE7F2]">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-3 cursor-pointer text-left group"
          >
            <span className="w-8 h-8 rounded-lg bg-[#0B1F44] text-white font-display font-extrabold text-sm flex items-center justify-center shadow-xs">
              C
            </span>
            <div>
              <div className="font-display font-black text-sm tracking-tight text-[#0D1326] group-hover:text-[#0F4C81] transition-colors">
                CODEX SOLUTIONS
              </div>
              <div className="text-[9px] font-mono tracking-[0.16em] text-[#0F4C81] font-bold uppercase">
                AND TECHNOLOGIES
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE7F2] hover:bg-slate-50 text-xs font-semibold text-[#475569] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </button>
            <button
              type="button"
              onClick={onOpenPortal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F4C81] hover:bg-[#1D6FA5] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <span>Student Portal</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Verification Container */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF4FC] border border-[#D2E5F5] text-[#0F4C81] text-xs font-bold font-mono tracking-wider mb-3 uppercase">
            Official Firestore Registry Verification
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-[#0D1326] tracking-tight mb-2">
            Certificate Authenticity Verification
          </h1>
          <p className="text-sm text-[#64748B] max-w-lg mx-auto leading-relaxed">
            Enter the unique certificate ID (e.g.{' '}
            <span className="font-mono font-bold text-[#0D1326]">CODEX-INT-2026-00001</span>) to verify
            authenticity directly against the Codex Solutions and Technologies central database.
          </p>

          {/* Realistic MSME & StartupTN Recognition Strip */}
          <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-5 rounded-xl border border-[#DCE7F2] bg-white px-5 py-2.5 shadow-2xs">
            <img
              src={BRAND_ASSETS.msmeOfficial}
              alt="MSME — Micro, Small & Medium Enterprises Government of India"
              className="h-11 w-auto object-contain"
            />
            <span className="h-8 w-px bg-[#DCE7F2]" aria-hidden="true" />
            <img
              src={BRAND_ASSETS.startupTn}
              alt="StartupTN — Government of Tamil Nadu"
              className="h-7 w-auto object-contain"
            />
          </div>
        </div>

        {/* Input Form Card */}
        <div className="bg-white rounded-2xl border border-[#DCE7F2] shadow-sm p-5 sm:p-7 mb-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="certificate-search-input"
                className="block text-xs font-semibold text-[#0D1326] mb-1.5"
              >
                Certificate Identifier Number
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="certificate-search-input"
                  type="text"
                  required
                  value={certQuery}
                  onChange={(e) => setCertQuery(e.target.value)}
                  placeholder="e.g. CODEX-INT-2026-00001"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#CBD5E1] text-sm font-mono text-[#0D1326] placeholder-[#94A3B8] focus:outline-none focus:border-[#0F4C81] focus:ring-2 focus:ring-[#0F4C81]/10 uppercase transition-all"
                />
              </div>
            </div>

            {initialId && accessPolicy.requireCaptchaOnVerify && !hasSearched && !verifyError && (
              <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-2.5 text-xs text-[#1E3A5F]">
                Certificate ID loaded from link. Complete the security verification below and click{' '}
                <strong>Verify Certificate</strong> to view the verified record.
              </div>
            )}

            {accessPolicy.requireCaptchaOnVerify && (
              <TurnstileWidget
                siteKey={accessPolicy.turnstileSiteKey}
                action="certificate_verify"
                resetKey={turnstileResetKey}
                disabled={loading}
                onTokenChange={setTurnstileToken}
              />
            )}

            {verifyError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{verifyError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={
                loading ||
                !certQuery.trim() ||
                (accessPolicy.requireCaptchaOnVerify && !turnstileToken)
              }
              className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#0F4C81] hover:bg-[#83113E] text-white text-sm font-bold shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying Against Firestore Registry...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Verify Certificate</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Verification Result Card */}
        {hasSearched && (
          <div className="codex-modal-enter">
            {record && record.status !== 'REVOKED' ? (
              <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5]/70 p-6 sm:p-8 shadow-sm space-y-6">
                {/* Status Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#A7F3D0]/70">
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-6 h-6 text-emerald-700" />
                    </div>
                    <div>
                      <h2 className="text-lg sm:text-xl font-bold text-emerald-800 leading-tight">
                        Valid Digital Certificate
                      </h2>
                      <p className="text-xs sm:text-sm text-emerald-700 mt-0.5">
                        Verified against the official Firebase Firestore registry of {CODEX_ENTERPRISE.brand}.
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-700 text-white text-xs font-mono font-bold uppercase tracking-wider">
                    Status: Valid
                  </span>
                </div>

                {/* Authoritative Verification Metadata */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 font-bold mb-0.5">
                      ORGANIZATION
                    </div>
                    <div className="text-sm sm:text-base font-bold text-[#0D1326]">
                      {CODEX_ENTERPRISE.brand}
                    </div>
                    <div className="text-xs text-[#64748B] mt-0.5">
                      {CODEX_ENTERPRISE.legalName} · {CODEX_ENTERPRISE.udyamNumber}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 font-bold mb-0.5">
                      CERTIFICATE ID
                    </div>
                    <div className="text-sm sm:text-base font-bold font-mono text-[#0D1326]">
                      {displayCertId}
                    </div>
                    {record.studentCode && (
                      <div className="text-xs font-mono text-[#64748B] mt-0.5">
                        Intern ID: {record.studentCode}
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 font-bold mb-0.5">
                      STUDENT FULL NAME
                    </div>
                    <div className="text-base sm:text-lg font-bold text-[#0D1326]">
                      {record.studentName}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 font-bold mb-0.5">
                      COLLEGE / INSTITUTION
                    </div>
                    <div className="text-sm sm:text-base font-semibold text-[#0D1326]">
                      {record.college || 'Registered Academic Institution'}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 font-bold mb-0.5">
                      INTERNSHIP DOMAIN
                    </div>
                    <div className="text-sm sm:text-base font-bold text-[#0D1326]">
                      {record.internshipDomain}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 font-bold mb-0.5">
                      INTERNSHIP DURATION
                    </div>
                    <div className="text-xs sm:text-sm font-semibold text-[#0D1326]">
                      {durationLabel}
                    </div>
                    <div className="text-xs text-[#64748B] font-mono mt-0.5 tabular-nums">
                      Start: {formattedStartDate} · End: {formattedEndDate}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 font-bold mb-0.5">
                      CERTIFICATE ISSUE DATE &amp; STATUS
                    </div>
                    <div className="text-xs sm:text-sm font-semibold text-[#0D1326] tabular-nums">
                      {formattedIssueDate} ·{' '}
                      <span className="text-emerald-700 font-bold">Valid</span>
                    </div>
                  </div>
                </div>

                {/* Live Visual Certificate Preview */}
                <div className="pt-2">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 font-bold mb-2">
                    ISSUED CERTIFICATE PREVIEW
                  </div>
                  <CertificatePreview
                    studentName={record.studentName}
                    studentCode={record.studentCode}
                    internshipDomain={record.internshipDomain}
                    startDate={record.startDate}
                    endDate={record.endDate}
                    issueDate={record.issueDate}
                    certificateId={displayCertId}
                    college={record.college}
                  />
                </div>

                {/* Actions: Download PDF and Copy Link */}
                <div className="pt-4 border-t border-[#A7F3D0]/70 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    disabled={downloading}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B1F44] hover:bg-[#132A5B] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                  >
                    {downloading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    <span>Download Official Certificate PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-800 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Link Copied</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Share Verification Link</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : record && record.status === 'REVOKED' ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6 sm:p-8 text-center">
                <div className="w-12 h-12 rounded-full bg-rose-100 border border-rose-300 flex items-center justify-center mx-auto mb-3">
                  <ShieldAlert className="w-6 h-6 text-rose-700" />
                </div>
                <span className="inline-block px-3 py-1 rounded-full bg-rose-700 text-white text-xs font-mono font-bold uppercase mb-2">
                  Status: Revoked
                </span>
                <h2 className="text-lg font-bold text-rose-800 mb-1">
                  Certificate Revoked or Invalidated
                </h2>
                <p className="text-xs sm:text-sm text-rose-700 max-w-md mx-auto mb-4">
                  The credential with ID <span className="font-mono font-bold">{displayCertId}</span>{' '}
                  for <strong>{record.studentName}</strong> ({record.internshipDomain}) has been
                  revoked by {CODEX_ENTERPRISE.brand}.
                </p>
                <div className="text-xs text-[#64748B]">
                  For inquiries, please contact our verification office at{' '}
                  <a
                    href={`mailto:${CODEX_ENTERPRISE.email}`}
                    className="text-[#0F4C81] underline font-semibold"
                  >
                    {CODEX_ENTERPRISE.email}
                  </a>
                  .
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 text-center shadow-xs">
                <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-300 flex items-center justify-center mx-auto mb-3">
                  <AlertCircle className="w-6 h-6 text-[#64748B]" />
                </div>
                <h2 className="text-lg font-bold text-[#0D1326] mb-1">
                  Certificate Not Found
                </h2>
                <p className="text-xs sm:text-sm text-[#64748B] max-w-md mx-auto">
                  No verified record in Firebase Firestore matched{' '}
                  <span className="font-mono font-bold text-[#0D1326]">{certQuery}</span>. A QR code
                  or ID alone is never accepted without a matching central registry record.
                </p>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#DCE7F2] bg-white py-6 text-center text-xs text-[#64748B]">
        <div className="max-w-4xl mx-auto px-4">
          <p className="font-medium text-[#0D1326] mb-1">
            {CODEX_ENTERPRISE.legalName} • {CODEX_ENTERPRISE.brand}
          </p>
          <p className="text-[11px]">
            {CODEX_ENTERPRISE.address} • MSME / Udyam Reg.: {CODEX_ENTERPRISE.udyamNumber}
          </p>
          <p className="text-[11px] mt-1.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <a
              href={`mailto:${CODEX_ENTERPRISE.email}`}
              className="text-[#0F4C81] font-semibold hover:underline"
            >
              {CODEX_ENTERPRISE.email}
            </a>
            <span aria-hidden="true">·</span>
            <a
              href={CODEX_ENTERPRISE.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#0F4C81] font-semibold hover:underline"
            >
              <LinkedInIcon className="w-3.5 h-3.5 shrink-0" />
              <span>LinkedIn Profile</span>
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
