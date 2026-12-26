import {
  CODEX_ENTERPRISE,
  SERVICE_DETAIL_PAGES,
  SERVICE_OFFERINGS,
} from './data/curriculum';
import {
  getInternshipTrackBySlug,
  getInternshipTrackFaqs,
  INTERNSHIP_TRACKS,
} from './data/internshipTracks';

export const SITE_ORIGIN = CODEX_ENTERPRISE.officialUrl;
export const LOGO_URL = `${SITE_ORIGIN}/codex-logo.svg`;
export const OG_IMAGE_URL = `${SITE_ORIGIN}/og-image.jpg`;
export const LAST_MOD_DATE = '2026-12-23';

export const VERIFIED_SOCIAL_LINKS: readonly string[] = [
  CODEX_ENTERPRISE.linkedinUrl,
];

export type PublicPageKey =
  | 'home'
  | 'company-profile'
  | 'services'
  | 'service-web'
  | 'service-software'
  | 'service-mobile'
  | 'service-ai-automation'
  | 'internships'
  | 'internship-detail'
  | 'training'
  | 'projects'
  | 'about'
  | 'verify'
  | 'team-verify'
  | 'faq'
  | 'contact'
  | 'privacy-policy'
  | 'terms'
  | 'not-found';

export interface FaqItem {
  question: string;
  answer: string;
  category: 'Company' | 'Internships' | 'Certificates' | 'Services';
}

export const PUBLIC_FAQ_ITEMS: FaqItem[] = [
  {
    category: 'Company',
    question: 'What is Codex Solutions and Technologies?',
    answer:
      'Codex Solutions and Technologies (registered enterprise: Codex Skills & Technologies, MSME/Udyam registration UDYAM-TN-08-0155390), founded by Tharun G in Kanchipuram, Tamil Nadu, India, provides technology services, IT training and structured 30-day online virtual internships, and custom digital solutions under the tagline Technology • Innovation • Skills.',
  },
  {
    category: 'Company',
    question: 'What is the official website of Codex Solutions and Technologies?',
    answer:
      'The official website of Codex Solutions and Technologies (Codex Skills and Technologies) is https://codexskillsandtechnologies.in. All company pages, IT training programs, internship registrations, student portal logins, and certificate verifications are served through this official domain.',
  },
  {
    category: 'Internships',
    question: 'Is internship registration at Codex Solutions and Technologies free?',
    answer:
      'Yes. Internship registration, access to your official Offer Letter PDF, task curriculum modules, and project link submissions are 100% free with no upfront fee.',
  },
  {
    category: 'Internships',
    question: 'Which internship domains and IT training tracks are available?',
    answer:
      'We offer practical, project-based learning and 30-day (1-Month) online virtual internship tracks across Full Stack Web Development, Web Development, Python Programming, Java Development, UI/UX Design, AI & Machine Learning, Data Science, and Digital Marketing.',
  },
  {
    category: 'Internships',
    question: 'How long is the virtual internship and how many tasks are required?',
    answer:
      'Each virtual internship runs for 30 days (1 Month) and consists of 5 modules: 1 onboarding prerequisite (downloading your Offer Letter and sharing your onboarding link) followed by 4 weekly hands-on project modules.',
  },
  {
    category: 'Certificates',
    question: 'How does the optional completion certificate and processing fee work?',
    answer:
      'Once all 5 internship modules are submitted and approved in your Student Portal, you can optionally pay the ₹100 certificate processing fee securely via Razorpay to unlock and download your QR-verifiable A4 landscape Completion Certificate PDF.',
  },
  {
    category: 'Certificates',
    question: 'How can employers or colleges verify a Codex internship certificate?',
    answer:
      'Anyone can verify a Codex Solutions and Technologies certificate online at https://codexskillsandtechnologies.in/verify-certificate by entering the unique Certificate ID (for example, CODEX-INT-2026-00001) or scanning the QR code printed on the certificate.',
  },
  {
    category: 'Services',
    question: 'What software, AI integration, and technology services do you provide?',
    answer:
      'We deliver Web Development, Mobile Application Development, Software Development, UI/UX Design, AI Integration, Business Process Automation, Digital Solutions, and Technical Consulting tailored for startups, educational institutions, and growing enterprises.',
  },
  {
    category: 'Internships',
    question: 'How do students sign in to the Student Portal?',
    answer:
      'Students sign in passwordlessly through the Student Portal using their registered email address and mobile number. Sessions are protected using server-signed HMAC-SHA256 authentication tokens.',
  },
  {
    category: 'Services',
    question: 'How can businesses or students contact Codex Solutions and Technologies?',
    answer:
      'You can reach Codex Solutions and Technologies by email at info@codexskillsandtechnologies.in, by phone at +91 97900 32690, via the Contact page at https://codexskillsandtechnologies.in/contact, or through our official LinkedIn profile.',
  },
];

