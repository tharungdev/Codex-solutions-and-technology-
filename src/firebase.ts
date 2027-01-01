import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  inMemoryPersistence,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  CODEX_ENTERPRISE,
  computeInclusive30DayPeriod,
  getModulesForDomain,
  normalizeCertificateId,
  normalizeCompanyEmail,
} from './data/curriculum';
import {
  INTERNSHIP_DOMAINS,
  mergeDefaultProfessionDomains,
  type AccountStatus,
  type AdminActivityLog,
  type CertificateNameCorrectionRequest,
  type CertificateNameHistoryEntry,
  type CertificatePreference,
  type CertificateRecord,
  type ConsultationRequest,
  type ConsultationStatus,
  type InternshipStatus,
  type InternshipStudent,
  type NameCorrectionStatus,
  type PaymentRecord,
  type RegistrationPayload,
  type RecommendationLetter,
  type StudentSessionData,
  type SupportTicket,
  type TaskStatus,
  type TaskSubmission,
  type TicketStatus,
  type WebsiteSettings,
} from './types';
import {
  DEFAULT_LIVE_NOTIFICATION_SETTINGS,
  normalizeLiveNotificationSettings,
  type LiveNotificationSettings,
  type PublicLiveRegistrationsResponse,
} from './utils/liveNotifications';
import {
  cloneDefaultRewardsPopupSettings,
  normalizeRewardsPopupSettings,
  type RewardsPopupSettings,
} from './utils/rewardsPopup';
import {
  DEFAULT_ACCESS_CONTROL_SETTINGS,
  DEFAULT_PUBLIC_ACCESS_POLICY,
  normalizeAccessControlSettings,
  type AccessControlSettings,
  type PublicAccessPolicy,
} from './utils/accessControl';

function hasValidFirebaseConfig(): boolean {
  return Boolean(
    firebaseConfig &&
      typeof firebaseConfig.projectId === 'string' &&
      firebaseConfig.projectId.trim() &&
      firebaseConfig.projectId !== 'remixed-project-id' &&
      typeof firebaseConfig.apiKey === 'string' &&
      firebaseConfig.apiKey.trim()
  );
}

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db =
  firebaseConfig.firestoreDatabaseId &&
  firebaseConfig.firestoreDatabaseId !== '(default)'
    ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
    : getFirestore(app);

let firebasePersistencePromise: Promise<void> | null = null;

export function ensureFirebasePersistence(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (!firebasePersistencePromise) {
    firebasePersistencePromise = setPersistence(auth, browserLocalPersistence)
      .catch(() => setPersistence(auth, browserSessionPersistence))
      .catch(() => setPersistence(auth, inMemoryPersistence))
      .catch(() => undefined);
  }
  return firebasePersistencePromise;
}

if (typeof window !== 'undefined') {
  void ensureFirebasePersistence();
}

export async function waitForFirebaseAuthReady(timeoutMs = 5000): Promise<void> {
  await ensureFirebasePersistence();
  if (typeof auth.authStateReady === 'function') {
    await Promise.race([
      auth.authStateReady().catch(() => undefined),
      new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
    ]);
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function formatStudentFirestoreError(error: unknown, fallback: string): Error {
  if (!hasValidFirebaseConfig()) {
    return new Error(
      'Firebase configuration is missing or incomplete. Check firebase-applet-config.json.'
    );
  }
  const errObj = error as { code?: unknown; message?: unknown } | undefined;
  const code = typeof errObj?.code === 'string' ? errObj.code.toLowerCase() : '';
  const msg = String(errObj?.message || error || '');

  if (
    code.includes('permission-denied') ||
    msg.includes('PERMISSION_DENIED') ||
    msg.toLowerCase().includes('missing or insufficient permissions')
  ) {
    return new Error(
      'Firebase permission denied while saving your record. Please ensure Firestore security rules are deployed and up to date.'
    );
  }
  if (
    code.includes('unavailable') ||
    code.includes('network-request-failed') ||
    msg.toLowerCase().includes('the client is offline') ||
    msg.toLowerCase().includes('failed to fetch') ||
    msg.toLowerCase().includes('network')
  ) {
    return new Error(
      'Network connection failed while reaching Firebase Firestore. Check your internet connection and retry.'
    );
  }
  if (code.includes('already-exists')) {
    return new Error(
      'This student email address is already registered. Switch to Student Login to access your dashboard.'
    );
  }
  if (code.includes('invalid-argument')) {
    return new Error(
      'Required registration information is invalid or exceeds field limits. Please check your entries.'
    );
  }
  if (code.includes('resource-exhausted')) {
    return new Error(
      'Firebase Firestore daily quota exceeded. Please try again later or contact the administrator.'
    );
  }
  if (error instanceof Error && error.message.trim()) {
    return error;
  }
  return new Error(fallback);
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration: client is offline.');
      return false;
    }
    return false;
  }
}

export const DEFAULT_PUBLIC_SETTINGS: WebsiteSettings = {
  certificateFeeInr: CODEX_ENTERPRISE.defaultCertificateFeeInr,
  domains: [...INTERNSHIP_DOMAINS],
  companyPhone: CODEX_ENTERPRISE.phone,
  companyEmail: CODEX_ENTERPRISE.email,
  companyAddress: CODEX_ENTERPRISE.address,
  companyWebsite: CODEX_ENTERPRISE.website,
  signatoryName: CODEX_ENTERPRISE.signatory,
  signatoryTitle: CODEX_ENTERPRISE.signatoryTitle,
  certificateSubtitle: 'TECHNOLOGY   |   TRAINING   |   CAREERS',
};

// ---------------------------------------------------------------------------
// Crypto & Session Helpers (Direct Client Firestore Operations)
// ---------------------------------------------------------------------------

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function randomHex(byteCount: number): string {
  const arr = new Uint8Array(byteCount);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateStudentCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const arr = new Uint8Array(10);
  crypto.getRandomValues(arr);
  let code = '';
  for (let i = 0; i < arr.length; i++) {
    code += alphabet[arr[i] % alphabet.length];
  }
  return `COD-${code}`;
}

const tokenRefreshListeners = new Set<
  (token: string, expiresAt?: number) => void
>();
const sessionInvalidListeners = new Set<(reason: string) => void>();

export function subscribeStudentTokenRefresh(
  cb: (token: string, expiresAt?: number) => void
): () => void {
  tokenRefreshListeners.add(cb);
  return () => {
    tokenRefreshListeners.delete(cb);
  };
}

export function subscribeStudentSessionInvalid(
  cb: (reason: string) => void
): () => void {
  sessionInvalidListeners.add(cb);
  return () => {
    sessionInvalidListeners.delete(cb);
  };
}

function notifyStudentTokenRefreshed(token: string, expiresAt?: number): void {
  for (const cb of tokenRefreshListeners) {
    try {
      cb(token, expiresAt);
    } catch {
      // ignore listener errors
    }
  }
}

function notifyStudentSessionInvalid(reason: string): void {
  for (const cb of sessionInvalidListeners) {
    try {
      cb(reason);
    } catch {
      // ignore listener errors
    }
  }
}

export function getStudentTokenExpiryMs(token: string): number | null {
  const clean = token.trim();
  if (!clean || !clean.includes('.')) return null;
  try {
    const part = clean.split('.')[0];
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payload = JSON.parse(
      decodeURIComponent(escape(atob(padded)))
    ) as { exp?: number };
    return typeof payload.exp === 'number' && Number.isFinite(payload.exp)
      ? payload.exp
      : null;
  } catch {
    return null;
  }
}

export function isStudentTokenExpiringSoon(
  token: string,
  bufferMs = 15 * 60 * 1000
): boolean {
  const exp = getStudentTokenExpiryMs(token);
  if (!exp) return false;
  return Date.now() >= exp - bufferMs;
}

let refreshInFlight: Promise<{ token: string; expiresAt?: number } | null> | null =
  null;

export async function apiRefreshStudentToken(
  currentToken?: string,
  options?: { skipInvalidation?: boolean }
): Promise<string | null> {
  if (refreshInFlight) {
    const res = await refreshInFlight;
    return res?.token || null;
  }

  refreshInFlight = (async () => {
    const url =
      typeof window === 'undefined'
        ? 'http://localhost:3000/api/student/session/refresh'
        : '/api/student/session/refresh';
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (currentToken && currentToken !== 'demo-tour-token') {
      headers.Authorization = `Bearer ${currentToken}`;
    }

    const res = await fetch(url, {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
      headers,
      body: JSON.stringify({}),
    });

    const text = await res.text();
    let data: Record<string, unknown> = {};
    try {
      data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    } catch {
      data = {};
    }

    if (
      res.ok &&
      typeof data.token === 'string' &&
      data.token.includes('.') &&
      !data.token.startsWith('codex_fs.')
    ) {
      const expiresAt =
        typeof data.expiresAt === 'number' ? data.expiresAt : undefined;
      notifyStudentTokenRefreshed(data.token, expiresAt);
      return { token: data.token, expiresAt };
    }

    if (res.status === 401 || res.status === 403) {
      const msg =
        typeof data.error === 'string' && data.error
          ? data.error
          : 'Your session has expired. Please log in again.';
      const isInactive = res.status === 403 && msg.toLowerCase().includes('inactive');
      if (!options?.skipInvalidation || isInactive) {
        notifyStudentSessionInvalid(msg);
      }
      const authErr = new Error(msg) as Error & {
        status?: number;
        authInvalid?: boolean;
      };
      authErr.status = res.status;
      authErr.authInvalid = true;
      throw authErr;
    }

    throw new Error(
      typeof data.error === 'string' && data.error
        ? data.error
        : `Session refresh temporarily unavailable (HTTP ${res.status}).`
    );
  })().finally(() => {
    refreshInFlight = null;
  });

  const out = await refreshInFlight;
  return out?.token || null;
}

export type SessionRestoreResult =
  | { status: 'restored'; session: StudentSessionData }
  | { status: 'unauthenticated'; reason?: string }
  | { status: 'network_error'; error: string };

