/**
 * Cloudflare Worker API + Static Assets Handler
 * Codex Solutions and Technologies
 *
 * Implements all backend endpoints with Web Crypto HMAC-SHA256 verification,
 * Google Firebase Authentication token validation, Firestore REST persistence,
 * and Razorpay order creation / verification / reconciliation.
 */

import {
  CODEX_ENTERPRISE,
  computeInclusive30DayPeriod,
  getModulesForDomain,
  normalizeCertificateId,
} from '../src/data/curriculum';
import {
  cleanEnvValue,
  hmacSha256Hex,
  isAuthorizedAdminToken,
  randomHex,
  sha256Bytes,
  sha256Hex,
  signStudentRefreshToken,
  signStudentToken,
  STUDENT_ACCESS_TOKEN_TTL_MS,
  STUDENT_REFRESH_TOKEN_TTL_MS,
  timingSafeEqualBytes,
  timingSafeEqualStr,
  verifyFirebaseIdToken,
  verifyStudentToken,
} from './crypto';
import {
  DEFAULT_SETTINGS,
  ensureVerifiedLorRecord,
  finalizeVerifiedCertificatePayment,
  findStudentByEmail,
  FirestoreError,
  fsRestCommit,
  fsRestGetDoc,
  fsRestRunQuery,
  encodeFsFields,
  formatIsoDate,
  getAuthoritativeSettings,
  getStudentAndTasks,
  isPermissionDeniedError,
  isStudentCertificateAlreadyUnlocked,
  loadStudentBundle,
  logCreatedOrder,
  recordFailedPayment,
  resolveFirebaseRuntime,
  type FirebaseRuntime,
} from './firestoreRest';
import {
  captureRazorpayPayment,
  createRazorpayOrder,
  fetchRazorpayOrder,
  fetchRazorpayOrderPayments,
  fetchRazorpayPayment,
  getRazorpayCredentials,
  listRecentRazorpayOrders,
  verifyRazorpaySignature,
} from './razorpay';
import { resolveCanonicalRedirectPath, resolvePublicRoute } from '../src/seo';
import {
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildRobotsTxt,
  buildSitemapXml,
  injectPageSeoIntoHtml,
  isStaticNonHtmlAssetPath,
} from './seoResponses';
import {
  DEFAULT_LIVE_NOTIFICATION_SETTINGS,
  buildSanitizedRegistrationItem,
  normalizeLiveNotificationSettings,
  type LiveNotificationSettings,
  type PublicLiveRegistrationItem,
  type PublicLiveRegistrationsResponse,
} from '../src/utils/liveNotifications';
import {
  cloneDefaultRewardsPopupSettings,
  normalizeRewardsPopupSettings,
  type RewardsPopupSettings,
} from '../src/utils/rewardsPopup';
import {
  DEFAULT_ACCESS_CONTROL_SETTINGS,
  normalizeAccessControlSettings,
  toPublicAccessPolicy,
  type AccessControlSettings,
} from '../src/utils/accessControl';
import { checkRateLimit } from './rateLimit';
import type { Env, ExecutionContext, StudentTokenPayload } from './types';

export type { AssetsBinding, Env, ExecutionContext } from './types';

const MAX_JSON_BODY_BYTES = 100 * 1024; // 100 KB

// ---------------------------------------------------------------------------
// CORS & JSON Response Helpers
// ---------------------------------------------------------------------------

const STUDENT_SESSION_COOKIE_NAME = 'codex_student_session';

function parseRequestCookies(request: Request): Record<string, string> {
  const raw = request.headers.get('Cookie') || '';
  const out: Record<string, string> = {};
  if (!raw) return out;
  for (const part of raw.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function isHttpsRequest(request: Request): boolean {
  const url = new URL(request.url);
  if (url.protocol === 'https:') return true;
  const xfProto = (request.headers.get('x-forwarded-proto') || '').toLowerCase();
  return xfProto.split(',').some((p) => p.trim() === 'https');
}

function buildStudentSessionCookie(
  refreshToken: string,
  request: Request,
  remember = true
): string {
  const maxAgeSec = Math.floor(
    (remember ? STUDENT_REFRESH_TOKEN_TTL_MS : STUDENT_ACCESS_TOKEN_TTL_MS) / 1000
  );
  const https = isHttpsRequest(request);
  const attrs = [
    `${STUDENT_SESSION_COOKIE_NAME}=${encodeURIComponent(refreshToken)}`,
    `Max-Age=${maxAgeSec}`,
    'Path=/api',
    'HttpOnly',
    ...(https ? ['Secure', 'SameSite=None', 'Partitioned'] : ['SameSite=Lax']),
  ];
  return attrs.join('; ');
}

function buildClearStudentSessionCookie(request: Request): string {
  const https = isHttpsRequest(request);
  const attrs = [
    `${STUDENT_SESSION_COOKIE_NAME}=`,
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
    'Path=/api',
    'HttpOnly',
    ...(https ? ['Secure', 'SameSite=None', 'Partitioned'] : ['SameSite=Lax']),
  ];
  return attrs.join('; ');
}

function isOriginAllowed(origin: string, requestUrl: URL, env: Env): boolean {
  if (origin === requestUrl.origin) return true;
  const allowedList = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return allowedList.includes(origin);
}

function verifyCookieOriginSafety(request: Request, env: Env): boolean {
  const requestUrl = new URL(request.url);
  const origin = request.headers.get('Origin');
  if (origin) {
    return isOriginAllowed(origin, requestUrl, env);
  }
  const secFetchSite = (request.headers.get('Sec-Fetch-Site') || '').toLowerCase();
  if (secFetchSite === 'cross-site') {
    const referer = request.headers.get('Referer');
    if (referer) {
      try {
        return isOriginAllowed(new URL(referer).origin, requestUrl, env);
      } catch {
        return false;
      }
    }
    return false;
  }
  return true;
}

function isPortalPathname(pathname: string): boolean {
  const clean = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  return (
    clean === '/student-dashboard' ||
    clean.startsWith('/student-dashboard/') ||
    clean === '/portal' ||
    clean.startsWith('/portal/') ||
    clean === '/dashboard' ||
    clean.startsWith('/dashboard/')
  );
}

function isPrivateNoIndexPathname(pathname: string): boolean {
  if (isPortalPathname(pathname)) return true;
  const clean = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  return (
    clean === '/student-portal' ||
    clean.startsWith('/student-portal/') ||
    clean === '/student-register' ||
    clean === '/student-login' ||
    clean === '/login' ||
    clean === '/register' ||
    clean === '/account' ||
    clean.startsWith('/account/') ||
    clean === '/payment' ||
    clean.startsWith('/payment/') ||
    clean === '/payments' ||
    clean.startsWith('/payments/') ||
    clean === '/checkout' ||
    clean.startsWith('/checkout/')
  );
}

function buildCorsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin');
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };

  if (!origin) return headers;

  const requestUrl = new URL(request.url);
  if (isOriginAllowed(origin, requestUrl, env)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Credentials'] = 'true';
  }

  return headers;
}

function jsonResponse(
  body: unknown,
  status: number,
  corsHeaders: Record<string, string>,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      ...corsHeaders,
      ...(extraHeaders || {}),
    },
  });
}

function respondFirestoreError(
  runtime: FirebaseRuntime,
  err: unknown,
  fallback: string,
  corsHeaders: Record<string, string>
): Response {
  if (isPermissionDeniedError(err)) {
    return jsonResponse(
      {
        code: 'FIRESTORE_IAM_REQUIRED',
        error:
          'Server-side Firestore access requires Firebase Admin credentials for project ' +
          runtime.projectId +
          '. Configure FIREBASE_SERVICE_ACCOUNT_JSON (or FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY) in Cloudflare Worker secrets.',
      },
      503,
      corsHeaders
    );
  }
  const detail =
    err instanceof Error && err.message && !err.message.includes('private_key')
      ? err.message
      : fallback;
  return jsonResponse({ error: detail || fallback }, 500, corsHeaders);
}

// ---------------------------------------------------------------------------
// Input Parsing & Validation Helpers
// ---------------------------------------------------------------------------

async function parseJsonBody(
  request: Request
): Promise<
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; status: number; error: string }
> {
  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader) {
    const len = Number(contentLengthHeader);
    if (Number.isFinite(len) && len > MAX_JSON_BODY_BYTES) {
      return {
        ok: false,
        status: 413,
        error: 'Request payload exceeds 100KB limit.',
      };
    }
  }

  let raw = '';
  try {
    raw = await request.text();
  } catch {
    return {
      ok: false,
      status: 400,
      error: 'Invalid JSON request payload.',
    };
  }

  if (new TextEncoder().encode(raw).byteLength > MAX_JSON_BODY_BYTES) {
    return {
      ok: false,
      status: 413,
      error: 'Request payload exceeds 100KB limit.',
    };
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, data: {} };
  }

  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: true, data: {} };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch {
    return {
      ok: false,
      status: 400,
      error: 'Invalid JSON request payload.',
    };
  }
}

function normalizeEmail(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase();
}

function normalizeMobile(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\s()-]/g, '').trim();
}

async function mobileMatches(stored: string, provided: string): Promise<boolean> {
  const a = normalizeMobile(stored);
  const b = normalizeMobile(provided);
  if (!a || !b) return false;

  const [hashA, hashB] = await Promise.all([sha256Bytes(a), sha256Bytes(b)]);
  if (timingSafeEqualBytes(hashA, hashB)) return true;

  const digitsA = a.replace(/\D/g, '');
  const digitsB = b.replace(/\D/g, '');
  if (digitsA.length >= 10 && digitsB.length >= 10) {
    const tailA = digitsA.slice(-10);
    const tailB = digitsB.slice(-10);
    const [tailHashA, tailHashB] = await Promise.all([
      sha256Bytes(tailA),
      sha256Bytes(tailB),
    ]);
    return timingSafeEqualBytes(tailHashA, tailHashB);
  }
  return false;
}

function isSafeLink(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length < 4 || trimmed.length > 500) return false;
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:')
  ) {
    return false;
  }
  if (/\s/.test(trimmed)) return false;
  if (/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(trimmed)) return true;
  return /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+(\/[^\s]*)?$/i.test(
    trimmed
  );
}

function isValidId(id: string): boolean {
  return /^[a-zA-Z0-9_\-\/]{1,128}$/.test(id);
}

async function requireStudentAuth(
  request: Request,
  body: Record<string, unknown> | null,
  env: Env,
  corsHeaders: Record<string, string>
): Promise<
  { ok: true; auth: StudentTokenPayload } | { ok: false; response: Response }
> {
  let token = '';
  const header = request.headers.get('Authorization') || '';
  if (header.startsWith('Bearer ')) {
    token = header.slice(7).trim();
  } else if (body && typeof body.token === 'string' && body.token.trim()) {
    token = body.token.trim();
  }

  if (!token) {
    return {
      ok: false,
      response: jsonResponse(
        { error: 'Student session authorization required.' },
        401,
        corsHeaders
      ),
    };
  }

  const payload = await verifyStudentToken(token, env);
  if (!payload) {
    return {
      ok: false,
      response: jsonResponse(
        {
          error:
            'Session expired or invalid. Please log in with email and mobile number.',
        },
        401,
        corsHeaders
      ),
    };
  }

  return { ok: true, auth: payload };
}

async function requireFirebaseAdmin(
  request: Request,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<
  | {
      ok: true;
      decoded: { uid: string; email: string; emailVerified: boolean };
    }
  | { ok: false; response: Response }
> {
  const header = request.headers.get('Authorization') || '';
  if (!header.startsWith('Bearer ')) {
    return {
      ok: false,
      response: jsonResponse(
        { error: 'Administrator Firebase ID token required.' },
        401,
        corsHeaders
      ),
    };
  }

  const token = header.slice(7).trim();
  if (!token) {
    return {
      ok: false,
      response: jsonResponse(
        { error: 'Administrator Firebase ID token required.' },
        401,
        corsHeaders
      ),
    };
  }

  try {
    const decoded = await verifyFirebaseIdToken(token, runtime.projectId);
    if (!isAuthorizedAdminToken(decoded)) {
      return {
        ok: false,
        response: jsonResponse(
          { error: 'Forbidden: verified administrator credentials required.' },
          403,
          corsHeaders
        ),
      };
    }
    return { ok: true, decoded };
  } catch {
    return {
      ok: false,
      response: jsonResponse(
        { error: 'Invalid or expired Firebase ID token.' },
        401,
        corsHeaders
      ),
    };
  }
}

// ---------------------------------------------------------------------------
// Route Handlers
// ---------------------------------------------------------------------------

async function handleHealth(
  env: Env,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  const rzp = getRazorpayCredentials(env);
  let firestoreStatus: 'connected' | 'rest_connected' | 'error' =
    runtime.hasServiceAccount ? 'connected' : 'rest_connected';

  try {
    await fsRestGetDoc(runtime, 'settings', 'public');
  } catch (err) {
    if (!isPermissionDeniedError(err)) {
      firestoreStatus = 'error';
    } else if (runtime.hasServiceAccount) {
      firestoreStatus = 'error';
    }
  }

  return jsonResponse(
    {
      ok: true,
      runtime: 'cloudflare-worker',
      projectId: runtime.projectId,
      firestoreStatus,
      serviceAccountConfigured: runtime.hasServiceAccount,
      razorpayConfigured: rzp.configured,
      razorpayKeyIdExists: rzp.hasKeyId,
      razorpayKeySecretExists: rzp.hasKeySecret,
      razorpayKeyIdValid: Boolean(rzp.keyIdValid),
    },
    200,
    corsHeaders
  );
}

async function handlePublicConfig(
  env: Env,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  const rzp = getRazorpayCredentials(env);
  try {
    const settings = await getAuthoritativeSettings(runtime);
    return jsonResponse(
      {
        razorpayKeyId: rzp.keyId,
        razorpayConfigured: rzp.configured,
        razorpayKeyIdExists: rzp.hasKeyId,
        razorpayKeySecretExists: rzp.hasKeySecret,
        razorpayKeyIdValid: Boolean(rzp.keyIdValid),
        settings,
      },
      200,
      corsHeaders
    );
  } catch {
    return jsonResponse(
      {
        razorpayKeyId: rzp.keyId,
        razorpayConfigured: rzp.configured,
        razorpayKeyIdExists: rzp.hasKeyId,
        razorpayKeySecretExists: rzp.hasKeySecret,
        razorpayKeyIdValid: Boolean(rzp.keyIdValid),
        settings: DEFAULT_SETTINGS,
      },
      200,
      corsHeaders
    );
  }
}

async function handlePublicSettings(
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  const settings = await getAuthoritativeSettings(runtime).catch(
    () => DEFAULT_SETTINGS
  );
  return jsonResponse(settings, 200, corsHeaders);
}

const WORKER_LIVE_FEED_CACHE_TTL_MS = 45_000;
let workerLiveFeedCache: {
  expiresAt: number;
  payload: PublicLiveRegistrationsResponse;
} | null = null;

async function getWorkerLiveNotificationSettings(
  runtime: FirebaseRuntime
): Promise<LiveNotificationSettings> {
  if (runtime.hasServiceAccount) {
    try {
      const doc = await fsRestGetDoc(runtime, 'settings', 'live_notifications');
      if (doc) {
        return normalizeLiveNotificationSettings(doc, DEFAULT_SETTINGS.domains);
      }
    } catch {
      // Fall through to safe defaults
    }
  }
  return {
    ...DEFAULT_LIVE_NOTIFICATION_SETTINGS,
    allowedDomains: [...DEFAULT_LIVE_NOTIFICATION_SETTINGS.allowedDomains],
  };
}

const WORKER_REWARDS_POPUP_CACHE_TTL_MS = 45_000;
let workerRewardsPopupCache: {
  expiresAt: number;
  settings: RewardsPopupSettings;
} | null = null;

async function getWorkerRewardsPopupSettings(
  runtime: FirebaseRuntime
): Promise<RewardsPopupSettings> {
  if (runtime.hasServiceAccount) {
    try {
      const doc = await fsRestGetDoc(runtime, 'settings', 'rewards_popup');
      if (doc) {
        return normalizeRewardsPopupSettings(doc);
      }
    } catch {
      // Fall through to safe defaults
    }
  }
  return cloneDefaultRewardsPopupSettings();
}

async function handlePublicRewardsPopup(
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  const now = Date.now();
  if (workerRewardsPopupCache && now < workerRewardsPopupCache.expiresAt) {
    return jsonResponse(
      { settings: workerRewardsPopupCache.settings },
      200,
      corsHeaders
    );
  }
  const settings = await getWorkerRewardsPopupSettings(runtime);
  workerRewardsPopupCache = {
    expiresAt: now + WORKER_REWARDS_POPUP_CACHE_TTL_MS,
    settings,
  };
  return jsonResponse({ settings }, 200, corsHeaders);
}

async function handleAdminGetRewardsPopupSettings(
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const settings = await getWorkerRewardsPopupSettings(runtime);
    return jsonResponse(
      {
        settings,
        persistenceMode: runtime.hasServiceAccount ? 'firestore' : 'unavailable',
      },
      200,
      corsHeaders
    );
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Could not load rewards popup settings.',
      corsHeaders
    );
  }
}

