import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSlotLockTimestamps,
  computeAvailableSlots,
  getDayOfWeekForLocalDate,
  getTashkentNowParts,
  tashkentDateTimeToUtc,
} from './scheduling';
import { calculateOrderTotals, OrderPricingError } from './pricing';
import { createOrderSchema, formatUzs } from './validation';
import { pickTranslation } from './i18n';

test('tashkentDateTimeToUtc converts UTC+5 accurately to UTC', () => {
  const utc = tashkentDateTimeToUtc('2026-11-18', '10:00');
  assert.equal(utc.toISOString(), '2026-11-18T05:00:00.000Z');
});

test('getTashkentNowParts extracts correct local date across UTC midnight', () => {
  // 2026-11-17T20:30:00Z is 2026-11-18 01:30 in Asia/Tashkent (UTC+5)
  const parts = getTashkentNowParts(new Date('2026-11-17T20:30:00.000Z'));
  assert.equal(parts.dateLocal, '2026-11-18');
  assert.equal(parts.minutesSinceMidnight, 90);
});

test('computeAvailableSlots blocks past times, breaks, exceptions, and active bookings while ignoring cancelled', () => {
  const dateLocal = '2026-11-20';
  // 2026-11-20 is Friday (dayOfWeek = 5)
  assert.equal(getDayOfWeekForLocalDate(dateLocal), 5);

  const slots = computeAvailableSlots({
    dateLocal,
    durationMinutes: 45,
    schedule: {
      dayOfWeek: 5,
      isWorking: true,
      startTime: '10:00',
      endTime: '15:00',
      breakStart: '13:00',
      breakEnd: '14:00',
    },
    exceptions: [
      {
        dateLocal,
        isClosedAllDay: false,
        startTime: '10:00',
        endTime: '10:30',
      },
    ],
    existingBookings: [
      {
        startAt: tashkentDateTimeToUtc(dateLocal, '11:00'),
        endAt: tashkentDateTimeToUtc(dateLocal, '11:45'),
        status: 'CONFIRMED',
      },
      {
        // Cancelled booking must NOT block the 12:00 slot
        startAt: tashkentDateTimeToUtc(dateLocal, '12:00'),
        endAt: tashkentDateTimeToUtc(dateLocal, '12:45'),
        status: 'CANCELLED',
      },
    ],
    now: new Date('2026-11-19T12:00:00.000Z'),
  });

  const startTimes = slots.map((s) => s.startTimeLocal);
  // 10:00 blocked by exception 10:00-10:30
  assert.equal(startTimes.includes('10:00'), false);
  // 10:30 (10:30-11:15) overlaps active booking at 11:00
  assert.equal(startTimes.includes('10:30'), false);
  // 11:00 & 11:30 blocked by 11:00-11:45 booking
  assert.equal(startTimes.includes('11:00'), false);
  assert.equal(startTimes.includes('11:30'), false);
  // 12:00 is free because the booking there was CANCELLED!
  assert.equal(startTimes.includes('12:00'), true);
  // 12:30 (12:30-13:15) overlaps break 13:00-14:00
  assert.equal(startTimes.includes('12:30'), false);
  // 14:00 (14:00-14:45) is free
  assert.equal(startTimes.includes('14:00'), true);
});

test('computeAvailableSlots returns empty for past dates and closed all-day exceptions', () => {
  const pastSlots = computeAvailableSlots({
    dateLocal: '2026-11-17',
    durationMinutes: 30,
    schedule: {
      dayOfWeek: 2,
      isWorking: true,
      startTime: '10:00',
      endTime: '18:00',
      breakStart: null,
      breakEnd: null,
    },
    exceptions: [],
    existingBookings: [],
    now: new Date('2026-11-18T06:00:00.000Z'), // Nov 18 11:00 Tashkent
  });
  assert.deepEqual(pastSlots, []);

  const holidaySlots = computeAvailableSlots({
    dateLocal: '2026-11-25',
    durationMinutes: 30,
    schedule: {
      dayOfWeek: 3,
      isWorking: true,
      startTime: '10:00',
      endTime: '18:00',
      breakStart: null,
      breakEnd: null,
    },
    exceptions: [
      {
        dateLocal: '2026-11-25',
        isClosedAllDay: true,
        startTime: null,
        endTime: null,
      },
    ],
    existingBookings: [],
    now: new Date('2026-11-18T06:00:00.000Z'),
  });
  assert.deepEqual(holidaySlots, []);
});

