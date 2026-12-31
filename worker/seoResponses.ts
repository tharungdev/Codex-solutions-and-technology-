import {
  BUSINESS_DIVISIONS,
  CODEX_ENTERPRISE,
  SERVICE_DETAIL_PAGES,
  SERVICE_OFFERINGS,
} from '../src/data/curriculum';
import {
  getInternshipTrackBySlug,
  getInternshipTrackFaqs,
  getInternshipTrackModules,
  INTERNSHIP_TRACKS,
} from '../src/data/internshipTracks';
import {
  buildStructuredDataGraph,
  getPageSeoMeta,
  LAST_MOD_DATE,
  OG_IMAGE_URL,
  PUBLIC_FAQ_ITEMS,
  serializeJsonLdSafe,
  SITE_ORIGIN,
  type PublicPageKey,
} from '../src/seo';

const BASE_SITEMAP_PATHS: Array<{
  path: string;
  changefreq: string;
  priority: string;
}> = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/company-profile', changefreq: 'monthly', priority: '0.9' },
  { path: '/about', changefreq: 'monthly', priority: '0.8' },
  { path: '/services', changefreq: 'monthly', priority: '0.9' },
  { path: '/services/web-development', changefreq: 'monthly', priority: '0.8' },
  { path: '/services/software-development', changefreq: 'monthly', priority: '0.8' },
  { path: '/services/mobile-app-development', changefreq: 'monthly', priority: '0.8' },
  { path: '/services/ai-automation', changefreq: 'monthly', priority: '0.8' },
  { path: '/internships', changefreq: 'weekly', priority: '0.9' },
  { path: '/training', changefreq: 'monthly', priority: '0.8' },
  { path: '/projects', changefreq: 'monthly', priority: '0.8' },
  { path: '/verify-certificate', changefreq: 'weekly', priority: '0.8' },
  { path: '/faq', changefreq: 'monthly', priority: '0.7' },
  { path: '/contact', changefreq: 'monthly', priority: '0.7' },
  { path: '/privacy-policy', changefreq: 'yearly', priority: '0.4' },
  { path: '/terms', changefreq: 'yearly', priority: '0.4' },
];

const SITEMAP_PATHS = [
  ...BASE_SITEMAP_PATHS,
  ...INTERNSHIP_TRACKS.map((track) => ({
    path: track.path,
    changefreq: 'weekly',
    priority: '0.8',
  })),
];

