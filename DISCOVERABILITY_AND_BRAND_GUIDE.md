# Codex Solutions and Technologies — Global Search & AI Discoverability Guide

**Official Website:** https://codexskillsandtechnologies.in  
**Brand Name:** Codex Solutions and Technologies  
**Registered Enterprise:** CODEX SKILLS & TECHNOLOGIES (`UDYAM-TN-08-0155390`)  
**Founder & CEO:** Tharun G  
**Tagline:** Technology • Innovation • Skills  
**Verified Official LinkedIn:** https://www.linkedin.com/in/codex-skills-and-technologies-617b48454  

> **Scope note:** Adding technical SEO, Schema.org JSON-LD, `sitemap.xml`, `robots.txt`, `llms.txt`, and edge-rendered HTML snapshots makes the site machine-readable and crawl-ready. Actual inclusion in Google Search, Bing, ChatGPT Search, Perplexity, and Claude Search requires deploying to production, passing Cloudflare WAF Verified Bot checks without blocking legitimate bots, verifying ownership in search consoles, and building real external citations.

---

## 1. Robots Policy & AI Crawler Separation (`robots.txt`)

Both `public/robots.txt` and `worker/seoResponses.ts` (`GET /robots.txt`) enforce clear separation:

- **Explicitly Permitted Search & AI Discovery Crawlers (`Allow: /` on public routes):**
  - `Googlebot` (Google Search)
  - `Bingbot` (Microsoft Bing & ChatGPT Search index feeds)
  - `OAI-SearchBot` (OpenAI ChatGPT Search crawler — see https://developers.openai.com/api/docs/bots)
  - `PerplexityBot` (Perplexity AI Search discovery)
  - `Claude-SearchBot` (Anthropic Claude search discovery)
- **Protected Private Paths (disallowed for all search engines and bots):**
  - `/admin`, `/admin.html`, `/api/`, `/portal`, `/dashboard`, `/student-portal`, `/login`, `/register`
- **Bulk AI Training Crawlers (kept separate and disallowed):**
  - `GPTBot`, `ClaudeBot`, `anthropic-ai`, `CCBot`, `Google-Extended` → `Disallow: /`

---

## 2. Cloudflare WAF & Bot Management Rules (Security-Safe Configuration)

**Important Security Principle:** Never write firewall bypass rules that trust a spoofable `User-Agent` header alone (e.g., `http.user_agent contains "Googlebot"` without verification). Attackers can trivially forge `User-Agent` headers to evade WAF protections.

Instead, configure **Cloudflare Dashboard → Security → WAF / Bots** using Cloudflare's cryptographic/IP-verified bot detection (`cf.client.bot` and **Verified Bots** categories):

1. **Allow Verified Search Engine & AI Search Crawlers (Non-API Public Pages):**
   - In **Security → WAF → Custom rules**, create a rule only for public HTML/SEO paths (`not starts_with(http.request.uri.path, "/api/") and not starts_with(http.request.uri.path, "/admin")`):
   - Expression: `(cf.client.bot)` OR `(cf.verified_bot_category in {"Search Engine Crawler" "AI Search"})`
   - Action: **Skip** Managed Challenges / Bot Fight challenges on public pages (keep rate limiting and SQLi/XSS rules active as appropriate).
2. **Never Disable WAF on Private or Payment Paths:**
   - Keep full WAF, rate-limiting, and Bot Fight / Managed Rules enforced on `/api/*`, `/admin`, `/api/payments/*`, `/api/student/*`, and `/api/admin/*`.
3. **Avoid Aggressive Managed Challenges on `/`, `/sitemap.xml`, `/robots.txt`, `/llms.txt`:**
   - Do **not** enable **"Under Attack Mode"** or blanket **Managed Challenge / JS Challenge** on `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/company-profile`, or `/services/*`—non-browser HTTP fetchers (`Googlebot`, `Bingbot`, `OAI-SearchBot`, `PerplexityBot`) cannot click Turnstile/CAPTCHA prompts.
4. **Verify Bot Fight / Super Bot Fight Mode Settings:**
   - In **Cloudflare → Security → Bots**, ensure **Verified Bots** are set to **Allow** (do **not** toggle "Block Definitely Automated" if it blocks Verified AI Search Crawlers unless Verified Bots exemption is active).
   - Enable **Allow Verified AI Search Crawlers** where available while optionally blocking verified *AI Training* scrapers if desired (matching `robots.txt`).
5. **Confirm Production Secret Prerequisite:**
   - Ensure `CODEX_SESSION_SECRET`, `FIREBASE_SERVICE_ACCOUNT_JSON`, `RAZORPAY_KEY_ID`, and `RAZORPAY_KEY_SECRET` remain configured in Cloudflare Worker **Encrypted Secrets** (never in `wrangler.jsonc` or Git). If `CODEX_SESSION_SECRET` were omitted, per-isolate ephemeral keys would break student sessions across edge POPs.

---

## 3. Search Engine & AI Platform Verification Checklist

### A. Google Search Console
1. Add Domain or URL-prefix property: `https://codexskillsandtechnologies.in` (DNS TXT verification in Dynadot / Cloudflare DNS is recommended so Cloudflare proxy caching cannot interfere).
2. Submit sitemap URL: `https://codexskillsandtechnologies.in/sitemap.xml` (contains 16 canonical public URLs).
3. Run **URL Inspection → Test Live URL** on:
   - `https://codexskillsandtechnologies.in/`
   - `https://codexskillsandtechnologies.in/company-profile`
   - `https://codexskillsandtechnologies.in/services`
   - `https://codexskillsandtechnologies.in/services/web-development`
   - `https://codexskillsandtechnologies.in/internships`
   - `https://codexskillsandtechnologies.in/verify-certificate`
4. Verify Rich Results (`Organization`, `Person` for Tharun G, `Service`, `Course`, `FAQPage`, `BreadcrumbList`) at https://search.google.com/test/rich-results after production deployment.

### B. Microsoft Bing Webmaster Tools & IndexNow (Powers Bing + ChatGPT Search Discovery)
1. Register `https://codexskillsandtechnologies.in` at https://www.bing.com/webmasters (you can import directly from Google Search Console).
2. Submit `https://codexskillsandtechnologies.in/sitemap.xml` inside Bing Webmaster Tools.
3. Optional **IndexNow** setup (future step after DNS/deployment verification):
   - Generate an IndexNow API key in Bing Webmaster Tools, host `<key>.txt` in `public/`, and submit changed public URLs to `https://api.indexnow.org/indexnow` whenever new public pages launch.

### C. OpenAI (ChatGPT Search), Perplexity & Anthropic Claude
- **OpenAI (`OAI-SearchBot`):** Permitted in `robots.txt`. OpenAI documents `OAI-SearchBot` separately from `GPTBot` (`https://developers.openai.com/api/docs/bots`), and Bing index freshness strongly influences ChatGPT Search results.
- **Perplexity (`PerplexityBot`):** Permitted in `robots.txt` on all 16 public URLs; clean HTML headings, concise top-of-page answers, and Schema.org JSON-LD inside server-served HTML improve factual extraction.
- **Claude (`Claude-SearchBot`):** Permitted in `robots.txt` on public URLs; `ClaudeBot` / `anthropic-ai` kept disallowed in the separate bulk training section.

---

## 4. Non-PII Analytics & Telemetry Checklist (Optional Production Activation)

If enabling Google Analytics 4 (GA4 ID `G-CZ1FKC6LXH`) or Cloudflare Web Analytics in production:

- **Zero PII Rule:** Never send student names, emails, mobile numbers, Razorpay IDs, Firebase UIDs, or admin session state into analytics parameters or custom dimensions.
- **Public Pages Only:** Restrict analytics snippet activation to public informational routes (never inside `/admin` or authenticated payment verification payloads).
- **GSC + GA4 Link:** Link Google Search Console and GA4 inside Google Analytics Admin after verifying domain ownership.

---

## 5. Authoritative Business Descriptions for External Platforms

Use consistent naming, spelling, founder attribution, MSME number, and verified URLs across external profiles. Only add verified profile URLs to `sameAs` in `src/seo.ts` *after* each profile is genuinely created and live.

### Short Description (150 characters — Bio / Directories)
> Codex Solutions and Technologies (Founder: Tharun G) — Web, mobile, custom software & AI automation services, plus free 30-day IT internships.

### Medium Description (~400 characters — LinkedIn / GitHub / Startup Profiles)
> Codex Solutions and Technologies (Registered Enterprise: CODEX SKILLS & TECHNOLOGIES, MSME UDYAM-TN-08-0155390), founded by Tharun G in Kanchipuram, Tamil Nadu, India, delivers Technology Services (web, mobile, custom software, UI/UX, AI integration & automation), IT Training & 30-day virtual internships, and Digital Solutions under the motto Technology • Innovation • Skills. Official website: https://codexskillsandtechnologies.in

### Long Company Profile (About / Press / Partner Overviews)
> **Codex Solutions and Technologies** (Registered Enterprise: **CODEX SKILLS & TECHNOLOGIES**, Udyam No. `UDYAM-TN-08-0155390`) is an Indian technology services and technical education enterprise founded by **Tharun G** in Kanchipuram, Tamil Nadu. Guided by our tagline **Technology • Innovation • Skills**, the organization operates across three divisions:
> 1. **Technology Services:** Business websites, full-stack React & TypeScript applications, mobile-first software, custom internal CRM/portal systems, UI/UX design, server-proxied AI integration, workflow automation, and technical consulting.
> 2. **IT Training & Virtual Internships:** Project-based software learning and 100%-free-to-register 30-day online virtual internships across 8 industry tracks (Full Stack Web Development, Web Development, Python, Java, UI/UX Design, AI & Machine Learning, Data Science, and Digital Marketing), backed by an instant Offer Letter PDF and public QR-verified completion credentials.
> 3. **Digital Solutions:** Cloud edge APIs on Cloudflare Workers, Cloud Firestore security rules, Razorpay payment architectures, and technical SEO foundations.
> Official Website: https://codexskillsandtechnologies.in | Email: info@codexsolutions.tech | LinkedIn: https://www.linkedin.com/in/codex-skills-and-technologies-617b48454

### Suggested Platform Setup Priority (Do Not Fabricate Uncreated URLs)
1. **LinkedIn** *(Already Live & Verified in `sameAs`)*: Keep company name (`Codex Solutions and Technologies`), website URL (`https://codexskillsandtechnologies.in`), CEO (`Tharun G`), and Kanchipuram location aligned.
2. **GitHub Organization** *(Create when ready)*: Publish clean open-source curriculum templates, public engineering utilities, and link `https://codexskillsandtechnologies.in` in the org bio.
3. **Google Business Profile** *(Optional local Tamil Nadu discovery)*: Verify physical office (`No. 65, Gandhi Street, Kanchipuram, Tamil Nadu – 600096, India`) and phone (`+91 97900 32690`) using official MSME proof.
4. **Instagram & YouTube** *(Create when ready)*: Share factual engineering walkthroughs, internship onboarding tutorials, and software demos linking directly to `https://codexskillsandtechnologies.in/company-profile`.
