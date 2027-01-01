import type { Env, StudentTokenPayload, VerifiedFirebaseToken } from './types';
import { CODEX_ENTERPRISE } from '../src/data/curriculum';

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

// Lazy in-isolate fallback secret used only if CODEX_SESSION_SECRET is omitted in dev.
// Initialized inside request execution rather than module startup per Cloudflare Workers rules.
let isolateFallbackSecret = '';

export function cleanEnvValue(val: unknown): string {
  if (typeof val !== 'string') return '';
  let trimmed = val.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    trimmed = trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function normalizePrivateKey(rawKey: string): string {
  let key = cleanEnvValue(rawKey);
  if (key.includes('\\n')) {
    key = key.replace(/\\n/g, '\n');
  }
  return key;
}

export function utf8ToBytes(str: string): Uint8Array<ArrayBuffer> {
  return new Uint8Array(textEncoder.encode(str));
}

export function bytesToUtf8(bytes: Uint8Array): string {
  return textDecoder.decode(bytes);
}

export function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function utf8ToBase64(str: string): string {
  return bytesToBase64(utf8ToBytes(str));
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  return bytesToBase64(bytes)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

export function utf8ToBase64Url(str: string): string {
  return bytesToBase64Url(utf8ToBytes(str));
}

export function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const normalized = b64.replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '');
  const pad = normalized.length % 4;
  const padded = pad ? normalized + '='.repeat(4 - pad) : normalized;
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

export async function sha256Bytes(input: string): Promise<Uint8Array> {
  const digest = await crypto.subtle.digest('SHA-256', utf8ToBytes(input));
  return new Uint8Array(digest);
}

export async function sha256Hex(input: string): Promise<string> {
  return bytesToHex(await sha256Bytes(input));
}

export function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  return timingSafeEqualBytes(utf8ToBytes(a), utf8ToBytes(b));
}

export async function hmacSha256Bytes(
  secret: string,
  message: string
): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    'raw',
    utf8ToBytes(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, utf8ToBytes(message));
  return new Uint8Array(sig);
}

export async function hmacSha256Hex(
  secret: string,
  message: string
): Promise<string> {
  return bytesToHex(await hmacSha256Bytes(secret, message));
}

export async function hmacSha256Base64Url(
  secret: string,
  message: string
): Promise<string> {
  return bytesToBase64Url(await hmacSha256Bytes(secret, message));
}

export async function getSessionSecret(env: Env): Promise<string> {
  const configured = cleanEnvValue(env.CODEX_SESSION_SECRET);
  if (configured) return configured;
  const entropySource = [
    cleanEnvValue(env.FIREBASE_PRIVATE_KEY),
    cleanEnvValue(env.FIREBASE_SERVICE_ACCOUNT_JSON),
    cleanEnvValue(env.RAZORPAY_KEY_SECRET),
  ]
    .filter(Boolean)
    .join('|');
  if (entropySource) {
    return hmacSha256Hex(entropySource, 'codex-student-session-v1');
  }
  if (!isolateFallbackSecret) {
    isolateFallbackSecret = randomHex(32);
  }
  return isolateFallbackSecret;
}

export const STUDENT_ACCESS_TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
export const STUDENT_REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export async function signStudentToken(
  studentId: string,
  email: string,
  env: Env
): Promise<string> {
  const now = Date.now();
  const payload: StudentTokenPayload = {
    studentId,
    email: email.toLowerCase(),
    typ: 'access',
    iat: now,
    exp: now + STUDENT_ACCESS_TOKEN_TTL_MS,
  };
  const encoded = utf8ToBase64Url(JSON.stringify(payload));
  const sig = await hmacSha256Base64Url(await getSessionSecret(env), encoded);
  return `${encoded}.${sig}`;
}

export async function signStudentRefreshToken(
  studentId: string,
  email: string,
  env: Env,
  remember = true
): Promise<string> {
  const now = Date.now();
  const ttlMs = remember ? STUDENT_REFRESH_TOKEN_TTL_MS : STUDENT_ACCESS_TOKEN_TTL_MS;
  const payload: StudentTokenPayload = {
    studentId,
    email: email.toLowerCase(),
    typ: 'refresh',
    remember,
    iat: now,
    exp: now + ttlMs,
  };
  const encoded = utf8ToBase64Url(JSON.stringify(payload));
  const sig = await hmacSha256Base64Url(await getSessionSecret(env), encoded);
  return `${encoded}.${sig}`;
}

