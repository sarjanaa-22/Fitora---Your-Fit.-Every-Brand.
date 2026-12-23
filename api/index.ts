import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApiApp } from '../server/apiApp.ts';

// Instantiate once per warm serverless container for reuse across invocations.
const app = createApiApp();

export default function handler(req: IncomingMessage, res: ServerResponse) {
  const currentUrl = req.url || '/api';
  if (!currentUrl.startsWith('/api')) {
    req.url = `/api${currentUrl.startsWith('/') ? '' : '/'}${currentUrl}`;
  }
  return app(
    req as Parameters<typeof app>[0],
    res as Parameters<typeof app>[1]
  );
}
