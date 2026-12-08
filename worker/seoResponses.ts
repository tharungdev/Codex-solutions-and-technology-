import { CODEX_ENTERPRISE } from '../src/data/curriculum';
import {
  buildStructuredDataGraph,
  LAST_MOD_DATE,
  OG_IMAGE_URL,
  PUBLIC_PAGE_META,
  serializeJsonLdSafe,
  SITE_ORIGIN,
  type PublicPageKey,
} from '../src/seo';

const SITEMAP_PATHS: Array<{
  path: string;
  changefreq: string;
  priority: string;
}> = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/services', changefreq: 'monthly', priority: '0.9' },
  { path: '/internships', changefreq: 'weekly', priority: '0.9' },
  { path: '/about', changefreq: 'monthly', priority: '0.8' },
  { path: '/verify-certificate', changefreq: 'weekly', priority: '0.8' },
  { path: '/faq', changefreq: 'monthly', priority: '0.7' },
  { path: '/contact', changefreq: 'monthly', priority: '0.7' },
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

export function buildRobotsTxt(): string {
  return `# robots.txt for Codex Solutions and Technologies
# Official Website: ${SITE_ORIGIN}
#
# Standard search crawling rules:
# - Public informational pages, services, internships, FAQ, contact, and certificate verification are open to crawling.
# - Private admin, student portal, authentication, and backend API routes are excluded from crawling.
# - Static CSS, JavaScript, fonts, and public image assets remain accessible for proper page rendering.

User-agent: *
Allow: /
Disallow: /admin
Disallow: /admin.html
Disallow: /api/
Disallow: /portal
Disallow: /dashboard
Disallow: /student-portal
Disallow: /login
Disallow: /register

Sitemap: ${SITE_ORIGIN}/sitemap.xml
`;
}

export function buildLlmsTxt(): string {
  return `# Codex Solutions and Technologies

> Official website of Codex Solutions and Technologies (Registered Enterprise: Codex Skills & Technologies), founded by Tharun G in Kanchipuram, Tamil Nadu, India. Provides software engineering services (website development, web applications, mobile app development, custom software, CRM solutions, UI/UX design, cloud & database engineering, and digital marketing/SEO) alongside structured 30-day online virtual internship programs with QR-verifiable completion certificates.

## Company Overview

- **Brand Name**: Codex Solutions and Technologies
- **Legal Enterprise Name**: Codex Skills & Technologies
- **Founder & CEO**: Tharun G
- **Official Website**: ${SITE_ORIGIN}
- **MSME / Udyam Registration**: ${CODEX_ENTERPRISE.udyamNumber} (Micro Enterprise, Services)
- **Location**: No. 65, Gandhi Street, Kanchipuram, Tamil Nadu - 600096, India
- **Email**: ${CODEX_ENTERPRISE.email}
- **Phone**: ${CODEX_ENTERPRISE.phone}
- **LinkedIn**: ${CODEX_ENTERPRISE.linkedinUrl}

## Public Pages

- [Home](${SITE_ORIGIN}/): Overview of Codex Solutions and Technologies, software services, virtual internship tracks, certificate verification, FAQ, and consultation contact.
- [Services](${SITE_ORIGIN}/services): Website development, web applications, mobile app development, custom software, CRM solutions, UI/UX design, cloud & database engineering, and technical SEO services.
- [Virtual Internships](${SITE_ORIGIN}/internships): 30-day (1-Month) online project-based virtual internship tracks across Full Stack Web Development, Web Development, Python Programming, Java Development, UI/UX Design, AI & Machine Learning, Data Science, and Digital Marketing. Free registration and participation; optional INR 100 certificate processing fee upon completing all 5 approved modules.
- [About Us](${SITE_ORIGIN}/about): Organization background, leadership (Tharun G, Founder & CEO), MSME/Udyam enterprise details, and delivery principles.
- [Verify Certificate](${SITE_ORIGIN}/verify-certificate): Public credential registry to verify Codex Solutions and Technologies internship completion certificates by Certificate ID or QR code.
- [Frequently Asked Questions](${SITE_ORIGIN}/faq): Factual answers regarding internship eligibility, duration, curriculum modules, free registration, optional certificate processing fee, verification, and software development services.
- [Contact](${SITE_ORIGIN}/contact): Direct business email, phone number, Kanchipuram address, verified LinkedIn profile, and project consultation inquiry form.

## Machine-Readable Discovery

- [XML Sitemap](${SITE_ORIGIN}/sitemap.xml)
- [Robots Policy](${SITE_ORIGIN}/robots.txt)
`;
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function injectPageSeoIntoHtml(
  html: string,
  pageKey: PublicPageKey
): string {
  const meta = PUBLIC_PAGE_META[pageKey];
  const safeTitle = escapeHtmlAttr(meta.title);
  const safeDesc = escapeHtmlAttr(meta.description);
  const safeCanonical = escapeHtmlAttr(meta.canonicalUrl);
  const safeRobots = escapeHtmlAttr(meta.robots);
  const safeOgImage = escapeHtmlAttr(OG_IMAGE_URL);
  const jsonLd = serializeJsonLdSafe(buildStructuredDataGraph(pageKey));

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
