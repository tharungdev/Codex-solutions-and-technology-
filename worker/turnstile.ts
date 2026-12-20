export const TURNSTILE_SITEVERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export const TURNSTILE_DEFAULT_HOSTNAMES = [
  'codexskillsandtechnologies.in',
] as const;

export const TURNSTILE_ACTIONS = {
  register: 'student_register',
  login: 'student_login',
  verify: 'certificate_verify',
} as const;

export type TurnstileAction =
  (typeof TURNSTILE_ACTIONS)[keyof typeof TURNSTILE_ACTIONS];

const MAX_TOKEN_LENGTH = 2048;
const MAX_TOKEN_AGE_MS = 5 * 60 * 1000;
const REPLAY_CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_REPLAY_CACHE_SIZE = 5000;
const MAX_RATE_LIMIT_KEYS = 5000;
const SITEVERIFY_TIMEOUT_MS = 8000;

export interface TurnstileSiteverifyResponse {
  success: boolean;
  challenge_ts?: string;
  hostname?: string;
  action?: string;
  cdata?: string;
  'error-codes'?: string[];
}

export type TurnstileVerifyResult =
  | {
      valid: true;
      hostname: string;
      action: string;
      challengeTs: string;
    }
  | {
      valid: false;
      status: number;
      code:
        | 'TURNSTILE_NOT_CONFIGURED'
        | 'TURNSTILE_MISSING'
        | 'TURNSTILE_INVALID'
        | 'TURNSTILE_EXPIRED'
        | 'TURNSTILE_REUSED'
        | 'TURNSTILE_HOSTNAME_MISMATCH'
        | 'TURNSTILE_ACTION_MISMATCH'
        | 'TURNSTILE_UNAVAILABLE';
      error: string;
    };

const usedTokenHashes = new Map<string, number>();
const rateLimitBuckets = new Map<string, number[]>();

function pruneReplayCache(now: number): void {
  for (const [hash, exp] of usedTokenHashes.entries()) {
    if (exp <= now) {
      usedTokenHashes.delete(hash);
    }
  }
  while (usedTokenHashes.size > MAX_REPLAY_CACHE_SIZE) {
    const oldest = usedTokenHashes.keys().next().value;
    if (!oldest) break;
    usedTokenHashes.delete(oldest);
  }
}

async function hashToken(token: string): Promise<string> {
  const bytes = new TextEncoder().encode(token);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function clearTurnstileSecurityCachesForTests(): void {
  usedTokenHashes.clear();
  rateLimitBuckets.clear();
}

export function resolveAllowedTurnstileHostnames(envCsv?: string): string[] {
  if (!envCsv || typeof envCsv !== 'string' || !envCsv.trim()) {
    return [...TURNSTILE_DEFAULT_HOSTNAMES];
  }
  const parsed = envCsv
    .split(',')
    .map((h) => h.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, ''))
    .filter((h) => /^[a-z0-9.-]+$/.test(h));
  return parsed.length > 0 ? Array.from(new Set(parsed)) : [...TURNSTILE_DEFAULT_HOSTNAMES];
}

export function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
  const now = Date.now();
  const cutoff = now - windowMs;

  if (rateLimitBuckets.size > MAX_RATE_LIMIT_KEYS) {
    for (const [key, timestamps] of rateLimitBuckets.entries()) {
      const kept = timestamps.filter((t) => t > cutoff);
      if (kept.length === 0) {
        rateLimitBuckets.delete(key);
      } else {
        rateLimitBuckets.set(key, kept);
      }
    }
    while (rateLimitBuckets.size > MAX_RATE_LIMIT_KEYS) {
      const oldest = rateLimitBuckets.keys().next().value;
      if (!oldest) break;
      rateLimitBuckets.delete(oldest);
    }
  }

  const existing = (rateLimitBuckets.get(bucketKey) || []).filter((t) => t > cutoff);
  if (existing.length >= maxRequests) {
    const oldestInWindow = existing[0] || now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldestInWindow + windowMs - now) / 1000)
    );
    rateLimitBuckets.set(bucketKey, existing);
    return { allowed: false, retryAfterSeconds };
  }

  existing.push(now);
  rateLimitBuckets.set(bucketKey, existing);
  return { allowed: true };
}

export function extractTurnstileTokenFromBody(
  body: Record<string, unknown> | null | undefined
): string {
  if (!body || typeof body !== 'object') return '';
  const candidate =
    body.turnstileToken ?? body['cf-turnstile-response'] ?? body.captchaToken;
  return typeof candidate === 'string' ? candidate.trim() : '';
}

