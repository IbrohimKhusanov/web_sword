import http from 'node:http';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { createApp } from './src/server/app.ts';

dotenv.config();

function resolvePort(): number {
  const portArgIdx = process.argv.indexOf('--port');
  if (portArgIdx !== -1 && process.argv[portArgIdx + 1]) {
    const parsed = Number(process.argv[portArgIdx + 1]);
    if (Number.isInteger(parsed) && parsed > 0) return parsed;
  }
  if (process.env.APP_PORT) {
    const parsed = Number(process.env.APP_PORT);
    if (Number.isInteger(parsed) && parsed > 0) return parsed;
  }
  return 3000;
}

const STATIC_ASSET_EXT_RE =
  /\.(?:js|mjs|css|map|png|jpg|jpeg|webp|gif|svg|ico|woff|woff2|ttf|eot|json|xml|txt)$/i;

function shouldSkipSpaFallback(reqPath: string): boolean {
  if (
    reqPath === '/api' ||
    reqPath.startsWith('/api/') ||
    reqPath.startsWith('/uploads/') ||
    reqPath.startsWith('/assets/') ||
    reqPath.startsWith('/src/assets/') ||
    reqPath === '/robots.txt' ||
    reqPath === '/sitemap.xml' ||
    reqPath === '/favicon.ico'
  ) {
    return true;
  }
  return STATIC_ASSET_EXT_RE.test(reqPath);
}

const PORT = resolvePort();
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = createApp();
  const httpServer = http.createServer(app);

  if (!isProduction) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: 'index.html' }));
    app.get('*', (req: Request, res: Response) => {
      if (shouldSkipSpaFallback(req.path)) {
        res.status(404).type('text/plain').send('Not found');
        return;
      }
      if (req.path === '/admin' || req.path.startsWith('/admin/')) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`SWORD server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