export interface PageSeoMeta {
  key: PublicPageKey;
  path: string;
  canonicalUrl: string;
  title: string;
  description: string;
  robots: string;
  ogType: 'website';
  breadcrumbName: string;
}

export const PUBLIC_PAGE_META: Record<PublicPageKey, PageSeoMeta> = {
  home: {
    key: 'home',
    path: '/',
    canonicalUrl: `${SITE_ORIGIN}/`,
    title: 'Codex Solutions and Technologies | IT Services & Internships',
    description:
      'Explore Codex Solutions and Technologies for IT services, virtual internships, software development, practical training and industry-focused student projects in India.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    ogType: 'website',
    breadcrumbName: 'Home',
  },
  'company-profile': {
    key: 'company-profile',
    path: '/company-profile',
    canonicalUrl: `${SITE_ORIGIN}/company-profile`,
    title: 'Company Profile | Codex Solutions and Technologies',
    description:
      'Official company profile of Codex Solutions and Technologies (Codex Skills & Technologies), founded by Tharun G. Divisions, services, training, and verified contact.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    ogType: 'website',
    breadcrumbName: 'Company Profile',
  },
  services: {
    key: 'services',
    path: '/services',
    canonicalUrl: `${SITE_ORIGIN}/services`,
    title: 'Software Development & IT Services | Codex Solutions and Technologies',
    description:
      'Software development services, web development company solutions, mobile apps, UI/UX, AI integration, and technical consulting for startups and businesses in India.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    ogType: 'website',
    breadcrumbName: 'Services',
  },
  'service-web': {
    key: 'service-web',
    path: '/services/web-development',
    canonicalUrl: `${SITE_ORIGIN}/services/web-development`,
    title: 'Web Development Services | Codex Solutions',
    description:
      'Responsive business websites, full-stack React portals, technical SEO, and fast Cloudflare edge hosting built by Codex Solutions and Technologies.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    ogType: 'website',
    breadcrumbName: 'Web Development',
  },
  'service-software': {
    key: 'service-software',
    path: '/services/software-development',
    canonicalUrl: `${SITE_ORIGIN}/services/software-development`,
    title: 'Custom Software Development | Codex Solutions',
    description:
      'Tailored business software, CRM consoles, student portals, A4 PDF systems, and Cloud Firestore architectures built for operational clarity.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    ogType: 'website',
    breadcrumbName: 'Software Development',
  },
  'service-mobile': {
    key: 'service-mobile',
    path: '/services/mobile-app-development',
    canonicalUrl: `${SITE_ORIGIN}/services/mobile-app-development`,
    title: 'Mobile App Development | Codex Solutions',
    description:
      'Mobile-first web and cross-platform apps with touch-friendly UI, fast asset loading, and secure cloud API sync for students and businesses.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    ogType: 'website',
    breadcrumbName: 'Mobile App Development',
  },
  'service-ai-automation': {
    key: 'service-ai-automation',
    path: '/services/ai-automation',
    canonicalUrl: `${SITE_ORIGIN}/services/ai-automation`,
    title: 'AI Integration & Automation | Codex Solutions',
    description:
      'Server-proxied AI API integrations, automated onboarding and PDF pipelines, and reliable webhook workflows built by Codex Solutions.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    ogType: 'website',
    breadcrumbName: 'AI & Automation',
  },
  internships: {
    key: 'internships',
    path: '/internships',
    canonicalUrl: `${SITE_ORIGIN}/internships`,
    title: 'Online Virtual Internships in India | Codex Solutions and Technologies',
    description:
      'Explore 28 free-to-register 30-day online virtual internships in Python, Java, Web Development, Data Science, AI/ML, Cybersecurity, UI/UX, and core engineering tracks.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    ogType: 'website',
    breadcrumbName: 'Internships',
  },
  'internship-detail': {
    key: 'internship-detail',
    path: '/internships',
    canonicalUrl: `${SITE_ORIGIN}/internships`,
    title: 'Virtual Internship Track | Codex Solutions and Technologies',
    description:
      'Explore our structured 30-day online virtual internship tracks with 5 guided modules, Offer Letter PDF, and optional QR-verifiable completion certificate.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    ogType: 'website',
    breadcrumbName: 'Internship Track',
  },
  training: {
    key: 'training',
    path: '/training',
    canonicalUrl: `${SITE_ORIGIN}/training`,
    title: 'IT Training & Student Projects | Codex Solutions',
    description:
      'Hands-on, project-based IT training across web development, Python, Java, data science, AI/ML, and UI/UX design for students in Tamil Nadu and India.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    ogType: 'website',
    breadcrumbName: 'Training',
  },
  projects: {
    key: 'projects',
    path: '/projects',
    canonicalUrl: `${SITE_ORIGIN}/projects`,
    title: 'Engineering Projects Showcase | Codex Solutions',
    description:
      'Inspect live production systems built by Codex Solutions: student internship portal, QR certificate registry, Cloudflare Workers APIs, and admin console.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    ogType: 'website',
    breadcrumbName: 'Projects',
  },
  about: {
    key: 'about',
    path: '/about',
    canonicalUrl: `${SITE_ORIGIN}/about`,
    title: 'About Codex Solutions and Technologies — Founder Tharun G',
    description:
      'Learn about Codex Solutions and Technologies (Codex Skills & Technologies), MSME/Udyam registered enterprise founded by Tharun G in Kanchipuram, Tamil Nadu, India.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    ogType: 'website',
    breadcrumbName: 'About',
  },
  verify: {
    key: 'verify',
    path: '/verify-certificate',
    canonicalUrl: `${SITE_ORIGIN}/verify-certificate`,
    title: 'Verify Internship Certificate — Codex Solutions and Technologies',
    description:
      'Verify the authenticity of Codex Solutions and Technologies internship completion certificates using a Certificate ID or QR code against our official Firestore registry.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    ogType: 'website',
    breadcrumbName: 'Verify Certificate',
  },
  'team-verify': {
    key: 'team-verify',
    path: '/team',
    canonicalUrl: `${SITE_ORIGIN}/team`,
    title: 'Employee ID Verification — Codex Skills and Technologies',
    description:
      'Verify official Codex Skills and Technologies employee identity cards and active employment status by scanning the QR code on the digital or printed ID card.',
    robots: 'noindex, follow',
    ogType: 'website',
    breadcrumbName: 'Employee Verification',
  },
  faq: {
    key: 'faq',
    path: '/faq',
    canonicalUrl: `${SITE_ORIGIN}/faq`,
    title: 'Frequently Asked Questions | Codex Solutions and Technologies',
    description:
      'Answers about free online internships, 30-day student internship programs, optional ₹100 certificate fee, QR certificate verification, and software services.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    ogType: 'website',
    breadcrumbName: 'FAQ',
  },
  contact: {
    key: 'contact',
    path: '/contact',
    canonicalUrl: `${SITE_ORIGIN}/contact`,
    title: 'Contact Codex Solutions and Technologies | Tamil Nadu, India',
    description:
      'Contact Codex Solutions and Technologies for software development services, IT training, or internships at info@codexskillsandtechnologies.in or +91 97900 32690.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    ogType: 'website',
    breadcrumbName: 'Contact',
  },
  'privacy-policy': {
    key: 'privacy-policy',
    path: '/privacy-policy',
    canonicalUrl: `${SITE_ORIGIN}/privacy-policy`,
    title: 'Privacy Policy | Codex Solutions and Technologies',
    description:
      'How Codex Solutions and Technologies protects student registration data, project submissions, Razorpay payment records, and public certificate lookups.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    ogType: 'website',
    breadcrumbName: 'Privacy Policy',
  },
  terms: {
    key: 'terms',
    path: '/terms',
    canonicalUrl: `${SITE_ORIGIN}/terms`,
    title: 'Terms & Conditions | Codex Solutions and Technologies',
    description:
      'Terms covering technology services, free 30-day internship participation, optional ₹100 Razorpay certificate processing, refunds, and verification.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    ogType: 'website',
    breadcrumbName: 'Terms & Conditions',
  },
  'not-found': {
    key: 'not-found',
    path: '/404',
    canonicalUrl: `${SITE_ORIGIN}/`,
    title: 'Page Not Found (404) — Codex Solutions and Technologies',
    description:
      'The requested page could not be found on Codex Solutions and Technologies. Explore our services, training, virtual internships, projects, FAQ, or certificate verification.',
    robots: 'noindex, follow',
    ogType: 'website',
    breadcrumbName: 'Not Found',
  },
};

