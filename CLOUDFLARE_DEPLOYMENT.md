# Cloudflare Workers + Static Assets Deployment Guide

This document describes the production Cloudflare Workers deployment for **Codex Solutions and Technologies** (`wrangler.jsonc`), keeping the existing Vercel configuration (`vercel.json`, `api/*`, `server/*`) untouched as a rollback option.

---

## 1. Architecture & Routing

All frontend assets (built by Vite into `./dist`) and backend `/api/*` routes are served from the **same origin** via `wrangler.jsonc`:

- **`/api/*`**, **`/sitemap.xml`**, **`/robots.txt`**, **`/llms.txt`**, **`/`** (`run_worker_first`) → Handled directly by `worker/index.ts` (never returns SPA HTML `404`/`405` fallbacks).
- **`/admin`**, **`/admin.html`** → Served from `dist/admin.html` via Cloudflare Static Assets (`html_handling: "auto-trailing-slash"`, `X-Robots-Tag: noindex, nofollow`).
- **16 public SEO routes** (including `/company-profile`, `/services`, `/services/*`, `/internships`, `/training`, `/projects`, `/about`, `/verify-certificate`, `/faq`, `/contact`, `/privacy-policy`, `/terms`) and `/verify.html?id=...` → Handled via `not_found_handling: "none"` so `worker/index.ts` injects route-specific `<title>`, `<meta>`, `<link rel="canonical">`, Schema.org JSON-LD, and crawler-readable semantic HTML snapshots directly into `<div id="root">`, while unrecognized paths return HTTP `404` with `noindex, follow`.
- **Same-origin API calls**: Because the Worker and static assets share the same domain, frontend calls to `/api/config/public`, `/api/payments/*`, `/api/certificates/verify`, `/api/student/*`, and `/api/admin/*` work directly without needing `VITE_API_BASE_URL`.
- See `DISCOVERABILITY_AND_BRAND_GUIDE.md` for Cloudflare WAF Verified Bots rules, Search Console / Bing Webmaster Tools / IndexNow steps, GA4 telemetry configuration, and brand profiles.

---

## 2. Implemented Cloudflare Worker API Surface

- `GET /api/health`
- `GET /api/config/public`
- `GET /api/settings/public`
- `GET /api/certificates/verify` & `/api/certificates/verify/:id` *(plus `/api/certificate/verify` aliases)*
- `POST /api/student/register`
- `POST /api/student/login`
- `GET /api/student/me`
- `POST /api/student/profile`
- `POST /api/student/certificate-preference`
- `POST /api/student/tasks/submit`
- `POST /api/student/tasks/verify-approve`
- `POST /api/student/certificates/record-download`
- `POST /api/student/support`
- `GET /api/payments/status` *(plus `/api/payment/status`)*
- `POST /api/payments/create-order` *(plus `/api/payments/create-certificate-order` & `/api/payment/create-order`)*
- `POST /api/payments/verify` *(plus `/api/payments/verify-certificate-payment` & `/api/payment/verify`)*
- `POST /api/payments/reconcile` *(plus `/api/payment/reconcile`)*
- `POST /api/payments/failed` *(plus `/api/payment/failed`)*
- `GET /api/admin/session-check`

---

## 3. Cloudflare Dashboard Git Integration Settings

When connecting your GitHub repository (`main` branch) in **Cloudflare Dashboard → Workers & Pages → Create → Workers**:

- **Production branch:** `main`
- **Root directory:** `/`
- **Build command:** `bun run build` *(or `npm run build`)*
- **Deploy command:** `npx wrangler deploy`
- **Compatibility date:** `2026-01-01` (defined in `wrangler.jsonc`)

---

## 4. Environment Variables & Encrypted Secrets

Public build configuration continues using `firebase-applet-config.json` (`projectId: "codex-solutions-live"`, `firestoreDatabaseId: "(default)"`).

Never place secrets in Vite frontend variables (`VITE_*`) or commit them to Git. Configure them as encrypted Cloudflare Worker secrets via Dashboard (**Worker → Settings → Variables and Secrets**) or Wrangler CLI:

```bash
npx wrangler secret put RAZORPAY_KEY_ID
npx wrangler secret put RAZORPAY_KEY_SECRET
npx wrangler secret put CODEX_SESSION_SECRET
npx wrangler secret put FIREBASE_SERVICE_ACCOUNT_JSON
```

| Variable | Type | Required For | Notes |
|---|---|---|---|
| `FIREBASE_PROJECT_ID` | Plain text variable | Firebase REST target | Set to `codex-solutions-live` |
| `RAZORPAY_KEY_ID` | Encrypted secret | Razorpay Checkout & API auth | Use `rzp_test_...` for staging, `rzp_live_...` for production |
| `RAZORPAY_KEY_SECRET` | Encrypted secret | Order creation & Web Crypto HMAC-SHA256 verification | Server-only secret |
| `CODEX_SESSION_SECRET` | Encrypted secret | Student HMAC session tokens | Generate a random 32+ byte string |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Encrypted secret | Authenticated Firestore REST reads/writes (`payments`, `counters/certificates`, student queries, certificate unlock) | Or set `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY` |
| `ALLOWED_ORIGINS` | Plain text variable *(optional)* | Additional allowed CORS origins | Same-origin requests are automatically allowed |

---

## 5. Local Verification & Pre-Cutover Checklist

1. Build frontend & check TypeScript types:
   ```bash
   bun run build
   npm run lint
   ```
2. Copy the local Wrangler environment template and populate test secrets:
   ```bash
   cp .dev.vars.example .dev.vars
   ```
3. Run the Worker + Static Assets locally via Wrangler:
   ```bash
   npx wrangler dev
   ```
4. Verify in staging (`*.workers.dev`) before attaching custom domain DNS:
   - `GET /api/health` returns `serviceAccountConfigured: true` and `razorpayConfigured: true`.
   - `GET /api/config/public` returns `razorpayConfigured: true` and `razorpayKeyId`.
   - `/admin` and `/verify.html?id=CODEX-INT-2026-00001` load cleanly.
   - End-to-end Razorpay test-mode checkout unlocks a certificate and records `payments/{orderId}` + `certificates/{certificateId}` in Firestore.
