import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Building2,
  Calendar,
  IdCard,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  UserCheck,
} from 'lucide-react';
import {
  EMPLOYEE_COMPANY_NAME,
  generateEmployeeQrDataUrl,
  getPublicEmployeeById,
  normalizeEmployeeId,
  type EmployeeRecord,
} from '../utils/employees';
import { EmployeeIdCard } from './EmployeeIdCard';

interface EmployeeVerificationPageProps {
  employeeId: string;
  onNavigateHome: () => void;
}

type LookupState =
  | { status: 'loading' }
  | { status: 'active'; employee: EmployeeRecord; photoSrc: string; qrDataUrl: string }
  | { status: 'inactive'; employee: EmployeeRecord; photoSrc: string; qrDataUrl: string }
  | { status: 'invalid'; message?: string };

export function EmployeeVerificationPage({
  employeeId,
  onNavigateHome,
}: EmployeeVerificationPageProps) {
  const [state, setState] = useState<LookupState>({ status: 'loading' });
  const normalizedId = normalizeEmployeeId(employeeId || '');

  useEffect(() => {
    let active = true;
    setState({ status: 'loading' });

    if (!normalizedId) {
      setState({ status: 'invalid', message: 'No employee ID was provided.' });
      return;
    }

    (async () => {
      try {
        const result = await getPublicEmployeeById(normalizedId);
        if (!active) return;
        if (result.status === 'invalid' || !result.employee) {
          setState({ status: 'invalid' });
          return;
        }
        const qrDataUrl = await generateEmployeeQrDataUrl(
          result.employee.employeeId,
          640
        ).catch(() => '');
        if (!active) return;
        setState({
          status: result.status,
          employee: result.employee,
          photoSrc: result.photoSrc,
          qrDataUrl,
        });
      } catch {
        if (!active) return;
        setState({
          status: 'invalid',
          message:
            'Unable to complete employee verification right now. Please try again shortly.',
        });
      }
    })();

    return () => {
      active = false;
    };
  }, [normalizedId]);

  return (
    <div className="min-h-screen bg-[#07090C] text-white flex flex-col">
      {/* Subtle metallic ambient glow */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="absolute -top-40 left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full opacity-20 blur-3xl"
          style={{
            background:
              'radial-gradient(ellipse, rgba(212,175,55,0.45) 0%, transparent 70%)',
          }}
        />
      </div>

      {/* Top Official Brand Bar */}
      <header className="relative z-20 border-b border-[#D4AF37]/25 bg-[#090B0F]/95 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-3 text-left cursor-pointer group"
          >
            <img
              src="/codex-logo.svg"
              alt="Codex Skills and Technologies logo"
              className="w-9 h-9 rounded-lg border border-[#D4AF37]/60 shrink-0"
            />
            <div>
              <div className="font-display font-extrabold text-sm tracking-wide text-white group-hover:text-[#F5D77A] transition-colors leading-tight">
                {EMPLOYEE_COMPANY_NAME}
              </div>
              <div className="text-[10px] font-mono tracking-[0.18em] text-[#D4AF37] uppercase">
                Official Employee Verification
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#12161E] hover:bg-[#1B202C] text-xs font-semibold text-[#F5D77A] transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Official Website</span>
            <span className="sm:hidden">Home</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {state.status === 'loading' && (
          <div className="min-h-[55vh] flex flex-col items-center justify-center gap-4 text-center">
            <div className="w-14 h-14 rounded-2xl border border-[#D4AF37]/40 bg-[#12161E] flex items-center justify-center">
              <Loader2 className="w-7 h-7 animate-spin text-[#F5D77A]" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-white">
                Verifying Employee Record
              </h1>
              <p className="text-xs font-mono text-zinc-400 mt-1">
                Checking official registry for {normalizedId || 'employee ID'}...
              </p>
            </div>
          </div>
        )}

        {state.status === 'invalid' && (
          <div className="max-w-xl mx-auto rounded-2xl border border-rose-500/50 bg-[#140E10] p-7 sm:p-10 text-center shadow-2xl">
            <div className="w-16 h-16 rounded-full bg-rose-950/90 border-2 border-rose-400/70 flex items-center justify-center mx-auto mb-5">
              <ShieldAlert className="w-8 h-8 text-rose-400" />
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-rose-950 border border-rose-500/70 text-rose-200 font-mono text-xs font-bold tracking-[0.16em] uppercase mb-4">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>INVALID EMPLOYEE ID</span>
            </div>
            <h1 className="font-display text-2xl font-extrabold text-white mb-2">
              Employee Record Not Found
            </h1>
            <p className="text-sm text-zinc-300 leading-relaxed mb-5">
              {state.message ||
                `No official employee record in ${EMPLOYEE_COMPANY_NAME} matches the ID below. A QR code or card image alone is never accepted without an active database match.`}
            </p>
            {normalizedId && (
              <div className="inline-block rounded-xl border border-rose-500/40 bg-black/50 px-4 py-2 font-mono text-sm font-bold text-rose-300 mb-6 break-all">
                {normalizedId}
              </div>
            )}
            <div className="pt-2">
              <button
                type="button"
                onClick={onNavigateHome}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F5D77A] to-[#B38728] text-[#090B0F] text-sm font-bold hover:brightness-110 transition-all cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Return to Official Website</span>
              </button>
            </div>
          </div>
        )}

        {(state.status === 'active' || state.status === 'inactive') && (
          <div className="space-y-8">
            {/* Verification Status Banner */}
            <div
              className={`rounded-2xl border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl ${
                state.status === 'active'
                  ? 'border-emerald-400/50 bg-gradient-to-r from-emerald-950/90 via-[#0E1A16] to-[#0D1117]'
                  : 'border-amber-400/50 bg-gradient-to-r from-amber-950/90 via-[#1A160E] to-[#0D1117]'
              }`}
            >
              <div className="flex items-start sm:items-center gap-4">
                <div
                  className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${
                    state.status === 'active'
                      ? 'bg-emerald-900/60 border-emerald-400/70 text-emerald-300'
                      : 'bg-amber-900/60 border-amber-400/70 text-amber-300'
                  }`}
                >
                  {state.status === 'active' ? (
                    <ShieldCheck className="w-7 h-7" />
                  ) : (
                    <ShieldOff className="w-7 h-7" />
                  )}
                </div>
                <div>
                  <div
                    className={`font-mono text-xs sm:text-sm font-bold tracking-[0.14em] uppercase ${
                      state.status === 'active' ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {state.status === 'active'
                      ? 'VERIFIED EMPLOYEE – ACTIVE'
                      : 'EMPLOYEE RECORD INACTIVE'}
                  </div>
                  <p className="text-xs sm:text-sm text-zinc-300 mt-1">
                    {state.status === 'active'
                      ? `This digital identity is authentic and currently active in the official ${EMPLOYEE_COMPANY_NAME} registry.`
                      : `This record exists in the ${EMPLOYEE_COMPANY_NAME} registry, but the employee is currently marked inactive.`}
                  </p>
                </div>
              </div>
              <span
                className={`self-start sm:self-center inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-mono text-[11px] font-bold uppercase tracking-wider shrink-0 border ${
                  state.status === 'active'
                    ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/60'
                    : 'bg-amber-500/20 text-amber-200 border-amber-400/60'
                }`}
              >
                <BadgeCheck className="w-3.5 h-3.5" />
                <span>Read-Only Verified View</span>
              </span>
            </div>

            {/* Two-Column Verification Details + Digital ID Card */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Employee Profile Summary */}
              <div className="lg:col-span-7 rounded-2xl border border-[#D4AF37]/35 bg-[#0D1016] p-6 sm:p-8 shadow-2xl space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-[#D4AF37]/25">
                  <div
                    className="w-24 h-24 rounded-full p-[3px] shrink-0 mx-auto sm:mx-0"
                    style={{
                      background:
                        'linear-gradient(145deg, #F5D77A 0%, #B38728 50%, #FBF0B7 100%)',
                    }}
                  >
                    <div className="w-full h-full rounded-full overflow-hidden bg-[#151921] border-2 border-[#0D1016] flex items-center justify-center">
                      {state.photoSrc ? (
                        <img
                          src={state.photoSrc}
                          alt={state.employee.fullName}
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <span className="font-display font-bold text-2xl text-[#E5C158]">
                          {state.employee.fullName
                            .replace(/\./g, ' ')
                            .split(/\s+/)
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((w) => w[0])
                            .join('')
                            .toUpperCase()}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-center sm:text-left min-w-0">
                    <div className="text-[11px] font-mono tracking-[0.2em] text-[#D4AF37] uppercase mb-1">
                      Official Personnel Record
                    </div>
                    <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight break-words">
                      {state.employee.fullName}
                    </h1>
                    <p className="text-sm font-bold text-[#E5C158] uppercase tracking-wider mt-1">
                      {state.employee.designation}
                    </p>
                  </div>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-[#D4AF37]/25 bg-[#12161E] p-4">
                    <dt className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-zinc-400">
                      <IdCard className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Employee ID</span>
                    </dt>
                    <dd className="font-mono font-bold text-base text-[#F5D77A] mt-1.5 tracking-wide">
                      {state.employee.employeeId}
                    </dd>
                  </div>

                  <div className="rounded-xl border border-[#D4AF37]/25 bg-[#12161E] p-4">
                    <dt className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-zinc-400">
                      <UserCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Employment Status</span>
                    </dt>
                    <dd
                      className={`font-mono font-bold text-base mt-1.5 uppercase ${
                        state.status === 'active'
                          ? 'text-emerald-300'
                          : 'text-amber-300'
                      }`}
                    >
                      {state.status === 'active' ? 'ACTIVE' : 'INACTIVE'}
                    </dd>
                  </div>

                  <div className="rounded-xl border border-[#D4AF37]/25 bg-[#12161E] p-4">
                    <dt className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-zinc-400">
                      <Building2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Company Name</span>
                    </dt>
                    <dd className="text-sm font-bold text-white mt-1.5">
                      {state.employee.companyName}
                    </dd>
                  </div>

                  <div className="rounded-xl border border-[#D4AF37]/25 bg-[#12161E] p-4">
                    <dt className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-zinc-400">
                      <Calendar className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Age &amp; Employee Type</span>
                    </dt>
                    <dd className="text-sm font-bold text-white mt-1.5">
                      {state.employee.age} Years · {state.employee.employeeType}
                    </dd>
                  </div>
                </dl>

                <div className="rounded-xl border border-[#D4AF37]/20 bg-[#0A0C10] p-4 text-xs text-zinc-400 leading-relaxed">
                  This public verification page is read-only and retrieves official
                  employee identity information directly from the verified{' '}
                  <span className="text-white font-semibold">
                    {EMPLOYEE_COMPANY_NAME}
                  </span>{' '}
                  database. Private contact information and internal credentials are
                  never exposed publicly.
                </div>
              </div>

              {/* Digital Employee ID Card Preview */}
              <div className="lg:col-span-5 flex flex-col items-center gap-4">
                <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#D4AF37] font-bold">
                  Official Digital ID Card
                </div>
                <EmployeeIdCard
                  employee={state.employee}
                  photoSrc={state.photoSrc}
                  qrDataUrl={state.qrDataUrl}
                />
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="relative z-10 border-t border-[#D4AF37]/20 bg-[#090B0F] py-5 px-4 text-center text-xs text-zinc-400">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="font-semibold text-[#E5C158]">
            {EMPLOYEE_COMPANY_NAME}
          </span>
          <span className="font-mono text-[11px]">
            Official Registry: https://codexskillsandtechnologies.in
          </span>
        </div>
      </footer>
    </div>
  );
}