export function normalizePathname(pathname: string): string {
  const clean = pathname.trim() || '/';
  if (clean.length > 1 && clean.endsWith('/')) {
    return clean.slice(0, -1);
  }
  return clean;
}

export function getPageSeoMeta(
  pageKey: PublicPageKey,
  trackSlug?: string
): PageSeoMeta {
  if (pageKey === 'internship-detail') {
    const track = getInternshipTrackBySlug(trackSlug);
    if (track) {
      return {
        key: 'internship-detail',
        path: track.path,
        canonicalUrl: `${SITE_ORIGIN}${track.path}`,
        title: track.seoTitle,
        description: track.metaDescription,
        robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
        ogType: 'website',
        breadcrumbName: track.shortName,
      };
    }
    return PUBLIC_PAGE_META.internships;
  }
  return PUBLIC_PAGE_META[pageKey];
}

const CANONICAL_ALIAS_REDIRECTS: Record<string, string> = {
  '/index.html': '/',
  '/academy': '/internships',
  '/portfolio': '/projects',
  '/terms-and-conditions': '/terms',
  '/verify': '/verify-certificate',
  '/verify.html': '/verify-certificate',
};

/**
 * Returns a single-hop canonical pathname target for trailing-slash duplicates
 * or legacy public aliases, or null if the path is already canonical.
 * Never touches /api/*, /admin*, /portal*, or static non-HTML assets.
 */
