import 'dotenv/config';
import path from 'node:path';
import express from 'express';
import { createApiApp } from './server/apiApp.ts';

async function startServer() {
  const app = createApiApp({ includeCatchAll: true });

  // Private /admin route rewrite and SPA fallback in both dev and production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'mpa',
    });
    app.use((req, _res, next) => {
      if (req.url === '/admin' || req.url === '/admin/') {
        req.url = '/admin.html';
      } else if (
        req.url.startsWith('/verify-certificate') ||
        req.url.startsWith('/verify.html') ||
        req.url === '/verify' ||
        req.url.startsWith('/verify?')
      ) {
        const queryIdx = req.url.indexOf('?');
        const query = queryIdx !== -1 ? req.url.slice(queryIdx) : '';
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