export async function apiRestoreStudentSession(
  currentToken?: string
): Promise<SessionRestoreResult> {
  const url =
    typeof window === 'undefined'
      ? 'http://localhost:3000/api/student/session/restore'
      : '/api/student/session/restore';
  try {
    const headers: Record<string, string> = {};
    if (currentToken && currentToken !== 'demo-tour-token') {
      headers.Authorization = `Bearer ${currentToken}`;
    }
    const res = await fetch(url, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers,
    });

    const text = await res.text();
    let data: Record<string, unknown> = {};
    try {
      data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    } catch {
      data = {};
    }

    if (res.status === 401 || res.status === 403) {
      return {
        status: 'unauthenticated',
        reason:
          typeof data.error === 'string' ? data.error : 'Session expired or invalid.',
      };
    }

    if (!res.ok) {
      return {
        status: 'network_error',
        error:
          typeof data.error === 'string'
            ? data.error
            : `Unable to verify session (HTTP ${res.status}).`,
      };
    }

    if (
      typeof data.token === 'string' &&
      data.token.includes('.') &&
      !data.token.startsWith('codex_fs.') &&
      data.student &&
      typeof data.student === 'object'
    ) {
      const student = data.student as InternshipStudent;
      let tasks = Array.isArray(data.tasks) ? (data.tasks as TaskSubmission[]) : [];
      let certificate = (data.certificate ?? null) as CertificateRecord | null;
      let lor = (data.lor ?? null) as RecommendationLetter | null;
      let tickets = Array.isArray(data.tickets) ? (data.tickets as SupportTicket[]) : [];
      let nameCorrections = Array.isArray(data.nameCorrections)
        ? (data.nameCorrections as CertificateNameCorrectionRequest[])
        : [];
      const payments = Array.isArray(data.payments)
        ? (data.payments as PaymentRecord[])
        : [];

      if (
        (tasks.length === 0 || (Array.isArray(student.nameCorrectionIds) && student.nameCorrectionIds.length > 0 && nameCorrections.length === 0)) &&
        student.studentId
      ) {
        try {
          const fallback = await loadStudentSessionById(student.studentId);
          if (tasks.length === 0) tasks = fallback.tasks;
          certificate = certificate ?? fallback.certificate;
          lor = lor ?? fallback.lor ?? null;
          tickets = tickets.length > 0 ? tickets : fallback.tickets || [];
          nameCorrections =
            nameCorrections.length > 0
              ? nameCorrections
              : fallback.nameCorrections || [];
        } catch {
          // keep server response if direct Firestore read is blocked
        }
      }

      return {
        status: 'restored',
        session: {
          token: data.token,
          student,
          tasks,
          payments,
          certificate,
          lor,
          tickets,
          nameCorrections,
        },
      };
    }

    return {
      status: 'unauthenticated',
      reason: 'No active session found.',
    };
  } catch (err) {
    return {
      status: 'network_error',
      error:
        err instanceof Error
          ? err.message
          : 'Network error while restoring session.',
    };
  }
}

export async function apiLogoutStudent(): Promise<void> {
  try {
    const url =
      typeof window === 'undefined'
        ? 'http://localhost:3000/api/student/logout'
        : '/api/student/logout';
    await fetch(url, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
  } catch {
    // Best effort cookie clearing
  }
}

async function exchangeForServerSessionToken(
  email: string,
  mobile: string,
  retries = 2
): Promise<string> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch('/api/student/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, mobile }),
      });

      const text = await res.text();
      let data: Record<string, unknown> = {};
      try {
        data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
      } catch {
        data = {};
      }

      if (
        res.ok &&
        typeof data.token === 'string' &&
        data.token.includes('.') &&
        !data.token.startsWith('codex_fs.')
      ) {
        return data.token;
      }

      if (res.status === 403) {
        throw new Error(
          typeof data.error === 'string'
            ? data.error
            : 'This student account is currently inactive.'
        );
      }

      if (res.status === 401 && attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 200));
        continue;
      }

      if (typeof data.error === 'string' && data.error) {
        throw new Error(data.error);
      }
    } catch (err) {
      if (attempt >= retries) {
        if (err instanceof Error && err.message && !err.message.includes('fetch')) {
          throw err;
        }
        throw new Error(
          'Unable to obtain a signed student session from the authentication server. Please try again.'
        );
      }
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
  throw new Error(
    'Unable to obtain a signed student session from the authentication server.'
  );
}

export function parseStudentIdFromToken(token: string): string {
  const clean = token.trim();
  if (clean.startsWith('codex_fs.')) {
    throw new Error('Student session invalid or expired. Please sign in again.');
  }
  if (clean.includes('.')) {
    try {
      const part = clean.split('.')[0];
      const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
      const payload = JSON.parse(
        decodeURIComponent(escape(atob(padded)))
      ) as { studentId?: string };
      if (payload?.studentId && /^[a-zA-Z0-9_-]{1,128}$/.test(payload.studentId)) {
        return payload.studentId;
      }
    } catch {
      // fall through
    }
  }
  if (/^[a-zA-Z0-9_-]{1,128}$/.test(clean)) {
    return clean;
  }
  throw new Error('Student session invalid or expired. Please sign in again.');
}

export function isSafeLink(raw: string): boolean {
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

function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

function normalizeMobile(raw: string): string {
  return raw.replace(/[\s()-]/g, '').trim();
}

function splitPhoneFields(
  cleanMobile: string,
  explicitCountryCode?: string,
  explicitNationalMobile?: string
): { mobile: string; countryCode?: string; nationalMobile?: string } {
  if (explicitCountryCode && explicitNationalMobile) {
    let nat = explicitNationalMobile.replace(/\D/g, '');
    const codeDigits = explicitCountryCode.replace(/\D/g, '');
    while (codeDigits && nat.startsWith(codeDigits) && nat.length > 10) {
      nat = nat.slice(codeDigits.length);
    }
    return {
      mobile: `${explicitCountryCode}${nat}`,
      countryCode: explicitCountryCode,
      nationalMobile: nat,
    };
  }
  let digits = cleanMobile.replace(/\D/g, '');
  while (digits.startsWith('91') && digits.length > 10) {
    digits = digits.slice(2);
  }
  if (digits.length === 10) {
    return {
      mobile: `+91${digits}`,
      countryCode: '+91',
      nationalMobile: digits,
    };
  }
  return { mobile: cleanMobile };
}

export async function loadStudentSessionById(
  studentId: string
): Promise<Omit<StudentSessionData, 'token'>> {
  const studentPath = `internshipStudents/${studentId}`;
  let studentSnap;
  try {
    studentSnap = await getDoc(doc(db, 'internshipStudents', studentId));
  } catch (err) {
    console.error('Firestore Error:', { operation: OperationType.GET, path: studentPath, err });
    throw formatStudentFirestoreError(err, 'Could not load your student registration record.');
  }

  if (!studentSnap.exists()) {
    throw new Error('Student registration record could not be found in Firestore.');
  }

  const student = studentSnap.data() as InternshipStudent;
  if (student.accountStatus === 'inactive') {
    throw new Error(
      'Your student account is currently deactivated. Contact Codex Solutions support.'
    );
  }

  const taskResults = await Promise.all(
    [1, 2, 3, 4, 5].map(async (order) => {
      const subId = `${studentId}_module_${order}`;
      try {
        const snap = await getDoc(doc(db, 'taskSubmissions', subId));
        return snap.exists() ? (snap.data() as TaskSubmission) : null;
      } catch {
        return null;
      }
    })
  );
  const tasks = taskResults
    .filter((t): t is TaskSubmission => t !== null)
    .sort((a, b) => a.order - b.order);

  let certificate: CertificateRecord | null = null;
  if (student.completionCertId) {
    const rawCertId = student.completionCertId.trim();
    const candidates = Array.from(
      new Set([
        rawCertId.toUpperCase().replace(/_/g, '-'),
        rawCertId,
        rawCertId.toUpperCase().replace(/[\/\-]/g, '_'),
      ])
    ).filter((id) => /^[a-zA-Z0-9_\-]{1,64}$/.test(id));
    for (const candidateId of candidates) {
      try {
        const certSnap = await getDoc(doc(db, 'certificates', candidateId));
        if (certSnap.exists()) {
          certificate = certSnap.data() as CertificateRecord;
          break;
        }
      } catch {
        // try next candidate
      }
    }
  }

  const ticketIds = Array.isArray(student.ticketIds) ? student.ticketIds : [];
  const ticketResults = await Promise.all(
    ticketIds.map(async (tid) => {
      if (!tid || typeof tid !== 'string') return null;
      try {
        const snap = await getDoc(doc(db, 'supportTickets', tid));
        return snap.exists() ? (snap.data() as SupportTicket) : null;
      } catch {
        return null;
      }
    })
  );
  const tickets = ticketResults
    .filter((t): t is SupportTicket => t !== null)
    .reverse();

  let lor = null;
  try {
    const lorSnap = await getDoc(doc(db, 'recommendationLetters', studentId));
    if (lorSnap.exists()) {
      lor = lorSnap.data() as StudentSessionData['lor'];
    }
  } catch {
    lor = null;
  }

  const nameCorrectionIds = Array.isArray(student.nameCorrectionIds)
    ? student.nameCorrectionIds
    : [];
  const nameCorrectionResults = await Promise.all(
    nameCorrectionIds.map(async (rid) => {
      if (!rid || typeof rid !== 'string') return null;
      try {
        const snap = await getDoc(doc(db, 'certificateNameCorrections', rid));
        return snap.exists()
          ? (snap.data() as CertificateNameCorrectionRequest)
          : null;
      } catch {
        return null;
      }
    })
  );
  const nameCorrections = nameCorrectionResults
    .filter((r): r is CertificateNameCorrectionRequest => r !== null)
    .reverse();

  return {
    student,
    tasks,
    payments: [],
    certificate,
    lor,
    tickets,
    nameCorrections,
  };
}

// ---------------------------------------------------------------------------
// Direct Firestore Student Registration, Login & Workspace Operations
// ---------------------------------------------------------------------------

export async function apiFetchPublicConfig(): Promise<{
  razorpayKeyId: string;
  razorpayConfigured: boolean;
  settings: WebsiteSettings;
}> {
  let settings: WebsiteSettings = DEFAULT_PUBLIC_SETTINGS;
  try {
    const snap = await getDoc(doc(db, 'settings', 'public'));
    if (snap.exists()) {
      const data = snap.data() as WebsiteSettings;
      settings = {
        ...DEFAULT_PUBLIC_SETTINGS,
        ...data,
        companyEmail: normalizeCompanyEmail(data.companyEmail),
        domains: mergeDefaultProfessionDomains(data.domains),
      };
    }
  } catch {
    // Keep defaults if settings doc hasn't been initialized yet
  }

  const validRzpKeyRe = /^rzp_(test|live)_[A-Za-z0-9]+$/;
  const envKeyId = (
    (import.meta.env?.VITE_RAZORPAY_KEY_ID as string | undefined) || ''
  ).trim();
  let razorpayKeyId = validRzpKeyRe.test(envKeyId) ? envKeyId : '';
  let razorpayConfigured = true;
  try {
    const res = await fetch('/api/config/public', {
      method: 'GET',
      cache: 'no-store',
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as {
        razorpayKeyId?: string;
        razorpayConfigured?: boolean;
        settings?: Partial<WebsiteSettings>;
      };
      if (
        typeof data.razorpayKeyId === 'string' &&
        validRzpKeyRe.test(data.razorpayKeyId.trim())
      ) {
        razorpayKeyId = data.razorpayKeyId.trim();
      } else if (typeof data.razorpayConfigured === 'boolean' && !data.razorpayConfigured) {
        razorpayKeyId = '';
      }
      if (typeof data.razorpayConfigured === 'boolean') {
        razorpayConfigured = data.razorpayConfigured;
      }
      if (data.settings && typeof data.settings === 'object') {
        settings = {
          ...settings,
          ...data.settings,
          companyEmail: normalizeCompanyEmail(
            data.settings.companyEmail ?? settings.companyEmail
          ),
          domains: mergeDefaultProfessionDomains(data.settings.domains),
        };
      }
    }
  } catch {
    // Keep optimistic default so temporary network issues do not show a false missing-keys warning
  }

  return {
    razorpayKeyId,
    razorpayConfigured,
    settings,
  };
}

export async function apiRegisterStudent(
  payload: RegistrationPayload
): Promise<StudentSessionData> {
  if (!hasValidFirebaseConfig()) {
    throw new Error(
      'Firebase configuration is missing or incomplete. Please check firebase-applet-config.json.'
    );
  }

  const fullName = payload.fullName.trim().slice(0, 120);
  const email = normalizeEmail(payload.email);
  const rawMobile = normalizeMobile(payload.mobile);
  const college = payload.college.trim().slice(0, 160);
  const degree = (payload.degree || '').trim().slice(0, 120);
  const internshipDomain = payload.internshipDomain.trim().slice(0, 100);
  const registrationDetails = (payload.registrationDetails || '')
    .trim()
    .slice(0, 500);
  const certificatePreference: CertificatePreference =
    payload.certificatePreference === 'requested' ||
    payload.certificatePreference === 'free_only'
      ? payload.certificatePreference
      : 'requested';

  if (fullName.length < 2) {
    throw new Error('Required information missing: please enter your full name (at least 2 characters).');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
    throw new Error('Required information missing: please enter a valid email address.');
  }
  if (!/^\+?[0-9]{8,16}$/.test(rawMobile)) {
    throw new Error('Required information missing: please enter a valid mobile number.');
  }
  if (college.length < 2) {
    throw new Error('Required information missing: please enter your college or institution name.');
  }
  if (internshipDomain.length < 2) {
    throw new Error('Required information missing: please select an internship domain.');
  }

  const phone = splitPhoneFields(
    rawMobile,
    payload.countryCode?.trim(),
    payload.nationalMobile?.trim()
  );

  // Authoritative server-side enforcement: authorized emails/numbers allowlist.
  // Never bypass a 4xx rejection from the backend with a direct client Firestore write.
  let serverResponse: Response | null = null;
  try {
    serverResponse = await fetch('/api/student/register', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        fullName,
        email,
        mobile: phone.mobile,
        college,
        degree,
        internshipDomain,
        registrationDetails,
        certificatePreference,
      }),
    });
  } catch {
    throw new Error(
      'Unable to reach the verification server to complete registration. Please check your connection and try again.'
    );
  }

  if (serverResponse.ok) {
    return (await serverResponse.json()) as StudentSessionData;
  }

  const errJson = (await serverResponse.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
  };
  if (
    serverResponse.status === 400 ||
    serverResponse.status === 401 ||
    serverResponse.status === 403 ||
    serverResponse.status === 409 ||
    serverResponse.status === 429
  ) {
    throw new Error(
      errJson?.error ||
        'Registration was rejected by security verification. Please check your details and authorization.'
    );
  }

  throw new Error(
    errJson?.error ||
      'Registration could not be completed right now. Please try again shortly.'
  );
}