export function resolveCanonicalRedirectPath(pathname: string): string | null {
  if (!pathname || pathname === '/' || pathname.startsWith('/api/') || pathname === '/api') {
    return null;
  }
  if (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/portal') ||
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/student-portal') ||
    pathname.startsWith('/student-register') ||
    pathname.startsWith('/student-login') ||
    pathname.startsWith('/student-dashboard') ||
    pathname === '/login' ||
    pathname === '/register'
  ) {
    return null;
  }
  const hasTrailingSlash = pathname.length > 1 && pathname.endsWith('/');
  const normalized = hasTrailingSlash ? pathname.slice(0, -1) : pathname;
  const aliasTarget = CANONICAL_ALIAS_REDIRECTS[normalized];
  if (aliasTarget) {
    return aliasTarget;
  }
  if (hasTrailingSlash && !/\.[a-z0-9]+$/i.test(normalized)) {
    const resolved = resolvePublicRoute(normalized);
    if (resolved.key !== 'not-found') {
      return normalized;
    }
  }
  return null;
}

export function resolvePublicRoute(
  pathname: string,
  search = ''
): { key: PublicPageKey; verifyId?: string; trackSlug?: string; employeeId?: string } {
  const clean = normalizePathname(pathname);
  const params = new URLSearchParams(search);
  const queryVerifyId = (params.get('verify') || params.get('id') || '').trim();

  if (clean === '/' || clean === '/index.html') {
    if (queryVerifyId) {
      return { key: 'verify', verifyId: queryVerifyId };
    }
    return { key: 'home' };
  }
  if (clean === '/company-profile') return { key: 'company-profile' };
  if (clean === '/services') return { key: 'services' };
  if (clean === '/services/web-development') return { key: 'service-web' };
  if (clean === '/services/software-development') return { key: 'service-software' };
  if (clean === '/services/mobile-app-development') return { key: 'service-mobile' };
  if (clean === '/services/ai-automation') return { key: 'service-ai-automation' };
  if (clean === '/internships' || clean === '/academy') return { key: 'internships' };
  if (clean.startsWith('/internships/')) {
    const rawSlug = decodeURIComponent(clean.slice('/internships/'.length)).trim().toLowerCase();
    const matchedTrack = getInternshipTrackBySlug(rawSlug);
    if (matchedTrack) {
      return { key: 'internship-detail', trackSlug: matchedTrack.slug };
    }
    return { key: 'not-found' };
  }
  if (clean === '/training') return { key: 'training' };
  if (clean === '/projects' || clean === '/portfolio') return { key: 'projects' };
  if (clean === '/about') return { key: 'about' };
  if (clean === '/faq') return { key: 'faq' };
  if (clean === '/contact') return { key: 'contact' };
  if (clean === '/privacy-policy') return { key: 'privacy-policy' };
  if (clean === '/terms' || clean === '/terms-and-conditions') return { key: 'terms' };
  if (clean === '/verify-certificate' || clean === '/verify' || clean === '/verify.html') {
    return { key: 'verify', verifyId: queryVerifyId || undefined };
  }
  if (clean.startsWith('/verify-certificate/')) {
    const suffix = decodeURIComponent(clean.slice('/verify-certificate/'.length)).trim();
    return { key: 'verify', verifyId: suffix || queryVerifyId || undefined };
  }
  if (clean === '/team' || clean.startsWith('/team/')) {
    const suffix =
      clean.startsWith('/team/')
        ? decodeURIComponent(clean.slice('/team/'.length)).trim()
        : '';
    return { key: 'team-verify', employeeId: suffix || undefined };
  }

  return { key: 'not-found' };
}