test('buildSlotLockTimestamps creates discrete 15-minute lock blocks', () => {
  const locks = buildSlotLockTimestamps('2026-11-20', '10:00', 45);
  assert.equal(locks.length, 3);
  assert.equal(locks[0].toISOString(), '2026-11-20T05:00:00.000Z');
  assert.equal(locks[1].toISOString(), '2026-11-20T05:15:00.000Z');
  assert.equal(locks[2].toISOString(), '2026-11-20T05:30:00.000Z');
});

test('calculateOrderTotals computes integer UZS totals from DB catalog and rejects unavailable items', () => {
  const catalog = new Map([
    [
      1,
      {
        id: 1,
        sku: 'SW-600',
        name: 'SWORD Master 6.0',
        priceUzs: 950000,
        inStock: true,
        isActive: true,
      },
    ],
    [
      2,
      {
        id: 2,
        sku: 'SW-OUT',
        name: 'SWORD Out',
        priceUzs: 500000,
        inStock: false,
        isActive: true,
      },
    ],
  ]);

  const result = calculateOrderTotals(
    [
      { productId: 1, quantity: 2 },
      { productId: 1, quantity: 1 },
    ],
    catalog
  );
  assert.equal(result.lines.length, 1);
  assert.equal(result.lines[0].quantity, 3);
  assert.equal(result.totalUzs, 2_850_000);

  assert.throws(
    () => calculateOrderTotals([{ productId: 2, quantity: 1 }], catalog),
    (err: unknown) => err instanceof OrderPricingError && err.code === 'PRODUCT_UNAVAILABLE'
  );
});

test('createOrderSchema requires region/city/address only for DELIVERY and allows PICKUP without address', () => {
  const pickup = createOrderSchema.safeParse({
    locale: 'ru',
    deliveryMethod: 'PICKUP',
    customerName: 'Азиз',
    customerPhone: '+998901234567',
    items: [{ productId: 1, quantity: 1 }],
  });
  assert.equal(pickup.success, true);

  const deliveryMissingAddress = createOrderSchema.safeParse({
    locale: 'ru',
    deliveryMethod: 'DELIVERY',
    customerName: 'Азиз',
    customerPhone: '+998901234567',
    items: [{ productId: 1, quantity: 1 }],
  });
  assert.equal(deliveryMissingAddress.success, false);
});

test('formatUzs and pickTranslation behave predictably', () => {
  assert.equal(formatUzs(1250000), '1 250 000 UZS');
  const picked = pickTranslation([{ locale: 'ru', name: 'Ножницы' }], 'uz');
  assert.equal(picked.item?.name, 'Ножницы');
  assert.equal(picked.isFallback, true);
});

import argon2 from 'argon2';
import { sanitizeAdminRedirect } from './adminRouting';
import {
  getAuthConfig,
  isTrustedCsrfRequest,
  signAdminSession,
  verifyAdminCredentials,
  verifyAdminSession,
} from '../server/adminSession';

test('sanitizeAdminRedirect allows only internal /admin paths and blocks open redirects', () => {
  assert.equal(sanitizeAdminRedirect('/admin'), '/admin');
  assert.equal(sanitizeAdminRedirect('/admin/orders'), '/admin/orders');
  assert.equal(sanitizeAdminRedirect('/admin/catalog?filter=1'), '/admin/catalog?filter=1');
  assert.equal(sanitizeAdminRedirect('/admin/login'), '/admin');
  assert.equal(sanitizeAdminRedirect('//evil.com/admin'), '/admin');
  assert.equal(sanitizeAdminRedirect('https://evil.com/admin'), '/admin');
  assert.equal(sanitizeAdminRedirect('/admin\\@evil.com'), '/admin');
  assert.equal(sanitizeAdminRedirect('/ru/catalog'), '/admin');
  assert.equal(sanitizeAdminRedirect(null), '/admin');
});

