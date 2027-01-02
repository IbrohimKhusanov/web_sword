import crypto from 'node:crypto';
import { Router } from 'express';
import type { Request, Response } from 'express';
import { and, asc, desc, eq, gte, inArray, lte } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  bookings,
  bookingSlotLocks,
  categories,
  categoryTranslations,
  orderItems,
  orders,
  productImages,
  products,
  productTranslations,
  scheduleExceptions,
  services,
  serviceTranslations,
  storeSettings,
  telegramNotifications,
  users,
  workSchedules,
} from '../db/schema.ts';
import {
  requireAdmin,
  setAdminNoStoreHeaders,
  verifyAdminCsrf,
} from '../middleware/auth.ts';
import type { AuthRequest } from '../middleware/auth.ts';
import { createRateLimiter } from '../middleware/rateLimit.ts';
import {
  getSessionConfig,
  isSecureCookieContext,
  serializeClearSessionCookie,
  serializeSessionCookie,
  signAdminSession,
  normalizeEmail,
  verifyPassword,
  withTimeout,
} from './adminSession.ts';
import { isLocale, pickTranslation } from '../shared/i18n.ts';
import type { Locale } from '../shared/i18n.ts';
import { calculateOrderTotals, OrderPricingError } from '../shared/pricing.ts';
import {
  buildSlotLockTimestamps,
  computeAvailableSlots,
  getDayOfWeekForLocalDate,
  getTashkentNowParts,
  tashkentDateTimeToUtc,
} from '../shared/scheduling.ts';
import {
  adminBookingUpdateSchema,
  categoryUpsertSchema,
  createBookingSchema,
  createOrderSchema,
  productUpsertSchema,
  scheduleExceptionCreateSchema,
  serviceUpsertSchema,
  storeSettingsSchema,
  workScheduleItemSchema,
} from '../shared/validation.ts';
import { ensureSeeded } from './seed.ts';
import {
  dispatchAndLogTelegramNotification,
  formatBookingTelegramMessage,
  formatOrderTelegramMessage,
  isTelegramConfigured,
  retryTelegramNotification,
} from './telegram.ts';
import { saveValidatedUploadedImage, uploadMiddleware } from './upload.ts';

function parseLocaleParam(raw: unknown): Locale {
  return typeof raw === 'string' && isLocale(raw) ? raw : 'ru';
}