export function buildFounderPersonSchema(): Record<string, unknown> {
  return {
    '@type': 'Person',
    '@id': `${SITE_ORIGIN}/#founder`,
    name: 'Tharun G',
    jobTitle: CODEX_ENTERPRISE.signatoryTitle,
    url: `${SITE_ORIGIN}/about`,
    worksFor: { '@id': `${SITE_ORIGIN}/#organization` },
  };
}

export function buildOrganizationSchema(includeEducational = false): Record<string, unknown> {
  return {
    '@type': includeEducational ? ['Organization', 'EducationalOrganization'] : 'Organization',
    '@id': `${SITE_ORIGIN}/#organization`,
    name: 'Codex Solutions and Technologies',
    alternateName: ['Codex Skills and Technologies', CODEX_ENTERPRISE.legalName],
    legalName: CODEX_ENTERPRISE.legalName,
    slogan: CODEX_ENTERPRISE.tagline,
    url: SITE_ORIGIN,
    logo: {
      '@type': 'ImageObject',
      url: LOGO_URL,
      width: 512,
      height: 512,
    },
    image: OG_IMAGE_URL,
    description:
      'Codex Solutions and Technologies (Codex Skills & Technologies) is an MSME-registered technology services, IT training, virtual internship, and digital solutions enterprise founded by Tharun G in Kanchipuram, Tamil Nadu, India.',
    disambiguatingDescription:
      'Independent Indian MSME-registered enterprise (UDYAM-TN-08-0155390) at codexskillsandtechnologies.in providing IT services, custom software development, and 30-day online virtual internships. Not affiliated with OpenAI Codex or other identically named firms.',
    founder: { '@id': `${SITE_ORIGIN}/#founder` },
    foundingLocation: {
      '@type': 'Place',
      name: 'Kanchipuram, Tamil Nadu, India',
    },
    knowsAbout: [
      'Web Development',
      'Custom Software Development',
      'Mobile Application Development',
      'UI/UX Design',
      'AI Integration',
      'Business Process Automation',
      'Technical Consulting',
      'Virtual Internships in India',
      'IT Training & Project-Based Learning',
      'Python Programming',
      'Java Development',
      'Data Science',
      'Cybersecurity',
    ],
    email: CODEX_ENTERPRISE.email,
    telephone: CODEX_ENTERPRISE.phone,
    identifier: {
      '@type': 'PropertyValue',
      propertyID: 'UDYAM',
      value: CODEX_ENTERPRISE.udyamNumber,
    },
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'No. 65, Gandhi Street',
      addressLocality: 'Kanchipuram',
      addressRegion: 'Tamil Nadu',
      postalCode: '600096',
      addressCountry: 'IN',
    },
    areaServed: [
      { '@type': 'AdministrativeArea', name: 'Tamil Nadu' },
      { '@type': 'Country', name: 'India' },
    ],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'IT Services & Virtual Internship Programs',
      itemListElement: [
        {
          '@type': 'OfferCatalog',
          name: 'Technology Services (8 Core Services)',
          url: `${SITE_ORIGIN}/services`,
        },
        {
          '@type': 'OfferCatalog',
          name: `Virtual Internships (${INTERNSHIP_TRACKS.length} Free-to-Register 30-Day Tracks)`,
          url: `${SITE_ORIGIN}/internships`,
        },
      ],
    },
    sameAs: [...VERIFIED_SOCIAL_LINKS],
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: CODEX_ENTERPRISE.phone,
        email: CODEX_ENTERPRISE.email,
        contactType: 'customer support',
        availableLanguage: ['English', 'Tamil'],
      },
    ],
  };
}

