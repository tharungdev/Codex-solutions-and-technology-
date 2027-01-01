import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, {
  type ErrorRequestHandler,
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import { cert, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import embeddedAppletConfig from '../firebase-applet-config.json';
import {
  CODEX_ENTERPRISE,
  computeInclusive30DayPeriod,
  getModulesForDomain,
  normalizeCertificateId,
  normalizeCompanyEmail,
} from '../src/data/curriculum.ts';
import { INTERNSHIP_DOMAINS } from '../src/types.ts';
import {
  DEFAULT_LIVE_NOTIFICATION_SETTINGS,
  buildSanitizedRegistrationItem,
  normalizeLiveNotificationSettings,
  type LiveNotificationSettings,
  type PublicLiveRegistrationItem,
  type PublicLiveRegistrationsResponse,
} from '../src/utils/liveNotifications.ts';
import {
  cloneDefaultRewardsPopupSettings,
  normalizeRewardsPopupSettings,
  type RewardsPopupSettings,
} from '../src/utils/rewardsPopup.ts';
import {
  DEFAULT_ACCESS_CONTROL_SETTINGS,
  normalizeAccessControlSettings,
  toPublicAccessPolicy,
  type AccessControlSettings,
} from '../src/utils/accessControl.ts';
import { checkRateLimit } from '../worker/rateLimit.ts';

const BASELINE_AUTHORIZED_EMAILS: readonly string[] = [];
const BASELINE_AUTHORIZED_PHONES: readonly string[] = [];

function mergeAllowlistCsv(
  baseEntries: readonly string[],
  envCsv?: string
): string {
  const fromEnv =
    typeof envCsv === 'string'
      ? envCsv
          .split(/[,;\r\n]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
  return Array.from(new Set<string>([...baseEntries, ...fromEnv])).join(',');
}

function loadLocalDotEnv(): void {
  try {
    const envPath = path.resolve(process.cwd(), '.env');
    if (!fs.existsSync(envPath)) return;
    const raw = fs.readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      if (key && process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  } catch {
    // Ignore local .env read errors in serverless runtime
  }
}

loadLocalDotEnv();

interface FirebaseAppletConfig {
  projectId: string;
  apiKey?: string;
  firestoreDatabaseId?: string;
}

function cleanEnvValue(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  let val = raw.trim();
  if (
    (val.startsWith('"') && val.endsWith('"')) ||
    (val.startsWith("'") && val.endsWith("'"))
  ) {
    val = val.slice(1, -1).trim();
  }
  return val;
}

const RAZORPAY_KEY_ID_REGEX = /^rzp_(test|live)_[A-Za-z0-9]+$/;

export function getRazorpayCredentials(): {
  keyId: string;
  keySecret: string;
  configured: boolean;
  hasKeyId: boolean;
  hasKeySecret: boolean;
  keyIdValid: boolean;
  swapped: boolean;
} {
  const rawKeyId = cleanEnvValue(
    process.env.RAZORPAY_KEY_ID ||
      process.env.VITE_RAZORPAY_KEY_ID ||
      process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
      process.env.RAZORPAY_ID ||
      process.env.RAZORPAY_KEY
  );
  const rawKeySecret = cleanEnvValue(
    process.env.RAZORPAY_KEY_SECRET ||
      process.env.VITE_RAZORPAY_KEY_SECRET ||
      process.env.RAZORPAY_SECRET ||
      process.env.RAZORPAY_SECRET_KEY
  );
  const hasKeyId = Boolean(rawKeyId);
  const hasKeySecret = Boolean(rawKeySecret);

  // Detect if RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET were accidentally swapped in environment variables
  if (
    rawKeyId &&
    rawKeySecret &&
    !RAZORPAY_KEY_ID_REGEX.test(rawKeyId) &&
    RAZORPAY_KEY_ID_REGEX.test(rawKeySecret)
  ) {
    return {
      keyId: rawKeySecret,
      keySecret: rawKeyId,
      configured: true,
      hasKeyId,
      hasKeySecret,
      keyIdValid: true,
      swapped: true,
    };
  }

  // Never expose a non-rzp_* string publicly (could be a Key Secret pasted into RAZORPAY_KEY_ID)
  if (!RAZORPAY_KEY_ID_REGEX.test(rawKeyId)) {
    return {
      keyId: '',
      keySecret: '',
      configured: false,
      hasKeyId,
      hasKeySecret,
      keyIdValid: false,
      swapped: false,
    };
  }

  return {
    keyId: rawKeyId,
    keySecret: rawKeySecret,
    configured: Boolean(rawKeyId && rawKeySecret),
    hasKeyId,
    hasKeySecret,
    keyIdValid: true,
    swapped: false,
  };
}

function loadFirebaseAppletConfig(): FirebaseAppletConfig {
  const embeddedProjectId =
    cleanEnvValue(process.env.FIREBASE_PROJECT_ID) ||
    (typeof embeddedAppletConfig?.projectId === 'string' &&
    embeddedAppletConfig.projectId
      ? embeddedAppletConfig.projectId.trim()
      : 'codex-solutions-live');
  const embeddedApiKey =
    cleanEnvValue(process.env.FIREBASE_WEB_API_KEY) ||
    (typeof embeddedAppletConfig?.apiKey === 'string' &&
    embeddedAppletConfig.apiKey
      ? embeddedAppletConfig.apiKey.trim()
      : '');
  const embeddedDbId =
    typeof embeddedAppletConfig?.firestoreDatabaseId === 'string' &&
    embeddedAppletConfig.firestoreDatabaseId
      ? embeddedAppletConfig.firestoreDatabaseId.trim()
      : '(default)';

  try {
    const candidates = [
      path.resolve(process.cwd(), 'firebase-applet-config.json'),
      path.resolve(
        path.dirname(fileURLToPath(import.meta.url)),
        '../firebase-applet-config.json'
      ),
    ];

    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        const parsed = JSON.parse(
          fs.readFileSync(candidate, 'utf8')
        ) as FirebaseAppletConfig;
        if (parsed && typeof parsed.projectId === 'string' && parsed.projectId) {
          return {
            projectId: parsed.projectId.trim() || embeddedProjectId,
            apiKey: parsed.apiKey?.trim() || embeddedApiKey || undefined,
            firestoreDatabaseId: parsed.firestoreDatabaseId?.trim() || embeddedDbId,
          };
        }
      }
    }
  } catch {
    // Use embedded configuration fallback
  }

  return {
    projectId: embeddedProjectId,
    apiKey: embeddedApiKey || undefined,
    firestoreDatabaseId: embeddedDbId,
  };
}

function normalizePrivateKey(raw: string): string {
  const clean = cleanEnvValue(raw);
  return clean.replace(/\\n/g, '\n');
}

const firebaseConfig = loadFirebaseAppletConfig();

const FIRESTORE_DB_ID =
  firebaseConfig.firestoreDatabaseId &&
  firebaseConfig.firestoreDatabaseId !== '(default)'
    ? firebaseConfig.firestoreDatabaseId
    : '(default)';
const FIRESTORE_REST_BASE = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${FIRESTORE_DB_ID}`;
const FIRESTORE_DOC_PREFIX = `projects/${firebaseConfig.projectId}/databases/${FIRESTORE_DB_ID}/documents`;

let hasExplicitAdminCreds = false;
let adminFirestoreDisabled = false;

function initFirebaseAdminApp() {
  if (getApps().length > 0) {
    return getApp();
  }

  const targetProjectId = firebaseConfig.projectId || 'codex-solutions-live';
  const expectedDomain = `@${targetProjectId}.iam.gserviceaccount.com`;

  const serviceAccountJson = cleanEnvValue(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  if (serviceAccountJson) {
    try {
      const parsed = JSON.parse(serviceAccountJson) as {
        project_id?: string;
        client_email?: string;
        private_key?: string;
      };
      const matchesProject =
        (!parsed.project_id || parsed.project_id.trim() === targetProjectId) &&
        typeof parsed.client_email === 'string' &&
        parsed.client_email.endsWith(expectedDomain);

      if (matchesProject && parsed.client_email && parsed.private_key) {
        const appInstance = initializeApp({
          credential: cert({
            projectId: targetProjectId,
            clientEmail: parsed.client_email,
            privateKey: normalizePrivateKey(parsed.private_key),
          }),
          projectId: targetProjectId,
        });
        hasExplicitAdminCreds = true;
        return appInstance;
      }
    } catch (err) {
      console.error('Ignoring invalid FIREBASE_SERVICE_ACCOUNT_JSON:', err);
    }
  }

  const clientEmail = cleanEnvValue(process.env.FIREBASE_CLIENT_EMAIL);
  const privateKey = cleanEnvValue(process.env.FIREBASE_PRIVATE_KEY);

  if (clientEmail && privateKey && clientEmail.endsWith(expectedDomain)) {
    try {
      const appInstance = initializeApp({
        credential: cert({
          projectId: targetProjectId,
          clientEmail,
          privateKey: normalizePrivateKey(privateKey),
        }),
        projectId: targetProjectId,
      });
      hasExplicitAdminCreds = true;
      return appInstance;
    } catch (err) {
      console.error('Ignoring invalid FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY:', err);
    }
  }

  // Without verified service account credentials for targetProjectId, disable Admin SDK Firestore calls immediately
  // so Vercel Serverless Functions never hang on gRPC timeouts or query a mismatched project, and always use fast Firestore REST.
  if (!hasExplicitAdminCreds) {
    adminFirestoreDisabled = true;
  }

  return initializeApp({ projectId: targetProjectId });
}

const adminApp = initFirebaseAdminApp();
const adminAuth = getAuth(adminApp);
const adminDb =
  firebaseConfig.firestoreDatabaseId &&
  firebaseConfig.firestoreDatabaseId !== '(default)'
    ? getFirestore(adminApp, firebaseConfig.firestoreDatabaseId)
    : getFirestore(adminApp);

function canUseAdminFirestore(): boolean {
  return !adminFirestoreDisabled;
}

function deriveStableSessionSecret(): string {
  const configured = cleanEnvValue(process.env.CODEX_SESSION_SECRET);
  if (configured) return configured;
  const entropySource = [
    cleanEnvValue(process.env.FIREBASE_PRIVATE_KEY),
    cleanEnvValue(process.env.FIREBASE_SERVICE_ACCOUNT_JSON),
    cleanEnvValue(process.env.RAZORPAY_KEY_SECRET),
  ]
    .filter(Boolean)
    .join('|');
  if (entropySource) {
    return crypto
      .createHmac('sha256', entropySource)
      .update('codex-student-session-v1')
      .digest('hex');
  }
  return crypto.randomBytes(32).toString('hex');
}

const SESSION_SECRET = deriveStableSessionSecret();

const DEFAULT_SETTINGS = {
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

interface StudentTokenPayload {
  studentId: string;
  email: string;
  exp: number;
  iat?: number;
  typ?: 'access' | 'refresh';
  remember?: boolean;
}

const STUDENT_ACCESS_TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const STUDENT_REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const STUDENT_SESSION_COOKIE_NAME = 'codex_student_session';

interface AuthenticatedStudentRequest extends Request {
  studentAuth?: StudentTokenPayload;
}

function isPermissionDeniedError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const anyErr = err as { code?: unknown; message?: unknown };
  const msg = String(anyErr.message || '');
  return (
    anyErr.code === 7 ||
    anyErr.code === 16 ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('UNAUTHENTICATED') ||
    msg.includes('Could not load the default credentials') ||
    msg.includes('Unable to detect a Project Id') ||
    msg.includes('metadata')
  );
}

function respondFirestoreError(res: Response, err: unknown, fallback: string) {
  if (isPermissionDeniedError(err)) {
    adminFirestoreDisabled = true;
    return res.status(503).json({
      code: 'FIRESTORE_IAM_REQUIRED',
      error:
        'Server-side Firestore access requires Firebase Admin credentials for project ' +
        firebaseConfig.projectId +
        '. Configure FIREBASE_SERVICE_ACCOUNT_JSON (or FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY) in server environment variables.',
    });
  }
  console.error(fallback, err);
  const detail =
    err instanceof Error && err.message && !err.message.includes('private_key')
      ? err.message
      : fallback;
  return res.status(500).json({ error: detail || fallback });
}

function normalizeEmail(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase();
}

function normalizeMobile(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\s()-]/g, '').trim();
}

function mobileMatches(stored: string, provided: string): boolean {
  const a = normalizeMobile(stored);
  const b = normalizeMobile(provided);
  if (!a || !b) return false;

  const hash = (v: string) => crypto.createHash('sha256').update(v).digest();
  if (crypto.timingSafeEqual(hash(a), hash(b))) return true;

  const digitsA = a.replace(/\D/g, '');
  const digitsB = b.replace(/\D/g, '');
  if (digitsA.length >= 10 && digitsB.length >= 10) {
    const tailA = digitsA.slice(-10);
    const tailB = digitsB.slice(-10);
    return crypto.timingSafeEqual(hash(tailA), hash(tailB));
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

// ---------------------------------------------------------------------------
// Firestore REST Helpers (Fast HTTP access without requiring gRPC / Service Account)
// ---------------------------------------------------------------------------

function decodeFsValue(val: Record<string, unknown> | undefined): unknown {
  if (!val || typeof val !== 'object') return null;
  if ('stringValue' in val) return String(val.stringValue);
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('nullValue' in val) return null;
  if ('timestampValue' in val) {
    const dt = new Date(String(val.timestampValue));
    return Number.isNaN(dt.getTime())
      ? null
      : { seconds: Math.floor(dt.getTime() / 1000), nanoseconds: 0 };
  }
  if ('arrayValue' in val) {
    const arrVal = val.arrayValue as { values?: Array<Record<string, unknown>> };
    return Array.isArray(arrVal?.values)
      ? arrVal.values.map((item) => decodeFsValue(item))
      : [];
  }
  if ('mapValue' in val) {
    const mapVal = val.mapValue as { fields?: Record<string, Record<string, unknown>> };
    const out: Record<string, unknown> = {};
    if (mapVal?.fields) {
      for (const [k, v] of Object.entries(mapVal.fields)) {
        out[k] = decodeFsValue(v);
      }
    }
    return out;
  }
  return null;
}

function encodeFsValue(value: unknown): Record<string, unknown> {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') {
    return Number.isInteger(value)
      ? { integerValue: String(value) }
      : { doubleValue: value };
  }
  if (typeof value === 'string') return { stringValue: value };
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map((v) => encodeFsValue(v)) } };
  }
  if (typeof value === 'object') {
    const fields: Record<string, Record<string, unknown>> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) fields[k] = encodeFsValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}

function encodeFsFields(
  obj: Record<string, unknown>
): Record<string, Record<string, unknown>> {
  const fields: Record<string, Record<string, unknown>> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) fields[k] = encodeFsValue(v);
  }
  return fields;
}

async function fsRestGetDoc(
  collectionName: string,
  docId: string
): Promise<Record<string, unknown> | null> {
  if (!firebaseConfig.apiKey || !/^[a-zA-Z0-9_\-]{1,128}$/.test(docId)) {
    return null;
  }
  const url = `${FIRESTORE_REST_BASE}/documents/${encodeURIComponent(
    collectionName
  )}/${encodeURIComponent(docId)}?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
  const res = await fetch(url);
  if (res.status === 404) return null;
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(
      `Firestore REST GET ${collectionName}/${docId} failed (${res.status}): ${body}`
    );
  }
  const json = (await res.json()) as {
    fields?: Record<string, Record<string, unknown>>;
  };
  const out: Record<string, unknown> = {};
  if (json.fields) {
    for (const [k, v] of Object.entries(json.fields)) {
      out[k] = decodeFsValue(v);
    }
  }
  return out;
}

async function fsRestCommit(writes: Array<Record<string, unknown>>): Promise<void> {
  if (!firebaseConfig.apiKey) {
    throw new Error('Firebase Web API key missing in firebase-applet-config.json.');
  }
  const url = `${FIRESTORE_REST_BASE}/documents:commit?key=${encodeURIComponent(
    firebaseConfig.apiKey
  )}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ writes }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Firestore REST commit failed (${res.status}): ${errText}`);
  }
}

const studentTaskMemoryStore = new Map<string, Record<string, unknown>>();
const studentMemoryStore = new Map<string, Record<string, unknown>>();
const certificateMemoryStore = new Map<string, Record<string, unknown>>();
const lorMemoryStore = new Map<string, Record<string, unknown>>();
const nameCorrectionMemoryStore = new Map<string, Record<string, unknown>>();
const paymentMemoryStore = new Map<string, Array<Record<string, unknown>>>();
const studentPendingOrderStore = new Map<string, string>();