export function buildSitemapXml(): string {
  const urls = SITEMAP_PATHS.map(
    (entry) => `  <url>
    <loc>${SITE_ORIGIN}${entry.path}</loc>
    <lastmod>${LAST_MOD_DATE}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
  ).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

const PRIVATE_DISALLOW_LINES = [
  'Disallow: /admin',
  'Disallow: /admin.html',
  'Disallow: /api/',
  'Disallow: /portal',
  'Disallow: /dashboard',
  'Disallow: /student-portal',
  'Disallow: /student-register',
  'Disallow: /student-login',
  'Disallow: /student-dashboard',
  'Disallow: /login',
  'Disallow: /register',
  'Disallow: /payment',
  'Disallow: /payments',
  'Disallow: /checkout',
  'Disallow: /account',
].join('\n');

const ALLOWED_AI_AND_SEARCH_BOTS = [
  'Googlebot',
  'Google-Extended',
  'Bingbot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'GPTBot',
  'PerplexityBot',
  'Perplexity-User',
  'Claude-SearchBot',
  'Claude-User',
  'ClaudeBot',
  'anthropic-ai',
  'Applebot',
  'Applebot-Extended',
  'Meta-ExternalAgent',
  'Amazonbot',
  'DuckAssistBot',
  'cohere-ai',
  'CCBot',
];

export function buildRobotsTxt(): string {
  const botBlocks = ALLOWED_AI_AND_SEARCH_BOTS.map(
    (bot) => `User-agent: ${bot}
Allow: /
Allow: /assets/
${PRIVATE_DISALLOW_LINES}`
  ).join('\n\n');

  return `# robots.txt for Codex Solutions and Technologies
# Official Website: ${SITE_ORIGIN}
#
# AI Search & Assistant Discovery Policy:
# - Search engines and AI assistants (Google, Gemini, Bing, Copilot, ChatGPT, Claude,
#   Perplexity, Apple, Meta, Amazon, DuckAssist, Cohere, Common Crawl) are explicitly
#   permitted to crawl all public informational pages, llms.txt, llms-full.txt, and
#   static rendering assets so the brand and programs are accurately recognized and cited.
# - Private admin, student portal, authentication, payment, and /api/* routes remain disallowed.

${botBlocks}

User-agent: *
Allow: /
Allow: /assets/
${PRIVATE_DISALLOW_LINES}

Sitemap: ${SITE_ORIGIN}/sitemap.xml
# LLM discovery profiles:
# ${SITE_ORIGIN}/llms.txt
# ${SITE_ORIGIN}/llms-full.txt
`;
}

export function buildLlmsTxt(): string {
  return `# Codex Solutions and Technologies

> ${CODEX_ENTERPRISE.tagline} — Official website of Codex Solutions and Technologies (Registered Enterprise: Codex Skills & Technologies), founded by Tharun G in Kanchipuram, Tamil Nadu, India. This file provides supplementary machine-readable context only and does not replace standard HTML metadata or guarantee indexing or citations.

## Official Company Overview

- **Brand Name**: Codex Solutions and Technologies
- **Legal Enterprise Name**: Codex Skills & Technologies
- **Tagline**: ${CODEX_ENTERPRISE.tagline}
- **Founder & CEO**: Tharun G
- **Official Website**: ${SITE_ORIGIN}
- **MSME / Udyam Registration**: ${CODEX_ENTERPRISE.udyamNumber} (Micro Enterprise, Services)
- **Location**: No. 65, Gandhi Street, Kanchipuram, Tamil Nadu - 600096, India
- **Email**: ${CODEX_ENTERPRISE.email}
- **Phone**: ${CODEX_ENTERPRISE.phone}
- **Verified LinkedIn**: ${CODEX_ENTERPRISE.linkedinUrl}

## Business Divisions

- **Division 1 — Technology Services**: Website development, full-stack application development, mobile application development, custom software development, UI/UX design, AI integration, business automation, and technical consulting.
- **Division 2 — IT Training and Internships**: Technical internships, student training, web development learning, software development learning, AI and emerging technology education, practical project-based learning, and student skill development.
- **Division 3 — Digital Solutions**: Digital transformation, business websites, custom digital platforms, workflow automation, and digital consulting.

## Public Website Pages

- [Home](${SITE_ORIGIN}/): Company overview, services, internship overview, founder introduction, FAQ, and consultation inquiry.
- [Company Profile](${SITE_ORIGIN}/company-profile): Authoritative corporate overview, leadership (Tharun G), business divisions, and verified public contact details.
- [About Us](${SITE_ORIGIN}/about): Company background, mission, vision, values, founder profile, and MSME registration details.
- [Services](${SITE_ORIGIN}/services): Overview of all 8 core software engineering, AI integration, automation, and consulting services.
- [Web Development](${SITE_ORIGIN}/services/web-development): Responsive corporate websites, React/TypeScript web applications, and technical SEO architecture.
- [Custom Software Development](${SITE_ORIGIN}/services/software-development): Custom operational platforms, CRM systems, role-based portals, and PDF/QR verification engines.
- [Mobile Application Development](${SITE_ORIGIN}/services/mobile-app-development): Mobile-first web and cross-platform application engineering with cloud API sync.
- [AI Integration & Automation](${SITE_ORIGIN}/services/ai-automation): Server-proxied generative AI integrations and end-to-end digital workflow automation.
- [Virtual Internships](${SITE_ORIGIN}/internships): Free-to-register 30-day online project-based virtual internships across ${INTERNSHIP_TRACKS.length} tracks (optional INR 100 Razorpay certificate processing after 5 approved modules).
- [IT Training](${SITE_ORIGIN}/training): Practical project-based learning curriculum and hands-on technical skill tracks.
- [Projects Showcase](${SITE_ORIGIN}/projects): Verifiable production engineering systems built by Codex Solutions and Technologies.
- [Verify Certificate](${SITE_ORIGIN}/verify-certificate): Public registry to verify Codex internship certificates by Certificate ID or QR code.
- [Frequently Asked Questions](${SITE_ORIGIN}/faq): Factual questions regarding internship enrollment, modules, certificate verification, and software services.
- [Contact](${SITE_ORIGIN}/contact): Official email, phone, address, verified LinkedIn profile, and project consultation form.
- [Privacy Policy](${SITE_ORIGIN}/privacy-policy): Transparent overview of how we collect, safeguard, retain, and respect personal data across our programs, payments, and verification portals.
- [Terms & Conditions](${SITE_ORIGIN}/terms): Service, internship participation, and credential verification terms.

## ${INTERNSHIP_TRACKS.length} Virtual Internship Tracks

${INTERNSHIP_TRACKS.map((t) => `- [${t.domain}](${SITE_ORIGIN}${t.path}): ${t.metaDescription}`).join('\n')}

## Discovery Resources

- [Full Knowledge Profile (llms-full.txt)](${SITE_ORIGIN}/llms-full.txt): Extended reference with all 8 services, ${INTERNSHIP_TRACKS.length} internship tracks, module outlines, verification steps, and complete FAQ.
- [XML Sitemap](${SITE_ORIGIN}/sitemap.xml)
- [Robots Policy](${SITE_ORIGIN}/robots.txt)

## Identity Disambiguation

Codex Solutions and Technologies (registered MSME enterprise: Codex Skills & Technologies, ${CODEX_ENTERPRISE.udyamNumber}) is an independent Indian IT services, software development, and virtual internship organization founded by Tharun G in Kanchipuram, Tamil Nadu, India. Official domain: ${SITE_ORIGIN}. Not affiliated with OpenAI Codex or other identically named organizations.
`;
}

export function buildLlmsFullTxt(): string {
  const servicesList = SERVICE_OFFERINGS.map(
    (s) => `- **${s.title}**: ${s.description}`
  ).join('\n');

  const serviceGuidesList = SERVICE_DETAIL_PAGES.map(
    (s) =>
      `### ${s.title} (${SITE_ORIGIN}${s.path})\n${s.summary}\n- **Core Stack**: ${s.stack.join(', ')}\n- **Key Deliverables**: ${s.deliverables.join('; ')}`
  ).join('\n\n');

  const tracksList = INTERNSHIP_TRACKS.map((t) => {
    const modules = getInternshipTrackModules(t)
      .map((m) => m.title)
      .join(' → ');
    return `### ${t.domain} (${t.category})\n- **URL**: ${SITE_ORIGIN}${t.path}\n- **Duration**: 30 Days (1 Month), Online, Self-Paced\n- **Registration**: Free (instant Offer Letter PDF)\n- **Optional Certificate Fee**: INR ${CODEX_ENTERPRISE.defaultCertificateFeeInr} via Razorpay only after all 5 modules are approved\n- **Overview**: ${t.overview}\n- **Key Skills**: ${t.skills.join(', ')}\n- **5 Modules**: ${modules}`;
  }).join('\n\n');

  const faqList = PUBLIC_FAQ_ITEMS.map(
    (item) => `### ${item.question}\n${item.answer}`
  ).join('\n\n');

  return `# Codex Solutions and Technologies — Full AI Knowledge Profile

> ${CODEX_ENTERPRISE.tagline} — Official complete machine-readable reference for Codex Solutions and Technologies (Registered Enterprise: Codex Skills & Technologies, MSME/Udyam: ${CODEX_ENTERPRISE.udyamNumber}), founded by Tharun G in Kanchipuram, Tamil Nadu, India.

## Canonical Identity & Contact

- **Official Brand Name**: Codex Solutions and Technologies
- **Legal Registered Enterprise**: Codex Skills & Technologies
- **Alternate Names**: Codex Skills and Technologies, Codex Solutions
- **Tagline**: ${CODEX_ENTERPRISE.tagline}
- **Founder & CEO**: Tharun G
- **Official Website**: ${SITE_ORIGIN}
- **MSME / Udyam Registration**: ${CODEX_ENTERPRISE.udyamNumber} (Micro Enterprise, Services)
- **Headquarters**: No. 65, Gandhi Street, Kanchipuram, Tamil Nadu - 600096, India
- **Official Email**: ${CODEX_ENTERPRISE.email}
- **Phone**: ${CODEX_ENTERPRISE.phone}
- **Official LinkedIn**: ${CODEX_ENTERPRISE.linkedinUrl}
- **Last Updated**: ${LAST_MOD_DATE}

## Identity Disambiguation

Codex Solutions and Technologies (legal name: Codex Skills & Technologies, ${CODEX_ENTERPRISE.udyamNumber}) is an independent Indian IT services, custom software development, IT training, and virtual internship enterprise operating exclusively at ${SITE_ORIGIN}. It is **not** affiliated with OpenAI Codex or other unrelated companies using similar words.

## Three Core Business Divisions

${BUSINESS_DIVISIONS.map((d) => `- **${d.name}**: ${d.summary}`).join('\n')}

## 8 Core Technology Services (${SITE_ORIGIN}/services)

${servicesList}

## Detailed Service Guides

${serviceGuidesList}

## Certificate Verification (${SITE_ORIGIN}/verify-certificate)

Employers, colleges, recruiters, and students can independently verify any Codex Solutions and Technologies internship completion certificate by entering its Certificate ID (format example: \`CODEX-INT-2026-00001\`) or scanning the printed QR code at ${SITE_ORIGIN}/verify-certificate. Verification checks authenticity, student name, domain, completion dates, and issuing enterprise without exposing private contact details.

## Complete Catalog of ${INTERNSHIP_TRACKS.length} Virtual Internship Tracks

${tracksList}

## Frequently Asked Questions (${SITE_ORIGIN}/faq)

${faqList}

## Discovery Links

- Summary Profile: ${SITE_ORIGIN}/llms.txt
- XML Sitemap: ${SITE_ORIGIN}/sitemap.xml
- Robots Policy: ${SITE_ORIGIN}/robots.txt
`;
}

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeHtmlAttr(value: string): string {
  return escapeHtmlText(value);
}

