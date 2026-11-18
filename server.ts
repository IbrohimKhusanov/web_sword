import http from 'node:http';
import path from 'node:path';
import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import { eq } from 'drizzle-orm';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import { products } from './src/db/schema.ts';
import { createApiRouter } from './src/server/routes.ts';
import { ensureSeeded } from './src/server/seed.ts';
import { UPLOADS_DIR } from './src/server/upload.ts';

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

const PORT = resolvePort();
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', 1);

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '1mb' }));

  // Serve uploaded product photos
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      maxAge: '7d',
      index: false,
    })
  );

  // Dynamic robots.txt
  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${baseUrl}/sitemap.xml\n`
    );
  });

  // Dynamic multilingual sitemap.xml (/uz, /ru, /en)
  app.get('/sitemap.xml', async (req: Request, res: Response) => {
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    try {
      await ensureSeeded();
      const activeProducts = await db
        .select({ slug: products.slug, updatedAt: products.updatedAt })
        .from(products)
        .where(eq(products.isActive, true));

      const locales = ['uz', 'ru', 'en'];
      const staticPaths = [
        '',
        '/catalog',
        '/services/sharpening',
        '/services/repair',
        '/booking',
        '/delivery',
        '/about',
        '/contacts',
        '/privacy',
      ];

      const urls: string[] = [];
      for (const p of staticPaths) {
        for (const l of locales) {
          const alternates = locales
            .map(
              (alt) =>
                `<xhtml:link rel="alternate" hreflang="${alt}" href="${baseUrl}/${alt}${p}" />`
            )
            .join('');
          urls.push(`<url><loc>${baseUrl}/${l}${p}</loc>${alternates}</url>`);
        }
      }
      for (const prod of activeProducts) {
        for (const l of locales) {
          const alternates = locales
            .map(
              (alt) =>
                `<xhtml:link rel="alternate" hreflang="${alt}" href="${baseUrl}/${alt}/product/${prod.slug}" />`
            )
            .join('');
          urls.push(
            `<url><loc>${baseUrl}/${l}/product/${prod.slug}</loc><lastmod>${prod.updatedAt.toISOString()}</lastmod>${alternates}</url>`
          );
        }
      }

      res
        .type('application/xml')
        .send(
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join(
            '\n'
          )}\n</urlset>`
        );
    } catch (error) {
      console.error('Sitemap error:', error);
      res.status(500).type('text/plain').send('Sitemap unavailable');
    }
  });

  // Mount API routes
  app.use('/api', createApiRouter());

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
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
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