export async function verifyStudentToken(
  token: string,
  env: Env,
  expectedTyp: 'access' | 'refresh' = 'access'
): Promise<StudentTokenPayload | null> {
  const clean = token.trim();
  if (!clean || clean.startsWith('codex_fs.')) return null;

  const parts = clean.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = await hmacSha256Base64Url(
    await getSessionSecret(env),
    encoded
  );
  if (!timingSafeEqualStr(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(
      bytesToUtf8(base64ToBytes(encoded))
    ) as StudentTokenPayload;
    const now = Date.now();
    if (
      !parsed ||
      typeof parsed.studentId !== 'string' ||
      !/^[a-zA-Z0-9_-]{4,128}$/.test(parsed.studentId) ||
      typeof parsed.email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parsed.email) ||
      typeof parsed.exp !== 'number' ||
      !Number.isFinite(parsed.exp) ||
      parsed.exp <= now ||
      (parsed.iat !== undefined &&
        (typeof parsed.iat !== 'number' ||
          !Number.isFinite(parsed.iat) ||
          parsed.iat > now + 60_000))
    ) {
      return null;
    }

    if (expectedTyp === 'refresh') {
      if (parsed.typ !== 'refresh') return null;
    } else {
      if (parsed.typ !== undefined && parsed.typ !== 'access') {
        return null;
      }
      if (
        parsed.typ === undefined &&
        parsed.exp - now > STUDENT_ACCESS_TOKEN_TTL_MS + 60_000
      ) {
        return null;
      }
    }

    return {
      studentId: parsed.studentId,
      email: parsed.email.toLowerCase(),
      exp: parsed.exp,
      iat: parsed.iat,
      typ: parsed.typ || 'access',
      ...(typeof parsed.remember === 'boolean' ? { remember: parsed.remember } : {}),
    };
  } catch {
    return null;
  }
}

export function pemToPkcs8Bytes(pem: string): Uint8Array<ArrayBuffer> {
  const normalized = normalizePrivateKey(pem)
    .replace(/-----BEGIN [^-]+-----/g, '')
    .replace(/-----END [^-]+-----/g, '')
    .replace(/\s+/g, '');
  return base64ToBytes(normalized);
}

export async function signGoogleServiceAccountJwt(params: {
  clientEmail: string;
  privateKeyPem: string;
  scope?: string;
  audience?: string;
}): Promise<string> {
  const {
    clientEmail,
    privateKeyPem,
    scope = 'https://www.googleapis.com/auth/datastore',
    audience = 'https://oauth2.googleapis.com/token',
  } = params;

  const now = Math.floor(Date.now() / 1000);
  const header = utf8ToBase64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSet = utf8ToBase64Url(
    JSON.stringify({
      iss: clientEmail,
      scope,
      aud: audience,
      iat: now,
      exp: now + 3600,
    })
  );

  const signingInput = `${header}.${claimSet}`;
  const pkcs8Bytes = pemToPkcs8Bytes(privateKeyPem);
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pkcs8Bytes,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    utf8ToBytes(signingInput)
  );

  return `${signingInput}.${bytesToBase64Url(new Uint8Array(signature))}`;
}

interface GoogleJwk extends JsonWebKey {
  kid?: string;
  alg?: string;
  use?: string;
}

const jwkCache: {
  keys: Record<string, GoogleJwk>;
  expiresAt: number;
} = {
  keys: {},
  expiresAt: 0,
};

async function getFirebasePublicJwks(): Promise<Record<string, GoogleJwk>> {
  if (Date.now() < jwkCache.expiresAt && Object.keys(jwkCache.keys).length > 0) {
    return jwkCache.keys;
  }

  const res = await fetch(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  );
  if (!res.ok) {
    throw new Error(`Unable to fetch Google Firebase public keys (${res.status}).`);
  }

  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;

  const data = (await res.json()) as { keys?: GoogleJwk[] };
  const map: Record<string, GoogleJwk> = {};
  for (const k of data.keys || []) {
    if (k.kid) map[k.kid] = k;
  }

  jwkCache.keys = map;
  jwkCache.expiresAt = Date.now() + Math.max(60, maxAgeSec) * 1000;
  return map;
}

export async function verifyFirebaseIdToken(
  idToken: string,
  expectedProjectId: string
): Promise<VerifiedFirebaseToken> {
  const parts = idToken.trim().split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed Firebase ID token.');
  }

  const [headerB64, payloadB64, sigB64] = parts;
  const header = JSON.parse(bytesToUtf8(base64ToBytes(headerB64))) as {
    alg?: string;
    kid?: string;
  };
  const payload = JSON.parse(bytesToUtf8(base64ToBytes(payloadB64))) as {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    auth_time?: number;
    email?: string;
    email_verified?: boolean;
  };

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Invalid Firebase ID token algorithm or key ID.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (
    payload.aud !== expectedProjectId ||
    payload.iss !== `https://securetoken.google.com/${expectedProjectId}` ||
    typeof payload.sub !== 'string' ||
    !payload.sub ||
    payload.sub.length > 128 ||
    typeof payload.exp !== 'number' ||
    payload.exp <= nowSec ||
    typeof payload.iat !== 'number' ||
    payload.iat > nowSec + 300
  ) {
    throw new Error('Firebase ID token claims failed validation.');
  }

  const jwks = await getFirebasePublicJwks();
  const jwk = jwks[header.kid];
  if (!jwk) {
    throw new Error('Unknown Firebase public key ID.');
  }

  const cryptoKey = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );

  const verified = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    base64ToBytes(sigB64),
    utf8ToBytes(`${headerB64}.${payloadB64}`)
  );

  if (!verified) {
    throw new Error('Invalid Firebase ID token cryptographic signature.');
  }

  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : '',
    emailVerified: payload.email_verified === true,
  };
}

export function isAuthorizedAdminToken(decoded: VerifiedFirebaseToken): boolean {
  return (
    decoded.emailVerified === true &&
    decoded.email.toLowerCase() === CODEX_ENTERPRISE.adminEmail.toLowerCase()
  );
}