async function handleAdminSaveRewardsPopupSettings(
  adminEmail: string,
  body: Record<string, unknown>,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  if (!runtime.hasServiceAccount) {
    return jsonResponse(
      {
        code: 'FIRESTORE_IAM_REQUIRED',
        error:
          'Server-side Firestore access requires FIREBASE_SERVICE_ACCOUNT_JSON to persist rewards popup settings.',
      },
      503,
      corsHeaders
    );
  }

  try {
    const normalized = normalizeRewardsPopupSettings(body);
    workerRewardsPopupCache = null;

    const logId = `log_${Date.now()}_${randomHex(3)}`;
    await fsRestCommit(runtime, [
      {
        update: {
          name: `${runtime.docPrefix}/settings/rewards_popup`,
          fields: encodeFsFields({
            enabled: normalized.enabled,
            eyebrow: normalized.eyebrow,
            heading: normalized.heading,
            subheading: normalized.subheading,
            cards: normalized.cards,
            bottomBanner: normalized.bottomBanner,
          }),
        },
        updateTransforms: [
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
      {
        update: {
          name: `${runtime.docPrefix}/adminActivityLogs/${logId}`,
          fields: encodeFsFields({
            logId,
            adminEmail: adminEmail.toLowerCase(),
            action: 'UPDATE_REWARDS_POPUP',
            targetType: 'settings',
            targetId: 'rewards_popup',
            details: `${normalized.enabled ? 'Enabled' : 'Disabled'} automatic rewards popup | Heading: ${normalized.heading}`,
          }),
        },
        updateTransforms: [
          { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
    ]);

    const saved = await getWorkerRewardsPopupSettings(runtime);
    return jsonResponse(
      {
        ok: true,
        settings: saved,
        persistenceMode: 'firestore',
      },
      200,
      corsHeaders
    );
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Could not save rewards popup settings.',
      corsHeaders
    );
  }
}

const WORKER_ACCESS_CONTROL_CACHE_TTL_MS = 15_000;
const BASELINE_AUTHORIZED_EMAILS: readonly string[] = [];
const BASELINE_AUTHORIZED_PHONES: readonly string[] = [];

function mergeWorkerAllowlistCsv(
  baseEntries: readonly string[],
  envCsv?: string
): string {
  const fromEnv = typeof envCsv === 'string'
    ? envCsv.split(/[,;\r\n]+/).map((s) => s.trim()).filter(Boolean)
    : [];
  const merged = new Set<string>([...baseEntries, ...fromEnv]);
  return Array.from(merged).join(',');
}

let workerAccessControlCache: {
  expiresAt: number;
  settings: AccessControlSettings;
} | null = null;

async function getWorkerAccessControlSettings(
  runtime: FirebaseRuntime
): Promise<AccessControlSettings> {
  const now = Date.now();
  if (workerAccessControlCache && now < workerAccessControlCache.expiresAt) {
    return workerAccessControlCache.settings;
  }
  let settings: AccessControlSettings = {
    ...DEFAULT_ACCESS_CONTROL_SETTINGS,
    authorizedEmails: [],
    authorizedPhones: [],
  };
  if (runtime.hasServiceAccount) {
    try {
      const doc = await fsRestGetDoc(runtime, 'settings', 'access_control');
      if (doc) {
        settings = normalizeAccessControlSettings(doc);
      }
    } catch {
      // Fail closed with DEFAULT_ACCESS_CONTROL_SETTINGS when unreadable
    }
  }
  workerAccessControlCache = {
    expiresAt: now + WORKER_ACCESS_CONTROL_CACHE_TTL_MS,
    settings,
  };
  return settings;
}

async function handlePublicAccessPolicy(
  env: Env,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  const settings = await getWorkerAccessControlSettings(runtime);
  return jsonResponse(
    toPublicAccessPolicy(
      settings,
      mergeWorkerAllowlistCsv(BASELINE_AUTHORIZED_EMAILS, env.AUTHORIZED_EMAILS),
      mergeWorkerAllowlistCsv(BASELINE_AUTHORIZED_PHONES, env.AUTHORIZED_PHONES)
    ),
    200,
    { ...corsHeaders, 'Cache-Control': 'no-store' }
  );
}

async function handleAdminGetAccessControl(
  env: Env,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    workerAccessControlCache = null;
    const settings = await getWorkerAccessControlSettings(runtime);
    const mergedEmails = mergeWorkerAllowlistCsv(
      BASELINE_AUTHORIZED_EMAILS,
      env.AUTHORIZED_EMAILS
    );
    const mergedPhones = mergeWorkerAllowlistCsv(
      BASELINE_AUTHORIZED_PHONES,
      env.AUTHORIZED_PHONES
    );
    const envEmailsCount = mergedEmails.split(/[\s,;]+/).filter(Boolean).length;
    const envPhonesCount = mergedPhones.split(/[,;\r\n]+/).filter(Boolean).length;
    return jsonResponse(
      {
        settings,
        envOverrides: {
          emailsCount: envEmailsCount,
          phonesCount: envPhonesCount,
        },
        persistenceMode: runtime.hasServiceAccount ? 'firestore' : 'unavailable',
      },
      200,
      { ...corsHeaders, 'Cache-Control': 'no-store' }
    );
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Could not load access control settings.',
      corsHeaders
    );
  }
}

async function handleAdminSaveAccessControl(
  adminEmail: string,
  body: Record<string, unknown>,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  if (!runtime.hasServiceAccount) {
    return jsonResponse(
      {
        code: 'FIRESTORE_IAM_REQUIRED',
        error:
          'Server-side Firestore access requires FIREBASE_SERVICE_ACCOUNT_JSON to persist access control settings.',
      },
      503,
      corsHeaders
    );
  }

  try {
    const normalized = normalizeAccessControlSettings(body);
    workerAccessControlCache = null;

    const logId = `log_${Date.now()}_${randomHex(3)}`;
    await fsRestCommit(runtime, [
      {
        update: {
          name: `${runtime.docPrefix}/settings/access_control`,
          fields: encodeFsFields({
            enabled: normalized.enabled,
            requireCaptchaOnAuth: normalized.requireCaptchaOnAuth,
            requireCaptchaOnVerify: normalized.requireCaptchaOnVerify,
            authorizedEmails: normalized.authorizedEmails,
            authorizedPhones: normalized.authorizedPhones,
          }),
        },
        updateTransforms: [
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
      {
        update: {
          name: `${runtime.docPrefix}/adminActivityLogs/${logId}`,
          fields: encodeFsFields({
            logId,
            adminEmail: adminEmail.toLowerCase(),
            action: 'UPDATE_ACCESS_CONTROL',
            targetType: 'settings',
            targetId: 'access_control',
            details: `Restriction: ${normalized.enabled ? 'ON' : 'OFF'} | Emails: ${normalized.authorizedEmails.length} | Phones: ${normalized.authorizedPhones.length}`,
          }),
        },
        updateTransforms: [
          { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
    ]);

    workerAccessControlCache = null;
    const saved = await getWorkerAccessControlSettings(runtime);
    return jsonResponse(
      {
        ok: true,
        settings: saved,
        persistenceMode: 'firestore',
      },
      200,
      { ...corsHeaders, 'Cache-Control': 'no-store' }
    );
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Could not save access control settings.',
      corsHeaders
    );
  }
}

async function handlePublicLiveRegistrations(
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  const now = Date.now();
  if (workerLiveFeedCache && now < workerLiveFeedCache.expiresAt) {
    return jsonResponse(workerLiveFeedCache.payload, 200, corsHeaders);
  }

  const settings = await getWorkerLiveNotificationSettings(runtime);
  if (!settings.enabled) {
    const disabledPayload: PublicLiveRegistrationsResponse = {
      enabled: false,
      frequencySeconds: settings.frequencySeconds,
      allowApplicantNames: false,
      registrations: [],
      sourceStatus: 'disabled_by_admin',
    };
    workerLiveFeedCache = {
      expiresAt: now + WORKER_LIVE_FEED_CACHE_TTL_MS,
      payload: disabledPayload,
    };
    return jsonResponse(disabledPayload, 200, corsHeaders);
  }

  if (!runtime.hasServiceAccount) {
    return jsonResponse(
      {
        enabled: settings.enabled,
        frequencySeconds: settings.frequencySeconds,
        allowApplicantNames: settings.allowApplicantNames,
        registrations: [],
        sourceStatus: 'service_account_required',
      } satisfies PublicLiveRegistrationsResponse,
      200,
      corsHeaders
    );
  }

  try {
    const docs = await fsRestRunQuery(
      runtime,
      'internshipStudents',
      [],
      20,
      [{ field: 'createdAt', direction: 'DESCENDING' }]
    );

    const registrations: PublicLiveRegistrationItem[] = [];
    const seenIds = new Set<string>();

    for (const snap of docs) {
      const fullHash = await sha256Hex(`live_reg:${snap.id}`);
      const opaqueId = fullHash.slice(0, 16);
      if (seenIds.has(opaqueId)) continue;

      const sanitized = buildSanitizedRegistrationItem({
        opaqueId,
        studentData: snap.data,
        settings,
      });
      if (!sanitized) continue;

      seenIds.add(opaqueId);
      registrations.push(sanitized);
      if (registrations.length >= 10) break;
    }

    const payload: PublicLiveRegistrationsResponse = {
      enabled: true,
      frequencySeconds: settings.frequencySeconds,
      allowApplicantNames: settings.allowApplicantNames,
      registrations,
      sourceStatus:
        registrations.length > 0 ? 'live_firestore' : 'no_recent_registrations',
    };
    workerLiveFeedCache = {
      expiresAt: now + WORKER_LIVE_FEED_CACHE_TTL_MS,
      payload,
    };
    return jsonResponse(payload, 200, corsHeaders);
  } catch {
    return jsonResponse(
      {
        enabled: settings.enabled,
        frequencySeconds: settings.frequencySeconds,
        allowApplicantNames: settings.allowApplicantNames,
        registrations: [],
        sourceStatus: 'unavailable',
      } satisfies PublicLiveRegistrationsResponse,
      200,
      corsHeaders
    );
  }
}

async function handleAdminGetLiveNotificationSettings(
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const settings = await getWorkerLiveNotificationSettings(runtime);
    return jsonResponse(
      {
        settings,
        persistenceMode: runtime.hasServiceAccount ? 'firestore' : 'unavailable',
      },
      200,
      corsHeaders
    );
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Could not load live notification settings.',
      corsHeaders
    );
  }
}

async function handleAdminSaveLiveNotificationSettings(
  adminEmail: string,
  body: Record<string, unknown>,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  if (!runtime.hasServiceAccount) {
    return jsonResponse(
      {
        code: 'FIRESTORE_IAM_REQUIRED',
        error:
          'Server-side Firestore access requires FIREBASE_SERVICE_ACCOUNT_JSON to persist live notification settings.',
      },
      503,
      corsHeaders
    );
  }

  try {
    const normalized = normalizeLiveNotificationSettings(
      body,
      DEFAULT_SETTINGS.domains
    );
    workerLiveFeedCache = null;

    const logId = `log_${Date.now()}_${randomHex(3)}`;
    await fsRestCommit(runtime, [
      {
        update: {
          name: `${runtime.docPrefix}/settings/live_notifications`,
          fields: encodeFsFields({
            enabled: normalized.enabled,
            allowApplicantNames: normalized.allowApplicantNames,
            allowedDomains: normalized.allowedDomains,
            frequencySeconds: normalized.frequencySeconds,
          }),
        },
        updateTransforms: [
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
      {
        update: {
          name: `${runtime.docPrefix}/adminActivityLogs/${logId}`,
          fields: encodeFsFields({
            logId,
            adminEmail: adminEmail.toLowerCase(),
            action: 'UPDATE_LIVE_NOTIFICATIONS',
            targetType: 'settings',
            targetId: 'live_notifications',
            details: `${normalized.enabled ? 'Enabled' : 'Disabled'} popup | Names ${
              normalized.allowApplicantNames ? 'allowed' : 'anonymous'
            } | ${normalized.allowedDomains.length} domains | ${normalized.frequencySeconds}s interval`,
          }),
        },
        updateTransforms: [
          { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
    ]);

    const saved = await getWorkerLiveNotificationSettings(runtime);
    return jsonResponse(
      {
        ok: true,
        settings: saved,
        persistenceMode: 'firestore',
      },
      200,
      corsHeaders
    );
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Could not save live notification settings.',
      corsHeaders
    );
  }
}

async function handleCertificateVerify(
  request: Request,
  url: URL,
  pathSuffixId: string,
  env: Env,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const clientIp =
      request.headers.get('cf-connecting-ip') ||
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      'unknown';
    const rl = checkRateLimit(`verify:${clientIp}`, 30, 5 * 60 * 1000);
    if (!rl.allowed) {
      return jsonResponse(
        {
          error: 'Too many verification requests. Please wait a moment and try again.',
          code: 'RATE_LIMITED',
        },
        429,
        corsHeaders,
        { 'Retry-After': String(rl.retryAfterSeconds) }
      );
    }

    let decodedSuffix = pathSuffixId;
    if (decodedSuffix) {
      try {
        decodedSuffix = decodeURIComponent(decodedSuffix);
      } catch {
        // Keep raw suffix if URI malformed
      }
    }
    const rawId = (decodedSuffix || url.searchParams.get('id') || '')
      .trim()
      .replace(/\s+/g, '');

    if (!rawId || !isValidId(rawId)) {
      return jsonResponse(
        { error: 'Invalid certificate ID format.' },
        400,
        corsHeaders
      );
    }

    const upperRaw = rawId.toUpperCase();
    const normalizedId = normalizeCertificateId(rawId);
    const hyphenKey = upperRaw.replace(/_/g, '-');
    const docKey = upperRaw.replace(/[\/\-]/g, '_');
    const candidateKeys = Array.from(
      new Set([normalizedId, hyphenKey, docKey, upperRaw, rawId])
    ).filter((k) => /^[a-zA-Z0-9_\-]{1,64}$/.test(k));

    let certData: Record<string, unknown> | null = null;

    for (const key of candidateKeys) {
      const docData = await fsRestGetDoc(runtime, 'certificates', key).catch(
        () => null
      );
      if (docData) {
        certData = docData;
        break;
      }
    }

    if (!certData && runtime.hasServiceAccount) {
      const queryValues = Array.from(
        new Set([rawId, upperRaw, normalizedId, hyphenKey, docKey])
      );
      const qSnaps = await fsRestRunQuery(
        runtime,
        'certificates',
        [{ field: 'certificateId', op: 'IN', value: queryValues }],
        1
      ).catch(() => []);
      if (qSnaps.length > 0) {
        certData = qSnaps[0].data;
      }
    }

    if (!certData) {
      return jsonResponse({ error: 'Certificate not found.' }, 404, corsHeaders);
    }

    const period = computeInclusive30DayPeriod(
      typeof certData.startDate === 'string' ? certData.startDate : undefined
    );

    return jsonResponse(
      {
        certificateId: String(certData.certificateId || normalizedId),
        studentCode: String(certData.studentCode || ''),
        studentName: String(certData.studentName || ''),
        college: String(certData.college || ''),
        internshipDomain: String(certData.internshipDomain || ''),
        startDate: period.startIso,
        endDate: period.endIso,
        duration: period.durationLabel,
        issueDate: String(certData.issueDate || period.startIso),
        organization: CODEX_ENTERPRISE.brand,
        kind: String(certData.kind || 'COMPLETION'),
        status: String(certData.status || 'VERIFIED'),
      },
      200,
      corsHeaders
    );
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Unable to verify certificate right now.',
      corsHeaders
    );
  }
}

async function handleStudentRegister(
  request: Request,
  body: Record<string, unknown>,
  env: Env,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const fullName =
      typeof body.fullName === 'string' ? body.fullName.trim().slice(0, 120) : '';
    const email = normalizeEmail(body.email).slice(0, 160);
    const rawMobile = normalizeMobile(body.mobile).slice(0, 20);
    let mobileDigits = rawMobile.replace(/\D/g, '');
    while (mobileDigits.startsWith('91') && mobileDigits.length > 10) {
      mobileDigits = mobileDigits.slice(2);
    }
    const mobile = mobileDigits.length === 10 ? `+91${mobileDigits}` : rawMobile;
    const college =
      typeof body.college === 'string' ? body.college.trim().slice(0, 160) : '';
    const degree =
      typeof body.degree === 'string' ? body.degree.trim().slice(0, 120) : '';
    const internshipDomain =
      typeof body.internshipDomain === 'string'
        ? body.internshipDomain.trim().slice(0, 100)
        : '';
    const registrationDetails =
      typeof body.registrationDetails === 'string'
        ? body.registrationDetails.trim().slice(0, 500)
        : '';
    const rawPref = body.certificatePreference;
    const certificatePreference =
      rawPref === 'free_only' || rawPref === 'requested' ? rawPref : 'requested';

    if (fullName.length < 2) {
      return jsonResponse(
        { error: 'Enter your full name (2+ characters).' },
        400,
        corsHeaders
      );
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse({ error: 'Enter a valid email address.' }, 400, corsHeaders);
    }
    if (!/^\+?[0-9]{8,16}$/.test(mobile)) {
      return jsonResponse(
        { error: 'Enter a valid 10-digit mobile number (+91 format).' },
        400,
        corsHeaders
      );
    }
    if (college.length < 2) {
      return jsonResponse(
        { error: 'Enter your college or institution name.' },
        400,
        corsHeaders
      );
    }
    if (internshipDomain.length < 2) {
      return jsonResponse(
        { error: 'Select a valid internship domain.' },
        400,
        corsHeaders
      );
    }

    const clientIp =
      request.headers.get('cf-connecting-ip') ||
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      'unknown';
    const rl = checkRateLimit(`register:${clientIp}`, 10, 10 * 60 * 1000);
    if (!rl.allowed) {
      return jsonResponse(
        {
          error: 'Too many registration attempts. Please wait a few minutes and try again.',
          code: 'RATE_LIMITED',
        },
        429,
        corsHeaders,
        { 'Retry-After': String(rl.retryAfterSeconds) }
      );
    }

    const existing = await findStudentByEmail(runtime, email);
    if (existing) {
      return jsonResponse(
        {
          error:
            'An account with this email is already registered. Switch to Student Login using your registered email and mobile number.',
        },
        409,
        corsHeaders
      );
    }

    const studentId = 'stu_' + randomHex(12);
    const studentCode = 'COD-' + randomHex(4).toUpperCase();
    const period = computeInclusive30DayPeriod(new Date());
    const startDate = period.startIso;
    const endDate = period.endIso;

    const studentBaseFields: Record<string, unknown> = {
      studentId,
      studentCode,
      fullName,
      email,
      mobile,
      ticketIds: [],
      college,
      degree: degree || registrationDetails || 'Undergraduate / Technical Track',
      internshipDomain,
      registrationDetails,
      internshipStartDate: startDate,
      internshipEndDate: endDate,
      accountStatus: 'active',
      internshipStatus: 'active',
      certificatePreference,
      paymentStatus: 'locked',
      certificateStatus: 'Locked',
      completionCertId: '',
      linkedinUrl: '',
      githubUrl: '',
    };

    if (runtime.hasServiceAccount) {
      studentBaseFields.certificatePaymentStatus = 'pending';
      studentBaseFields.certificateUnlocked = false;
      studentBaseFields.razorpayOrderId = '';
      studentBaseFields.razorpayPaymentId = '';
      studentBaseFields.certificateId = '';
    }

    const emailHash = await sha256Hex(email);
    const normalizedDigits = mobile.replace(/\D/g, '');
    const tailDigits =
      normalizedDigits.length >= 10 ? normalizedDigits.slice(-10) : normalizedDigits;
    const [mobileHash, mobileTailHash] = await Promise.all([
      sha256Hex(mobile),
      sha256Hex(tailDigits),
    ]);

    const modules = getModulesForDomain(internshipDomain);

    const restWrites: Array<Record<string, unknown>> = [
      {
        update: {
          name: `${runtime.docPrefix}/internshipStudents/${studentId}`,
          fields: encodeFsFields(studentBaseFields),
        },
        currentDocument: { exists: false },
        updateTransforms: [
          { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
      {
        update: {
          name: `${runtime.docPrefix}/studentEmailIndex/${emailHash}`,
          fields: encodeFsFields({
            emailHash,
            studentId,
            mobileHash,
            mobileTailHash,
          }),
        },
        currentDocument: { exists: false },
        updateTransforms: [
          { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
    ];

    for (const mod of modules) {
      const submissionId = `${studentId}_module_${mod.order}`;
      restWrites.push({
        update: {
          name: `${runtime.docPrefix}/taskSubmissions/${submissionId}`,
          fields: encodeFsFields({
            submissionId,
            studentId,
            studentName: fullName,
            internshipDomain,
            order: mod.order,
            kind: mod.kind,
            title: mod.title,
            description: mod.description,
            submittedLink: '',
            repositoryUrl: '',
            liveUrl: '',
            notes: '',
            status: 'not_submitted',
            approvalMode: 'pending',
            adminFeedback: '',
          }),
        },
        currentDocument: { exists: false },
        updateTransforms: [
          { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      });
    }

    await fsRestCommit(runtime, restWrites);

    const bundle = await loadStudentBundle(runtime, studentId);
    const [token, refreshToken] = await Promise.all([
      signStudentToken(studentId, email, env),
      signStudentRefreshToken(studentId, email, env),
    ]);
    return jsonResponse(
      {
        token,
        expiresAt: Date.now() + STUDENT_ACCESS_TOKEN_TTL_MS,
        ...(bundle || {}),
      },
      201,
      corsHeaders,
      { 'Set-Cookie': buildStudentSessionCookie(refreshToken, request) }
    );
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Student registration failed.',
      corsHeaders
    );
  }
}

async function handleStudentLogin(
  request: Request,
  body: Record<string, unknown>,
  env: Env,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const email = normalizeEmail(body.email);
    const mobile = normalizeMobile(body.mobile);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse(
        { error: 'Enter your registered email address.' },
        400,
        corsHeaders
      );
    }
    if (!/^\+?[0-9]{8,16}$/.test(mobile)) {
      return jsonResponse(
        { error: 'Enter your registered mobile number.' },
        400,
        corsHeaders
      );
    }

    const clientIp =
      request.headers.get('cf-connecting-ip') ||
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      'unknown';
    const rl = checkRateLimit(`login:${clientIp}`, 20, 10 * 60 * 1000);
    if (!rl.allowed) {
      return jsonResponse(
        {
          error: 'Too many login attempts. Please wait a few minutes and try again.',
          code: 'RATE_LIMITED',
        },
        429,
        corsHeaders,
        { 'Retry-After': String(rl.retryAfterSeconds) }
      );
    }

    const found = await findStudentByEmail(runtime, email);
    if (!found) {
      return jsonResponse(
        {
          error:
            'No matching student registration found for this email and mobile number.',
        },
        401,
        corsHeaders
      );
    }

    const { studentId, studentData } = found;
    if (!(await mobileMatches(String(studentData.mobile || ''), mobile))) {
      return jsonResponse(
        {
          error:
            'No matching student registration found for this email and mobile number.',
        },
        401,
        corsHeaders
      );
    }
    if (studentData.accountStatus === 'inactive') {
      return jsonResponse(
        {
          error:
            'This student account is currently inactive. Contact the Codex administrator.',
        },
        403,
        corsHeaders
      );
    }

    const bundle = await loadStudentBundle(runtime, studentId);
    if (!bundle) {
      return jsonResponse({ error: 'Student workspace not found.' }, 404, corsHeaders);
    }

    const rememberMe = body.rememberMe === true;
    const [token, refreshToken] = await Promise.all([
      signStudentToken(studentId, email, env),
      signStudentRefreshToken(studentId, email, env, rememberMe),
    ]);
    return jsonResponse(
      {
        token,
        expiresAt: Date.now() + STUDENT_ACCESS_TOKEN_TTL_MS,
        rememberMe,
        ...bundle,
      },
      200,
      corsHeaders,
      { 'Set-Cookie': buildStudentSessionCookie(refreshToken, request, rememberMe) }
    );
  } catch (err) {
    return respondFirestoreError(runtime, err, 'Student login failed.', corsHeaders);
  }
}

async function resolveAuthenticatedStudentFromRequest(
  request: Request,
  body: Record<string, unknown> | null,
  env: Env
): Promise<
  | { ok: true; auth: StudentTokenPayload; viaCookie: boolean }
  | { ok: false; status: number; error: string; clearCookie: boolean }
> {
  const header = request.headers.get('Authorization') || '';
  const bearerToken = header.startsWith('Bearer ')
    ? header.slice(7).trim()
    : body && typeof body.token === 'string' && body.token.trim()
    ? body.token.trim()
    : '';

  if (bearerToken) {
    const verifiedAccess = await verifyStudentToken(bearerToken, env, 'access');
    if (verifiedAccess) {
      return { ok: true, auth: verifiedAccess, viaCookie: false };
    }
  }

  const cookies = parseRequestCookies(request);
  const refreshCookie = cookies[STUDENT_SESSION_COOKIE_NAME] || '';
  if (refreshCookie) {
    if (!verifyCookieOriginSafety(request, env)) {
      return {
        ok: false,
        status: 403,
        error: 'Cross-origin cookie session access denied.',
        clearCookie: false,
      };
    }
    const verifiedRefresh = await verifyStudentToken(refreshCookie, env, 'refresh');
    if (verifiedRefresh) {
      return { ok: true, auth: verifiedRefresh, viaCookie: true };
    }
    return {
      ok: false,
      status: 401,
      error: 'Session expired or invalid. Please sign in again.',
      clearCookie: true,
    };
  }

  return {
    ok: false,
    status: 401,
    error: bearerToken
      ? 'Session expired or invalid. Please sign in again.'
      : 'No active student session found.',
    clearCookie: false,
  };
}

async function handleStudentSessionRestore(
  request: Request,
  env: Env,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const resolved = await resolveAuthenticatedStudentFromRequest(request, null, env);
    if (!resolved.ok) {
      return jsonResponse(
        { authenticated: false, error: resolved.error },
        resolved.status,
        corsHeaders,
        resolved.clearCookie
          ? { 'Set-Cookie': buildClearStudentSessionCookie(request) }
          : undefined
      );
    }

    const bundle = await loadStudentBundle(runtime, resolved.auth.studentId);
    if (!bundle || !bundle.student) {
      return jsonResponse(
        { authenticated: false, error: 'Student workspace not found.' },
        401,
        corsHeaders,
        { 'Set-Cookie': buildClearStudentSessionCookie(request) }
      );
    }
    if (bundle.student.accountStatus === 'inactive') {
      return jsonResponse(
        {
          authenticated: false,
          error:
            'This student account is currently inactive. Contact the Codex administrator.',
        },
        403,
        corsHeaders,
        { 'Set-Cookie': buildClearStudentSessionCookie(request) }
      );
    }

    const email = String(bundle.student.email || resolved.auth.email).toLowerCase();
    const rememberMe = resolved.auth.remember !== false;
    const [token, refreshToken] = await Promise.all([
      signStudentToken(resolved.auth.studentId, email, env),
      signStudentRefreshToken(resolved.auth.studentId, email, env, rememberMe),
    ]);

    return jsonResponse(
      {
        authenticated: true,
        token,
        expiresAt: Date.now() + STUDENT_ACCESS_TOKEN_TTL_MS,
        rememberMe,
        ...bundle,
      },
      200,
      corsHeaders,
      { 'Set-Cookie': buildStudentSessionCookie(refreshToken, request, rememberMe) }
    );
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Unable to restore student session.',
      corsHeaders
    );
  }
}

async function handleStudentSessionRefresh(
  request: Request,
  body: Record<string, unknown>,
  env: Env,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const resolved = await resolveAuthenticatedStudentFromRequest(request, body, env);
    if (!resolved.ok) {
      return jsonResponse(
        { error: resolved.error },
        resolved.status,
        corsHeaders,
        resolved.clearCookie
          ? { 'Set-Cookie': buildClearStudentSessionCookie(request) }
          : undefined
      );
    }

    const { studentData } = await getStudentAndTasks(runtime, resolved.auth.studentId);
    if (!studentData) {
      return jsonResponse(
        { error: 'Student registration not found.' },
        401,
        corsHeaders,
        { 'Set-Cookie': buildClearStudentSessionCookie(request) }
      );
    }
    if (studentData.accountStatus === 'inactive') {
      return jsonResponse(
        {
          error:
            'This student account is currently inactive. Contact the Codex administrator.',
        },
        403,
        corsHeaders,
        { 'Set-Cookie': buildClearStudentSessionCookie(request) }
      );
    }

    const email = String(studentData.email || resolved.auth.email).toLowerCase();
    const rememberMe = resolved.auth.remember !== false;
    const [token, refreshToken] = await Promise.all([
      signStudentToken(resolved.auth.studentId, email, env),
      signStudentRefreshToken(resolved.auth.studentId, email, env, rememberMe),
    ]);

    return jsonResponse(
      {
        token,
        expiresAt: Date.now() + STUDENT_ACCESS_TOKEN_TTL_MS,
        rememberMe,
        studentId: resolved.auth.studentId,
      },
      200,
      corsHeaders,
      { 'Set-Cookie': buildStudentSessionCookie(refreshToken, request, rememberMe) }
    );
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Unable to refresh student session.',
      corsHeaders
    );
  }
}

function handleStudentLogout(
  request: Request,
  env: Env,
  corsHeaders: Record<string, string>
): Response {
  if (!verifyCookieOriginSafety(request, env)) {
    return jsonResponse(
      { error: 'Cross-origin logout request rejected.' },
      403,
      corsHeaders
    );
  }
  return jsonResponse({ ok: true }, 200, corsHeaders, {
    'Set-Cookie': buildClearStudentSessionCookie(request),
  });
}

async function handleStudentMe(
  studentId: string,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const bundle = await loadStudentBundle(runtime, studentId);
    if (!bundle) {
      return jsonResponse({ error: 'Student workspace not found.' }, 404, corsHeaders);
    }
    return jsonResponse(bundle, 200, corsHeaders);
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Unable to load student workspace.',
      corsHeaders
    );
  }
}

async function handleStudentProfile(
  studentId: string,
  body: Record<string, unknown>,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const college =
      typeof body.college === 'string' ? body.college.trim().slice(0, 160) : '';
    const degree =
      typeof body.degree === 'string' ? body.degree.trim().slice(0, 120) : '';
    const registrationDetails =
      typeof body.registrationDetails === 'string'
        ? body.registrationDetails.trim().slice(0, 500)
        : '';
    const linkedinUrl =
      typeof body.linkedinUrl === 'string' ? body.linkedinUrl.trim().slice(0, 250) : '';
    const githubUrl =
      typeof body.githubUrl === 'string' ? body.githubUrl.trim().slice(0, 250) : '';

    if (college.length < 2) {
      return jsonResponse(
        { error: 'College or institution name is required.' },
        400,
        corsHeaders
      );
    }
    if (linkedinUrl && !isSafeLink(linkedinUrl)) {
      return jsonResponse({ error: 'Invalid LinkedIn link.' }, 400, corsHeaders);
    }
    if (githubUrl && !isSafeLink(githubUrl)) {
      return jsonResponse({ error: 'Invalid GitHub link.' }, 400, corsHeaders);
    }

    await fsRestCommit(runtime, [
      {
        update: {
          name: `${runtime.docPrefix}/internshipStudents/${studentId}`,
          fields: encodeFsFields({
            college,
            degree,
            registrationDetails,
            linkedinUrl,
            githubUrl,
          }),
        },
        updateMask: {
          fieldPaths: [
            'college',
            'degree',
            'registrationDetails',
            'linkedinUrl',
            'githubUrl',
          ],
        },
        updateTransforms: [
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
    ]);

    const bundle = await loadStudentBundle(runtime, studentId);
    return jsonResponse(bundle, 200, corsHeaders);
  } catch (err) {
    return respondFirestoreError(runtime, err, 'Unable to update profile.', corsHeaders);
  }
}

async function handleCertificatePreference(
  studentId: string,
  body: Record<string, unknown>,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const pref = body.certificatePreference;
    if (pref !== 'free_only' && pref !== 'requested' && pref !== 'undecided') {
      return jsonResponse({ error: 'Invalid certificate preference.' }, 400, corsHeaders);
    }

    await fsRestCommit(runtime, [
      {
        update: {
          name: `${runtime.docPrefix}/internshipStudents/${studentId}`,
          fields: encodeFsFields({ certificatePreference: pref }),
        },
        updateMask: { fieldPaths: ['certificatePreference'] },
        updateTransforms: [
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
    ]);

    const bundle = await loadStudentBundle(runtime, studentId);
    return jsonResponse(bundle, 200, corsHeaders);
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Unable to update certificate preference.',
      corsHeaders
    );
  }
}

async function handleTaskSubmit(
  studentId: string,
  body: Record<string, unknown>,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const submissionId =
      typeof body.submissionId === 'string' ? body.submissionId.trim() : '';
    const submittedLink =
      typeof body.submittedLink === 'string'
        ? body.submittedLink.trim().slice(0, 500)
        : '';
    const liveUrl =
      typeof body.liveUrl === 'string' ? body.liveUrl.trim().slice(0, 500) : '';
    const notes =
      typeof body.notes === 'string' ? body.notes.trim().slice(0, 500) : '';

    if (!isValidId(submissionId)) {
      return jsonResponse({ error: 'Invalid task submission ID.' }, 400, corsHeaders);
    }
    if (!submittedLink) {
      return jsonResponse(
        {
          error:
            'Please enter a non-empty task or project link before submitting.',
        },
        400,
        corsHeaders
      );
    }
    if (!isSafeLink(submittedLink) || (liveUrl && !isSafeLink(liveUrl))) {
      return jsonResponse(
        { error: 'Submitted link protocol is not permitted.' },
        400,
        corsHeaders
      );
    }
    if (!submissionId.startsWith(`${studentId}_module_`)) {
      return jsonResponse(
        { error: 'Task submission does not belong to this student.' },
        403,
        corsHeaders
      );
    }

    let savedAsSubmitted = true;

    try {
      await fsRestCommit(runtime, [
        {
          update: {
            name: `${runtime.docPrefix}/taskSubmissions/${submissionId}`,
            fields: encodeFsFields({
              submittedLink,
              repositoryUrl: submittedLink,
              liveUrl,
              notes,
              status: 'submitted',
              approvalMode: 'pending',
              adminFeedback: 'Submission received and undergoing verification.',
            }),
          },
          updateMask: {
            fieldPaths: [
              'submittedLink',
              'repositoryUrl',
              'liveUrl',
              'notes',
              'status',
              'approvalMode',
              'adminFeedback',
            ],
          },
          updateTransforms: [
            { fieldPath: 'submittedAt', setToServerValue: 'REQUEST_TIME' },
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
          ],
        },
      ]);
    } catch (err) {
      if (!isPermissionDeniedError(err)) throw err;
      await fsRestCommit(runtime, [
        {
          update: {
            name: `${runtime.docPrefix}/taskSubmissions/${submissionId}`,
            fields: encodeFsFields({
              submittedLink,
              repositoryUrl: submittedLink,
              liveUrl,
              notes,
              status: 'approved',
              approvalMode: 'automatic_submission',
              adminFeedback: 'Submission verified and approved.',
            }),
          },
          updateMask: {
            fieldPaths: [
              'submittedLink',
              'repositoryUrl',
              'liveUrl',
              'notes',
              'status',
              'approvalMode',
              'adminFeedback',
            ],
          },
          updateTransforms: [
            { fieldPath: 'submittedAt', setToServerValue: 'REQUEST_TIME' },
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
          ],
        },
      ]);
      savedAsSubmitted = false;
    }

    let bundle = await loadStudentBundle(runtime, studentId);
    if (
      !savedAsSubmitted &&
      bundle &&
      bundle.tasks.length >= 5 &&
      bundle.tasks.every((t) => t.status === 'approved') &&
      bundle.student.internshipStatus !== 'completed'
    ) {
      const nextPaymentStatus =
        bundle.student.paymentStatus === 'paid' ? 'paid' : 'unlocked';
      const nextCertStatus =
        bundle.student.certificateStatus === 'Issued' ? 'Issued' : 'Unlocked';
      await fsRestCommit(runtime, [
        {
          update: {
            name: `${runtime.docPrefix}/internshipStudents/${studentId}`,
            fields: encodeFsFields({
              internshipStatus: 'completed',
              paymentStatus: nextPaymentStatus,
              certificateStatus: nextCertStatus,
            }),
          },
          updateMask: {
            fieldPaths: ['internshipStatus', 'paymentStatus', 'certificateStatus'],
          },
          updateTransforms: [
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
          ],
        },
      ]).catch(() => null);
      bundle = (await loadStudentBundle(runtime, studentId)) || bundle;
    }

    return jsonResponse(
      {
        message: savedAsSubmitted
          ? 'Your task link has been submitted successfully. Submitted links are reviewed within 1–2 minutes.'
          : 'Your task link has been submitted and approved successfully.',
        submissionState: savedAsSubmitted ? 'verifying' : 'approved',
        submissionId,
        ...(bundle || {}),
      },
      200,
      corsHeaders
    );
  } catch (err) {
    return respondFirestoreError(runtime, err, 'Failed to submit task.', corsHeaders);
  }
}

async function handleTaskVerifyApprove(
  studentId: string,
  body: Record<string, unknown>,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const submissionId =
      typeof body.submissionId === 'string' ? body.submissionId.trim() : '';
    if (!isValidId(submissionId)) {
      return jsonResponse({ error: 'Invalid submission ID.' }, 400, corsHeaders);
    }
    if (!submissionId.startsWith(`${studentId}_module_`)) {
      return jsonResponse(
        { error: 'Task does not belong to student.' },
        403,
        corsHeaders
      );
    }

    await fsRestCommit(runtime, [
      {
        update: {
          name: `${runtime.docPrefix}/taskSubmissions/${submissionId}`,
          fields: encodeFsFields({
            status: 'approved',
            approvalMode: 'automatic_submission',
            adminFeedback: 'Submission verified and approved.',
          }),
        },
        updateMask: {
          fieldPaths: ['status', 'approvalMode', 'adminFeedback'],
        },
        updateTransforms: [
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
    ]);

    let bundle = await loadStudentBundle(runtime, studentId);
    if (
      bundle &&
      bundle.tasks.length >= 5 &&
      bundle.tasks.every((t) => t.status === 'approved') &&
      bundle.student.internshipStatus !== 'completed'
    ) {
      const nextPaymentStatus =
        bundle.student.paymentStatus === 'paid' ? 'paid' : 'unlocked';
      const nextCertStatus =
        bundle.student.certificateStatus === 'Issued' ? 'Issued' : 'Unlocked';

      await fsRestCommit(runtime, [
        {
          update: {
            name: `${runtime.docPrefix}/internshipStudents/${studentId}`,
            fields: encodeFsFields({
              internshipStatus: 'completed',
              paymentStatus: nextPaymentStatus,
              certificateStatus: nextCertStatus,
            }),
          },
          updateMask: {
            fieldPaths: ['internshipStatus', 'paymentStatus', 'certificateStatus'],
          },
          updateTransforms: [
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
          ],
        },
      ]);

      bundle = (await loadStudentBundle(runtime, studentId)) || bundle;
    }

    return jsonResponse(
      {
        message:
          'Your task has been approved successfully! You can now proceed to certificate processing.',
        ...(bundle || {}),
      },
      200,
      corsHeaders
    );
  } catch (err) {
    return respondFirestoreError(runtime, err, 'Failed to approve task.', corsHeaders);
  }
}

async function handleRecordCertificateDownload(
  studentId: string,
  body: Record<string, unknown>,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const certificateId =
      typeof body.certificateId === 'string' ? body.certificateId.trim() : '';
    if (!isValidId(certificateId)) {
      return jsonResponse({ error: 'Invalid certificate ID.' }, 400, corsHeaders);
    }

    const normalized = normalizeCertificateId(certificateId);
    const docKey = /^CODEX-INT-/i.test(normalized)
      ? normalized
      : certificateId.replace(/[\/\-]/g, '_');

    let resolvedDocKey = docKey;
    let certDoc = await fsRestGetDoc(runtime, 'certificates', docKey).catch(
      () => null
    );

    if (!certDoc && runtime.hasServiceAccount) {
      const qSnaps = await fsRestRunQuery(
        runtime,
        'certificates',
        [{ field: 'certificateId', value: certificateId }],
        1
      ).catch(() => []);
      if (qSnaps.length > 0) {
        resolvedDocKey = qSnaps[0].id || docKey;
        certDoc = qSnaps[0].data;
      }
    }

    if (!certDoc || certDoc.studentId !== studentId) {
      return jsonResponse(
        { error: 'Certificate does not belong to this student.' },
        403,
        corsHeaders
      );
    }

    await fsRestCommit(runtime, [
      {
        update: {
          name: `${runtime.docPrefix}/certificates/${resolvedDocKey}`,
          fields: encodeFsFields({
            downloadCount: Number(certDoc.downloadCount || 0) + 1,
          }),
        },
        updateMask: { fieldPaths: ['downloadCount'] },
        updateTransforms: [
          { fieldPath: 'lastDownloadedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
    ]);

    const bundle = await loadStudentBundle(runtime, studentId);
    return jsonResponse(bundle, 200, corsHeaders);
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Could not log certificate download.',
      corsHeaders
    );
  }
}

async function handleStudentSupport(
  studentId: string,
  body: Record<string, unknown>,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const subject =
      typeof body.subject === 'string' ? body.subject.trim().slice(0, 160) : '';
    const message =
      typeof body.message === 'string' ? body.message.trim().slice(0, 1500) : '';

    if (subject.length < 3 || message.length < 5) {
      return jsonResponse(
        { error: 'Enter a clear subject (3+ chars) and message (5+ chars).' },
        400,
        corsHeaders
      );
    }

    const { studentData } = await getStudentAndTasks(runtime, studentId);
    if (!studentData) {
      return jsonResponse({ error: 'Student profile not found.' }, 404, corsHeaders);
    }

    const ticketId = `TKT_${studentId.slice(0, 10)}_${Date.now()}`;
    const existingTickets = Array.isArray(studentData.ticketIds)
      ? studentData.ticketIds.map(String)
      : [];
    const nextTicketIds = [...existingTickets, ticketId].slice(-25);

    await fsRestCommit(runtime, [
      {
        update: {
          name: `${runtime.docPrefix}/supportTickets/${ticketId}`,
          fields: encodeFsFields({
            ticketId,
            studentId,
            studentName: String(studentData.fullName || '').slice(0, 120),
            studentEmail: String(studentData.email || '').slice(0, 160),
            subject,
            message,
            status: 'open',
            adminReply: '',
          }),
        },
        currentDocument: { exists: false },
        updateTransforms: [
          { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
      {
        update: {
          name: `${runtime.docPrefix}/internshipStudents/${studentId}`,
          fields: encodeFsFields({ ticketIds: nextTicketIds }),
        },
        updateMask: { fieldPaths: ['ticketIds'] },
        updateTransforms: [
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
    ]);

    const bundle = await loadStudentBundle(runtime, studentId);
    return jsonResponse(bundle, 201, corsHeaders);
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Failed to submit support ticket.',
      corsHeaders
    );
  }
}

async function handleStudentNameCorrectionCreate(
  studentId: string,
  body: Record<string, unknown>,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const requestedName =
      typeof body.requestedName === 'string'
        ? body.requestedName.replace(/\s+/g, ' ').trim().slice(0, 120)
        : '';
    const reason =
      typeof body.reason === 'string' ? body.reason.trim().slice(0, 600) : '';

    if (requestedName.length < 2) {
      return jsonResponse(
        { error: 'Enter a valid corrected name (at least 2 characters).' },
        400,
        corsHeaders
      );
    }
    if (reason.length < 5) {
      return jsonResponse(
        { error: 'Enter a clear reason for this name correction (at least 5 characters).' },
        400,
        corsHeaders
      );
    }

    const bundle = await loadStudentBundle(runtime, studentId);
    if (!bundle) {
      return jsonResponse({ error: 'Student profile not found.' }, 404, corsHeaders);
    }
    const studentData = bundle.student;
    if (studentData.accountStatus === 'inactive') {
      return jsonResponse(
        { error: 'Your student account is currently inactive.' },
        403,
        corsHeaders
      );
    }

    const hasPending =
      (typeof studentData.activeNameCorrectionId === 'string' &&
        studentData.activeNameCorrectionId.trim().length > 0) ||
      bundle.nameCorrections.some((r) => r.status === 'pending');
    if (hasPending) {
      return jsonResponse(
        {
          error:
            'You already have a certificate name correction request pending administrator review.',
        },
        409,
        corsHeaders
      );
    }

    const previousName = String(
      bundle.certificate?.studentName || studentData.fullName || ''
    )
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 120);

    if (!previousName) {
      return jsonResponse(
        { error: 'Current certificate name could not be determined.' },
        400,
        corsHeaders
      );
    }
    if (requestedName === previousName) {
      return jsonResponse(
        {
          error:
            'The corrected name must be different from your current certificate name.',
        },
        400,
        corsHeaders
      );
    }

    let certificateId = '';
    const candidateCertId = String(
      bundle.certificate?.certificateId ||
        studentData.completionCertId ||
        studentData.certificateId ||
        ''
    ).trim();
    if (candidateCertId) {
      const candidates = Array.from(
        new Set([
          candidateCertId,
          candidateCertId.toUpperCase().replace(/_/g, '-'),
          candidateCertId.toUpperCase().replace(/[\/\-]/g, '_'),
        ])
      ).filter((id) => /^[a-zA-Z0-9_\-]{1,64}$/.test(id));
      for (const cid of candidates) {
        const certDoc = await fsRestGetDoc(runtime, 'certificates', cid).catch(() => null);
        if (certDoc && certDoc.studentId === studentId) {
          certificateId = cid;
          break;
        }
      }
    }

    const requestId = `ncr_${randomHex(8)}`;
    const existingIds = Array.isArray(studentData.nameCorrectionIds)
      ? studentData.nameCorrectionIds.map(String)
      : [];
    const nextIds = [...existingIds, requestId].slice(-20);

    await fsRestCommit(runtime, [
      {
        update: {
          name: `${runtime.docPrefix}/certificateNameCorrections/${requestId}`,
          fields: encodeFsFields({
            requestId,
            studentId,
            studentCode: String(studentData.studentCode || 'COD-INTERN').slice(0, 32),
            studentName: previousName,
            studentEmail: String(studentData.email || '').slice(0, 160),
            internshipDomain: String(studentData.internshipDomain || '').slice(0, 100),
            certificateId,
            previousName,
            requestedName,
            reason,
            status: 'pending',
            adminNote: '',
            reviewedBy: '',
            reviewedAt: null,
          }),
        },
        currentDocument: { exists: false },
        updateTransforms: [
          { fieldPath: 'submittedAt', setToServerValue: 'REQUEST_TIME' },
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
      {
        update: {
          name: `${runtime.docPrefix}/internshipStudents/${studentId}`,
          fields: encodeFsFields({
            nameCorrectionIds: nextIds,
            activeNameCorrectionId: requestId,
          }),
        },
        updateMask: { fieldPaths: ['nameCorrectionIds', 'activeNameCorrectionId'] },
        updateTransforms: [
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
    ]);

    const updatedBundle = await loadStudentBundle(runtime, studentId);
    return jsonResponse(updatedBundle, 201, corsHeaders);
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Failed to submit certificate name correction request.',
      corsHeaders
    );
  }
}

async function handlePaymentStatus(
  studentId: string,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const { studentData } = await getStudentAndTasks(runtime, studentId);
    if (!studentData) {
      return jsonResponse({ error: 'Student profile not found.' }, 404, corsHeaders);
    }
    const unlocked = isStudentCertificateAlreadyUnlocked(studentData);
    const certificateId = String(
      studentData.completionCertId || studentData.certificateId || ''
    );
    return jsonResponse(
      {
        studentId,
        certificatePaymentStatus: unlocked
          ? 'paid'
          : String(studentData.certificatePaymentStatus || 'pending'),
        certificateUnlocked: unlocked,
        paymentStatus: String(studentData.paymentStatus || 'locked'),
        certificateStatus: String(studentData.certificateStatus || 'Locked'),
        razorpayOrderId: String(studentData.razorpayOrderId || ''),
        razorpayPaymentId: String(studentData.razorpayPaymentId || ''),
        certificateId,
      },
      200,
      corsHeaders
    );
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Unable to check payment status.',
      corsHeaders
    );
  }
}

async function handleCreatePaymentOrder(
  studentId: string,
  env: Env,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const rzp = getRazorpayCredentials(env);
    if (!rzp.configured) {
      const invalidFormat = rzp.hasKeyId && !rzp.keyIdValid;
      return jsonResponse(
        {
          code: invalidFormat ? 'RAZORPAY_INVALID_KEY_ID' : 'RAZORPAY_NOT_CONFIGURED',
          razorpayKeyIdExists: rzp.hasKeyId,
          razorpayKeySecretExists: rzp.hasKeySecret,
          razorpayKeyIdValid: Boolean(rzp.keyIdValid),
          error: invalidFormat
            ? 'Configured RAZORPAY_KEY_ID is invalid (must begin with rzp_test_ or rzp_live_). Update RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Cloudflare Worker secrets.'
            : 'Razorpay keys are not configured on the server. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Cloudflare Worker secrets.',
        },
        503,
        corsHeaders
      );
    }

    const { studentData, tasksList } = await getStudentAndTasks(runtime, studentId);
    if (!studentData) {
      return jsonResponse({ error: 'Student profile not found.' }, 404, corsHeaders);
    }
    if (studentData.accountStatus === 'inactive') {
      return jsonResponse({ error: 'Account is currently inactive.' }, 403, corsHeaders);
    }

    if (isStudentCertificateAlreadyUnlocked(studentData)) {
      const bundle = await loadStudentBundle(runtime, studentId);
      return jsonResponse(
        {
          code: 'ALREADY_PAID',
          alreadyPaid: true,
          error:
            'Certificate payment has already been completed and verified for this account.',
          certificateId: String(
            studentData.completionCertId || studentData.certificateId || ''
          ),
          ...(bundle || {}),
        },
        409,
        corsHeaders
      );
    }

    const allTasksApproved =
      tasksList.length >= 5 && tasksList.every((t) => t.status === 'approved');
    if (!allTasksApproved && studentData.internshipStatus !== 'completed') {
      return jsonResponse(
        {
          error:
            'Complete and get all 5 required internship tasks approved first before paying the certificate processing fee.',
        },
        400,
        corsHeaders
      );
    }

    if (allTasksApproved && studentData.internshipStatus !== 'completed') {
      studentData.internshipStatus = 'completed';
      await fsRestCommit(runtime, [
        {
          update: {
            name: `${runtime.docPrefix}/internshipStudents/${studentId}`,
            fields: encodeFsFields({
              internshipStatus: 'completed',
              paymentStatus: 'unlocked',
              certificateStatus: 'Unlocked',
            }),
          },
          updateMask: {
            fieldPaths: ['internshipStatus', 'paymentStatus', 'certificateStatus'],
          },
          updateTransforms: [
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
          ],
        },
      ]).catch(() => null);
    }

    const settings = await getAuthoritativeSettings(runtime);
    const amountInr = Number(settings.certificateFeeInr || 100);
    const amountPaise = Math.round(amountInr * 100);
    const uniqueReceipt =
      `${String(studentData.studentCode || studentId).slice(0, 24)}_${Date.now().toString(36)}`.slice(
        0,
        40
      );

    const created = await createRazorpayOrder({
      creds: rzp,
      amountPaise,
      receipt: uniqueReceipt,
      notes: {
        studentId,
        studentCode: String(studentData.studentCode || ''),
        internshipDomain: String(studentData.internshipDomain || ''),
      },
    });

    if (!created.ok || !created.order) {
      if (created.status === 401) {
        return jsonResponse(
          {
            code: 'RAZORPAY_AUTH_FAILED',
            error:
              'Razorpay authentication failed (HTTP 401). Verify that RAZORPAY_KEY_ID (rzp_test_... or rzp_live_...) and RAZORPAY_KEY_SECRET in Cloudflare Worker secrets belong to the same active key pair.',
          },
          503,
          corsHeaders
        );
      }
      return jsonResponse(
        {
          error: created.errorDescription
            ? `Razorpay gateway error: ${created.errorDescription}`
            : 'Razorpay gateway refused order creation. Check Razorpay API keys.',
        },
        502,
        corsHeaders
      );
    }

    await logCreatedOrder(runtime, {
      studentId,
      studentData,
      orderId: created.order.id,
      amountInr,
    });

    return jsonResponse(
      {
        orderId: created.order.id,
        amountPaise: created.order.amount,
        amountInr,
        currency: created.order.currency || 'INR',
        keyId: rzp.keyId,
      },
      200,
      corsHeaders
    );
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Unable to initialize payment order.',
      corsHeaders
    );
  }
}

async function handleVerifyPayment(
  studentId: string,
  body: Record<string, unknown>,
  env: Env,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const rzp = getRazorpayCredentials(env);
    if (!rzp.configured) {
      return jsonResponse(
        {
          code: 'RAZORPAY_NOT_CONFIGURED',
          error: 'Razorpay verification credentials are not configured on the server.',
        },
        503,
        corsHeaders
      );
    }

    const orderId =
      typeof body.razorpay_order_id === 'string'
        ? body.razorpay_order_id.trim()
        : typeof body.orderId === 'string'
        ? body.orderId.trim()
        : '';
    const paymentId =
      typeof body.razorpay_payment_id === 'string'
        ? body.razorpay_payment_id.trim()
        : typeof body.paymentId === 'string'
        ? body.paymentId.trim()
        : '';
    const signature =
      typeof body.razorpay_signature === 'string'
        ? body.razorpay_signature.trim().toLowerCase()
        : typeof body.signature === 'string'
        ? body.signature.trim().toLowerCase()
        : '';

    if (!isValidId(orderId) || !isValidId(paymentId) || !signature) {
      return jsonResponse(
        { error: 'Missing or invalid Razorpay payment verification payload.' },
        400,
        corsHeaders
      );
    }

    const settings = await getAuthoritativeSettings(runtime);
    const sigValid = await verifyRazorpaySignature(
      rzp.keySecret,
      orderId,
      paymentId,
      signature
    );

    if (!sigValid) {
      await recordFailedPayment(runtime, {
        studentId,
        orderId,
        paymentId,
        reason: 'Invalid Razorpay cryptographic signature.',
      });
      return jsonResponse(
        { error: 'Payment signature verification failed. Certificate remains locked.' },
        400,
        corsHeaders
      );
    }

    const expectedPaise = Math.round(Number(settings.certificateFeeInr || 100) * 100);

    const { studentData, tasksList } = await getStudentAndTasks(runtime, studentId);
    if (!studentData) {
      return jsonResponse({ error: 'Student profile missing.' }, 404, corsHeaders);
    }
    if (studentData.accountStatus === 'inactive') {
      return jsonResponse(
        { error: 'Account is currently inactive.' },
        403,
        corsHeaders
      );
    }

    let orderDoc: Record<string, unknown> | null = null;
    if (runtime.hasServiceAccount) {
      orderDoc = await fsRestGetDoc(runtime, 'payments', orderId).catch(
        () => null
      );
      if (orderDoc && orderDoc.studentId && orderDoc.studentId !== studentId) {
        return jsonResponse(
          { error: 'Razorpay order does not belong to this student account.' },
          403,
          corsHeaders
        );
      }
    }

    // Safe idempotent retry if this student's certificate is already verified & unlocked
    if (isStudentCertificateAlreadyUnlocked(studentData)) {
      const existingCertId = String(
        studentData.completionCertId || studentData.certificateId || ''
      );
      const ensuredLor = await ensureVerifiedLorRecord(runtime, {
        studentId,
        studentData,
        tasksList,
        displayCertId: existingCertId,
        paymentId: String(studentData.razorpayPaymentId || paymentId || ''),
      });
      const existingBundle = await loadStudentBundle(runtime, studentId);
      return jsonResponse(
        {
          verified: true,
          alreadyVerified: true,
          unlocked: true,
          certificateUnlocked: true,
          lorUnlocked: true,
          certificateId: existingCertId,
          lorCode: ensuredLor.lorCode,
          ...(existingBundle || {}),
        },
        200,
        corsHeaders
      );
    }

    const allTasksApproved =
      tasksList.length >= 5 && tasksList.every((t) => t.status === 'approved');
    if (!allTasksApproved && studentData.internshipStatus !== 'completed') {
      return jsonResponse(
        {
          error:
            'All 5 internship tasks must be approved before issuing a certificate.',
        },
        400,
        corsHeaders
      );
    }

    // Authoritative fail-closed Razorpay API confirmation (never ignore errors or timeouts)
    const paymentLookup = await fetchRazorpayPayment(rzp, paymentId);
    if (paymentLookup.networkError) {
      return jsonResponse(
        {
          verified: false,
          unlocked: false,
          retryable: true,
          error: paymentLookup.timedOut
            ? 'Razorpay payment verification timed out. Certificate remains locked; please retry verification.'
            : 'Unable to reach Razorpay verification gateway. Certificate remains locked; please retry verification.',
        },
        paymentLookup.timedOut ? 504 : 502,
        corsHeaders
      );
    }

    if (!paymentLookup.ok || !paymentLookup.payment) {
      return jsonResponse(
        {
          verified: false,
          unlocked: false,
          error:
            'Unable to verify payment status with Razorpay gateway. Certificate remains locked.',
        },
        400,
        corsHeaders
      );
    }

    const p = paymentLookup.payment;
    const validCurrency = (p.currency || 'INR').toUpperCase() === 'INR';

    if (
      (p.id && p.id !== paymentId) ||
      !validCurrency ||
      p.order_id !== orderId ||
      Number(p.amount || 0) < expectedPaise
    ) {
      return jsonResponse(
        {
          verified: false,
          unlocked: false,
          error:
            'Razorpay payment details did not match this order, payment ID, INR currency, or required ₹100 fee.',
        },
        400,
        corsHeaders
      );
    }

    // Confirm student ownership via payment notes, order doc, or Razorpay order lookup
    if (p.notes?.studentId) {
      if (p.notes.studentId !== studentId) {
        return jsonResponse(
          {
            verified: false,
            unlocked: false,
            error: 'Razorpay payment does not belong to this student account.',
          },
          403,
          corsHeaders
        );
      }
    } else if (!orderDoc || orderDoc.studentId !== studentId) {
      const orderLookup = await fetchRazorpayOrder(rzp, orderId);
      if (orderLookup.networkError) {
        return jsonResponse(
          {
            verified: false,
            unlocked: false,
            retryable: true,
            error: orderLookup.timedOut
              ? 'Razorpay order ownership check timed out. Certificate remains locked; please retry verification.'
              : 'Unable to confirm Razorpay order ownership. Certificate remains locked; please retry verification.',
          },
          orderLookup.timedOut ? 504 : 502,
          corsHeaders
        );
      }
      if (
        !orderLookup.ok ||
        !orderLookup.order ||
        orderLookup.order.notes?.studentId !== studentId
      ) {
        return jsonResponse(
          {
            verified: false,
            unlocked: false,
            error: 'Razorpay order ownership could not be confirmed for this student.',
          },
          403,
          corsHeaders
        );
      }
    }

    // Confirm payment is captured (attempt capture if authorized, reject if capture fails)
    if (p.status === 'authorized') {
      const cap = await captureRazorpayPayment(
        rzp,
        paymentId,
        p.amount || expectedPaise
      );
      if (!cap.ok || !cap.captured) {
        return jsonResponse(
          {
            verified: false,
            unlocked: false,
            retryable: Boolean(cap.networkError),
            error: cap.networkError
              ? 'Razorpay payment capture timed out or could not be reached. Certificate remains locked; please retry.'
              : 'Payment is authorized but capture did not complete. Certificate remains locked.',
          },
          cap.networkError ? (cap.timedOut ? 504 : 502) : 400,
          corsHeaders
        );
      }
    } else if (p.status !== 'captured') {
      return jsonResponse(
        {
          verified: false,
          unlocked: false,
          error:
            'Razorpay payment is not captured. Certificate remains locked until payment completes.',
        },
        400,
        corsHeaders
      );
    }

    const { displayCertId, lorCode } = await finalizeVerifiedCertificatePayment(runtime, {
      studentId,
      studentData,
      tasksList,
      orderId,
      paymentId,
      amountInr: Number(settings.certificateFeeInr || 100),
    });

    const bundle = await loadStudentBundle(runtime, studentId);
    return jsonResponse(
      {
        verified: true,
        unlocked: true,
        certificateUnlocked: true,
        lorUnlocked: true,
        certificateId: displayCertId,
        lorCode,
        ...(bundle || {}),
      },
      200,
      corsHeaders
    );
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Unable to finalize verified payment and unlock certificate.',
      corsHeaders
    );
  }
}

async function handleReconcilePayment(
  studentId: string,
  body: Record<string, unknown>,
  env: Env,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const { studentData, tasksList } = await getStudentAndTasks(runtime, studentId);
    if (!studentData) {
      return jsonResponse({ error: 'Student profile not found.' }, 404, corsHeaders);
    }

    if (isStudentCertificateAlreadyUnlocked(studentData)) {
      const existingCertId = String(
        studentData.completionCertId || studentData.certificateId || ''
      );
      const ensuredLor = await ensureVerifiedLorRecord(runtime, {
        studentId,
        studentData,
        tasksList,
        displayCertId: existingCertId,
        paymentId: String(studentData.razorpayPaymentId || ''),
      });
      const bundle = await loadStudentBundle(runtime, studentId);
      return jsonResponse(
        {
          recovered: false,
          unlocked: true,
          certificateUnlocked: true,
          lorUnlocked: true,
          alreadyPaid: true,
          certificateId: existingCertId,
          lorCode: ensuredLor.lorCode,
          ...(bundle || {}),
        },
        200,
        corsHeaders
      );
    }

    const allTasksApproved =
      tasksList.length >= 5 && tasksList.every((t) => t.status === 'approved');
    if (!allTasksApproved && studentData.internshipStatus !== 'completed') {
      return jsonResponse({ recovered: false, unlocked: false }, 200, corsHeaders);
    }

    const rzp = getRazorpayCredentials(env);
    if (!rzp.configured) {
      return jsonResponse({ recovered: false, unlocked: false }, 200, corsHeaders);
    }

    const candidateOrders = new Set<string>();
    const requestedOrder =
      typeof body.razorpay_order_id === 'string'
        ? body.razorpay_order_id.trim()
        : '';
    if (requestedOrder && isValidId(requestedOrder)) {
      candidateOrders.add(requestedOrder);
    }
    if (
      typeof studentData.razorpayOrderId === 'string' &&
      studentData.razorpayOrderId.trim()
    ) {
      candidateOrders.add(studentData.razorpayOrderId.trim());
    }

    if (runtime.hasServiceAccount) {
      const paySnaps = await fsRestRunQuery(
        runtime,
        'payments',
        [{ field: 'studentId', value: studentId }],
        10
      ).catch(() => []);
      const sorted = paySnaps
        .map((s) => s.data)
        .sort((a, b) => {
          const sa = Number((a.createdAt as { seconds?: number } | undefined)?.seconds || 0);
          const sb = Number((b.createdAt as { seconds?: number } | undefined)?.seconds || 0);
          return sb - sa;
        });
      for (const docData of sorted.slice(0, 3)) {
        if (
          typeof docData.razorpayOrderId === 'string' &&
          docData.razorpayOrderId.trim()
        ) {
          candidateOrders.add(docData.razorpayOrderId.trim());
        }
      }
    }

    if (candidateOrders.size === 0) {
      const recentOrders = await listRecentRazorpayOrders(rzp, 100).catch(() => []);
      for (const item of recentOrders) {
        if (item.id && item.notes?.studentId === studentId) {
          candidateOrders.add(item.id);
        }
      }
    }

    if (candidateOrders.size === 0) {
      return jsonResponse({ recovered: false, unlocked: false }, 200, corsHeaders);
    }

    const settings = await getAuthoritativeSettings(runtime);
    const amountInr = Number(settings.certificateFeeInr || 100);
    const expectedPaise = Math.round(amountInr * 100);

    for (const orderId of Array.from(candidateOrders).slice(0, 5)) {
      const payLookup = await fetchRazorpayOrderPayments(rzp, orderId);
      if (!payLookup.ok) continue;

      const verifiedItem = payLookup.items.find(
        (item) =>
          typeof item.id === 'string' &&
          (item.status === 'captured' || item.status === 'authorized') &&
          (item.currency || '').toUpperCase() === 'INR' &&
          Number(item.amount || 0) >= expectedPaise &&
          item.order_id === orderId &&
          (!item.notes?.studentId || item.notes.studentId === studentId)
      );
      if (!verifiedItem || !verifiedItem.id) continue;

      // Verify ownership if notes.studentId wasn't attached on the payment itself
      if (!verifiedItem.notes?.studentId && studentData.razorpayOrderId !== orderId) {
        const orderDoc = runtime.hasServiceAccount
          ? await fsRestGetDoc(runtime, 'payments', orderId).catch(() => null)
          : null;
        if (!orderDoc || orderDoc.studentId !== studentId) {
          const ordLookup = await fetchRazorpayOrder(rzp, orderId);
          if (!ordLookup.ok || ordLookup.order?.notes?.studentId !== studentId) {
            continue;
          }
        }
      }

      if (verifiedItem.status === 'authorized') {
        const cap = await captureRazorpayPayment(
          rzp,
          verifiedItem.id,
          verifiedItem.amount || expectedPaise
        );
        if (!cap.ok || !cap.captured) continue;
      }

      const { displayCertId, lorCode } = await finalizeVerifiedCertificatePayment(runtime, {
        studentId,
        studentData,
        tasksList,
        orderId,
        paymentId: verifiedItem.id,
        amountInr,
      });
      const bundle = await loadStudentBundle(runtime, studentId);
      return jsonResponse(
        {
          recovered: true,
          unlocked: true,
          certificateUnlocked: true,
          lorUnlocked: true,
          certificateId: displayCertId,
          lorCode,
          ...(bundle || {}),
        },
        200,
        corsHeaders
      );
    }

    return jsonResponse({ recovered: false, unlocked: false }, 200, corsHeaders);
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Unable to verify pending payment status.',
      corsHeaders
    );
  }
}

async function handleRazorpayWebhook(
  request: Request,
  env: Env,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const webhookSecret = cleanEnvValue(env.RAZORPAY_WEBHOOK_SECRET);
    if (!webhookSecret) {
      return jsonResponse(
        { error: 'Razorpay webhook secret is not configured on the server.' },
        503,
        corsHeaders
      );
    }

    const providedSig = (request.headers.get('x-razorpay-signature') || '')
      .trim()
      .toLowerCase();
    const rawBody = await request.text();
    if (!providedSig || !rawBody || rawBody.length > 102_400) {
      return jsonResponse(
        { error: 'Missing or invalid webhook signature or payload.' },
        400,
        corsHeaders
      );
    }

    const expectedSig = (
      await hmacSha256Hex(webhookSecret, rawBody)
    ).toLowerCase();
    if (!timingSafeEqualStr(providedSig, expectedSig)) {
      return jsonResponse({ error: 'Invalid webhook signature.' }, 401, corsHeaders);
    }

    let event: {
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
            status?: string;
            amount?: number;
            currency?: string;
            notes?: { studentId?: string };
          };
        };
        order?: {
          entity?: {
            id?: string;
            notes?: { studentId?: string };
          };
        };
      };
    };
    try {
      event = JSON.parse(rawBody);
    } catch {
      return jsonResponse({ error: 'Malformed webhook JSON payload.' }, 400, corsHeaders);
    }

    const eventName = String(event?.event || '');
    if (
      eventName !== 'payment.captured' &&
      eventName !== 'order.paid' &&
      eventName !== 'payment.authorized'
    ) {
      return jsonResponse({ received: true, ignored: true }, 200, corsHeaders);
    }

    const paymentEntity = event?.payload?.payment?.entity;
    const orderEntity = event?.payload?.order?.entity;
    const paymentId = String(paymentEntity?.id || '').trim();
    const orderId = String(paymentEntity?.order_id || orderEntity?.id || '').trim();
    if (!isValidId(paymentId) || !isValidId(orderId)) {
      return jsonResponse({ received: true, ignored: true }, 200, corsHeaders);
    }

    const rzp = getRazorpayCredentials(env);
    if (!rzp.configured) {
      return jsonResponse(
        { error: 'Razorpay credentials are not configured on the server.' },
        503,
        corsHeaders
      );
    }

    const settings = await getAuthoritativeSettings(runtime);
    const amountInr = Number(settings.certificateFeeInr || 100);
    const expectedPaise = Math.round(amountInr * 100);

    // Always verify authoritative payment state directly from Razorpay API
    const payLookup = await fetchRazorpayPayment(rzp, paymentId);
    if (!payLookup.ok || !payLookup.payment) {
      return jsonResponse(
        { error: 'Unable to confirm payment with Razorpay.' },
        502,
        corsHeaders
      );
    }

    const rzpPayData = payLookup.payment;
    if (
      (rzpPayData.status !== 'captured' && rzpPayData.status !== 'authorized') ||
      (rzpPayData.currency || '').toUpperCase() !== 'INR' ||
      rzpPayData.order_id !== orderId ||
      Number(rzpPayData.amount || 0) < expectedPaise
    ) {
      return jsonResponse({ received: true, ignored: true }, 200, corsHeaders);
    }

    let studentId = String(
      rzpPayData.notes?.studentId || orderEntity?.notes?.studentId || ''
    ).trim();

    if (!studentId && runtime.hasServiceAccount) {
      const orderDoc = await fsRestGetDoc(runtime, 'payments', orderId).catch(() => null);
      if (orderDoc && typeof orderDoc.studentId === 'string') {
        studentId = orderDoc.studentId.trim();
      }
    }

    if (!studentId) {
      const ordLookup = await fetchRazorpayOrder(rzp, orderId);
      if (ordLookup.ok && ordLookup.order?.notes?.studentId) {
        studentId = String(ordLookup.order.notes.studentId).trim();
      }
    }

    if (!isValidId(studentId)) {
      return jsonResponse({ received: true, ignored: true }, 200, corsHeaders);
    }

    if (rzpPayData.status === 'authorized') {
      const cap = await captureRazorpayPayment(
        rzp,
        paymentId,
        rzpPayData.amount || expectedPaise
      );
      if (!cap.ok || !cap.captured) {
        return jsonResponse(
          { error: 'Payment capture failed or did not settle.' },
          502,
          corsHeaders
        );
      }
    }

    const { studentData, tasksList } = await getStudentAndTasks(runtime, studentId);
    if (!studentData) {
      return jsonResponse({ received: true, ignored: true }, 200, corsHeaders);
    }

    if (isStudentCertificateAlreadyUnlocked(studentData)) {
      return jsonResponse({ received: true, alreadyUnlocked: true }, 200, corsHeaders);
    }

    const allTasksApproved =
      tasksList.length >= 5 && tasksList.every((t) => t.status === 'approved');
    if (!allTasksApproved && studentData.internshipStatus !== 'completed') {
      return jsonResponse(
        { received: true, pendingEligibility: true },
        200,
        corsHeaders
      );
    }

    const { displayCertId, lorCode } = await finalizeVerifiedCertificatePayment(
      runtime,
      {
        studentId,
        studentData,
        tasksList,
        orderId,
        paymentId,
        amountInr,
      }
    );

    return jsonResponse(
      {
        received: true,
        unlocked: true,
        certificateId: displayCertId,
        lorCode,
      },
      200,
      corsHeaders
    );
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Unable to process Razorpay webhook.',
      corsHeaders
    );
  }
}

