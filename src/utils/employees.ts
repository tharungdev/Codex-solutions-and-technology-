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
  setDoc,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  getStorage,
  ref as storageRef,
  uploadBytes,
} from 'firebase/storage';
import QRCode from 'qrcode';
import {
  app,
  db,
  OperationType,
  handleFirestoreError,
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

export interface EmployeePhotoPayload {
  blob: Blob;
  dataUrl: string;
  contentType: 'image/jpeg' | 'image/png' | 'image/webp';
}

export interface CreateEmployeeInput {
  fullName: string;
  designation: string;
  age: number;
  companyName?: string;
  employeeType?: string;
  status?: EmployeeStatus;
  photo?: EmployeePhotoPayload | null;
}

export interface UpdateEmployeeInput {
  fullName: string;
  designation: string;
  age: number;
  companyName: string;
  employeeType: string;
  status: EmployeeStatus;
  photo?: EmployeePhotoPayload | null;
  removePhoto?: boolean;
}

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_EMBEDDED_DATA_URL_LEN = 240_000;
const MAX_ID_ATTEMPTS = 30;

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
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(buf);
  } else {
    buf[0] = Math.floor(Math.random() * 0xffffffff);
  }
  const threeDigit = 100 + (buf[0] % 900); // guaranteed 100..999
  return `CST-EMP-${safeYear}-${threeDigit}`;
}

/**
 * Pure helper for unit testing and fallback collision avoidance against an
 * existing set of IDs.
 */
