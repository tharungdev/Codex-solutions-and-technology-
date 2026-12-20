import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, RefreshCw, ShieldCheck } from 'lucide-react';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement | string,
        options: {
          sitekey: string;
          action?: string;
          theme?: 'light' | 'dark' | 'auto';
          size?: 'normal' | 'compact' | 'flexible';
          callback?: (token: string) => void;
          'expired-callback'?: () => void;
          'timeout-callback'?: () => void;
          'error-callback'?: (errorCode?: string) => boolean | void;
        }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

const TURNSTILE_SCRIPT_ID = 'cf-turnstile-api-script';
const TURNSTILE_SCRIPT_SRC =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

let turnstileScriptPromise: Promise<void> | null = null;

function loadTurnstileScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.resolve();
  }
  if (window.turnstile && typeof window.turnstile.render === 'function') {
    return Promise.resolve();
  }
  if (turnstileScriptPromise) {
    return turnstileScriptPromise;
  }

  turnstileScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.getElementById(
      TURNSTILE_SCRIPT_ID
    ) as HTMLScriptElement | null;

    if (existing) {
      if (window.turnstile && typeof window.turnstile.render === 'function') {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => {
          turnstileScriptPromise = null;
          reject(new Error('Failed to load Cloudflare Turnstile script.'));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.id = TURNSTILE_SCRIPT_ID;
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.addEventListener('load', () => resolve(), { once: true });
    script.addEventListener(
      'error',
      () => {
        turnstileScriptPromise = null;
        reject(new Error('Failed to load Cloudflare Turnstile script.'));
      },
      { once: true }
    );
    document.head.appendChild(script);
  });

  return turnstileScriptPromise;
}

export interface TurnstileWidgetProps {
  siteKey?: string;
  action: 'student_register' | 'student_login' | 'certificate_verify';
  resetKey?: number;
  disabled?: boolean;
  onTokenChange: (token: string) => void;
  onError?: (message: string) => void;
}

export function TurnstileWidget({
  siteKey,
  action,
  resetKey = 0,
  disabled = false,
  onTokenChange,
  onError,
}: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const mountedRef = useRef(true);
  const onTokenChangeRef = useRef(onTokenChange);
  const onErrorRef = useRef(onError);
  const lastResetKeyRef = useRef(resetKey);

  const [status, setStatus] = useState<
    'loading' | 'ready' | 'verified' | 'expired' | 'timeout' | 'error' | 'missing_key'
  >('loading');
  const [statusMessage, setStatusMessage] = useState('');
  const [manualReloadCount, setManualReloadCount] = useState(0);

  onTokenChangeRef.current = onTokenChange;
  onErrorRef.current = onError;

  const resolvedSiteKey = (
    siteKey ||
    (import.meta.env?.VITE_TURNSTILE_SITE_KEY as string | undefined) ||
    ''
  ).trim();

  const clearToken = useCallback(() => {
    onTokenChangeRef.current('');
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!resolvedSiteKey) {
      setStatus('missing_key');
      setStatusMessage(
        'Security verification is not configured (missing VITE_TURNSTILE_SITE_KEY).'
      );
      clearToken();
      return;
    }

    let cancelled = false;
    setStatus('loading');
    setStatusMessage('');
    clearToken();

    loadTurnstileScript()
      .then(() => {
        if (cancelled || !mountedRef.current || !containerRef.current) return;
        if (!window.turnstile || typeof window.turnstile.render !== 'function') {
          throw new Error('Cloudflare Turnstile failed to initialize.');
        }

        if (widgetIdRef.current) {
          try {
            window.turnstile.remove(widgetIdRef.current);
          } catch {
            // Ignore cleanup errors from detached containers
          }
          widgetIdRef.current = null;
        }

        containerRef.current.innerHTML = '';
        const widgetId = window.turnstile.render(containerRef.current, {
          sitekey: resolvedSiteKey,
          action,
          theme: 'light',
          size: 'flexible',
          callback: (token: string) => {
            if (!mountedRef.current) return;
            setStatus('verified');
            setStatusMessage('Verification complete.');
            onTokenChangeRef.current(token);
          },
          'expired-callback': () => {
            if (!mountedRef.current) return;
            setStatus('expired');
            setStatusMessage('Verification expired. Please verify again.');
            clearToken();
          },
          'timeout-callback': () => {
            if (!mountedRef.current) return;
            setStatus('timeout');
            setStatusMessage('Verification timed out. Please retry.');
            clearToken();
          },
          'error-callback': (errorCode?: string) => {
            if (!mountedRef.current) return;
            const msg = errorCode
              ? `Verification error (${errorCode}). Please retry.`
              : 'Security verification could not complete. Please retry.';
            setStatus('error');
            setStatusMessage(msg);
            clearToken();
            onErrorRef.current?.(msg);
            return true;
          },
        });
        widgetIdRef.current = widgetId;
        if (!cancelled && mountedRef.current) {
          setStatus('ready');
        }
      })
      .catch(() => {
        if (cancelled || !mountedRef.current) return;
        const msg =
          'Could not load Cloudflare Turnstile. Check your connection or ad blocker and click Retry.';
        setStatus('error');
        setStatusMessage(msg);
        clearToken();
        onErrorRef.current?.(msg);
      });

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // Ignore unmount cleanup errors
        }
        widgetIdRef.current = null;
      }
    };
  }, [resolvedSiteKey, action, manualReloadCount, clearToken]);

  // Reset the widget cleanly after failed or completed form submissions
  useEffect(() => {
    if (resetKey === lastResetKeyRef.current) return;
    lastResetKeyRef.current = resetKey;
    clearToken();
    if (widgetIdRef.current && window.turnstile) {
      try {
        window.turnstile.reset(widgetIdRef.current);
        setStatus('ready');
        setStatusMessage('');
      } catch {
        setManualReloadCount((c) => c + 1);
      }
    }
  }, [resetKey, clearToken]);

  const handleManualRetry = () => {
    clearToken();
    if (widgetIdRef.current && window.turnstile) {
      try {
        window.turnstile.reset(widgetIdRef.current);
        setStatus('ready');
        setStatusMessage('');
        return;
      } catch {
        // Fall through to full re-render
      }
    }
    setManualReloadCount((c) => c + 1);
  };

  return (
    <div
      className={`rounded-xl border border-[#D2E5F5] bg-[#F4F9FD] p-3.5 space-y-2 ${
        disabled ? 'opacity-70 pointer-events-none' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D1326]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#0F4C81] shrink-0" />
          <span>Security Verification *</span>
        </div>
        {(status === 'error' || status === 'expired' || status === 'timeout') && (
          <button
            type="button"
            onClick={handleManualRetry}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#EAF4FC] text-[11px] font-semibold text-[#0F4C81] transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Retry</span>
          </button>
        )}
      </div>

      {status === 'missing_key' ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
          <span>{statusMessage}</span>
        </div>
      ) : (
        <div ref={containerRef} className="min-h-[65px] w-full overflow-x-auto" />
      )}

      {status === 'verified' && (
        <p className="text-[11px] font-medium text-emerald-700">{statusMessage}</p>
      )}
      {(status === 'expired' || status === 'timeout' || status === 'error') &&
        statusMessage && (
          <p className="text-[11px] font-medium text-rose-700 flex items-start gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{statusMessage}</span>
          </p>
        )}
    </div>
  );
}
