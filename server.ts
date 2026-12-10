import 'dotenv/config';
import path from 'node:path';
import express from 'express';
import { createApiApp } from './server/apiApp.ts';

async function startServer() {
  const app = createApiApp({ includeCatchAll: true });

  // Serve machine-readable SEO files explicitly before Vite / SPA fallback
  const isProd = process.env.NODE_ENV === 'production';
  const seoStaticDir = path.resolve(process.cwd(), isProd ? 'dist' : 'public');
  app.get('/sitemap.xml', (_req, res) => {
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(path.join(seoStaticDir, 'sitemap.xml'));
  });
  app.get('/robots.txt', (_req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(path.join(seoStaticDir, 'robots.txt'));
  });
  app.get('/llms.txt', (_req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(path.join(seoStaticDir, 'llms.txt'));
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

      if (urlPath === '/admin' || urlPath === '/admin/') {
        req.url = '/admin.html';
      } else if (
        urlPath === '/portal' ||
        urlPath.startsWith('/portal/') ||
        urlPath === '/dashboard' ||
        urlPath.startsWith('/dashboard/') ||
        urlPath === '/student-portal' ||
        urlPath.startsWith('/student-portal/') ||
        urlPath === '/company-profile' ||
        urlPath === '/services' ||
        urlPath === '/services/web-development' ||
        urlPath === '/services/software-development' ||
        urlPath === '/services/mobile-app-development' ||
        urlPath === '/services/ai-automation' ||
        urlPath === '/internships' ||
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
