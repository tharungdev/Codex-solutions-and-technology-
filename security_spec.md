# Codex Solutions and Technologies — Firestore Security Specification

## 1. Data Invariants

1. **PII Isolation & Private Student Directory**: `internshipStudents/{studentId}` contains student PII (`email`, `mobile`, `college`). Public `list` and public `get` are strictly denied (`if isAdmin()`). Passwordless Student Email + Mobile lookup runs strictly inside the trusted Express backend (`/api/student/login`), never exposing the full student database to clients.
2. **Backend-Verified Student Registration & Automatic Task Approval**: Student registration and automatic task link submissions run through authenticated server endpoints (`/api/student/register`, `/api/student/tasks/submit`), which enforce valid non-empty link inputs, label approval as `automatic_submission`, and unlock certificate payment state without exposing collection-wide client writes.
3. **Gateway-Verified Payment Integrity (`payments/{paymentId}`)**: Only verified server-side Razorpay signature verification (`/api/payments/verify`) or authorized Admin review (`isAdmin()`) creates/reads `payments`. Clients cannot mark payments as `paid` directly from Firestore Client SDK (`allow create, update: if isAdmin()` with schema validation, blocking non-admin writes cleanly).
4. **Public Non-PII Certificate Verification (`certificates/{certificateId}`)**: Public `get` is permitted only by exact valid `certificateId` (without email or mobile PII). Public `list` is prohibited (`if isAdmin()`). Only trusted backend payment verification or `isAdmin()` issues/revokes certificates.
5. **Admin Authorization (`gtharun525@gmail.com`)**: `isAdmin()` requires `request.auth != null && request.auth.token.email_verified == true` AND either verified email `'gtharun525@gmail.com'` or membership in `/admins/$(request.auth.uid)`.
6. **Settings Integrity (`settings/public`)**: Public clients can read `settings/public` (`allow get`) to view active internship tracks, fee, and contact info. Only `isAdmin()` can update `settings/public`.
7. **Certificate Name Correction Governance (`certificateNameCorrections/{requestId}`)**: Students cannot directly mutate `fullName` on `internshipStudents` or `studentName` on issued `certificates`. They may only create one pending `certificateNameCorrections` request at a time atomically linked via `activeNameCorrectionId`; only verified administrators (`isAdmin()`) can approve or reject corrections and regenerate certificate records.
8. **Public Consultation & Business Inquiry Isolation (`consultation_requests/{requestId}`)**: Public website visitors may create a new `consultation_requests` document strictly constrained to `status == 'NEW'`, empty `adminNotes` / `reviewedBy`, validated string/email bounds, and server `request.time` timestamps. Public `get`, `list`, `update`, and `delete` are strictly denied; only verified administrators (`isAdmin()`) can view, update status/notes, or delete inquiries.

## 2. The "Dirty Dozen" Attack Payloads

1. **Public Student List Scraping**: Unauthenticated or student client calls `collection('internshipStudents').get()`. -> `PERMISSION_DENIED`
2. **Direct Student Doc Lookup Enumeration**: Client calls `doc('internshipStudents', knownId).get()` without admin credentials. -> `PERMISSION_DENIED`
3. **Unverified Admin Email Spoof**: User registers Email/Password account matching `gtharun525@gmail.com` with `email_verified: false` and tries reading students or payments. -> `PERMISSION_DENIED`
4. **Fake Payment Injection**: Client attempts direct Firestore write on `payments/pay_fake` setting `status: "paid"`. -> `PERMISSION_DENIED`
5. **Certificate Forgery**: Client attempts `setDoc` on `certificates/CDX-CERT-FAKE` setting `status: "VERIFIED"`. -> `PERMISSION_DENIED`
6. **Settings Price Tampering**: Non-admin user attempts to set `settings/public` `certificateFeeInr: 1`. -> `PERMISSION_DENIED`
7. **Shadow Field Injection**: Admin or malicious request adds `"isSuperAdmin": true` to `internshipStudents`, `payments`, or `consultation_requests`. -> `PERMISSION_DENIED`
8. **ID Poisoning**: Client attempts `certificates/../../admins/abc` or 300-character ID. -> `PERMISSION_DENIED`
9. **Support Ticket Cross-Tenant List**: Unauthenticated client lists `supportTickets`. -> `PERMISSION_DENIED`
10. **Admin Registry Privilege Escalation**: User attempts to write `admins/$(uid)` from client SDK. -> `PERMISSION_DENIED`
11. **Certificate Collection Enumeration**: Non-admin client runs `list` query on `certificates`. -> `PERMISSION_DENIED`
12. **Client-Side Timestamp Tampering**: Admin write attempts past `updatedAt` instead of `request.time`. -> `PERMISSION_DENIED`
13. **Consultation Scraping / Tampering**: Public visitor attempts `getDocs(collection('consultation_requests'))`, `getDoc(doc('consultation_requests', id))`, or `setDoc` with `status: 'COMPLETED'` or `adminNotes: 'hacked'`. -> `PERMISSION_DENIED`