async function generateUniqueRestCertificateId(): Promise<string> {
  const year = new Date().getFullYear();
  const baseCount = certificateMemoryStore.size + 1;
  for (let offset = 0; offset < 50; offset++) {
    const num = baseCount + offset;
    const candidate = `CODEX-INT-${year}-${String(num).padStart(5, '0')}`;
    if (certificateMemoryStore.has(candidate)) continue;
    const existing = await fsRestGetDoc('certificates', candidate).catch(() => null);
    if (!existing) return candidate;
  }
  const fallback = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CODEX-INT-${year}-${fallback}`;
}

async function getStudentAndTasksWithFallback(studentId: string): Promise<{
  studentData: Record<string, unknown> | null;
  tasksList: Array<Record<string, unknown>>;
  adminAvailable: boolean;
}> {
  let studentData: Record<string, unknown> | null = null;
  let tasksList: Array<Record<string, unknown>> = [];
  let adminAvailable = canUseAdminFirestore();

  if (adminAvailable) {
    try {
      const [studentSnap, tasksSnap] = await Promise.all([
        adminDb.collection('internshipStudents').doc(studentId).get(),
        adminDb
          .collection('taskSubmissions')
          .where('studentId', '==', studentId)
          .limit(20)
          .get(),
      ]);
      if (studentSnap.exists) {
        studentData = studentSnap.data() as Record<string, unknown>;
      }
      tasksList = tasksSnap.docs.map((d) => d.data() as Record<string, unknown>);
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        adminFirestoreDisabled = true;
      }
      adminAvailable = false;
    }
  }

  if (!studentData) {
    const restStudent = await fsRestGetDoc('internshipStudents', studentId).catch(
      () => null
    );
    studentData = restStudent || studentMemoryStore.get(studentId) || null;
  }

  if (tasksList.length < 5) {
    const taskDocs = await Promise.all(
      [1, 2, 3, 4, 5].map(async (order) => {
        const subId = `${studentId}_module_${order}`;
        const restTask = await fsRestGetDoc('taskSubmissions', subId).catch(() => null);
        if (restTask) return restTask;
        return studentTaskMemoryStore.get(subId) || null;
      })
    );
    const filtered = taskDocs.filter(
      (t): t is Record<string, unknown> => t !== null && typeof t === 'object'
    );
    if (filtered.length > 0) {
      tasksList = filtered;
    }
  }

  return { studentData, tasksList, adminAvailable };
}

async function loadStudentBundle(studentId: string) {
  const [
    studentSnap,
    tasksSnap,
    paymentsSnap,
    certsSnap,
    lorSnap,
    ticketsSnap,
    correctionsSnap,
  ] = await Promise.all([
    adminDb.collection('internshipStudents').doc(studentId).get(),
    adminDb
      .collection('taskSubmissions')
      .where('studentId', '==', studentId)
      .limit(20)
      .get(),
    adminDb
      .collection('payments')
      .where('studentId', '==', studentId)
      .limit(20)
      .get(),
    adminDb
      .collection('certificates')
      .where('studentId', '==', studentId)
      .limit(10)
      .get(),
    adminDb.collection('recommendationLetters').doc(studentId).get(),
    adminDb
      .collection('supportTickets')
      .where('studentId', '==', studentId)
      .limit(25)
      .get(),
    adminDb
      .collection('certificateNameCorrections')
      .where('studentId', '==', studentId)
      .limit(20)
      .get(),
  ]);

  if (!studentSnap.exists) return null;

  const student = serializeDoc(studentSnap.data()!);
  const tasks = tasksSnap.docs
    .map((d) => serializeDoc(d.data()))
    .sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
  const payments = paymentsSnap.docs
    .map((d) => serializeDoc(d.data()))
    .sort((a, b) => {
      const sa = Number((a.createdAt as { seconds?: number } | undefined)?.seconds || 0);
      const sb = Number((b.createdAt as { seconds?: number } | undefined)?.seconds || 0);
      return sb - sa;
    });
  const certificates = certsSnap.docs.map((d) => serializeDoc(d.data()));
  const certificate = certificates[0] || null;
  const lor = lorSnap.exists ? serializeDoc(lorSnap.data()!) : null;
  const tickets = ticketsSnap.docs
    .map((d) => serializeDoc(d.data()))
    .sort((a, b) => {
      const sa = Number((a.createdAt as { seconds?: number } | undefined)?.seconds || 0);
      const sb = Number((b.createdAt as { seconds?: number } | undefined)?.seconds || 0);
      return sb - sa;
    });
  const nameCorrections = correctionsSnap.docs
    .map((d) => serializeDoc(d.data()))
    .sort((a, b) => {
      const sa = Number((a.submittedAt as { seconds?: number } | undefined)?.seconds || 0);
      const sb = Number((b.submittedAt as { seconds?: number } | undefined)?.seconds || 0);
      return sb - sa;
    });

  return { student, tasks, payments, certificate, lor, tickets, nameCorrections };
}

async function loadStudentBundleWithFallback(studentId: string) {
  let bundle: {
    student: Record<string, unknown>;
    tasks: Array<Record<string, unknown>>;
    payments: Array<Record<string, unknown>>;
    certificate: Record<string, unknown> | null;
    lor: Record<string, unknown> | null;
    tickets: Array<Record<string, unknown>>;
    nameCorrections: Array<Record<string, unknown>>;
  } | null = null;

  if (canUseAdminFirestore()) {
    try {
      bundle = await loadStudentBundle(studentId);
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        adminFirestoreDisabled = true;
      }
    }
  }

  if (!bundle) {
    const restStudent = await fsRestGetDoc('internshipStudents', studentId).catch(
      () => null
    );
    const student = restStudent || studentMemoryStore.get(studentId) || null;
    if (!student) return null;

    const taskResults = await Promise.all(
      [1, 2, 3, 4, 5].map(async (order) => {
        const subId = `${studentId}_module_${order}`;
        const restTask = await fsRestGetDoc('taskSubmissions', subId).catch(() => null);
        if (restTask) return restTask;
        return studentTaskMemoryStore.get(subId) || null;
      })
    );
    const tasks = taskResults
      .filter((t): t is Record<string, unknown> => t !== null && typeof t === 'object')
      .sort((a, b) => Number(a.order || 0) - Number(b.order || 0));

    let certificate: Record<string, unknown> | null = null;
    const certId =
      typeof student.completionCertId === 'string' && student.completionCertId.trim()
        ? student.completionCertId.trim()
        : typeof student.certificateId === 'string' && student.certificateId.trim()
        ? student.certificateId.trim()
        : '';
    if (certId) {
      const normalized = normalizeCertificateId(certId);
      const candidates = Array.from(
        new Set([normalized, certId, normalized.replace(/[\/\-]/g, '_')])
      ).filter((c) => /^[a-zA-Z0-9_\-]{1,64}$/.test(c));
      for (const candidate of candidates) {
        const docData = await fsRestGetDoc('certificates', candidate).catch(() => null);
        if (docData) {
          certificate = docData;
          break;
        }
        if (certificateMemoryStore.has(candidate)) {
          certificate = certificateMemoryStore.get(candidate) || null;
          break;
        }
      }
    }

    const ticketIds = Array.isArray(student.ticketIds) ? student.ticketIds.map(String) : [];
    const ticketResults = await Promise.all(
      ticketIds.map((tid) => fsRestGetDoc('supportTickets', tid).catch(() => null))
    );
    const tickets = ticketResults
      .filter((t): t is Record<string, unknown> => t !== null)
      .reverse();

    const payments = paymentMemoryStore.get(studentId) || [];
    const restLor = await fsRestGetDoc('recommendationLetters', studentId).catch(
      () => null
    );
    const lor = restLor || lorMemoryStore.get(studentId) || null;

    const correctionIds = Array.isArray(student.nameCorrectionIds)
      ? student.nameCorrectionIds.map(String)
      : [];
    const restCorrections = await Promise.all(
      correctionIds.map((rid) =>
        fsRestGetDoc('certificateNameCorrections', rid).catch(() => null)
      )
    );
    const correctionMap = new Map<string, Record<string, unknown>>();
    for (const item of restCorrections) {
      if (item && typeof item.requestId === 'string') {
        correctionMap.set(item.requestId, item);
      }
    }
    for (const [, memItem] of nameCorrectionMemoryStore.entries()) {
      if (memItem.studentId === studentId && typeof memItem.requestId === 'string') {
        correctionMap.set(memItem.requestId, memItem);
      }
    }
    const nameCorrections = Array.from(correctionMap.values()).reverse();

    bundle = { student, tasks, payments, certificate, lor, tickets, nameCorrections };
  }

  return bundle;
}

async function generateNextCertificateId(
  db: FirebaseFirestore.Firestore
): Promise<{ displayId: string; docKey: string }> {
  const counterRef = db.collection('counters').doc('certificates');
  const year = new Date().getFullYear();
  const extractMaxNum = (snap: FirebaseFirestore.QuerySnapshot): number => {
    let maxNum = 0;
    const prefix = `CODEX-INT-${year}-`;
    snap.forEach((d) => {
      const id = d.id;
      if (id.startsWith(prefix)) {
        const suffix = Number.parseInt(id.slice(prefix.length), 10);
        if (Number.isFinite(suffix) && suffix > maxNum) maxNum = suffix;
      }
    });
    return maxNum;
  };
  try {
    const certsSnap = await db.collection('certificates').get();
    const maxExistingNum = Math.max(extractMaxNum(certsSnap), certsSnap.size);
    const nextNum = await db.runTransaction(async (t) => {
      const snap = await t.get(counterRef);
      let current = 0;
      if (snap.exists) {
        const data = snap.data();
        current =
          typeof data?.currentNumber === 'number'
            ? data.currentNumber
            : Number(data?.count || 0);
      }
      const nextVal = Math.max(Number.isFinite(current) ? current : 0, maxExistingNum) + 1;
      t.set(
        counterRef,
        {
          currentNumber: nextVal,
          count: nextVal,
          year,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
      return nextVal;
    });

    const paddedNum = String(nextNum).padStart(5, '0');
    const certId = `CODEX-INT-${year}-${paddedNum}`;
    return {
      displayId: certId,
      docKey: certId,
    };
  } catch (err) {
    console.error('Counter transaction failed, falling back to max certificate ID:', err);
    const certsSnap = await db.collection('certificates').get();
    const nextVal = Math.max(extractMaxNum(certsSnap), certsSnap.size) + 1;
    const paddedNum = String(nextVal).padStart(5, '0');
    const certId = `CODEX-INT-${year}-${paddedNum}`;
    return {
      displayId: certId,
      docKey: certId,
    };
  }
}

function parseExpressCookies(req: Request): Record<string, string> {
  const raw = req.headers.cookie || '';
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

function isExpressHttpsRequest(req: Request): boolean {
  if (req.secure) return true;
  const xfProto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  return xfProto.split(',').some((p) => p.trim() === 'https');
}

function buildExpressSessionCookie(
  refreshToken: string,
  req: Request,
  remember = true
): string {
  const maxAgeSec = Math.floor(
    (remember ? STUDENT_REFRESH_TOKEN_TTL_MS : STUDENT_ACCESS_TOKEN_TTL_MS) / 1000
  );
  const https = isExpressHttpsRequest(req);
  const attrs = [
    `${STUDENT_SESSION_COOKIE_NAME}=${encodeURIComponent(refreshToken)}`,
    `Max-Age=${maxAgeSec}`,
    'Path=/api',
    'HttpOnly',
    ...(https ? ['Secure', 'SameSite=None', 'Partitioned'] : ['SameSite=Lax']),
  ];
  return attrs.join('; ');
}

function buildClearExpressSessionCookie(req: Request): string {
  const https = isExpressHttpsRequest(req);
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

function verifyExpressCookieOriginSafety(req: Request): boolean {
  const host = req.headers.host || '';
  const originHeader = req.headers.origin;
  const allowedList = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  const matchesHost = (candidateOrigin: string): boolean => {
    try {
      const parsed = new URL(candidateOrigin);
      if (host && parsed.host === host) return true;
    } catch {
      return false;
    }
    return allowedList.includes(candidateOrigin);
  };
  if (typeof originHeader === 'string' && originHeader) {
    return matchesHost(originHeader);
  }
  const secFetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
  if (secFetchSite === 'cross-site') {
    const referer = req.headers.referer;
    if (typeof referer === 'string' && referer) {
      return matchesHost(referer);
    }
    return false;
  }
  return true;
}

function signStudentToken(studentId: string, email: string): string {
  const now = Date.now();
  const payload: StudentTokenPayload = {
    studentId,
    email: email.toLowerCase(),
    typ: 'access',
    iat: now,
    exp: now + STUDENT_ACCESS_TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function signStudentRefreshToken(
  studentId: string,
  email: string,
  remember = true
): string {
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
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyStudentToken(
  token: string,
  expectedTyp: 'access' | 'refresh' = 'access'
): StudentTokenPayload | null {
  const clean = token.trim();
  if (!clean || clean.startsWith('codex_fs.')) return null;

  const parts = clean.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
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

function requireStudentAuth(
  req: AuthenticatedStudentRequest,
  res: Response,
  next: NextFunction
) {
  let token = '';
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    token = header.slice(7).trim();
  } else if (typeof req.body?.token === 'string' && req.body.token.trim()) {
    token = req.body.token.trim();
  }
  if (!token) {
    return res.status(401).json({ error: 'Student session authorization required.' });
  }
  const payload = verifyStudentToken(token, 'access');
  if (!payload) {
    return res.status(401).json({
      error: 'Session expired or invalid. Please log in with email and mobile number.',
    });
  }
  req.studentAuth = payload;
  return next();
}

async function requireFirebaseAdmin(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Administrator Firebase ID token required.' });
  }
  try {
    const decoded = await adminAuth.verifyIdToken(header.slice(7).trim());
    const authorized =
      decoded.email_verified === true &&
      decoded.email?.toLowerCase() === CODEX_ENTERPRISE.adminEmail.toLowerCase();
    if (!authorized) {
      return res.status(403).json({
        error: 'Forbidden: verified administrator credentials required.',
      });
    }
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired Firebase ID token.' });
  }
}

function formatIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function serializeDoc(data: FirebaseFirestore.DocumentData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    if (
      v &&
      typeof v === 'object' &&
      typeof (v as { toDate?: () => Date }).toDate === 'function'
    ) {
      const dt = (v as { toDate: () => Date }).toDate();
      out[k] = {
        seconds: Math.floor(dt.getTime() / 1000),
        nanoseconds: 0,
      };
    } else {
      out[k] = v;
    }
  }
  return out;
}

async function getAuthoritativeSettings() {
  if (canUseAdminFirestore()) {
    try {
      const snap = await adminDb.collection('settings').doc('public').get();
      if (snap.exists) {
        const d = snap.data() || {};
        return {
          certificateFeeInr:
            typeof d.certificateFeeInr === 'number' && d.certificateFeeInr >= 1
              ? d.certificateFeeInr
              : DEFAULT_SETTINGS.certificateFeeInr,
          domains:
            Array.isArray(d.domains) && d.domains.length > 0
              ? d.domains.map(String)
              : DEFAULT_SETTINGS.domains,
          companyPhone:
            typeof d.companyPhone === 'string' && d.companyPhone
              ? d.companyPhone
              : DEFAULT_SETTINGS.companyPhone,
          companyEmail: normalizeCompanyEmail(d.companyEmail),
          companyAddress:
            typeof d.companyAddress === 'string' && d.companyAddress
              ? d.companyAddress
              : DEFAULT_SETTINGS.companyAddress,
          companyWebsite:
            typeof d.companyWebsite === 'string' && d.companyWebsite
              ? d.companyWebsite
              : DEFAULT_SETTINGS.companyWebsite,
          signatoryName:
            typeof d.signatoryName === 'string' && d.signatoryName
              ? d.signatoryName
              : DEFAULT_SETTINGS.signatoryName,
          signatoryTitle:
            typeof d.signatoryTitle === 'string' && d.signatoryTitle
              ? d.signatoryTitle
              : DEFAULT_SETTINGS.signatoryTitle,
          certificateSubtitle:
            typeof d.certificateSubtitle === 'string' && d.certificateSubtitle
              ? d.certificateSubtitle
              : DEFAULT_SETTINGS.certificateSubtitle,
        };
      }
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        adminFirestoreDisabled = true;
      }
    }
  }

  try {
    const restSettings = await fsRestGetDoc('settings', 'public');
    if (restSettings) {
      return {
        certificateFeeInr:
          typeof restSettings.certificateFeeInr === 'number' &&
          restSettings.certificateFeeInr >= 1
            ? restSettings.certificateFeeInr
            : DEFAULT_SETTINGS.certificateFeeInr,
        domains:
          Array.isArray(restSettings.domains) && restSettings.domains.length > 0
            ? restSettings.domains.map(String)
            : DEFAULT_SETTINGS.domains,
        companyPhone:
          typeof restSettings.companyPhone === 'string' && restSettings.companyPhone
            ? restSettings.companyPhone
            : DEFAULT_SETTINGS.companyPhone,
        companyEmail: normalizeCompanyEmail(restSettings.companyEmail),
        companyAddress:
          typeof restSettings.companyAddress === 'string' && restSettings.companyAddress
            ? restSettings.companyAddress
            : DEFAULT_SETTINGS.companyAddress,
        companyWebsite:
          typeof restSettings.companyWebsite === 'string' && restSettings.companyWebsite
            ? restSettings.companyWebsite
            : DEFAULT_SETTINGS.companyWebsite,
        signatoryName:
          typeof restSettings.signatoryName === 'string' && restSettings.signatoryName
            ? restSettings.signatoryName
            : DEFAULT_SETTINGS.signatoryName,
        signatoryTitle:
          typeof restSettings.signatoryTitle === 'string' && restSettings.signatoryTitle
            ? restSettings.signatoryTitle
            : DEFAULT_SETTINGS.signatoryTitle,
        certificateSubtitle:
          typeof restSettings.certificateSubtitle === 'string' &&
          restSettings.certificateSubtitle
            ? restSettings.certificateSubtitle
            : DEFAULT_SETTINGS.certificateSubtitle,
      };
    }
  } catch {
    // Use default settings fallback
  }

  return DEFAULT_SETTINGS;
}

const LIVE_FEED_CACHE_TTL_MS = 45_000;
let liveFeedCache: {
  expiresAt: number;
  payload: PublicLiveRegistrationsResponse;
} | null = null;
let devLiveSettingsMemory: LiveNotificationSettings | null = null;

function clearLiveFeedCache(): void {
  liveFeedCache = null;
}

async function getLiveNotificationSettings(): Promise<LiveNotificationSettings> {
  if (canUseAdminFirestore()) {
    try {
      const snap = await adminDb
        .collection('settings')
        .doc('live_notifications')
        .get();
      if (snap.exists) {
        return normalizeLiveNotificationSettings(
          serializeDoc(snap.data() || {}),
          DEFAULT_SETTINGS.domains
        );
      }
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        adminFirestoreDisabled = true;
      }
    }
  }

  if (devLiveSettingsMemory) {
    return devLiveSettingsMemory;
  }

  return {
    ...DEFAULT_LIVE_NOTIFICATION_SETTINGS,
    allowedDomains: [...DEFAULT_LIVE_NOTIFICATION_SETTINGS.allowedDomains],
  };
}

let rewardsPopupCache: {
  expiresAt: number;
  settings: RewardsPopupSettings;
} | null = null;
let devRewardsPopupMemory: RewardsPopupSettings | null = null;

function clearRewardsPopupCache(): void {
  rewardsPopupCache = null;
}

async function getRewardsPopupSettings(): Promise<RewardsPopupSettings> {
  const now = Date.now();
  if (rewardsPopupCache && now < rewardsPopupCache.expiresAt) {
    return rewardsPopupCache.settings;
  }

  if (canUseAdminFirestore()) {
    try {
      const snap = await adminDb
        .collection('settings')
        .doc('rewards_popup')
        .get();
      if (snap.exists) {
        const normalized = normalizeRewardsPopupSettings(
          serializeDoc(snap.data() || {})
        );
        rewardsPopupCache = {
          expiresAt: now + LIVE_FEED_CACHE_TTL_MS,
          settings: normalized,
        };
        return normalized;
      }
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        adminFirestoreDisabled = true;
      }
    }
  }

  if (devRewardsPopupMemory) {
    return devRewardsPopupMemory;
  }

  return cloneDefaultRewardsPopupSettings();
}

async function getPublicLiveRegistrations(): Promise<PublicLiveRegistrationsResponse> {
  const now = Date.now();
  if (liveFeedCache && now < liveFeedCache.expiresAt) {
    return liveFeedCache.payload;
  }

  const settings = await getLiveNotificationSettings();
  if (!settings.enabled) {
    const disabledPayload: PublicLiveRegistrationsResponse = {
      enabled: false,
      frequencySeconds: settings.frequencySeconds,
      allowApplicantNames: false,
      registrations: [],
      sourceStatus: 'disabled_by_admin',
    };
    liveFeedCache = { expiresAt: now + LIVE_FEED_CACHE_TTL_MS, payload: disabledPayload };
    return disabledPayload;
  }

  if (!canUseAdminFirestore()) {
    return {
      enabled: settings.enabled,
      frequencySeconds: settings.frequencySeconds,
      allowApplicantNames: settings.allowApplicantNames,
      registrations: [],
      sourceStatus: 'service_account_required',
    };
  }

  try {
    const snap = await adminDb
      .collection('internshipStudents')
      .orderBy('createdAt', 'desc')
      .limit(20)
      .get();

    const registrations: PublicLiveRegistrationItem[] = [];
    const seenIds = new Set<string>();

    for (const docSnap of snap.docs) {
      const opaqueId = crypto
        .createHash('sha256')
        .update(`live_reg:${docSnap.id}`)
        .digest('hex')
        .slice(0, 16);
      if (seenIds.has(opaqueId)) continue;

      const sanitized = buildSanitizedRegistrationItem({
        opaqueId,
        studentData: serializeDoc(docSnap.data() || {}),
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
    liveFeedCache = { expiresAt: now + LIVE_FEED_CACHE_TTL_MS, payload };
    return payload;
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      adminFirestoreDisabled = true;
    }
    return {
      enabled: settings.enabled,
      frequencySeconds: settings.frequencySeconds,
      allowApplicantNames: settings.allowApplicantNames,
      registrations: [],
      sourceStatus: 'unavailable',
    };
  }
}

function isStudentCertificateAlreadyUnlocked(
  studentData: Record<string, unknown>
): boolean {
  const hasCertId = Boolean(
    (typeof studentData.completionCertId === 'string' &&
      studentData.completionCertId.trim()) ||
      (typeof studentData.certificateId === 'string' &&
        studentData.certificateId.trim())
  );
  return (
    hasCertId &&
    (studentData.paymentStatus === 'paid' ||
      studentData.certificatePaymentStatus === 'paid' ||
      studentData.certificateUnlocked === true ||
      studentData.certificateStatus === 'Issued')
  );
}

function deriveLorCodeServer(
  displayCertId: string,
  studentData: Record<string, unknown>,
  existingLor?: Record<string, unknown> | null
): string {
  if (
    existingLor &&
    typeof existingLor.lorCode === 'string' &&
    existingLor.lorCode.trim().length >= 6
  ) {
    return existingLor.lorCode.trim();
  }
  if (
    typeof studentData.lorCode === 'string' &&
    studentData.lorCode.trim().length >= 6
  ) {
    return studentData.lorCode.trim();
  }
  const cleanCert = displayCertId.trim().toUpperCase();
  if (/^CODEX-INT-/i.test(cleanCert)) {
    return cleanCert.replace(/^CODEX-INT-/i, 'CODEX-LOR-');
  }
  const year = new Date().getFullYear();
  const suffix =
    cleanCert.replace(/[^A-Z0-9]/g, '').slice(-6) ||
    crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CODEX-LOR-${year}-${suffix}`;
}