function generateReferenceNumber(prefix: string): string {
  const { dateLocal } = getTashkentNowParts();
  const compactDate = dateLocal.replace(/-/g, '');
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${compactDate}-${suffix}`;
}

function isPgUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; cause?: { code?: string } };
  return e.code === '23505' || e.cause?.code === '23505';
}

export function createApiRouter(): Router {
  const router = Router();

  const orderLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 10,
    keyPrefix: 'order',
  });
  const bookingLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 12,
    keyPrefix: 'booking',
  });
  const adminLoginLimiter = createRateLimiter({
    windowMs: 15 * 60_000,
    maxRequests: 10,
    keyPrefix: 'admin-login',
  });

  // Healthcheck
  router.get('/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      timezone: 'Asia/Tashkent',
      telegramConfigured: isTelegramConfigured(),
    });
  });

  // Public bootstrap: settings + categories + featured products + active services
  router.get('/public/bootstrap', async (req: Request, res: Response) => {
    const locale = parseLocaleParam(req.query.locale);
    try {
      await ensureSeeded();

      const [settingsRows, catRows, prodRows, srvRows] = await Promise.all([
        db.select().from(storeSettings).limit(1),
        db.query.categories.findMany({
          where: eq(categories.isActive, true),
          orderBy: [asc(categories.sortOrder), asc(categories.id)],
          with: { translations: true },
        }),
        db.query.products.findMany({
          where: and(eq(products.isActive, true), eq(products.isFeatured, true)),
          orderBy: [asc(products.sortOrder), desc(products.id)],
          limit: 6,
          with: {
            translations: true,
            images: { orderBy: [asc(productImages.sortOrder)] },
            category: { with: { translations: true } },
          },
        }),
        db.query.services.findMany({
          where: eq(services.isActive, true),
          orderBy: [asc(services.sortOrder), asc(services.id)],
          with: { translations: true },
        }),
      ]);

      res.json({
        settings: settingsRows[0] ?? null,
        categories: catRows.map((c) => {
          const t = pickTranslation(c.translations, locale);
          return {
            id: c.id,
            slug: c.slug,
            name: t.item?.name ?? c.slug,
            description: t.item?.description ?? '',
            isFallback: t.isFallback,
          };
        }),
        featuredProducts: prodRows.map((p) => {
          const t = pickTranslation(p.translations, locale);
          const ct = pickTranslation(p.category.translations, locale);
          return {
            id: p.id,
            slug: p.slug,
            sku: p.sku,
            categoryId: p.categoryId,
            categorySlug: p.category.slug,
            categoryName: ct.item?.name ?? p.category.slug,
            priceUzs: p.priceUzs,
            inStock: p.inStock,
            isFeatured: p.isFeatured,
            isDemo: p.isDemo,
            bladeSizeInches: p.bladeSizeInches,
            steelType: p.steelType,
            purpose: p.purpose,
            handleType: p.handleType,
            name: t.item?.name ?? p.sku,
            shortDescription: t.item?.shortDescription ?? '',
            images: p.images,
            isFallback: t.isFallback,
          };
        }),
        services: srvRows.map((s) => {
          const t = pickTranslation(s.translations, locale);
          return {
            id: s.id,
            slug: s.slug,
            serviceType: s.serviceType,
            durationMinutes: s.durationMinutes,
            priceUzs: s.priceUzs,
            priceNoteMode: s.priceNoteMode,
            isDemo: s.isDemo,
            name: t.item?.name ?? s.slug,
            shortDescription: t.item?.shortDescription ?? '',
            description: t.item?.description ?? '',
            supportedTools: t.item?.supportedTools ?? '',
            turnaroundNote: t.item?.turnaroundNote ?? '',
            isFallback: t.isFallback,
          };
        }),
      });
    } catch (error) {
      console.error('Failed to load bootstrap data:', error);
      res.status(500).json({ error: 'Failed to load store data.' });
    }
  });

  // Public catalog search & filtering
  router.get('/public/products', async (req: Request, res: Response) => {
    const locale = parseLocaleParam(req.query.locale);
    const categorySlug = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const purpose = typeof req.query.purpose === 'string' ? req.query.purpose.trim() : '';
    const size = typeof req.query.size === 'string' ? req.query.size.trim() : '';
    const inStockOnly = req.query.inStock === 'true';
    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : null;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'featured';

    try {
      await ensureSeeded();

      const allProducts = await db.query.products.findMany({
        where: eq(products.isActive, true),
        with: {
          translations: true,
          images: { orderBy: [asc(productImages.sortOrder)] },
          category: { with: { translations: true } },
        },
      });

      let filtered = allProducts.filter((p) => {
        if (categorySlug && p.category.slug !== categorySlug) return false;
        if (purpose && p.purpose !== purpose) return false;
        if (size && p.bladeSizeInches !== size) return false;
        if (inStockOnly && !p.inStock) return false;
        if (minPrice !== null && !Number.isNaN(minPrice) && p.priceUzs < minPrice) return false;
        if (maxPrice !== null && !Number.isNaN(maxPrice) && p.priceUzs > maxPrice) return false;
        if (search) {
          const hay = [
            p.sku,
            p.steelType,
            p.bladeSizeInches,
            ...p.translations.map((tr) => `${tr.name} ${tr.shortDescription}`),
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      });

      filtered = filtered.sort((a, b) => {
        if (sort === 'price_asc') return a.priceUzs - b.priceUzs;
        if (sort === 'price_desc') return b.priceUzs - a.priceUzs;
        if (sort === 'newest') return b.id - a.id;
        // 'featured' default
        if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
        return a.sortOrder - b.sortOrder || b.id - a.id;
      });

      const availableSizes = Array.from(
        new Set(allProducts.map((p) => p.bladeSizeInches).filter(Boolean))
      ).sort();

      res.json({
        items: filtered.map((p) => {
          const t = pickTranslation(p.translations, locale);
          const ct = pickTranslation(p.category.translations, locale);
          return {
            id: p.id,
            slug: p.slug,
            sku: p.sku,
            categoryId: p.categoryId,
            categorySlug: p.category.slug,
            categoryName: ct.item?.name ?? p.category.slug,
            priceUzs: p.priceUzs,
            inStock: p.inStock,
            isFeatured: p.isFeatured,
            isDemo: p.isDemo,
            bladeSizeInches: p.bladeSizeInches,
            steelType: p.steelType,
            purpose: p.purpose,
            handleType: p.handleType,
            name: t.item?.name ?? p.sku,
            shortDescription: t.item?.shortDescription ?? '',
            images: p.images,
            isFallback: t.isFallback,
          };
        }),
        availableSizes,
      });
    } catch (error) {
      console.error('Failed to query products:', error);
      res.status(500).json({ error: 'Failed to load catalog.' });
    }
  });

  // Public product detail by slug
  router.get('/public/products/:slug', async (req: Request, res: Response) => {
    const locale = parseLocaleParam(req.query.locale);
    const slug = String(req.params.slug ?? '').trim();
    try {
      await ensureSeeded();

      const product = await db.query.products.findFirst({
        where: and(eq(products.slug, slug), eq(products.isActive, true)),
        with: {
          translations: true,
          images: { orderBy: [asc(productImages.sortOrder)] },
          category: { with: { translations: true } },
        },
      });

      if (!product) {
        res.status(404).json({ error: 'Product not found' });
        return;
      }

      const t = pickTranslation(product.translations, locale);
      const ct = pickTranslation(product.category.translations, locale);

      res.json({
        id: product.id,
        slug: product.slug,
        sku: product.sku,
        categoryId: product.categoryId,
        categorySlug: product.category.slug,
        categoryName: ct.item?.name ?? product.category.slug,
        priceUzs: product.priceUzs,
        inStock: product.inStock,
        isFeatured: product.isFeatured,
        isDemo: product.isDemo,
        bladeSizeInches: product.bladeSizeInches,
        steelType: product.steelType,
        purpose: product.purpose,
        handleType: product.handleType,
        name: t.item?.name ?? product.sku,
        shortDescription: t.item?.shortDescription ?? '',
        description: t.item?.description ?? '',
        specsJson: t.item?.specsJson ?? [],
        warrantyNote: t.item?.warrantyNote ?? '',
        seoTitle: t.item?.seoTitle ?? '',
        seoDescription: t.item?.seoDescription ?? '',
        images: product.images,
        isFallback: t.isFallback,
      });
    } catch (error) {
      console.error('Failed to load product detail:', error);
      res.status(500).json({ error: 'Failed to load product.' });
    }
  });

  // Public available slots in Asia/Tashkent for a service + date
  router.get('/public/slots', async (req: Request, res: Response) => {
    const serviceId = Number(req.query.serviceId);
    const dateLocal = typeof req.query.date === 'string' ? req.query.date.trim() : '';

    if (!Number.isInteger(serviceId) || serviceId <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(dateLocal)) {
      res.status(400).json({ error: 'Valid serviceId and date (YYYY-MM-DD) are required.' });
      return;
    }

    try {
      await ensureSeeded();

      const srvRows = await db
        .select()
        .from(services)
        .where(and(eq(services.id, serviceId), eq(services.isActive, true)))
        .limit(1);
      const service = srvRows[0];
      if (!service) {
        res.status(404).json({ error: 'Service not found.' });
        return;
      }

      const dayOfWeek = getDayOfWeekForLocalDate(dateLocal);
      const [scheduleRows, exceptionRows, bookingRows] = await Promise.all([
        db.select().from(workSchedules).where(eq(workSchedules.dayOfWeek, dayOfWeek)).limit(1),
        db.select().from(scheduleExceptions).where(eq(scheduleExceptions.dateLocal, dateLocal)),
        db
          .select({
            startAt: bookings.startAt,
            endAt: bookings.endAt,
            status: bookings.status,
          })
          .from(bookings)
          .where(eq(bookings.dateLocal, dateLocal)),
      ]);

      const slots = computeAvailableSlots({
        dateLocal,
        durationMinutes: service.durationMinutes,
        schedule: scheduleRows[0],
        exceptions: exceptionRows,
        existingBookings: bookingRows,
      });

      res.json({
        timezone: 'Asia/Tashkent',
        dateLocal,
        serviceId: service.id,
        durationMinutes: service.durationMinutes,
        slots,
      });
    } catch (error) {
      console.error('Failed to compute available slots:', error);
      res.status(500).json({ error: 'Failed to load available time slots.' });
    }
  });

  // Create Order (Server-authoritative pricing & stock validation + Telegram dispatch)
  router.post('/orders', orderLimiter, async (req: Request, res: Response) => {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten(),
      });
      return;
    }

    const data = parsed.data;
    const productIds = Array.from(new Set(data.items.map((i) => i.productId)));

    try {
      const dbProducts = await db.query.products.findMany({
        where: inArray(products.id, productIds),
        with: { translations: true },
      });

      const catalogMap = new Map(
        dbProducts.map((p) => {
          const tr = pickTranslation(p.translations, data.locale);
          return [
            p.id,
            {
              id: p.id,
              sku: p.sku,
              name: tr.item?.name ?? p.sku,
              priceUzs: p.priceUzs,
              inStock: p.inStock,
              isActive: p.isActive,
            },
          ];
        })
      );

      const calculated = calculateOrderTotals(data.items, catalogMap);
      const orderNumber = generateReferenceNumber('SW');

      const createdOrder = await db.transaction(async (tx) => {
        const [orderRow] = await tx
          .insert(orders)
          .values({
            orderNumber,
            locale: data.locale,
            status: 'NEW',
            deliveryMethod: data.deliveryMethod,
            customerName: data.customerName,
            customerPhone: data.customerPhone,
            region: data.deliveryMethod === 'DELIVERY' ? data.region : '',
            city: data.deliveryMethod === 'DELIVERY' ? data.city : '',
            address: data.deliveryMethod === 'DELIVERY' ? data.address : '',
            comment: data.comment,
            subtotalUzs: calculated.subtotalUzs,
            totalUzs: calculated.totalUzs,
          })
          .returning();

        await tx.insert(orderItems).values(
          calculated.lines.map((line) => ({
            orderId: orderRow.id,
            productId: line.productId,
            productSkuSnapshot: line.productSkuSnapshot,
            productNameSnapshot: line.productNameSnapshot,
            unitPriceUzsSnapshot: line.unitPriceUzsSnapshot,
            quantity: line.quantity,
            lineTotalUzs: line.lineTotalUzs,
          }))
        );

        return orderRow;
      });

      const tgMessage = formatOrderTelegramMessage({
        orderNumber: createdOrder.orderNumber,
        customerName: createdOrder.customerName,
        customerPhone: createdOrder.customerPhone,
        deliveryMethod: data.deliveryMethod,
        region: createdOrder.region,
        city: createdOrder.city,
        address: createdOrder.address,
        comment: createdOrder.comment,
        totalUzs: createdOrder.totalUzs,
        items: calculated.lines,
      });

      const notification = await dispatchAndLogTelegramNotification({
        entityType: 'ORDER',
        entityId: createdOrder.id,
        referenceNumber: createdOrder.orderNumber,
        payloadText: tgMessage,
      });

      res.status(201).json({
        orderNumber: createdOrder.orderNumber,
        status: createdOrder.status,
        totalUzs: createdOrder.totalUzs,
        items: calculated.lines,
        telegramStatus: notification.status,
      });
    } catch (error) {
      if (error instanceof OrderPricingError) {
        res.status(400).json({ error: error.message, code: error.code });
        return;
      }
      console.error('Failed to create order:', error);
      res.status(500).json({ error: 'Failed to create order.' });
    }
  });

  // Create Booking (Transaction + DB unique lock protection against concurrent double-booking)
  router.post('/bookings', bookingLimiter, async (req: Request, res: Response) => {
    const parsed = createBookingSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten(),
      });
      return;
    }

    const data = parsed.data;

    try {
      const srv = await db.query.services.findFirst({
        where: and(eq(services.id, data.serviceId), eq(services.isActive, true)),
        with: { translations: true },
      });

      if (!srv) {
        res.status(404).json({ error: 'Selected service is not available.' });
        return;
      }

      const srvTranslation = pickTranslation(srv.translations, data.locale);
      const serviceNameSnapshot = srvTranslation.item?.name ?? srv.slug;
      const dayOfWeek = getDayOfWeekForLocalDate(data.dateLocal);

      const createdBooking = await db.transaction(async (tx) => {
        const [scheduleRows, exceptionRows, bookingRows] = await Promise.all([
          tx.select().from(workSchedules).where(eq(workSchedules.dayOfWeek, dayOfWeek)).limit(1),
          tx.select().from(scheduleExceptions).where(eq(scheduleExceptions.dateLocal, data.dateLocal)),
          tx
            .select({
              startAt: bookings.startAt,
              endAt: bookings.endAt,
              status: bookings.status,
            })
            .from(bookings)
            .where(eq(bookings.dateLocal, data.dateLocal)),
        ]);

        const available = computeAvailableSlots({
          dateLocal: data.dateLocal,
          durationMinutes: srv.durationMinutes,
          schedule: scheduleRows[0],
          exceptions: exceptionRows,
          existingBookings: bookingRows,
        });

        const matchingSlot = available.find((s) => s.startTimeLocal === data.startTimeLocal);
        if (!matchingSlot) {
          throw new Error('SLOT_UNAVAILABLE');
        }

        const startAt = tashkentDateTimeToUtc(data.dateLocal, matchingSlot.startTimeLocal);
        const endAt = new Date(startAt.getTime() + srv.durationMinutes * 60_000);
        const lockTimestamps = buildSlotLockTimestamps(
          data.dateLocal,
          matchingSlot.startTimeLocal,
          srv.durationMinutes
        );
        const bookingNumber = generateReferenceNumber('BK');

        const [bookingRow] = await tx
          .insert(bookings)
          .values({
            bookingNumber,
            serviceId: srv.id,
            serviceNameSnapshot,
            durationMinutesSnapshot: srv.durationMinutes,
            locale: data.locale,
            dateLocal: data.dateLocal,
            startTimeLocal: matchingSlot.startTimeLocal,
            endTimeLocal: matchingSlot.endTimeLocal,
            startAt,
            endAt,
            status: 'PENDING',
            customerName: data.customerName,
            customerPhone: data.customerPhone,
            toolModel: data.toolModel,
            problemDescription: data.problemDescription,
          })
          .returning();

        // PostgreSQL unique index on slot_start_at prevents simultaneous race double-bookings
        await tx.insert(bookingSlotLocks).values(
          lockTimestamps.map((ts) => ({
            bookingId: bookingRow.id,
            slotStartAt: ts,
          }))
        );

        return bookingRow;
      });

      const tgMessage = formatBookingTelegramMessage({
        bookingNumber: createdBooking.bookingNumber,
        serviceName: createdBooking.serviceNameSnapshot,
        dateLocal: createdBooking.dateLocal,
        startTimeLocal: createdBooking.startTimeLocal,
        endTimeLocal: createdBooking.endTimeLocal,
        customerName: createdBooking.customerName,
        customerPhone: createdBooking.customerPhone,
        toolModel: createdBooking.toolModel,
        problemDescription: createdBooking.problemDescription,
      });

      const notification = await dispatchAndLogTelegramNotification({
        entityType: 'BOOKING',
        entityId: createdBooking.id,
        referenceNumber: createdBooking.bookingNumber,
        payloadText: tgMessage,
      });

      res.status(201).json({
        bookingNumber: createdBooking.bookingNumber,
        serviceName: createdBooking.serviceNameSnapshot,
        dateLocal: createdBooking.dateLocal,
        startTimeLocal: createdBooking.startTimeLocal,
        endTimeLocal: createdBooking.endTimeLocal,
        timezone: 'Asia/Tashkent',
        status: createdBooking.status,
        telegramStatus: notification.status,
      });
    } catch (error) {
      if (
        (error instanceof Error && error.message === 'SLOT_UNAVAILABLE') ||
        isPgUniqueViolation(error)
      ) {
        res.status(409).json({
          error: 'This time slot is no longer available.',
          code: 'SLOT_CONFLICT',
        });
        return;
      }
      console.error('Failed to create booking:', error);
      res.status(500).json({ error: 'Failed to create booking.' });
    }
  });

  // ===========================================================================
  // ADMIN AUTHENTICATION (Email + Argon2id + jose HttpOnly cookie)
  // ===========================================================================
  router.post(
    '/admin/login',
    setAdminNoStoreHeaders,
    adminLoginLimiter,
    verifyAdminCsrf,
    async (req: Request, res: Response) => {
      const configResult = getSessionConfig();
      if (!configResult.ok) {
        console.error(
          `[auth] Missing or invalid environment variable: ${configResult.missingOrInvalidVar} (${configResult.reason})`
        );
        res.status(503).json({ error: 'Sign-in is temporarily unavailable. Please try again later.' });
        return;
      }

      const rawEmail = typeof req.body?.email === 'string' ? req.body.email : '';
      const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
      if (!rawEmail.trim() || !rawPassword || Buffer.byteLength(rawPassword, 'utf8') > 1024) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      try {
        const [user] = await withTimeout(
          db
            .select({ email: users.email, passwordHash: users.passwordHash })
            .from(users)
            .where(
              and(
                eq(users.email, normalizeEmail(rawEmail)),
                eq(users.role, 'ADMIN'),
                eq(users.isActive, true)
              )
            )
            .limit(1),
          5_000,
          'admin-login-user'
        );
        const valid = await withTimeout(verifyPassword(user?.passwordHash ?? null, rawPassword), 10_000, 'admin-login-verify');

        if (!valid || !user) {
          res.status(401).json({ error: 'Invalid email or password.' });
          return;
        }

        const token = await withTimeout(
          signAdminSession(user.email, configResult.config),
          5_000,
          'admin-login-sign'
        );

        const secure = isSecureCookieContext(req);
        res.setHeader('Set-Cookie', serializeSessionCookie(token, secure));
        res.json({
          ok: true,
          admin: {
            email: user.email,
            role: 'ADMIN' as const,
          },
        });
      } catch (error) {
        console.error(
          '[auth] Admin login error:',
          error instanceof Error ? error.message : 'Unknown error'
        );
        res.status(500).json({ error: 'Unable to verify sign-in. Please try again.' });
      }
    }
  );

  router.post(
    '/admin/logout',
    setAdminNoStoreHeaders,
    verifyAdminCsrf,
    (req: Request, res: Response) => {
      const secure = isSecureCookieContext(req);
      res.setHeader('Set-Cookie', serializeClearSessionCookie(secure));
      res.json({ ok: true });
    }
  );

  // ===========================================================================
  // ADMIN ROUTES (Protected by HttpOnly signed session cookie + CSRF check)
  // ===========================================================================
  router.use('/admin', setAdminNoStoreHeaders, requireAdmin, verifyAdminCsrf);

  router.get('/admin/me', (req: AuthRequest, res: Response) => {
    res.json({
      admin: req.adminUser,
      telegramConfigured: isTelegramConfigured(),
    });
  });

  // Image Upload (Magic-byte verified)
  router.post('/admin/upload', uploadMiddleware.single('file'), async (req: AuthRequest, res: Response) => {
    if (!req.file) {
      res.status(400).json({ error: 'No image file provided.' });
      return;
    }
    try {
      const saved = await saveValidatedUploadedImage(req.file.buffer);
      res.status(201).json(saved);
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Invalid uploaded image.',
      });
    }
  });

  // Admin Categories CRUD
  router.get('/admin/categories', async (_req: AuthRequest, res: Response) => {
    try {
      await ensureSeeded();
      const rows = await db.query.categories.findMany({
        orderBy: [asc(categories.sortOrder), asc(categories.id)],
        with: { translations: true },
      });
      res.json(rows);
    } catch (error) {
      console.error('Admin categories fetch error:', error);
      res.status(500).json({ error: 'Failed to load categories.' });
    }
  });

  router.post('/admin/categories', async (req: AuthRequest, res: Response) => {
    const parsed = categoryUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid category payload', details: parsed.error.flatten() });
      return;
    }
    const data = parsed.data;
    try {
      const created = await db.transaction(async (tx) => {
        const [cat] = await tx
          .insert(categories)
          .values({
            slug: data.slug,
            sortOrder: data.sortOrder,
            isActive: data.isActive,
          })
          .returning();
        await tx.insert(categoryTranslations).values(
          data.translations.map((t) => ({
            categoryId: cat.id,
            locale: t.locale,
            name: t.name,
            description: t.description,
            seoTitle: t.seoTitle,
            seoDescription: t.seoDescription,
          }))
        );
        return cat;
      });
      res.status(201).json(created);
    } catch (error) {
      if (isPgUniqueViolation(error)) {
        res.status(409).json({ error: 'Category slug already exists.' });
        return;
      }
      console.error('Create category error:', error);
      res.status(500).json({ error: 'Failed to create category.' });
    }
  });

  router.put('/admin/categories/:id', async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const parsed = categoryUpsertSchema.safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: 'Invalid category payload' });
      return;
    }
    const data = parsed.data;
    try {
      await db.transaction(async (tx) => {
        await tx
          .update(categories)
          .set({
            slug: data.slug,
            sortOrder: data.sortOrder,
            isActive: data.isActive,
            updatedAt: new Date(),
          })
          .where(eq(categories.id, id));
        await tx.delete(categoryTranslations).where(eq(categoryTranslations.categoryId, id));
        await tx.insert(categoryTranslations).values(
          data.translations.map((t) => ({
            categoryId: id,
            locale: t.locale,
            name: t.name,
            description: t.description,
            seoTitle: t.seoTitle,
            seoDescription: t.seoDescription,
          }))
        );
      });
      res.json({ ok: true });
    } catch (error) {
      console.error('Update category error:', error);
      res.status(500).json({ error: 'Failed to update category.' });
    }
  });

  router.delete('/admin/categories/:id', async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid category id' });
      return;
    }
    try {
      await db.delete(categories).where(eq(categories.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('Delete category error:', error);
      res.status(409).json({ error: 'Cannot delete category that still has products assigned.' });
    }
  });

  // Admin Products CRUD
  router.get('/admin/products', async (_req: AuthRequest, res: Response) => {
    try {
      await ensureSeeded();
      const rows = await db.query.products.findMany({
        orderBy: [asc(products.sortOrder), desc(products.id)],
        with: {
          translations: true,
          images: { orderBy: [asc(productImages.sortOrder)] },
        },
      });
      res.json(rows);
    } catch (error) {
      console.error('Admin products fetch error:', error);
      res.status(500).json({ error: 'Failed to load products.' });
    }
  });

  router.post('/admin/products', async (req: AuthRequest, res: Response) => {
    const parsed = productUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid product payload', details: parsed.error.flatten() });
      return;
    }
    const data = parsed.data;
    try {
      const created = await db.transaction(async (tx) => {
        const [prod] = await tx
          .insert(products)
          .values({
            slug: data.slug,
            sku: data.sku,
            categoryId: data.categoryId,
            priceUzs: data.priceUzs,
            inStock: data.inStock,
            isFeatured: data.isFeatured,
            isDemo: data.isDemo,
            isActive: data.isActive,
            bladeSizeInches: data.bladeSizeInches,
            steelType: data.steelType,
            purpose: data.purpose,
            handleType: data.handleType,
            sortOrder: data.sortOrder,
          })
          .returning();

        await tx.insert(productTranslations).values(
          data.translations.map((t) => ({
            productId: prod.id,
            locale: t.locale,
            name: t.name,
            shortDescription: t.shortDescription,
            description: t.description,
            specsJson: t.specsJson,
            warrantyNote: t.warrantyNote,
            seoTitle: t.seoTitle,
            seoDescription: t.seoDescription,
          }))
        );

        if (data.images.length > 0) {
          await tx.insert(productImages).values(
            data.images.map((img, idx) => ({
              productId: prod.id,
              url: img.url,
              alt: img.alt,
              sortOrder: img.sortOrder ?? idx,
            }))
          );
        }

        return prod;
      });
      res.status(201).json(created);
    } catch (error) {
      if (isPgUniqueViolation(error)) {
        res.status(409).json({ error: 'Product slug or SKU already exists.' });
        return;
      }
      console.error('Create product error:', error);
      res.status(500).json({ error: 'Failed to create product.' });
    }
  });

  router.put('/admin/products/:id', async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const parsed = productUpsertSchema.safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: 'Invalid product payload', details: parsed.success ? null : parsed.error.flatten() });
      return;
    }
    const data = parsed.data;
    try {
      await db.transaction(async (tx) => {
        await tx
          .update(products)
          .set({
            slug: data.slug,
            sku: data.sku,
            categoryId: data.categoryId,
            priceUzs: data.priceUzs,
            inStock: data.inStock,
            isFeatured: data.isFeatured,
            isDemo: data.isDemo,
            isActive: data.isActive,
            bladeSizeInches: data.bladeSizeInches,
            steelType: data.steelType,
            purpose: data.purpose,
            handleType: data.handleType,
            sortOrder: data.sortOrder,
            updatedAt: new Date(),
          })
          .where(eq(products.id, id));

        await tx.delete(productTranslations).where(eq(productTranslations.productId, id));
        await tx.insert(productTranslations).values(
          data.translations.map((t) => ({
            productId: id,
            locale: t.locale,
            name: t.name,
            shortDescription: t.shortDescription,
            description: t.description,
            specsJson: t.specsJson,
            warrantyNote: t.warrantyNote,
            seoTitle: t.seoTitle,
            seoDescription: t.seoDescription,
          }))
        );

        await tx.delete(productImages).where(eq(productImages.productId, id));
        if (data.images.length > 0) {
          await tx.insert(productImages).values(
            data.images.map((img, idx) => ({
              productId: id,
              url: img.url,
              alt: img.alt,
              sortOrder: img.sortOrder ?? idx,
            }))
          );
        }
      });
      res.json({ ok: true });
    } catch (error) {
      if (isPgUniqueViolation(error)) {
        res.status(409).json({ error: 'Product slug or SKU already exists.' });
        return;
      }
      console.error('Update product error:', error);
      res.status(500).json({ error: 'Failed to update product.' });
    }
  });

  router.delete('/admin/products/:id', async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid product id' });
      return;
    }
    try {
      const deleted = await db.delete(products).where(eq(products.id, id)).returning({ id: products.id });
      if (deleted.length === 0) {
        res.status(404).json({ error: 'Product not found.' });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      console.error('Delete product error:', error);
      res.status(500).json({ error: 'Failed to delete product.' });
    }
  });

  // Admin Orders
  router.get('/admin/orders', async (_req: AuthRequest, res: Response) => {
    try {
      const [orderRows, notifRows] = await Promise.all([
        db.query.orders.findMany({
          orderBy: [desc(orders.createdAt)],
          with: { items: true },
        }),
        db
          .select()
          .from(telegramNotifications)
          .where(eq(telegramNotifications.entityType, 'ORDER'))
          .orderBy(desc(telegramNotifications.createdAt)),
      ]);

      res.json(
        orderRows.map((o) => ({
          ...o,
          notifications: notifRows.filter((n) => n.entityId === o.id),
        }))
      );
    } catch (error) {
      console.error('Admin orders fetch error:', error);
      res.status(500).json({ error: 'Failed to load orders.' });
    }
  });

  router.patch('/admin/orders/:id/status', async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const status = String(req.body?.status ?? '');
    const allowed = ['NEW', 'CONFIRMED', 'SHIPPED', 'COMPLETED', 'CANCELLED'];
    if (!Number.isInteger(id) || id <= 0 || !allowed.includes(status)) {
      res.status(400).json({ error: 'Invalid order status' });
      return;
    }
    try {
      const [updated] = await db
        .update(orders)
        .set({ status, updatedAt: new Date() })
        .where(eq(orders.id, id))
        .returning();
      if (!updated) {
        res.status(404).json({ error: 'Order not found' });
        return;
      }
      res.json(updated);
    } catch (error) {
      console.error('Update order status error:', error);
      res.status(500).json({ error: 'Failed to update order status.' });
    }
  });

  // Admin Services CRUD
  router.get('/admin/services', async (_req: AuthRequest, res: Response) => {
    try {
      await ensureSeeded();
      const rows = await db.query.services.findMany({
        orderBy: [asc(services.sortOrder), asc(services.id)],
        with: { translations: true },
      });
      res.json(rows);
    } catch (error) {
      console.error('Admin services fetch error:', error);
      res.status(500).json({ error: 'Failed to load services.' });
    }
  });

  router.post('/admin/services', async (req: AuthRequest, res: Response) => {
    const parsed = serviceUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid service payload', details: parsed.error.flatten() });
      return;
    }
    const data = parsed.data;
    try {
      const created = await db.transaction(async (tx) => {
        const [srv] = await tx
          .insert(services)
          .values({
            slug: data.slug,
            serviceType: data.serviceType,
            durationMinutes: data.durationMinutes,
            priceUzs: data.priceUzs,
            priceNoteMode: data.priceNoteMode,
            isDemo: data.isDemo,
            isActive: data.isActive,
            sortOrder: data.sortOrder,
          })
          .returning();
        await tx.insert(serviceTranslations).values(
          data.translations.map((t) => ({
            serviceId: srv.id,
            locale: t.locale,
            name: t.name,
            shortDescription: t.shortDescription,
            description: t.description,
            supportedTools: t.supportedTools,
            turnaroundNote: t.turnaroundNote,
            seoTitle: t.seoTitle,
            seoDescription: t.seoDescription,
          }))
        );
        return srv;
      });
      res.status(201).json(created);
    } catch (error) {
      if (isPgUniqueViolation(error)) {
        res.status(409).json({ error: 'Service slug already exists.' });
        return;
      }
      console.error('Create service error:', error);
      res.status(500).json({ error: 'Failed to create service.' });
    }
  });

  router.put('/admin/services/:id', async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const parsed = serviceUpsertSchema.safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: 'Invalid service payload' });
      return;
    }
    const data = parsed.data;
    try {
      await db.transaction(async (tx) => {
        await tx
          .update(services)
          .set({
            slug: data.slug,
            serviceType: data.serviceType,
            durationMinutes: data.durationMinutes,
            priceUzs: data.priceUzs,
            priceNoteMode: data.priceNoteMode,
            isDemo: data.isDemo,
            isActive: data.isActive,
            sortOrder: data.sortOrder,
            updatedAt: new Date(),
          })
          .where(eq(services.id, id));
        await tx.delete(serviceTranslations).where(eq(serviceTranslations.serviceId, id));
        await tx.insert(serviceTranslations).values(
          data.translations.map((t) => ({
            serviceId: id,
            locale: t.locale,
            name: t.name,
            shortDescription: t.shortDescription,
            description: t.description,
            supportedTools: t.supportedTools,
            turnaroundNote: t.turnaroundNote,
            seoTitle: t.seoTitle,
            seoDescription: t.seoDescription,
          }))
        );
      });
      res.json({ ok: true });
    } catch (error) {
      console.error('Update service error:', error);
      res.status(500).json({ error: 'Failed to update service.' });
    }
  });

  router.delete('/admin/services/:id', async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid service id' });
      return;
    }
    try {
      await db.delete(services).where(eq(services.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('Delete service error:', error);
      res.status(409).json({ error: 'Cannot delete service that has existing bookings.' });
    }
  });

  // Admin Schedule & Exceptions
  router.get('/admin/schedule', async (_req: AuthRequest, res: Response) => {
    try {
      await ensureSeeded();
      const [weekly, exceptions] = await Promise.all([
        db.select().from(workSchedules).orderBy(asc(workSchedules.dayOfWeek)),
        db.select().from(scheduleExceptions).orderBy(asc(scheduleExceptions.dateLocal)),
      ]);
      res.json({ weekly, exceptions });
    } catch (error) {
      console.error('Admin schedule fetch error:', error);
      res.status(500).json({ error: 'Failed to load schedule.' });
    }
  });

  router.put('/admin/schedule', async (req: AuthRequest, res: Response) => {
    const items = Array.isArray(req.body?.weekly) ? req.body.weekly : null;
    if (!items) {
      res.status(400).json({ error: 'Expected weekly array' });
      return;
    }
    const parsedItems: Array<ReturnType<typeof workScheduleItemSchema.parse>> = [];
    for (const raw of items) {
      const p = workScheduleItemSchema.safeParse(raw);
      if (!p.success) {
        res.status(400).json({ error: 'Invalid schedule item', details: p.error.flatten() });
        return;
      }
      parsedItems.push(p.data);
    }

    try {
      await db.transaction(async (tx) => {
        for (const item of parsedItems) {
          await tx
            .insert(workSchedules)
            .values({
              dayOfWeek: item.dayOfWeek,
              isWorking: item.isWorking,
              startTime: item.startTime,
              endTime: item.endTime,
              breakStart: item.breakStart,
              breakEnd: item.breakEnd,
              isDemo: item.isDemo,
            })
            .onConflictDoUpdate({
              target: workSchedules.dayOfWeek,
              set: {
                isWorking: item.isWorking,
                startTime: item.startTime,
                endTime: item.endTime,
                breakStart: item.breakStart,
                breakEnd: item.breakEnd,
                isDemo: item.isDemo,
              },
            });
        }
      });
      res.json({ ok: true });
    } catch (error) {
      console.error('Update weekly schedule error:', error);
      res.status(500).json({ error: 'Failed to save schedule.' });
    }
  });

  router.post('/admin/schedule/exceptions', async (req: AuthRequest, res: Response) => {
    const parsed = scheduleExceptionCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid exception payload', details: parsed.error.flatten() });
      return;
    }
    try {
      const [created] = await db
        .insert(scheduleExceptions)
        .values({
          dateLocal: parsed.data.dateLocal,
          isClosedAllDay: parsed.data.isClosedAllDay,
          startTime: parsed.data.isClosedAllDay ? null : (parsed.data.startTime ?? null),
          endTime: parsed.data.isClosedAllDay ? null : (parsed.data.endTime ?? null),
          reason: parsed.data.reason,
        })
        .returning();
      res.status(201).json(created);
    } catch (error) {
      console.error('Create exception error:', error);
      res.status(500).json({ error: 'Failed to create schedule exception.' });
    }
  });

  router.delete('/admin/schedule/exceptions/:id', async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid exception id' });
      return;
    }
    try {
      await db.delete(scheduleExceptions).where(eq(scheduleExceptions.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('Delete exception error:', error);
      res.status(500).json({ error: 'Failed to delete schedule exception.' });
    }
  });

  // Admin Bookings (View, Confirm, Complete, Cancel releasing slot locks, Reschedule atomically)
  router.get('/admin/bookings', async (_req: AuthRequest, res: Response) => {
    try {
      const [rows, notifRows] = await Promise.all([
        db.select().from(bookings).orderBy(desc(bookings.dateLocal), asc(bookings.startTimeLocal)),
        db
          .select()
          .from(telegramNotifications)
          .where(eq(telegramNotifications.entityType, 'BOOKING'))
          .orderBy(desc(telegramNotifications.createdAt)),
      ]);
      res.json(
        rows.map((b) => ({
          ...b,
          notifications: notifRows.filter((n) => n.entityId === b.id),
        }))
      );
    } catch (error) {
      console.error('Admin bookings fetch error:', error);
      res.status(500).json({ error: 'Failed to load bookings.' });
    }
  });

  router.patch('/admin/bookings/:id', async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid booking id' });
      return;
    }

    const parsed = adminBookingUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }
    const { status: nextStatus, dateLocal: nextDateLocal, startTimeLocal: nextStartTimeLocal, adminNote } = parsed.data;

    try {
      const updated = await db.transaction(async (tx) => {
        const existingRows = await tx.select().from(bookings).where(eq(bookings.id, id)).limit(1);
        const existing = existingRows[0];
        if (!existing) {
          throw new Error('NOT_FOUND');
        }

        const effectiveStatus = nextStatus ?? existing.status;

        // If cancelled -> remove slot locks immediately so time becomes bookable again
        if (effectiveStatus === 'CANCELLED') {
          await tx.delete(bookingSlotLocks).where(eq(bookingSlotLocks.bookingId, existing.id));
          const [row] = await tx
            .update(bookings)
            .set({
              status: 'CANCELLED',
              adminNote: adminNote ?? existing.adminNote,
              updatedAt: new Date(),
            })
            .where(eq(bookings.id, existing.id))
            .returning();
          return row;
        }

        // If rescheduling date/time -> atomically replace slot locks
        if (
          nextDateLocal &&
          nextStartTimeLocal &&
          (nextDateLocal !== existing.dateLocal || nextStartTimeLocal !== existing.startTimeLocal)
        ) {
          const targetDayOfWeek = getDayOfWeekForLocalDate(nextDateLocal);
          const [scheduleRows, exceptionRows, bookingRows] = await Promise.all([
            tx.select().from(workSchedules).where(eq(workSchedules.dayOfWeek, targetDayOfWeek)).limit(1),
            tx.select().from(scheduleExceptions).where(eq(scheduleExceptions.dateLocal, nextDateLocal)),
            tx
              .select({ id: bookings.id, startAt: bookings.startAt, endAt: bookings.endAt, status: bookings.status })
              .from(bookings)
              .where(eq(bookings.dateLocal, nextDateLocal)),
          ]);
          const matchingSlot = computeAvailableSlots({
            dateLocal: nextDateLocal,
            durationMinutes: existing.durationMinutesSnapshot,
            schedule: scheduleRows[0],
            exceptions: exceptionRows,
            existingBookings: bookingRows
              .filter((booking) => booking.id !== existing.id)
              .map(({ startAt, endAt, status }) => ({ startAt, endAt, status })),
          }).find((slot) => slot.startTimeLocal === nextStartTimeLocal);
          if (!matchingSlot) {
            throw new Error('SLOT_UNAVAILABLE');
          }

          await tx.delete(bookingSlotLocks).where(eq(bookingSlotLocks.bookingId, existing.id));

          const startAt = tashkentDateTimeToUtc(nextDateLocal, matchingSlot.startTimeLocal);
          const endAt = new Date(startAt.getTime() + existing.durationMinutesSnapshot * 60_000);

          const locks = buildSlotLockTimestamps(
            nextDateLocal,
            matchingSlot.startTimeLocal,
            existing.durationMinutesSnapshot
          );
          await tx.insert(bookingSlotLocks).values(
            locks.map((ts) => ({
              bookingId: existing.id,
              slotStartAt: ts,
            }))
          );

          const [row] = await tx
            .update(bookings)
            .set({
              dateLocal: nextDateLocal,
              startTimeLocal: matchingSlot.startTimeLocal,
              endTimeLocal: matchingSlot.endTimeLocal,
              startAt,
              endAt,
              status: effectiveStatus,
              adminNote: adminNote ?? existing.adminNote,
              updatedAt: new Date(),
            })
            .where(eq(bookings.id, existing.id))
            .returning();
          return row;
        }

        // Simple status / note update (if re-activating a cancelled booking, re-lock slots)
        if (existing.status === 'CANCELLED' && effectiveStatus !== 'CANCELLED') {
          const locks = buildSlotLockTimestamps(
            existing.dateLocal,
            existing.startTimeLocal,
            existing.durationMinutesSnapshot
          );
          await tx.insert(bookingSlotLocks).values(
            locks.map((ts) => ({
              bookingId: existing.id,
              slotStartAt: ts,
            }))
          );
        }

        const [row] = await tx
          .update(bookings)
          .set({
            status: effectiveStatus,
            adminNote: adminNote ?? existing.adminNote,
            updatedAt: new Date(),
          })
          .where(eq(bookings.id, existing.id))
          .returning();
        return row;
      });

      res.json(updated);
    } catch (error) {
      if (error instanceof Error && error.message === 'NOT_FOUND') {
        res.status(404).json({ error: 'Booking not found' });
        return;
      }
      if (isPgUniqueViolation(error)) {
        res.status(409).json({ error: 'Target time slot is already occupied by another booking.' });
        return;
      }
      if (error instanceof Error && error.message === 'SLOT_UNAVAILABLE') {
        res.status(409).json({ error: 'Target time slot is outside working hours or no longer available.' });
        return;
      }
      console.error('Update booking error:', error);
      res.status(500).json({ error: 'Failed to update booking.' });
    }
  });

  // Admin Telegram Notifications & Retry
  router.get('/admin/notifications', async (_req: AuthRequest, res: Response) => {
    try {
      const rows = await db
        .select()
        .from(telegramNotifications)
        .orderBy(desc(telegramNotifications.createdAt))
        .limit(100);
      res.json({
        telegramConfigured: isTelegramConfigured(),
        items: rows,
      });
    } catch (error) {
      console.error('Admin notifications fetch error:', error);
      res.status(500).json({ error: 'Failed to load Telegram notifications.' });
    }
  });

  router.post('/admin/notifications/:id/retry', async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid notification id' });
      return;
    }
    try {
      const updated = await retryTelegramNotification(id);
      if (!updated) {
        res.status(404).json({ error: 'Notification not found' });
        return;
      }
      res.json(updated);
    } catch (error) {
      console.error('Retry Telegram error:', error);
      res.status(500).json({ error: 'Failed to retry Telegram notification.' });
    }
  });

  // Admin Store Settings & Multilingual Texts
  router.get('/admin/settings', async (_req: AuthRequest, res: Response) => {
    try {
      await ensureSeeded();
      const rows = await db.select().from(storeSettings).limit(1);
      res.json(rows[0] ?? null);
    } catch (error) {
      console.error('Admin settings fetch error:', error);
      res.status(500).json({ error: 'Failed to load store settings.' });
    }
  });

  router.put('/admin/settings', async (req: AuthRequest, res: Response) => {
    const parsed = storeSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid settings payload', details: parsed.error.flatten() });
      return;
    }
    try {
      await ensureSeeded();
      const existing = await db.select().from(storeSettings).limit(1);
      if (existing[0]) {
        const [updated] = await db
          .update(storeSettings)
          .set({
            ...parsed.data,
            updatedAt: new Date(),
          })
          .where(eq(storeSettings.id, existing[0].id))
          .returning();
        res.json(updated);
      } else {
        const [created] = await db.insert(storeSettings).values(parsed.data).returning();
        res.json(created);
      }
    } catch (error) {
      console.error('Update store settings error:', error);
      res.status(500).json({ error: 'Failed to save store settings.' });
    }
  });

  // Always return JSON 404 for unknown /api/* endpoints (never fall through to index.html)
  router.use((_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  return router;
}

