import { INTERNSHIP_DOMAINS } from '../types';

export interface LiveNotificationSettings {
  enabled: boolean;
  allowApplicantNames: boolean;
  allowedDomains: string[];
  frequencySeconds: number;
  updatedAt?: string;
}

export interface PublicLiveRegistrationItem {
  id: string;
  firstName: string | null;
  domain: string;
  registeredAt: string;
  anonymous: boolean;
}

export interface PublicLiveRegistrationsResponse {
  enabled: boolean;
  frequencySeconds: number;
  allowApplicantNames: boolean;
  registrations: PublicLiveRegistrationItem[];
  sourceStatus?: string;
}

export const DEFAULT_LIVE_NOTIFICATION_SETTINGS: LiveNotificationSettings = {
  enabled: true,
  allowApplicantNames: false,
  allowedDomains: [...INTERNSHIP_DOMAINS],
  frequencySeconds: 18,
};

export function clampFrequencySeconds(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return DEFAULT_LIVE_NOTIFICATION_SETTINGS.frequencySeconds;
  return Math.max(8, Math.min(120, Math.round(n)));
}

export function normalizeLiveNotificationSettings(
  raw: unknown,
  fallbackDomains: readonly string[] = INTERNSHIP_DOMAINS
): LiveNotificationSettings {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_LIVE_NOTIFICATION_SETTINGS,
      allowedDomains: [...fallbackDomains],
    };
  }
  const obj = raw as Record<string, unknown>;
  const enabled =
    typeof obj.enabled === 'boolean'
      ? obj.enabled
      : DEFAULT_LIVE_NOTIFICATION_SETTINGS.enabled;
  const allowApplicantNames =
    typeof obj.allowApplicantNames === 'boolean'
      ? obj.allowApplicantNames
      : DEFAULT_LIVE_NOTIFICATION_SETTINGS.allowApplicantNames;
  const rawDomains = Array.isArray(obj.allowedDomains)
    ? obj.allowedDomains
        .map((d) => (typeof d === 'string' ? d.trim() : ''))
        .filter((d) => d.length >= 2 && d.length <= 100)
        .slice(0, 25)
    : [...fallbackDomains];

  return {
    enabled,
    allowApplicantNames,
    allowedDomains: rawDomains,
    frequencySeconds: clampFrequencySeconds(obj.frequencySeconds),
    ...(typeof obj.updatedAt === 'string' && obj.updatedAt
      ? { updatedAt: obj.updatedAt }
      : {}),
  };
}

/**
 * Extracts only a privacy-safe single capitalized first name (no last names,
 * email local-parts, numbers, or punctuation). Returns empty string when a
 * valid personal name cannot be determined so the UI falls back cleanly to
 * anonymous copy ("A student registered recently").
 */
export function extractSafeFirstName(fullName: unknown): string {
  if (typeof fullName !== 'string') return '';
  const trimmed = fullName.trim();
  if (!trimmed || trimmed.includes('@')) return '';

  const tokens = trimmed
    .split(/\s+/)
    .map((t) => t.replace(/^[^a-zA-Z]+|[^a-zA-Z'-]+$/g, ''))
    .filter((t) => /^[a-zA-Z][a-zA-Z'-]{1,23}$/.test(t));

  if (tokens.length === 0) return '';
  const candidate = tokens[0];
  return candidate.charAt(0).toUpperCase() + candidate.slice(1).toLowerCase();
}

export function parseRegistrationDateMs(raw: unknown): number | null {
  if (!raw) return null;
  if (raw instanceof Date) {
    const ms = raw.getTime();
    return Number.isNaN(ms) ? null : ms;
  }
  if (typeof raw === 'string') {
    const ms = Date.parse(raw);
    return Number.isNaN(ms) ? null : ms;
  }
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw > 1e12 ? raw : raw * 1000;
  }
  if (typeof raw === 'object') {
    const obj = raw as {
      toDate?: () => Date;
      seconds?: unknown;
      _seconds?: unknown;
    };
    if (typeof obj.toDate === 'function') {
      try {
        const ms = obj.toDate().getTime();
        return Number.isNaN(ms) ? null : ms;
      } catch {
        return null;
      }
    }
    const sec =
      typeof obj.seconds === 'number'
        ? obj.seconds
        : typeof obj._seconds === 'number'
        ? obj._seconds
        : null;
    if (sec !== null && Number.isFinite(sec)) {
      return sec * 1000;
    }
  }
  return null;
}

export function formatRelativeRegistrationTime(
  isoOrDate: string | number | null | undefined,
  nowMs = Date.now()
): string {
  const ms = parseRegistrationDateMs(isoOrDate);
  if (ms === null) return 'Recently';
  const diffSec = Math.floor((nowMs - ms) / 1000);
  if (diffSec < 0) return 'Recently';
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} ${mins === 1 ? 'min' : 'mins'} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} ${days === 1 ? 'day' : 'days'} ago`;
  const months = Math.floor(days / 30);
  return `${months} ${months === 1 ? 'month' : 'months'} ago`;
}

/**
 * Sanitizes a raw Firestore `internshipStudents` record into a zero-PII public
 * registration item. Never includes email, mobile, phone, college, studentId,
 * studentCode, payment details, or unconsented names.
 */
export function buildSanitizedRegistrationItem(params: {
  opaqueId: string;
  studentData: Record<string, unknown>;
  settings: LiveNotificationSettings;
}): PublicLiveRegistrationItem | null {
  const { opaqueId, studentData, settings } = params;
  if (!settings.enabled) return null;
  if (!opaqueId || !studentData || typeof studentData !== 'object') return null;

  // Only completed / valid active internship registrations
  if (studentData.accountStatus !== 'active') return null;

  const domain =
    typeof studentData.internshipDomain === 'string'
      ? studentData.internshipDomain.trim().slice(0, 100)
      : '';
  if (!domain || domain.length < 2) return null;

  if (settings.allowedDomains.length > 0) {
    const allowedSet = new Set(
      settings.allowedDomains.map((d) => d.trim().toLowerCase()).filter(Boolean)
    );
    if (!allowedSet.has(domain.toLowerCase())) {
      return null;
    }
  }

  const tsMs = parseRegistrationDateMs(studentData.createdAt);
  if (tsMs === null) return null;

  // Public display consent gate: never disclose names unless admin explicitly
  // enabled public applicant names AND the record did not opt out.
  const recordConsentOptOut = studentData.publicDisplayConsent === false;
  const canShowName =
    settings.allowApplicantNames === true && !recordConsentOptOut;

  const safeFirstName = canShowName
    ? extractSafeFirstName(studentData.fullName)
    : '';

  return {
    id: opaqueId,
    firstName: safeFirstName || null,
    domain,
    registeredAt: new Date(tsMs).toISOString(),
    anonymous: !safeFirstName,
  };
}
