export interface AccessControlSettings {
  enabled: boolean;
  requireCaptchaOnAuth: boolean;
  requireCaptchaOnVerify: boolean;
  authorizedEmails: string[];
  authorizedPhones: string[];
  updatedAt?: string;
}

export interface PublicAccessPolicy {
  restrictToAuthorized: boolean;
  requireCaptchaOnAuth: boolean;
  requireCaptchaOnVerify: boolean;
  turnstileSiteKey?: string;
}

export type AuthorizedAccessResult =
  | { allowed: true }
  | {
      allowed: false;
      code:
        | 'ALLOWLIST_EMPTY'
        | 'UNAUTHORIZED_EMAIL'
        | 'UNAUTHORIZED_PHONE'
        | 'UNAUTHORIZED_BOTH';
      error: string;
    };

export const MAX_AUTHORIZED_ENTRIES = 500;

export const DEFAULT_ACCESS_CONTROL_SETTINGS: AccessControlSettings = {
  enabled: true,
  requireCaptchaOnAuth: true,
  requireCaptchaOnVerify: true,
  authorizedEmails: [],
  authorizedPhones: [],
};

export const DEFAULT_PUBLIC_ACCESS_POLICY: PublicAccessPolicy = {
  restrictToAuthorized: true,
  requireCaptchaOnAuth: true,
  requireCaptchaOnVerify: true,
};

export function normalizeAuthorizedEmail(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned || cleaned.length > 160) return '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) return '';
  return cleaned;
}