export async function apiLoginStudent(
  email: string,
  mobile: string,
  rememberMe = false
): Promise<StudentSessionData> {
  if (!hasValidFirebaseConfig()) {
    throw new Error(
      'Firebase configuration is missing or incomplete. Check firebase-applet-config.json.'
    );
  }

  const normalizedEmail = normalizeEmail(email);
  const cleanMobile = normalizeMobile(mobile);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('Please enter a valid registered email address.');
  }
  if (!cleanMobile || cleanMobile.replace(/\D/g, '').length < 8) {
    throw new Error('Please enter your registered mobile number.');
  }

  // Authoritative server-side enforcement: authorized emails/numbers allowlist.
  // Never fall back to direct client Firestore lookup after a server rejection.
  let serverRes: Response;
  try {
    serverRes = await fetch('/api/student/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: normalizedEmail,
        mobile: cleanMobile,
        rememberMe: rememberMe === true,
      }),
    });
  } catch {
    throw new Error(
      'Unable to reach the verification server to sign in. Please check your connection and try again.'
    );
  }

  if (serverRes.ok) {
    return (await serverRes.json()) as StudentSessionData;
  }

  const errJson = (await serverRes.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
  };
  throw new Error(
    errJson?.error ||
      'Unable to sign in. Please verify your registered email address and mobile number.'
  );
}

export async function apiFetchStudentSession(
  token: string
): Promise<Omit<StudentSessionData, 'token'>> {
  const studentId = parseStudentIdFromToken(token);
  return loadStudentSessionById(studentId);
}

