import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApiApp } from './apiApp.ts';

let cachedApp: ReturnType<typeof createApiApp> | null = null;

function getExpressApp() {
  if (!cachedApp) {
    cachedApp = createApiApp({ includeCatchAll: true });
  }
  return cachedApp;
}

export default function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    // Normalize any Vercel rewrite path (/api/index?__path=..., /index?__path=..., or /api/*?__path=...)
    const rawUrl = req.url || '/';
    const parsed = new URL(rawUrl, 'http://localhost');
    const pathParam = parsed.searchParams.get('__path');
    if (pathParam) {
      parsed.searchParams.delete('__path');
      const restQs = parsed.searchParams.toString();
      const cleanSubPath = pathParam.replace(/^\/+/, '').replace(/^api\/+/, '');
      req.url = `/api/${cleanSubPath}${restQs ? `?${restQs}` : ''}`;
    } else if (!parsed.pathname.startsWith('/api/')) {
      const cleanSubPath = parsed.pathname.replace(/^\/+/, '');
      const restQs = parsed.searchParams.toString();
      req.url = `/api/${cleanSubPath}${restQs ? `?${restQs}` : ''}`;
    }

    const app = getExpressApp();
    return app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
  } catch (err) {
    console.error('Vercel API handler runtime exception:', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          error:
            err instanceof Error && err.message
              ? err.message
              : 'Internal server error in API handler.',
        })
      );
    }
  }
}
