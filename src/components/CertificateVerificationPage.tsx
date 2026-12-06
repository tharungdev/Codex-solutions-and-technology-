import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Download,
  ExternalLink,
  Loader2,
  Search,
  Share2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { verifyCertificateById } from '../firebase';
import { downloadFromCertificateRecord } from '../utils/pdfGenerator';
import { CODEX_ENTERPRISE } from '../data/curriculum';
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

  const performLookup = async (idToSearch: string) => {
    const trimmed = idToSearch.trim();
    if (!trimmed) return;
    setLoading(true);
    setHasSearched(false);
    try {
      const result = await verifyCertificateById(trimmed);
      setRecord(result);
    } catch {
      setRecord(null);
    } finally {
      setLoading(false);
      setHasSearched(true);
    }
  };

  useEffect(() => {
    if (initialId) {
      setCertQuery(initialId);
      performLookup(initialId);
    }
  }, [initialId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLookup(certQuery);
  };

  const handleShare = async () => {
    const formattedId = (record?.certificateId || certQuery).trim();
    const url = `${window.location.origin}/verify-certificate?id=${encodeURIComponent(formattedId)}`;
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
    if (!record) return;
    setDownloading(true);
    try {
      await downloadFromCertificateRecord(record);
    } finally {
      setDownloading(false);
    }
  };

  const displayCertId = record?.certificateId
    ? record.certificateId.replace(/^CDX[_-]CERT[_-]/i, 'CDX/CERT/').replace(/_/g, '/')
    : certQuery;

  return (
    <div className="min-h-screen bg-[#FDFCFE] text-[#0D1326] flex flex-col justify-between">
      {/* Top Corporate Navigation Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#ECE8F0]">
        <div className="max-w-4xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-3 cursor-pointer text-left group"
          >
            <span className="w-8 h-8 rounded-lg bg-[#0B1F44] text-white font-display font-extrabold text-sm flex items-center justify-center shadow-xs">
              C
            </span>
            <div>
              <div className="font-display font-black text-sm tracking-tight text-[#0D1326] group-hover:text-[#9A144A] transition-colors">
                CODEX SOLUTIONS
              </div>
              <div className="text-[9px] font-mono tracking-[0.16em] text-[#9A144A] font-bold uppercase">
                AND TECHNOLOGIES
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#ECE8F0] hover:bg-slate-50 text-xs font-semibold text-[#475569] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </button>
            <button
              type="button"
              onClick={onOpenPortal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#9A144A] hover:bg-[#C2185B] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <span>Student Portal</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Verification Container */}
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-16">
        {/* Intro Header Matching Reference */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FDF2F6] border border-[#F3DCE7] text-[#9A144A] text-xs font-bold font-mono tracking-wider mb-3 uppercase">
            Official Credential Verification
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-[#0D1326] tracking-tight mb-2">
            Certificate Authenticity Verification
          </h1>
          <p className="text-sm text-[#64748B] max-w-lg mx-auto leading-relaxed">
            Enter the unique certificate number (e.g.{' '}
            <span className="font-mono font-bold text-[#0D1326]">CDX/CERT/2026/000001</span>) to verify
            the authenticity of a Codex Solutions and Technologies digital certificate.
          </p>
        </div>

        {/* Input Form Card */}
        <div className="bg-white rounded-2xl border border-[#ECE8F0] shadow-sm p-5 sm:p-7 mb-8">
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
                  placeholder="e.g. CDX/CERT/2026/000001"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#CBD5E1] text-sm font-mono text-[#0D1326] placeholder-[#94A3B8] focus:outline-none focus:border-[#9A144A] focus:ring-2 focus:ring-[#9A144A]/10 uppercase transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !certQuery.trim()}
              className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#9A144A] hover:bg-[#83113E] text-white text-sm font-bold shadow-md hover:shadow-lg disabled:opacity-50 transition-all cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying Against Central Registry...</span>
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
              <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5]/70 p-6 sm:p-8 shadow-sm">
                {/* Status Header Matching Reference */}
                <div className="flex items-start gap-3.5 pb-6 border-b border-[#A7F3D0]/70">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-6 h-6 text-emerald-700" />
                  </div>
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold text-emerald-800 leading-tight">
                      Valid Digital Certificate
                    </h2>
                    <p className="text-xs sm:text-sm text-emerald-700 mt-0.5">
                      This credential is officially issued and verified.
                    </p>
                  </div>
                </div>

                {/* Exact Metadata Fields in Reference Layout */}
                <div className="py-6 space-y-4">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 font-bold mb-0.5">
                      INTERN NAME
                    </div>
                    <div className="text-base sm:text-lg font-bold text-[#0D1326] uppercase">
                      {record.studentName}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 font-bold mb-0.5">
                      INTERNSHIP TRACK
                    </div>
                    <div className="text-sm sm:text-base font-bold text-[#0D1326]">
                      {record.internshipDomain}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 font-bold mb-0.5">
                      COLLEGE / UNIVERSITY
                    </div>
                    <div className="text-sm sm:text-base font-bold text-[#0D1326]">
                      {record.college || 'Academic Institution'}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 font-bold mb-0.5">
                      CERTIFICATE ID
                    </div>
                    <div className="text-sm sm:text-base font-bold font-mono text-[#0D1326]">
                      {displayCertId}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 font-bold mb-0.5">
                      ORGANIZATION
                    </div>
                    <div className="text-sm sm:text-base font-bold text-[#0D1326]">
                      {CODEX_ENTERPRISE.brand}
                    </div>
                    <div className="text-xs text-[#64748B] mt-0.5">
                      Registered Enterprise: {CODEX_ENTERPRISE.legalName} · {CODEX_ENTERPRISE.udyamNumber}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div>
                      <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 font-bold mb-0.5">
                        PROGRAM DURATION
                      </div>
                      <div className="text-xs sm:text-sm font-semibold text-[#0D1326]">
                        {record.startDate || '05/12/2026'} to {record.endDate || '02/01/2027'}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 font-bold mb-0.5">
                        DATE OF ISSUE
                      </div>
                      <div className="text-xs sm:text-sm font-semibold text-[#0D1326]">
                        {record.issueDate || '05/12/2026'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Actions: Download PDF and Copy Link */}
                <div className="pt-6 border-t border-[#A7F3D0]/70 flex flex-wrap items-center justify-between gap-3">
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
                <h2 className="text-lg font-bold text-rose-800 mb-1">
                  Certificate Revoked or Invalidated
                </h2>
                <p className="text-xs sm:text-sm text-rose-700 max-w-md mx-auto mb-4">
                  The credential with ID <span className="font-mono font-bold">{displayCertId}</span> has been revoked by administration or superseded.
                </p>
                <div className="text-xs text-[#64748B]">
                  For inquiries, please contact our academic verification office at{' '}
                  <a
                    href={`mailto:${CODEX_ENTERPRISE.email}`}
                    className="text-[#9A144A] underline font-semibold"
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
                <p className="text-xs sm:text-sm text-[#64748B] max-w-md mx-auto mb-4">
                  No record in the central registry matched the identifier{' '}
                  <span className="font-mono font-bold text-[#0D1326]">{certQuery}</span>. Please verify the 6-digit sequence or spelling (e.g. CDX/CERT/2026/000001).
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCertQuery('CDX/CERT/2026/000001');
                    performLookup('CDX/CERT/2026/000001');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#F3DCE7] bg-[#FDF7FA] text-[#9A144A] text-xs font-semibold hover:bg-[#FCECF3] transition-colors cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Try Sample Verified ID: CDX/CERT/2026/000001</span>
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#ECE8F0] bg-white py-6 text-center text-xs text-[#64748B]">
        <div className="max-w-4xl mx-auto px-4">
          <p className="font-medium text-[#0D1326] mb-1">
            {CODEX_ENTERPRISE.legalName} • {CODEX_ENTERPRISE.brand}
          </p>
          <p className="text-[11px]">
            {CODEX_ENTERPRISE.address} • MSME / Udyam Reg.: {CODEX_ENTERPRISE.udyamNumber}
          </p>
        </div>
      </footer>
    </div>
  );
}