export function pickUniqueEmployeeIdCandidate(
  existingIds: Set<string>,
  year = 2026,
  generator: (y: number) => string = generateRandomEmployeeIdCandidate,
  maxAttempts = 100
): string {
  for (let i = 0; i < maxAttempts; i++) {
    const candidate = generator(year);
    if (isValidEmployeeId(candidate) && !existingIds.has(candidate)) {
      return candidate;
    }
  }
  throw new Error(
    'Unable to generate a unique 3-digit employee ID after multiple attempts.'
  );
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

/**
 * Validates and compresses an uploaded portrait image into a crisp square JPEG
 * suitable for both CR80 ID cards and print PDFs.
 */
export async function processEmployeePhotoFile(
  file: File
): Promise<EmployeePhotoPayload> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error(
      'Please upload a JPG, PNG, or WebP employee photograph.'
    );
  }
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Employee photograph must be under 5 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file.'));
      el.src = objectUrl;
    });

    const targetSize = 360;
    const canvas = document.createElement('canvas');
    canvas.width = targetSize;
    canvas.height = targetSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser canvas unavailable to process photograph.');
    }

    // Center-crop slightly higher (portrait framing keeps head & shoulders nicely centered)
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    const side = Math.min(srcW, srcH);
    const sx = (srcW - side) / 2;
    const sy = Math.max(0, (srcH - side) * 0.2);

    ctx.fillStyle = '#0D1117';
    ctx.fillRect(0, 0, targetSize, targetSize);
    ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);

    let quality = 0.84;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > MAX_EMBEDDED_DATA_URL_LEN && quality > 0.45) {
      quality -= 0.08;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    if (dataUrl.length > MAX_EMBEDDED_DATA_URL_LEN) {
      throw new Error(
        'Compressed photograph is still too large. Please upload a smaller image.'
      );
    }

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Image compression failed.'))),
        'image/jpeg',
        quality
      );
    });

    return {
      blob,
      dataUrl,
      contentType: 'image/jpeg',
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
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

async function storeEmployeePhoto(
  employeeId: string,
  photo: EmployeePhotoPayload
): Promise<{
  photoUrl: string;
  photoStoragePath: string;
  photoSource: EmployeePhotoSource;
}> {
  // Primary: Firebase Storage public-read/admin-write path
  const path = `employeePhotos/${employeeId}.jpg`;
  try {
    const storage = getStorage(app);
    const fileRef = storageRef(storage, path);
    await uploadBytes(fileRef, photo.blob, {
      contentType: photo.contentType,
      cacheControl: 'public, max-age=31536000',
    });
    const downloadUrl = await getDownloadURL(fileRef);
    if (downloadUrl.startsWith('https://') && downloadUrl.length <= 1000) {
      return {
        photoUrl: downloadUrl,
        photoStoragePath: path,
        photoSource: 'storage',
      };
    }
  } catch {
    // Fallback below when storage.rules haven't been deployed yet in Firebase Console
  }

  // Fallback: dedicated zero-bloat employeePhotos/{employeeId} Firestore doc
  await setDoc(doc(db, 'employeePhotos', employeeId), {
    employeeId,
    photoDataUrl: photo.dataUrl,
    contentType: photo.contentType,
    updatedAt: serverTimestamp(),
  });

  return {
    photoUrl: '',
    photoStoragePath: '',
    photoSource: 'embedded',
  };
}

async function removeStoredEmployeePhoto(
  employeeId: string,
  photoStoragePath: string,
  photoSource: EmployeePhotoSource
): Promise<void> {
  if (photoSource === 'storage' && photoStoragePath) {
    try {
      const storage = getStorage(app);
      await deleteObject(storageRef(storage, photoStoragePath));
    } catch {
      // ignore missing storage object
    }
  }
  try {
    await deleteDoc(doc(db, 'employeePhotos', employeeId));
  } catch {
    // ignore missing fallback photo doc
  }
}

export async function getEmployeePhotoDataUrl(
  employee: Pick<EmployeeRecord, 'employeeId' | 'photoUrl' | 'photoSource' | 'hasPhoto'>
): Promise<string> {
  if (!employee.hasPhoto) return '';
  if (employee.photoSource === 'storage' && employee.photoUrl) {
    return employee.photoUrl;
  }
  if (employee.photoSource === 'embedded') {
    const normalized = normalizeEmployeeId(employee.employeeId);
    if (!isValidEmployeeId(normalized)) return '';
    try {
      const snap = await getDoc(doc(db, 'employeePhotos', normalized));
      if (snap.exists()) {
        const raw = String(snap.data()?.photoDataUrl || '');
        if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(raw)) {
          return raw;
        }
      }
    } catch {
      return '';
    }
  }
  return '';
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
  photoSrc: string;
}> {
  const employeeId = normalizeEmployeeId(rawEmployeeId);
  if (!isValidEmployeeId(employeeId)) {
    return { status: 'invalid', employee: null, photoSrc: '' };
  }

  let snap;
  try {
    snap = await getDoc(doc(db, 'employees', employeeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `employees/${employeeId}`);
  }

  if (!snap.exists()) {
    return { status: 'invalid', employee: null, photoSrc: '' };
  }

  const employee = snap.data() as EmployeeRecord;
  const photoSrc = await getEmployeePhotoDataUrl(employee);
  return {
    status: employee.status === 'active' ? 'active' : 'inactive',
    employee,
    photoSrc,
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
  } catch {
    try {
      const snap = await getDocs(query(collection(db, 'employees'), limit(500)));
      return snap.docs.map((d) => d.data() as EmployeeRecord);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }
}

/**
 * Creates a new employee with a guaranteed unique, random 3-digit employee ID
 * (format: CST-EMP-2026-XXX, 100..999) enforced via Firestore transaction so
 * concurrent creates can never collide or duplicate IDs.
 */
export async function adminCreateEmployee(
  input: CreateEmployeeInput
): Promise<{ employee: EmployeeRecord; photoSrc: string }> {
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
  }

  if (!assignedId) {
    throw new Error(
      'Unable to allocate a unique 3-digit employee ID. Please retry.'
    );
  }

  let photoUrl = '';
  let photoStoragePath = '';
  let photoSource: EmployeePhotoSource = 'none';
  let hasPhoto = false;
  let photoSrc = '';

  if (input.photo) {
    const stored = await storeEmployeePhoto(assignedId, input.photo);
    photoUrl = stored.photoUrl;
    photoStoragePath = stored.photoStoragePath;
    photoSource = stored.photoSource;
    hasPhoto = true;
    photoSrc =
      stored.photoSource === 'storage' ? stored.photoUrl : input.photo.dataUrl;

    await updateDoc(doc(db, 'employees', assignedId), {
      photoUrl,
      photoStoragePath,
      photoSource,
      hasPhoto,
      updatedAt: serverTimestamp(),
    });
  }

  await recordAdminLog(
    adminEmail,
    'EMPLOYEE_CREATED',
    'employee',
    assignedId,
    `Created employee record for ${clean.fullName} (${clean.designation}) with ID ${assignedId}.`
  ).catch(() => undefined);

  const employee: EmployeeRecord = {
    employeeId: assignedId,
    fullName: clean.fullName,
    designation: clean.designation,
    age: clean.age,
    companyName: clean.companyName,
    employeeType: clean.employeeType,
    status,
    qrUrl: buildEmployeeQrUrl(assignedId),
    photoUrl,
    photoStoragePath,
    photoSource,
    hasPhoto,
    createdBy: adminEmail,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  return { employee, photoSrc };
}

/**
 * Updates editable employee fields while keeping employeeId, qrUrl, createdBy,
 * and createdAt permanently immutable.
 */
export async function adminUpdateEmployee(
  existing: EmployeeRecord,
  input: UpdateEmployeeInput
): Promise<{ employee: EmployeeRecord; photoSrc: string }> {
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

  let photoUrl = existing.photoUrl || '';
  let photoStoragePath = existing.photoStoragePath || '';
  let photoSource: EmployeePhotoSource = existing.photoSource || 'none';
  let hasPhoto = Boolean(existing.hasPhoto);
  let photoSrc = '';

  if (input.photo) {
    if (existing.hasPhoto && existing.photoSource === 'storage' && existing.photoStoragePath) {
      await removeStoredEmployeePhoto(
        employeeId,
        existing.photoStoragePath,
        existing.photoSource
      );
    }
    const stored = await storeEmployeePhoto(employeeId, input.photo);
    photoUrl = stored.photoUrl;
    photoStoragePath = stored.photoStoragePath;
    photoSource = stored.photoSource;
    hasPhoto = true;
    photoSrc =
      stored.photoSource === 'storage' ? stored.photoUrl : input.photo.dataUrl;
  } else if (input.removePhoto && existing.hasPhoto) {
    await removeStoredEmployeePhoto(
      employeeId,
      existing.photoStoragePath,
      existing.photoSource
    );
    photoUrl = '';
    photoStoragePath = '';
    photoSource = 'none';
    hasPhoto = false;
    photoSrc = '';
  } else if (existing.hasPhoto) {
    photoSrc = await getEmployeePhotoDataUrl(existing);
  }

  try {
    await updateDoc(doc(db, 'employees', employeeId), {
      fullName: clean.fullName,
      designation: clean.designation,
      age: clean.age,
      companyName: clean.companyName,
      employeeType: clean.employeeType,
      status: input.status,
      photoUrl,
      photoStoragePath,
      photoSource,
      hasPhoto,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `employees/${employeeId}`);
  }

  await recordAdminLog(
    adminEmail,
    'EMPLOYEE_UPDATED',
    'employee',
    employeeId,
    `Updated ${clean.fullName} (${clean.designation}, status: ${input.status}).`
  ).catch(() => undefined);

  return {
    employee: {
      ...existing,
      ...clean,
      status: input.status,
      photoUrl,
      photoStoragePath,
      photoSource,
      hasPhoto,
      updatedAt: new Date().toISOString(),
    },
    photoSrc,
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
    handleFirestoreError(err, OperationType.UPDATE, `employees/${employeeId}`);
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
  await removeStoredEmployeePhoto(
    employeeId,
    employee.photoStoragePath,
    employee.photoSource
  );
  try {
    await deleteDoc(doc(db, 'employees', employeeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `employees/${employeeId}`);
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
