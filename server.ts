import dotenv from 'dotenv';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApiApp, resolvePublicBaseUrl } from './server/apiApp.ts';

dotenv.config({ path: '.env.local' });
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const apiApp = createApiApp();

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  const httpServer = http.createServer(app);

  // Mount the shared Express API router (handles all /api/* routes, CORS, auth, rate limiting, and errors)
  app.use(apiApp);

  // Dynamic canonical robots.txt & sitemap.xml matched to active APP_URL / production domain
  app.get('/robots.txt', (req, res) => {
    const baseUrl = resolvePublicBaseUrl(req);
    res.type('text/plain').send(`User-agent: *\nAllow: /\n\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = resolvePublicBaseUrl(req);
    const urls = [
      { loc: `${baseUrl}/`, freq: 'weekly', priority: '1.0' },
      { loc: `${baseUrl}/?view=size-finder`, freq: 'weekly', priority: '0.9' },
      { loc: `${baseUrl}/?view=recommendations`, freq: 'weekly', priority: '0.8' },
      { loc: `${baseUrl}/?view=stylist`, freq: 'weekly', priority: '0.8' },
      { loc: `${baseUrl}/?view=about`, freq: 'monthly', priority: '0.6' },
      { loc: `${baseUrl}/?view=privacy`, freq: 'monthly', priority: '0.4' },
      { loc: `${baseUrl}/?view=terms`, freq: 'monthly', priority: '0.4' },
      { loc: `${baseUrl}/?view=contact`, freq: 'monthly', priority: '0.4' },
    ];
    const xml =
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      urls
        .map(
          (item) =>
            `  <url>\n    <loc>${item.loc}</loc>\n    <changefreq>${item.freq}</changefreq>\n    <priority>${item.priority}</priority>\n  </url>`
        )
        .join('\n') +
      `\n</urlset>\n`;
    res.type('application/xml').send(xml);
  });

  // Vite Dev Middleware or Static Production Serving
  if (process.env.NODE_ENV !== 'production') {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: !hmrDisabled,
        ws: hmrDisabled ? false : { server: httpServer },
        watch: hmrDisabled ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`FITORA server running on http://0.0.0.0:${port}`);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start FITORA server:', err);
    process.exit(1);
  });
}