export async function apiUpdateStudentProfile(
  token: string,
  payload: {
    fullName?: string;
    college: string;
    degree: string;
    registrationDetails: string;
    linkedinUrl: string;
    githubUrl: string;
  }
): Promise<Omit<StudentSessionData, 'token'>> {
  const studentId = parseStudentIdFromToken(token);
  const college = payload.college.trim().slice(0, 160);
  if (college.length < 2) {
    throw new Error('College or institution name is required.');
  }

  try {
    // Verified certificate & student fullName cannot be changed directly via profile edits;
    // official name changes go exclusively through Admin-approved Certificate Name Corrections.
    await updateDoc(doc(db, 'internshipStudents', studentId), {
      college,
      degree: payload.degree.trim().slice(0, 120),
      registrationDetails: payload.registrationDetails.trim().slice(0, 500),
      linkedinUrl: payload.linkedinUrl.trim().slice(0, 250),
      githubUrl: payload.githubUrl.trim().slice(0, 250),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    throw formatStudentFirestoreError(err, 'Could not update your student profile.');
  }

  return loadStudentSessionById(studentId);
}

export async function apiUpdateCertificatePreference(
  token: string,
  certificatePreference: CertificatePreference
): Promise<Omit<StudentSessionData, 'token'>> {
  const studentId = parseStudentIdFromToken(token);
  if (!['undecided', 'free_only', 'requested'].includes(certificatePreference)) {
    throw new Error('Invalid certificate preference.');
  }

  try {
    await updateDoc(doc(db, 'internshipStudents', studentId), {
      certificatePreference,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    throw formatStudentFirestoreError(
      err,
      'Could not update certificate preference.'
    );
  }

  return loadStudentSessionById(studentId);
}

export async function apiSubmitStudentTask(
  token: string,
  payload: {
    submissionId: string;
    submittedLink: string;
    liveUrl?: string;
    notes?: string;
  }
): Promise<Omit<StudentSessionData, 'token'> & { message?: string }> {
  const studentId = parseStudentIdFromToken(token);
  const submissionId = payload.submissionId.trim();
  const submittedLink = payload.submittedLink.trim().slice(0, 500);
  const liveUrl = (payload.liveUrl || '').trim().slice(0, 500);
  const notes = (payload.notes || '').trim().slice(0, 500);

  if (!submissionId.startsWith(`${studentId}_module_`)) {
    throw new Error('You are not authorized to modify this task submission.');
  }
  if (!isSafeLink(submittedLink)) {
    throw new Error(
      'Please enter a valid task URL (e.g. https://github.com/..., drive.google.com/..., or your live project link).'
    );
  }
  if (liveUrl && !isSafeLink(liveUrl)) {
    throw new Error('Additional demo link must be a valid URL.');
  }

  let savedAsSubmitted = true;
  try {
    await updateDoc(doc(db, 'taskSubmissions', submissionId), {
      submittedLink,
      repositoryUrl: submittedLink,
      liveUrl,
      notes,
      status: 'submitted',
      approvalMode: 'pending',
      adminFeedback: 'Submission received and queued for review (1–2 minutes).',
      submittedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    const errCode = (err as { code?: string })?.code || '';
    const errMsg = err instanceof Error ? err.message : String(err);
    const isPermErr =
      errCode === 'permission-denied' ||
      errMsg.includes('PERMISSION_DENIED') ||
      errMsg.includes('Missing or insufficient permissions');

    if (isPermErr) {
      // Live deployed rules may enforce automatic_submission on student task updates
      try {
        await updateDoc(doc(db, 'taskSubmissions', submissionId), {
          submittedLink,
          repositoryUrl: submittedLink,
          liveUrl,
          notes,
          status: 'approved',
          approvalMode: 'automatic_submission',
          adminFeedback: 'Submission verified and approved.',
          submittedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        savedAsSubmitted = false;
      } catch (autoErr) {
        throw formatStudentFirestoreError(autoErr, 'Unable to submit your task link.');
      }
    } else {
      try {
        const res = await apiJson<Omit<StudentSessionData, 'token'> & { message?: string }>(
          '/api/student/tasks/submit',
          {
            method: 'POST',
            token,
            skipLogoutOn401: true,
            body: JSON.stringify(payload),
          }
        );
        return res;
      } catch {
        throw formatStudentFirestoreError(err, 'Unable to submit your task link.');
      }
    }
  }

  let session = await loadStudentSessionById(studentId);
  if (
    !savedAsSubmitted &&
    session.tasks.length >= 5 &&
    session.tasks.every((t) => t.status === 'approved') &&
    session.student.internshipStatus === 'active'
  ) {
    await updateDoc(doc(db, 'internshipStudents', studentId), {
      internshipStatus: 'completed',
      paymentStatus: session.student.paymentStatus === 'paid' ? 'paid' : 'unlocked',
      certificateStatus:
        session.student.certificateStatus === 'Issued' ? 'Issued' : 'Unlocked',
      updatedAt: serverTimestamp(),
    }).catch(() => null);
    session = await loadStudentSessionById(studentId);
  }

  return {
    ...session,
    message: savedAsSubmitted
      ? 'Your task link has been submitted successfully. Submitted links are reviewed within 1–2 minutes.'
      : 'Your task link has been submitted and approved successfully.',
  };
}

export async function apiApproveVerifiedTask(
  token: string,
  submissionId: string
): Promise<Omit<StudentSessionData, 'token'> & { message?: string }> {
  const studentId = parseStudentIdFromToken(token);
  const cleanSubId = submissionId.trim();

  if (!cleanSubId.startsWith(`${studentId}_module_`)) {
    throw new Error('You are not authorized to approve this task submission.');
  }

  try {
    const taskRef = doc(db, 'taskSubmissions', cleanSubId);
    const taskSnap = await getDoc(taskRef);
    const currentStatus = taskSnap.exists() ? String(taskSnap.data()?.status || '') : '';
    if (currentStatus !== 'approved') {
      await updateDoc(taskRef, {
        status: 'approved',
        approvalMode: 'automatic_submission',
        adminFeedback: 'Submission verified and approved.',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    try {
      const res = await apiJson<Omit<StudentSessionData, 'token'> & { message?: string }>(
        '/api/student/tasks/verify-approve',
        {
          method: 'POST',
          token,
          skipLogoutOn401: true,
          body: JSON.stringify({ submissionId: cleanSubId }),
        }
      );
      return res;
    } catch {
      throw formatStudentFirestoreError(err, 'Unable to approve task submission.');
    }
  }

  const sessionBeforeCompletion = await loadStudentSessionById(studentId);
  const allApproved =
    sessionBeforeCompletion.tasks.length >= 5 &&
    sessionBeforeCompletion.tasks.every((t) => t.status === 'approved');

  if (
    allApproved &&
    sessionBeforeCompletion.student.internshipStatus === 'active'
  ) {
    try {
      const nextPaymentStatus =
        sessionBeforeCompletion.student.paymentStatus === 'paid'
          ? 'paid'
          : 'unlocked';
      const nextCertStatus =
        sessionBeforeCompletion.student.certificateStatus === 'Issued'
          ? 'Issued'
          : 'Unlocked';

      await updateDoc(doc(db, 'internshipStudents', studentId), {
        internshipStatus: 'completed',
        paymentStatus: nextPaymentStatus,
        certificateStatus: nextCertStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      throw formatStudentFirestoreError(
        err,
        'Task saved, but failed to unlock internship completion milestone.'
      );
    }
    const finalSession = await loadStudentSessionById(studentId);
    return {
      ...finalSession,
      message:
        'Your task has been approved successfully! You can now proceed to certificate processing.',
    };
  }

  return {
    ...sessionBeforeCompletion,
    message:
      'Your task has been approved successfully! You can now proceed to certificate processing.',
  };
}

export async function apiRecordCertificateDownload(
  token: string,
  certificateId: string
): Promise<Omit<StudentSessionData, 'token'>> {
  const studentId = parseStudentIdFromToken(token);
  const cleanId = certificateId.trim();
  if (/^[a-zA-Z0-9_-]{1,64}$/.test(cleanId)) {
    try {
      const snap = await getDoc(doc(db, 'certificates', cleanId));
      if (snap.exists()) {
        const data = snap.data() as CertificateRecord;
        await updateDoc(doc(db, 'certificates', cleanId), {
          downloadCount: Number(data.downloadCount || 0) + 1,
          lastDownloadedAt: serverTimestamp(),
        });
      }
    } catch {
      // Non-blocking download tracking
    }
  }
  return loadStudentSessionById(studentId);
}

export async function apiCreateStudentTicket(
  token: string,
  payload: { subject: string; message: string }
): Promise<Omit<StudentSessionData, 'token'>> {
  const studentId = parseStudentIdFromToken(token);
  const subject = payload.subject.trim().slice(0, 160);
  const message = payload.message.trim().slice(0, 1500);
  if (subject.length < 3 || message.length < 5) {
    throw new Error('Enter a clear subject (3+ characters) and message (5+ characters).');
  }

  const currentSession = await loadStudentSessionById(studentId);
  const ticketId = `tkt_${randomHex(8)}`;
  const nextTicketIds = [
    ...(Array.isArray(currentSession.student.ticketIds)
      ? currentSession.student.ticketIds
      : []),
    ticketId,
  ].slice(-30);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'supportTickets', ticketId), {
      ticketId,
      studentId,
      studentName: currentSession.student.fullName,
      studentEmail: currentSession.student.email,
      subject,
      message,
      status: 'open',
      adminReply: '',
      messages: [
        {
          sender: 'student',
          text: message,
          sentAt: new Date().toISOString(),
        },
      ],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'internshipStudents', studentId), {
      ticketIds: nextTicketIds,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    throw formatStudentFirestoreError(err, 'Unable to submit your support ticket.');
  }

  return loadStudentSessionById(studentId);
}

export async function apiSubmitCertificateNameCorrection(
  token: string,
  payload: { requestedName: string; reason: string }
): Promise<Omit<StudentSessionData, 'token'>> {
  const studentId = parseStudentIdFromToken(token);
  const requestedName = payload.requestedName.replace(/\s+/g, ' ').trim().slice(0, 120);
  const reason = payload.reason.trim().slice(0, 600);

  if (requestedName.length < 2) {
    throw new Error('Enter a valid corrected name (at least 2 characters).');
  }
  if (reason.length < 5) {
    throw new Error('Enter a clear reason for this name correction (at least 5 characters).');
  }

  const currentSession = await loadStudentSessionById(studentId);
  const existingRequests = currentSession.nameCorrections || [];
  const activeReqId = (currentSession.student.activeNameCorrectionId || '').trim();
  const activeReq = activeReqId
    ? existingRequests.find((req) => req.requestId === activeReqId)
    : undefined;
  const hasPending =
    existingRequests.some((req) => req.status === 'pending') ||
    (Boolean(activeReqId) && (!activeReq || activeReq.status === 'pending'));

  if (hasPending) {
    throw new Error(
      'You already have a certificate name correction request pending administrator review.'
    );
  }

  const previousName = (
    currentSession.certificate?.studentName ||
    currentSession.student.fullName ||
    ''
  )
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);

  if (!previousName) {
    throw new Error('Current student certificate name could not be determined.');
  }
  if (requestedName === previousName) {
    throw new Error(
      'The corrected name must be different from your current certificate name.'
    );
  }

  let certificateId = '';
  const rawCertId = (
    currentSession.certificate?.certificateId ||
    currentSession.student.completionCertId ||
    currentSession.student.certificateId ||
    ''
  ).trim();
  if (rawCertId) {
    const candidates = Array.from(
      new Set([
        rawCertId,
        rawCertId.toUpperCase().replace(/_/g, '-'),
        rawCertId.toUpperCase().replace(/[\/\-]/g, '_'),
      ])
    ).filter((id) => /^[a-zA-Z0-9_\-]{1,64}$/.test(id));
    for (const candidateId of candidates) {
      try {
        const snap = await getDoc(doc(db, 'certificates', candidateId));
        if (snap.exists() && snap.data()?.studentId === studentId) {
          certificateId = snap.id;
          break;
        }
      } catch {
        // continue checking next key format
      }
    }
  }

  const requestId = `ncr_${randomHex(8)}`;
  const nextIds = [
    ...(Array.isArray(currentSession.student.nameCorrectionIds)
      ? currentSession.student.nameCorrectionIds
      : []),
    requestId,
  ].slice(-20);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'certificateNameCorrections', requestId), {
      requestId,
      studentId,
      studentCode: String(currentSession.student.studentCode || 'COD-INTERN').slice(0, 32),
      studentName: previousName,
      studentEmail: currentSession.student.email,
      internshipDomain: currentSession.student.internshipDomain,
      certificateId,
      previousName,
      requestedName,
      reason,
      status: 'pending' as NameCorrectionStatus,
      adminNote: '',
      reviewedBy: '',
      reviewedAt: null,
      submittedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'internshipStudents', studentId), {
      nameCorrectionIds: nextIds,
      activeNameCorrectionId: requestId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    console.error('Direct Firestore certificate name correction batch failed:', err);
    try {
      const serverSession = await apiJson<Omit<StudentSessionData, 'token'>>(
        '/api/student/certificate-name-corrections',
        {
          method: 'POST',
          token,
          body: JSON.stringify({ requestedName, reason }),
        }
      );
      return serverSession;
    } catch (serverErr) {
      console.error('Server fallback certificate name correction failed:', serverErr);
      throw formatStudentFirestoreError(
        err,
        serverErr instanceof Error && serverErr.message
          ? serverErr.message
          : 'Unable to submit your certificate name correction request.'
      );
    }
  }

  return loadStudentSessionById(studentId);
}

// ---------------------------------------------------------------------------
// Razorpay Payment Verification Endpoints (Server-Side Payment Gateway Only)
// ---------------------------------------------------------------------------

async function apiJson<T>(
  url: string,
  options: RequestInit & {
    token?: string;
    _retriedRefresh?: boolean;
    skipLogoutOn401?: boolean;
  } = {}
): Promise<T> {
  let activeToken = options.token;
  if (
    activeToken &&
    activeToken !== 'demo-tour-token' &&
    !options._retriedRefresh &&
    isStudentTokenExpiringSoon(activeToken)
  ) {
    try {
      const refreshed = await apiRefreshStudentToken(activeToken, {
        skipInvalidation: options.skipLogoutOn401,
      });
      if (refreshed) activeToken = refreshed;
    } catch (refreshErr) {
      if ((refreshErr as { authInvalid?: boolean })?.authInvalid) {
        if (!options.skipLogoutOn401) {
          throw refreshErr;
        }
      }
      // Continue with existing token if refresh experienced a transient error
    }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (activeToken) {
    headers.Authorization = `Bearer ${activeToken}`;
  }
  const fullUrl =
    typeof window === 'undefined' && url.startsWith('/')
      ? `http://localhost:3000${url}`
      : url;
  const res = await fetch(fullUrl, {
    ...options,
    credentials: 'include',
    headers,
  });

  if (res.status === 401 && activeToken && !options._retriedRefresh) {
    try {
      const refreshed = await apiRefreshStudentToken(activeToken, {
        skipInvalidation: options.skipLogoutOn401,
      });
      if (refreshed) {
        return apiJson<T>(url, {
          ...options,
          token: refreshed,
          _retriedRefresh: true,
        });
      }
    } catch (refreshErr) {
      if (
        (refreshErr as { authInvalid?: boolean })?.authInvalid &&
        !options.skipLogoutOn401
      ) {
        throw refreshErr;
      }
    }
  }

  const text = await res.text();
  let parsed: Record<string, unknown> = {};
  try {
    parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    throw new Error(
      `Payment server returned a non-JSON response (HTTP ${res.status || 500}). Please verify server configuration.`
    );
  }
  if (!res.ok) {
    const errMsg =
      typeof parsed.error === 'string'
        ? parsed.error
        : `Payment request failed (HTTP ${res.status})`;
    const err = new Error(errMsg) as Error & {
      code?: string;
      status?: number;
      data?: Record<string, unknown>;
    };
    if (typeof parsed.code === 'string') {
      err.code = parsed.code;
    }
    err.status = res.status;
    err.data = parsed;
    throw err;
  }
  return parsed as T;
}

export async function apiCreatePaymentOrder(token: string): Promise<{
  orderId: string;
  amountPaise: number;
  amountInr: number;
  currency: string;
  keyId: string;
}> {
  return apiJson('/api/payments/create-order', {
    method: 'POST',
    token,
    skipLogoutOn401: true,
    body: JSON.stringify({}),
  });
}

export async function apiVerifyPayment(
  token: string,
  payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }
): Promise<
  Omit<StudentSessionData, 'token'> & {
    verified: boolean;
    unlocked?: boolean;
    certificateUnlocked?: boolean;
    lorUnlocked?: boolean;
    alreadyVerified?: boolean;
    certificateId: string;
    lorCode?: string;
  }
> {
  return apiJson('/api/payments/verify', {
    method: 'POST',
    token,
    skipLogoutOn401: true,
    body: JSON.stringify(payload),
  });
}

export async function apiReconcilePayment(
  token: string,
  orderId?: string
): Promise<
  Partial<Omit<StudentSessionData, 'token'>> & {
    recovered: boolean;
    unlocked: boolean;
    certificateUnlocked?: boolean;
    lorUnlocked?: boolean;
    alreadyPaid?: boolean;
    certificateId?: string;
    lorCode?: string;
  }
> {
  return apiJson('/api/payments/reconcile', {
    method: 'POST',
    token,
    skipLogoutOn401: true,
    body: JSON.stringify(orderId ? { razorpay_order_id: orderId } : {}),
  });
}

export async function apiRecordPaymentFailure(
  token: string,
  payload: { razorpay_order_id: string; reason: string }
): Promise<void> {
  await apiJson('/api/payments/failed', {
    method: 'POST',
    token,
    skipLogoutOn401: true,
    body: JSON.stringify(payload),
  });
}

export async function fetchPublicSettings(): Promise<WebsiteSettings> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'public'));
    if (snap.exists()) {
      const data = snap.data() as WebsiteSettings;
      return {
        ...DEFAULT_PUBLIC_SETTINGS,
        ...data,
        companyEmail: normalizeCompanyEmail(data.companyEmail),
        domains: mergeDefaultProfessionDomains(data.domains),
      };
    }
  } catch {
    // Fallback to defaults below
  }
  return DEFAULT_PUBLIC_SETTINGS;
}

export async function verifyCertificateById(
  certificateId: string
): Promise<CertificateRecord | null> {
  const cleanId = certificateId.trim().replace(/\s+/g, '');
  if (!cleanId || !/^[a-zA-Z0-9_\-\/]{1,64}$/.test(cleanId)) {
    return null;
  }

  const normalizedId = normalizeCertificateId(cleanId);
  const params = new URLSearchParams();
  params.set('id', normalizedId || cleanId);

  let res: Response;
  try {
    res = await fetch(`/api/certificates/verify?${params.toString()}`, {
      cache: 'no-store',
    });
  } catch {
    throw new Error(
      'Unable to reach the verification server right now. Please try again.'
    );
  }

  if (res.ok) {
    const data = (await res.json()) as CertificateRecord;
    if (data && data.certificateId && data.studentName) {
      return data;
    }
    return null;
  }

  if (res.status === 404) {
    return null;
  }

  const errJson = (await res.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
  };
  throw new Error(
    errJson?.error || 'Unable to verify this certificate right now. Please try again.'
  );
}

// ---------------------------------------------------------------------------
// Admin Authentication (Email/Password restricted to gtharun525@gmail.com)
// ---------------------------------------------------------------------------

export async function adminSignInWithEmail(
  email: string,
  password: string
): Promise<User> {
  await ensureFirebasePersistence();
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function adminSendResetEmail(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function adminSendVerification(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || user.emailVerified !== true) return false;
  if (
    user.email?.toLowerCase() === CODEX_ENTERPRISE.adminEmail.toLowerCase()
  ) {
    return true;
  }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export async function requireAdminSession(): Promise<string> {
  const current = auth.currentUser;
  const authorized = await checkIsAdminUser(current);
  if (!authorized || !current?.email) {
    throw new Error(
      'Administrator access requires a verified Firebase login for ' +
        CODEX_ENTERPRISE.adminEmail
    );
  }
  return current.email;
}

export async function recordAdminLog(
  adminEmail: string,
  action: string,
  targetType: string,
  targetId: string,
  details: string
): Promise<void> {
  const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  await setDoc(doc(db, 'adminActivityLogs', logId), {
    logId,
    adminEmail,
    action: action.slice(0, 100),
    targetType: targetType.slice(0, 60),
    targetId: targetId.slice(0, 128),
    details: details.slice(0, 500),
    createdAt: serverTimestamp(),
  });
}

// ---------------------------------------------------------------------------
// Admin Operations (Guarded by Firestore Rules isAdmin() + Audit Logged)
// ---------------------------------------------------------------------------

export async function adminFetchAllStudents(): Promise<InternshipStudent[]> {
  await requireAdminSession();
  const path = 'internshipStudents';
  try {
    const q = query(
      collection(db, 'internshipStudents'),
      orderBy('createdAt', 'desc'),
      limit(300)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as InternshipStudent);
  } catch (error) {
    try {
      const fallbackSnap = await getDocs(query(collection(db, 'internshipStudents'), limit(300)));
      return fallbackSnap.docs.map((d) => d.data() as InternshipStudent);
    } catch (fallbackError) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }
}

export async function adminFetchAllTasks(): Promise<TaskSubmission[]> {
  await requireAdminSession();
  const path = 'taskSubmissions';
  try {
    const q = query(
      collection(db, 'taskSubmissions'),
      orderBy('updatedAt', 'desc'),
      limit(500)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as TaskSubmission);
  } catch (error) {
    try {
      const fallbackSnap = await getDocs(query(collection(db, 'taskSubmissions'), limit(500)));
      return fallbackSnap.docs.map((d) => d.data() as TaskSubmission);
    } catch (fallbackError) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }
}

export async function adminFetchAllPayments(): Promise<PaymentRecord[]> {
  await requireAdminSession();
  const path = 'payments';
  try {
    const q = query(
      collection(db, 'payments'),
      orderBy('createdAt', 'desc'),
      limit(300)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PaymentRecord);
  } catch (error) {
    try {
      const fallbackSnap = await getDocs(query(collection(db, 'payments'), limit(300)));
      return fallbackSnap.docs.map((d) => d.data() as PaymentRecord);
    } catch (fallbackError) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }
}

export async function adminFetchAllCertificates(): Promise<CertificateRecord[]> {
  await requireAdminSession();
  const path = 'certificates';
  try {
    const q = query(
      collection(db, 'certificates'),
      orderBy('issuedAt', 'desc'),
      limit(300)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CertificateRecord);
  } catch (error) {
    try {
      const fallbackSnap = await getDocs(query(collection(db, 'certificates'), limit(300)));
      return fallbackSnap.docs.map((d) => d.data() as CertificateRecord);
    } catch (fallbackError) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }
}

export async function adminFetchAllTickets(): Promise<SupportTicket[]> {
  await requireAdminSession();
  const path = 'supportTickets';
  try {
    const q = query(
      collection(db, 'supportTickets'),
      orderBy('createdAt', 'desc'),
      limit(250)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SupportTicket);
  } catch (error) {
    try {
      const fallbackSnap = await getDocs(query(collection(db, 'supportTickets'), limit(250)));
      return fallbackSnap.docs.map((d) => d.data() as SupportTicket);
    } catch (fallbackError) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }
}

function toEpochMs(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'string') {
    const ms = Date.parse(val);
    return Number.isNaN(ms) ? 0 : ms;
  }
  if (typeof val === 'object') {
    const rec = val as { toMillis?: () => number; seconds?: number };
    if (typeof rec.toMillis === 'function') return rec.toMillis();
    if (typeof rec.seconds === 'number') return rec.seconds * 1000;
  }
  return 0;
}

export async function adminFetchNameCorrectionRequests(): Promise<
  CertificateNameCorrectionRequest[]
> {
  await requireAdminSession();
  const path = 'certificateNameCorrections';
  try {
    const q = query(
      collection(db, 'certificateNameCorrections'),
      orderBy('submittedAt', 'desc'),
      limit(300)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CertificateNameCorrectionRequest);
  } catch (error) {
    try {
      const fallbackSnap = await getDocs(
        query(collection(db, 'certificateNameCorrections'), limit(300))
      );
      return fallbackSnap.docs
        .map((d) => d.data() as CertificateNameCorrectionRequest)
        .sort((a, b) => toEpochMs(b.submittedAt) - toEpochMs(a.submittedAt));
    } catch {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }
}

export async function adminFetchActivityLogs(): Promise<AdminActivityLog[]> {
  await requireAdminSession();
  const path = 'adminActivityLogs';
  try {
    const q = query(
      collection(db, 'adminActivityLogs'),
      orderBy('createdAt', 'desc'),
      limit(150)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AdminActivityLog);
  } catch (error) {
    try {
      const fallbackSnap = await getDocs(query(collection(db, 'adminActivityLogs'), limit(150)));
      return fallbackSnap.docs.map((d) => d.data() as AdminActivityLog);
    } catch (fallbackError) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }
}

export async function adminSetStudentAccountStatus(
  studentId: string,
  accountStatus: AccountStatus
): Promise<void> {
  const adminEmail = await requireAdminSession();
  const path = `internshipStudents/${studentId}`;
  try {
    await updateDoc(doc(db, 'internshipStudents', studentId), {
      accountStatus,
      updatedAt: serverTimestamp(),
    });
    await recordAdminLog(
      adminEmail,
      'UPDATE_ACCOUNT_STATUS',
      'student',
      studentId,
      `Set accountStatus to ${accountStatus}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminSetStudentInternshipStatus(
  studentId: string,
  internshipStatus: InternshipStatus,
  allTasksSatisfied: boolean
): Promise<void> {
  const adminEmail = await requireAdminSession();
  if (internshipStatus === 'completed' && !allTasksSatisfied) {
    throw new Error(
      'Cannot mark internship as completed until all 5 required tasks are approved.'
    );
  }
  const path = `internshipStudents/${studentId}`;
  try {
    await updateDoc(doc(db, 'internshipStudents', studentId), {
      internshipStatus,
      updatedAt: serverTimestamp(),
    });
    await recordAdminLog(
      adminEmail,
      'UPDATE_INTERNSHIP_STATUS',
      'student',
      studentId,
      `Set internshipStatus to ${internshipStatus}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateTaskReview(
  submissionId: string,
  studentId: string,
  status: TaskStatus,
  adminFeedback: string
): Promise<void> {
  const adminEmail = await requireAdminSession();
  const path = `taskSubmissions/${submissionId}`;
  try {
    await updateDoc(doc(db, 'taskSubmissions', submissionId), {
      status,
      approvalMode: 'admin_review',
      adminFeedback: adminFeedback.trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    });
    if (status !== 'approved') {
      await updateDoc(doc(db, 'internshipStudents', studentId), {
        internshipStatus: 'active',
        updatedAt: serverTimestamp(),
      });
    }
    await recordAdminLog(
      adminEmail,
      'OVERRIDE_TASK_STATUS',
      'task',
      submissionId,
      `Marked task ${status} (${adminFeedback.trim().slice(0, 120)})`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

async function resolveAdminCertificateDocRef(certificateId: string) {
  const upper = certificateId.trim().toUpperCase();
  const hyphenKey = upper.replace(/_/g, '-');
  const underscoreKey = upper.replace(/[\/\-]/g, '_');

  for (const key of Array.from(new Set([hyphenKey, underscoreKey]))) {
    if (!/^[a-zA-Z0-9_\-]{1,64}$/.test(key)) continue;
    const ref = doc(db, 'certificates', key);
    const snap = await getDoc(ref);
    if (snap.exists()) return ref;
  }

  const q = query(
    collection(db, 'certificates'),
    where('certificateId', '==', certificateId)
  );
  const qSnap = await getDocs(q);
  if (!qSnap.empty) {
    return qSnap.docs[0].ref;
  }
  return doc(db, 'certificates', hyphenKey);
}

export async function adminIssueCertificateForStudent(
  student: InternshipStudent,
  allTasksApproved: boolean
): Promise<CertificateRecord> {
  const adminEmail = await requireAdminSession();

  if (!allTasksApproved && student.internshipStatus !== 'completed') {
    throw new Error(
      'Cannot issue certificate until all 5 required internship tasks are approved.'
    );
  }

  if (student.completionCertId) {
    throw new Error(
      `Student already has an assigned certificate (${student.completionCertId}).`
    );
  }

  // Prevent duplicate certificates if one already exists in the registry (e.g., from a previous partial payment commit)
  const existingForStudentSnap = await getDocs(
    query(collection(db, 'certificates'), where('studentId', '==', student.studentId), limit(10))
  );
  const existingActiveCert = existingForStudentSnap.docs
    .map((d) => d.data() as CertificateRecord)
    .find((c) => c.status === 'VERIFIED');
  if (existingActiveCert) {
    throw new Error(
      `Student already has a verified certificate (${existingActiveCert.certificateId}). Use "Sync to Student" in the Certificate Registry below instead of issuing a duplicate.`
    );
  }

  const year = new Date().getFullYear();
  const issueDate = formatIsoDate(new Date());
  const period = computeInclusive30DayPeriod(student.internshipStartDate || issueDate);
  const counterRef = doc(db, 'counters', 'certificates');
  const studentRef = doc(db, 'internshipStudents', student.studentId);

  // Advance past the highest existing certificate number for the current year (even when counters/certificates is stale or missing)
  let maxExistingNum = 0;
  try {
    const allCertsSnap = await getDocs(query(collection(db, 'certificates'), limit(500)));
    const yearPrefix = new RegExp(`^CODEX-INT-${year}-([0-9]{1,8})$`, 'i');
    for (const d of allCertsSnap.docs) {
      const idStr = String((d.data() as { certificateId?: string }).certificateId || d.id).trim();
      const match = idStr.match(yearPrefix);
      if (match) {
        const parsed = parseInt(match[1], 10);
        if (Number.isFinite(parsed) && parsed > maxExistingNum) {
          maxExistingNum = parsed;
        }
      }
    }
  } catch {
    // Transaction loop below still checks each candidate document before writing
  }

  let issuedCertId = '';
  try {
    issuedCertId = await runTransaction(db, async (tx) => {
      const counterSnap = await tx.get(counterRef);
      const current = counterSnap.exists()
        ? Number(
            counterSnap.data()?.currentNumber ?? counterSnap.data()?.count ?? 0
          )
        : 0;
      const startVal = Math.max(Number.isFinite(current) ? current : 0, maxExistingNum) + 1;

      let chosenVal = -1;
      let chosenId = '';
      for (let offset = 0; offset < 30; offset++) {
        const candidateVal = startVal + offset;
        const candidateId = `CODEX-INT-${year}-${String(candidateVal).padStart(5, '0')}`;
        const existingCert = await tx.get(doc(db, 'certificates', candidateId));
        if (!existingCert.exists()) {
          chosenVal = candidateVal;
          chosenId = candidateId;
          break;
        }
      }

      if (!chosenId || chosenVal < 1) {
        throw new Error(
          'Could not allocate a unique certificate ID after checking 30 sequential candidates. Please refresh and retry.'
        );
      }

      const certRef = doc(db, 'certificates', chosenId);
      tx.set(counterRef, {
        currentNumber: chosenVal,
        count: chosenVal,
        year,
        updatedAt: serverTimestamp(),
      });

      tx.set(certRef, {
        certificateId: chosenId,
        studentId: student.studentId,
        studentCode: student.studentCode,
        studentName: student.fullName,
        college: student.college || 'Academic Institution',
        internshipDomain: student.internshipDomain,
        startDate: period.startIso,
        endDate: period.endIso,
        issueDate,
        paymentId: 'ADMIN_ISSUED',
        kind: 'INTERNSHIP',
        status: 'VERIFIED',
        downloadCount: 0,
        reissueCount: 0,
        issuedAt: serverTimestamp(),
      });

      tx.update(studentRef, {
        internshipStatus: 'completed',
        certificateStatus: 'Issued',
        certificateUnlocked: true,
        completionCertId: chosenId,
        certificateId: chosenId,
        updatedAt: serverTimestamp(),
      });

      return chosenId;
    });

    await recordAdminLog(
      adminEmail,
      'ISSUE_CERTIFICATE',
      'certificate',
      issuedCertId,
      `Issued certificate ${issuedCertId} to ${student.fullName} (${student.internshipDomain})`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `certificates/${issuedCertId || 'new'}`);
  }

  return {
    certificateId: issuedCertId,
    studentId: student.studentId,
    studentCode: student.studentCode,
    studentName: student.fullName,
    college: student.college || 'Academic Institution',
    internshipDomain: student.internshipDomain,
    startDate: period.startIso,
    endDate: period.endIso,
    issueDate,
    paymentId: 'ADMIN_ISSUED',
    kind: 'INTERNSHIP',
    status: 'VERIFIED',
    downloadCount: 0,
    reissueCount: 0,
  };
}

export async function adminLinkExistingCertificateToStudent(
  cert: CertificateRecord,
  student: InternshipStudent
): Promise<void> {
  const adminEmail = await requireAdminSession();

  if (cert.studentId !== student.studentId) {
    throw new Error('This certificate belongs to a different student account.');
  }
  if (cert.status !== 'VERIFIED') {
    throw new Error('Only VERIFIED certificates can be linked to a student account. Restore it first.');
  }

  const certId = cert.certificateId.trim();
  const isPaidCert = /^pay_[A-Za-z0-9]{10,40}$/.test(String(cert.paymentId || '').trim());
  const lorCode = /^CODEX-INT-/i.test(certId)
    ? certId.toUpperCase().replace(/^CODEX-INT-/i, 'CODEX-LOR-')
    : `CODEX-LOR-${new Date().getFullYear()}-${certId.replace(/[^A-Z0-9]/gi, '').slice(-6)}`;
  const issueDate = cert.issueDate || formatIsoDate(new Date());

  const studentRef = doc(db, 'internshipStudents', student.studentId);
  const path = `internshipStudents/${student.studentId}`;
  try {
    const patch: Record<string, unknown> = {
      internshipStatus: 'completed',
      certificatePreference: 'requested',
      certificateStatus: 'Issued',
      completionCertId: certId,
      certificateId: certId,
      certificateUnlocked: true,
      updatedAt: serverTimestamp(),
    };
    if (isPaidCert) {
      patch.paymentStatus = 'paid';
      patch.certificatePaymentStatus = 'paid';
      patch.lorUnlocked = true;
      patch.lorStatus = 'approved';
      patch.lorCode = student.lorCode || lorCode;
      patch.lorIssuedDate = student.lorIssuedDate || issueDate;
    }

    await updateDoc(studentRef, patch);

    if (isPaidCert) {
      try {
        const lorRef = doc(db, 'recommendationLetters', student.studentId);
        const lorSnap = await getDoc(lorRef);
        const period = computeInclusive30DayPeriod(
          student.internshipStartDate || cert.startDate || issueDate
        );
        if (!lorSnap.exists()) {
          await setDoc(lorRef, {
            lorId: student.studentId,
            lorCode: student.lorCode || lorCode,
            studentId: student.studentId,
            studentCode: student.studentCode,
            studentName: student.fullName,
            studentEmail: student.email,
            college: student.college || cert.college || 'Academic Institution',
            internshipDomain: student.internshipDomain,
            internshipStartDate: cert.startDate || period.startIso,
            internshipEndDate: cert.endDate || period.endIso,
            purpose: 'Internship Completion & Career Opportunities',
            studentNotes: '',
            status: 'approved',
            adminRemarks: 'Unlocked alongside verified completion certificate.',
            performanceSummary: `${student.fullName} successfully completed the structured ${student.internshipDomain} internship program at Codex Solutions and Technologies, fulfilling all assigned project submissions and completion milestones.`,
            issuedDate: student.lorIssuedDate || issueDate,
            reviewedBy: adminEmail,
            certificateId: certId,
            paymentId: cert.paymentId,
            approvedTasksCount: 5,
            approvedTaskTitles: [],
            autoUnlocked: true,
            requestedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch {
        // Non-blocking: student certificate unlock already succeeded
      }
    }

    await recordAdminLog(
      adminEmail,
      'LINK_CERTIFICATE_TO_STUDENT',
      'certificate',
      certId,
      `Linked existing certificate ${certId}${isPaidCert ? ' (paid)' : ''} to ${student.fullName}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminSetCertificateRecordStatus(
  certificateId: string,
  status: 'VERIFIED' | 'REVOKED'
): Promise<void> {
  const adminEmail = await requireAdminSession();
  const path = `certificates/${certificateId}`;
  try {
    const targetDocRef = await resolveAdminCertificateDocRef(certificateId);
    await updateDoc(targetDocRef, {
      status,
    });
    await recordAdminLog(
      adminEmail,
      status === 'REVOKED' ? 'REVOKE_CERTIFICATE' : 'RESTORE_CERTIFICATE',
      'certificate',
      certificateId,
      `Set certificate status to ${status}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminReissueCertificate(
  cert: CertificateRecord
): Promise<void> {
  const adminEmail = await requireAdminSession();
  const path = `certificates/${cert.certificateId}`;
  const today = new Date().toISOString().slice(0, 10);
  try {
    const targetDocRef = await resolveAdminCertificateDocRef(cert.certificateId);
    await updateDoc(targetDocRef, {
      status: 'VERIFIED',
      issueDate: today,
      reissueCount: Number(cert.reissueCount || 0) + 1,
    });
    await recordAdminLog(
      adminEmail,
      'REISSUE_CERTIFICATE',
      'certificate',
      cert.certificateId,
      `Reissued certificate #${Number(cert.reissueCount || 0) + 1} for ${cert.studentName}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminReviewNameCorrectionRequest(params: {
  requestId: string;
  decision: 'approved' | 'rejected';
  adminNote: string;
}): Promise<void> {
  const adminEmail = await requireAdminSession();
  const cleanRequestId = params.requestId.trim();
  const cleanNote = params.adminNote.trim().slice(0, 600);
  if (!cleanRequestId) {
    throw new Error('Name correction request ID is required.');
  }
  if (params.decision === 'rejected' && cleanNote.length < 3) {
    throw new Error(
      'Please enter a brief explanation note before rejecting a name correction request.'
    );
  }

  const reqRef = doc(db, 'certificateNameCorrections', cleanRequestId);
  try {
    const reqSnap = await getDoc(reqRef);
    if (!reqSnap.exists()) {
      throw new Error('Certificate name correction request not found.');
    }
    const reqData = reqSnap.data() as CertificateNameCorrectionRequest;
    if (reqData.status !== 'pending') {
      throw new Error(`This request has already been marked as ${reqData.status}.`);
    }

    const studentRef = doc(db, 'internshipStudents', reqData.studentId);
    const studentSnap = await getDoc(studentRef);
    const studentData = studentSnap.exists()
      ? (studentSnap.data() as InternshipStudent)
      : null;

    const batch = writeBatch(db);
    batch.update(reqRef, {
      status: params.decision,
      adminNote:
        cleanNote ||
        (params.decision === 'approved'
          ? 'Approved and applied to verified certificate record.'
          : ''),
      reviewedBy: adminEmail,
      reviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (studentData) {
      if (params.decision === 'approved') {
        batch.update(studentRef, {
          fullName: reqData.requestedName,
          activeNameCorrectionId: '',
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.update(studentRef, {
          activeNameCorrectionId: '',
          updatedAt: serverTimestamp(),
        });
      }
    }

    if (params.decision === 'approved') {
      const targetCertId =
        reqData.certificateId ||
        studentData?.completionCertId ||
        studentData?.certificateId ||
        '';
      if (targetCertId) {
        const certRef = await resolveAdminCertificateDocRef(targetCertId);
        const certSnap = await getDoc(certRef);
        if (certSnap.exists()) {
          const certData = certSnap.data() as CertificateRecord;
          const prevHistory = Array.isArray(certData.nameHistory)
            ? certData.nameHistory
            : [];
          const nextEntry: CertificateNameHistoryEntry = {
            previousName: reqData.previousName,
            updatedName: reqData.requestedName,
            correctedAt: new Date().toISOString(),
            correctedBy: adminEmail,
            requestId: cleanRequestId,
          };
          batch.update(certRef, {
            studentName: reqData.requestedName,
            reissueCount: Number(certData.reissueCount || 0) + 1,
            nameHistory: [...prevHistory, nextEntry].slice(-20),
            updatedAt: serverTimestamp(),
          });
        }
      }

      const lorRef = doc(db, 'recommendationLetters', reqData.studentId);
      const lorSnap = await getDoc(lorRef);
      if (lorSnap.exists()) {
        batch.update(lorRef, {
          studentName: reqData.requestedName,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();

    await recordAdminLog(
      adminEmail,
      params.decision === 'approved'
        ? 'APPROVE_NAME_CORRECTION'
        : 'REJECT_NAME_CORRECTION',
      params.decision === 'approved' ? 'certificate' : 'name_correction',
      reqData.certificateId || cleanRequestId,
      params.decision === 'approved'
        ? `Approved name change "${reqData.previousName}" -> "${reqData.requestedName}" (${cleanRequestId})`
        : `Rejected name change "${reqData.previousName}" -> "${reqData.requestedName}" (${cleanNote})`
    );
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `certificateNameCorrections/${cleanRequestId}`
    );
  }
}

export async function adminRespondToTicket(
  ticketId: string,
  status: TicketStatus,
  adminReply: string
): Promise<void> {
  const adminEmail = await requireAdminSession();
  const path = `supportTickets/${ticketId}`;
  const cleanReply = adminReply.trim().slice(0, 1000);
  try {
    const ticketRef = doc(db, 'supportTickets', ticketId);
    const snap = await getDoc(ticketRef);
    const existingData = snap.exists() ? (snap.data() as SupportTicket) : null;
    const baseMessages = Array.isArray(existingData?.messages) && existingData.messages.length > 0
      ? [...existingData.messages]
      : existingData
        ? [
            {
              sender: 'student' as const,
              text: existingData.message,
              sentAt: new Date().toISOString(),
            },
            ...(existingData.adminReply
              ? [
                  {
                    sender: 'admin' as const,
                    text: existingData.adminReply,
                    sentAt: new Date().toISOString(),
                  },
                ]
              : []),
          ]
        : [];
    if (cleanReply) {
      baseMessages.push({
        sender: 'admin',
        text: cleanReply,
        sentAt: new Date().toISOString(),
      });
    }
    await updateDoc(ticketRef, {
      status,
      adminReply: cleanReply || existingData?.adminReply || '',
      messages: baseMessages.slice(-30),
      updatedAt: serverTimestamp(),
    });
    await recordAdminLog(
      adminEmail,
      'RESPOND_SUPPORT_TICKET',
      'ticket',
      ticketId,
      `Updated ticket (${status}): ${(cleanReply || 'status updated').slice(0, 100)}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminSaveWebsiteSettings(
  settings: Omit<WebsiteSettings, 'updatedAt'>
): Promise<void> {
  const adminEmail = await requireAdminSession();
  const path = 'settings/public';
  try {
    await setDoc(doc(db, 'settings', 'public'), {
      certificateFeeInr: Number(settings.certificateFeeInr),
      domains: settings.domains
        .map((d) => d.trim())
        .filter(Boolean)
        .slice(0, 25),
      companyPhone: settings.companyPhone.trim().slice(0, 40),
      companyEmail: settings.companyEmail.trim().slice(0, 160),
      companyAddress: settings.companyAddress.trim().slice(0, 300),
      companyWebsite: settings.companyWebsite.trim().slice(0, 160),
      signatoryName: settings.signatoryName.trim().slice(0, 80),
      signatoryTitle: settings.signatoryTitle.trim().slice(0, 80),
      certificateSubtitle: settings.certificateSubtitle.trim().slice(0, 160),
      updatedAt: serverTimestamp(),
    });
    await recordAdminLog(
      adminEmail,
      'UPDATE_WEBSITE_SETTINGS',
      'settings',
      'public',
      `Fee ₹${settings.certificateFeeInr}, ${settings.domains.length} domains, signatory ${settings.signatoryName}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function apiFetchPublicLiveRegistrations(): Promise<PublicLiveRegistrationsResponse> {
  const safeFallback: PublicLiveRegistrationsResponse = {
    enabled: true,
    frequencySeconds: DEFAULT_LIVE_NOTIFICATION_SETTINGS.frequencySeconds,
    allowApplicantNames: false,
    registrations: [],
    sourceStatus: 'unavailable',
  };
  try {
    const res = await fetch('/api/public/live-registrations', {
      method: 'GET',
      cache: 'no-store',
    });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return safeFallback;
    }
    const data = (await res.json()) as Partial<PublicLiveRegistrationsResponse>;
    return {
      enabled: typeof data.enabled === 'boolean' ? data.enabled : true,
      frequencySeconds:
        typeof data.frequencySeconds === 'number' &&
        Number.isFinite(data.frequencySeconds)
          ? Math.max(8, Math.min(120, Math.round(data.frequencySeconds)))
          : DEFAULT_LIVE_NOTIFICATION_SETTINGS.frequencySeconds,
      allowApplicantNames: Boolean(data.allowApplicantNames),
      registrations: Array.isArray(data.registrations)
        ? data.registrations.filter(
            (item) =>
              item &&
              typeof item.id === 'string' &&
              typeof item.domain === 'string' &&
              item.domain.trim().length > 0 &&
              typeof item.registeredAt === 'string'
          )
        : [],
      sourceStatus:
        typeof data.sourceStatus === 'string' ? data.sourceStatus : 'live_firestore',
    };
  } catch {
    return safeFallback;
  }
}

export async function adminFetchLiveNotificationSettings(): Promise<{
  settings: LiveNotificationSettings;
  persistenceMode: string;
}> {
  await requireAdminSession();
  const idToken = await auth.currentUser?.getIdToken();
  if (!idToken) {
    throw new Error('Administrator Firebase ID token unavailable.');
  }

  const res = await fetch('/api/admin/live-notifications-settings', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
    cache: 'no-store',
  });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    data = {};
  }
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : 'Could not load live notification settings.'
    );
  }
  return {
    settings: normalizeLiveNotificationSettings(data.settings),
    persistenceMode:
      typeof data.persistenceMode === 'string' ? data.persistenceMode : 'firestore',
  };
}

export async function adminSaveLiveNotificationSettings(
  settings: Omit<LiveNotificationSettings, 'updatedAt'>
): Promise<{ settings: LiveNotificationSettings; persistenceMode: string }> {
  await requireAdminSession();
  const idToken = await auth.currentUser?.getIdToken();
  if (!idToken) {
    throw new Error('Administrator Firebase ID token unavailable.');
  }

  const res = await fetch('/api/admin/live-notifications-settings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(settings),
  });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    data = {};
  }
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : 'Could not save live notification settings.'
    );
  }
  return {
    settings: normalizeLiveNotificationSettings(data.settings),
    persistenceMode:
      typeof data.persistenceMode === 'string' ? data.persistenceMode : 'firestore',
  };
}

export async function apiFetchRewardsPopupSettings(): Promise<RewardsPopupSettings> {
  try {
    const res = await fetch('/api/public/rewards-popup', {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) {
      return cloneDefaultRewardsPopupSettings();
    }
    const text = await res.text();
    const data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    return normalizeRewardsPopupSettings(data.settings);
  } catch {
    return cloneDefaultRewardsPopupSettings();
  }
}

export async function adminFetchRewardsPopupSettings(): Promise<{
  settings: RewardsPopupSettings;
  persistenceMode: string;
}> {
  await requireAdminSession();
  const idToken = await auth.currentUser?.getIdToken();
  if (!idToken) {
    throw new Error('Administrator Firebase ID token unavailable.');
  }

  const res = await fetch('/api/admin/rewards-popup-settings', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
    cache: 'no-store',
  });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    data = {};
  }
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : 'Could not load rewards popup settings.'
    );
  }
  return {
    settings: normalizeRewardsPopupSettings(data.settings),
    persistenceMode:
      typeof data.persistenceMode === 'string' ? data.persistenceMode : 'firestore',
  };
}

export async function adminSaveRewardsPopupSettings(
  settings: Omit<RewardsPopupSettings, 'updatedAt'>
): Promise<{ settings: RewardsPopupSettings; persistenceMode: string }> {
  await requireAdminSession();
  const idToken = await auth.currentUser?.getIdToken();
  if (!idToken) {
    throw new Error('Administrator Firebase ID token unavailable.');
  }

  const res = await fetch('/api/admin/rewards-popup-settings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(settings),
  });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    data = {};
  }
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : 'Could not save rewards popup settings.'
    );
  }
  return {
    settings: normalizeRewardsPopupSettings(data.settings),
    persistenceMode:
      typeof data.persistenceMode === 'string' ? data.persistenceMode : 'firestore',
  };
}

// ---------------------------------------------------------------------------
// Authorized Emails / Mobile Numbers Access Control
// ---------------------------------------------------------------------------

export async function apiFetchPublicAccessPolicy(): Promise<PublicAccessPolicy> {
  try {
    const res = await fetch('/api/public/access-policy', {
      cache: 'no-store',
    });
    if (!res.ok) {
      return DEFAULT_PUBLIC_ACCESS_POLICY;
    }
    const data = (await res.json()) as Partial<PublicAccessPolicy>;
    return {
      restrictToAuthorized:
        typeof data.restrictToAuthorized === 'boolean'
          ? data.restrictToAuthorized
          : DEFAULT_PUBLIC_ACCESS_POLICY.restrictToAuthorized,
    };
  } catch {
    return DEFAULT_PUBLIC_ACCESS_POLICY;
  }
}

export async function adminFetchAccessControlSettings(): Promise<{
  settings: AccessControlSettings;
  envOverrides: { emailsCount: number; phonesCount: number };
  persistenceMode: string;
}> {
  await requireAdminSession();
  const idToken = await auth.currentUser?.getIdToken();
  if (!idToken) {
    throw new Error('Administrator Firebase ID token unavailable.');
  }

  const res = await fetch('/api/admin/access-control', {
    cache: 'no-store',
    headers: { Authorization: `Bearer ${idToken}` },
  });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    data = {};
  }
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : 'Could not load access control settings.'
    );
  }
  const envObj =
    data.envOverrides && typeof data.envOverrides === 'object'
      ? (data.envOverrides as { emailsCount?: number; phonesCount?: number })
      : {};
  return {
    settings: normalizeAccessControlSettings(
      data.settings || DEFAULT_ACCESS_CONTROL_SETTINGS
    ),
    envOverrides: {
      emailsCount: Number(envObj.emailsCount || 0),
      phonesCount: Number(envObj.phonesCount || 0),
    },
    persistenceMode:
      typeof data.persistenceMode === 'string' ? data.persistenceMode : 'firestore',
  };
}

export async function adminSaveAccessControlSettings(
  settings: Omit<AccessControlSettings, 'updatedAt'>
): Promise<{ settings: AccessControlSettings; persistenceMode: string }> {
  await requireAdminSession();
  const idToken = await auth.currentUser?.getIdToken();
  if (!idToken) {
    throw new Error('Administrator Firebase ID token unavailable.');
  }

  const res = await fetch('/api/admin/access-control', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(settings),
  });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    data = {};
  }
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : 'Could not save access control settings.'
    );
  }
  return {
    settings: normalizeAccessControlSettings(data.settings),
    persistenceMode:
      typeof data.persistenceMode === 'string' ? data.persistenceMode : 'firestore',
  };
}

// ---------------------------------------------------------------------------
// Public Consultation & Business Inquiries (Firestore-backed)
// ---------------------------------------------------------------------------

export async function submitConsultationRequest(payload: {
  fullName: string;
  email: string;
  company?: string;
  details?: string;
  sourcePage?: string;
}): Promise<{ requestId: string }> {
  if (!hasValidFirebaseConfig()) {
    throw new Error(
      'Firebase configuration is missing or incomplete. Unable to save your consultation request.'
    );
  }

  const fullName = payload.fullName.replace(/\s+/g, ' ').trim().slice(0, 120);
  const email = normalizeEmail(payload.email).slice(0, 160);
  const company = (payload.company || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  const details = (payload.details || '').trim().slice(0, 2000);
  const sourcePage = (payload.sourcePage || 'landing_consultation')
    .trim()
    .slice(0, 80) || 'landing_consultation';

  if (fullName.length < 2) {
    throw new Error('Please enter your full name (at least 2 characters).');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please enter a valid email address.');
  }
  if (details.length > 0 && details.length < 3) {
    throw new Error('Please provide a brief summary of your project or inquiry details.');
  }

  const requestId = `CON-${Date.now()}-${randomHex(3).toUpperCase()}`;
  const path = `consultation_requests/${requestId}`;

  try {
    await setDoc(doc(db, 'consultation_requests', requestId), {
      requestId,
      fullName,
      email,
      company,
      details,
      sourcePage,
      status: 'NEW' as ConsultationStatus,
      adminNotes: '',
      reviewedBy: '',
      submittedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { requestId };
  } catch (directErr) {
    console.error('Direct Firestore consultation_requests create failed:', {
      path,
      error: directErr,
    });
    try {
      const res = await fetch('/api/public/consultation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId,
          fullName,
          email,
          company,
          details,
          sourcePage,
        }),
      });
      const text = await res.text();
      let data: Record<string, unknown> = {};
      try {
        data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
      } catch {
        data = {};
      }
      if (!res.ok || data.ok !== true) {
        throw new Error(
          typeof data.error === 'string' && data.error.trim()
            ? data.error
            : `Consultation submission failed (HTTP ${res.status}).`
        );
      }
      return {
        requestId:
          typeof data.requestId === 'string' && data.requestId.trim()
            ? data.requestId
            : requestId,
      };
    } catch (apiErr) {
      console.error('Consultation API submission failed:', apiErr);
      throw formatStudentFirestoreError(
        directErr,
        apiErr instanceof Error && apiErr.message
          ? apiErr.message
          : 'Unable to save your consultation request right now. Please try again.'
      );
    }
  }
}

export async function adminFetchConsultationRequests(): Promise<
  ConsultationRequest[]
> {
  await requireAdminSession();
  const path = 'consultation_requests';
  try {
    const q = query(
      collection(db, 'consultation_requests'),
      orderBy('submittedAt', 'desc'),
      limit(300)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ConsultationRequest);
  } catch (error) {
    try {
      const fallbackSnap = await getDocs(
        query(collection(db, 'consultation_requests'), limit(300))
      );
      return fallbackSnap.docs
        .map((d) => d.data() as ConsultationRequest)
        .sort((a, b) => toEpochMs(b.submittedAt) - toEpochMs(a.submittedAt));
    } catch {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }
}

export async function adminUpdateConsultationRequest(params: {
  requestId: string;
  status: ConsultationStatus;
  adminNotes: string;
}): Promise<void> {
  const adminEmail = await requireAdminSession();
  const cleanId = params.requestId.trim();
  const cleanNotes = params.adminNotes.trim().slice(0, 1500);
  if (!cleanId) {
    throw new Error('Consultation request ID is required.');
  }
  if (!['NEW', 'IN_PROGRESS', 'COMPLETED'].includes(params.status)) {
    throw new Error('Invalid consultation status.');
  }
  const path = `consultation_requests/${cleanId}`;
  try {
    await updateDoc(doc(db, 'consultation_requests', cleanId), {
      status: params.status,
      adminNotes: cleanNotes,
      reviewedBy: adminEmail,
      updatedAt: serverTimestamp(),
    });
    await recordAdminLog(
      adminEmail,
      'UPDATE_CONSULTATION',
      'consultation',
      cleanId,
      `Set consultation status to ${params.status}${cleanNotes ? ` | Notes updated` : ''}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteConsultationRequest(
  requestId: string
): Promise<void> {
  const adminEmail = await requireAdminSession();
  const cleanId = requestId.trim();
  if (!cleanId) {
    throw new Error('Consultation request ID is required.');
  }
  const path = `consultation_requests/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'consultation_requests', cleanId));
    await recordAdminLog(
      adminEmail,
      'DELETE_CONSULTATION',
      'consultation',
      cleanId,
      `Deleted consultation inquiry ${cleanId}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}


