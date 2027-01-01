import { useEffect, useState } from 'react';

/**
 * Exact cutoff for all New Year 2027 fireworks, sky crackers, confetti,
 * celebratory dark-blue/gold/cyan theme banners, and the offer popup:
 * 1 January 2027 at 11:59:59 PM IST (UTC+05:30).
 */
export const NEW_YEAR_THEME_END_ISO = '2027-01-01T23:59:59+05:30';
export const NEW_YEAR_THEME_END_MS = Date.parse(NEW_YEAR_THEME_END_ISO);

const MAX_TIMEOUT_MS = 2_147_483_647; // safe 32-bit signed int limit for setTimeout

export function isNewYearThemeActive(nowMs: number = Date.now()): boolean {
  return nowMs <= NEW_YEAR_THEME_END_MS;
}

/**
 * Tracks whether the New Year 2027 theme & fireworks window is still active.
 * Immediately turns false once IST passes 11:59:59 PM on 1 Jan 2027 — even
 * if the user leaves the page open across midnight or resumes a sleeping tab.
 */
export function useNewYearThemeActive(): boolean {
  const [active, setActive] = useState<boolean>(() => isNewYearThemeActive());

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let timerId: number | undefined;

    const sync = () => {
      const remaining = NEW_YEAR_THEME_END_MS - Date.now();
      if (remaining <= 0) {
        setActive(false);
        return;
      }
      setActive(true);
      if (timerId !== undefined) window.clearTimeout(timerId);
      const waitMs = Math.min(remaining + 150, MAX_TIMEOUT_MS);
      timerId = window.setTimeout(sync, waitMs);
    };

    sync();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') sync();
    };
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return active;
}
