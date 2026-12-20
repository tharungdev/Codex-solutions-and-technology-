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
  'Disallow: /login',
  'Disallow: /register',
  'Disallow: /payment',
  'Disallow: /payments',
  'Disallow: /checkout',
  'Disallow: /account',
].join('\n');

export function buildRobotsTxt(): string {
  return `# robots.txt for Codex Solutions and Technologies
# Official Website: ${SITE_ORIGIN}
#
# Search Discovery vs. AI Training Preferences:
# - Legitimate search crawlers (Googlebot, Bingbot, OAI-SearchBot, PerplexityBot, Claude-SearchBot)
#   are explicitly permitted to crawl all public informational pages and static rendering assets.
# - Private admin, student portal, authentication, and /api/* routes remain disallowed.
# - Bulk model training crawlers (GPTBot, ClaudeBot, CCBot, Google-Extended, anthropic-ai) are disallowed
#   separately per https://developers.openai.com/api/docs/bots and company content-use preferences.

User-agent: Googlebot
Allow: /
Allow: /assets/
${PRIVATE_DISALLOW_LINES}

User-agent: Bingbot
Allow: /
Allow: /assets/
${PRIVATE_DISALLOW_LINES}

User-agent: OAI-SearchBot
Allow: /
Allow: /assets/
${PRIVATE_DISALLOW_LINES}

User-agent: PerplexityBot
Allow: /
Allow: /assets/
${PRIVATE_DISALLOW_LINES}

User-agent: Claude-SearchBot
Allow: /
Allow: /assets/
${PRIVATE_DISALLOW_LINES}

# Bulk AI model training crawlers (kept separate from AI search discovery bots above)
User-agent: GPTBot
Disallow: /

User-agent: ClaudeBot
Disallow: /

User-agent: anthropic-ai
Disallow: /

User-agent: CCBot
Disallow: /

User-agent: Google-Extended
Disallow: /

User-agent: *
Allow: /
Allow: /assets/
${PRIVATE_DISALLOW_LINES}

Sitemap: ${SITE_ORIGIN}/sitemap.xml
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
- [Privacy Policy](${SITE_ORIGIN}/privacy-policy): Factual policy on student registration data, Firestore rules, and Razorpay verification records.
- [Terms & Conditions](${SITE_ORIGIN}/terms): Service, internship participation, and credential verification terms.

## ${INTERNSHIP_TRACKS.length} Virtual Internship Tracks

${INTERNSHIP_TRACKS.map((t) => `- [${t.domain}](${SITE_ORIGIN}${t.path}): ${t.metaDescription}`).join('\n')}

## Discovery Resources

- [XML Sitemap](${SITE_ORIGIN}/sitemap.xml)
- [Robots Policy](${SITE_ORIGIN}/robots.txt)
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
    specificSection = `
      <section>
        <h2>${escapeHtmlText(matchedService.headline)}</h2>
        <p>${escapeHtmlText(matchedService.summary)}</p>
        <h3>Engineering Scope</h3>
        <ul>${matchedService.scope.map((s) => `<li>${escapeHtmlText(s)}</li>`).join('')}</ul>
        <h3>Core Deliverables</h3>
        <ul>${matchedService.deliverables.map((d) => `<li>${escapeHtmlText(d)}</li>`).join('')}</ul>
        <p><a href="/services">View All 8 Services</a> · <a href="/contact">Request Consultation</a></p>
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
        <h3>Training Tracks &amp; Skill Paths</h3>
        <ul>
          <li><a href="/internships/full-stack-web-development">Full Stack Web Development</a> — HTML, CSS, React, Node.js, Express, REST APIs</li>
          <li><a href="/internships/python">Python Programming</a> — CLI utilities, OOP, exceptions, database CRUD</li>
          <li><a href="/internships/java">Java Development</a> — OOP, Collections, JDBC, modular software design</li>
          <li><a href="/internships/data-science">Data Science</a> &amp; <a href="/internships/artificial-intelligence">AI &amp; Machine Learning</a> — EDA, SQL, ML modeling</li>
          <li><a href="/internships/ui-ux-design">UI/UX Design</a> — User research, wireframes, Figma prototyping</li>
          <li><a href="/internships/cyber-security">Cybersecurity &amp; Ethical Hacking</a> — Threat modeling, OWASP Top 10 labs</li>
        </ul>
        <p><a href="/internships">Explore All ${INTERNSHIP_TRACKS.length} Tracks</a> · <a href="/contact">Inquire About Institutional Training</a></p>
      </section>`;
  } else if (pageKey === 'projects') {
    specificSection = `
      <section>
        <h2>Production Systems &amp; Digital Solutions Built</h2>
        <p>Verifiable engineering systems architected and deployed by Codex Solutions and Technologies for real operational workflows:</p>
        <ul>
          <li><strong>Student Internship Portal</strong> — Passwordless session-authenticated workspace for registration, Offer Letter downloads, 5-module submissions, and progress tracking.</li>
          <li><strong>QR-Verifiable Certificate Registry</strong> — Unique Certificate ID issuance with automated A4 landscape PDF generation and instant public online verification.</li>
          <li><strong>Cloudflare Workers &amp; Firestore Architecture</strong> — Same-origin edge APIs, role-based access control, HMAC-SHA256 payment verification, and automated audit logging.</li>
          <li><strong>Admin Operations &amp; Inquiry Management Dashboard</strong> — Review queues, consultation tracking, certificate name correction audits, and system configuration controls.</li>
        </ul>
        <p><a href="/services">Explore Our 8 Services</a> · <a href="/verify-certificate">Verify a Certificate</a> · <a href="/contact">Discuss Your Project</a></p>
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
        <h2>Privacy Policy Summary</h2>
        <p>Codex Solutions and Technologies (${escapeHtmlText(CODEX_ENTERPRISE.legalName)}) collects only the information needed to deliver internship workspaces, process inquiries, verify Razorpay certificate payments, and operate public certificate verification.</p>
        <ul>
          <li>Student registration details, module links, and support tickets are protected by server-signed sessions and Firestore security rules.</li>
          <li>Payment processing uses Razorpay; we never store raw card or UPI credentials.</li>
          <li>Public certificate verification displays only credential verification metadata for issued Certificate IDs.</li>
          <li>For data requests or corrections, email <a href="mailto:${escapeHtmlAttr(CODEX_ENTERPRISE.email)}">${escapeHtmlText(CODEX_ENTERPRISE.email)}</a>.</li>
        </ul>
      </section>`;
  } else if (pageKey === 'terms') {
    specificSection = `
      <section>
        <h2>Terms &amp; Conditions Summary</h2>
        <ul>
          <li><strong>Free Internship Participation</strong>: Registration, Offer Letter PDF, module access, and submissions are free of charge.</li>
          <li><strong>Optional Certificate Fee</strong>: Upon approval of all 5 modules, students may optionally pay the ₹${CODEX_ENTERPRISE.defaultCertificateFeeInr} processing fee via Razorpay for the QR-verifiable A4 Completion Certificate.</li>
          <li><strong>Refund &amp; Cancellation Policy</strong>: Duplicate payments or technical issuance failures are reviewed and resolved promptly via <a href="mailto:${escapeHtmlAttr(CODEX_ENTERPRISE.email)}">${escapeHtmlText(CODEX_ENTERPRISE.email)}</a>.</li>
          <li><strong>Credential Integrity</strong>: Certificates may only be issued after genuine module approval; tampering or misrepresentation invalidates verification.</li>
        </ul>
      </section>`;
  } else if (pageKey === 'not-found') {
    specificSection = `
      <section>
        <h2>Page Not Found</h2>
        <p>The URL you requested does not exist on ${escapeHtmlText(CODEX_ENTERPRISE.brand)}. Use the links below to continue exploring.</p>
        <p><a href="/">Home</a> · <a href="/services">Services</a> · <a href="/internships">Internships (${INTERNSHIP_TRACKS.length} Tracks)</a> · <a href="/verify-certificate">Verify Certificate</a> · <a href="/contact">Contact Us</a></p>
      </section>`;
  } else {
    specificSection = `
      <section>
        <h2>Build Skills. Gain Experience. Shape Your Future.</h2>
        <p>Practical internships, industry-focused training and innovative technology solutions for students and businesses. Registered Enterprise: ${escapeHtmlText(CODEX_ENTERPRISE.legalName)} (${escapeHtmlText(CODEX_ENTERPRISE.udyamNumber)}), founded by ${escapeHtmlText(CODEX_ENTERPRISE.signatory)}.</p>
        <h2>Three Core Business Divisions</h2>
        <ul>${BUSINESS_DIVISIONS.map((d) => `<li><strong>${escapeHtmlText(d.name)}</strong>: ${escapeHtmlText(d.summary)}</li>`).join('')}</ul>
        <h2>8 Core Services</h2>
        <ul>${SERVICE_OFFERINGS.slice(0, 8).map((s) => `<li><strong>${escapeHtmlText(s.title)}</strong>: ${escapeHtmlText(s.description)}</li>`).join('')}</ul>
        <h2>Featured Virtual Internship Tracks (${INTERNSHIP_TRACKS.length} Total)</h2>
        <p><a href="/internships/python">Python Programming</a> · <a href="/internships/java">Java Development</a> · <a href="/internships/web-development">Web Development</a> · <a href="/internships/data-science">Data Science</a> · <a href="/internships/artificial-intelligence">AI &amp; Machine Learning</a> · <a href="/internships/cyber-security">Cybersecurity</a> · <a href="/internships/ui-ux-design">UI/UX Design</a> · <a href="/internships">Browse All ${INTERNSHIP_TRACKS.length} Tracks</a></p>
        <h2>Frequently Asked Questions</h2>
        ${PUBLIC_FAQ_ITEMS.slice(0, 4).map((item) => `<h3>${escapeHtmlText(item.question)}</h3><p>${escapeHtmlText(item.answer)}</p>`).join('')}
      </section>`;
  }

  return `<main style="max-width:860px;margin:32px auto;padding:0 20px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#0D1326;">
  <header>
    <p style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#0F4C81;font-weight:700;">${escapeHtmlText(CODEX_ENTERPRISE.brand)} · ${escapeHtmlText(CODEX_ENTERPRISE.tagline)}</p>
    <nav aria-label="Primary navigation">${navLinks}</nav>
  </header>
  <h1>${escapeHtmlText(meta.title)}</h1>
  <p>${escapeHtmlText(meta.description)}</p>
  ${specificSection}
  <footer style="margin-top:32px;padding-top:16px;border-top:1px solid #DCE7F2;font-size:13px;color:#475569;">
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
  out = out.replace(
    /<div\s+id="root">\s*<\/div>/i,
    `<div id="root">${crawlerSnapshot}</div>`
  );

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
