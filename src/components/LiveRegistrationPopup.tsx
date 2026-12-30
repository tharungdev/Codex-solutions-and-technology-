import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, X } from 'lucide-react';
import { apiFetchPublicLiveRegistrations } from '../firebase';
import {
  formatRelativeRegistrationTime,
  type PublicLiveRegistrationItem,
} from '../utils/liveNotifications';

export interface LiveRegistrationPopupProps {
  /**
   * Suppresses popup display when the visitor is inside private flows,
   * auth/registration modals, guided tours, or initial loading.
   */
  suppressed?: boolean;
  /** Optional overrides (useful in isolated tests) */
  initialDelayMs?: number;
  visibleDurationMs?: number;
}

const SESSION_DISMISSED_KEY = 'codex_live_reg_dismissed_v1';
const SESSION_SEEN_IDS_KEY = 'codex_live_reg_seen_v1';

function readSessionDismissed(): boolean {
  try {
    return typeof sessionStorage !== 'undefined' &&
      sessionStorage.getItem(SESSION_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

function writeSessionDismissed(): void {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(SESSION_DISMISSED_KEY, '1');
    }
  } catch {
    // Ignore storage restrictions
  }
}

function readSeenIds(): Set<string> {
  try {
    if (typeof sessionStorage === 'undefined') return new Set();
    const raw = sessionStorage.getItem(SESSION_SEEN_IDS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? new Set(parsed.filter((v): v is string => typeof v === 'string'))
      : new Set();
  } catch {
    return new Set();
  }
}

function markIdSeen(id: string): void {
  try {
    if (typeof sessionStorage === 'undefined') return;
    const set = readSeenIds();
    set.add(id);
    const trimmed = Array.from(set).slice(-60);
    sessionStorage.setItem(SESSION_SEEN_IDS_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage restrictions
  }
}

function isDoNotTrackEnabled(): boolean {
  if (typeof navigator === 'undefined') return false;
  const dnt =
    navigator.doNotTrack ||
    (typeof window !== 'undefined'
      ? (window as unknown as { doNotTrack?: string }).doNotTrack
      : undefined);
  return dnt === '1' || dnt === 'yes';
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function LiveRegistrationPopup({
  suppressed = false,
  initialDelayMs = 8000,
  visibleDurationMs = 6000,
}: LiveRegistrationPopupProps) {
  const [dismissed, setDismissed] = useState<boolean>(() =>
    readSessionDismissed()
  );
  const [items, setItems] = useState<PublicLiveRegistrationItem[]>([]);
  const [enabled, setEnabled] = useState(true);
  const [frequencyMs, setFrequencyMs] = useState(18_000);
  const [fetchedOnce, setFetchedOnce] = useState(false);

  const [activeItem, setActiveItem] =
    useState<PublicLiveRegistrationItem | null>(null);
  const [visible, setVisible] = useState(false);

  const hideTimerRef = useRef<number | null>(null);
  const nextTimerRef = useRef<number | null>(null);
  const reducedMotion = prefersReducedMotion();
  const forceAnonymous = isDoNotTrackEnabled();

  const clearTimers = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (nextTimerRef.current !== null) {
      window.clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
  }, []);

  // Fetch genuine recent registrations only after initial delay so page render stays crisp
  useEffect(() => {
    if (dismissed || suppressed || fetchedOnce) return;

    const timer = window.setTimeout(async () => {
      const feed = await apiFetchPublicLiveRegistrations();
      setEnabled(feed.enabled);
      setFrequencyMs(Math.max(8000, feed.frequencySeconds * 1000));
      setItems(feed.registrations);
      setFetchedOnce(true);
    }, initialDelayMs);

    return () => window.clearTimeout(timer);
  }, [dismissed, suppressed, fetchedOnce, initialDelayMs]);

  const showNextUnseenNotification = useCallback(() => {
    if (dismissed || suppressed || !enabled || items.length === 0) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      return;
    }

    const seen = readSeenIds();
    const candidate = items.find((entry) => !seen.has(entry.id));
    if (!candidate) {
      // Do not repeat the same applicant within the current browsing session
      return;
    }

    markIdSeen(candidate.id);
    setActiveItem(candidate);
    setVisible(true);

    clearTimers();
    hideTimerRef.current = window.setTimeout(() => {
      setVisible(false);
      nextTimerRef.current = window.setTimeout(() => {
        showNextUnseenNotification();
      }, frequencyMs);
    }, visibleDurationMs);
  }, [
    clearTimers,
    dismissed,
    enabled,
    frequencyMs,
    items,
    suppressed,
    visibleDurationMs,
  ]);

  // Immediately hide & pause when suppressed (modals, checkout, login, tour) or dismissed
  useEffect(() => {
    if (suppressed || dismissed || !enabled) {
      clearTimers();
      setVisible(false);
      return;
    }

    if (fetchedOnce && items.length > 0 && !visible && activeItem === null) {
      showNextUnseenNotification();
    }

    return () => clearTimers();
  }, [
    activeItem,
    clearTimers,
    dismissed,
    enabled,
    fetchedOnce,
    items.length,
    showNextUnseenNotification,
    suppressed,
    visible,
  ]);

  const handleDismiss = () => {
    clearTimers();
    writeSessionDismissed();
    setDismissed(true);
    setVisible(false);
    setActiveItem(null);
  };

  if (dismissed || suppressed || !enabled || !activeItem) {
    return null;
  }

  const displayHeadline =
    !forceAnonymous && !activeItem.anonymous && activeItem.firstName
      ? `${activeItem.firstName} registered recently`
      : 'A student registered recently';

  const relativeTime = formatRelativeRegistrationTime(activeItem.registeredAt);

  return (
    <aside
      aria-live="polite"
      aria-label="Recent internship registration activity"
      className={`fixed bottom-[4.75rem] left-3 sm:bottom-5 sm:left-5 z-40 w-[min(348px,calc(100vw-1.5rem))] ${
        reducedMotion
          ? visible
            ? 'opacity-100'
            : 'opacity-0 pointer-events-none'
          : `transition-all duration-300 ease-out ${
              visible
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-3 pointer-events-none'
            }`
      }`}
    >
      <div className="relative overflow-hidden bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_16px_40px_-12px_rgba(11,13,25,0.24)]">
        {/* Top Navy & Gold Brand Accent Strip */}
        <div className="h-[3px] w-full bg-gradient-to-r from-[#0B0D19] via-[#EBA816] to-[#9A144A]" />

        <div className="p-3.5 pr-3 flex items-start gap-3">
          {/* Navy Badge with Gold Notification Bell */}
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1A1025] to-[#2E0B22] text-[#EBA816] flex items-center justify-center shrink-0 shadow-xs ring-1 ring-[#EBA816]/35 mt-0.5">
            <Bell className="w-[18px] h-[18px]" aria-hidden="true" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#9A144A]">
                <span
                  className={`w-1.5 h-1.5 rounded-full bg-[#EBA816] ${
                    reducedMotion ? '' : 'animate-pulse'
                  }`}
                  aria-hidden="true"
                />
                LIVE REGISTRATION
              </span>
              <span className="text-[11px] font-medium text-[#64748B] whitespace-nowrap">
                {relativeTime}
              </span>
            </div>

            <p className="text-[13.5px] font-bold text-[#0D1326] leading-snug truncate">
              {displayHeadline}
            </p>

            <p className="text-[12px] text-[#475569] mt-0.5 leading-snug truncate">
              Applied for{' '}
              <span className="font-semibold text-[#9A6B13]">
                {activeItem.domain}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss registration notification"
            className="w-7 h-7 rounded-lg text-[#64748B] hover:text-[#0D1326] hover:bg-slate-100 flex items-center justify-center shrink-0 transition-colors cursor-pointer -mt-0.5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
