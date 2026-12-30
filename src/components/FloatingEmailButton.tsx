import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Mail, X } from 'lucide-react';

interface FloatingEmailButtonProps {
  email: string;
  suppressed?: boolean;
}

export function FloatingEmailButton({
  email,
  suppressed = false,
}: FloatingEmailButtonProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const safeEmail = email.trim() || 'info@codexskillsandtechnologies.in';
  const mailtoHref = `mailto:${encodeURIComponent(safeEmail)}?subject=${encodeURIComponent(
    'Internship & Services Inquiry'
  )}`;

  useEffect(() => {
    if (suppressed && open) {
      setOpen(false);
    }
  }, [suppressed, open]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  if (suppressed) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(safeEmail);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 2200);
    } catch {
      // Clipboard API unavailable (e.g. non-secure context) — mailto link still works directly
    }
  };

  return (
    <div
      ref={containerRef}
      className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-[45] flex flex-col items-end gap-2.5 print:hidden"
      style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      {open && (
        <div
          role="dialog"
          aria-label="Email Codex Solutions and Technologies"
          className="codex-modal-enter w-[min(296px,calc(100vw-2rem))] rounded-2xl border border-[#E2E8F0] bg-white p-4 text-[#0D1326] shadow-[0_18px_42px_rgba(11, 13, 25,0.22)]"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-[#0D1326]">
                Email Our Team
              </h3>
              <p className="mt-0.5 text-xs text-[#475569] leading-snug">
                Questions about our internships or IT services?
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close email panel"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2185B]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-mono text-[#9A144A] break-all select-all">
            {safeEmail}
          </div>

          <div className="mt-3 flex items-center gap-2">
            <a
              href={mailtoHref}
              className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#9A144A] hover:bg-[#C2185B] px-3.5 py-2 text-xs font-bold text-white transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2185B] focus-visible:ring-offset-1"
            >
              <Mail className="h-3.5 w-3.5 shrink-0" />
              <span>Send Email</span>
            </a>
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#FDF2F7] px-3 py-2 text-xs font-semibold text-[#0D1326] transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2185B]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span className="text-emerald-700">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#9A144A] shrink-0" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Close quick email button' : `Email us at ${safeEmail}`}
        aria-expanded={open}
        title={`Email ${safeEmail}`}
        className="group inline-flex h-12 w-12 items-center justify-center rounded-full border border-rose-200/35 bg-gradient-to-br from-[#9A144A] to-[#1C112B] text-white shadow-[0_10px_28px_rgba(11, 13, 25,0.34)] transition-transform duration-150 hover:scale-105 hover:from-[#C2185B] hover:to-[#9A144A] active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F472B6] focus-visible:ring-offset-2"
      >
        {open ? (
          <X className="h-5 w-5" />
        ) : (
          <Mail className="h-5 w-5" />
        )}
      </button>
    </div>
  );
}
