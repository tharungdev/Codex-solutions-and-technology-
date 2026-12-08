import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApiApp } from './apiApp.ts';

let cachedApp: ReturnType<typeof createApiApp> | null = null;

function getExpressApp() {
  if (!cachedApp) {
    cachedApp = createApiApp({ includeCatchAll: true });
  }
  return cachedApp;
}

function getHeaderString(req: IncomingMessage, name: string): string {
  const val = req.headers[name];
  if (Array.isArray(val)) return String(val[0] || '').trim();
  return typeof val === 'string' ? val.trim() : '';
}

function normalizeVercelRequestUrl(
  req: IncomingMessage,
  fixedApiPath?: string
): string {
  const rawUrl = req.url || '/';
  const parsed = new URL(rawUrl, 'http://localhost');

  const pathParam =
    parsed.searchParams.get('__path') || parsed.searchParams.get('path');
  parsed.searchParams.delete('__path');
  parsed.searchParams.delete('path');

  const remainingQs = parsed.searchParams.toString();
  const qsSuffix = remainingQs ? `?${remainingQs}` : '';

  if (fixedApiPath) {
    const cleanFixed = fixedApiPath.startsWith('/api/')
      ? fixedApiPath
      : `/api/${fixedApiPath.replace(/^\/+/, '')}`;

    // Preserve dynamic subpaths for /api/certificates/verify/:id if forwarded
    if (pathParam && cleanFixed === '/api/certificates/verify') {
      const cleanSub = pathParam.replace(/^\/+/, '');
      if (cleanSub && cleanSub !== 'certificates/verify') {
        return `${cleanFixed}/${cleanSub}${qsSuffix}`;
      }
    }
    return `${cleanFixed}${qsSuffix}`;
  }

  if (pathParam) {
    const cleanSubPath = pathParam
      .replace(/^\/+/, '')
      .replace(/^api\/+/, '')
      .replace(/^index(?:\.js)?(?:\/+|$)/, '');
    return `/api/${cleanSubPath}${qsSuffix}`;
  }

  const headerUrl =
    getHeaderString(req, 'x-vercel-original-url') ||
    getHeaderString(req, 'x-invoke-path') ||
    getHeaderString(req, 'x-forwarded-uri');
  if (headerUrl) {
    try {
      const headerParsed = new URL(headerUrl, 'http://localhost');
      if (
        headerParsed.pathname.startsWith('/api/') &&
        headerParsed.pathname !== '/api/index' &&
        headerParsed.pathname !== '/api/index.js'
      ) {
        return `${headerParsed.pathname}${qsSuffix || headerParsed.search}`;
      }
    } catch {
      // Fall through to req.url parsing
    }
  }

  if (
    parsed.pathname === '/api/index' ||
    parsed.pathname === '/api/index.js' ||
    parsed.pathname === '/index' ||
    parsed.pathname === '/'
  ) {
    return `/api${qsSuffix}`;
  }

  if (!parsed.pathname.startsWith('/api')) {
    const cleanSubPath = parsed.pathname.replace(/^\/+/, '');
    return `/api/${cleanSubPath}${qsSuffix}`;
  }

  return `${parsed.pathname}${qsSuffix}`;
}

export function createVercelRouteHandler(fixedApiPath?: string) {
  return function vercelRouteHandler(
    req: IncomingMessage,
    res: ServerResponse
  ) {
    try {
      req.url = normalizeVercelRequestUrl(req, fixedApiPath);
      const app = getExpressApp();
      return app(
        req as Parameters<typeof app>[0],
        res as Parameters<typeof app>[1]
      );
    } catch (err) {
      console.error('Vercel API handler runtime exception:', err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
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
  };
}

const defaultHandler = createVercelRouteHandler();
export default defaultHandler;