export function buildWebSiteSchema(): Record<string, unknown> {
  return {
    '@type': 'WebSite',
    '@id': `${SITE_ORIGIN}/#website`,
    url: SITE_ORIGIN,
    name: 'Codex Solutions and Technologies',
    alternateName: 'Codex Skills and Technologies',
    inLanguage: 'en-IN',
    publisher: { '@id': `${SITE_ORIGIN}/#organization` },
  };
}

export function buildServiceSchemas(): Array<Record<string, unknown>> {
  return SERVICE_OFFERINGS.map((srv, idx) => ({
    '@type': 'Service',
    '@id': `${SITE_ORIGIN}/services#service-${idx + 1}`,
    name: srv.title,
    serviceType: srv.title,
    description: srv.description,
    provider: { '@id': `${SITE_ORIGIN}/#organization` },
    url: `${SITE_ORIGIN}/services`,
  }));
}

export function buildInternshipCourseSchemas(): Array<Record<string, unknown>> {
  return INTERNSHIP_TRACKS.map((track) => ({
    '@type': 'Course',
    '@id': `${SITE_ORIGIN}${track.path}#course`,
    name: `${track.domain} — 30-Day Virtual Internship`,
    description: track.metaDescription,
    provider: { '@id': `${SITE_ORIGIN}/#organization` },
    url: `${SITE_ORIGIN}${track.path}`,
    inLanguage: 'en',
    isAccessibleForFree: true,
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode: 'online',
      courseWorkload: 'P30D',
    },
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'INR',
      category: 'Free Internship Registration',
      availability: 'https://schema.org/InStock',
      url: `${SITE_ORIGIN}${track.path}`,
    },
  }));
}