async function handlePaymentFailed(
  studentId: string,
  body: Record<string, unknown>,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const orderId =
      typeof body.razorpay_order_id === 'string'
        ? body.razorpay_order_id.trim()
        : '';
    const reason =
      typeof body.reason === 'string'
        ? body.reason.trim().slice(0, 300)
        : 'Checkout dismissed or payment failed.';

    if (orderId && isValidId(orderId)) {
      await recordFailedPayment(runtime, { studentId, orderId, reason });
    }
    return jsonResponse({ recorded: true }, 200, corsHeaders);
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Could not record payment cancellation.',
      corsHeaders
    );
  }
}

async function handlePublicConsultationSubmit(
  body: Record<string, unknown>,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const fullName =
      typeof body.fullName === 'string'
        ? body.fullName.replace(/\s+/g, ' ').trim().slice(0, 120)
        : '';
    const email = normalizeEmail(body.email).slice(0, 160);
    const company =
      typeof body.company === 'string'
        ? body.company.replace(/\s+/g, ' ').trim().slice(0, 160)
        : '';
    const details =
      typeof body.details === 'string' ? body.details.trim().slice(0, 2000) : '';
    const sourcePage =
      typeof body.sourcePage === 'string' && body.sourcePage.trim()
        ? body.sourcePage.trim().slice(0, 80)
        : 'website_form';
    const rawId =
      typeof body.requestId === 'string' ? body.requestId.trim() : '';
    const requestId =
      rawId && /^[a-zA-Z0-9_\-]{6,128}$/.test(rawId)
        ? rawId
        : `CON-${Date.now()}-${randomHex(3).toUpperCase()}`;

    if (fullName.length < 2) {
      return jsonResponse(
        { error: 'Please enter your full name (at least 2 characters).' },
        400,
        corsHeaders
      );
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse(
        { error: 'Please enter a valid email address.' },
        400,
        corsHeaders
      );
    }
    if (details.length > 0 && details.length < 3) {
      return jsonResponse(
        { error: 'Please enter valid project or inquiry details.' },
        400,
        corsHeaders
      );
    }

    await fsRestCommit(runtime, [
      {
        update: {
          name: `${runtime.docPrefix}/consultation_requests/${requestId}`,
          fields: encodeFsFields({
            requestId,
            fullName,
            email,
            company,
            details,
            sourcePage,
            status: 'NEW',
            adminNotes: '',
            reviewedBy: '',
          }),
        },
        currentDocument: { exists: false },
        updateTransforms: [
          { fieldPath: 'submittedAt', setToServerValue: 'REQUEST_TIME' },
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
    ]);

    return jsonResponse({ ok: true, requestId, status: 'NEW' }, 201, corsHeaders);
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Unable to save consultation request to Firestore.',
      corsHeaders
    );
  }
}

