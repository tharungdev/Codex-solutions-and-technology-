import embeddedAppletConfig from '../firebase-applet-config.json';
import {
  CODEX_ENTERPRISE,
  computeInclusive30DayPeriod,
  normalizeCertificateId,
  normalizeCompanyEmail,
} from '../src/data/curriculum';
import { INTERNSHIP_DOMAINS } from '../src/types';
import {
  cleanEnvValue,
  normalizePrivateKey,
  randomHex,
  sha256Hex,
  signGoogleServiceAccountJwt,
} from './crypto';
import type {
  Env,
  FirebaseConfigJson,
  WebsiteSettingsResponse,
} from './types';

export const DEFAULT_SETTINGS: WebsiteSettingsResponse = {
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

export interface ServiceAccountCreds {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

export interface FirebaseRuntime {
  projectId: string;
  databaseId: string;
  apiKey: string;
  restBase: string;
  docPrefix: string;
  serviceAccount: ServiceAccountCreds | null;
  hasServiceAccount: boolean;
}

export class FirestoreError extends Error {
  status: number;
  code: string;
  isPermissionDenied: boolean;

  constructor(
    message: string,
    options: { status?: number; code?: string; isPermissionDenied?: boolean } = {}
  ) {
    super(message);
    this.name = 'FirestoreError';
    this.status = options.status ?? 500;
    this.code = options.code ?? 'FIRESTORE_ERROR';
    this.isPermissionDenied = options.isPermissionDenied ?? false;
  }
}

export function isPermissionDeniedError(err: unknown): boolean {
  if (!err) return false;
  if (err instanceof FirestoreError) return err.isPermissionDenied;
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('UNAUTHENTICATED') ||
    msg.includes(' 403') ||
    msg.includes('(403)')
  );
}

export function resolveFirebaseRuntime(env: Env): FirebaseRuntime {
  const embedded = embeddedAppletConfig as FirebaseConfigJson;
  const projectId =
    cleanEnvValue(env.FIREBASE_PROJECT_ID) || embedded.projectId || 'codex-solutions-live';
  const databaseId = embedded.firestoreDatabaseId || '(default)';
  const apiKey = cleanEnvValue(env.FIREBASE_WEB_API_KEY) || embedded.apiKey || '';
  const docPrefix = `projects/${projectId}/databases/${databaseId}/documents`;
  const restBase = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/${encodeURIComponent(databaseId)}`;

  const expectedSuffix = `@${projectId}.iam.gserviceaccount.com`;
  let serviceAccount: ServiceAccountCreds | null = null;

  const rawJson = cleanEnvValue(env.FIREBASE_SERVICE_ACCOUNT_JSON);
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson) as {
        project_id?: string;
        client_email?: string;
        private_key?: string;
      };
      if (
        parsed.client_email &&
        parsed.private_key &&
        parsed.project_id === projectId &&
        parsed.client_email.endsWith(expectedSuffix)
      ) {
        serviceAccount = {
          projectId,
          clientEmail: parsed.client_email,
          privateKey: normalizePrivateKey(parsed.private_key),
        };
      }
    } catch {
      // Ignore malformed JSON; check individual env vars next
    }
  }

  if (!serviceAccount) {
    const clientEmail = cleanEnvValue(env.FIREBASE_CLIENT_EMAIL);
    const privateKey = cleanEnvValue(env.FIREBASE_PRIVATE_KEY);
    if (clientEmail && privateKey && clientEmail.endsWith(expectedSuffix)) {
      serviceAccount = {
        projectId,
        clientEmail,
        privateKey: normalizePrivateKey(privateKey),
      };
    }
  }

  return {
    projectId,
    databaseId,
    apiKey,
    restBase,
    docPrefix,
    serviceAccount,
    hasServiceAccount: Boolean(serviceAccount),
  };
}

// Isolate-scoped OAuth2 token cache keyed by projectId:clientEmail
let cachedOAuthToken: {
  cacheKey: string;
  accessToken: string;
  expiresAtMs: number;
} | null = null;

async function getServiceAccountAccessToken(
  runtime: FirebaseRuntime
): Promise<string | null> {
  if (!runtime.serviceAccount) return null;
  const { projectId, clientEmail, privateKey } = runtime.serviceAccount;
  const cacheKey = `${projectId}:${clientEmail}`;

  if (
    cachedOAuthToken &&
    cachedOAuthToken.cacheKey === cacheKey &&
    Date.now() < cachedOAuthToken.expiresAtMs
  ) {
    return cachedOAuthToken.accessToken;
  }

  const assertion = await signGoogleServiceAccountJwt({
    clientEmail,
    privateKeyPem: privateKey,
  });

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new FirestoreError(
      `Google Service Account token exchange failed (${res.status}): ${errText.slice(0, 200)}`,
      { status: 503, code: 'FIRESTORE_IAM_REQUIRED', isPermissionDenied: true }
    );
  }

  const json = (await res.json()) as {
    access_token?: string;
    expires_in?: number;
  };
  if (!json.access_token) {
    throw new FirestoreError('Google OAuth token response missing access_token.', {
      status: 503,
      code: 'FIRESTORE_IAM_REQUIRED',
      isPermissionDenied: true,
    });
  }

  const ttlSec = Math.max(60, Number(json.expires_in || 3600) - 60);
  cachedOAuthToken = {
    cacheKey,
    accessToken: json.access_token,
    expiresAtMs: Date.now() + ttlSec * 1000,
  };
  return json.access_token;
}

async function firestoreFetch(
  runtime: FirebaseRuntime,
  pathWithLeadingSlash: string,
  init: RequestInit = {},
  options: { requireServiceAccount?: boolean } = {}
): Promise<Response> {
  let accessToken: string | null = null;
  if (runtime.hasServiceAccount) {
    accessToken = await getServiceAccountAccessToken(runtime);
  } else if (options.requireServiceAccount) {
    throw new FirestoreError(
      `Server-side Firestore query requires service account credentials for ${runtime.projectId}.`,
      { status: 503, code: 'FIRESTORE_IAM_REQUIRED', isPermissionDenied: true }
    );
  }

  const headers = new Headers(init.headers);
  let url = `${runtime.restBase}${pathWithLeadingSlash}`;

  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  } else {
    if (!runtime.apiKey) {
      throw new FirestoreError(
        'Firebase Web API key missing in configuration.',
        { status: 500, code: 'FIREBASE_CONFIG_MISSING' }
      );
    }
    const sep = url.includes('?') ? '&' : '?';
    url += `${sep}key=${encodeURIComponent(runtime.apiKey)}`;
  }

  return fetch(url, {
    ...init,
    headers,
  });
}

// ---------------------------------------------------------------------------
// Firestore Value Encoders / Decoders
// ---------------------------------------------------------------------------

export function decodeFsValue(val: Record<string, unknown> | undefined): unknown {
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

export function encodeFsValue(value: unknown): Record<string, unknown> {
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

export function encodeFsFields(
  obj: Record<string, unknown>
): Record<string, Record<string, unknown>> {
  const fields: Record<string, Record<string, unknown>> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) fields[k] = encodeFsValue(v);
  }
  return fields;
}

function decodeFsFieldsMap(
  fields?: Record<string, Record<string, unknown>>
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (fields) {
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFsValue(v);
    }
  }
  return out;
}

export interface FsDocSnapshot {
  id: string;
  updateTime?: string;
  data: Record<string, unknown>;
}

export async function fsRestGetDocWithMeta(
  runtime: FirebaseRuntime,
  collectionName: string,
  docId: string
): Promise<FsDocSnapshot | null> {
  if (!/^[a-zA-Z0-9_\-]{1,128}$/.test(docId)) {
    return null;
  }
  const path = `/documents/${encodeURIComponent(collectionName)}/${encodeURIComponent(
    docId
  )}`;
  const res = await firestoreFetch(runtime, path, { method: 'GET' });
  if (res.status === 404) return null;
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    const denied =
      res.status === 401 ||
      res.status === 403 ||
      body.includes('PERMISSION_DENIED') ||
      body.includes('UNAUTHENTICATED');
    throw new FirestoreError(
      `Firestore REST GET ${collectionName}/${docId} failed (${res.status}): ${body}`,
      { status: res.status, isPermissionDenied: denied }
    );
  }
  const json = (await res.json()) as {
    name?: string;
    updateTime?: string;
    fields?: Record<string, Record<string, unknown>>;
  };
  return {
    id: docId,
    updateTime: json.updateTime,
    data: decodeFsFieldsMap(json.fields),
  };
}

export async function fsRestGetDoc(
  runtime: FirebaseRuntime,
  collectionName: string,
  docId: string
): Promise<Record<string, unknown> | null> {
  const snap = await fsRestGetDocWithMeta(runtime, collectionName, docId);
  return snap ? snap.data : null;
}

export async function fsRestCommit(
  runtime: FirebaseRuntime,
  writes: Array<Record<string, unknown>>
): Promise<void> {
  const res = await firestoreFetch(runtime, '/documents:commit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ writes }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const denied =
      res.status === 401 ||
      res.status === 403 ||
      errText.includes('PERMISSION_DENIED') ||
      errText.includes('UNAUTHENTICATED');
    throw new FirestoreError(
      `Firestore REST commit failed (${res.status}): ${errText}`,
      { status: res.status, isPermissionDenied: denied }
    );
  }
}

export interface RunQueryFilter {
  field: string;
  op?: 'EQUAL' | 'IN';
  value: unknown;
}

export interface RunQueryOrderBy {
  field: string;
  direction?: 'ASCENDING' | 'DESCENDING';
}

export async function fsRestRunQuery(
  runtime: FirebaseRuntime,
  collectionId: string,
  filters: RunQueryFilter[],
  limitCount = 25,
  orderBy?: RunQueryOrderBy[]
): Promise<Array<FsDocSnapshot>> {
  if (!runtime.hasServiceAccount) {
    return [];
  }

  const fieldFilters = filters.map((f) => ({
    fieldFilter: {
      field: { fieldPath: f.field },
      op: f.op || 'EQUAL',
      value: encodeFsValue(f.value),
    },
  }));

  const whereClause =
    fieldFilters.length === 1
      ? fieldFilters[0]
      : fieldFilters.length > 1
      ? {
          compositeFilter: {
            op: 'AND',
            filters: fieldFilters,
          },
        }
      : undefined;

  const structuredQuery: Record<string, unknown> = {
    from: [{ collectionId }],
    limit: limitCount,
  };
  if (whereClause) {
    structuredQuery.where = whereClause;
  }
  if (Array.isArray(orderBy) && orderBy.length > 0) {
    structuredQuery.orderBy = orderBy.map((o) => ({
      field: { fieldPath: o.field },
      direction: o.direction || 'DESCENDING',
    }));
  }

  const res = await firestoreFetch(
    runtime,
    '/documents:runQuery',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ structuredQuery }),
    },
    { requireServiceAccount: true }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const denied =
      res.status === 401 ||
      res.status === 403 ||
      errText.includes('PERMISSION_DENIED') ||
      errText.includes('UNAUTHENTICATED');
    throw new FirestoreError(
      `Firestore REST runQuery ${collectionId} failed (${res.status}): ${errText}`,
      { status: res.status, isPermissionDenied: denied }
    );
  }

  const rows = (await res.json()) as Array<{
    document?: {
      name?: string;
      updateTime?: string;
      fields?: Record<string, Record<string, unknown>>;
    };
  }>;

  const results: Array<FsDocSnapshot> = [];
  for (const row of rows) {
    if (!row.document?.fields) continue;
    const parts = (row.document.name || '').split('/');
    const docId = parts[parts.length - 1] || '';
    results.push({
      id: docId,
      updateTime: row.document.updateTime,
      data: decodeFsFieldsMap(row.document.fields),
    });
  }
  return results;
}

// ---------------------------------------------------------------------------
// Domain Helpers
// ---------------------------------------------------------------------------

export function formatIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export async function getAuthoritativeSettings(
  runtime: FirebaseRuntime
): Promise<WebsiteSettingsResponse> {
  try {
    const d = await fsRestGetDoc(runtime, 'settings', 'public');
    if (d) {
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
  } catch {
    // Use defaults cleanly if settings doc cannot be reached
  }
  return DEFAULT_SETTINGS;
}

export function isStudentCertificateAlreadyUnlocked(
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

export async function getStudentAndTasks(
  runtime: FirebaseRuntime,
  studentId: string
): Promise<{
  studentData: Record<string, unknown> | null;
  tasksList: Array<Record<string, unknown>>;
}> {
  const studentData = await fsRestGetDoc(
    runtime,
    'internshipStudents',
    studentId
  ).catch(() => null);

  let tasksList: Array<Record<string, unknown>> = [];
  if (runtime.hasServiceAccount) {
    try {
      const snaps = await fsRestRunQuery(
        runtime,
        'taskSubmissions',
        [{ field: 'studentId', value: studentId }],
        20
      );
      tasksList = snaps.map((s) => s.data);
    } catch {
      // Fall back to direct doc reads below
    }
  }

  if (tasksList.length < 5) {
    const taskDocs = await Promise.all(
      [1, 2, 3, 4, 5].map((order) =>
        fsRestGetDoc(runtime, 'taskSubmissions', `${studentId}_module_${order}`).catch(
          () => null
        )
      )
    );
    const filtered = taskDocs.filter(
      (t): t is Record<string, unknown> => t !== null && typeof t === 'object'
    );
    if (filtered.length > 0) {
      tasksList = filtered;
    }
  }

  return { studentData, tasksList };
}

export async function loadStudentBundle(
  runtime: FirebaseRuntime,
  studentId: string
): Promise<{
  student: Record<string, unknown>;
  tasks: Array<Record<string, unknown>>;
  payments: Array<Record<string, unknown>>;
  certificate: Record<string, unknown> | null;
  lor: Record<string, unknown> | null;
  tickets: Array<Record<string, unknown>>;
  nameCorrections: Array<Record<string, unknown>>;
} | null> {
  const student = await fsRestGetDoc(
    runtime,
    'internshipStudents',
    studentId
  ).catch(() => null);
  if (!student) return null;

  let tasks: Array<Record<string, unknown>> = [];
  if (runtime.hasServiceAccount) {
    try {
      const qTasks = await fsRestRunQuery(
        runtime,
        'taskSubmissions',
        [{ field: 'studentId', value: studentId }],
        20
      );
      tasks = qTasks.map((s) => s.data);
    } catch {
      tasks = [];
    }
  }
  if (tasks.length === 0) {
    const taskResults = await Promise.all(
      [1, 2, 3, 4, 5].map((order) =>
        fsRestGetDoc(runtime, 'taskSubmissions', `${studentId}_module_${order}`).catch(
          () => null
        )
      )
    );
    tasks = taskResults.filter(
      (t): t is Record<string, unknown> => t !== null && typeof t === 'object'
    );
  }
  tasks.sort((a, b) => Number(a.order || 0) - Number(b.order || 0));

  let payments: Array<Record<string, unknown>> = [];
  if (runtime.hasServiceAccount) {
    try {
      const qPayments = await fsRestRunQuery(
        runtime,
        'payments',
        [{ field: 'studentId', value: studentId }],
        20
      );
      payments = qPayments.map((s) => s.data);
      payments.sort((a, b) => {
        const sa = Number((a.createdAt as { seconds?: number } | undefined)?.seconds || 0);
        const sb = Number((b.createdAt as { seconds?: number } | undefined)?.seconds || 0);
        return sb - sa;
      });
    } catch {
      payments = [];
    }
  }

  let certificate: Record<string, unknown> | null = null;
  if (runtime.hasServiceAccount) {
    try {
      const qCerts = await fsRestRunQuery(
        runtime,
        'certificates',
        [{ field: 'studentId', value: studentId }],
        5
      );
      if (qCerts.length > 0) certificate = qCerts[0].data;
    } catch {
      certificate = null;
    }
  }

  if (!certificate) {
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
        const docData = await fsRestGetDoc(
          runtime,
          'certificates',
          candidate
        ).catch(() => null);
        if (docData) {
          certificate = docData;
          break;
        }
      }
    }
  }

  let tickets: Array<Record<string, unknown>> = [];
  if (runtime.hasServiceAccount) {
    try {
      const qTickets = await fsRestRunQuery(
        runtime,
        'supportTickets',
        [{ field: 'studentId', value: studentId }],
        25
      );
      tickets = qTickets.map((s) => s.data);
      tickets.sort((a, b) => {
        const sa = Number((a.createdAt as { seconds?: number } | undefined)?.seconds || 0);
        const sb = Number((b.createdAt as { seconds?: number } | undefined)?.seconds || 0);
        return sb - sa;
      });
    } catch {
      tickets = [];
    }
  }
  if (tickets.length === 0) {
    const ticketIds = Array.isArray(student.ticketIds)
      ? student.ticketIds.map(String)
      : [];
    const ticketResults = await Promise.all(
      ticketIds.map((tid) =>
        fsRestGetDoc(runtime, 'supportTickets', tid).catch(() => null)
      )
    );
    tickets = ticketResults
      .filter((t): t is Record<string, unknown> => t !== null)
      .reverse();
  }

  const lor = await fsRestGetDoc(
    runtime,
    'recommendationLetters',
    studentId
  ).catch(() => null);

  let nameCorrections: Array<Record<string, unknown>> = [];
  if (runtime.hasServiceAccount) {
    try {
      const qCorrections = await fsRestRunQuery(
        runtime,
        'certificateNameCorrections',
        [{ field: 'studentId', value: studentId }],
        20
      );
      nameCorrections = qCorrections.map((s) => s.data);
      nameCorrections.sort((a, b) => {
        const sa = Number((a.submittedAt as { seconds?: number } | undefined)?.seconds || 0);
        const sb = Number((b.submittedAt as { seconds?: number } | undefined)?.seconds || 0);
        return sb - sa;
      });
    } catch {
      nameCorrections = [];
    }
  }
  if (nameCorrections.length === 0) {
    const reqIds = Array.isArray(student.nameCorrectionIds)
      ? student.nameCorrectionIds.map(String)
      : [];
    const reqResults = await Promise.all(
      reqIds.map((rid) =>
        fsRestGetDoc(runtime, 'certificateNameCorrections', rid).catch(() => null)
      )
    );
    nameCorrections = reqResults
      .filter((r): r is Record<string, unknown> => r !== null)
      .reverse();
  }

  return { student, tasks, payments, certificate, lor, tickets, nameCorrections };
}

export async function generateNextCertificateId(
  runtime: FirebaseRuntime
): Promise<{ displayId: string; docKey: string }> {
  const year = new Date().getFullYear();

  if (runtime.hasServiceAccount) {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const counterSnap = await fsRestGetDocWithMeta(
          runtime,
          'counters',
          'certificates'
        );
        let current = 0;
        if (counterSnap) {
          const data = counterSnap.data;
          current =
            typeof data.currentNumber === 'number'
              ? data.currentNumber
              : Number(data.count || 0);
        } else {
          const existingCerts = await fsRestRunQuery(runtime, 'certificates', [], 500);
          current = existingCerts.length;
        }

        const nextVal = current + 1;
        const candidateId = `CODEX-INT-${year}-${String(nextVal).padStart(5, '0')}`;

        await fsRestCommit(runtime, [
          {
            update: {
              name: `${runtime.docPrefix}/counters/certificates`,
              fields: encodeFsFields({
                currentNumber: nextVal,
                count: nextVal,
                year,
              }),
            },
            currentDocument: counterSnap?.updateTime
              ? { updateTime: counterSnap.updateTime }
              : { exists: false },
            updateMask: {
              fieldPaths: ['currentNumber', 'count', 'year'],
            },
            updateTransforms: [
              { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
            ],
          },
        ]);

        const collision = await fsRestGetDoc(
          runtime,
          'certificates',
          candidateId
        ).catch(() => null);
        if (!collision) {
          return { displayId: candidateId, docKey: candidateId };
        }
      } catch {
        // Optimistic concurrency collision or transient retry
      }
    }
  }

  for (let num = 1; num <= 200; num++) {
    const candidate = `CODEX-INT-${year}-${String(num).padStart(5, '0')}`;
    const existing = await fsRestGetDoc(runtime, 'certificates', candidate).catch(
      () => null
    );
    if (!existing) {
      return { displayId: candidate, docKey: candidate };
    }
  }

  const fallback = randomHex(3).toUpperCase();
  const certId = `CODEX-INT-${year}-${fallback}`;
  return { displayId: certId, docKey: certId };
}

export function deriveLorCode(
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
  const suffix = cleanCert.replace(/[^A-Z0-9]/g, '').slice(-6) || randomHex(3).toUpperCase();
  return `CODEX-LOR-${year}-${suffix}`;
}

function buildFactualLorSummary(params: {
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

export async function ensureVerifiedLorRecord(
  runtime: FirebaseRuntime,
  params: {
    studentId: string;
    studentData: Record<string, unknown>;
    tasksList?: Array<Record<string, unknown>>;
    displayCertId: string;
    paymentId: string;
    issueDate?: string;
  }
): Promise<{ lorCode: string; lorIssuedDate: string }> {
  const { studentId, studentData, tasksList = [], displayCertId, paymentId } = params;
  const issueDate = params.issueDate || formatIsoDate(new Date());
  const period = computeInclusive30DayPeriod(
    typeof studentData.internshipStartDate === 'string'
      ? studentData.internshipStartDate
      : undefined
  );

  const existingLor = await fsRestGetDoc(
    runtime,
    'recommendationLetters',
    studentId
  ).catch(() => null);

  const lorCode = deriveLorCode(displayCertId, studentData, existingLor);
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
  const defaultSummary = buildFactualLorSummary({
    studentName,
    internshipDomain,
    approvedTitles: approvedTaskTitles,
  }).slice(0, 1200);

  // Idempotent: if already approved with a valid lorCode, preserve admin edits & avoid duplicate writes
  if (
    existingLor &&
    existingLor.status === 'approved' &&
    typeof existingLor.lorCode === 'string' &&
    existingLor.lorCode.trim().length >= 6
  ) {
    return { lorCode: existingLor.lorCode.trim(), lorIssuedDate };
  }

  const baseLorFields: Record<string, unknown> = {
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

  try {
    if (!existingLor) {
      await fsRestCommit(runtime, [
        {
          update: {
            name: `${runtime.docPrefix}/recommendationLetters/${studentId}`,
            fields: encodeFsFields(baseLorFields),
          },
          currentDocument: { exists: false },
          updateTransforms: [
            { fieldPath: 'requestedAt', setToServerValue: 'REQUEST_TIME' },
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
          ],
        },
      ]);
    } else {
      await fsRestCommit(runtime, [
        {
          update: {
            name: `${runtime.docPrefix}/recommendationLetters/${studentId}`,
            fields: encodeFsFields({
              status: 'approved',
              lorCode,
              adminRemarks: baseLorFields.adminRemarks,
              performanceSummary: baseLorFields.performanceSummary,
              issuedDate: lorIssuedDate,
              reviewedBy: baseLorFields.reviewedBy,
              certificateId: displayCertId,
              paymentId: baseLorFields.paymentId,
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
    // Non-blocking fallback if live rules haven't been updated yet; student record + certificate remain verified
  }

  return { lorCode, lorIssuedDate };
}

export async function finalizeVerifiedCertificatePayment(
  runtime: FirebaseRuntime,
  params: {
    studentId: string;
    studentData: Record<string, unknown>;
    tasksList?: Array<Record<string, unknown>>;
    orderId: string;
    paymentId: string;
    amountInr: number;
  }
): Promise<{
  displayCertId: string;
  docKey: string;
  lorCode: string;
  lorIssuedDate: string;
}> {
  const { studentId, studentData, tasksList = [], orderId, paymentId, amountInr } = params;

  const period = computeInclusive30DayPeriod(
    typeof studentData.internshipStartDate === 'string'
      ? studentData.internshipStartDate
      : undefined
  );
  const issueDate = formatIsoDate(new Date());

  let displayCertId = '';
  let docKey = '';
  let existingCertDoc: Record<string, unknown> | null = null;
  const existingCertRaw =
    typeof studentData.completionCertId === 'string' &&
    studentData.completionCertId.trim()
      ? studentData.completionCertId.trim()
      : typeof studentData.certificateId === 'string' &&
        studentData.certificateId.trim()
      ? studentData.certificateId.trim()
      : '';

  if (existingCertRaw) {
    const normalized = normalizeCertificateId(existingCertRaw);
    displayCertId = normalized;
    docKey = /^CODEX-INT-/i.test(normalized)
      ? normalized
      : normalized.replace(/[\/\-]/g, '_');
    existingCertDoc = await fsRestGetDoc(runtime, 'certificates', docKey).catch(
      () => null
    );
  } else if (runtime.hasServiceAccount) {
    const existingForStudent = await fsRestRunQuery(
      runtime,
      'certificates',
      [{ field: 'studentId', op: 'EQUAL', value: studentId }],
      10
    ).catch(() => []);
    const verifiedExisting = existingForStudent.find(
      (snap) => String(snap.data.status || '') === 'VERIFIED'
    );
    if (verifiedExisting) {
      const normalized = normalizeCertificateId(
        String(verifiedExisting.data.certificateId || verifiedExisting.id)
      );
      displayCertId = normalized;
      docKey = verifiedExisting.id;
      existingCertDoc = verifiedExisting.data;
    }
  }

  if (!displayCertId) {
    const nextCert = await generateNextCertificateId(runtime);
    displayCertId = nextCert.displayId;
    docKey = nextCert.docKey;
    existingCertDoc = await fsRestGetDoc(runtime, 'certificates', docKey).catch(
      () => null
    );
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

  // 1. Ensure student doc is completed before atomic certificate + student commit (matches firestore.rules)
  if (studentData.internshipStatus !== 'completed') {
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

  const existingLorSnap = await fsRestGetDoc(
    runtime,
    'recommendationLetters',
    studentId
  ).catch(() => null);
  const lorCode = deriveLorCode(displayCertId, studentData, existingLorSnap);
  const lorIssuedDate =
    existingLorSnap &&
    typeof existingLorSnap.issuedDate === 'string' &&
    existingLorSnap.issuedDate.trim()
      ? existingLorSnap.issuedDate.trim()
      : issueDate;

  // 2. Atomically create the certificate AND unlock the student record in a single commit
  //    (prevents orphaned duplicate certificates if any student field fails rules validation)
  const buildCertWrite = (): Record<string, unknown> => ({
    update: {
      name: `${runtime.docPrefix}/certificates/${docKey}`,
      fields: encodeFsFields({
        ...certPayload,
        lastDownloadedAt: null,
      }),
    },
    currentDocument: { exists: false },
    updateTransforms: [
      { fieldPath: 'issuedAt', setToServerValue: 'REQUEST_TIME' },
    ],
  });

  const studentWriteFull: Record<string, unknown> = {
    update: {
      name: `${runtime.docPrefix}/internshipStudents/${studentId}`,
      fields: encodeFsFields({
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
        lorCode,
        lorIssuedDate,
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
      }),
    },
    updateMask: {
      fieldPaths: [
        'internshipStatus',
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

  const studentWriteMedium: Record<string, unknown> = {
    update: {
      name: `${runtime.docPrefix}/internshipStudents/${studentId}`,
      fields: encodeFsFields({
        internshipStatus: 'completed',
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
        'internshipStatus',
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

  const studentWriteMinimal: Record<string, unknown> = {
    update: {
      name: `${runtime.docPrefix}/internshipStudents/${studentId}`,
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

  const runAtomicPair = async (studentWrite: Record<string, unknown>) => {
    const writes = existingCertDoc ? [studentWrite] : [buildCertWrite(), studentWrite];
    await fsRestCommit(runtime, writes);
  };

  try {
    await runAtomicPair(studentWriteFull);
  } catch {
    // Re-check in case a concurrent request just created the certificate doc
    if (!existingCertDoc) {
      existingCertDoc = await fsRestGetDoc(runtime, 'certificates', docKey).catch(
        () => null
      );
    }
    try {
      await runAtomicPair(studentWriteMedium);
    } catch {
      if (!existingCertDoc) {
        existingCertDoc = await fsRestGetDoc(runtime, 'certificates', docKey).catch(
          () => null
        );
      }
      await runAtomicPair(studentWriteMinimal);
    }
  }

  // 4. Idempotently create/unlock verified Letter of Recommendation record
  const ensuredLor = await ensureVerifiedLorRecord(runtime, {
    studentId,
    studentData: { ...studentData, lorCode, lorIssuedDate },
    tasksList,
    displayCertId,
    paymentId,
    issueDate: lorIssuedDate,
  });

  // 5. Write authoritative payment record when Service Account is configured
  if (runtime.hasServiceAccount) {
    try {
      const existingPay = await fsRestGetDoc(runtime, 'payments', orderId).catch(
        () => null
      );
      const transforms: Array<Record<string, unknown>> = [
        { fieldPath: 'verifiedAt', setToServerValue: 'REQUEST_TIME' },
        { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
      ];
      if (!existingPay) {
        transforms.push({ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' });
      }
      await fsRestCommit(runtime, [
        {
          update: {
            name: `${runtime.docPrefix}/payments/${orderId}`,
            fields: encodeFsFields({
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
            }),
          },
          updateMask: {
            fieldPaths: [
              'paymentId',
              'studentId',
              'studentCode',
              'studentName',
              'studentEmail',
              'internshipDomain',
              'razorpayOrderId',
              'razorpayPaymentId',
              'amountInr',
              'currency',
              'status',
              'failureReason',
              'certificateId',
              'certificateUnlocked',
              'lorUnlocked',
              'lorCode',
            ],
          },
          updateTransforms: transforms,
        },
      ]);
    } catch {
      // Payment record write is non-blocking once certificate + LOR unlock succeeded
    }
  }

  return {
    displayCertId,
    docKey,
    lorCode: ensuredLor.lorCode,
    lorIssuedDate: ensuredLor.lorIssuedDate,
  };
}

export async function logCreatedOrder(
  runtime: FirebaseRuntime,
  params: {
    studentId: string;
    studentData: Record<string, unknown>;
    orderId: string;
    amountInr: number;
  }
): Promise<void> {
  if (!runtime.hasServiceAccount) return;
  const { studentId, studentData, orderId, amountInr } = params;
  try {
    await fsRestCommit(runtime, [
      {
        update: {
          name: `${runtime.docPrefix}/internshipStudents/${studentId}`,
          fields: encodeFsFields({
            certificatePreference: 'requested',
            certificatePaymentStatus: 'pending',
            certificateUnlocked: false,
            lorUnlocked: false,
            razorpayOrderId: orderId,
          }),
        },
        updateMask: {
          fieldPaths: [
            'certificatePreference',
            'certificatePaymentStatus',
            'certificateUnlocked',
            'lorUnlocked',
            'razorpayOrderId',
          ],
        },
        updateTransforms: [
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
      {
        update: {
          name: `${runtime.docPrefix}/payments/${orderId}`,
          fields: encodeFsFields({
            paymentId: orderId,
            studentId,
            studentCode: String(studentData.studentCode || '').slice(0, 32),
            studentName: String(studentData.fullName || '').slice(0, 120),
            studentEmail: String(studentData.email || '').slice(0, 160),
            internshipDomain: String(studentData.internshipDomain || '').slice(0, 100),
            razorpayOrderId: orderId,
            razorpayPaymentId: '',
            amountInr,
            currency: 'INR',
            status: 'created',
            failureReason: '',
            certificateId: '',
            certificateUnlocked: false,
            lorUnlocked: false,
            lorCode: '',
            verifiedAt: null,
          }),
        },
        updateTransforms: [
          { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
    ]);
  } catch {
    // Non-blocking order audit write
  }
}

export async function recordFailedPayment(
  runtime: FirebaseRuntime,
  params: {
    studentId: string;
    orderId: string;
    paymentId?: string;
    reason: string;
  }
): Promise<void> {
  if (!runtime.hasServiceAccount || !orderIdValid(params.orderId)) return;
  const { studentId, orderId, paymentId, reason } = params;
  try {
    const payDoc = await fsRestGetDoc(runtime, 'payments', orderId).catch(() => null);
    if (!payDoc || payDoc.studentId !== studentId || payDoc.status === 'paid') {
      return;
    }

    const writes: Array<Record<string, unknown>> = [
      {
        update: {
          name: `${runtime.docPrefix}/payments/${orderId}`,
          fields: encodeFsFields({
            status: 'failed',
            failureReason: reason,
            ...(paymentId ? { razorpayPaymentId: paymentId } : {}),
          }),
        },
        updateMask: {
          fieldPaths: paymentId
            ? ['status', 'failureReason', 'razorpayPaymentId']
            : ['status', 'failureReason'],
        },
        updateTransforms: [
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
    ];

    const studentDoc = await fsRestGetDoc(
      runtime,
      'internshipStudents',
      studentId
    ).catch(() => null);
    if (studentDoc && !isStudentCertificateAlreadyUnlocked(studentDoc)) {
      writes.push({
        update: {
          name: `${runtime.docPrefix}/internshipStudents/${studentId}`,
          fields: encodeFsFields({
            certificatePaymentStatus: 'failed',
            certificateUnlocked: false,
            lorUnlocked: false,
          }),
        },
        updateMask: {
          fieldPaths: ['certificatePaymentStatus', 'certificateUnlocked', 'lorUnlocked'],
        },
        updateTransforms: [
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      });
    }

    await fsRestCommit(runtime, writes);
  } catch {
    // Non-blocking failure log
  }
}

export async function findStudentByEmail(
  runtime: FirebaseRuntime,
  email: string
): Promise<{ studentId: string; studentData: Record<string, unknown> } | null> {
  if (runtime.hasServiceAccount) {
    try {
      const matches = await fsRestRunQuery(
        runtime,
        'internshipStudents',
        [{ field: 'email', value: email }],
        1
      );
      if (matches.length > 0) {
        return {
          studentId: matches[0].id || String(matches[0].data.studentId || ''),
          studentData: matches[0].data,
        };
      }
    } catch {
      // Fall back to studentEmailIndex below
    }
  }

  const emailHash = await sha256Hex(email);
  const indexDoc = await fsRestGetDoc(
    runtime,
    'studentEmailIndex',
    emailHash
  ).catch(() => null);
  if (indexDoc && typeof indexDoc.studentId === 'string') {
    const studentData = await fsRestGetDoc(
      runtime,
      'internshipStudents',
      indexDoc.studentId
    ).catch(() => null);
    if (studentData) {
      return { studentId: indexDoc.studentId, studentData };
    }
  }

  return null;
}

function orderIdValid(id: string): boolean {
  return /^[a-zA-Z0-9_\-]{1,128}$/.test(id);
}