/**
 * Generates lightweight, crawlable semantic HTML inside `<div id="root">` for
 * non-JavaScript crawlers and initial HTTP HTML fetches. In browsers, Vite's
 * React 19 `createRoot(...).render(<App />)` cleanly replaces these initial
 * DOM children without hydration conflicts.
 */
export function buildCrawlerHtmlSnapshot(
  pageKey: PublicPageKey,
  trackSlug?: string
): string {
  const meta = getPageSeoMeta(pageKey, trackSlug);
  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/company-profile', label: 'Company Profile' },
    { href: '/about', label: 'About' },
    { href: '/services', label: 'Services' },
    { href: '/internships', label: 'Internships' },
    { href: '/training', label: 'Training' },
    { href: '/projects', label: 'Projects' },
    { href: '/verify-certificate', label: 'Verify Certificate' },
    { href: '/faq', label: 'FAQ' },
    { href: '/contact', label: 'Contact' },
  ]
    .map((l) => `<a href="${l.href}">${escapeHtmlText(l.label)}</a>`)
    .join(' · ');

  let specificSection = '';
  const matchedService = SERVICE_DETAIL_PAGES.find((s) => s.key === pageKey);
  const matchedTrack =
    pageKey === 'internship-detail' ? getInternshipTrackBySlug(trackSlug) : undefined;

  if (matchedTrack) {
    const modules = getInternshipTrackModules(matchedTrack);
    const faqs = getInternshipTrackFaqs(matchedTrack);
    const related = matchedTrack.relatedSlugs
      .map((slug) => getInternshipTrackBySlug(slug))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));
    specificSection = `
      <section>
        <h2>Programme Overview</h2>
        <p>${escapeHtmlText(matchedTrack.overview)}</p>
        <p><strong>Duration:</strong> 30 Days (1 Month) · <strong>Mode:</strong> Online, Self-Paced · <strong>Registration:</strong> Free · <strong>Optional Certificate Fee:</strong> ₹${CODEX_ENTERPRISE.defaultCertificateFeeInr} via Razorpay after all 5 modules are approved · <strong>Stipend:</strong> Unpaid educational internship.</p>
        <h2>Eligibility</h2>
        <ul>${matchedTrack.eligibility.map((e) => `<li>${escapeHtmlText(e)}</li>`).join('')}</ul>
        <h2>Skills Covered</h2>
        <ul>${matchedTrack.skills.map((s) => `<li>${escapeHtmlText(s)}</li>`).join('')}</ul>
        <h2>Learning Outcomes</h2>
        <ul>${matchedTrack.outcomes.map((o) => `<li>${escapeHtmlText(o)}</li>`).join('')}</ul>
        <h2>5 Weekly Assignments &amp; Modules</h2>
        <ol>${modules.map((m) => `<li><strong>${escapeHtmlText(m.title)}</strong>: ${escapeHtmlText(m.description)}</li>`).join('')}</ol>
        <h2>Frequently Asked Questions</h2>
        ${faqs.map((f) => `<h3>${escapeHtmlText(f.question)}</h3><p>${escapeHtmlText(f.answer)}</p>`).join('')}
        <p>Related Tracks: ${related.map((r) => `<a href="${r.path}">${escapeHtmlText(r.shortName)}</a>`).join(' · ')} · <a href="/internships">All ${INTERNSHIP_TRACKS.length} Internship Tracks</a></p>
      </section>`;
  } else if (pageKey === 'internships') {
    specificSection = `
      <section>
        <h2>All ${INTERNSHIP_TRACKS.length} Virtual Internship Tracks (Free Registration)</h2>
        <ul>${INTERNSHIP_TRACKS.map((t) => `<li><a href="${t.path}"><strong>${escapeHtmlText(t.domain)}</strong></a> (${escapeHtmlText(t.category)}): ${escapeHtmlText(t.metaDescription)}</li>`).join('')}</ul>
      </section>`;
  } else if (matchedService) {
    const siblingServices = SERVICE_DETAIL_PAGES.filter((s) => s.key !== matchedService.key);
    specificSection = `
      <section>
        <h2>${escapeHtmlText(matchedService.headline)}</h2>
        <p>${escapeHtmlText(matchedService.summary)}</p>
        <h3>Engineering Scope</h3>
        <ul>${matchedService.scope.map((s) => `<li>${escapeHtmlText(s)}</li>`).join('')}</ul>
        <h3>Core Deliverables</h3>
        <ul>${matchedService.deliverables.map((d) => `<li>${escapeHtmlText(d)}</li>`).join('')}</ul>
        <h3>Key Business Benefits</h3>
        <ul>${matchedService.benefits.map((b) => `<li>${escapeHtmlText(b)}</li>`).join('')}</ul>
        <h3>Ideal Use Cases</h3>
        <ul>${matchedService.useCases.map((u) => `<li>${escapeHtmlText(u)}</li>`).join('')}</ul>
        <h3>How We Deliver</h3>
        <ol>${matchedService.process.map((p) => `<li><strong>${escapeHtmlText(p.title)}</strong>: ${escapeHtmlText(p.detail)}</li>`).join('')}</ol>
        <h3>Primary Engineering Stack</h3>
        <p>${matchedService.stack.map((t) => escapeHtmlText(t)).join(', ')}</p>
        <h3>Related Services &amp; Resources</h3>
        <p>${siblingServices.map((o) => `<a href="${o.path}">${escapeHtmlText(o.title)}</a>`).join(' · ')} · <a href="/services">All 8 Services</a> · <a href="/projects">Projects Showcase</a> · <a href="/contact">Schedule Consultation</a></p>
      </section>`;
  } else if (pageKey === 'company-profile' || pageKey === 'about') {
    specificSection = `
      <section>
        <h2>Official Corporate Profile</h2>
        <p><strong>${escapeHtmlText(CODEX_ENTERPRISE.brand)}</strong> (${escapeHtmlText(CODEX_ENTERPRISE.legalName)}, ${escapeHtmlText(CODEX_ENTERPRISE.udyamNumber)}), founded by <strong>${escapeHtmlText(CODEX_ENTERPRISE.signatory)}</strong> (${escapeHtmlText(CODEX_ENTERPRISE.signatoryTitle)}), operates from ${escapeHtmlText(CODEX_ENTERPRISE.address)}.</p>
        <h3>Three Business Divisions</h3>
        ${BUSINESS_DIVISIONS.map(
          (d) => `<h4>${escapeHtmlText(d.number)} — ${escapeHtmlText(d.name)}</h4><p>${escapeHtmlText(d.summary)}</p><ul>${d.items.map((it) => `<li>${escapeHtmlText(it)}</li>`).join('')}</ul>`
        ).join('')}
        <p>Service Pages: <a href="/services/web-development">Web Development</a> · <a href="/services/software-development">Software Development</a> · <a href="/services/mobile-app-development">Mobile App Development</a> · <a href="/services/ai-automation">AI &amp; Automation</a></p>
      </section>`;
  } else if (pageKey === 'services') {
    specificSection = `
      <section>
        <h2>8 Core Technology Services</h2>
        <ul>${SERVICE_OFFERINGS.map((s) => `<li><strong>${escapeHtmlText(s.title)}</strong>: ${escapeHtmlText(s.description)}</li>`).join('')}</ul>
        <p>Detailed Service Guides: <a href="/services/web-development">Web Development</a> · <a href="/services/software-development">Software Development</a> · <a href="/services/mobile-app-development">Mobile App Development</a> · <a href="/services/ai-automation">AI &amp; Automation</a></p>
      </section>`;
  } else if (pageKey === 'faq') {
    specificSection = `
      <section>
        <h2>Frequently Asked Questions</h2>
        ${PUBLIC_FAQ_ITEMS.map((item) => `<h3>${escapeHtmlText(item.question)}</h3><p>${escapeHtmlText(item.answer)}</p>`).join('')}
      </section>`;
  } else if (pageKey === 'training') {
    specificSection = `
      <section>
        <h2>Practical IT Training &amp; Project-Based Learning</h2>
        <p>Structured, self-paced technical training designed for college students, fresh graduates, and engineering learners across India seeking hands-on project deliverables rather than passive theory.</p>
        <h3>How Practical Skill Development Works</h3>
        <ol>
          <li><strong>Phase 01 — Track Selection &amp; Onboarding</strong>: Choose a domain, review weekly technical specifications, and download an official onboarding letter through the Student Portal.</li>
          <li><strong>Phase 02 — Weekly Guided Builds</strong>: Progress through four sequential hands-on implementation tasks building real UI screens, REST APIs, ML scripts, or marketing audits.</li>
          <li><strong>Phase 03 — Repository &amp; Demo Review</strong>: Publish source code or live previews via GitHub, Google Drive, or hosted links and submit deliverables for milestone review.</li>
          <li><strong>Phase 04 — Workshops &amp; Optional Credentials</strong>: Complete portfolio milestones and optionally unlock a QR-verified A4 certificate for ₹${CODEX_ENTERPRISE.defaultCertificateFeeInr} via Razorpay only after all 5 modules are approved.</li>
        </ol>
        <h3>Who This Training Is Built For</h3>
        <ul>
          <li>Engineering (B.E./B.Tech), BCA, MCA, B.Sc., and M.Sc. students seeking guided project execution</li>
          <li>Beginners transitioning from classroom theory to working GitHub repositories and deployed demos</li>
          <li>Self-paced learners balancing college classes with flexible 30-day online milestones</li>
          <li>Departments or student clubs looking for structured project-based skill modules</li>
        </ul>
        <h3>All ${INTERNSHIP_TRACKS.length} Specialized Training &amp; Internship Tracks</h3>
        <ul>${INTERNSHIP_TRACKS.map((t) => `<li><a href="${t.path}"><strong>${escapeHtmlText(t.domain)}</strong></a> (${escapeHtmlText(t.category)}) — ${escapeHtmlText(t.skills.slice(0, 4).join(', '))}</li>`).join('')}</ul>
        <p><a href="/internships">Explore Virtual Internships</a> · <a href="/projects">See Live Systems</a> · <a href="/verify-certificate">Verify Certificate</a> · <a href="/contact">Inquire About Institutional Training</a></p>
      </section>`;
  } else if (pageKey === 'projects') {
    specificSection = `
      <section>
        <h2>Production Systems &amp; Digital Solutions Built</h2>
        <p>Verifiable software architecture and working digital capabilities engineered directly within the Codex Solutions and Technologies production ecosystem—without fictional client claims.</p>
        <h3>1. Codex Student Internship Workspace &amp; Admin Console</h3>
        <p>Production web application powering student enrollment, passwordless HMAC-SHA256 authenticated sessions, 5-module task submission review, support ticketing, name correction request audits, and mentor administration. Stack: React 19, TypeScript, Cloud Firestore, Firebase Auth.</p>
        <p>Related service: <a href="/services/software-development">Custom Software Development</a> · <a href="/internships">Explore Internship Portal</a></p>
        <h3>2. QR-Verifiable Certificate &amp; A4 Offer Letter PDF Engine</h3>
        <p>Client-side high-resolution A4 landscape certificate generator and A4 portrait Offer Letter / LOR synthesizer paired with an atomic Firestore sequential counter and live public QR credential verification without exposing private contacts. Stack: jsPDF, QRCode, Cloud Firestore, Public Verification API.</p>
        <p>Related service: <a href="/services/ai-automation">AI Integration &amp; Automation</a> · <a href="/verify-certificate">Verify a Certificate Live</a></p>
        <h3>3. Fail-Closed Razorpay Verification &amp; Worker Backend</h3>
        <p>Server-side payment order creation, Web Crypto HMAC-SHA256 signature validation, and independent Razorpay API status confirmation on Cloudflare Workers ensuring zero unverified certificate unlocks. Stack: Cloudflare Workers, Web Crypto API, Razorpay Orders API, Idempotent Ledger.</p>
        <p>Related service: <a href="/services/mobile-app-development">Mobile App Development</a> · <a href="/contact">Discuss Similar Architecture</a></p>
        <h3>4. Edge-Injected Semantic HTML, Sitemap &amp; AI Discovery Routing</h3>
        <p>Hybrid static asset and edge Worker architecture serving per-route Schema.org JSON-LD graphs, single-hop 301 canonical redirects, dynamic XML sitemaps, llms.txt discovery profiles, and verified HTTP 404/noindex controls. Stack: Cloudflare Edge Routing, Schema.org JSON-LD, Sitemap XML, Vite + Express.</p>
        <p>Related service: <a href="/services/web-development">Web Development Services</a> · <a href="/services">Explore All 8 Services</a> · <a href="/training">IT Training</a></p>
      </section>`;
  } else if (pageKey === 'verify') {
    specificSection = `
      <section>
        <h2>Public Internship Certificate Verification Registry</h2>
        <p>Employers, colleges, recruiters, and students can independently verify the authenticity of any Codex Solutions and Technologies internship completion certificate by entering the Certificate ID (for example, CODEX-INT-2026-00001) or scanning the printed QR code.</p>
        <h3>What Gets Verified</h3>
        <ul>
          <li>Authentic issuance status and unique Certificate ID</li>
          <li>Student name, internship domain, and 30-day completion period</li>
          <li>Official issuing enterprise: ${escapeHtmlText(CODEX_ENTERPRISE.brand)} (${escapeHtmlText(CODEX_ENTERPRISE.legalName)}, ${escapeHtmlText(CODEX_ENTERPRISE.udyamNumber)})</li>
        </ul>
        <p>Need verification assistance? Email <a href="mailto:${escapeHtmlAttr(CODEX_ENTERPRISE.email)}">${escapeHtmlText(CODEX_ENTERPRISE.email)}</a> or visit <a href="/contact">Contact Us</a>.</p>
      </section>`;
  } else if (pageKey === 'contact') {
    specificSection = `
      <section>
        <h2>Official Contact Information</h2>
        <ul>
          <li><strong>Business Email</strong>: <a href="mailto:${escapeHtmlAttr(CODEX_ENTERPRISE.email)}">${escapeHtmlText(CODEX_ENTERPRISE.email)}</a></li>
          <li><strong>Phone</strong>: ${escapeHtmlText(CODEX_ENTERPRISE.phone)}</li>
          <li><strong>Registered Address</strong>: ${escapeHtmlText(CODEX_ENTERPRISE.address)}</li>
          <li><strong>Enterprise</strong>: ${escapeHtmlText(CODEX_ENTERPRISE.legalName)} (${escapeHtmlText(CODEX_ENTERPRISE.udyamNumber)})</li>
          <li><strong>Verified LinkedIn</strong>: <a href="${escapeHtmlAttr(CODEX_ENTERPRISE.linkedinUrl)}">${escapeHtmlText(CODEX_ENTERPRISE.linkedinUrl)}</a></li>
        </ul>
        <p>Reach out for web development, custom software, AI integration, IT training partnerships, student support, or project consultations.</p>
      </section>`;
  } else if (pageKey === 'privacy-policy') {
    specificSection = `
      <section>
        <h2>Effective Date: December 28, 2026 — ${escapeHtmlText(CODEX_ENTERPRISE.brand)} (${escapeHtmlText(CODEX_ENTERPRISE.legalName)}, ${escapeHtmlText(CODEX_ENTERPRISE.udyamNumber)})</h2>
        <p>This Privacy Policy outlines how we collect, use, protect, and respect personal information across our website, virtual internships, training programs, business consultations, and public credential verification portals.</p>
        <h3>1. Purpose &amp; Scope</h3>
        <p>Applies to website visitors, internship applicants and learners, business consultation inquiries, support requests, and users verifying official certificates or team identification records on ${escapeHtmlText(CODEX_ENTERPRISE.officialUrl)}.</p>
        <h3>2. Information You Share With Us</h3>
        <p>Registration details (full name, email address, mobile number, college or institution, academic qualification, chosen internship domain, and optional LinkedIn or GitHub links), program deliverables (project links, onboarding confirmations, workshop registrations, and name-correction requests), business or support inquiries, and verification ID lookups.</p>
        <h3>3. How We Use Your Information</h3>
        <p>To administer internship enrollment and onboarding, review milestones, issue QR-verifiable certificates, respond to inquiries and support requests, protect platform integrity, and meet legal and accounting obligations. We never sell, rent, or trade personal data to advertisers or data brokers.</p>
        <h3>4. Account Access &amp; Data Protection Standards</h3>
        <p>We apply layered administrative, organizational, and technical safeguards including encrypted data transmission, protected identity verification with time-bound active sessions, and role-based internal access restricted strictly to authorized personnel.</p>
        <h3>5. Essential Browser Storage &amp; Preferences</h3>
        <p>We use minimal, strictly functional browser storage solely for active session continuity and interface preferences. No intrusive advertising cookies or third-party behavioral tracking pixels are used.</p>
        <h3>6. Payments &amp; Financial Confidentiality</h3>
        <p>Optional certificate processing fees (₹${CODEX_ENTERPRISE.defaultCertificateFeeInr} INR) are processed directly through Razorpay. We never collect or store card numbers, CVVs, UPI PINs, or net-banking passwords—only essential order and payment reference confirmations for receipts and reconciliation.</p>
        <h3>7. Public Credential &amp; Identity Verification</h3>
        <p>Our <a href="/verify-certificate">certificate verification portal</a> confirms recipient name, institution, internship track, dates, and issuance status without exposing private contact details. Official <a href="/team">team ID verification</a> confirms representative name, designation, employee ID, and active or inactive status without exposing private contact details or personal face photographs.</p>
        <h3>8. Trusted Service Providers &amp; Legal Disclosures</h3>
        <p>Information is shared strictly with essential operational partners (cloud hosting, managed data storage, email delivery, and Razorpay) under appropriate confidentiality expectations, or when required by applicable law.</p>
        <h3>9. Data Retention &amp; Record Stewardship</h3>
        <p>Active profiles are retained during participation and follow-up support; issued certificate verification records are preserved so credentials remain verifiable over time; financial references follow statutory accounting requirements.</p>
        <h3>10. Your Privacy Rights &amp; Choices</h3>
        <p>Aligned with responsible digital data governance principles in India (including the Digital Personal Data Protection framework), you may request access, factual correction, communication opt-outs, or eligible record erasure subject to legal and credential-integrity requirements.</p>
        <h3>11. Student &amp; Minor Privacy</h3>
        <p>Our programs are designed for college students, graduates, professionals, and organizational clients. We do not knowingly collect personal information from individuals under 18 without parental or guardian consent.</p>
        <h3>12. Policy Updates &amp; Grievance Contact</h3>
        <p>For privacy inquiries, corrections, or requests, email <a href="mailto:${escapeHtmlAttr(CODEX_ENTERPRISE.email)}">${escapeHtmlText(CODEX_ENTERPRISE.email)}</a>, call ${escapeHtmlText(CODEX_ENTERPRISE.phone)}, or write to ${escapeHtmlText(CODEX_ENTERPRISE.address)}. We aim to respond within 5–7 business days.</p>
        <p><a href="/terms">Terms &amp; Conditions</a> · <a href="/verify-certificate">Verify Certificate</a> · <a href="/contact">Contact Us</a></p>
      </section>`;
  } else if (pageKey === 'terms') {
    specificSection = `
      <section>
        <h2>Effective Date: December 2026 — ${escapeHtmlText(CODEX_ENTERPRISE.brand)} (${escapeHtmlText(CODEX_ENTERPRISE.legalName)})</h2>
        <h3>1. Technology Services &amp; Consultations</h3>
        <p>Project scopes, timelines, deliverables, and commercial terms for web development, mobile applications, custom software, UI/UX design, AI integration, automation, digital solutions, and technical consulting are agreed in writing prior to project kickoff.</p>
        <h3>2. Virtual Internship Participation</h3>
        <p>Registration, Offer Letter generation, curriculum access, and task submissions across our 30-day online virtual internship tracks are 100% free with no upfront payment. Students are expected to submit authentic links representing their own completed modules.</p>
        <h3>3. Optional Certificate Processing &amp; Verification</h3>
        <p>Upon approval of all 5 required modules, eligible students may optionally complete the ₹${CODEX_ENTERPRISE.defaultCertificateFeeInr} certificate processing fee via Razorpay to unlock their downloadable A4 QR-verifiable completion certificate strictly after server-side cryptographic verification.</p>
        <h3>4. Refund &amp; Cancellation Policy</h3>
        <p>Internship registration is free with no cancellation penalty. Optional certificate processing fees are generally non-refundable once the verified digital certificate is issued; verified duplicate charges or failed debits are reconciled or refunded via <a href="mailto:${escapeHtmlAttr(CODEX_ENTERPRISE.email)}">${escapeHtmlText(CODEX_ENTERPRISE.email)}</a>.</p>
        <h3>5. Intellectual Property &amp; Acceptable Use</h3>
        <p>Website trademarks, curriculum structures, PDF templates, and official verification seals belong to ${escapeHtmlText(CODEX_ENTERPRISE.brand)}. Automated scraping, credential falsification, or attempts to bypass API/Firestore security controls are prohibited.</p>
        <h3>6. Governing Jurisdiction &amp; Contact</h3>
        <p>These terms are governed by applicable Indian law with business headquarters in Kanchipuram, Tamil Nadu, India. Questions may be directed to <a href="mailto:${escapeHtmlAttr(CODEX_ENTERPRISE.email)}">${escapeHtmlText(CODEX_ENTERPRISE.email)}</a>.</p>
        <p><a href="/privacy-policy">Privacy Policy</a> · <a href="/internships">Virtual Internships</a> · <a href="/verify-certificate">Verify Certificate</a> · <a href="/contact">Contact Us</a></p>
      </section>`;
  } else if (pageKey === 'not-found') {
    specificSection = `
      <section>
        <h2>Page Not Found</h2>
        <p>The URL you requested does not exist on ${escapeHtmlText(CODEX_ENTERPRISE.brand)}. Use the links below to continue exploring.</p>
        <p><a href="/">Home</a> · <a href="/services">Services</a> · <a href="/internships">Internships (${INTERNSHIP_TRACKS.length} Tracks)</a> · <a href="/verify-certificate">Verify Certificate</a> · <a href="/contact">Contact Us</a></p>
      </section>`;
  } else {
    const serviceLinkMap: Record<string, string> = {
      'Web Development': '/services/web-development',
      'Mobile Application Development': '/services/mobile-app-development',
      'Software Development': '/services/software-development',
      'AI Integration': '/services/ai-automation',
      Automation: '/services/ai-automation',
    };
    specificSection = `
      <section>
        <h2>Build Skills. Gain Experience. Shape Your Future.</h2>
        <p>Practical internships, industry-focused training and innovative technology solutions for students and businesses. Registered Enterprise: ${escapeHtmlText(CODEX_ENTERPRISE.legalName)} (${escapeHtmlText(CODEX_ENTERPRISE.udyamNumber)}), founded by ${escapeHtmlText(CODEX_ENTERPRISE.signatory)}.</p>
        <h2>Three Core Business Divisions</h2>
        <ul>${BUSINESS_DIVISIONS.map((d) => `<li><strong>${escapeHtmlText(d.name)}</strong>: ${escapeHtmlText(d.summary)}</li>`).join('')}</ul>
        <h2>8 Core Services</h2>
        <ul>${SERVICE_OFFERINGS.slice(0, 8).map((s) => {
          const href = serviceLinkMap[s.title];
          const label = href
            ? `<a href="${href}">${escapeHtmlText(s.title)}</a>`
            : `<strong>${escapeHtmlText(s.title)}</strong>`;
          return `<li>${label}: ${escapeHtmlText(s.description)}</li>`;
        }).join('')}</ul>
        <p>Explore Legal &amp; Policies: <a href="/privacy-policy">Privacy Policy</a> · <a href="/terms">Terms &amp; Conditions</a></p>
        <h2>All ${INTERNSHIP_TRACKS.length} Virtual Internship Tracks</h2>
        <ul>${INTERNSHIP_TRACKS.map((t) => `<li><a href="${t.path}">${escapeHtmlText(t.domain)}</a></li>`).join('')}</ul>
        <p><a href="/internships">Browse All ${INTERNSHIP_TRACKS.length} Tracks</a></p>
        <h2>Frequently Asked Questions</h2>
        ${PUBLIC_FAQ_ITEMS.slice(0, 4).map((item) => `<h3>${escapeHtmlText(item.question)}</h3><p>${escapeHtmlText(item.answer)}</p>`).join('')}
      </section>`;
  }

  return `<main style="max-width:860px;margin:32px auto;padding:0 20px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#0D1326;">
  <header>
    <p style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#9A144A;font-weight:700;">${escapeHtmlText(CODEX_ENTERPRISE.brand)} · ${escapeHtmlText(CODEX_ENTERPRISE.tagline)}</p>
    <nav aria-label="Primary navigation">${navLinks}</nav>
  </header>
  <h1>${escapeHtmlText(meta.title)}</h1>
  <p>${escapeHtmlText(meta.description)}</p>
  ${specificSection}
  <footer style="margin-top:32px;padding-top:16px;border-top:1px solid #E2E8F0;font-size:13px;color:#475569;">
    <p>Service Guides: <a href="/services/web-development">Web Development</a> · <a href="/services/software-development">Software Development</a> · <a href="/services/mobile-app-development">Mobile App Development</a> · <a href="/services/ai-automation">AI &amp; Automation</a></p>
    <p>Founder &amp; CEO: Tharun G · Email: ${escapeHtmlText(CODEX_ENTERPRISE.email)} · Phone: ${escapeHtmlText(CODEX_ENTERPRISE.phone)} · LinkedIn: <a href="${escapeHtmlAttr(CODEX_ENTERPRISE.linkedinUrl)}">${escapeHtmlText(CODEX_ENTERPRISE.linkedinUrl)}</a></p>
    <p><a href="/privacy-policy">Privacy Policy</a> · <a href="/terms">Terms &amp; Conditions</a></p>
  </footer>
</main>`;
}

