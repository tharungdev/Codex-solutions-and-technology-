import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApiApp } from '../server/apiApp.ts';

const app = createApiApp({ includeCatchAll: true });

export default function handler(req: IncomingMessage, res: ServerResponse) {
  // Restore original /api/... path if Vercel rewrote the request to /api/index?__path=...
  if (req.url && req.url.startsWith('/api/index')) {
    const parsed = new URL(req.url, 'http://localhost');
    const originalPath = parsed.searchParams.get('__path');
    if (originalPath) {
      parsed.searchParams.delete('__path');
      const restQs = parsed.searchParams.toString();
      req.url = `/api/${originalPath.replace(/^\/+/, '')}${restQs ? `?${restQs}` : ''}`;
    }
  }
  return app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
}