export async function verifyTurnstileToken(params: {
  secretKey?: string;
  token: unknown;
  remoteIp?: string;
  expectedAction?: TurnstileAction | string;
  allowedHostnames?: string[];
  fetchImpl?: typeof fetch;
}): Promise<TurnstileVerifyResult> {
  const secretKey = typeof params.secretKey === 'string' ? params.secretKey.trim() : '';
  if (!secretKey) {
    return {
      valid: false,
      status: 503,
      code: 'TURNSTILE_NOT_CONFIGURED',
      error:
        'Cloudflare Turnstile verification is not configured on the server. Please contact the administrator.',
    };
  }

  const token = typeof params.token === 'string' ? params.token.trim() : '';
  if (!token) {
    return {
      valid: false,
      status: 400,
      code: 'TURNSTILE_MISSING',
      error: 'Please complete the Cloudflare Turnstile security verification before submitting.',
    };
  }

  if (token.length < 10 || token.length > MAX_TOKEN_LENGTH) {
    return {
      valid: false,
      status: 400,
      code: 'TURNSTILE_INVALID',
      error: 'Invalid security verification token. Please complete the verification again.',
    };
  }

  const now = Date.now();
  pruneReplayCache(now);

  const tokenHash = await hashToken(token);
  if (usedTokenHashes.has(tokenHash)) {
    return {
      valid: false,
      status: 400,
      code: 'TURNSTILE_REUSED',
      error:
        'This security verification token has already been used. Please complete a fresh check.',
    };
  }

  const allowedHostnames =
    params.allowedHostnames && params.allowedHostnames.length > 0
      ? params.allowedHostnames.map((h) => h.trim().toLowerCase())
      : [...TURNSTILE_DEFAULT_HOSTNAMES];

  const form = new URLSearchParams();
  form.set('secret', secretKey);
  form.set('response', token);
  if (params.remoteIp && params.remoteIp.trim()) {
    form.set('remoteip', params.remoteIp.trim().slice(0, 64));
  }

  const fetchFn = params.fetchImpl || fetch;
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), SITEVERIFY_TIMEOUT_MS);

  let verifyRes: Response;
  try {
    verifyRes = await fetchFn(TURNSTILE_SITEVERIFY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
      signal: controller.signal,
    });
  } catch {
    return {
      valid: false,
      status: 503,
      code: 'TURNSTILE_UNAVAILABLE',
      error:
        'Unable to verify Cloudflare Turnstile right now. Please try again in a moment.',
    };
  } finally {
    clearTimeout(timeoutHandle);
  }

  if (!verifyRes.ok) {
    return {
      valid: false,
      status: 503,
      code: 'TURNSTILE_UNAVAILABLE',
      error:
        'Security verification service returned an unexpected error. Please try again.',
    };
  }

  let data: TurnstileSiteverifyResponse;
  try {
    data = (await verifyRes.json()) as TurnstileSiteverifyResponse;
  } catch {
    return {
      valid: false,
      status: 503,
      code: 'TURNSTILE_UNAVAILABLE',
      error: 'Unable to parse security verification response. Please try again.',
    };
  }

  if (!data || data.success !== true) {
    const codes = Array.isArray(data?.['error-codes']) ? data['error-codes'] : [];
    if (codes.includes('missing-input-secret') || codes.includes('invalid-input-secret')) {
      return {
        valid: false,
        status: 503,
        code: 'TURNSTILE_NOT_CONFIGURED',
        error:
          'Cloudflare Turnstile server credentials are invalid. Please contact the administrator.',
      };
    }
    if (codes.includes('timeout-or-duplicate')) {
      usedTokenHashes.set(tokenHash, now + REPLAY_CACHE_TTL_MS);
      return {
        valid: false,
        status: 400,
        code: 'TURNSTILE_EXPIRED',
        error:
          'Security verification expired or was already used. Please complete the check again.',
      };
    }
    return {
      valid: false,
      status: 400,
      code: 'TURNSTILE_INVALID',
      error:
        'Security verification failed. Please complete the Cloudflare Turnstile check again.',
    };
  }

  // Record token hash immediately upon validation so it cannot be replayed in the same isolate.
  usedTokenHashes.set(tokenHash, now + REPLAY_CACHE_TTL_MS);

  const challengeTs = typeof data.challenge_ts === 'string' ? data.challenge_ts : '';
  if (challengeTs) {
    const parsedMs = Date.parse(challengeTs);
    if (!Number.isFinite(parsedMs) || now - parsedMs > MAX_TOKEN_AGE_MS) {
      return {
        valid: false,
        status: 400,
        code: 'TURNSTILE_EXPIRED',
        error:
          'Security verification has expired. Please complete the Cloudflare Turnstile check again.',
      };
    }
  }

  const verifiedHostname =
    typeof data.hostname === 'string' ? data.hostname.trim().toLowerCase() : '';
  if (!verifiedHostname || !allowedHostnames.includes(verifiedHostname)) {
    return {
      valid: false,
      status: 400,
      code: 'TURNSTILE_HOSTNAME_MISMATCH',
      error:
        'Security verification hostname mismatch. Please submit from codexskillsandtechnologies.in.',
    };
  }

  const verifiedAction =
    typeof data.action === 'string' ? data.action.trim() : '';
  const expectedAction =
    typeof params.expectedAction === 'string' ? params.expectedAction.trim() : '';
  if (expectedAction && verifiedAction !== expectedAction) {
    return {
      valid: false,
      status: 400,
      code: 'TURNSTILE_ACTION_MISMATCH',
      error:
        'Security verification action mismatch. Please refresh the page and try again.',
    };
  }

  return {
    valid: true,
    hostname: verifiedHostname,
    action: verifiedAction,
    challengeTs,
  };
}