test('getAuthConfig validates env vars safely without secrets', () => {
  const missingEmail = getAuthConfig({});
  assert.equal(missingEmail.ok, false);
  if (!missingEmail.ok) assert.equal(missingEmail.missingOrInvalidVar, 'ADMIN_EMAIL');

  const shortSecret = getAuthConfig({
    ADMIN_EMAIL: 'admin@sword.uz',
    ADMIN_PASSWORD_HASH: '$argon2id$v=19$m=65536,t=3,p=1$abcdefghijklmnop$123456',
    SESSION_SECRET: 'too-short',
    SESSION_VERSION: '1',
  });
  assert.equal(shortSecret.ok, false);
  if (!shortSecret.ok) assert.equal(shortSecret.missingOrInvalidVar, 'SESSION_SECRET');

  const nonArgonHash = getAuthConfig({
    ADMIN_EMAIL: 'admin@sword.uz',
    ADMIN_PASSWORD_HASH: 'plaintext-password',
    SESSION_SECRET: 'x'.repeat(40),
    SESSION_VERSION: '1',
  });
  assert.equal(nonArgonHash.ok, false);
  if (!nonArgonHash.ok) assert.equal(nonArgonHash.missingOrInvalidVar, 'ADMIN_PASSWORD_HASH');

  const sameAsHash = getAuthConfig({
    ADMIN_EMAIL: 'admin@sword.uz',
    ADMIN_PASSWORD_HASH: '$argon2id$v=19$m=65536,t=3,p=1$abcdefghijklmnop$1234567890abcdef',
    SESSION_SECRET: '$argon2id$v=19$m=65536,t=3,p=1$abcdefghijklmnop$1234567890abcdef',
    SESSION_VERSION: '1',
  });
  assert.equal(sameAsHash.ok, false);
  if (!sameAsHash.ok) assert.equal(sameAsHash.missingOrInvalidVar, 'SESSION_SECRET');

  const quotedAndDefaultVersion = getAuthConfig({
    ADMIN_EMAIL: ' "admin@sword.uz" ',
    ADMIN_PASSWORD_HASH: '"$argon2id$v=19$m=65536,t=3,p=1$abcdefghijklmnop$1234567890abcdef"',
    SESSION_SECRET: `'${'x'.repeat(40)}'`,
  });
  assert.equal(quotedAndDefaultVersion.ok, true);
  if (quotedAndDefaultVersion.ok) {
    assert.equal(quotedAndDefaultVersion.config.adminEmail, 'admin@sword.uz');
    assert.equal(quotedAndDefaultVersion.config.sessionVersion, '1');
    assert.equal(quotedAndDefaultVersion.config.adminPasswordHash.startsWith('$argon2id$'), true);
  }
});

test('Argon2id credentials and jose sessions enforce email normalization, expiry, and SESSION_VERSION', async () => {
  const hash = await argon2.hash('StrongSwordPass!2026', { type: argon2.argon2id });
  const cfg = {
    adminEmail: 'admin@sword.uz',
    adminPasswordHash: hash,
    sessionSecret: 'a-very-strong-random-session-secret-32-plus-bytes',
    sessionVersion: '1',
  };

  assert.equal(await verifyAdminCredentials('  ADMIN@SWORD.UZ ', 'StrongSwordPass!2026', cfg), true);
  assert.equal(await verifyAdminCredentials('wrong@sword.uz', 'StrongSwordPass!2026', cfg), false);
  assert.equal(await verifyAdminCredentials('admin@sword.uz', 'wrong-password', cfg), false);

  const token = await signAdminSession(cfg, 60);
  const payloadJson = Buffer.from(token.split('.')[1], 'base64url').toString('utf8');
  assert.equal(payloadJson.includes('StrongSwordPass'), false);
  assert.equal(payloadJson.includes('$argon2id$'), false);

  const validClaims = await verifyAdminSession(token, cfg);
  assert.equal(validClaims?.email, 'admin@sword.uz');
  assert.equal(validClaims?.role, 'ADMIN');

  // Changing SESSION_VERSION invalidates old tokens immediately
  const rotatedClaims = await verifyAdminSession(token, { ...cfg, sessionVersion: '2' });
  assert.equal(rotatedClaims, null);

  // Expired token is rejected
  const expiredToken = await signAdminSession(cfg, -10);
  assert.equal(await verifyAdminSession(expiredToken, cfg), null);
});

test('isTrustedCsrfRequest blocks cross-site requests and permits same-origin requests', () => {
  const sameOriginReq = {
    method: 'POST',
    protocol: 'https',
    headers: {
      host: 'www.sword.uz',
      origin: 'https://www.sword.uz',
      'sec-fetch-site': 'same-origin',
    },
  };
  assert.equal(isTrustedCsrfRequest(sameOriginReq, 'https://www.sword.uz'), true);

  const crossOriginReq = {
    method: 'POST',
    protocol: 'https',
    headers: {
      host: 'www.sword.uz',
      origin: 'https://evil.example',
      'sec-fetch-site': 'cross-site',
    },
  };
  assert.equal(isTrustedCsrfRequest(crossOriginReq, 'https://www.sword.uz'), false);
});

