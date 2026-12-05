# Codex Solutions — Firebase-connected website files

## Included
- `public/index.html`: student portal wired to Firebase Authentication custom-token sign-in, callable registration/login, and callable task-submission persistence.
- `public/admin.html`: existing admin UI design with Supabase removed; Firebase Email/Password sign-in restricted to the configured admin UID and Firebase student directory read.
- `functions/`: Cloud Functions for student registration, email+mobile matching login, admin listing/ping, and task persistence.
- `firestore.rules`: students can read only their own record; admin UID can read all student records; top-level client writes are denied.

## Firebase project
Project ID: `codex-solutions`
Region: `asia-south1`
Admin UID: `Jz9TwfhA7GVjcSXdXVZaM61yXh32`

## Important limitations / security
- Student email+mobile login is intentionally weak identity verification. Anyone who knows both values can impersonate the student. The callable function prevents public database browsing, but it does not prove control of either contact method.
- Cloud Functions deployment requires Firebase Blaze billing. Nothing in this package has been deployed.
- The admin dashboard currently has Firebase admin login and student directory. Payment records, task review actions, central offer/certificate issuance, and Razorpay server-side verification remain unfinished and are clearly shown as unavailable in the dashboard. Do not use the dashboard to approve tasks or issue certificates yet.
- Existing offer-letter PDF generation remains in the student HTML. It is still generated client-side after registration, not a centrally stored signed document.
- Do not add Razorpay secret keys to HTML. Payment integration must be implemented in trusted server code and payment signatures verified before certificates unlock.

## Deployment outline (only after review)
1. Install Firebase CLI on a computer and sign in to the Google account that owns `codex-solutions`.
2. In this folder run `firebase use codex-solutions` (or `firebase use --add` and select it).
3. Run `cd functions && npm install && cd ..`.
4. Review Firestore rules and functions before deployment. Do not replace production rules until tested.
5. Deploy functions and rules with `firebase deploy --only functions,firestore:rules`.
6. Deploy Hosting with `firebase deploy --only hosting`.

No deployment or live Firebase test has been performed from this package.
