import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import {
  CODEX_ENTERPRISE,
  getModulesForDomain,
} from './src/data/curriculum.ts';
import { INTERNSHIP_DOMAINS } from './src/types.ts';

interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId?: string;
}

const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig: FirebaseAppletConfig = JSON.parse(
  fs.readFileSync(configPath, 'utf8')
);

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });

const adminAuth = getAuth(adminApp);
const adminDb =
  firebaseConfig.firestoreDatabaseId &&
  firebaseConfig.firestoreDatabaseId !== '(default)'
    ? getFirestore(adminApp, firebaseConfig.firestoreDatabaseId)
    : getFirestore(adminApp);

const SESSION_SECRET =
  process.env.CODEX_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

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
}

interface AuthenticatedStudentRequest extends Request {
  studentAuth?: StudentTokenPayload;
}

function isPermissionDeniedError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const anyErr = err as { code?: unknown; message?: unknown };
  return (
    anyErr.code === 7 ||
    String(anyErr.message || '').includes('PERMISSION_DENIED')
  );
}

function respondFirestoreError(res: Response, err: unknown, fallback: string) {
  if (isPermissionDeniedError(err)) {
    return res.status(503).json({
      code: 'FIRESTORE_IAM_REQUIRED',
      error:
        'Server-side Firestore access is blocked by IAM permissions on project ' +
        firebaseConfig.projectId +
        '. Grant roles/datastore.user to the runtime service account in Google Cloud IAM.',
    });
  }
  console.error(fallback, err);
  return res.status(500).json({ error: fallback });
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
  if (!trimmed || trimmed.length > 500) return false;
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:')
  ) {
    return false;
  }
  return true;
}

function isValidId(id: string): boolean {
  return /^[a-zA-Z0-9_\-\/]{1,128}$/.test(id);
}