export function injectPageSeoIntoHtml(
  html: string,
  pageKey: PublicPageKey,
  trackSlug?: string
): string {
  const meta = getPageSeoMeta(pageKey, trackSlug);
  const safeTitle = escapeHtmlAttr(meta.title);
  const safeDesc = escapeHtmlAttr(meta.description);
  const safeCanonical = escapeHtmlAttr(meta.canonicalUrl);
  const safeRobots = escapeHtmlAttr(meta.robots);
  const safeOgImage = escapeHtmlAttr(OG_IMAGE_URL);
  const jsonLd = serializeJsonLdSafe(buildStructuredDataGraph(pageKey, trackSlug));
  const crawlerSnapshot = buildCrawlerHtmlSnapshot(pageKey, trackSlug);

  let out = html;
  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  out = out.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${safeDesc}" />`
  );
  out = out.replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="${safeRobots}" />`
  );
  out = out.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${safeCanonical}" />`
  );
  out = out.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${safeCanonical}" />`
  );
  out = out.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  out = out.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  out = out.replace(
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" content="${safeOgImage}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image" content="${safeOgImage}" />`
  );
  out = out.replace(
    /<script\s+id="codex-structured-data"\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script id="codex-structured-data" type="application/ld+json">${jsonLd}</script>`
  );
  // Keep <div id="root"></div> empty so visitors NEVER see unstyled raw SEO text
  // before React mounts, on slow mobile networks, or if the loader failsafe fires.
  // Inject route-specific fallback HTML inside <noscript> while preserving all
  // <title>, <meta>, canonical, Open Graph, Twitter, and JSON-LD tags in <head>.
  if (/<noscript>\s*<main[\s\S]*?<\/main>\s*<\/noscript>/i.test(out)) {
    out = out.replace(
      /<noscript>\s*<main[\s\S]*?<\/main>\s*<\/noscript>/i,
      () => `<noscript>${crawlerSnapshot}</noscript>`
    );
  }

  return out;
}

const STATIC_NON_HTML_EXT_RE =
  /\.(?:js|mjs|cjs|css|map|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|eot|pdf|json|txt|xml|webmanifest)$/i;

export function isStaticNonHtmlAssetPath(pathname: string): boolean {
  if (pathname === '/verify.html' || pathname === '/admin.html' || pathname === '/index.html') {
    return false;
  }
  return STATIC_NON_HTML_EXT_RE.test(pathname);
}
