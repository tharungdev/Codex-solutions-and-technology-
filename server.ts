import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createApiApp } from './server/apiApp.ts';
import { resolveCanonicalRedirectPath, resolvePublicRoute } from './src/seo.ts';
import {
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildRobotsTxt,
  buildSitemapXml,
  injectPageSeoIntoHtml,
} from './worker/seoResponses.ts';

function isPrivateNoIndexPath(pathname: string): boolean {
  const clean = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  return (
    clean === '/portal' ||
    clean.startsWith('/portal/') ||
    clean === '/dashboard' ||
    clean.startsWith('/dashboard/') ||
    clean === '/student-portal' ||
    clean.startsWith('/student-portal/') ||
    clean === '/student-dashboard' ||
    clean.startsWith('/student-dashboard/') ||
    clean === '/student-register' ||
    clean === '/student-login' ||
    clean === '/login' ||
    clean === '/register' ||
    clean === '/account' ||
    clean.startsWith('/account/') ||
    clean === '/payment' ||
    clean.startsWith('/payment/') ||
    clean === '/payments' ||
    clean.startsWith('/payments/') ||
    clean === '/checkout' ||
    clean.startsWith('/checkout/')
  );
}

async function startServer() {
  const app = createApiApp({ includeCatchAll: true });

  // Canonical HTTPS + non-www redirect strictly on the production domain
  app.use((req, res, next) => {
    const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(':')[0].toLowerCase();
    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || '').toLowerCase();
    if (
      rawHost === 'www.codexskillsandtechnologies.in' ||
      (rawHost === 'codexskillsandtechnologies.in' && proto === 'http')
    ) {
      res.redirect(301, `https://codexskillsandtechnologies.in${req.originalUrl}`);
      return;
    }
    next();
  });

  // Serve dynamic machine-readable SEO files explicitly before Vite / SPA fallback
  const isProd = process.env.NODE_ENV === 'production';
  app.get('/sitemap.xml', (_req, res) => {
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buildSitemapXml());
  });
  app.get('/robots.txt', (_req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buildRobotsTxt());
  });
  app.get('/llms.txt', (_req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buildLlmsTxt());
  });
  app.get('/llms-full.txt', (_req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buildLlmsFullTxt());
  });

  // Private /admin route rewrite and SPA fallback in both dev and production
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'mpa',
    });
    app.use((req, _res, next) => {
      const urlPath = req.url.split('?')[0];
      const queryIdx = req.url.indexOf('?');
      const query = queryIdx !== -1 ? req.url.slice(queryIdx) : '';

      if (urlPath === '/admin' || urlPath === '/admin/' || urlPath === '/admin.html') {
        req.url = '/admin.html';
      } else if (
        urlPath === '/portal' ||
        urlPath.startsWith('/portal/') ||
        urlPath === '/dashboard' ||
        urlPath.startsWith('/dashboard/') ||
        urlPath === '/student-portal' ||
        urlPath.startsWith('/student-portal/') ||
        urlPath === '/student-dashboard' ||
        urlPath.startsWith('/student-dashboard/') ||
        urlPath === '/student-register' ||
        urlPath === '/student-login' ||
        urlPath === '/login' ||
        urlPath === '/register' ||
        urlPath === '/account' ||
        urlPath.startsWith('/account/') ||
        urlPath === '/payment' ||
        urlPath.startsWith('/payment/') ||
        urlPath === '/payments' ||
        urlPath.startsWith('/payments/') ||
        urlPath === '/checkout' ||
        urlPath.startsWith('/checkout/') ||
        urlPath === '/team' ||
        urlPath.startsWith('/team/') ||
        urlPath === '/company-profile' ||
        urlPath === '/services' ||
        urlPath === '/services/web-development' ||
        urlPath === '/services/software-development' ||
        urlPath === '/services/mobile-app-development' ||
        urlPath === '/services/ai-automation' ||
        urlPath === '/internships' ||
        urlPath.startsWith('/internships/') ||
        urlPath === '/academy' ||
        urlPath === '/training' ||
        urlPath === '/projects' ||
        urlPath === '/portfolio' ||
        urlPath === '/about' ||
        urlPath === '/faq' ||
        urlPath === '/contact' ||
        urlPath === '/privacy-policy' ||
        urlPath === '/terms' ||
        urlPath === '/terms-and-conditions' ||
        urlPath.startsWith('/verify-certificate') ||
        urlPath.startsWith('/verify.html') ||
        urlPath === '/verify'
      ) {
        req.url = '/index.html' + query;
      }
      next();
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtmlPath = path.join(distDir, 'index.html');
    const rawIndexHtml = fs.existsSync(indexHtmlPath)
      ? fs.readFileSync(indexHtmlPath, 'utf-8')
      : '';

    app.get(['/admin', '/admin/', '/admin.html'], (_req, res) => {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.setHeader('Cache-Control', 'no-store');
      res.sendFile(path.join(distDir, 'admin.html'));
    });

    // Single-hop 301 redirects for trailing-slash duplicates and legacy public aliases
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        next();
        return;
      }
      const redirectTarget = resolveCanonicalRedirectPath(req.path || '/');
      if (redirectTarget && redirectTarget !== req.path) {
        const queryIdx = req.originalUrl.indexOf('?');
        const search = queryIdx !== -1 ? req.originalUrl.slice(queryIdx) : '';
        res.redirect(301, `${redirectTarget}${search}`);
        return;
      }
      next();
    });

    app.use(
      express.static(distDir, {
        index: false,
        setHeaders(res, filePath) {
          if (/\.(?:js|css|woff2)$/i.test(filePath) && filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (/\.html$/i.test(filePath)) {
            res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
          }
        },
      })
    );

    app.get('*', (req, res) => {
      const reqPath = req.path || '/';
      if (isPrivateNoIndexPath(reqPath)) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        res.setHeader('Cache-Control', 'no-store');
        res.status(200).type('html').send(rawIndexHtml);
        return;
      }
      const queryIdx = req.originalUrl.indexOf('?');
      const search = queryIdx !== -1 ? req.originalUrl.slice(queryIdx) : '';
      const resolved = resolvePublicRoute(reqPath, search);
      const html = rawIndexHtml
        ? injectPageSeoIntoHtml(rawIndexHtml, resolved.key, resolved.trackSlug)
        : '';
      if (resolved.key === 'not-found') {
        res.setHeader('X-Robots-Tag', 'noindex, follow');
        res.setHeader('Cache-Control', 'no-store');
        res.status(404).type('html').send(html);
        return;
      }
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      res.status(200).type('html').send(html);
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