async function generateNextCertificateId(
  adminDb: FirebaseFirestore.Firestore
): Promise<{ displayId: string; docKey: string }> {
  const counterRef = adminDb.collection('counters').doc('certificates');
  const year = 2026;
  try {
    const nextNum = await adminDb.runTransaction(async (t) => {
      const snap = await t.get(counterRef);
      let current = 0;
      if (snap.exists) {
        const data = snap.data();
        current =
          typeof data?.currentNumber === 'number'
            ? data.currentNumber
            : Number(data?.count || 0);
      } else {
        const certsSnap = await adminDb.collection('certificates').get();
        current = certsSnap.size;
      }
      const nextVal = current + 1;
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

    const paddedNum = String(nextNum).padStart(6, '0');
    return {
      displayId: `CDX/CERT/${year}/${paddedNum}`,
      docKey: `CDX_CERT_${year}_${paddedNum}`,
    };
  } catch (err) {
    console.error('Counter transaction failed, falling back to collection size:', err);
    const certsSnap = await adminDb.collection('certificates').get();
    const nextVal = certsSnap.size + 1;
    const paddedNum = String(nextVal).padStart(6, '0');
    return {
      displayId: `CDX/CERT/${year}/${paddedNum}`,
      docKey: `CDX_CERT_${year}_${paddedNum}`,
    };
  }
}

function signStudentToken(studentId: string, email: string): string {
  const payload: StudentTokenPayload = {
    studentId,
    email,
    exp: Date.now() + 12 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyStudentToken(token: string): StudentTokenPayload | null {
  const parts = token.split('.');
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
    if (
      !parsed ||
      typeof parsed.studentId !== 'string' ||
      typeof parsed.email !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp < Date.now()
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function requireStudentAuth(
  req: AuthenticatedStudentRequest,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Student session authorization required.' });
  }
  const token = header.slice(7).trim();
  const payload = verifyStudentToken(token);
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
  try {
    const snap = await adminDb.collection('settings').doc('public').get();
    if (!snap.exists) return DEFAULT_SETTINGS;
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
      companyEmail:
        typeof d.companyEmail === 'string' && d.companyEmail
          ? d.companyEmail
          : DEFAULT_SETTINGS.companyEmail,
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
  } catch {
    return DEFAULT_SETTINGS;
  }
}

async function loadStudentBundle(studentId: string) {
  const [studentSnap, tasksSnap, paymentsSnap, certsSnap, ticketsSnap] =
    await Promise.all([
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
      adminDb
        .collection('supportTickets')
        .where('studentId', '==', studentId)
        .limit(25)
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
  const tickets = ticketsSnap.docs
    .map((d) => serializeDoc(d.data()))
    .sort((a, b) => {
      const sa = Number((a.createdAt as { seconds?: number } | undefined)?.seconds || 0);
      const sb = Number((b.createdAt as { seconds?: number } | undefined)?.seconds || 0);
      return sb - sa;
    });

  return { student, tasks, payments, certificate, tickets };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', async (_req, res) => {
    let firestoreStatus: 'connected' | 'iam_required' | 'error' = 'connected';
    try {
      await adminDb.collection('test').doc('connection').get();
    } catch (err) {
      firestoreStatus = isPermissionDeniedError(err) ? 'iam_required' : 'error';
    }
    res.json({
      ok: true,
      projectId: firebaseConfig.projectId,
      firestoreStatus,
      razorpayConfigured: Boolean(
        process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
      ),
    });
  });

  app.get('/api/config/public', async (_req, res) => {
    const settings = await getAuthoritativeSettings();
    res.json({
      razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
      razorpayConfigured: Boolean(
        process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
      ),
      settings,
    });
  });

  app.get('/api/settings/public', async (_req, res) => {
    const settings = await getAuthoritativeSettings();
    res.json(settings);
  });

  const handleCertificateVerification = async (req: Request, res: Response) => {
    const rawId = String(
      (req.params as Record<string, string>)['0'] ||
      req.params.certificateId ||
      req.query.id ||
      ''
    ).trim();

    if (!rawId || !isValidId(rawId)) {
      return res.status(400).json({ error: 'Invalid certificate ID format.' });
    }

    const docKey = rawId.toUpperCase().replace(/[\/\-]/g, '_');
    const formattedId = rawId
      .toUpperCase()
      .replace(/^CDX[_-]CERT[_-]/i, 'CDX/CERT/')
      .replace(/_/g, '/');

    try {
      let snap = await adminDb.collection('certificates').doc(docKey).get();
      if (!snap.exists) {
        // Query fallback across possible variants
        const qSnap = await adminDb
          .collection('certificates')
          .where('certificateId', 'in', [rawId, formattedId, docKey])
          .limit(1)
          .get();
        if (!qSnap.empty) {
          snap = qSnap.docs[0];
        }
      }

      if (!snap.exists) {
        return res.status(404).json({ error: 'Certificate not found.' });
      }

      const d = snap.data()!;
      return res.json({
        certificateId: d.certificateId || formattedId,
        studentCode: d.studentCode,
        studentName: d.studentName,
        college: d.college,
        internshipDomain: d.internshipDomain,
        startDate: d.startDate,
        endDate: d.endDate,
        issueDate: d.issueDate,
        kind: d.kind || 'COMPLETION',
        status: d.status || 'VERIFIED',
      });
    } catch (err) {
      return respondFirestoreError(
        res,
        err,
        'Unable to verify certificate right now.'
      );
    }
  };

  app.get('/api/certificates/verify/:certificateId(*)', handleCertificateVerification);
  app.get('/api/certificates/verify', handleCertificateVerification);

  app.post('/api/student/register', async (req, res) => {
    try {
      const body = req.body || {};
      const fullName =
        typeof body.fullName === 'string' ? body.fullName.trim().slice(0, 120) : '';
      const email = normalizeEmail(body.email).slice(0, 160);
      const mobile = normalizeMobile(body.mobile).slice(0, 20);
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
        rawPref === 'free_only' || rawPref === 'requested'
          ? rawPref
          : 'undecided';

      if (fullName.length < 2) {
        return res.status(400).json({ error: 'Enter your full name (2+ characters).' });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: 'Enter a valid email address.' });
      }
      if (!/^\+?[0-9]{8,16}$/.test(mobile)) {
        return res.status(400).json({
          error: 'Enter a valid mobile number (8–16 digits, optional + country code).',
        });
      }
      if (college.length < 2) {
        return res.status(400).json({ error: 'Enter your college or institution name.' });
      }
      if (internshipDomain.length < 2) {
        return res.status(400).json({ error: 'Select a valid internship domain.' });
      }

      const existingSnap = await adminDb
        .collection('internshipStudents')
        .where('email', '==', email)
        .limit(1)
        .get();

      if (!existingSnap.empty) {
        return res.status(409).json({
          error:
            'An account with this email is already registered. Switch to Student Login using your registered email and mobile number.',
        });
      }

      const studentId = 'stu_' + crypto.randomBytes(12).toString('hex');
      const studentCode =
        'COD-' + crypto.randomBytes(4).toString('hex').toUpperCase();
      const now = new Date();
      const end = new Date(now.getTime() + 28 * 86400000);
      const startDate = formatIsoDate(now);
      const endDate = formatIsoDate(end);

      const batch = adminDb.batch();
      const studentRef = adminDb.collection('internshipStudents').doc(studentId);
      const studentDoc = {
        studentId,
        studentCode,
        fullName,
        email,
        mobile,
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
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      };
      batch.set(studentRef, studentDoc);

      const modules = getModulesForDomain(internshipDomain);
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
          submittedAt: null,
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });
      }

      await batch.commit();
      const bundle = await loadStudentBundle(studentId);
      const token = signStudentToken(studentId, email);
      return res.status(201).json({ token, ...bundle });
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

      const snap = await adminDb
        .collection('internshipStudents')
        .where('email', '==', email)
        .limit(1)
        .get();

      if (snap.empty) {
        return res.status(401).json({
          error: 'No matching student registration found for this email and mobile number.',
        });
      }

      const docSnap = snap.docs[0];
      const data = docSnap.data();
      if (!mobileMatches(String(data.mobile || ''), mobile)) {
        return res.status(401).json({
          error: 'No matching student registration found for this email and mobile number.',
        });
      }
      if (data.accountStatus === 'inactive') {
        return res.status(403).json({
          error: 'This student account is currently inactive. Contact the Codex administrator.',
        });
      }

      const studentId = docSnap.id;
      const bundle = await loadStudentBundle(studentId);
      if (!bundle) {
        return res.status(404).json({ error: 'Student workspace not found.' });
      }

      const token = signStudentToken(studentId, email);
      return res.json({ token, ...bundle });
    } catch (err) {
      return respondFirestoreError(res, err, 'Student login failed.');
    }
  });

  app.get('/api/student/me', requireStudentAuth, async (req: AuthenticatedStudentRequest, res) => {
    try {
      const bundle = await loadStudentBundle(req.studentAuth!.studentId);
      if (!bundle) {
        return res.status(404).json({ error: 'Student workspace not found.' });
      }
      return res.json(bundle);
    } catch (err) {
      return respondFirestoreError(res, err, 'Unable to load student workspace.');
    }
  });

  app.post('/api/student/profile', requireStudentAuth, async (req: AuthenticatedStudentRequest, res) => {
    try {
      const studentId = req.studentAuth!.studentId;
      const body = req.body || {};
      const fullName =
        typeof body.fullName === 'string' ? body.fullName.trim().slice(0, 120) : '';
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

      if (fullName.length < 2 || college.length < 2) {
        return res.status(400).json({ error: 'Full name and college name are required.' });
      }
      if (linkedinUrl && !isSafeLink(linkedinUrl)) {
        return res.status(400).json({ error: 'Invalid LinkedIn link.' });
      }
      if (githubUrl && !isSafeLink(githubUrl)) {
        return res.status(400).json({ error: 'Invalid GitHub link.' });
      }

      await adminDb.collection('internshipStudents').doc(studentId).update({
        fullName,
        college,
        degree,
        registrationDetails,
        linkedinUrl,
        githubUrl,
        updatedAt: FieldValue.serverTimestamp(),
      });

      const bundle = await loadStudentBundle(studentId);
      return res.json(bundle);
    } catch (err) {
      return respondFirestoreError(res, err, 'Unable to update profile.');
    }
  });

  app.post('/api/student/certificate-preference', requireStudentAuth, async (req: AuthenticatedStudentRequest, res) => {
    try {
      const studentId = req.studentAuth!.studentId;
      const pref = req.body?.certificatePreference;
      if (pref !== 'free_only' && pref !== 'requested' && pref !== 'undecided') {
        return res.status(400).json({ error: 'Invalid certificate preference.' });
      }

      await adminDb.collection('internshipStudents').doc(studentId).update({
        certificatePreference: pref,
        updatedAt: FieldValue.serverTimestamp(),
      });

      const bundle = await loadStudentBundle(studentId);
      return res.json(bundle);
    } catch (err) {
      return respondFirestoreError(res, err, 'Unable to update certificate preference.');
    }
  });

  app.post('/api/student/tasks/submit', requireStudentAuth, async (req: AuthenticatedStudentRequest, res) => {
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

      const taskRef = adminDb.collection('taskSubmissions').doc(submissionId);
      const taskSnap = await taskRef.get();
      if (!taskSnap.exists || taskSnap.data()?.studentId !== studentId) {
        return res.status(403).json({ error: 'Task submission does not belong to this student.' });
      }

      const studentRef = adminDb.collection('internshipStudents').doc(studentId);
      const [studentSnap, allTasksSnap] = await Promise.all([
        studentRef.get(),
        adminDb
          .collection('taskSubmissions')
          .where('studentId', '==', studentId)
          .limit(20)
          .get(),
      ]);

      if (!studentSnap.exists) {
        return res.status(404).json({ error: 'Student profile not found.' });
      }
      const studentData = studentSnap.data()!;
      if (studentData.accountStatus === 'inactive') {
        return res.status(403).json({ error: 'Account is currently inactive.' });
      }

      const allTasks = allTasksSnap.docs.map((d) => d.data());
      const allCompleted =
        allTasks.length >= 5 &&
        allTasks.every((t) =>
          t.submissionId === submissionId ? true : t.status === 'approved'
        );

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

      // Background automatic approval after verification window
      setTimeout(async () => {
        try {
          const freshTaskSnap = await taskRef.get();
          if (freshTaskSnap.exists && freshTaskSnap.data()?.status === 'submitted') {
            await taskRef.update({
              status: 'approved',
              approvalMode: 'automatic_submission',
              adminFeedback: 'Submission verified and approved.',
              updatedAt: FieldValue.serverTimestamp(),
            });

            const freshTasksSnap = await adminDb
              .collection('taskSubmissions')
              .where('studentId', '==', studentId)
              .get();
            const docs = freshTasksSnap.docs.map((d) => d.data());
            const allApproved = docs.length >= 5 && docs.every((t) => t.status === 'approved');
            if (allApproved) {
              const freshStudentSnap = await studentRef.get();
              const sData = freshStudentSnap.data() || {};
              await studentRef.update({
                internshipStatus: 'completed',
                paymentStatus: sData.paymentStatus === 'paid' ? 'paid' : 'unlocked',
                certificateStatus: sData.certificateStatus === 'Issued' ? 'Issued' : 'Unlocked',
                updatedAt: FieldValue.serverTimestamp(),
              });
            }
          }
        } catch (e) {
          console.error('Background task verification error:', e);
        }
      }, 60000);

      const bundle = await loadStudentBundle(studentId);
      return res.json({
        message:
          'Your updated task link has been submitted successfully. Please allow 1–2 minutes for verification and approval. Your status will be updated automatically.',
        submissionState: 'verifying',
        submissionId,
        ...bundle,
      });
    } catch (err) {
      return respondFirestoreError(res, err, 'Failed to submit task.');
    }
  });

  app.post('/api/student/tasks/verify-approve', requireStudentAuth, async (req: AuthenticatedStudentRequest, res) => {
    try {
      const studentId = req.studentAuth!.studentId;
      const submissionId = typeof req.body?.submissionId === 'string' ? req.body.submissionId.trim() : '';
      if (!isValidId(submissionId)) {
        return res.status(400).json({ error: 'Invalid submission ID.' });
      }

      const taskRef = adminDb.collection('taskSubmissions').doc(submissionId);
      const taskSnap = await taskRef.get();
      if (!taskSnap.exists || taskSnap.data()?.studentId !== studentId) {
        return res.status(403).json({ error: 'Task does not belong to student.' });
      }

      const taskData = taskSnap.data()!;
      if (taskData.status !== 'approved') {
        await taskRef.update({
          status: 'approved',
          approvalMode: 'automatic_submission',
          adminFeedback: 'Submission verified and approved.',
          updatedAt: FieldValue.serverTimestamp(),
        });
      }

      const studentRef = adminDb.collection('internshipStudents').doc(studentId);
      const allTasksSnap = await adminDb
        .collection('taskSubmissions')
        .where('studentId', '==', studentId)
        .get();
      const allTasks = allTasksSnap.docs.map((d) => d.data());
      const allApproved = allTasks.length >= 5 && allTasks.every((t) => t.status === 'approved');

      if (allApproved) {
        const studentSnap = await studentRef.get();
        const sData = studentSnap.data() || {};
        await studentRef.update({
          internshipStatus: 'completed',
          paymentStatus: sData.paymentStatus === 'paid' ? 'paid' : 'unlocked',
          certificateStatus: sData.certificateStatus === 'Issued' ? 'Issued' : 'Unlocked',
          updatedAt: FieldValue.serverTimestamp(),
        });
      }

      const bundle = await loadStudentBundle(studentId);
      return res.json({
        message:
          'Your task has been approved successfully! You can now proceed to certificate processing.',
        ...bundle,
      });
    } catch (err) {
      return respondFirestoreError(res, err, 'Failed to approve task.');
    }
  });

  app.post('/api/student/certificates/record-download', requireStudentAuth, async (req: AuthenticatedStudentRequest, res) => {
    try {
      const studentId = req.studentAuth!.studentId;
      const certificateId =
        typeof req.body?.certificateId === 'string'
          ? req.body.certificateId.trim()
          : '';
      if (!isValidId(certificateId)) {
        return res.status(400).json({ error: 'Invalid certificate ID.' });
      }
      const docKey = certificateId.replace(/[\/\-]/g, '_');
      const certRef = adminDb.collection('certificates').doc(docKey);
      let snap = await certRef.get();
      if (!snap.exists) {
        const q = await adminDb.collection('certificates').where('certificateId', '==', certificateId).limit(1).get();
        if (!q.empty) snap = q.docs[0];
      }
      if (!snap || !snap.exists || snap.data()?.studentId !== studentId) {
        return res.status(403).json({ error: 'Certificate does not belong to this student.' });
      }
      await snap.ref.update({
        downloadCount: FieldValue.increment(1),
        lastDownloadedAt: FieldValue.serverTimestamp(),
      });
      const bundle = await loadStudentBundle(studentId);
      return res.json(bundle);
    } catch (err) {
      return respondFirestoreError(res, err, 'Could not log certificate download.');
    }
  });

  app.post('/api/student/support', requireStudentAuth, async (req: AuthenticatedStudentRequest, res) => {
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

      const studentSnap = await adminDb
        .collection('internshipStudents')
        .doc(studentId)
        .get();
      if (!studentSnap.exists) {
        return res.status(404).json({ error: 'Student profile not found.' });
      }
      const studentData = studentSnap.data()!;
      const ticketId = `TKT_${studentId.slice(0, 10)}_${Date.now()}`;

      await adminDb.collection('supportTickets').doc(ticketId).set({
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

      const bundle = await loadStudentBundle(studentId);
      return res.status(201).json(bundle);
    } catch (err) {
      return respondFirestoreError(res, err, 'Failed to submit support ticket.');
    }
  });

  app.post('/api/payments/create-order', requireStudentAuth, async (req: AuthenticatedStudentRequest, res) => {
    try {
      const keyId = process.env.RAZORPAY_KEY_ID || '';
      const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
      if (!keyId || !keySecret) {
        return res.status(503).json({
          code: 'RAZORPAY_NOT_CONFIGURED',
          error:
            'Razorpay keys are not configured on the server. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Settings -> Secrets.',
        });
      }

      const studentId = req.studentAuth!.studentId;
      const [studentSnap, tasksSnap] = await Promise.all([
        adminDb.collection('internshipStudents').doc(studentId).get(),
        adminDb
          .collection('taskSubmissions')
          .where('studentId', '==', studentId)
          .limit(20)
          .get(),
      ]);

      if (!studentSnap.exists) {
        return res.status(404).json({ error: 'Student profile not found.' });
      }
      const studentData = studentSnap.data()!;
      if (studentData.accountStatus === 'inactive') {
        return res.status(403).json({ error: 'Account is currently inactive.' });
      }

      if (studentData.paymentStatus === 'paid' && studentData.completionCertId) {
        return res.status(409).json({
          error: 'Certificate payment has already been completed and verified for this account.',
          certificateId: studentData.completionCertId,
        });
      }

      const tasksList = tasksSnap.docs.map((d) => d.data());
      const allTasksApproved =
        tasksList.length >= 5 && tasksList.every((t) => t.status === 'approved');
      if (!allTasksApproved || studentData.internshipStatus !== 'completed') {
        return res.status(400).json({
          error:
            'Complete and submit all required internship tasks first before requesting optional certificate payment.',
        });
      }

      const settings = await getAuthoritativeSettings();
      const amountInr = Number(settings.certificateFeeInr);
      const amountPaise = Math.round(amountInr * 100);

      const authHeader =
        'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64');

      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt: String(studentData.studentCode || studentId).slice(0, 40),
          notes: {
            studentId,
            studentCode: String(studentData.studentCode || ''),
            internshipDomain: String(studentData.internshipDomain || ''),
          },
        }),
      });

      if (!rzpRes.ok) {
        const errBody = await rzpRes.text();
        console.error('Razorpay order creation error:', rzpRes.status, errBody);
        return res.status(502).json({
          error: 'Razorpay gateway refused order creation. Check Razorpay API keys.',
        });
      }

      const order = (await rzpRes.json()) as {
        id: string;
        amount: number;
        currency: string;
      };

      await adminDb.collection('internshipStudents').doc(studentId).update({
        certificatePreference: 'requested',
        updatedAt: FieldValue.serverTimestamp(),
      });

      await adminDb.collection('payments').doc(order.id).set({
        paymentId: order.id,
        studentId,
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
        verifiedAt: null,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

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
  });

  app.post('/api/payments/verify', requireStudentAuth, async (req: AuthenticatedStudentRequest, res) => {
    try {
      const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
      if (!keySecret) {
        return res.status(503).json({
          error: 'Razorpay verification secret is not configured on the server.',
        });
      }

      const body = req.body || {};
      const orderId =
        typeof body.razorpay_order_id === 'string'
          ? body.razorpay_order_id.trim()
          : '';
      const paymentId =
        typeof body.razorpay_payment_id === 'string'
          ? body.razorpay_payment_id.trim()
          : '';
      const signature =
        typeof body.razorpay_signature === 'string'
          ? body.razorpay_signature.trim()
          : '';

      if (!isValidId(orderId) || !isValidId(paymentId) || !signature) {
        return res
          .status(400)
          .json({ error: 'Missing or invalid Razorpay payment verification payload.' });
      }

      const studentId = req.studentAuth!.studentId;
      const paymentRef = adminDb.collection('payments').doc(orderId);
      const paymentSnap = await paymentRef.get();

      if (!paymentSnap.exists || paymentSnap.data()?.studentId !== studentId) {
        return res.status(404).json({ error: 'Payment order not found for this student.' });
      }

      const paymentData = paymentSnap.data()!;
      if (paymentData.status === 'paid' && paymentData.certificateId) {
        const bundle = await loadStudentBundle(studentId);
        return res.json({
          verified: true,
          certificateId: paymentData.certificateId,
          ...bundle,
        });
      }

      const expectedSig = crypto
        .createHmac('sha256', keySecret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      const sigBuf = Buffer.from(signature);
      const expBuf = Buffer.from(expectedSig);
      const valid =
        sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);

      if (!valid) {
        await paymentRef.update({
          razorpayPaymentId: paymentId,
          status: 'failed',
          failureReason: 'Invalid Razorpay cryptographic signature.',
          updatedAt: FieldValue.serverTimestamp(),
        });
        return res.status(400).json({
          error: 'Payment signature verification failed. Certificate remains locked.',
        });
      }

      const studentRef = adminDb.collection('internshipStudents').doc(studentId);
      const studentSnap = await studentRef.get();
      if (!studentSnap.exists) {
        return res.status(404).json({ error: 'Student profile missing.' });
      }
      const studentData = studentSnap.data()!;

      let displayCertId = '';
      let docKey = '';
      if (studentData.completionCertId) {
        displayCertId = String(studentData.completionCertId)
          .replace(/^CDX[_-]CERT[_-]/i, 'CDX/CERT/')
          .replace(/_/g, '/');
        docKey = displayCertId.replace(/[\/\-]/g, '_');
      } else {
        const nextCert = await generateNextCertificateId(adminDb);
        displayCertId = nextCert.displayId;
        docKey = nextCert.docKey;
      }
      const issueDate = formatIsoDate(new Date());

      const batch = adminDb.batch();
      batch.update(paymentRef, {
        razorpayPaymentId: paymentId,
        status: 'paid',
        failureReason: '',
        certificateId: displayCertId,
        verifiedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      const certRef = adminDb.collection('certificates').doc(docKey);
      batch.set(certRef, {
        certificateId: displayCertId,
        docKey,
        studentId,
        studentCode: String(studentData.studentCode || ''),
        studentName: String(studentData.fullName || ''),
        college: String(studentData.college || 'Codex Academy'),
        internshipDomain: String(studentData.internshipDomain || ''),
        startDate: String(studentData.internshipStartDate || issueDate),
        endDate: String(studentData.internshipEndDate || issueDate),
        issueDate,
        paymentId,
        kind: 'COMPLETION',
        status: 'VERIFIED',
        downloadCount: 0,
        reissueCount: 0,
        lastDownloadedAt: null,
        issuedAt: FieldValue.serverTimestamp(),
      });

      batch.update(studentRef, {
        certificatePreference: 'requested',
        paymentStatus: 'paid',
        certificateStatus: 'Issued',
        completionCertId: displayCertId,
        updatedAt: FieldValue.serverTimestamp(),
      });

      await batch.commit();
      const bundle = await loadStudentBundle(studentId);
      return res.json({
        verified: true,
        certificateId: displayCertId,
        ...bundle,
      });
    } catch (err) {
      return respondFirestoreError(res, err, 'Payment signature verification failed.');
    }
  });

  app.post('/api/payments/failed', requireStudentAuth, async (req: AuthenticatedStudentRequest, res) => {
    try {
      const body = req.body || {};
      const orderId =
        typeof body.razorpay_order_id === 'string'
          ? body.razorpay_order_id.trim()
          : '';
      const reason =
        typeof body.reason === 'string'
          ? body.reason.trim().slice(0, 300)
          : 'Checkout dismissed or payment failed.';

      if (isValidId(orderId)) {
        const paymentRef = adminDb.collection('payments').doc(orderId);
        const snap = await paymentRef.get();
        if (
          snap.exists &&
          snap.data()?.studentId === req.studentAuth!.studentId &&
          snap.data()?.status !== 'paid'
        ) {
          await paymentRef.update({
            status: 'failed',
            failureReason: reason,
            updatedAt: FieldValue.serverTimestamp(),
          });
        }
      }
      return res.json({ recorded: true });
    } catch (err) {
      return respondFirestoreError(res, err, 'Could not record payment cancellation.');
    }
  });

  app.get('/api/admin/session-check', requireFirebaseAdmin, async (req, res) => {
    const token = (req.headers.authorization || '').slice(7).trim();
    const decoded = await adminAuth.verifyIdToken(token);
    return res.json({
      authorized: true,
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: Boolean(decoded.email_verified),
    });
  });

  // Private /admin route rewrite in both dev and production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'mpa',
    });
    app.use((req, _res, next) => {
      if (req.url === '/admin' || req.url === '/admin/') {
        req.url = '/admin.html';
      } else if (req.url.startsWith('/verify-certificate')) {
        const queryIdx = req.url.indexOf('?');
        const query = queryIdx !== -1 ? req.url.slice(queryIdx) : '';
        req.url = '/index.html' + query;
      }
      next();
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get(['/admin', '/admin/', '/admin.html'], (_req, res) => {
      res.sendFile(path.join(distDir, 'admin.html'));
    });
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Codex Solutions server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