export function buildFaqPageSchema(): Record<string, unknown> {
  return {
    '@type': 'FAQPage',
    '@id': `${SITE_ORIGIN}/faq#faqpage`,
    mainEntity: PUBLIC_FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function buildStructuredDataGraph(
  pageKey: PublicPageKey,
  trackSlug?: string
): Record<string, unknown> {
  const meta = getPageSeoMeta(pageKey, trackSlug);
  const matchedTrack =
    pageKey === 'internship-detail' ? getInternshipTrackBySlug(trackSlug) : undefined;
  const isEducationalPage =
    pageKey === 'home' ||
    pageKey === 'company-profile' ||
    pageKey === 'internships' ||
    pageKey === 'internship-detail' ||
    pageKey === 'training';
  const graph: Array<Record<string, unknown>> = [
    buildOrganizationSchema(isEducationalPage),
    buildFounderPersonSchema(),
    buildWebSiteSchema(),
  ];

  if (pageKey !== 'not-found') {
    const webPageType =
      pageKey === 'company-profile' || pageKey === 'about'
        ? 'ProfilePage'
        : 'WebPage';
    graph.push({
      '@type': webPageType,
      '@id': `${meta.canonicalUrl}#webpage`,
      url: meta.canonicalUrl,
      name: meta.title,
      description: meta.description,
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
      about: { '@id': `${SITE_ORIGIN}/#organization` },
      ...(webPageType === 'ProfilePage'
        ? { mainEntity: { '@id': `${SITE_ORIGIN}/#organization` } }
        : {}),
    });

    const breadcrumbItems: Array<Record<string, unknown>> = [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${SITE_ORIGIN}/`,
      },
    ];
    if (
      pageKey === 'service-web' ||
      pageKey === 'service-software' ||
      pageKey === 'service-mobile' ||
      pageKey === 'service-ai-automation'
    ) {
      breadcrumbItems.push(
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Services',
          item: `${SITE_ORIGIN}/services`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: meta.breadcrumbName,
          item: meta.canonicalUrl,
        }
      );
    } else if (pageKey === 'internship-detail' && matchedTrack) {
      breadcrumbItems.push(
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Internships',
          item: `${SITE_ORIGIN}/internships`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: matchedTrack.shortName,
          item: meta.canonicalUrl,
        }
      );
    } else if (pageKey !== 'home') {
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 2,
        name: meta.breadcrumbName,
        item: meta.canonicalUrl,
      });
    }
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${meta.canonicalUrl}#breadcrumb`,
      itemListElement: breadcrumbItems,
    });
  }

  const matchedServiceDetail = SERVICE_DETAIL_PAGES.find((s) => s.key === pageKey);
  if (matchedServiceDetail) {
    graph.push({
      '@type': 'Service',
      '@id': `${meta.canonicalUrl}#service`,
      name: matchedServiceDetail.title,
      serviceType: matchedServiceDetail.title,
      description: matchedServiceDetail.summary,
      provider: { '@id': `${SITE_ORIGIN}/#organization` },
      url: meta.canonicalUrl,
    });
  } else if (pageKey === 'internship-detail' && matchedTrack) {
    const trackFaqs = getInternshipTrackFaqs(matchedTrack);
    graph.push({
      '@type': 'Course',
      '@id': `${meta.canonicalUrl}#course`,
      name: `${matchedTrack.domain} — 30-Day Virtual Internship`,
      description: matchedTrack.overview,
      provider: { '@id': `${SITE_ORIGIN}/#organization` },
      url: meta.canonicalUrl,
      inLanguage: 'en',
      isAccessibleForFree: true,
      teaches: matchedTrack.skills,
      hasCourseInstance: {
        '@type': 'CourseInstance',
        courseMode: 'online',
        courseWorkload: 'P30D',
      },
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'INR',
        category: 'Free Internship Registration',
        availability: 'https://schema.org/InStock',
        url: meta.canonicalUrl,
      },
    });
    graph.push({
      '@type': 'FAQPage',
      '@id': `${meta.canonicalUrl}#faqpage`,
      mainEntity: trackFaqs.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    });
  } else if (pageKey === 'home' || pageKey === 'company-profile') {
    graph.push(...buildServiceSchemas());
    graph.push(buildFaqPageSchema());
  } else if (pageKey === 'services') {
    graph.push(...buildServiceSchemas());
  } else if (pageKey === 'internships' || pageKey === 'training') {
    graph.push(...buildInternshipCourseSchemas());
  } else if (pageKey === 'faq') {
    graph.push(buildFaqPageSchema());
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

export function serializeJsonLdSafe(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let el = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function applyClientSeo(
  pageKey: PublicPageKey,
  isPrivatePortal = false,
  trackSlug?: string,
  privateTitle?: string
): void {
  if (typeof document === 'undefined') return;

  if (isPrivatePortal) {
    document.title = privateTitle || 'Student Portal — Codex Solutions and Technologies';
    upsertMeta(
      'name',
      'description',
      'Student portal and internship workspace for Codex Solutions and Technologies.'
    );
    upsertMeta('name', 'robots', 'noindex, nofollow');
    upsertCanonical(`${SITE_ORIGIN}/`);
    return;
  }

  const meta = getPageSeoMeta(pageKey, trackSlug);
  document.title = meta.title;
  upsertMeta('name', 'description', meta.description);
  upsertMeta('name', 'robots', meta.robots);
  upsertCanonical(meta.canonicalUrl);

  upsertMeta('property', 'og:type', meta.ogType);
  upsertMeta('property', 'og:site_name', 'Codex Solutions and Technologies');
  upsertMeta('property', 'og:locale', 'en_IN');
  upsertMeta('property', 'og:title', meta.title);
  upsertMeta('property', 'og:description', meta.description);
  upsertMeta('property', 'og:url', meta.canonicalUrl);
  upsertMeta('property', 'og:image', OG_IMAGE_URL);
  upsertMeta(
    'property',
    'og:image:alt',
    'Codex Solutions and Technologies — Software Development and Virtual Internship Programs'
  );

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', meta.title);
  upsertMeta('name', 'twitter:description', meta.description);
  upsertMeta('name', 'twitter:image', OG_IMAGE_URL);
  upsertMeta(
    'name',
    'twitter:image:alt',
    'Codex Solutions and Technologies — Software Development and Virtual Internship Programs'
  );

  let scriptEl = document.getElementById('codex-structured-data') as HTMLScriptElement | null;
  if (!scriptEl) {
    scriptEl = document.createElement('script');
    scriptEl.id = 'codex-structured-data';
    scriptEl.type = 'application/ld+json';
    document.head.appendChild(scriptEl);
  }
  scriptEl.textContent = serializeJsonLdSafe(buildStructuredDataGraph(pageKey, trackSlug));
}