export function extractPhoneTail10(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 8) return '';
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function normalizeAuthorizedPhone(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  let digits = trimmed.replace(/\D/g, '');
  if (!digits || digits.length < 8 || digits.length > 15) return '';

  // Strip a single leading trunk 0 on 11-digit Indian mobile numbers (e.g. 09876543210)
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  // Normalize 10-digit Indian mobile numbers to E.164 (+91)
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  // Strip repeated 91 prefixes (e.g. 91919876543210)
  while (digits.startsWith('91') && digits.length > 12) {
    digits = digits.slice(2);
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+${digits}`;
  }
  return `+${digits}`;
}

export function parseBulkAuthorizedEmails(raw: string): {
  valid: string[];
  invalid: string[];
} {
  const parts = raw
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const validSet = new Set<string>();
  const invalid: string[] = [];
  for (const part of parts) {
    const norm = normalizeAuthorizedEmail(part);
    if (norm) {
      validSet.add(norm);
    } else {
      invalid.push(part);
    }
  }
  return {
    valid: Array.from(validSet).slice(0, MAX_AUTHORIZED_ENTRIES),
    invalid,
  };
}

export function parseBulkAuthorizedPhones(raw: string): {
  valid: string[];
  invalid: string[];
} {
  // Split on commas, semicolons, or newlines so spaces inside "+91 98765 43210" stay intact
  const parts = raw
    .split(/[,;\r\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const validSet = new Set<string>();
  const invalid: string[] = [];
  for (const part of parts) {
    const norm = normalizeAuthorizedPhone(part);
    if (norm) {
      validSet.add(norm);
    } else {
      invalid.push(part);
    }
  }
  return {
    valid: Array.from(validSet).slice(0, MAX_AUTHORIZED_ENTRIES),
    invalid,
  };
}

export function normalizeAccessControlSettings(
  raw: unknown
): AccessControlSettings {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const enabled =
    typeof obj.enabled === 'boolean'
      ? obj.enabled
      : DEFAULT_ACCESS_CONTROL_SETTINGS.enabled;
  const requireCaptchaOnAuth =
    typeof obj.requireCaptchaOnAuth === 'boolean'
      ? obj.requireCaptchaOnAuth
      : DEFAULT_ACCESS_CONTROL_SETTINGS.requireCaptchaOnAuth;
  const requireCaptchaOnVerify =
    typeof obj.requireCaptchaOnVerify === 'boolean'
      ? obj.requireCaptchaOnVerify
      : DEFAULT_ACCESS_CONTROL_SETTINGS.requireCaptchaOnVerify;

  const rawEmails = Array.isArray(obj.authorizedEmails)
    ? obj.authorizedEmails
    : [];
  const emailSet = new Set<string>();
  for (const item of rawEmails) {
    const norm = normalizeAuthorizedEmail(item);
    if (norm) {
      emailSet.add(norm);
      if (emailSet.size >= MAX_AUTHORIZED_ENTRIES) break;
    }
  }

  const rawPhones = Array.isArray(obj.authorizedPhones)
    ? obj.authorizedPhones
    : [];
  const phoneSet = new Set<string>();
  for (const item of rawPhones) {
    const norm = normalizeAuthorizedPhone(item);
    if (norm) {
      phoneSet.add(norm);
      if (phoneSet.size >= MAX_AUTHORIZED_ENTRIES) break;
    }
  }

  const updatedAt =
    typeof obj.updatedAt === 'string' ? obj.updatedAt : undefined;

  return {
    enabled,
    requireCaptchaOnAuth,
    requireCaptchaOnVerify,
    authorizedEmails: Array.from(emailSet),
    authorizedPhones: Array.from(phoneSet),
    ...(updatedAt ? { updatedAt } : {}),
  };
}

export function toPublicAccessPolicy(
  settings: AccessControlSettings,
  envEmailsRaw?: string,
  envPhonesRaw?: string,
  publicTurnstileSiteKey?: string
): PublicAccessPolicy {
  const hasEnvAllowlist =
    parseEnvAllowlist(envEmailsRaw, 'email').length > 0 ||
    parseEnvAllowlist(envPhonesRaw, 'phone').length > 0;
  const siteKey =
    typeof publicTurnstileSiteKey === 'string'
      ? publicTurnstileSiteKey.trim()
      : '';
  return {
    restrictToAuthorized: settings.enabled || hasEnvAllowlist,
    requireCaptchaOnAuth: settings.requireCaptchaOnAuth,
    requireCaptchaOnVerify: settings.requireCaptchaOnVerify,
    ...(siteKey ? { turnstileSiteKey: siteKey } : {}),
  };
}

function parseEnvAllowlist(
  raw: string | undefined,
  kind: 'email' | 'phone'
): string[] {
  if (!raw || typeof raw !== 'string') return [];
  const res =
    kind === 'email'
      ? parseBulkAuthorizedEmails(raw)
      : parseBulkAuthorizedPhones(raw);
  return res.valid;
}

export function checkAuthorizedAccess(
  settings: AccessControlSettings,
  emailInput: string,
  mobileInput: string,
  envEmailsRaw?: string,
  envPhonesRaw?: string
): AuthorizedAccessResult {
  const envEmails = parseEnvAllowlist(envEmailsRaw, 'email');
  const envPhones = parseEnvAllowlist(envPhonesRaw, 'phone');

  const combinedEmails = Array.from(
    new Set([...settings.authorizedEmails, ...envEmails])
  );
  const combinedPhones = Array.from(
    new Set([...settings.authorizedPhones, ...envPhones])
  );

  const restrictionActive =
    settings.enabled || envEmails.length > 0 || envPhones.length > 0;

  if (!restrictionActive) {
    return { allowed: true };
  }

  if (combinedEmails.length === 0 && combinedPhones.length === 0) {
    return {
      allowed: false,
      code: 'ALLOWLIST_EMPTY',
      error:
        'Access is restricted to authorized email addresses and mobile numbers. No authorized entries have been configured yet by the administrator.',
    };
  }

  const normalizedEmail = normalizeAuthorizedEmail(emailInput);
  const normalizedPhone = normalizeAuthorizedPhone(mobileInput);
  const inputTail10 = extractPhoneTail10(normalizedPhone);

  const emailAllowed =
    combinedEmails.length === 0 ||
    (Boolean(normalizedEmail) && combinedEmails.includes(normalizedEmail));

  const phoneAllowed =
    combinedPhones.length === 0 ||
    (Boolean(normalizedPhone) &&
      combinedPhones.some((allowed) => {
        if (allowed === normalizedPhone) return true;
        const allowedTail = extractPhoneTail10(allowed);
        return Boolean(allowedTail && inputTail10 && allowedTail === inputTail10);
      }));

  if (!emailAllowed && !phoneAllowed) {
    return {
      allowed: false,
      code: 'UNAUTHORIZED_BOTH',
      error:
        'Both the email address and mobile number entered are not authorized to access the student portal.',
    };
  }
  if (!emailAllowed) {
    return {
      allowed: false,
      code: 'UNAUTHORIZED_EMAIL',
      error:
        'This email address is not authorized to access the student portal. Please contact the Codex administrator.',
    };
  }
  if (!phoneAllowed) {
    return {
      allowed: false,
      code: 'UNAUTHORIZED_PHONE',
      error:
        'This mobile number is not authorized to access the student portal. Please contact the Codex administrator.',
    };
  }

  return { allowed: true };
}
