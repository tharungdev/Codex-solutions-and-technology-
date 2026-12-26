import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore';
import QRCode from 'qrcode';
import {
  db,
  OperationType,
  recordAdminLog,
  requireAdminSession,
} from '../firebase';
import { CODEX_ENTERPRISE } from '../data/curriculum';

export const EMPLOYEE_COMPANY_NAME = 'CODEX SKILLS AND TECHNOLOGIES';
export const EMPLOYEE_VERIFICATION_BASE_URL =
  'https://codexskillsandtechnologies.in/team';
export const EMPLOYEE_ID_PATTERN = /^CST-EMP-\d{4}-[1-9]\d{2}$/;
export const EMPLOYEE_QR_URL_PATTERN =
  /^https:\/\/codexskillsandtechnologies\.in\/team\/CST-EMP-\d{4}-[1-9]\d{2}$/;

export type EmployeeStatus = 'active' | 'inactive';
export type EmployeePhotoSource = 'none' | 'storage' | 'embedded';

export interface EmployeeRecord {
  employeeId: string;
  fullName: string;
  designation: string;
  age: number;
  companyName: string;
  employeeType: string;
  status: EmployeeStatus;
  qrUrl: string;
  photoUrl: string;
  photoStoragePath: string;
  photoSource: EmployeePhotoSource;
  hasPhoto: boolean;
  createdBy: string;
  createdAt?: Timestamp | string | null;
  updatedAt?: Timestamp | string | null;
}

export interface CreateEmployeeInput {
  fullName: string;
  designation: string;
  age: number;
  companyName?: string;
  employeeType?: string;
  status?: EmployeeStatus;
}

export interface UpdateEmployeeInput {
  fullName: string;
  designation: string;
  age: number;
  companyName: string;
  employeeType: string;
  status: EmployeeStatus;
}

const MAX_ID_ATTEMPTS = 30;

function formatEmployeeFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string
): Error {
  const errObj = error as { code?: unknown; message?: unknown } | undefined;
  const code = typeof errObj?.code === 'string' ? errObj.code.toLowerCase() : '';
  const msg = String(errObj?.message || error || '');

  console.error('Employee Firestore Error:', { operationType, path, code, msg });

  if (
    code.includes('permission-denied') ||
    msg.includes('PERMISSION_DENIED') ||
    msg.toLowerCase().includes('missing or insufficient permissions')
  ) {
    return new Error(
      'Missing or insufficient Firestore permissions for the "employees" collection. Please publish the latest firestore.rules in Firebase Console → Firestore Database → Rules (project: codex-solutions-live), then retry.'
    );
  }
  if (
    code.includes('unavailable') ||
    msg.toLowerCase().includes('offline') ||
    msg.toLowerCase().includes('network')
  ) {
    return new Error(
      'Unable to reach Firebase Firestore right now. Check your internet connection and retry.'
    );
  }
  if (error instanceof Error && error.message.trim()) {
    return error;
  }
  return new Error(`Firestore ${operationType} failed for ${path}.`);
}