export async function handleAdminListConsultations(
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const rows = await fsRestRunQuery(
      runtime,
      'consultation_requests',
      [],
      300,
      [{ field: 'submittedAt', direction: 'DESCENDING' }]
    );
    return jsonResponse(
      { requests: rows.map((r) => r.data), persistenceMode: 'firestore' },
      200,
      corsHeaders
    );
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Could not load consultation requests.',
      corsHeaders
    );
  }
}

export async function handleAdminUpdateConsultation(
  requestId: string,
  adminEmail: string,
  body: Record<string, unknown>,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const cleanId = requestId.trim();
    const status = body.status;
    const adminNotes =
      typeof body.adminNotes === 'string' ? body.adminNotes.trim().slice(0, 1500) : '';

    if (!cleanId || !isValidId(cleanId)) {
      return jsonResponse({ error: 'Valid request ID is required.' }, 400, corsHeaders);
    }
    if (status !== 'NEW' && status !== 'IN_PROGRESS' && status !== 'COMPLETED') {
      return jsonResponse(
        { error: 'Status must be NEW, IN_PROGRESS, or COMPLETED.' },
        400,
        corsHeaders
      );
    }

    const existing = await fsRestGetDoc(runtime, 'consultation_requests', cleanId);
    if (!existing) {
      return jsonResponse(
        { error: 'Consultation request not found.' },
        404,
        corsHeaders
      );
    }

    const logId = `log_${Date.now()}_${randomHex(3)}`;
    await fsRestCommit(runtime, [
      {
        update: {
          name: `${runtime.docPrefix}/consultation_requests/${cleanId}`,
          fields: encodeFsFields({
            status,
            adminNotes,
            reviewedBy: adminEmail.toLowerCase(),
          }),
        },
        updateMask: { fieldPaths: ['status', 'adminNotes', 'reviewedBy'] },
        updateTransforms: [
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
      {
        update: {
          name: `${runtime.docPrefix}/adminActivityLogs/${logId}`,
          fields: encodeFsFields({
            logId,
            adminEmail: adminEmail.toLowerCase(),
            action: 'UPDATE_CONSULTATION',
            targetType: 'consultation',
            targetId: cleanId,
            details: `Set consultation status to ${status}${adminNotes ? ' | Notes updated' : ''}`,
          }),
        },
        currentDocument: { exists: false },
        updateTransforms: [
          { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
    ]);

    return jsonResponse({ ok: true, status, persistenceMode: 'firestore' }, 200, corsHeaders);
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Could not update consultation request.',
      corsHeaders
    );
  }
}

export async function handleAdminDeleteConsultation(
  requestId: string,
  adminEmail: string,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const cleanId = requestId.trim();
    if (!cleanId || !isValidId(cleanId)) {
      return jsonResponse({ error: 'Valid request ID is required.' }, 400, corsHeaders);
    }
    const existing = await fsRestGetDoc(runtime, 'consultation_requests', cleanId);
    if (!existing) {
      return jsonResponse(
        { error: 'Consultation request not found.' },
        404,
        corsHeaders
      );
    }

    const logId = `log_${Date.now()}_${randomHex(3)}`;
    await fsRestCommit(runtime, [
      {
        delete: `${runtime.docPrefix}/consultation_requests/${cleanId}`,
      },
      {
        update: {
          name: `${runtime.docPrefix}/adminActivityLogs/${logId}`,
          fields: encodeFsFields({
            logId,
            adminEmail: adminEmail.toLowerCase(),
            action: 'DELETE_CONSULTATION',
            targetType: 'consultation',
            targetId: cleanId,
            details: `Deleted consultation inquiry ${cleanId}`,
          }),
        },
        currentDocument: { exists: false },
        updateTransforms: [
          { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
    ]);

    return jsonResponse({ ok: true, deletedId: cleanId, persistenceMode: 'firestore' }, 200, corsHeaders);
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Could not delete consultation request.',
      corsHeaders
    );
  }
}

export async function handleAdminListNameCorrections(
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const rows = await fsRestRunQuery(
      runtime,
      'certificateNameCorrections',
      [],
      300,
      [{ field: 'submittedAt', direction: 'DESCENDING' }]
    );
    return jsonResponse(
      { requests: rows.map((r) => r.data), persistenceMode: 'firestore' },
      200,
      corsHeaders
    );
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Could not load certificate name correction requests.',
      corsHeaders
    );
  }
}

export async function handleAdminReviewNameCorrection(
  requestId: string,
  adminEmail: string,
  body: Record<string, unknown>,
  runtime: FirebaseRuntime,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const cleanId = requestId.trim();
    const decision = body.decision;
    const adminNote =
      typeof body.adminNote === 'string' ? body.adminNote.trim().slice(0, 600) : '';

    if (!cleanId || !isValidId(cleanId)) {
      return jsonResponse({ error: 'Valid request ID is required.' }, 400, corsHeaders);
    }
    if (decision !== 'approved' && decision !== 'rejected') {
      return jsonResponse(
        { error: 'Decision must be "approved" or "rejected".' },
        400,
        corsHeaders
      );
    }
    if (decision === 'rejected' && adminNote.length < 3) {
      return jsonResponse(
        {
          error:
            'Please provide an explanation note before rejecting this correction request.',
        },
        400,
        corsHeaders
      );
    }

    const reqData = await fsRestGetDoc(runtime, 'certificateNameCorrections', cleanId);
    if (!reqData) {
      return jsonResponse({ error: 'Correction request not found.' }, 404, corsHeaders);
    }
    if (reqData.status !== 'pending') {
      return jsonResponse(
        { error: `Request already marked as ${String(reqData.status)}.` },
        409,
        corsHeaders
      );
    }

    const lowerAdminEmail = adminEmail.toLowerCase();
    const studentId = String(reqData.studentId || '');
    const requestedName = String(reqData.requestedName || '');
    const previousName = String(reqData.previousName || '');
    const targetCertId = String(reqData.certificateId || '').trim();
    const resolvedNote =
      adminNote ||
      (decision === 'approved'
        ? 'Approved and applied to verified certificate record.'
        : '');

    const writes: Array<Record<string, unknown>> = [
      {
        update: {
          name: `${runtime.docPrefix}/certificateNameCorrections/${cleanId}`,
          fields: encodeFsFields({
            status: decision,
            adminNote: resolvedNote,
            reviewedBy: lowerAdminEmail,
          }),
        },
        updateMask: { fieldPaths: ['status', 'adminNote', 'reviewedBy'] },
        updateTransforms: [
          { fieldPath: 'reviewedAt', setToServerValue: 'REQUEST_TIME' },
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
    ];

    if (studentId) {
      writes.push({
        update: {
          name: `${runtime.docPrefix}/internshipStudents/${studentId}`,
          fields: encodeFsFields({
            ...(decision === 'approved' ? { fullName: requestedName } : {}),
            activeNameCorrectionId: '',
          }),
        },
        updateMask: {
          fieldPaths:
            decision === 'approved'
              ? ['fullName', 'activeNameCorrectionId']
              : ['activeNameCorrectionId'],
        },
        updateTransforms: [
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      });
    }

    if (decision === 'approved') {
      if (targetCertId) {
        const certData = await fsRestGetDoc(runtime, 'certificates', targetCertId);
        if (certData) {
          const prevHistory = Array.isArray(certData.nameHistory)
            ? certData.nameHistory
            : [];
          const nextHistory = [
            ...prevHistory,
            {
              previousName,
              updatedName: requestedName,
              correctedAt: new Date().toISOString(),
              correctedBy: lowerAdminEmail,
              requestId: cleanId,
            },
          ].slice(-20);
          writes.push({
            update: {
              name: `${runtime.docPrefix}/certificates/${targetCertId}`,
              fields: encodeFsFields({
                studentName: requestedName,
                reissueCount: Number(certData.reissueCount || 0) + 1,
                nameHistory: nextHistory,
              }),
            },
            updateMask: {
              fieldPaths: ['studentName', 'reissueCount', 'nameHistory'],
            },
            updateTransforms: [
              { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
            ],
          });
        }
      }

      if (studentId) {
        const lorData = await fsRestGetDoc(runtime, 'recommendationLetters', studentId);
        if (lorData) {
          writes.push({
            update: {
              name: `${runtime.docPrefix}/recommendationLetters/${studentId}`,
              fields: encodeFsFields({ studentName: requestedName }),
            },
            updateMask: { fieldPaths: ['studentName'] },
            updateTransforms: [
              { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
            ],
          });
        }
      }
    }

    const logId = `log_${Date.now()}_${randomHex(3)}`;
    writes.push({
      update: {
        name: `${runtime.docPrefix}/adminActivityLogs/${logId}`,
        fields: encodeFsFields({
          logId,
          adminEmail: lowerAdminEmail,
          action:
            decision === 'approved'
              ? 'APPROVE_NAME_CORRECTION'
              : 'REJECT_NAME_CORRECTION',
          targetType: decision === 'approved' ? 'certificate' : 'name_correction',
          targetId: targetCertId || cleanId,
          details:
            decision === 'approved'
              ? `Approved name change "${previousName}" -> "${requestedName}" (${cleanId})`
              : `Rejected name change "${previousName}" -> "${requestedName}" (${resolvedNote})`,
        }),
      },
      currentDocument: { exists: false },
      updateTransforms: [
        { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
      ],
    });

    await fsRestCommit(runtime, writes);
    return jsonResponse({ ok: true, status: decision, persistenceMode: 'firestore' }, 200, corsHeaders);
  } catch (err) {
    return respondFirestoreError(
      runtime,
      err,
      'Could not review certificate name correction request.',
      corsHeaders
    );
  }
}

// ---------------------------------------------------------------------------
// Main Worker Fetch Dispatcher
// ---------------------------------------------------------------------------

export default {
  async fetch(
    request: Request,
    env: Env,
    _ctx: ExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const reqMethod = request.method.toUpperCase();

    // Canonical HTTPS + non-www redirect strictly on the production domain
    const hostname = url.hostname.toLowerCase();
    const protoHeader = (request.headers.get('x-forwarded-proto') || '').toLowerCase();
    const isHttp = url.protocol === 'http:' || protoHeader === 'http';
    if (
      hostname === 'www.codexskillsandtechnologies.in' ||
      (hostname === 'codexskillsandtechnologies.in' && isHttp)
    ) {
      const canonical = new URL(request.url);
      canonical.protocol = 'https:';
      canonical.hostname = 'codexskillsandtechnologies.in';
      return Response.redirect(canonical.toString(), 301);
    }

    // Machine-readable SEO & AI discovery endpoints (handled before any SPA fallback)
    if (reqMethod === 'GET' || reqMethod === 'HEAD') {
      if (pathname === '/sitemap.xml') {
        const xml = buildSitemapXml();
        return new Response(reqMethod === 'HEAD' ? null : xml, {
          status: 200,
          headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=3600',
          },
        });
      }

      if (pathname === '/robots.txt') {
        const txt = buildRobotsTxt();
        return new Response(reqMethod === 'HEAD' ? null : txt, {
          status: 200,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'public, max-age=3600',
          },
        });
      }

      if (pathname === '/llms.txt') {
        const txt = buildLlmsTxt();
        return new Response(reqMethod === 'HEAD' ? null : txt, {
          status: 200,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'public, max-age=3600',
          },
        });
      }

      if (pathname === '/llms-full.txt') {
        const txt = buildLlmsFullTxt();
        return new Response(reqMethod === 'HEAD' ? null : txt, {
          status: 200,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'public, max-age=3600',
          },
        });
      }
    }

    // Handle non-/api/* routes via Static Assets + edge SEO head injection & real HTTP 404s
    if (pathname !== '/api' && !pathname.startsWith('/api/')) {
      if (isStaticNonHtmlAssetPath(pathname)) {
        return env.ASSETS.fetch(request);
      }

      if (pathname === '/admin' || pathname === '/admin/' || pathname === '/admin.html') {
        const adminRes = await env.ASSETS.fetch(
          new Request(new URL('/admin.html', request.url), {
            method: reqMethod === 'HEAD' ? 'HEAD' : 'GET',
          })
        );
        const headers = new Headers(adminRes.headers);
        headers.set('X-Robots-Tag', 'noindex, nofollow');
        return new Response(reqMethod === 'HEAD' ? null : adminRes.body, {
          status: adminRes.status,
          headers,
        });
      }

      if (reqMethod === 'GET' || reqMethod === 'HEAD') {
        const redirectTarget = resolveCanonicalRedirectPath(pathname);
        if (redirectTarget && redirectTarget !== pathname) {
          const targetUrl = new URL(redirectTarget + url.search, url.origin);
          return Response.redirect(targetUrl.toString(), 301);
        }

        if (isPrivateNoIndexPathname(pathname)) {
          const assetRes = await env.ASSETS.fetch(
            new Request(new URL('/index.html', request.url), { method: 'GET' })
          );
          if (!assetRes.ok) {
            return assetRes;
          }
          const rawHtml = await assetRes.text();
          return new Response(reqMethod === 'HEAD' ? null : rawHtml, {
            status: 200,
            headers: {
              'Content-Type': 'text/html; charset=utf-8',
              'Cache-Control': 'no-store',
              'X-Robots-Tag': 'noindex, nofollow',
            },
          });
        }

        const resolved = resolvePublicRoute(pathname, url.search);
        const assetRes = await env.ASSETS.fetch(
          new Request(new URL('/index.html', request.url), { method: 'GET' })
        );
        if (!assetRes.ok) {
          return assetRes;
        }
        const rawHtml = await assetRes.text();
        const enhancedHtml = injectPageSeoIntoHtml(rawHtml, resolved.key, resolved.trackSlug);
        const status = resolved.key === 'not-found' ? 404 : 200;
        const headers = new Headers({
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control':
            status === 404 ? 'no-store' : 'public, max-age=0, must-revalidate',
        });
        if (status === 404) {
          headers.set('X-Robots-Tag', 'noindex, follow');
        }
        return new Response(reqMethod === 'HEAD' ? null : enhancedHtml, {
          status,
          headers,
        });
      }

      return env.ASSETS.fetch(request);
    }

    const corsHeaders = buildCorsHeaders(request, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    try {
      const cleanPath =
        pathname.length > 1 && pathname.endsWith('/')
          ? pathname.slice(0, -1)
          : pathname;
      const method = request.method.toUpperCase();
      const runtime = resolveFirebaseRuntime(env);

      // -------------------------
      // Public GET Endpoints
      // -------------------------
      if (method === 'GET' && cleanPath === '/api/health') {
        return handleHealth(env, runtime, corsHeaders);
      }

      if (method === 'GET' && cleanPath === '/api/config/public') {
        return handlePublicConfig(env, runtime, corsHeaders);
      }

      if (method === 'GET' && cleanPath === '/api/settings/public') {
        return handlePublicSettings(runtime, corsHeaders);
      }

      if (method === 'GET' && cleanPath === '/api/public/live-registrations') {
        return handlePublicLiveRegistrations(runtime, corsHeaders);
      }

      if (method === 'GET' && cleanPath === '/api/public/rewards-popup') {
        return handlePublicRewardsPopup(runtime, corsHeaders);
      }

      if (method === 'GET' && cleanPath === '/api/public/access-policy') {
        return handlePublicAccessPolicy(env, runtime, corsHeaders);
      }

      if (
        method === 'GET' &&
        (cleanPath === '/api/certificates/verify' ||
          cleanPath === '/api/certificate/verify' ||
          cleanPath.startsWith('/api/certificates/verify/') ||
          cleanPath.startsWith('/api/certificate/verify/'))
      ) {
        let suffixId = '';
        if (cleanPath.startsWith('/api/certificates/verify/')) {
          suffixId = cleanPath.slice('/api/certificates/verify/'.length);
        } else if (cleanPath.startsWith('/api/certificate/verify/')) {
          suffixId = cleanPath.slice('/api/certificate/verify/'.length);
        }
        return handleCertificateVerify(request, url, suffixId, env, runtime, corsHeaders);
      }

      // -------------------------
      // Admin Session & Settings Endpoints
      // -------------------------
      if (method === 'GET' && cleanPath === '/api/admin/session-check') {
        const adminCheck = await requireFirebaseAdmin(
          request,
          runtime,
          corsHeaders
        );
        if (!adminCheck.ok) return adminCheck.response;
        return jsonResponse(
          {
            authorized: true,
            uid: adminCheck.decoded.uid,
            email: adminCheck.decoded.email,
            emailVerified: adminCheck.decoded.emailVerified,
          },
          200,
          corsHeaders
        );
      }

      if (
        method === 'GET' &&
        cleanPath === '/api/admin/live-notifications-settings'
      ) {
        const adminCheck = await requireFirebaseAdmin(
          request,
          runtime,
          corsHeaders
        );
        if (!adminCheck.ok) return adminCheck.response;
        return handleAdminGetLiveNotificationSettings(runtime, corsHeaders);
      }

      if (method === 'GET' && cleanPath === '/api/admin/rewards-popup-settings') {
        const adminCheck = await requireFirebaseAdmin(
          request,
          runtime,
          corsHeaders
        );
        if (!adminCheck.ok) return adminCheck.response;
        return handleAdminGetRewardsPopupSettings(runtime, corsHeaders);
      }

      if (method === 'GET' && cleanPath === '/api/admin/access-control') {
        const adminCheck = await requireFirebaseAdmin(
          request,
          runtime,
          corsHeaders
        );
        if (!adminCheck.ok) return adminCheck.response;
        return handleAdminGetAccessControl(env, runtime, corsHeaders);
      }

      if (method === 'GET' && cleanPath === '/api/admin/consultations') {
        const adminCheck = await requireFirebaseAdmin(
          request,
          runtime,
          corsHeaders
        );
        if (!adminCheck.ok) return adminCheck.response;
        return handleAdminListConsultations(runtime, corsHeaders);
      }

      if (method === 'GET' && cleanPath === '/api/admin/name-corrections') {
        const adminCheck = await requireFirebaseAdmin(
          request,
          runtime,
          corsHeaders
        );
        if (!adminCheck.ok) return adminCheck.response;
        return handleAdminListNameCorrections(runtime, corsHeaders);
      }

      // -------------------------
      // Authenticated GET Endpoints
      // -------------------------
      if (method === 'GET' && cleanPath === '/api/student/session/restore') {
        return handleStudentSessionRestore(request, env, runtime, corsHeaders);
      }

      if (method === 'GET' && cleanPath === '/api/student/me') {
        const authCheck = await requireStudentAuth(
          request,
          null,
          env,
          corsHeaders
        );
        if (!authCheck.ok) return authCheck.response;
        return handleStudentMe(authCheck.auth.studentId, runtime, corsHeaders);
      }

      if (
        method === 'GET' &&
        cleanPath === '/api/student/certificate-name-corrections'
      ) {
        const authCheck = await requireStudentAuth(
          request,
          null,
          env,
          corsHeaders
        );
        if (!authCheck.ok) return authCheck.response;
        const bundle = await loadStudentBundle(runtime, authCheck.auth.studentId);
        if (!bundle) {
          return jsonResponse({ error: 'Student not found.' }, 404, corsHeaders);
        }
        return jsonResponse(
          { requests: bundle.nameCorrections },
          200,
          corsHeaders
        );
      }

      if (
        method === 'GET' &&
        (cleanPath === '/api/payments/status' ||
          cleanPath === '/api/payment/status')
      ) {
        const authCheck = await requireStudentAuth(
          request,
          null,
          env,
          corsHeaders
        );
        if (!authCheck.ok) return authCheck.response;
        return handlePaymentStatus(
          authCheck.auth.studentId,
          runtime,
          corsHeaders
        );
      }

      // -------------------------
      // POST Endpoints
      // -------------------------
      if (method === 'POST') {
        if (
          cleanPath === '/api/payments/webhook' ||
          cleanPath === '/api/payment/webhook'
        ) {
          return handleRazorpayWebhook(request, env, runtime, corsHeaders);
        }

        const parsed = await parseJsonBody(request);
        if (!parsed.ok) {
          return jsonResponse(
            { error: parsed.error },
            parsed.status,
            corsHeaders
          );
        }
        const body = parsed.data;

        if (cleanPath === '/api/student/register') {
          return handleStudentRegister(request, body, env, runtime, corsHeaders);
        }

        if (cleanPath === '/api/student/login') {
          return handleStudentLogin(request, body, env, runtime, corsHeaders);
        }

        if (cleanPath === '/api/student/session/refresh') {
          return handleStudentSessionRefresh(
            request,
            body,
            env,
            runtime,
            corsHeaders
          );
        }

        if (cleanPath === '/api/student/logout') {
          return handleStudentLogout(request, env, corsHeaders);
        }

        // Student-authenticated POST routes
        if (cleanPath === '/api/student/profile') {
          const authCheck = await requireStudentAuth(
            request,
            body,
            env,
            corsHeaders
          );
          if (!authCheck.ok) return authCheck.response;
          return handleStudentProfile(
            authCheck.auth.studentId,
            body,
            runtime,
            corsHeaders
          );
        }

        if (cleanPath === '/api/student/certificate-preference') {
          const authCheck = await requireStudentAuth(
            request,
            body,
            env,
            corsHeaders
          );
          if (!authCheck.ok) return authCheck.response;
          return handleCertificatePreference(
            authCheck.auth.studentId,
            body,
            runtime,
            corsHeaders
          );
        }

        if (cleanPath === '/api/student/tasks/submit') {
          const authCheck = await requireStudentAuth(
            request,
            body,
            env,
            corsHeaders
          );
          if (!authCheck.ok) return authCheck.response;
          return handleTaskSubmit(
            authCheck.auth.studentId,
            body,
            runtime,
            corsHeaders
          );
        }

        if (cleanPath === '/api/student/tasks/verify-approve') {
          const authCheck = await requireStudentAuth(
            request,
            body,
            env,
            corsHeaders
          );
          if (!authCheck.ok) return authCheck.response;
          return handleTaskVerifyApprove(
            authCheck.auth.studentId,
            body,
            runtime,
            corsHeaders
          );
        }

        if (cleanPath === '/api/student/certificates/record-download') {
          const authCheck = await requireStudentAuth(
            request,
            body,
            env,
            corsHeaders
          );
          if (!authCheck.ok) return authCheck.response;
          return handleRecordCertificateDownload(
            authCheck.auth.studentId,
            body,
            runtime,
            corsHeaders
          );
        }

        if (cleanPath === '/api/student/support') {
          const authCheck = await requireStudentAuth(
            request,
            body,
            env,
            corsHeaders
          );
          if (!authCheck.ok) return authCheck.response;
          return handleStudentSupport(
            authCheck.auth.studentId,
            body,
            runtime,
            corsHeaders
          );
        }

        if (cleanPath === '/api/student/certificate-name-corrections') {
          const authCheck = await requireStudentAuth(
            request,
            body,
            env,
            corsHeaders
          );
          if (!authCheck.ok) return authCheck.response;
          return handleStudentNameCorrectionCreate(
            authCheck.auth.studentId,
            body,
            runtime,
            corsHeaders
          );
        }

        if (
          cleanPath === '/api/payments/create-order' ||
          cleanPath === '/api/payments/create-certificate-order' ||
          cleanPath === '/api/payment/create-order'
        ) {
          const authCheck = await requireStudentAuth(
            request,
            body,
            env,
            corsHeaders
          );
          if (!authCheck.ok) return authCheck.response;
          return handleCreatePaymentOrder(
            authCheck.auth.studentId,
            env,
            runtime,
            corsHeaders
          );
        }

        if (
          cleanPath === '/api/payments/verify' ||
          cleanPath === '/api/payments/verify-certificate-payment' ||
          cleanPath === '/api/payment/verify'
        ) {
          const authCheck = await requireStudentAuth(
            request,
            body,
            env,
            corsHeaders
          );
          if (!authCheck.ok) return authCheck.response;
          return handleVerifyPayment(
            authCheck.auth.studentId,
            body,
            env,
            runtime,
            corsHeaders
          );
        }

        if (
          cleanPath === '/api/payments/reconcile' ||
          cleanPath === '/api/payment/reconcile'
        ) {
          const authCheck = await requireStudentAuth(
            request,
            body,
            env,
            corsHeaders
          );
          if (!authCheck.ok) return authCheck.response;
          return handleReconcilePayment(
            authCheck.auth.studentId,
            body,
            env,
            runtime,
            corsHeaders
          );
        }

        if (
          cleanPath === '/api/payments/failed' ||
          cleanPath === '/api/payment/failed'
        ) {
          const authCheck = await requireStudentAuth(
            request,
            body,
            env,
            corsHeaders
          );
          if (!authCheck.ok) return authCheck.response;
          return handlePaymentFailed(
            authCheck.auth.studentId,
            body,
            runtime,
            corsHeaders
          );
        }

        if (cleanPath === '/api/admin/live-notifications-settings') {
          const adminCheck = await requireFirebaseAdmin(
            request,
            runtime,
            corsHeaders
          );
          if (!adminCheck.ok) return adminCheck.response;
          return handleAdminSaveLiveNotificationSettings(
            adminCheck.decoded.email,
            body,
            runtime,
            corsHeaders
          );
        }

        if (cleanPath === '/api/public/consultation') {
          return handlePublicConsultationSubmit(body, runtime, corsHeaders);
        }

        if (cleanPath === '/api/admin/rewards-popup-settings') {
          const adminCheck = await requireFirebaseAdmin(
            request,
            runtime,
            corsHeaders
          );
          if (!adminCheck.ok) return adminCheck.response;
          return handleAdminSaveRewardsPopupSettings(
            adminCheck.decoded.email,
            body,
            runtime,
            corsHeaders
          );
        }

        if (cleanPath === '/api/admin/access-control') {
          const adminCheck = await requireFirebaseAdmin(
            request,
            runtime,
            corsHeaders
          );
          if (!adminCheck.ok) return adminCheck.response;
          return handleAdminSaveAccessControl(
            adminCheck.decoded.email,
            body,
            runtime,
            corsHeaders
          );
        }

        if (
          cleanPath.startsWith('/api/admin/consultations/') &&
          cleanPath.endsWith('/update')
        ) {
          const adminCheck = await requireFirebaseAdmin(
            request,
            runtime,
            corsHeaders
          );
          if (!adminCheck.ok) return adminCheck.response;
          const reqId = cleanPath
            .slice('/api/admin/consultations/'.length, -'/update'.length)
            .replace(/^\/+|\/+$/g, '');
          return handleAdminUpdateConsultation(
            reqId,
            adminCheck.decoded.email,
            body,
            runtime,
            corsHeaders
          );
        }

        if (
          cleanPath.startsWith('/api/admin/name-corrections/') &&
          cleanPath.endsWith('/review')
        ) {
          const adminCheck = await requireFirebaseAdmin(
            request,
            runtime,
            corsHeaders
          );
          if (!adminCheck.ok) return adminCheck.response;
          const reqId = cleanPath
            .slice('/api/admin/name-corrections/'.length, -'/review'.length)
            .replace(/^\/+|\/+$/g, '');
          return handleAdminReviewNameCorrection(
            reqId,
            adminCheck.decoded.email,
            body,
            runtime,
            corsHeaders
          );
        }
      }

      if (
        method === 'DELETE' &&
        cleanPath.startsWith('/api/admin/consultations/')
      ) {
        const adminCheck = await requireFirebaseAdmin(
          request,
          runtime,
          corsHeaders
        );
        if (!adminCheck.ok) return adminCheck.response;
        const reqId = cleanPath
          .slice('/api/admin/consultations/'.length)
          .replace(/^\/+|\/+$/g, '');
        return handleAdminDeleteConsultation(
          reqId,
          adminCheck.decoded.email,
          runtime,
          corsHeaders
        );
      }

      // Strict JSON 404 catch-all for unhandled /api/* paths
      return jsonResponse(
        {
          ok: false,
          error: `API route ${method} ${pathname}${url.search} not found.`,
        },
        404,
        corsHeaders
      );
    } catch (err) {
      if (err instanceof FirestoreError && err.isPermissionDenied) {
        return jsonResponse(
          {
            code: 'FIRESTORE_IAM_REQUIRED',
            error:
              'Server-side Firestore access requires valid Firebase Admin service account credentials.',
          },
          503,
          corsHeaders
        );
      }
      return jsonResponse(
        { error: 'An unexpected server error occurred. Please try again.' },
        500,
        corsHeaders
      );
    }
  },
};
