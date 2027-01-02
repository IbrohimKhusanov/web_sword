import express from 'express';
import type { ErrorRequestHandler, Express, Request, Response } from 'express';
import multer from 'multer';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { products } from '../db/schema.ts';
import { createApiRouter } from './routes.ts';
import { ensureSeeded } from './seed.ts';
import { UPLOADS_DIR } from './upload.ts';

export const apiErrorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof SyntaxError && 'status' in error && error.status === 400) {
    res.status(400).json({ error: 'Malformed JSON request.' });
    return;
  }

  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ error: 'Uploaded file is too large.' });
      return;
    }
    res.status(400).json({ error: 'Invalid file upload.' });
    return;
  }

  console.error('[api] Unhandled request error:', error);
  res.status(500).json({ error: 'Internal server error.' });
};

export function createSecurityHeadersMiddleware(isProduction: boolean) {
  return (req: Request, res: Response, next: () => void): void => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
    );
    if (isProduction && req.secure) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  };
}

export function createApp(): Express {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Security headers
  app.use(createSecurityHeadersMiddleware(process.env.NODE_ENV === 'production'));

  app.use(express.json({ limit: '1mb' }));

  // Serve uploaded product photos
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      maxAge: '7d',
      index: false,
    })
  );

  // Ensure /admin and /admin/* HTML or route responses are never indexed or cached
  app.use((req: Request, res: Response, next) => {
    if (req.path === '/admin' || req.path.startsWith('/admin/')) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    }
    next();
  });

  // Dynamic robots.txt (advisory only; real security is enforced on server endpoints)
  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /admin\nDisallow: /api/\nSitemap: ${baseUrl}/sitemap.xml\n`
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

  // Mount API routes (ends with JSON 404 handler)
  app.use('/api', createApiRouter());
  app.use(apiErrorHandler);

  return app;
}