export function normalizeEmployeeId(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isValidEmployeeId(raw: string): boolean {
  return EMPLOYEE_ID_PATTERN.test(normalizeEmployeeId(raw));
}

export function buildEmployeeQrUrl(employeeId: string): string {
  const normalized = normalizeEmployeeId(employeeId);
  if (!isValidEmployeeId(normalized)) {
    throw new Error(
      `Invalid Employee ID format "${employeeId}". Expected CST-EMP-YYYY-XXX (100–999).`
    );
  }
  return `${EMPLOYEE_VERIFICATION_BASE_URL}/${normalized}`;
}

/**
 * Generates a cryptographically random 3-digit integer between 100 and 999
 * (inclusive) and formats it as CST-EMP-2026-XXX.
 * Never produces sequential numbers (001, 002, 003).
 */
export function generateRandomEmployeeIdCandidate(year = 2026): string {
  const safeYear =
    Number.isInteger(year) && year >= 2020 && year <= 2099 ? year : 2026;
  const buf = new Uint32Array(1);
  if (
    typeof globalThis.crypto !== 'undefined' &&
    globalThis.crypto.getRandomValues
  ) {
    globalThis.crypto.getRandomValues(buf);
  } else {
    buf[0] = Math.floor(Math.random() * 0xffffffff);
  }
  const threeDigit = 100 + (buf[0] % 900); // guaranteed 100..999
  return `CST-EMP-${safeYear}-${threeDigit}`;
}

/**
 * High-resolution QR code data URL encoding ONLY the official production
 * verification URL: https://codexskillsandtechnologies.in/team/{employeeId}
 */
export async function generateEmployeeQrDataUrl(
  employeeId: string,
  size = 640
): Promise<string> {
  const url = buildEmployeeQrUrl(employeeId);
  return QRCode.toDataURL(url, {
    errorCorrectionLevel: 'H',
    margin: 2,
    width: Math.max(256, Math.min(2048, Math.round(size))),
    color: {
      dark: '#0A0D12',
      light: '#FFFFFF',
    },
  });
}

export async function downloadEmployeeQrPng(
  employeeId: string,
  fullName?: string
): Promise<void> {
  const normalized = normalizeEmployeeId(employeeId);
  const dataUrl = await generateEmployeeQrDataUrl(normalized, 1200);
  const safeName = (fullName || normalized)
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `${normalized}_${safeName || 'employee'}_QR.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function validateEmployeeFields(input: {
  fullName: string;
  designation: string;
  age: number;
  companyName: string;
  employeeType: string;
}): {
  fullName: string;
  designation: string;
  age: number;
  companyName: string;
  employeeType: string;
} {
  const fullName = input.fullName.replace(/\s+/g, ' ').trim();
  const designation = input.designation.replace(/\s+/g, ' ').trim();
  const companyName = input.companyName.replace(/\s+/g, ' ').trim();
  const employeeType = input.employeeType.replace(/\s+/g, ' ').trim();
  const age = Math.round(Number(input.age));

  if (fullName.length < 2 || fullName.length > 120) {
    throw new Error('Full name must be between 2 and 120 characters.');
  }
  if (designation.length < 2 || designation.length > 120) {
    throw new Error('Designation must be between 2 and 120 characters.');
  }
  if (!Number.isInteger(age) || age < 18 || age > 100) {
    throw new Error('Age must be a valid whole number between 18 and 100.');
  }
  if (companyName.length < 2 || companyName.length > 120) {
    throw new Error('Company name must be between 2 and 120 characters.');
  }
  if (employeeType.length < 2 || employeeType.length > 60) {
    throw new Error('Employee type must be between 2 and 60 characters.');
  }

  return { fullName, designation, age, companyName, employeeType };
}

/**
 * Public read-only verification lookup by exact employeeId.
 * Never lists or enumerates employees. Works without authentication.
 */
export async function getPublicEmployeeById(
  rawEmployeeId: string
): Promise<{
  status: 'active' | 'inactive' | 'invalid';
  employee: EmployeeRecord | null;
}> {
  const employeeId = normalizeEmployeeId(rawEmployeeId);
  if (!isValidEmployeeId(employeeId)) {
    return { status: 'invalid', employee: null };
  }

  let snap;
  try {
    snap = await getDoc(doc(db, 'employees', employeeId));
  } catch (err) {
    throw formatEmployeeFirestoreError(
      err,
      OperationType.GET,
      `employees/${employeeId}`
    );
  }

  if (!snap.exists()) {
    return { status: 'invalid', employee: null };
  }

  const employee = snap.data() as EmployeeRecord;
  return {
    status: employee.status === 'active' ? 'active' : 'inactive',
    employee,
  };
}

/**
 * Admin-only listing of employee records ordered by creation timestamp.
 */
export async function adminFetchAllEmployees(): Promise<EmployeeRecord[]> {
  await requireAdminSession();
  const path = 'employees';
  try {
    const q = query(
      collection(db, 'employees'),
      orderBy('createdAt', 'desc'),
      limit(500)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as EmployeeRecord);
  } catch (err) {
    const errCode = (err as { code?: string })?.code || '';
    const errMsg = err instanceof Error ? err.message : String(err);
    if (
      errCode === 'permission-denied' ||
      errMsg.includes('PERMISSION_DENIED') ||
      errMsg.toLowerCase().includes('missing or insufficient permissions')
    ) {
      throw formatEmployeeFirestoreError(err, OperationType.LIST, path);
    }
    try {
      const snap = await getDocs(query(collection(db, 'employees'), limit(500)));
      return snap.docs.map((d) => d.data() as EmployeeRecord);
    } catch (fallbackErr) {
      throw formatEmployeeFirestoreError(fallbackErr, OperationType.LIST, path);
    }
  }
}

/**
 * Creates a new employee with a guaranteed unique, random 3-digit employee ID
 * (format: CST-EMP-2026-XXX, 100..999) enforced via Firestore transaction so
 * concurrent creates can never collide or duplicate IDs.
 * Uses the official company emblem — no personal face photos are stored.
 */
export async function adminCreateEmployee(
  input: CreateEmployeeInput
): Promise<EmployeeRecord> {
  const adminEmail = await requireAdminSession();
  const clean = validateEmployeeFields({
    fullName: input.fullName,
    designation: input.designation,
    age: input.age,
    companyName: input.companyName || EMPLOYEE_COMPANY_NAME,
    employeeType: input.employeeType || 'Staff',
  });
  const status: EmployeeStatus =
    input.status === 'inactive' ? 'inactive' : 'active';

  let assignedId = '';
  for (let attempt = 0; attempt < MAX_ID_ATTEMPTS; attempt++) {
    const candidate = generateRandomEmployeeIdCandidate(2026);
    const qrUrl = buildEmployeeQrUrl(candidate);
    const ref = doc(db, 'employees', candidate);

    try {
      const reserved = await runTransaction(db, async (tx) => {
        const existingSnap = await tx.get(ref);
        if (existingSnap.exists()) {
          return false;
        }
        tx.set(ref, {
          employeeId: candidate,
          fullName: clean.fullName,
          designation: clean.designation,
          age: clean.age,
          companyName: clean.companyName,
          employeeType: clean.employeeType,
          status,
          qrUrl,
          photoUrl: '',
          photoStoragePath: '',
          photoSource: 'none',
          hasPhoto: false,
          createdBy: adminEmail,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return true;
      });

      if (reserved) {
        assignedId = candidate;
        break;
      }
    } catch (err) {
      throw formatEmployeeFirestoreError(
        err,
        OperationType.CREATE,
        `employees/${candidate}`
      );
    }
  }

  if (!assignedId) {
    throw new Error(
      'Unable to allocate a unique 3-digit employee ID. Please retry.'
    );
  }

  await recordAdminLog(
    adminEmail,
    'EMPLOYEE_CREATED',
    'employee',
    assignedId,
    `Created employee record for ${clean.fullName} (${clean.designation}) with ID ${assignedId}.`
  ).catch(() => undefined);

  return {
    employeeId: assignedId,
    fullName: clean.fullName,
    designation: clean.designation,
    age: clean.age,
    companyName: clean.companyName,
    employeeType: clean.employeeType,
    status,
    qrUrl: buildEmployeeQrUrl(assignedId),
    photoUrl: '',
    photoStoragePath: '',
    photoSource: 'none',
    hasPhoto: false,
    createdBy: adminEmail,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Updates editable employee fields while keeping employeeId, qrUrl, createdBy,
 * and createdAt permanently immutable.
 */
export async function adminUpdateEmployee(
  existing: EmployeeRecord,
  input: UpdateEmployeeInput
): Promise<EmployeeRecord> {
  const adminEmail = await requireAdminSession();
  const employeeId = normalizeEmployeeId(existing.employeeId);
  if (!isValidEmployeeId(employeeId)) {
    throw new Error('Invalid employee ID.');
  }

  const clean = validateEmployeeFields({
    fullName: input.fullName,
    designation: input.designation,
    age: input.age,
    companyName: input.companyName,
    employeeType: input.employeeType,
  });

  try {
    await updateDoc(doc(db, 'employees', employeeId), {
      fullName: clean.fullName,
      designation: clean.designation,
      age: clean.age,
      companyName: clean.companyName,
      employeeType: clean.employeeType,
      status: input.status,
      photoUrl: '',
      photoStoragePath: '',
      photoSource: 'none',
      hasPhoto: false,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    throw formatEmployeeFirestoreError(
      err,
      OperationType.UPDATE,
      `employees/${employeeId}`
    );
  }

  await recordAdminLog(
    adminEmail,
    'EMPLOYEE_UPDATED',
    'employee',
    employeeId,
    `Updated ${clean.fullName} (${clean.designation}, status: ${input.status}).`
  ).catch(() => undefined);

  return {
    ...existing,
    ...clean,
    status: input.status,
    photoUrl: '',
    photoStoragePath: '',
    photoSource: 'none',
    hasPhoto: false,
    updatedAt: new Date().toISOString(),
  };
}

export async function adminSetEmployeeStatus(
  employee: EmployeeRecord,
  status: EmployeeStatus
): Promise<EmployeeRecord> {
  const adminEmail = await requireAdminSession();
  const employeeId = normalizeEmployeeId(employee.employeeId);
  try {
    await updateDoc(doc(db, 'employees', employeeId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    throw formatEmployeeFirestoreError(
      err,
      OperationType.UPDATE,
      `employees/${employeeId}`
    );
  }

  await recordAdminLog(
    adminEmail,
    status === 'active' ? 'EMPLOYEE_ACTIVATED' : 'EMPLOYEE_DEACTIVATED',
    'employee',
    employeeId,
    `Set ${employee.fullName} (${employeeId}) status to ${status.toUpperCase()}.`
  ).catch(() => undefined);

  return {
    ...employee,
    status,
    updatedAt: new Date().toISOString(),
  };
}

export async function adminDeleteEmployee(
  employee: EmployeeRecord
): Promise<void> {
  const adminEmail = await requireAdminSession();
  const employeeId = normalizeEmployeeId(employee.employeeId);
  try {
    await deleteDoc(doc(db, 'employees', employeeId));
  } catch (err) {
    throw formatEmployeeFirestoreError(
      err,
      OperationType.DELETE,
      `employees/${employeeId}`
    );
  }

  await recordAdminLog(
    adminEmail,
    'EMPLOYEE_DELETED',
    'employee',
    employeeId,
    `Deleted employee record ${employee.fullName} (${employeeId}).`
  ).catch(() => undefined);
}

export const INITIAL_EMPLOYEE_SEED_SPEC = {
  fullName: 'S. JAGENNATHAN',
  designation: 'BUSINESS DEVELOPMENT MANAGER',
  age: 42,
  companyName: EMPLOYEE_COMPANY_NAME,
  employeeType: 'Staff',
  status: 'active' as EmployeeStatus,
};

export function getOfficialSiteOrigin(): string {
  return CODEX_ENTERPRISE.officialUrl;
}