function buildFactualLorSummaryServer(params: {
  studentName: string;
  internshipDomain: string;
  approvedTitles: string[];
}): string {
  const { studentName, internshipDomain, approvedTitles } = params;
  const count = approvedTitles.length;
  if (count > 0) {
    const listed = approvedTitles.slice(0, 5).join(', ');
    return `${studentName} successfully completed ${count} verified internship project module${count === 1 ? '' : 's'} in ${internshipDomain}, including ${listed}, meeting all program submission and review requirements.`;
  }
  return `${studentName} successfully completed the structured ${internshipDomain} internship program at Codex Solutions and Technologies, fulfilling all assigned project submissions and completion milestones.`;
}

async function ensureVerifiedLorRecordServer(params: {
  studentId: string;
  studentData: Record<string, unknown>;
  tasksList?: Array<Record<string, unknown>>;
  displayCertId: string;
  paymentId: string;
  issueDate?: string;
  adminAvailable: boolean;
}): Promise<{ lorCode: string; lorIssuedDate: string; lorRecord: Record<string, unknown> }> {
  const {
    studentId,
    studentData,
    tasksList = [],
    displayCertId,
    paymentId,
    adminAvailable,
  } = params;
  const issueDate = params.issueDate || formatIsoDate(new Date());
  const period = computeInclusive30DayPeriod(
    typeof studentData.internshipStartDate === 'string'
      ? studentData.internshipStartDate
      : undefined
  );

  let existingLor: Record<string, unknown> | null = null;
  if (adminAvailable && canUseAdminFirestore()) {
    try {
      const snap = await adminDb.collection('recommendationLetters').doc(studentId).get();
      if (snap.exists) existingLor = serializeDoc(snap.data()!);
    } catch (err) {
      if (isPermissionDeniedError(err)) adminFirestoreDisabled = true;
    }
  }
  if (!existingLor) {
    existingLor =
      (await fsRestGetDoc('recommendationLetters', studentId).catch(() => null)) ||
      lorMemoryStore.get(studentId) ||
      null;
  }

  const lorCode = deriveLorCodeServer(displayCertId, studentData, existingLor);
  const lorIssuedDate =
    existingLor &&
    typeof existingLor.issuedDate === 'string' &&
    existingLor.issuedDate.trim()
      ? existingLor.issuedDate.trim()
      : typeof studentData.lorIssuedDate === 'string' &&
        studentData.lorIssuedDate.trim()
      ? studentData.lorIssuedDate.trim()
      : issueDate;

  const approvedTasks = tasksList
    .filter((t) => t.status === 'approved')
    .sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
  const approvedTaskTitles = approvedTasks
    .map((t) => String(t.title || '').trim().slice(0, 120))
    .filter(Boolean)
    .slice(0, 10);
  const approvedTasksCount = approvedTasks.length || 5;

  const studentName = String(studentData.fullName || 'Intern').slice(0, 120);
  const internshipDomain = String(
    studentData.internshipDomain || 'Software Technology'
  ).slice(0, 100);
  const defaultSummary = buildFactualLorSummaryServer({
    studentName,
    internshipDomain,
    approvedTitles: approvedTaskTitles,
  }).slice(0, 1200);

  if (
    existingLor &&
    existingLor.status === 'approved' &&
    typeof existingLor.lorCode === 'string' &&
    existingLor.lorCode.trim().length >= 6
  ) {
    lorMemoryStore.set(studentId, existingLor);
    return {
      lorCode: existingLor.lorCode.trim(),
      lorIssuedDate,
      lorRecord: existingLor,
    };
  }

  const lorPayload: Record<string, unknown> = {
    lorId: studentId,
    lorCode,
    studentId,
    studentCode: String(studentData.studentCode || 'COD-INTERN').slice(0, 32),
    studentName,
    studentEmail: String(studentData.email || '').slice(0, 160),
    college: String(studentData.college || 'Academic Institution').slice(0, 160),
    internshipDomain,
    internshipStartDate: period.startIso,
    internshipEndDate: period.endIso,
    purpose:
      existingLor &&
      typeof existingLor.purpose === 'string' &&
      existingLor.purpose.trim().length >= 2
        ? existingLor.purpose.trim().slice(0, 200)
        : 'Internship Completion & Career Opportunities',
    studentNotes:
      existingLor && typeof existingLor.studentNotes === 'string'
        ? existingLor.studentNotes.slice(0, 600)
        : '',
    status: 'approved',
    adminRemarks:
      existingLor &&
      typeof existingLor.adminRemarks === 'string' &&
      existingLor.adminRemarks.trim()
        ? existingLor.adminRemarks.slice(0, 800)
        : 'Automatically unlocked upon verified completion certificate payment.',
    performanceSummary:
      existingLor &&
      typeof existingLor.performanceSummary === 'string' &&
      existingLor.performanceSummary.trim()
        ? existingLor.performanceSummary.slice(0, 1200)
        : defaultSummary,
    issuedDate: lorIssuedDate,
    reviewedBy:
      existingLor &&
      typeof existingLor.reviewedBy === 'string' &&
      existingLor.reviewedBy.trim()
        ? existingLor.reviewedBy.slice(0, 160)
        : 'Codex Solutions Verification System',
    certificateId: displayCertId,
    paymentId: String(paymentId || '').slice(0, 100),
    approvedTasksCount,
    approvedTaskTitles,
    autoUnlocked: true,
  };

  let persisted = false;
  if (adminAvailable && canUseAdminFirestore()) {
    try {
      const lorRef = adminDb.collection('recommendationLetters').doc(studentId);
      await lorRef.set(
        {
          ...lorPayload,
          ...(existingLor ? {} : { requestedAt: FieldValue.serverTimestamp() }),
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
      persisted = true;
    } catch (err) {
      if (isPermissionDeniedError(err)) adminFirestoreDisabled = true;
    }
  }

  if (!persisted) {
    try {
      if (!existingLor) {
        await fsRestCommit([
          {
            update: {
              name: `${FIRESTORE_DOC_PREFIX}/recommendationLetters/${studentId}`,
              fields: encodeFsFields(lorPayload),
            },
            currentDocument: { exists: false },
            updateTransforms: [
              { fieldPath: 'requestedAt', setToServerValue: 'REQUEST_TIME' },
              { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
            ],
          },
        ]);
      } else {
        await fsRestCommit([
          {
            update: {
              name: `${FIRESTORE_DOC_PREFIX}/recommendationLetters/${studentId}`,
              fields: encodeFsFields({
                status: 'approved',
                lorCode,
                adminRemarks: lorPayload.adminRemarks,
                performanceSummary: lorPayload.performanceSummary,
                issuedDate: lorIssuedDate,
                reviewedBy: lorPayload.reviewedBy,
                certificateId: displayCertId,
                paymentId: lorPayload.paymentId,
                approvedTasksCount,
                approvedTaskTitles,
                autoUnlocked: true,
              }),
            },
            updateMask: {
              fieldPaths: [
                'status',
                'lorCode',
                'adminRemarks',
                'performanceSummary',
                'issuedDate',
                'reviewedBy',
                'certificateId',
                'paymentId',
                'approvedTasksCount',
                'approvedTaskTitles',
                'autoUnlocked',
              ],
            },
            updateTransforms: [
              { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
            ],
          },
        ]);
      }
    } catch {
      // Non-blocking fallback; memory store preserves record in dev
    }
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  const fullLorRecord = {
    ...lorPayload,
    requestedAt: existingLor?.requestedAt || { seconds: nowSeconds, nanoseconds: 0 },
    updatedAt: { seconds: nowSeconds, nanoseconds: 0 },
  };
  lorMemoryStore.set(studentId, fullLorRecord);

  return { lorCode, lorIssuedDate, lorRecord: fullLorRecord };
}

async function finalizeVerifiedCertificatePayment(params: {
  studentId: string;
  studentData: Record<string, unknown>;
  tasksList?: Array<Record<string, unknown>>;
  orderId: string;
  paymentId: string;
  amountInr: number;
  adminAvailable: boolean;
}): Promise<{
  displayCertId: string;
  docKey: string;
  lorCode: string;
  lorIssuedDate: string;
}> {
  const {
    studentId,
    studentData,
    tasksList = [],
    orderId,
    paymentId,
    amountInr,
    adminAvailable,
  } = params;

  const period = computeInclusive30DayPeriod(
    typeof studentData.internshipStartDate === 'string'
      ? studentData.internshipStartDate
      : undefined
  );
  const issueDate = formatIsoDate(new Date());

  let displayCertId = '';
  let docKey = '';
  const existingCertRaw =
    typeof studentData.completionCertId === 'string' &&
    studentData.completionCertId.trim()
      ? studentData.completionCertId.trim()
      : typeof studentData.certificateId === 'string' &&
        studentData.certificateId.trim()
      ? studentData.certificateId.trim()
      : '';

  let useAdmin = adminAvailable && canUseAdminFirestore();

  if (existingCertRaw) {
    const existingNormalized = normalizeCertificateId(existingCertRaw);
    displayCertId = existingNormalized;
    docKey = /^CODEX-INT-/i.test(existingNormalized)
      ? existingNormalized
      : existingNormalized.replace(/[\/\-]/g, '_');
  } else if (useAdmin) {
    try {
      const nextCert = await generateNextCertificateId(adminDb);
      displayCertId = nextCert.displayId;
      docKey = nextCert.docKey;
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        adminFirestoreDisabled = true;
      }
      useAdmin = false;
      displayCertId = await generateUniqueRestCertificateId();
      docKey = displayCertId;
    }
  } else {
    displayCertId = await generateUniqueRestCertificateId();
    docKey = displayCertId;
  }

  const certPayload = {
    certificateId: displayCertId,
    studentId,
    studentCode: String(studentData.studentCode || 'COD-INTERN'),
    studentName: String(studentData.fullName || 'Intern'),
    college: String(studentData.college || 'Academic Institution'),
    internshipDomain: String(studentData.internshipDomain || 'Software Technology'),
    startDate: period.startIso,
    endDate: period.endIso,
    issueDate,
    paymentId,
    kind: 'COMPLETION',
    status: 'VERIFIED',
    downloadCount: 0,
    reissueCount: 0,
  };

  const existingLorHint = lorMemoryStore.get(studentId) || null;
  const prelimLorCode = deriveLorCodeServer(displayCertId, studentData, existingLorHint);
  const prelimLorDate =
    typeof studentData.lorIssuedDate === 'string' && studentData.lorIssuedDate.trim()
      ? studentData.lorIssuedDate.trim()
      : issueDate;

  let adminWriteSucceeded = false;

  if (useAdmin) {
    try {
      const paymentRef = adminDb.collection('payments').doc(orderId);
      const studentRef = adminDb.collection('internshipStudents').doc(studentId);
      const certRef = adminDb.collection('certificates').doc(docKey);
      const lorRef = adminDb.collection('recommendationLetters').doc(studentId);
      const [existingCertSnap, existingPaymentSnap, existingLorSnap] =
        await Promise.all([certRef.get(), paymentRef.get(), lorRef.get()]);

      const existingLorData = existingLorSnap.exists
        ? (existingLorSnap.data() as Record<string, unknown>)
        : null;
      const finalLorCode = deriveLorCodeServer(
        displayCertId,
        studentData,
        existingLorData
      );
      const finalLorDate =
        existingLorData &&
        typeof existingLorData.issuedDate === 'string' &&
        existingLorData.issuedDate.trim()
          ? existingLorData.issuedDate.trim()
          : prelimLorDate;

      const approvedTasks = tasksList
        .filter((t) => t.status === 'approved')
        .sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
      const approvedTaskTitles = approvedTasks
        .map((t) => String(t.title || '').trim().slice(0, 120))
        .filter(Boolean)
        .slice(0, 10);
      const approvedTasksCount = approvedTasks.length || 5;
      const defaultSummary = buildFactualLorSummaryServer({
        studentName: String(studentData.fullName || 'Intern').slice(0, 120),
        internshipDomain: String(
          studentData.internshipDomain || 'Software Technology'
        ).slice(0, 100),
        approvedTitles: approvedTaskTitles,
      }).slice(0, 1200);

      const batch = adminDb.batch();

      batch.set(
        paymentRef,
        {
          paymentId: orderId,
          studentId,
          studentCode: String(studentData.studentCode || '').slice(0, 32),
          studentName: String(studentData.fullName || '').slice(0, 120),
          studentEmail: String(studentData.email || '').slice(0, 160),
          internshipDomain: String(studentData.internshipDomain || '').slice(0, 100),
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          amountInr,
          currency: 'INR',
          status: 'paid',
          failureReason: '',
          certificateId: displayCertId,
          certificateUnlocked: true,
          lorUnlocked: true,
          lorCode: finalLorCode,
          verifiedAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
          ...(existingPaymentSnap.exists
            ? {}
            : { createdAt: FieldValue.serverTimestamp() }),
        },
        { merge: true }
      );

      if (!existingCertSnap.exists) {
        batch.set(certRef, {
          ...certPayload,
          lastDownloadedAt: null,
          issuedAt: FieldValue.serverTimestamp(),
        });
      }

      if (
        !(
          existingLorData &&
          existingLorData.status === 'approved' &&
          typeof existingLorData.lorCode === 'string' &&
          existingLorData.lorCode.trim().length >= 6
        )
      ) {
        batch.set(
          lorRef,
          {
            lorId: studentId,
            lorCode: finalLorCode,
            studentId,
            studentCode: String(studentData.studentCode || 'COD-INTERN').slice(0, 32),
            studentName: String(studentData.fullName || 'Intern').slice(0, 120),
            studentEmail: String(studentData.email || '').slice(0, 160),
            college: String(studentData.college || 'Academic Institution').slice(0, 160),
            internshipDomain: String(
              studentData.internshipDomain || 'Software Technology'
            ).slice(0, 100),
            internshipStartDate: period.startIso,
            internshipEndDate: period.endIso,
            purpose:
              existingLorData &&
              typeof existingLorData.purpose === 'string' &&
              existingLorData.purpose.trim().length >= 2
                ? existingLorData.purpose.trim().slice(0, 200)
                : 'Internship Completion & Career Opportunities',
            studentNotes:
              existingLorData && typeof existingLorData.studentNotes === 'string'
                ? existingLorData.studentNotes.slice(0, 600)
                : '',
            status: 'approved',
            adminRemarks:
              existingLorData &&
              typeof existingLorData.adminRemarks === 'string' &&
              existingLorData.adminRemarks.trim()
                ? existingLorData.adminRemarks.slice(0, 800)
                : 'Automatically unlocked upon verified completion certificate payment.',
            performanceSummary:
              existingLorData &&
              typeof existingLorData.performanceSummary === 'string' &&
              existingLorData.performanceSummary.trim()
                ? existingLorData.performanceSummary.slice(0, 1200)
                : defaultSummary,
            issuedDate: finalLorDate,
            reviewedBy:
              existingLorData &&
              typeof existingLorData.reviewedBy === 'string' &&
              existingLorData.reviewedBy.trim()
                ? existingLorData.reviewedBy.slice(0, 160)
                : 'Codex Solutions Verification System',
            certificateId: displayCertId,
            paymentId,
            approvedTasksCount,
            approvedTaskTitles,
            autoUnlocked: true,
            ...(existingLorSnap.exists
              ? {}
              : { requestedAt: FieldValue.serverTimestamp() }),
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
      }

      batch.update(studentRef, {
        internshipStatus: 'completed',
        certificatePreference: 'requested',
        paymentStatus: 'paid',
        certificateStatus: 'Issued',
        completionCertId: displayCertId,
        certificateId: displayCertId,
        certificatePaymentStatus: 'paid',
        certificateUnlocked: true,
        lorUnlocked: true,
        lorStatus: 'approved',
        lorCode: finalLorCode,
        lorIssuedDate: finalLorDate,
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        paymentVerifiedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      await batch.commit();
      adminWriteSucceeded = true;
    } catch (adminErr) {
      if (isPermissionDeniedError(adminErr)) {
        adminFirestoreDisabled = true;
      }
      console.warn('Admin Firestore batch failed, falling back to Firestore REST:', adminErr);
      adminWriteSucceeded = false;
    }
  }

  if (!adminWriteSucceeded) {
    // 1. Ensure student doc is in 'completed' state first if deployed rules require internshipStatus == 'completed'
    if (studentData.internshipStatus !== 'completed') {
      await fsRestCommit([
        {
          update: {
            name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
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

    // 2. Atomically create certificate (if missing) + update student in ONE commit
    // so a rule rejection never leaves an orphaned duplicate certificate behind.
    const existingCertDoc = await fsRestGetDoc('certificates', docKey).catch(
      () => null
    );
    const buildCertWrite = () =>
      existingCertDoc
        ? []
        : [
            {
              update: {
                name: `${FIRESTORE_DOC_PREFIX}/certificates/${docKey}`,
                fields: encodeFsFields(certPayload),
              },
              currentDocument: { exists: false },
              updateTransforms: [
                { fieldPath: 'issuedAt', setToServerValue: 'REQUEST_TIME' },
              ],
            },
          ];

    const studentWriteFull = {
      update: {
        name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
        fields: encodeFsFields({
          certificatePreference: 'requested',
          paymentStatus: 'paid',
          certificateStatus: 'Issued',
          completionCertId: displayCertId,
          certificateId: displayCertId,
          certificatePaymentStatus: 'paid',
          certificateUnlocked: true,
          lorUnlocked: true,
          lorStatus: 'approved',
          lorCode: prelimLorCode,
          lorIssuedDate: prelimLorDate,
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
        }),
      },
      updateMask: {
        fieldPaths: [
          'certificatePreference',
          'paymentStatus',
          'certificateStatus',
          'completionCertId',
          'certificateId',
          'certificatePaymentStatus',
          'certificateUnlocked',
          'lorUnlocked',
          'lorStatus',
          'lorCode',
          'lorIssuedDate',
          'razorpayOrderId',
          'razorpayPaymentId',
        ],
      },
      updateTransforms: [
        { fieldPath: 'paymentVerifiedAt', setToServerValue: 'REQUEST_TIME' },
        { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
      ],
    };

    const studentWriteMedium = {
      update: {
        name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
        fields: encodeFsFields({
          certificatePreference: 'requested',
          paymentStatus: 'paid',
          certificateStatus: 'Issued',
          completionCertId: displayCertId,
          certificateId: displayCertId,
          certificatePaymentStatus: 'paid',
          certificateUnlocked: true,
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
        }),
      },
      updateMask: {
        fieldPaths: [
          'certificatePreference',
          'paymentStatus',
          'certificateStatus',
          'completionCertId',
          'certificateId',
          'certificatePaymentStatus',
          'certificateUnlocked',
          'razorpayOrderId',
          'razorpayPaymentId',
        ],
      },
      updateTransforms: [
        { fieldPath: 'paymentVerifiedAt', setToServerValue: 'REQUEST_TIME' },
        { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
      ],
    };

    const studentWriteMinimal = {
      update: {
        name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
        fields: encodeFsFields({
          certificatePreference: 'requested',
          paymentStatus: 'paid',
          certificateStatus: 'Issued',
          completionCertId: displayCertId,
        }),
      },
      updateMask: {
        fieldPaths: [
          'certificatePreference',
          'paymentStatus',
          'certificateStatus',
          'completionCertId',
        ],
      },
      updateTransforms: [
        { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
      ],
    };

    try {
      await fsRestCommit([...buildCertWrite(), studentWriteFull]);
    } catch {
      try {
        await fsRestCommit([...buildCertWrite(), studentWriteMedium]);
      } catch {
        await fsRestCommit([...buildCertWrite(), studentWriteMinimal]);
      }
    }
  }

  // 4. Ensure LOR record exists in Firestore and in memory store
  const ensuredLor = await ensureVerifiedLorRecordServer({
    studentId,
    studentData: { ...studentData, lorCode: prelimLorCode, lorIssuedDate: prelimLorDate },
    tasksList,
    displayCertId,
    paymentId,
    issueDate: prelimLorDate,
    adminAvailable,
  });

  const nowSeconds = Math.floor(Date.now() / 1000);
  const paymentRecord = {
    paymentId: orderId,
    studentId,
    studentCode: String(studentData.studentCode || '').slice(0, 32),
    studentName: String(studentData.fullName || '').slice(0, 120),
    studentEmail: String(studentData.email || '').slice(0, 160),
    internshipDomain: String(studentData.internshipDomain || '').slice(0, 100),
    razorpayOrderId: orderId,
    razorpayPaymentId: paymentId,
    amountInr,
    currency: 'INR',
    status: 'paid',
    failureReason: '',
    certificateId: displayCertId,
    certificateUnlocked: true,
    lorUnlocked: true,
    lorCode: ensuredLor.lorCode,
    verifiedAt: { seconds: nowSeconds, nanoseconds: 0 },
    createdAt: { seconds: nowSeconds, nanoseconds: 0 },
    updatedAt: { seconds: nowSeconds, nanoseconds: 0 },
  };
  const existingPayments = paymentMemoryStore.get(studentId) || [];
  paymentMemoryStore.set(studentId, [
    paymentRecord,
    ...existingPayments.filter((p) => p.paymentId !== orderId),
  ]);

  certificateMemoryStore.set(displayCertId, certPayload);
  certificateMemoryStore.set(docKey, certPayload);
  const curStudent = studentMemoryStore.get(studentId) || studentData;
  studentMemoryStore.set(studentId, {
    ...curStudent,
    internshipStatus: 'completed',
    certificatePreference: 'requested',
    paymentStatus: 'paid',
    certificateStatus: 'Issued',
    completionCertId: displayCertId,
    certificateId: displayCertId,
    certificatePaymentStatus: 'paid',
    certificateUnlocked: true,
    lorUnlocked: true,
    lorStatus: 'approved',
    lorCode: ensuredLor.lorCode,
    lorIssuedDate: ensuredLor.lorIssuedDate,
    razorpayOrderId: orderId,
    razorpayPaymentId: paymentId,
  });

  return {
    displayCertId,
    docKey,
    lorCode: ensuredLor.lorCode,
    lorIssuedDate: ensuredLor.lorIssuedDate,
  };
}

export function createApiApp(options: { includeCatchAll?: boolean } = {}) {
  const { includeCatchAll = true } = options;
  const app = express();

  // Preserve pre-parsed body from Vercel Serverless Functions (@vercel/node),
  // including empty JSON object `{}` sent by `/api/payments/create-order` and `/api/payments/reconcile`!
  app.use((req, _res, next) => {
    const anyReq = req as Request & {
      _body?: boolean;
      body?: unknown;
      rawBody?: string;
    };
    if (anyReq.body !== undefined) {
      if (
        anyReq.body !== null &&
        typeof anyReq.body === 'object' &&
        !Buffer.isBuffer(anyReq.body)
      ) {
        anyReq._body = true;
      } else if (typeof anyReq.body === 'string') {
        anyReq.rawBody = anyReq.body;
        const trimmed = anyReq.body.trim();
        if (!trimmed) {
          anyReq.body = {};
          anyReq._body = true;
        } else if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
          try {
            anyReq.body = JSON.parse(trimmed);
            anyReq._body = true;
          } catch {
            // let express.json report syntax error
          }
        }
      } else if (Buffer.isBuffer(anyReq.body)) {
        const rawStr = anyReq.body.toString('utf8');
        anyReq.rawBody = rawStr;
        const str = rawStr.trim();
        if (!str) {
          anyReq.body = {};
          anyReq._body = true;
        } else {
          try {
            anyReq.body = JSON.parse(str);
            anyReq._body = true;
          } catch {
            // let express.json report syntax error
          }
        }
      } else if (anyReq.body === null) {
        anyReq.body = {};
        anyReq._body = true;
      }
    }
    next();
  });

  app.use(
    express.json({
      limit: '100kb',
      verify: (req, _res, buf) => {
        (req as Request & { rawBody?: string }).rawBody = buf.toString('utf8');
      },
    })
  );

  app.use('/api', (_req, res, next) => {
    res.setHeader(
      'Cache-Control',
      'no-store, no-cache, must-revalidate, proxy-revalidate'
    );
    next();
  });

  app.get('/api/health', async (_req, res) => {
    try {
      const rzp = getRazorpayCredentials();
      console.log('[Razorpay Env Check /api/health]', {
        RAZORPAY_KEY_ID_EXISTS: rzp.hasKeyId,
        RAZORPAY_KEY_SECRET_EXISTS: rzp.hasKeySecret,
        VERCEL_ENV: process.env.VERCEL_ENV || 'local',
      });
      let firestoreStatus: 'connected' | 'rest_connected' | 'error' = 'rest_connected';
      if (canUseAdminFirestore()) {
        try {
          await adminDb.collection('test').doc('connection').get();
          firestoreStatus = 'connected';
        } catch (err) {
          if (isPermissionDeniedError(err)) {
            adminFirestoreDisabled = true;
            firestoreStatus = 'rest_connected';
          } else {
            firestoreStatus = 'error';
          }
        }
      }
      return res.json({
        ok: true,
        projectId: firebaseConfig.projectId,
        firestoreStatus,
        razorpayConfigured: rzp.configured,
        razorpayKeyIdExists: rzp.hasKeyId,
        razorpayKeySecretExists: rzp.hasKeySecret,
        razorpayKeyIdValid: rzp.keyIdValid,
      });
    } catch (err) {
      return respondFirestoreError(res, err, 'Health check failed.');
    }
  });

  app.get('/api/config/public', async (_req, res) => {
    try {
      const settings = await getAuthoritativeSettings();
      const rzp = getRazorpayCredentials();
      console.log('[Razorpay Env Check /api/config/public]', {
        RAZORPAY_KEY_ID_EXISTS: rzp.hasKeyId,
        RAZORPAY_KEY_SECRET_EXISTS: rzp.hasKeySecret,
        VERCEL_ENV: process.env.VERCEL_ENV || 'local',
      });
      return res.json({
        razorpayKeyId: rzp.keyId,
        razorpayConfigured: rzp.configured,
        razorpayKeyIdExists: rzp.hasKeyId,
        razorpayKeySecretExists: rzp.hasKeySecret,
        razorpayKeyIdValid: rzp.keyIdValid,
        settings,
      });
    } catch {
      const rzp = getRazorpayCredentials();
      return res.json({
        razorpayKeyId: rzp.keyId,
        razorpayConfigured: rzp.configured,
        razorpayKeyIdExists: rzp.hasKeyId,
        razorpayKeySecretExists: rzp.hasKeySecret,
        razorpayKeyIdValid: rzp.keyIdValid,
        settings: DEFAULT_SETTINGS,
      });
    }
  });

  app.get('/api/settings/public', async (_req, res) => {
    try {
      const settings = await getAuthoritativeSettings();
      return res.json(settings);
    } catch {
      return res.json(DEFAULT_SETTINGS);
    }
  });

  app.get('/api/public/live-registrations', async (_req, res) => {
    try {
      const payload = await getPublicLiveRegistrations();
      return res.json(payload);
    } catch {
      return res.json({
        enabled: true,
        frequencySeconds: DEFAULT_LIVE_NOTIFICATION_SETTINGS.frequencySeconds,
        allowApplicantNames: false,
        registrations: [],
        sourceStatus: 'unavailable',
      });
    }
  });

  app.get('/api/public/rewards-popup', async (_req, res) => {
    try {
      const settings = await getRewardsPopupSettings();
      return res.json({ settings });
    } catch {
      return res.json({ settings: cloneDefaultRewardsPopupSettings() });
    }
  });

  const ACCESS_CONTROL_CACHE_TTL_MS = 15_000;
  let accessControlCache: {
    expiresAt: number;
    settings: AccessControlSettings;
  } | null = null;
  let devAccessControlMemory: AccessControlSettings | null = null;

  async function getAccessControlSettings(): Promise<AccessControlSettings> {
    const now = Date.now();
    if (accessControlCache && now < accessControlCache.expiresAt) {
      return accessControlCache.settings;
    }
    let settings: AccessControlSettings = devAccessControlMemory
      ? { ...devAccessControlMemory }
      : {
          ...DEFAULT_ACCESS_CONTROL_SETTINGS,
          authorizedEmails: [],
          authorizedPhones: [],
        };

    if (canUseAdminFirestore()) {
      try {
        const snap = await adminDb.collection('settings').doc('access_control').get();
        if (snap.exists) {
          settings = normalizeAccessControlSettings(snap.data());
        }
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          adminFirestoreDisabled = true;
        }
      }
    } else {
      try {
        const doc = await fsRestGetDoc('settings', 'access_control');
        if (doc) {
          settings = normalizeAccessControlSettings(doc);
        }
      } catch {
        // Keep fail-closed defaults or dev memory
      }
    }

    accessControlCache = {
      expiresAt: now + ACCESS_CONTROL_CACHE_TTL_MS,
      settings,
    };
    return settings;
  }

  app.get('/api/public/access-policy', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const settings = await getAccessControlSettings();
    return res.json(
      toPublicAccessPolicy(
        settings,
        mergeAllowlistCsv(BASELINE_AUTHORIZED_EMAILS, process.env.AUTHORIZED_EMAILS),
        mergeAllowlistCsv(BASELINE_AUTHORIZED_PHONES, process.env.AUTHORIZED_PHONES)
      )
    );
  });

  app.post('/api/public/consultation', async (req, res) => {
    try {
      const body = req.body || {};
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
          : `CON-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

      if (fullName.length < 2) {
        return res
          .status(400)
          .json({ error: 'Please enter your full name (at least 2 characters).' });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res
          .status(400)
          .json({ error: 'Please enter a valid email address.' });
      }
      if (details.length > 0 && details.length < 3) {
        return res.status(400).json({
          error: 'Please enter valid project or inquiry details.',
        });
      }

      const recordFields = {
        requestId,
        fullName,
        email,
        company,
        details,
        sourcePage,
        status: 'NEW',
        adminNotes: '',
        reviewedBy: '',
      };

      let persisted = false;
      if (canUseAdminFirestore()) {
        try {
          await adminDb
            .collection('consultation_requests')
            .doc(requestId)
            .create({
              ...recordFields,
              submittedAt: FieldValue.serverTimestamp(),
              updatedAt: FieldValue.serverTimestamp(),
            });
          persisted = true;
        } catch (err) {
          if (!isPermissionDeniedError(err)) throw err;
          adminFirestoreDisabled = true;
        }
      }

      if (!persisted) {
        await fsRestCommit([
          {
            update: {
              name: `${FIRESTORE_DOC_PREFIX}/consultation_requests/${requestId}`,
              fields: encodeFsFields(recordFields),
            },
            currentDocument: { exists: false },
            updateTransforms: [
              { fieldPath: 'submittedAt', setToServerValue: 'REQUEST_TIME' },
              { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
            ],
          },
        ]);
      }

      return res.status(201).json({
        ok: true,
        requestId,
        status: 'NEW',
      });
    } catch (err) {
      return respondFirestoreError(
        res,
        err,
        'Unable to save consultation request to Firestore. Please try again.'
      );
    }
  });

  const handleCertificateVerification = async (req: Request, res: Response) => {
    try {
      const clientIp =
        String(req.headers['cf-connecting-ip'] || '') ||
        String(req.headers['x-forwarded-for'] || '').split(',')[0]?.trim() ||
        req.ip ||
        'unknown';
      const rl = checkRateLimit(`verify:${clientIp}`, 30, 5 * 60 * 1000);
      if (!rl.allowed) {
        res.setHeader('Retry-After', String(rl.retryAfterSeconds));
        return res.status(429).json({
          error: 'Too many verification requests. Please wait a moment and try again.',
          code: 'RATE_LIMITED',
        });
      }

      const rawId = String(
        (req.params as Record<string, string>)['0'] ||
          req.params.certificateId ||
          req.query.id ||
          ''
      )
        .trim()
        .replace(/\s+/g, '');

      if (!rawId || !isValidId(rawId)) {
        return res.status(400).json({ error: 'Invalid certificate ID format.' });
      }

      const upperRaw = rawId.toUpperCase();
      const normalizedId = normalizeCertificateId(rawId);
      const hyphenKey = upperRaw.replace(/_/g, '-');
      const docKey = upperRaw.replace(/[\/\-]/g, '_');
      const candidateKeys = Array.from(
        new Set([normalizedId, hyphenKey, docKey, upperRaw, rawId])
      ).filter((k) => /^[a-zA-Z0-9_\-]{1,64}$/.test(k));

      let certData: Record<string, unknown> | null = null;

      if (canUseAdminFirestore()) {
        try {
          let snap = await adminDb
            .collection('certificates')
            .doc(candidateKeys[0] || hyphenKey)
            .get();
          for (let i = 1; !snap.exists && i < candidateKeys.length; i++) {
            snap = await adminDb.collection('certificates').doc(candidateKeys[i]).get();
          }
          if (!snap.exists) {
            const qSnap = await adminDb
              .collection('certificates')
              .where(
                'certificateId',
                'in',
                Array.from(new Set([rawId, upperRaw, normalizedId, hyphenKey, docKey]))
              )
              .limit(1)
              .get();
            if (!qSnap.empty) {
              snap = qSnap.docs[0];
            }
          }
          if (snap.exists) {
            certData = snap.data() as Record<string, unknown>;
          }
        } catch (err) {
          if (isPermissionDeniedError(err)) {
            adminFirestoreDisabled = true;
          } else {
            return respondFirestoreError(
              res,
              err,
              'Unable to verify certificate right now.'
            );
          }
        }
      }

      if (!certData) {
        try {
          for (const key of candidateKeys) {
            const docData = await fsRestGetDoc('certificates', key);
            if (docData) {
              certData = docData;
              break;
            }
          }
        } catch (err) {
          console.error('Certificate REST verification error:', err);
        }
      }

      if (!certData) {
        for (const key of candidateKeys) {
          if (certificateMemoryStore.has(key)) {
            certData = certificateMemoryStore.get(key) || null;
            break;
          }
        }
      }

      if (!certData) {
        return res.status(404).json({ error: 'Certificate not found.' });
      }

      const period = computeInclusive30DayPeriod(
        typeof certData.startDate === 'string' ? certData.startDate : undefined
      );

      return res.json({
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
      });
    } catch (err) {
      return respondFirestoreError(res, err, 'Unable to verify certificate right now.');
    }
  };

  app.get(
    [
      '/api/certificates/verify/:certificateId(*)',
      '/api/certificates/verify',
      '/api/certificate/verify/:certificateId(*)',
      '/api/certificate/verify',
    ],
    handleCertificateVerification
  );

  app.post('/api/student/register', async (req, res) => {
    try {
      const body = req.body || {};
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
        return res.status(400).json({ error: 'Enter your full name (2+ characters).' });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: 'Enter a valid email address.' });
      }
      if (!/^\+?[0-9]{8,16}$/.test(mobile)) {
        return res.status(400).json({
          error: 'Enter a valid 10-digit mobile number (+91 format).',
        });
      }
      if (college.length < 2) {
        return res.status(400).json({ error: 'Enter your college or institution name.' });
      }
      if (internshipDomain.length < 2) {
        return res.status(400).json({ error: 'Select a valid internship domain.' });
      }

      const clientIp =
        String(req.headers['cf-connecting-ip'] || '') ||
        String(req.headers['x-forwarded-for'] || '').split(',')[0]?.trim() ||
        req.ip ||
        'unknown';
      const rl = checkRateLimit(`register:${clientIp}`, 10, 10 * 60 * 1000);
      if (!rl.allowed) {
        res.setHeader('Retry-After', String(rl.retryAfterSeconds));
        return res.status(429).json({
          error: 'Too many registration attempts. Please wait a few minutes and try again.',
          code: 'RATE_LIMITED',
        });
      }

      let alreadyExists = false;
      try {
        if (canUseAdminFirestore()) {
          const existingSnap = await adminDb
            .collection('internshipStudents')
            .where('email', '==', email)
            .limit(1)
            .get();
          if (!existingSnap.empty) alreadyExists = true;
        } else {
          const emailHash = crypto.createHash('sha256').update(email).digest('hex');
          const indexDoc = await fsRestGetDoc('studentEmailIndex', emailHash);
          if (indexDoc) alreadyExists = true;
        }
      } catch (err) {
        if (!isPermissionDeniedError(err)) throw err;
        adminFirestoreDisabled = true;
        const emailHash = crypto.createHash('sha256').update(email).digest('hex');
        const indexDoc = await fsRestGetDoc('studentEmailIndex', emailHash);
        if (indexDoc) alreadyExists = true;
      }

      if (!alreadyExists) {
        for (const [, doc] of studentMemoryStore.entries()) {
          if (typeof doc.email === 'string' && normalizeEmail(doc.email) === email) {
            alreadyExists = true;
            break;
          }
        }
      }

      if (alreadyExists) {
        return res.status(409).json({
          error:
            'An account with this email is already registered. Switch to Student Login using your registered email and mobile number.',
        });
      }

      const studentId = 'stu_' + crypto.randomBytes(12).toString('hex');
      const studentCode =
        'COD-' + crypto.randomBytes(4).toString('hex').toUpperCase();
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
        certificatePaymentStatus: 'pending',
        certificateUnlocked: false,
        razorpayOrderId: '',
        razorpayPaymentId: '',
        certificateId: '',
        linkedinUrl: '',
        githubUrl: '',
      };

      const emailHash = crypto.createHash('sha256').update(email).digest('hex');
      const normalizedDigits = mobile.replace(/\D/g, '');
      const tailDigits =
        normalizedDigits.length >= 10 ? normalizedDigits.slice(-10) : normalizedDigits;
      const mobileHash = crypto.createHash('sha256').update(mobile).digest('hex');
      const mobileTailHash = crypto.createHash('sha256').update(tailDigits).digest('hex');

      const modules = getModulesForDomain(internshipDomain);

      let wroteWithAdmin = false;
      if (canUseAdminFirestore()) {
        try {
          const batch = adminDb.batch();
          const studentRef = adminDb.collection('internshipStudents').doc(studentId);
          batch.set(studentRef, {
            ...studentBaseFields,
            createdAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
          });
          batch.set(adminDb.collection('studentEmailIndex').doc(emailHash), {
            emailHash,
            studentId,
            mobileHash,
            mobileTailHash,
            createdAt: FieldValue.serverTimestamp(),
          });

          for (const mod of modules) {
            const submissionId = `${studentId}_module_${mod.order}`;
            batch.set(adminDb.collection('taskSubmissions').doc(submissionId), {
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
              createdAt: FieldValue.serverTimestamp(),
              updatedAt: FieldValue.serverTimestamp(),
            });
          }
          await batch.commit();
          wroteWithAdmin = true;
        } catch (err) {
          if (!isPermissionDeniedError(err)) throw err;
          adminFirestoreDisabled = true;
        }
      }

      if (!wroteWithAdmin) {
        const legacyStudentBase = { ...studentBaseFields };
        delete legacyStudentBase.certificatePaymentStatus;
        delete legacyStudentBase.certificateUnlocked;
        delete legacyStudentBase.razorpayOrderId;
        delete legacyStudentBase.razorpayPaymentId;
        delete legacyStudentBase.certificateId;

        const restWrites: Array<Record<string, unknown>> = [
          {
            update: {
              name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
              fields: encodeFsFields(legacyStudentBase),
            },
            currentDocument: { exists: false },
            updateTransforms: [
              { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
              { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
            ],
          },
          {
            update: {
              name: `${FIRESTORE_DOC_PREFIX}/studentEmailIndex/${emailHash}`,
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
              name: `${FIRESTORE_DOC_PREFIX}/taskSubmissions/${submissionId}`,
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
        await fsRestCommit(restWrites);
      }

      const bundle = await loadStudentBundleWithFallback(studentId);
      const token = signStudentToken(studentId, email);
      const refreshToken = signStudentRefreshToken(studentId, email);
      res.setHeader('Set-Cookie', buildExpressSessionCookie(refreshToken, req));
      return res.status(201).json({
        token,
        expiresAt: Date.now() + STUDENT_ACCESS_TOKEN_TTL_MS,
        ...bundle,
      });
    } catch (err) {
      return respondFirestoreError(res, err, 'Student registration failed.');
    }
  });

  app.post('/api/student/login', async (req, res) => {
    try {
      const body = req.body || {};
      const email = normalizeEmail(body.email);
      const mobile = normalizeMobile(body.mobile);

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: 'Enter your registered email address.' });
      }
      if (!/^\+?[0-9]{8,16}$/.test(mobile)) {
        return res.status(400).json({ error: 'Enter your registered mobile number.' });
      }

      const clientIp =
        String(req.headers['cf-connecting-ip'] || '') ||
        String(req.headers['x-forwarded-for'] || '').split(',')[0]?.trim() ||
        req.ip ||
        'unknown';
      const rl = checkRateLimit(`login:${clientIp}`, 20, 10 * 60 * 1000);
      if (!rl.allowed) {
        res.setHeader('Retry-After', String(rl.retryAfterSeconds));
        return res.status(429).json({
          error: 'Too many login attempts. Please wait a few minutes and try again.',
          code: 'RATE_LIMITED',
        });
      }

      let studentId = '';
      let studentData: Record<string, unknown> | null = null;

      if (canUseAdminFirestore()) {
        try {
          const snap = await adminDb
            .collection('internshipStudents')
            .where('email', '==', email)
            .limit(1)
            .get();

          if (!snap.empty) {
            const docSnap = snap.docs[0];
            studentId = docSnap.id;
            studentData = docSnap.data();
          }
        } catch (err) {
          if (!isPermissionDeniedError(err)) throw err;
          adminFirestoreDisabled = true;
        }
      }

      if (!studentData) {
        const emailHash = crypto.createHash('sha256').update(email).digest('hex');
        const indexDoc = await fsRestGetDoc('studentEmailIndex', emailHash);
        if (indexDoc && typeof indexDoc.studentId === 'string') {
          studentId = indexDoc.studentId;
          studentData = await fsRestGetDoc('internshipStudents', studentId);
        }
      }

      if (!studentData) {
        for (const [sId, doc] of studentMemoryStore.entries()) {
          if (typeof doc.email === 'string' && normalizeEmail(doc.email) === email) {
            studentId = sId;
            studentData = doc;
            break;
          }
        }
      }

      if (!studentData) {
        return res.status(401).json({
          error: 'No matching student registration found for this email and mobile number.',
        });
      }

      if (!mobileMatches(String(studentData.mobile || ''), mobile)) {
        return res.status(401).json({
          error: 'No matching student registration found for this email and mobile number.',
        });
      }
      if (studentData.accountStatus === 'inactive') {
        return res.status(403).json({
          error: 'This student account is currently inactive. Contact the Codex administrator.',
        });
      }

      const bundle = await loadStudentBundleWithFallback(studentId);
      if (!bundle) {
        return res.status(404).json({ error: 'Student workspace not found.' });
      }

      const rememberMe = req.body?.rememberMe === true;
      const token = signStudentToken(studentId, email);
      const refreshToken = signStudentRefreshToken(studentId, email, rememberMe);
      res.setHeader(
        'Set-Cookie',
        buildExpressSessionCookie(refreshToken, req, rememberMe)
      );
      return res.json({
        token,
        expiresAt: Date.now() + STUDENT_ACCESS_TOKEN_TTL_MS,
        rememberMe,
        ...bundle,
      });
    } catch (err) {
      return respondFirestoreError(res, err, 'Student login failed.');
    }
  });

  function resolveExpressSessionAuth(req: Request):
    | { ok: true; auth: StudentTokenPayload }
    | { ok: false; status: number; error: string; clearCookie: boolean } {
    const header = req.headers.authorization || '';
    const bearerToken = header.startsWith('Bearer ')
      ? header.slice(7).trim()
      : typeof req.body?.token === 'string' && req.body.token.trim()
      ? req.body.token.trim()
      : '';

    if (bearerToken) {
      const verifiedAccess = verifyStudentToken(bearerToken, 'access');
      if (verifiedAccess) {
        return { ok: true, auth: verifiedAccess };
      }
    }

    const cookies = parseExpressCookies(req);
    const refreshCookie = cookies[STUDENT_SESSION_COOKIE_NAME] || '';
    if (refreshCookie) {
      if (!verifyExpressCookieOriginSafety(req)) {
        return {
          ok: false,
          status: 403,
          error: 'Cross-origin cookie session access denied.',
          clearCookie: false,
        };
      }
      const verifiedRefresh = verifyStudentToken(refreshCookie, 'refresh');
      if (verifiedRefresh) {
        return { ok: true, auth: verifiedRefresh };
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

  app.get('/api/student/session/restore', async (req, res) => {
    try {
      const resolved = resolveExpressSessionAuth(req);
      if (!resolved.ok) {
        if (resolved.clearCookie) {
          res.setHeader('Set-Cookie', buildClearExpressSessionCookie(req));
        }
        return res
          .status(resolved.status)
          .json({ authenticated: false, error: resolved.error });
      }

      const bundle = await loadStudentBundleWithFallback(resolved.auth.studentId);
      if (!bundle || !bundle.student) {
        res.setHeader('Set-Cookie', buildClearExpressSessionCookie(req));
        return res
          .status(401)
          .json({ authenticated: false, error: 'Student workspace not found.' });
      }
      if (bundle.student.accountStatus === 'inactive') {
        res.setHeader('Set-Cookie', buildClearExpressSessionCookie(req));
        return res.status(403).json({
          authenticated: false,
          error:
            'This student account is currently inactive. Contact the Codex administrator.',
        });
      }

      const email = String(
        bundle.student.email || resolved.auth.email
      ).toLowerCase();
      const rememberMe = resolved.auth.remember !== false;
      const token = signStudentToken(resolved.auth.studentId, email);
      const refreshToken = signStudentRefreshToken(
        resolved.auth.studentId,
        email,
        rememberMe
      );
      res.setHeader(
        'Set-Cookie',
        buildExpressSessionCookie(refreshToken, req, rememberMe)
      );
      return res.json({
        authenticated: true,
        token,
        expiresAt: Date.now() + STUDENT_ACCESS_TOKEN_TTL_MS,
        rememberMe,
        ...bundle,
      });
    } catch (err) {
      return respondFirestoreError(res, err, 'Unable to restore student session.');
    }
  });

  app.post('/api/student/session/refresh', async (req, res) => {
    try {
      const resolved = resolveExpressSessionAuth(req);
      if (!resolved.ok) {
        if (resolved.clearCookie) {
          res.setHeader('Set-Cookie', buildClearExpressSessionCookie(req));
        }
        return res.status(resolved.status).json({ error: resolved.error });
      }

      const { studentData } = await getStudentAndTasksWithFallback(
        resolved.auth.studentId
      );
      if (!studentData) {
        res.setHeader('Set-Cookie', buildClearExpressSessionCookie(req));
        return res.status(401).json({ error: 'Student registration not found.' });
      }
      if (studentData.accountStatus === 'inactive') {
        res.setHeader('Set-Cookie', buildClearExpressSessionCookie(req));
        return res.status(403).json({
          error:
            'This student account is currently inactive. Contact the Codex administrator.',
        });
      }

      const email = String(
        studentData.email || resolved.auth.email
      ).toLowerCase();
      const rememberMe = resolved.auth.remember !== false;
      const token = signStudentToken(resolved.auth.studentId, email);
      const refreshToken = signStudentRefreshToken(
        resolved.auth.studentId,
        email,
        rememberMe
      );
      res.setHeader(
        'Set-Cookie',
        buildExpressSessionCookie(refreshToken, req, rememberMe)
      );
      return res.json({
        token,
        expiresAt: Date.now() + STUDENT_ACCESS_TOKEN_TTL_MS,
        rememberMe,
        studentId: resolved.auth.studentId,
      });
    } catch (err) {
      return respondFirestoreError(res, err, 'Unable to refresh student session.');
    }
  });

  app.post('/api/student/logout', (req, res) => {
    if (!verifyExpressCookieOriginSafety(req)) {
      return res.status(403).json({ error: 'Cross-origin logout request rejected.' });
    }
    res.setHeader('Set-Cookie', buildClearExpressSessionCookie(req));
    return res.json({ ok: true });
  });

  app.get(
    '/api/student/me',
    requireStudentAuth,
    async (req: AuthenticatedStudentRequest, res) => {
      try {
        const bundle = await loadStudentBundleWithFallback(req.studentAuth!.studentId);
        if (!bundle) {
          return res.status(404).json({ error: 'Student workspace not found.' });
        }
        return res.json(bundle);
      } catch (err) {
        return respondFirestoreError(res, err, 'Unable to load student workspace.');
      }
    }
  );

  app.post(
    '/api/student/profile',
    requireStudentAuth,
    async (req: AuthenticatedStudentRequest, res) => {
      try {
        const studentId = req.studentAuth!.studentId;
        const body = req.body || {};
        const college =
          typeof body.college === 'string' ? body.college.trim().slice(0, 160) : '';
        const degree =
          typeof body.degree === 'string' ? body.degree.trim().slice(0, 120) : '';
        const registrationDetails =
          typeof body.registrationDetails === 'string'
            ? body.registrationDetails.trim().slice(0, 500)
            : '';
        const linkedinUrl =
          typeof body.linkedinUrl === 'string'
            ? body.linkedinUrl.trim().slice(0, 250)
            : '';
        const githubUrl =
          typeof body.githubUrl === 'string' ? body.githubUrl.trim().slice(0, 250) : '';

        if (college.length < 2) {
          return res
            .status(400)
            .json({ error: 'College or institution name is required.' });
        }
        if (linkedinUrl && !isSafeLink(linkedinUrl)) {
          return res.status(400).json({ error: 'Invalid LinkedIn link.' });
        }
        if (githubUrl && !isSafeLink(githubUrl)) {
          return res.status(400).json({ error: 'Invalid GitHub link.' });
        }

        try {
          // Official fullName on student/certificate is immutable from student profile edits;
          // changes must go through Admin-approved Certificate Name Correction requests.
          await adminDb.collection('internshipStudents').doc(studentId).update({
            college,
            degree,
            registrationDetails,
            linkedinUrl,
            githubUrl,
            updatedAt: FieldValue.serverTimestamp(),
          });
        } catch (err) {
          if (!isPermissionDeniedError(err)) throw err;
          await fsRestCommit([
            {
              update: {
                name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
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
        }

        const memStudent = studentMemoryStore.get(studentId);
        if (memStudent) {
          studentMemoryStore.set(studentId, {
            ...memStudent,
            college,
            degree,
            registrationDetails,
            linkedinUrl,
            githubUrl,
          });
        }

        const bundle = await loadStudentBundleWithFallback(studentId);
        return res.json(bundle);
      } catch (err) {
        return respondFirestoreError(res, err, 'Unable to update profile.');
      }
    }
  );

  app.post(
    '/api/student/certificate-preference',
    requireStudentAuth,
    async (req: AuthenticatedStudentRequest, res) => {
      try {
        const studentId = req.studentAuth!.studentId;
        const pref = req.body?.certificatePreference;
        if (pref !== 'free_only' && pref !== 'requested' && pref !== 'undecided') {
          return res.status(400).json({ error: 'Invalid certificate preference.' });
        }

        try {
          await adminDb.collection('internshipStudents').doc(studentId).update({
            certificatePreference: pref,
            updatedAt: FieldValue.serverTimestamp(),
          });
        } catch (err) {
          if (!isPermissionDeniedError(err)) throw err;
          await fsRestCommit([
            {
              update: {
                name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
                fields: encodeFsFields({ certificatePreference: pref }),
              },
              updateMask: { fieldPaths: ['certificatePreference'] },
              updateTransforms: [
                { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
              ],
            },
          ]);
        }

        const bundle = await loadStudentBundleWithFallback(studentId);
        return res.json(bundle);
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          'Unable to update certificate preference.'
        );
      }
    }
  );

  app.post(
    '/api/student/tasks/submit',
    requireStudentAuth,
    async (req: AuthenticatedStudentRequest, res) => {
      try {
        const studentId = req.studentAuth!.studentId;
        const body = req.body || {};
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
          return res.status(400).json({ error: 'Invalid task submission ID.' });
        }
        if (!submittedLink) {
          return res.status(400).json({
            error: 'Please enter a non-empty task or project link before submitting.',
          });
        }
        if (!isSafeLink(submittedLink) || (liveUrl && !isSafeLink(liveUrl))) {
          return res.status(400).json({
            error: 'Submitted link protocol is not permitted.',
          });
        }

        if (!submissionId.startsWith(`${studentId}_module_`)) {
          return res
            .status(403)
            .json({ error: 'Task submission does not belong to this student.' });
        }

        let savedAsSubmitted = true;

        try {
          const taskRef = adminDb.collection('taskSubmissions').doc(submissionId);
          await taskRef.update({
            submittedLink,
            repositoryUrl: submittedLink,
            liveUrl,
            notes,
            status: 'submitted',
            approvalMode: 'pending',
            adminFeedback: 'Submission received and undergoing verification.',
            submittedAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
          });
        } catch (err) {
          if (!isPermissionDeniedError(err)) throw err;
          try {
            await fsRestCommit([
              {
                update: {
                  name: `${FIRESTORE_DOC_PREFIX}/taskSubmissions/${submissionId}`,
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
          } catch (restErr) {
            if (!isPermissionDeniedError(restErr)) throw restErr;
            await fsRestCommit([
              {
                update: {
                  name: `${FIRESTORE_DOC_PREFIX}/taskSubmissions/${submissionId}`,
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
        }

        let bundle = await loadStudentBundleWithFallback(studentId);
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
          await fsRestCommit([
            {
              update: {
                name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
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
          bundle = (await loadStudentBundleWithFallback(studentId)) || bundle;
        }

        return res.json({
          message: savedAsSubmitted
            ? 'Your task link has been submitted successfully. Submitted links are reviewed within 1–2 minutes.'
            : 'Your task link has been submitted and approved successfully.',
          submissionState: savedAsSubmitted ? 'verifying' : 'approved',
          submissionId,
          ...bundle,
        });
      } catch (err) {
        return respondFirestoreError(res, err, 'Failed to submit task.');
      }
    }
  );

  app.post(
    '/api/student/tasks/verify-approve',
    requireStudentAuth,
    async (req: AuthenticatedStudentRequest, res) => {
      try {
        const studentId = req.studentAuth!.studentId;
        const submissionId =
          typeof req.body?.submissionId === 'string' ? req.body.submissionId.trim() : '';
        if (!isValidId(submissionId)) {
          return res.status(400).json({ error: 'Invalid submission ID.' });
        }

        if (!submissionId.startsWith(`${studentId}_module_`)) {
          return res.status(403).json({ error: 'Task does not belong to student.' });
        }

        try {
          const taskRef = adminDb.collection('taskSubmissions').doc(submissionId);
          await taskRef.update({
            status: 'approved',
            approvalMode: 'automatic_submission',
            adminFeedback: 'Submission verified and approved.',
            updatedAt: FieldValue.serverTimestamp(),
          });
        } catch (err) {
          if (!isPermissionDeniedError(err)) throw err;
          await fsRestCommit([
            {
              update: {
                name: `${FIRESTORE_DOC_PREFIX}/taskSubmissions/${submissionId}`,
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
        }

        const bundle = await loadStudentBundleWithFallback(studentId);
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

          try {
            const studentRef = adminDb.collection('internshipStudents').doc(studentId);
            await studentRef.update({
              internshipStatus: 'completed',
              paymentStatus: nextPaymentStatus,
              certificateStatus: nextCertStatus,
              updatedAt: FieldValue.serverTimestamp(),
            });
          } catch (err) {
            if (!isPermissionDeniedError(err)) throw err;
            await fsRestCommit([
              {
                update: {
                  name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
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
          }

          const refreshed = await loadStudentBundleWithFallback(studentId);
          return res.json({
            message:
              'Your task has been approved successfully! You can now proceed to certificate processing.',
            ...(refreshed || bundle),
          });
        }

        return res.json({
          message:
            'Your task has been approved successfully! You can now proceed to certificate processing.',
          ...bundle,
        });
      } catch (err) {
        return respondFirestoreError(res, err, 'Failed to approve task.');
      }
    }
  );

  app.post(
    '/api/student/certificates/record-download',
    requireStudentAuth,
    async (req: AuthenticatedStudentRequest, res) => {
      try {
        const studentId = req.studentAuth!.studentId;
        const certificateId =
          typeof req.body?.certificateId === 'string'
            ? req.body.certificateId.trim()
            : '';
        if (!isValidId(certificateId)) {
          return res.status(400).json({ error: 'Invalid certificate ID.' });
        }
        const normalized = normalizeCertificateId(certificateId);
        const docKey = /^CODEX-INT-/i.test(normalized)
          ? normalized
          : certificateId.replace(/[\/\-]/g, '_');

        try {
          const certRef = adminDb.collection('certificates').doc(docKey);
          let snap = await certRef.get();
          if (!snap.exists) {
            const q = await adminDb
              .collection('certificates')
              .where('certificateId', '==', certificateId)
              .limit(1)
              .get();
            if (!q.empty) snap = q.docs[0];
          }
          if (!snap || !snap.exists || snap.data()?.studentId !== studentId) {
            return res
              .status(403)
              .json({ error: 'Certificate does not belong to this student.' });
          }
          await snap.ref.update({
            downloadCount: FieldValue.increment(1),
            lastDownloadedAt: FieldValue.serverTimestamp(),
          });
        } catch (err) {
          if (!isPermissionDeniedError(err)) throw err;
          const certDoc = await fsRestGetDoc('certificates', docKey);
          if (!certDoc || certDoc.studentId !== studentId) {
            return res
              .status(403)
              .json({ error: 'Certificate does not belong to this student.' });
          }
          await fsRestCommit([
            {
              update: {
                name: `${FIRESTORE_DOC_PREFIX}/certificates/${docKey}`,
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
        }

        const bundle = await loadStudentBundleWithFallback(studentId);
        return res.json(bundle);
      } catch (err) {
        return respondFirestoreError(res, err, 'Could not log certificate download.');
      }
    }
  );

  app.post(
    '/api/student/support',
    requireStudentAuth,
    async (req: AuthenticatedStudentRequest, res) => {
      try {
        const studentId = req.studentAuth!.studentId;
        const body = req.body || {};
        const subject =
          typeof body.subject === 'string' ? body.subject.trim().slice(0, 160) : '';
        const message =
          typeof body.message === 'string' ? body.message.trim().slice(0, 1500) : '';

        if (subject.length < 3 || message.length < 5) {
          return res.status(400).json({
            error: 'Enter a clear subject (3+ chars) and message (5+ chars).',
          });
        }

        const { studentData } = await getStudentAndTasksWithFallback(studentId);
        if (!studentData) {
          return res.status(404).json({ error: 'Student profile not found.' });
        }
        const ticketId = `TKT_${studentId.slice(0, 10)}_${Date.now()}`;
        const existingTickets = Array.isArray(studentData.ticketIds)
          ? studentData.ticketIds.map(String)
          : [];
        const nextTicketIds = [...existingTickets, ticketId].slice(-25);

        try {
          const batch = adminDb.batch();
          batch.set(adminDb.collection('supportTickets').doc(ticketId), {
            ticketId,
            studentId,
            studentName: String(studentData.fullName || '').slice(0, 120),
            studentEmail: String(studentData.email || '').slice(0, 160),
            subject,
            message,
            status: 'open',
            adminReply: '',
            createdAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
          });
          batch.update(adminDb.collection('internshipStudents').doc(studentId), {
            ticketIds: nextTicketIds,
            updatedAt: FieldValue.serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          if (!isPermissionDeniedError(err)) throw err;
          await fsRestCommit([
            {
              update: {
                name: `${FIRESTORE_DOC_PREFIX}/supportTickets/${ticketId}`,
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
                name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
                fields: encodeFsFields({ ticketIds: nextTicketIds }),
              },
              updateMask: { fieldPaths: ['ticketIds'] },
              updateTransforms: [
                { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
              ],
            },
          ]);
        }

        const bundle = await loadStudentBundleWithFallback(studentId);
        return res.status(201).json(bundle);
      } catch (err) {
        return respondFirestoreError(res, err, 'Failed to submit support ticket.');
      }
    }
  );

  app.get(
    '/api/student/certificate-name-corrections',
    requireStudentAuth,
    async (req: AuthenticatedStudentRequest, res) => {
      try {
        const studentId = req.studentAuth!.studentId;
        const bundle = await loadStudentBundleWithFallback(studentId);
        if (!bundle) {
          return res.status(404).json({ error: 'Student profile not found.' });
        }
        return res.json({ requests: bundle.nameCorrections });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          'Unable to load certificate name correction requests.'
        );
      }
    }
  );

  app.post(
    '/api/student/certificate-name-corrections',
    requireStudentAuth,
    async (req: AuthenticatedStudentRequest, res) => {
      try {
        const studentId = req.studentAuth!.studentId;
        const body = req.body || {};
        const requestedName =
          typeof body.requestedName === 'string'
            ? body.requestedName.replace(/\s+/g, ' ').trim().slice(0, 120)
            : '';
        const reason =
          typeof body.reason === 'string' ? body.reason.trim().slice(0, 600) : '';

        if (requestedName.length < 2) {
          return res
            .status(400)
            .json({ error: 'Enter a valid corrected name (at least 2 characters).' });
        }
        if (reason.length < 5) {
          return res.status(400).json({
            error:
              'Enter a clear reason for this name correction (at least 5 characters).',
          });
        }

        const bundle = await loadStudentBundleWithFallback(studentId);
        if (!bundle) {
          return res.status(404).json({ error: 'Student profile not found.' });
        }
        const studentData = bundle.student;
        if (studentData.accountStatus === 'inactive') {
          return res
            .status(403)
            .json({ error: 'Your student account is currently inactive.' });
        }

        const hasPending =
          (typeof studentData.activeNameCorrectionId === 'string' &&
            studentData.activeNameCorrectionId.trim().length > 0) ||
          bundle.nameCorrections.some((r) => r.status === 'pending');

        if (hasPending) {
          return res.status(409).json({
            error:
              'You already have a certificate name correction request pending administrator review.',
          });
        }

        const previousName = String(
          bundle.certificate?.studentName || studentData.fullName || ''
        )
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 120);

        if (!previousName) {
          return res
            .status(400)
            .json({ error: 'Current certificate name could not be determined.' });
        }
        if (requestedName === previousName) {
          return res.status(400).json({
            error:
              'The corrected name must be different from your current certificate name.',
          });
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
            const docSnap = await fsRestGetDoc('certificates', cid).catch(() => null);
            if (docSnap && docSnap.studentId === studentId) {
              certificateId = cid;
              break;
            }
          }
        }

        const requestId = `ncr_${crypto.randomBytes(8).toString('hex')}`;
        const existingIds = Array.isArray(studentData.nameCorrectionIds)
          ? studentData.nameCorrectionIds.map(String)
          : [];
        const nextIds = [...existingIds, requestId].slice(-20);

        const requestRecord = {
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
        };

        let persisted = false;
        if (canUseAdminFirestore()) {
          try {
            const batch = adminDb.batch();
            batch.set(
              adminDb.collection('certificateNameCorrections').doc(requestId),
              {
                ...requestRecord,
                submittedAt: FieldValue.serverTimestamp(),
                updatedAt: FieldValue.serverTimestamp(),
              }
            );
            batch.update(adminDb.collection('internshipStudents').doc(studentId), {
              nameCorrectionIds: nextIds,
              activeNameCorrectionId: requestId,
              updatedAt: FieldValue.serverTimestamp(),
            });
            await batch.commit();
            persisted = true;
          } catch (err) {
            if (!isPermissionDeniedError(err)) throw err;
            adminFirestoreDisabled = true;
          }
        }

        if (!persisted) {
          await fsRestCommit([
            {
              update: {
                name: `${FIRESTORE_DOC_PREFIX}/certificateNameCorrections/${requestId}`,
                fields: encodeFsFields(requestRecord),
              },
              currentDocument: { exists: false },
              updateTransforms: [
                { fieldPath: 'submittedAt', setToServerValue: 'REQUEST_TIME' },
                { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
              ],
            },
            {
              update: {
                name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
                fields: encodeFsFields({
                  nameCorrectionIds: nextIds,
                  activeNameCorrectionId: requestId,
                }),
              },
              updateMask: {
                fieldPaths: ['nameCorrectionIds', 'activeNameCorrectionId'],
              },
              updateTransforms: [
                { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
              ],
            },
          ]);
        }

        const updatedBundle = await loadStudentBundleWithFallback(studentId);
        return res.status(201).json(updatedBundle);
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          'Failed to submit certificate name correction request.'
        );
      }
    }
  );

  // -------------------------------------------------------------------------
  // Razorpay Payment Order, Server-Side Verification & Recovery Endpoints
  // -------------------------------------------------------------------------

  app.get(
    ['/api/payments/status', '/api/payment/status'],
    requireStudentAuth,
    async (req: AuthenticatedStudentRequest, res) => {
      try {
        const studentId = req.studentAuth!.studentId;
        const { studentData } = await getStudentAndTasksWithFallback(studentId);
        if (!studentData) {
          return res.status(404).json({ error: 'Student profile not found.' });
        }
        const unlocked = isStudentCertificateAlreadyUnlocked(studentData);
        const certificateId = String(
          studentData.completionCertId || studentData.certificateId || ''
        );
        return res.json({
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
        });
      } catch (err) {
        return respondFirestoreError(res, err, 'Unable to check payment status.');
      }
    }
  );

  app.post(
    [
      '/api/payments/create-order',
      '/api/payments/create-certificate-order',
      '/api/payment/create-order',
    ],
    requireStudentAuth,
    async (req: AuthenticatedStudentRequest, res) => {
      try {
        const rzp = getRazorpayCredentials();
        console.log('[Razorpay Env Check /api/payments/create-order]', {
          RAZORPAY_KEY_ID_EXISTS: rzp.hasKeyId,
          RAZORPAY_KEY_SECRET_EXISTS: rzp.hasKeySecret,
          RAZORPAY_KEY_ID_VALID: rzp.keyIdValid,
          RAZORPAY_KEYS_SWAPPED: rzp.swapped,
          VERCEL_ENV: process.env.VERCEL_ENV || 'local',
        });
        if (!rzp.configured) {
          const invalidFormat = rzp.hasKeyId && !rzp.keyIdValid;
          return res.status(503).json({
            code: invalidFormat ? 'RAZORPAY_INVALID_KEY_ID' : 'RAZORPAY_NOT_CONFIGURED',
            razorpayKeyIdExists: rzp.hasKeyId,
            razorpayKeySecretExists: rzp.hasKeySecret,
            razorpayKeyIdValid: rzp.keyIdValid,
            error: invalidFormat
              ? 'Configured RAZORPAY_KEY_ID is invalid (must begin with rzp_test_ or rzp_live_). Update RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server environment secrets.'
              : 'Razorpay keys are not configured on the server. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your environment variables.',
          });
        }
        const { keyId, keySecret } = rzp;

        const studentId = req.studentAuth!.studentId;
        const { studentData, tasksList, adminAvailable } =
          await getStudentAndTasksWithFallback(studentId);

        if (!studentData) {
          return res.status(404).json({ error: 'Student profile not found.' });
        }
        if (studentData.accountStatus === 'inactive') {
          return res.status(403).json({ error: 'Account is currently inactive.' });
        }

        if (isStudentCertificateAlreadyUnlocked(studentData)) {
          const bundle = await loadStudentBundleWithFallback(studentId);
          return res.status(409).json({
            code: 'ALREADY_PAID',
            alreadyPaid: true,
            error:
              'Certificate payment has already been completed and verified for this account.',
            certificateId: String(
              studentData.completionCertId || studentData.certificateId || ''
            ),
            ...(bundle || {}),
          });
        }

        const allTasksApproved =
          tasksList.length >= 5 && tasksList.every((t) => t.status === 'approved');
        if (!allTasksApproved && studentData.internshipStatus !== 'completed') {
          return res.status(400).json({
            error:
              'Complete and get all 5 required internship tasks approved first before paying the certificate processing fee.',
          });
        }

        if (allTasksApproved && studentData.internshipStatus !== 'completed') {
          studentData.internshipStatus = 'completed';
          await fsRestCommit([
            {
              update: {
                name: `${FIRESTORE_DOC_PREFIX}/internshipStudents/${studentId}`,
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

        const settings = await getAuthoritativeSettings();
        const amountInr = Number(settings.certificateFeeInr || 100);
        const amountPaise = Math.round(amountInr * 100);

        const authHeader =
          'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64');

        const uniqueReceipt = `${String(studentData.studentCode || studentId).slice(0, 24)}_${Date.now().toString(36)}`.slice(0, 40);

        const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            Authorization: authHeader,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: amountPaise,
            currency: 'INR',
            receipt: uniqueReceipt,
            notes: {
              studentId,
              studentCode: String(studentData.studentCode || ''),
              internshipDomain: String(studentData.internshipDomain || ''),
            },
          }),
        });

        if (!rzpRes.ok) {
          const errBody = await rzpRes.text().catch(() => '');
          let rzpDesc = '';
          try {
            const parsed = JSON.parse(errBody) as { error?: { description?: string } };
            if (typeof parsed?.error?.description === 'string') {
              rzpDesc = parsed.error.description;
            }
          } catch {
            // ignore non-JSON gateway body
          }
          console.warn('[Razorpay] Order creation rejected:', {
            status: rzpRes.status,
            description: rzpDesc || 'Gateway error',
          });
          if (rzpRes.status === 401) {
            return res.status(503).json({
              code: 'RAZORPAY_AUTH_FAILED',
              error:
                'Razorpay authentication failed (HTTP 401). Verify that RAZORPAY_KEY_ID (rzp_test_... or rzp_live_...) and RAZORPAY_KEY_SECRET in your server environment secrets are an active matching pair.',
            });
          }
          return res.status(502).json({
            error: rzpDesc
              ? `Razorpay gateway error: ${rzpDesc}`
              : 'Razorpay gateway refused order creation. Check Razorpay API keys.',
          });
        }

        const order = (await rzpRes.json()) as {
          id: string;
          amount: number;
          currency: string;
        };

        studentPendingOrderStore.set(studentId, order.id);

        if (adminAvailable && canUseAdminFirestore()) {
          try {
            const batch = adminDb.batch();
            batch.update(adminDb.collection('internshipStudents').doc(studentId), {
              certificatePreference: 'requested',
              certificatePaymentStatus: 'pending',
              certificateUnlocked: false,
              razorpayOrderId: order.id,
              updatedAt: FieldValue.serverTimestamp(),
            });

            batch.set(adminDb.collection('payments').doc(order.id), {
              paymentId: order.id,
              studentId,
              studentCode: String(studentData.studentCode || '').slice(0, 32),
              studentName: String(studentData.fullName || '').slice(0, 120),
              studentEmail: String(studentData.email || '').slice(0, 160),
              internshipDomain: String(studentData.internshipDomain || '').slice(0, 100),
              razorpayOrderId: order.id,
              razorpayPaymentId: '',
              amountInr,
              currency: 'INR',
              status: 'created',
              failureReason: '',
              certificateId: '',
              certificateUnlocked: false,
              verifiedAt: null,
              createdAt: FieldValue.serverTimestamp(),
              updatedAt: FieldValue.serverTimestamp(),
            });
            await batch.commit();
          } catch (writeErr) {
            if (isPermissionDeniedError(writeErr)) {
              adminFirestoreDisabled = true;
            } else {
              console.error('Order logging warning:', writeErr);
            }
          }
        }

        return res.json({
          orderId: order.id,
          amountPaise: order.amount,
          amountInr,
          currency: order.currency || 'INR',
          keyId,
        });
      } catch (err) {
        return respondFirestoreError(res, err, 'Unable to initialize payment order.');
      }
    }
  );

  app.post(
    [
      '/api/payments/verify',
      '/api/payments/verify-certificate-payment',
      '/api/payment/verify',
    ],
    requireStudentAuth,
    async (req: AuthenticatedStudentRequest, res) => {
      try {
        const rzp = getRazorpayCredentials();
        console.log('[Razorpay Env Check /api/payments/verify]', {
          RAZORPAY_KEY_ID_EXISTS: rzp.hasKeyId,
          RAZORPAY_KEY_SECRET_EXISTS: rzp.hasKeySecret,
          VERCEL_ENV: process.env.VERCEL_ENV || 'local',
        });
        if (!rzp.configured) {
          return res.status(503).json({
            code: 'RAZORPAY_NOT_CONFIGURED',
            error: 'Razorpay verification credentials are not configured on the server.',
          });
        }
        const { keyId, keySecret } = rzp;

        const body = req.body || {};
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
          return res
            .status(400)
            .json({ error: 'Missing or invalid Razorpay payment verification payload.' });
        }

        const studentId = req.studentAuth!.studentId;
        const settings = await getAuthoritativeSettings();

        // 1. Cryptographic HMAC-SHA256 signature verification (never trust client alone)
        const expectedSig = crypto
          .createHmac('sha256', keySecret)
          .update(`${orderId}|${paymentId}`)
          .digest('hex')
          .toLowerCase();

        const sigBuf = Buffer.from(signature, 'utf8');
        const expBuf = Buffer.from(expectedSig, 'utf8');
        const valid =
          sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);

        if (!valid) {
          if (canUseAdminFirestore()) {
            try {
              await adminDb.collection('payments').doc(orderId).update({
                razorpayPaymentId: paymentId,
                status: 'failed',
                failureReason: 'Invalid Razorpay cryptographic signature.',
                updatedAt: FieldValue.serverTimestamp(),
              });
            } catch {
              // Non-blocking audit write
            }
          }
          return res.status(400).json({
            error: 'Payment signature verification failed. Certificate remains locked.',
          });
        }

        // 2. Authoritative server-to-server Razorpay API verification
        const expectedPaise = Math.round(Number(settings.certificateFeeInr || 100) * 100);
        const authHeader =
          'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64');

        try {
          const rzpPayRes = await fetch(
            `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`,
            {
              method: 'GET',
              headers: { Authorization: authHeader },
              signal: AbortSignal.timeout(10_000),
            }
          );

          if (!rzpPayRes.ok) {
            return res.status(rzpPayRes.status === 401 ? 503 : 400).json({
              error:
                'Unable to confirm payment status with Razorpay gateway. Certificate remains locked.',
            });
          }

          const rzpPayData = (await rzpPayRes.json()) as {
            id?: string;
            order_id?: string;
            status?: string;
            amount?: number;
            currency?: string;
            notes?: { studentId?: string };
          };

          const validStatus =
            rzpPayData.status === 'captured' || rzpPayData.status === 'authorized';
          const validCurrency = (rzpPayData.currency || 'INR').toUpperCase() === 'INR';

          if (
            !validStatus ||
            !validCurrency ||
            rzpPayData.order_id !== orderId ||
            Number(rzpPayData.amount || 0) < expectedPaise ||
            (rzpPayData.notes?.studentId && rzpPayData.notes.studentId !== studentId)
          ) {
            return res.status(400).json({
              error:
                'Razorpay payment details did not match this student order, currency, or required ₹100 fee.',
            });
          }

          // Fail-closed capture if Razorpay payment is still 'authorized'
          if (rzpPayData.status === 'authorized') {
            const capRes = await fetch(
              `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/capture`,
              {
                method: 'POST',
                headers: {
                  Authorization: authHeader,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  amount: rzpPayData.amount || expectedPaise,
                  currency: 'INR',
                }),
                signal: AbortSignal.timeout(10_000),
              }
            );
            if (!capRes.ok) {
              return res.status(502).json({
                error:
                  'Payment authorized but capture confirmation failed. Certificate remains locked — retry verification.',
              });
            }
            const capData = (await capRes.json().catch(() => ({}))) as {
              status?: string;
            };
            if (capData.status !== 'captured') {
              return res.status(502).json({
                error:
                  'Payment capture did not settle as captured. Certificate remains locked — retry verification.',
              });
            }
          }
        } catch (gatewayErr) {
          console.warn('Razorpay payment detail lookup failed (fail-closed):', gatewayErr);
          return res.status(503).json({
            error:
              'Razorpay payment confirmation timed out or could not be reached. Certificate remains locked — retry verification.',
          });
        }

        // 3. Load student and verify all 5 tasks are approved in Firestore
        const { studentData, tasksList, adminAvailable } =
          await getStudentAndTasksWithFallback(studentId);

        if (!studentData) {
          return res.status(404).json({ error: 'Student profile missing.' });
        }

        // Idempotent handling if already verified & unlocked
        if (isStudentCertificateAlreadyUnlocked(studentData)) {
          const existingCertId = String(
            studentData.completionCertId || studentData.certificateId || ''
          );
          const ensuredLor = await ensureVerifiedLorRecordServer({
            studentId,
            studentData,
            tasksList,
            displayCertId: existingCertId,
            paymentId: String(studentData.razorpayPaymentId || paymentId || ''),
            adminAvailable,
          });
          const existingBundle = await loadStudentBundleWithFallback(studentId);
          return res.json({
            verified: true,
            alreadyVerified: true,
            unlocked: true,
            certificateUnlocked: true,
            lorUnlocked: true,
            certificateId: existingCertId,
            lorCode: ensuredLor.lorCode,
            ...(existingBundle || {}),
          });
        }

        // Verify order ownership in Firestore when Admin SDK is active
        if (adminAvailable && canUseAdminFirestore()) {
          try {
            const orderDoc = await adminDb.collection('payments').doc(orderId).get();
            if (orderDoc.exists && orderDoc.data()?.studentId !== studentId) {
              return res.status(403).json({
                error: 'Razorpay order does not belong to this student account.',
              });
            }
          } catch (orderErr) {
            if (isPermissionDeniedError(orderErr)) {
              adminFirestoreDisabled = true;
            }
          }
        }

        const allTasksApproved =
          tasksList.length >= 5 && tasksList.every((t) => t.status === 'approved');
        if (!allTasksApproved && studentData.internshipStatus !== 'completed') {
          return res.status(400).json({
            error: 'All 5 internship tasks must be approved before issuing a certificate.',
          });
        }

        const { displayCertId, lorCode } = await finalizeVerifiedCertificatePayment({
          studentId,
          studentData,
          tasksList,
          orderId,
          paymentId,
          amountInr: Number(settings.certificateFeeInr || 100),
          adminAvailable,
        });

        const bundle = await loadStudentBundleWithFallback(studentId);
        return res.json({
          verified: true,
          unlocked: true,
          certificateUnlocked: true,
          lorUnlocked: true,
          certificateId: displayCertId,
          lorCode,
          ...bundle,
        });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          'Unable to finalize verified payment and unlock certificate.'
        );
      }
    }
  );

  // Payment Recovery Endpoint: Safely checks Razorpay Orders API if browser closed mid-payment
  app.post(
    ['/api/payments/reconcile', '/api/payment/reconcile'],
    requireStudentAuth,
    async (req: AuthenticatedStudentRequest, res) => {
      try {
        const studentId = req.studentAuth!.studentId;
        const { studentData, tasksList, adminAvailable } =
          await getStudentAndTasksWithFallback(studentId);

        if (!studentData) {
          return res.status(404).json({ error: 'Student profile not found.' });
        }

        if (isStudentCertificateAlreadyUnlocked(studentData)) {
          const existingCertId = String(
            studentData.completionCertId || studentData.certificateId || ''
          );
          const ensuredLor = await ensureVerifiedLorRecordServer({
            studentId,
            studentData,
            tasksList,
            displayCertId: existingCertId,
            paymentId: String(studentData.razorpayPaymentId || ''),
            adminAvailable,
          });
          const bundle = await loadStudentBundleWithFallback(studentId);
          return res.json({
            recovered: false,
            unlocked: true,
            certificateUnlocked: true,
            lorUnlocked: true,
            alreadyPaid: true,
            certificateId: existingCertId,
            lorCode: ensuredLor.lorCode,
            ...(bundle || {}),
          });
        }

        const allTasksApproved =
          tasksList.length >= 5 && tasksList.every((t) => t.status === 'approved');
        if (!allTasksApproved && studentData.internshipStatus !== 'completed') {
          return res.json({ recovered: false, unlocked: false });
        }

        const rzp = getRazorpayCredentials();
        if (!rzp.configured) {
          return res.json({ recovered: false, unlocked: false });
        }
        const { keyId, keySecret } = rzp;

        const candidateOrders = new Set<string>();
        const requestedOrder =
          typeof req.body?.razorpay_order_id === 'string'
            ? req.body.razorpay_order_id.trim()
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
        const memOrder = studentPendingOrderStore.get(studentId);
        if (memOrder) candidateOrders.add(memOrder);

        if (adminAvailable && canUseAdminFirestore()) {
          try {
            const pSnap = await adminDb
              .collection('payments')
              .where('studentId', '==', studentId)
              .limit(10)
              .get();
            const recentDocs = pSnap.docs
              .map((d) => d.data())
              .sort((a, b) => {
                const sa = Number(
                  (a.createdAt as { seconds?: number } | undefined)?.seconds || 0
                );
                const sb = Number(
                  (b.createdAt as { seconds?: number } | undefined)?.seconds || 0
                );
                return sb - sa;
              });
            for (const docData of recentDocs.slice(0, 3)) {
              if (
                typeof docData.razorpayOrderId === 'string' &&
                docData.razorpayOrderId.trim()
              ) {
                candidateOrders.add(docData.razorpayOrderId.trim());
              }
            }
          } catch (err) {
            if (isPermissionDeniedError(err)) {
              adminFirestoreDisabled = true;
            }
          }
        }

        const authHeader =
          'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64');

        // Stateless serverless recovery: query recent Razorpay orders matching notes.studentId
        if (candidateOrders.size === 0) {
          try {
            const listRes = await fetch('https://api.razorpay.com/v1/orders?count=100', {
              method: 'GET',
              headers: { Authorization: authHeader },
              signal: AbortSignal.timeout(10_000),
            });
            if (listRes.ok) {
              const listJson = (await listRes.json()) as {
                items?: Array<{ id?: string; notes?: { studentId?: string } }>;
              };
              for (const item of listJson.items || []) {
                if (item.id && item.notes?.studentId === studentId) {
                  candidateOrders.add(item.id);
                }
              }
            }
          } catch {
            // Non-blocking order listing
          }
        }

        if (candidateOrders.size === 0) {
          return res.json({ recovered: false, unlocked: false });
        }

        const settings = await getAuthoritativeSettings();
        const amountInr = Number(settings.certificateFeeInr || 100);
        const expectedPaise = Math.round(amountInr * 100);

        for (const orderId of Array.from(candidateOrders).slice(0, 5)) {
          try {
            const rzpRes = await fetch(
              `https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}/payments`,
              {
                method: 'GET',
                headers: { Authorization: authHeader },
                signal: AbortSignal.timeout(10_000),
              }
            );
            if (!rzpRes.ok) continue;
            const json = (await rzpRes.json()) as {
              items?: Array<{
                id?: string;
                order_id?: string;
                status?: string;
                amount?: number;
                currency?: string;
                notes?: { studentId?: string };
              }>;
            };
            const items = Array.isArray(json.items) ? json.items : [];
            const verifiedItem = items.find(
              (item) =>
                typeof item.id === 'string' &&
                (item.status === 'captured' || item.status === 'authorized') &&
                (item.currency || '').toUpperCase() === 'INR' &&
                Number(item.amount || 0) >= expectedPaise &&
                item.order_id === orderId &&
                (!item.notes?.studentId || item.notes.studentId === studentId)
            );
            if (!verifiedItem || !verifiedItem.id) continue;

            // Verify order ownership when notes.studentId is absent on the payment entity
            if (!verifiedItem.notes?.studentId && studentData.razorpayOrderId !== orderId) {
              let owned = false;
              if (adminAvailable && canUseAdminFirestore()) {
                try {
                  const orderDoc = await adminDb.collection('payments').doc(orderId).get();
                  if (orderDoc.exists && orderDoc.data()?.studentId === studentId) {
                    owned = true;
                  }
                } catch (err) {
                  if (isPermissionDeniedError(err)) {
                    adminFirestoreDisabled = true;
                  }
                }
              }
              if (!owned) {
                const ordRes = await fetch(
                  `https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}`,
                  {
                    method: 'GET',
                    headers: { Authorization: authHeader },
                    signal: AbortSignal.timeout(10_000),
                  }
                );
                if (!ordRes.ok) continue;
                const ordData = (await ordRes.json().catch(() => ({}))) as {
                  notes?: { studentId?: string };
                };
                if (ordData.notes?.studentId !== studentId) {
                  continue;
                }
              }
            }

            if (verifiedItem.status === 'authorized') {
              const capRes = await fetch(
                `https://api.razorpay.com/v1/payments/${encodeURIComponent(verifiedItem.id)}/capture`,
                {
                  method: 'POST',
                  headers: {
                    Authorization: authHeader,
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify({
                    amount: verifiedItem.amount || expectedPaise,
                    currency: 'INR',
                  }),
                  signal: AbortSignal.timeout(10_000),
                }
              );
              if (!capRes.ok) continue;
              const capData = (await capRes.json().catch(() => ({}))) as {
                status?: string;
              };
              if (capData.status !== 'captured') continue;
            }

            const { displayCertId, lorCode } = await finalizeVerifiedCertificatePayment({
              studentId,
              studentData,
              tasksList,
              orderId,
              paymentId: verifiedItem.id,
              amountInr,
              adminAvailable,
            });
            const bundle = await loadStudentBundleWithFallback(studentId);
            return res.json({
              recovered: true,
              unlocked: true,
              certificateUnlocked: true,
              lorUnlocked: true,
              certificateId: displayCertId,
              lorCode,
              ...(bundle || {}),
            });
          } catch {
            // Continue checking other candidate orders
          }
        }

        return res.json({ recovered: false, unlocked: false });
      } catch (err) {
        return respondFirestoreError(res, err, 'Unable to verify pending payment status.');
      }
    }
  );

  app.post(
    ['/api/payments/failed', '/api/payment/failed'],
    requireStudentAuth,
    async (req: AuthenticatedStudentRequest, res) => {
      try {
        const studentId = req.studentAuth!.studentId;
        const body = req.body || {};
        const orderId =
          typeof body.razorpay_order_id === 'string'
            ? body.razorpay_order_id.trim()
            : '';
        const reason =
          typeof body.reason === 'string'
            ? body.reason.trim().slice(0, 300)
            : 'Checkout dismissed or payment failed.';

        if (isValidId(orderId) && canUseAdminFirestore()) {
          try {
            const paymentRef = adminDb.collection('payments').doc(orderId);
            const snap = await paymentRef.get();
            if (
              snap.exists &&
              snap.data()?.studentId === studentId &&
              snap.data()?.status !== 'paid'
            ) {
              const studentRef = adminDb.collection('internshipStudents').doc(studentId);
              const studentSnap = await studentRef.get();
              const batch = adminDb.batch();
              batch.update(paymentRef, {
                status: 'failed',
                failureReason: reason,
                updatedAt: FieldValue.serverTimestamp(),
              });
              if (
                studentSnap.exists &&
                !isStudentCertificateAlreadyUnlocked(
                  studentSnap.data() as Record<string, unknown>
                )
              ) {
                batch.update(studentRef, {
                  certificatePaymentStatus: 'failed',
                  certificateUnlocked: false,
                  updatedAt: FieldValue.serverTimestamp(),
                });
              }
              await batch.commit();
            }
          } catch (err) {
            if (isPermissionDeniedError(err)) {
              adminFirestoreDisabled = true;
            }
          }
        }
        return res.json({ recorded: true });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          'Could not record payment cancellation.'
        );
      }
    }
  );
  app.post(['/api/payments/webhook', '/api/payment/webhook'], async (req, res) => {
    try {
      const webhookSecret = cleanEnvValue(process.env.RAZORPAY_WEBHOOK_SECRET);
      if (!webhookSecret) {
        return res.status(503).json({
          error: 'Razorpay webhook secret is not configured on the server.',
        });
      }

      const providedSig = String(req.headers['x-razorpay-signature'] || '')
        .trim()
        .toLowerCase();
      const rawBody = (req as Request & { rawBody?: string }).rawBody || '';
      if (!providedSig || !rawBody) {
        return res.status(400).json({ error: 'Missing webhook signature or payload.' });
      }

      const expectedSig = crypto
        .createHmac('sha256', webhookSecret)
        .update(rawBody)
        .digest('hex')
        .toLowerCase();
      const providedBuf = Buffer.from(providedSig, 'utf8');
      const expectedBuf = Buffer.from(expectedSig, 'utf8');
      if (
        providedBuf.length !== expectedBuf.length ||
        !crypto.timingSafeEqual(providedBuf, expectedBuf)
      ) {
        return res.status(401).json({ error: 'Invalid webhook signature.' });
      }

      const event = (req.body || {}) as {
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

      const eventName = String(event.event || '');
      if (
        eventName !== 'payment.captured' &&
        eventName !== 'order.paid' &&
        eventName !== 'payment.authorized'
      ) {
        return res.json({ received: true, ignored: true });
      }

      const paymentEntity = event.payload?.payment?.entity;
      const orderEntity = event.payload?.order?.entity;
      const paymentId = String(paymentEntity?.id || '').trim();
      const orderId = String(paymentEntity?.order_id || orderEntity?.id || '').trim();
      if (!isValidId(paymentId) || !isValidId(orderId)) {
        return res.json({ received: true, ignored: true });
      }

      const rzp = getRazorpayCredentials();
      if (!rzp.configured) {
        return res.status(503).json({
          error: 'Razorpay credentials are not configured on the server.',
        });
      }

      const settings = await getAuthoritativeSettings();
      const amountInr = Number(settings.certificateFeeInr || 100);
      const expectedPaise = Math.round(amountInr * 100);
      const authHeader =
        'Basic ' + Buffer.from(`${rzp.keyId}:${rzp.keySecret}`).toString('base64');

      // Always verify authoritative payment state directly from Razorpay API
      const rzpPayRes = await fetch(
        `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`,
        {
          method: 'GET',
          headers: { Authorization: authHeader },
          signal: AbortSignal.timeout(10_000),
        }
      );
      if (!rzpPayRes.ok) {
        return res.status(502).json({ error: 'Unable to confirm payment with Razorpay.' });
      }

      const rzpPayData = (await rzpPayRes.json()) as {
        id?: string;
        order_id?: string;
        status?: string;
        amount?: number;
        currency?: string;
        notes?: { studentId?: string };
      };
      if (
        (rzpPayData.status !== 'captured' && rzpPayData.status !== 'authorized') ||
        (rzpPayData.currency || '').toUpperCase() !== 'INR' ||
        rzpPayData.order_id !== orderId ||
        Number(rzpPayData.amount || 0) < expectedPaise
      ) {
        return res.json({ received: true, ignored: true });
      }

      let studentId = String(
        rzpPayData.notes?.studentId || orderEntity?.notes?.studentId || ''
      ).trim();

      if (!studentId && canUseAdminFirestore()) {
        try {
          const orderDoc = await adminDb.collection('payments').doc(orderId).get();
          if (orderDoc.exists && typeof orderDoc.data()?.studentId === 'string') {
            studentId = String(orderDoc.data()?.studentId).trim();
          }
        } catch (err) {
          if (isPermissionDeniedError(err)) {
            adminFirestoreDisabled = true;
          }
        }
      }

      if (!studentId) {
        const ordRes = await fetch(
          `https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}`,
          {
            method: 'GET',
            headers: { Authorization: authHeader },
            signal: AbortSignal.timeout(10_000),
          }
        );
        if (ordRes.ok) {
          const ordData = (await ordRes.json().catch(() => ({}))) as {
            notes?: { studentId?: string };
          };
          studentId = String(ordData.notes?.studentId || '').trim();
        }
      }

      if (!isValidId(studentId)) {
        return res.json({ received: true, ignored: true });
      }

      if (rzpPayData.status === 'authorized') {
        const capRes = await fetch(
          `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/capture`,
          {
            method: 'POST',
            headers: {
              Authorization: authHeader,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              amount: rzpPayData.amount || expectedPaise,
              currency: 'INR',
            }),
            signal: AbortSignal.timeout(10_000),
          }
        );
        if (!capRes.ok) {
          return res.status(502).json({ error: 'Payment capture failed.' });
        }
        const capData = (await capRes.json().catch(() => ({}))) as {
          status?: string;
        };
        if (capData.status !== 'captured') {
          return res.status(502).json({ error: 'Payment capture did not settle.' });
        }
      }

      const { studentData, tasksList, adminAvailable } =
        await getStudentAndTasksWithFallback(studentId);
      if (!studentData) {
        return res.json({ received: true, ignored: true });
      }

      if (isStudentCertificateAlreadyUnlocked(studentData)) {
        return res.json({ received: true, alreadyUnlocked: true });
      }

      const allTasksApproved =
        tasksList.length >= 5 && tasksList.every((t) => t.status === 'approved');
      if (!allTasksApproved && studentData.internshipStatus !== 'completed') {
        return res.json({ received: true, pendingEligibility: true });
      }

      const { displayCertId, lorCode } = await finalizeVerifiedCertificatePayment({
        studentId,
        studentData,
        tasksList,
        orderId,
        paymentId,
        amountInr,
        adminAvailable,
      });

      return res.json({
        received: true,
        unlocked: true,
        certificateId: displayCertId,
        lorCode,
      });
    } catch (err) {
      return respondFirestoreError(res, err, 'Unable to process Razorpay webhook.');
    }
  });
  app.get('/api/admin/session-check', requireFirebaseAdmin, async (req, res) => {
    try {
      const token = (req.headers.authorization || '').slice(7).trim();
      const decoded = await adminAuth.verifyIdToken(token);
      return res.json({
        authorized: true,
        uid: decoded.uid,
        email: decoded.email,
        emailVerified: Boolean(decoded.email_verified),
      });
    } catch {
      return res.status(401).json({ error: 'Invalid or expired Firebase ID token.' });
    }
  });

  app.get(
    '/api/admin/live-notifications-settings',
    requireFirebaseAdmin,
    async (_req, res) => {
      try {
        const settings = await getLiveNotificationSettings();
        return res.json({
          settings,
          persistenceMode: canUseAdminFirestore() ? 'firestore' : 'local_memory',
        });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          'Could not load live notification settings.'
        );
      }
    }
  );

  app.post(
    '/api/admin/live-notifications-settings',
    requireFirebaseAdmin,
    async (req, res) => {
      try {
        const token = (req.headers.authorization || '').slice(7).trim();
        const decoded = await adminAuth.verifyIdToken(token);
        const adminEmail = String(
          decoded.email || CODEX_ENTERPRISE.adminEmail
        ).toLowerCase();

        const normalized = normalizeLiveNotificationSettings(
          req.body,
          DEFAULT_SETTINGS.domains
        );
        clearLiveFeedCache();

        if (canUseAdminFirestore()) {
          try {
            const logId = `log_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
            const batch = adminDb.batch();
            batch.set(
              adminDb.collection('settings').doc('live_notifications'),
              {
                enabled: normalized.enabled,
                allowApplicantNames: normalized.allowApplicantNames,
                allowedDomains: normalized.allowedDomains,
                frequencySeconds: normalized.frequencySeconds,
                updatedAt: FieldValue.serverTimestamp(),
              }
            );
            batch.set(adminDb.collection('adminActivityLogs').doc(logId), {
              logId,
              adminEmail,
              action: 'UPDATE_LIVE_NOTIFICATIONS',
              targetType: 'settings',
              targetId: 'live_notifications',
              details: `${normalized.enabled ? 'Enabled' : 'Disabled'} popup | Names ${
                normalized.allowApplicantNames ? 'allowed' : 'anonymous'
              } | ${normalized.allowedDomains.length} domains | ${normalized.frequencySeconds}s interval`,
              createdAt: FieldValue.serverTimestamp(),
            });
            await batch.commit();
            const saved = await getLiveNotificationSettings();
            return res.json({
              ok: true,
              settings: saved,
              persistenceMode: 'firestore',
            });
          } catch (err) {
            if (!isPermissionDeniedError(err)) throw err;
            adminFirestoreDisabled = true;
          }
        }

        devLiveSettingsMemory = {
          ...normalized,
          updatedAt: new Date().toISOString(),
        };
        return res.json({
          ok: true,
          settings: devLiveSettingsMemory,
          persistenceMode: 'local_memory',
        });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          'Could not save live notification settings.'
        );
      }
    }
  );

  app.get(
    '/api/admin/rewards-popup-settings',
    requireFirebaseAdmin,
    async (_req, res) => {
      try {
        const settings = await getRewardsPopupSettings();
        return res.json({
          settings,
          persistenceMode: canUseAdminFirestore() ? 'firestore' : 'local_memory',
        });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          'Could not load rewards popup settings.'
        );
      }
    }
  );

  app.get(
    '/api/admin/access-control',
    requireFirebaseAdmin,
    async (_req, res) => {
      try {
        res.setHeader('Cache-Control', 'no-store');
        accessControlCache = null;
        const settings = await getAccessControlSettings();
        const mergedEmails = mergeAllowlistCsv(
          BASELINE_AUTHORIZED_EMAILS,
          process.env.AUTHORIZED_EMAILS
        );
        const mergedPhones = mergeAllowlistCsv(
          BASELINE_AUTHORIZED_PHONES,
          process.env.AUTHORIZED_PHONES
        );
        const envEmailsCount = mergedEmails.split(/[\s,;]+/).filter(Boolean).length;
        const envPhonesCount = mergedPhones.split(/[,;\r\n]+/).filter(Boolean).length;
        return res.json({
          settings,
          envOverrides: {
            emailsCount: envEmailsCount,
            phonesCount: envPhonesCount,
          },
          persistenceMode: canUseAdminFirestore() ? 'firestore' : 'local_memory',
        });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          'Could not load access control settings.'
        );
      }
    }
  );

  app.post(
    '/api/admin/access-control',
    requireFirebaseAdmin,
    async (req, res) => {
      try {
        res.setHeader('Cache-Control', 'no-store');
        const token = (req.headers.authorization || '').slice(7).trim();
        const decoded = await adminAuth.verifyIdToken(token);
        const adminEmail = String(
          decoded.email || CODEX_ENTERPRISE.adminEmail
        ).toLowerCase();

        const normalized = normalizeAccessControlSettings(req.body);
        accessControlCache = null;

        if (canUseAdminFirestore()) {
          try {
            const logId = `log_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
            const batch = adminDb.batch();
            batch.set(adminDb.collection('settings').doc('access_control'), {
              enabled: normalized.enabled,
              requireCaptchaOnAuth: normalized.requireCaptchaOnAuth,
              requireCaptchaOnVerify: normalized.requireCaptchaOnVerify,
              authorizedEmails: normalized.authorizedEmails,
              authorizedPhones: normalized.authorizedPhones,
              updatedAt: FieldValue.serverTimestamp(),
            });
            batch.set(adminDb.collection('adminActivityLogs').doc(logId), {
              logId,
              adminEmail,
              action: 'UPDATE_ACCESS_CONTROL',
              targetType: 'settings',
              targetId: 'access_control',
              details: `Restriction: ${normalized.enabled ? 'ON' : 'OFF'} | Emails: ${normalized.authorizedEmails.length} | Phones: ${normalized.authorizedPhones.length}`,
              createdAt: FieldValue.serverTimestamp(),
            });
            await batch.commit();
            accessControlCache = null;
            const saved = await getAccessControlSettings();
            return res.json({
              ok: true,
              settings: saved,
              persistenceMode: 'firestore',
            });
          } catch (err) {
            if (!isPermissionDeniedError(err)) throw err;
            adminFirestoreDisabled = true;
          }
        }

        devAccessControlMemory = {
          ...normalized,
          updatedAt: new Date().toISOString(),
        };
        accessControlCache = null;
        return res.json({
          ok: true,
          settings: devAccessControlMemory,
          persistenceMode: 'local_memory',
        });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          'Could not save access control settings.'
        );
      }
    }
  );

  app.post(
    '/api/admin/rewards-popup-settings',
    requireFirebaseAdmin,
    async (req, res) => {
      try {
        const token = (req.headers.authorization || '').slice(7).trim();
        const decoded = await adminAuth.verifyIdToken(token);
        const adminEmail = String(
          decoded.email || CODEX_ENTERPRISE.adminEmail
        ).toLowerCase();

        const normalized = normalizeRewardsPopupSettings(req.body);
        clearRewardsPopupCache();

        if (canUseAdminFirestore()) {
          try {
            const logId = `log_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
            const batch = adminDb.batch();
            batch.set(adminDb.collection('settings').doc('rewards_popup'), {
              enabled: normalized.enabled,
              eyebrow: normalized.eyebrow,
              heading: normalized.heading,
              subheading: normalized.subheading,
              cards: normalized.cards,
              bottomBanner: normalized.bottomBanner,
              updatedAt: FieldValue.serverTimestamp(),
            });
            batch.set(adminDb.collection('adminActivityLogs').doc(logId), {
              logId,
              adminEmail,
              action: 'UPDATE_REWARDS_POPUP',
              targetType: 'settings',
              targetId: 'rewards_popup',
              details: `${normalized.enabled ? 'Enabled' : 'Disabled'} automatic rewards popup | Heading: ${normalized.heading}`,
              createdAt: FieldValue.serverTimestamp(),
            });
            await batch.commit();
            const saved = await getRewardsPopupSettings();
            return res.json({
              ok: true,
              settings: saved,
              persistenceMode: 'firestore',
            });
          } catch (err) {
            if (!isPermissionDeniedError(err)) throw err;
            adminFirestoreDisabled = true;
          }
        }

        devRewardsPopupMemory = {
          ...normalized,
          updatedAt: new Date().toISOString(),
        };
        return res.json({
          ok: true,
          settings: devRewardsPopupMemory,
          persistenceMode: 'local_memory',
        });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          'Could not save rewards popup settings.'
        );
      }
    }
  );

  app.get('/api/admin/name-corrections', requireFirebaseAdmin, async (_req, res) => {
    try {
      if (canUseAdminFirestore()) {
        try {
          const snap = await adminDb
            .collection('certificateNameCorrections')
            .orderBy('submittedAt', 'desc')
            .limit(300)
            .get();
          return res.json({
            requests: snap.docs.map((d) => serializeDoc(d.data())),
            persistenceMode: 'firestore',
          });
        } catch (err) {
          if (!isPermissionDeniedError(err)) throw err;
          adminFirestoreDisabled = true;
        }
      }
      return res.json({
        requests: Array.from(nameCorrectionMemoryStore.values()).reverse(),
        persistenceMode: 'local_memory',
      });
    } catch (err) {
      return respondFirestoreError(
        res,
        err,
        'Could not load certificate name correction requests.'
      );
    }
  });

  app.post(
    '/api/admin/name-corrections/:requestId/review',
    requireFirebaseAdmin,
    async (req, res) => {
      try {
        const token = (req.headers.authorization || '').slice(7).trim();
        const decoded = await adminAuth.verifyIdToken(token);
        const adminEmail = String(
          decoded.email || CODEX_ENTERPRISE.adminEmail
        ).toLowerCase();
        const requestId = String(req.params.requestId || '').trim();
        const decision = req.body?.decision;
        const adminNote =
          typeof req.body?.adminNote === 'string'
            ? req.body.adminNote.trim().slice(0, 600)
            : '';

        if (!requestId) {
          return res.status(400).json({ error: 'Request ID is required.' });
        }
        if (decision !== 'approved' && decision !== 'rejected') {
          return res
            .status(400)
            .json({ error: 'Decision must be "approved" or "rejected".' });
        }
        if (decision === 'rejected' && adminNote.length < 3) {
          return res.status(400).json({
            error:
              'Please provide an explanation note before rejecting this correction request.',
          });
        }

        if (canUseAdminFirestore()) {
          try {
            const reqRef = adminDb
              .collection('certificateNameCorrections')
              .doc(requestId);
            const reqSnap = await reqRef.get();
            if (!reqSnap.exists) {
              return res.status(404).json({ error: 'Correction request not found.' });
            }
            const reqData = reqSnap.data()!;
            if (reqData.status !== 'pending') {
              return res.status(409).json({
                error: `Request already marked as ${String(reqData.status)}.`,
              });
            }

            const studentId = String(reqData.studentId || '');
            const requestedName = String(reqData.requestedName || '');
            const previousName = String(reqData.previousName || '');
            const targetCertId = String(reqData.certificateId || '').trim();

            const batch = adminDb.batch();
            batch.update(reqRef, {
              status: decision,
              adminNote:
                adminNote ||
                (decision === 'approved'
                  ? 'Approved and applied to verified certificate record.'
                  : ''),
              reviewedBy: adminEmail,
              reviewedAt: FieldValue.serverTimestamp(),
              updatedAt: FieldValue.serverTimestamp(),
            });

            if (studentId) {
              batch.update(adminDb.collection('internshipStudents').doc(studentId), {
                ...(decision === 'approved' ? { fullName: requestedName } : {}),
                activeNameCorrectionId: '',
                updatedAt: FieldValue.serverTimestamp(),
              });
            }

            if (decision === 'approved') {
              if (targetCertId) {
                const certRef = adminDb.collection('certificates').doc(targetCertId);
                const certSnap = await certRef.get();
                if (certSnap.exists) {
                  const certData = certSnap.data()!;
                  const prevHistory = Array.isArray(certData.nameHistory)
                    ? certData.nameHistory
                    : [];
                  batch.update(certRef, {
                    studentName: requestedName,
                    reissueCount: Number(certData.reissueCount || 0) + 1,
                    nameHistory: [
                      ...prevHistory,
                      {
                        previousName,
                        updatedName: requestedName,
                        correctedAt: new Date().toISOString(),
                        correctedBy: adminEmail,
                        requestId,
                      },
                    ].slice(-20),
                    updatedAt: FieldValue.serverTimestamp(),
                  });
                }
              }

              if (studentId) {
                const lorRef = adminDb
                  .collection('recommendationLetters')
                  .doc(studentId);
                const lorSnap = await lorRef.get();
                if (lorSnap.exists) {
                  batch.update(lorRef, {
                    studentName: requestedName,
                    updatedAt: FieldValue.serverTimestamp(),
                  });
                }
              }
            }

            const logId = `log_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
            batch.set(adminDb.collection('adminActivityLogs').doc(logId), {
              logId,
              adminEmail,
              action:
                decision === 'approved'
                  ? 'APPROVE_NAME_CORRECTION'
                  : 'REJECT_NAME_CORRECTION',
              targetType: decision === 'approved' ? 'certificate' : 'name_correction',
              targetId: targetCertId || requestId,
              details:
                decision === 'approved'
                  ? `Approved name change "${previousName}" -> "${requestedName}" (${requestId})`
                  : `Rejected name change "${previousName}" -> "${requestedName}" (${adminNote})`,
              createdAt: FieldValue.serverTimestamp(),
            });

            await batch.commit();
            return res.json({ ok: true, status: decision, persistenceMode: 'firestore' });
          } catch (err) {
            if (!isPermissionDeniedError(err)) throw err;
            adminFirestoreDisabled = true;
          }
        }

        const memReq = nameCorrectionMemoryStore.get(requestId);
        if (!memReq) {
          return res.status(404).json({ error: 'Correction request not found.' });
        }
        const nowIso = new Date().toISOString();
        nameCorrectionMemoryStore.set(requestId, {
          ...memReq,
          status: decision,
          adminNote,
          reviewedBy: adminEmail,
          reviewedAt: nowIso,
          updatedAt: nowIso,
        });
        const sid = String(memReq.studentId || '');
        const memStudent = studentMemoryStore.get(sid);
        if (memStudent) {
          studentMemoryStore.set(sid, {
            ...memStudent,
            ...(decision === 'approved' ? { fullName: memReq.requestedName } : {}),
            activeNameCorrectionId: '',
          });
        }
        return res.json({ ok: true, status: decision, persistenceMode: 'local_memory' });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          'Could not review certificate name correction request.'
        );
      }
    }
  );

  app.get('/api/admin/consultations', requireFirebaseAdmin, async (_req, res) => {
    try {
      if (!canUseAdminFirestore()) {
        return res.status(503).json({
          code: 'FIRESTORE_IAM_REQUIRED',
          error:
            'Server-side consultation listing requires Firebase Admin SDK IAM credentials.',
        });
      }
      const snap = await adminDb
        .collection('consultation_requests')
        .orderBy('submittedAt', 'desc')
        .limit(300)
        .get();
      return res.json({
        requests: snap.docs.map((d) => serializeDoc(d.data())),
        persistenceMode: 'firestore',
      });
    } catch (err) {
      return respondFirestoreError(
        res,
        err,
        'Could not load consultation requests.'
      );
    }
  });

  app.post(
    '/api/admin/consultations/:requestId/update',
    requireFirebaseAdmin,
    async (req, res) => {
      try {
        if (!canUseAdminFirestore()) {
          return res.status(503).json({
            code: 'FIRESTORE_IAM_REQUIRED',
            error:
              'Server-side consultation updates require Firebase Admin SDK IAM credentials.',
          });
        }
        const token = (req.headers.authorization || '').slice(7).trim();
        const decoded = await adminAuth.verifyIdToken(token);
        const adminEmail = String(
          decoded.email || CODEX_ENTERPRISE.adminEmail
        ).toLowerCase();
        const requestId = String(req.params.requestId || '').trim();
        const status = req.body?.status;
        const adminNotes =
          typeof req.body?.adminNotes === 'string'
            ? req.body.adminNotes.trim().slice(0, 1500)
            : '';

        if (!requestId) {
          return res.status(400).json({ error: 'Request ID is required.' });
        }
        if (!['NEW', 'IN_PROGRESS', 'COMPLETED'].includes(status)) {
          return res.status(400).json({
            error: 'Status must be NEW, IN_PROGRESS, or COMPLETED.',
          });
        }

        const docRef = adminDb.collection('consultation_requests').doc(requestId);
        const snap = await docRef.get();
        if (!snap.exists) {
          return res.status(404).json({ error: 'Consultation request not found.' });
        }

        const logId = `log_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
        const batch = adminDb.batch();
        batch.update(docRef, {
          status,
          adminNotes,
          reviewedBy: adminEmail,
          updatedAt: FieldValue.serverTimestamp(),
        });
        batch.set(adminDb.collection('adminActivityLogs').doc(logId), {
          logId,
          adminEmail,
          action: 'UPDATE_CONSULTATION',
          targetType: 'consultation',
          targetId: requestId,
          details: `Set consultation status to ${status}${adminNotes ? ' | Notes updated' : ''}`,
          createdAt: FieldValue.serverTimestamp(),
        });
        await batch.commit();

        return res.json({ ok: true, status, persistenceMode: 'firestore' });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          'Could not update consultation request.'
        );
      }
    }
  );

  app.delete(
    '/api/admin/consultations/:requestId',
    requireFirebaseAdmin,
    async (req, res) => {
      try {
        if (!canUseAdminFirestore()) {
          return res.status(503).json({
            code: 'FIRESTORE_IAM_REQUIRED',
            error:
              'Server-side consultation deletion requires Firebase Admin SDK IAM credentials.',
          });
        }
        const token = (req.headers.authorization || '').slice(7).trim();
        const decoded = await adminAuth.verifyIdToken(token);
        const adminEmail = String(
          decoded.email || CODEX_ENTERPRISE.adminEmail
        ).toLowerCase();
        const requestId = String(req.params.requestId || '').trim();
        if (!requestId) {
          return res.status(400).json({ error: 'Request ID is required.' });
        }

        const docRef = adminDb.collection('consultation_requests').doc(requestId);
        const snap = await docRef.get();
        if (!snap.exists) {
          return res.status(404).json({ error: 'Consultation request not found.' });
        }

        const logId = `log_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
        const batch = adminDb.batch();
        batch.delete(docRef);
        batch.set(adminDb.collection('adminActivityLogs').doc(logId), {
          logId,
          adminEmail,
          action: 'DELETE_CONSULTATION',
          targetType: 'consultation',
          targetId: requestId,
          details: `Deleted consultation inquiry ${requestId}`,
          createdAt: FieldValue.serverTimestamp(),
        });
        await batch.commit();

        return res.json({ ok: true, deletedId: requestId, persistenceMode: 'firestore' });
      } catch (err) {
        return respondFirestoreError(
          res,
          err,
          'Could not delete consultation request.'
        );
      }
    }
  );

  if (includeCatchAll) {
    // Strict API catch-all: Guarantees unhandled API routes return JSON 404 and NEVER fall through to HTML
    app.all('/api/*', (req, res) => {
      res.status(404).json({
        error: `API route ${req.method} ${req.originalUrl || req.url} not found.`,
      });
    });
  }

  // Always return JSON for malformed JSON bodies or unexpected Express errors
  const jsonErrorHandler: ErrorRequestHandler = (err, _req, res, next) => {
    if (res.headersSent) return next(err);
    const status =
      typeof (err as { status?: unknown })?.status === 'number'
        ? ((err as { status: number }).status)
        : 500;
    const isSyntax = err instanceof SyntaxError && status === 400;
    return res.status(status).json({
      error: isSyntax
        ? 'Invalid JSON request payload.'
        : 'An unexpected server error occurred. Please try again.',
    });
  };
  app.use(jsonErrorHandler);

  return app;
}
