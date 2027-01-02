import { z } from 'zod';

export function formatUzs(amount: number): string {
  const safe = Math.round(amount);
  const formatted = safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${formatted} UZS`;
}

export function formatPhoneForInput(value: string): string {
  if (!value.trim()) return '';
  if (value.trim().startsWith('+') && !value.trim().startsWith('+998')) return value;

  let digits = value.replace(/\D/g, '');
  if (digits.startsWith('998')) digits = digits.slice(3);
  else if (digits.startsWith('0')) digits = digits.slice(1);
  digits = digits.slice(0, 9);

  const parts = [digits.slice(0, 2), digits.slice(2, 5), digits.slice(5, 7), digits.slice(7, 9)].filter(Boolean);
  return `+998${parts.length ? ` ${parts.join(' ')}` : ''}`;
}

const phoneSchema = z
  .string()
  .trim()
  .min(1)
  .max(32)
  .transform((phone) => phone.replace(/[\s()-]/g, ''))
  .refine((phone) => {
    if (/^0\d{9}$/.test(phone) || /^\d{9}$/.test(phone)) return true;
    return /^\+?\d{9,15}$/.test(phone);
  }, 'Invalid phone format')
  .transform((phone) => {
    if (/^0\d{9}$/.test(phone)) return `+998${phone.slice(1)}`;
    if (/^\d{9}$/.test(phone)) return `+998${phone}`;
    return phone.startsWith('+') ? phone : `+${phone}`;
  });
const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDateLocal(value: string): boolean {
  if (!dateRegex.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const dateLocalSchema = z.string().refine(isValidDateLocal, 'Date must be a real calendar date in YYYY-MM-DD format');

function timeToMinutes(value: string): number {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

export const orderItemInputSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(50),
});

export const createOrderSchema = z
  .object({
    locale: z.enum(['uz', 'ru', 'en']).default('ru'),
    deliveryMethod: z.enum(['DELIVERY', 'PICKUP']),
    customerName: z.string().trim().min(2).max(120),
    customerPhone: phoneSchema,
    region: z.string().trim().max(120).optional().default(''),
    city: z.string().trim().max(120).optional().default(''),
    address: z.string().trim().max(300).optional().default(''),
    comment: z.string().trim().max(600).optional().default(''),
    items: z.array(orderItemInputSchema).min(1).max(50),
  })
  .superRefine((data, ctx) => {
    if (data.deliveryMethod === 'DELIVERY') {
      if (!data.region || data.region.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['region'],
          message: 'Region is required for delivery',
        });
      }
      if (!data.city || data.city.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['city'],
          message: 'City is required for delivery',
        });
      }
      if (!data.address || data.address.trim().length < 4) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['address'],
          message: 'Address is required for delivery',
        });
      }
    }
  });

export const createBookingSchema = z.object({
  locale: z.enum(['uz', 'ru', 'en']).default('ru'),
  serviceId: z.number().int().positive(),
  dateLocal: dateLocalSchema,
  startTimeLocal: z.string().regex(timeRegex, 'Time must be HH:MM'),
  customerName: z.string().trim().min(2).max(120),
  customerPhone: phoneSchema,
  toolModel: z.string().trim().max(160).optional().default(''),
  problemDescription: z.string().trim().max(800).optional().default(''),
});

export const translationBlockSchema = z.object({
  locale: z.enum(['uz', 'ru', 'en']),
  name: z.string().trim().min(1).max(200),
  shortDescription: z.string().trim().max(500).optional().default(''),
  description: z.string().trim().max(4000).optional().default(''),
  specsJson: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(100),
        value: z.string().trim().min(1).max(200),
      })
    )
    .optional()
    .default([]),
  warrantyNote: z.string().trim().max(1000).optional().default(''),
  seoTitle: z.string().trim().max(200).optional().default(''),
  seoDescription: z.string().trim().max(400).optional().default(''),
});

export const productUpsertSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  sku: z.string().trim().min(2).max(80),
  categoryId: z.number().int().positive(),
  priceUzs: z.number().int().nonnegative().max(1_000_000_000),
  inStock: z.boolean(),
  isFeatured: z.boolean().default(false),
  isDemo: z.boolean().default(false),
  isActive: z.boolean().default(true),
  bladeSizeInches: z.string().trim().max(20).optional().default(''),
  steelType: z.string().trim().max(80).optional().default(''),
  purpose: z.enum(['cutting', 'thinning', 'combs', 'accessories']).default('cutting'),
  handleType: z.string().trim().max(80).optional().default(''),
  sortOrder: z.number().int().min(0).max(10000).default(0),
  translations: z.array(translationBlockSchema).min(1),
  images: z
    .array(
      z.object({
        url: z.string().trim().min(1).max(500),
        alt: z.string().trim().max(200).optional().default(''),
        sortOrder: z.number().int().min(0).default(0),
      })
    )
    .optional()
    .default([]),
});

export const categoryUpsertSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  sortOrder: z.number().int().min(0).max(10000).default(0),
  isActive: z.boolean().default(true),
  translations: z
    .array(
      z.object({
        locale: z.enum(['uz', 'ru', 'en']),
        name: z.string().trim().min(1).max(160),
        description: z.string().trim().max(1000).optional().default(''),
        seoTitle: z.string().trim().max(200).optional().default(''),
        seoDescription: z.string().trim().max(400).optional().default(''),
      })
    )
    .min(1),
});

export const serviceUpsertSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  serviceType: z.enum(['SHARPENING', 'REPAIR', 'OTHER']),
  durationMinutes: z.number().int().min(15).max(240),
  priceUzs: z.number().int().nonnegative().nullable(),
  priceNoteMode: z.enum(['FIXED', 'AFTER_INSPECTION', 'AFTER_DIAGNOSTICS']),
  isDemo: z.boolean().default(false),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(10000).default(0),
  translations: z
    .array(
      z.object({
        locale: z.enum(['uz', 'ru', 'en']),
        name: z.string().trim().min(1).max(200),
        shortDescription: z.string().trim().max(500).optional().default(''),
        description: z.string().trim().max(4000).optional().default(''),
        supportedTools: z.string().trim().max(1000).optional().default(''),
        turnaroundNote: z.string().trim().max(1000).optional().default(''),
        seoTitle: z.string().trim().max(200).optional().default(''),
        seoDescription: z.string().trim().max(400).optional().default(''),
      })
    )
    .min(1),
});

export const workScheduleItemSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  isWorking: z.boolean(),
  startTime: z.string().regex(timeRegex),
  endTime: z.string().regex(timeRegex),
  breakStart: z.string().regex(timeRegex).nullable(),
  breakEnd: z.string().regex(timeRegex).nullable(),
  isDemo: z.boolean().optional().default(false),
}).superRefine((schedule, ctx) => {
  if (!schedule.isWorking) return;

  const start = timeToMinutes(schedule.startTime);
  const end = timeToMinutes(schedule.endTime);
  if (start >= end) {
    ctx.addIssue({ code: 'custom', path: ['endTime'], message: 'End time must be after start time.' });
  }

  if ((schedule.breakStart === null) !== (schedule.breakEnd === null)) {
    ctx.addIssue({ code: 'custom', path: ['breakEnd'], message: 'Break start and end must both be set or both be empty.' });
    return;
  }
  if (schedule.breakStart !== null && schedule.breakEnd !== null) {
    const breakStart = timeToMinutes(schedule.breakStart);
    const breakEnd = timeToMinutes(schedule.breakEnd);
    if (breakStart >= breakEnd || breakStart < start || breakEnd > end) {
      ctx.addIssue({ code: 'custom', path: ['breakEnd'], message: 'Break must be ordered and fit within working hours.' });
    }
  }
});

export const scheduleExceptionCreateSchema = z.object({
  dateLocal: dateLocalSchema,
  isClosedAllDay: z.boolean(),
  startTime: z.string().regex(timeRegex).nullable().optional(),
  endTime: z.string().regex(timeRegex).nullable().optional(),
  reason: z.string().trim().max(300).optional().default(''),
}).superRefine((exception, ctx) => {
  const hasStart = typeof exception.startTime === 'string';
  const hasEnd = typeof exception.endTime === 'string';
  if (exception.isClosedAllDay) {
    if (hasStart || hasEnd) {
      ctx.addIssue({ code: 'custom', path: ['startTime'], message: 'Closed all-day exceptions cannot include working hours.' });
    }
    return;
  }

  if (!hasStart || !hasEnd) {
    ctx.addIssue({ code: 'custom', path: ['endTime'], message: 'An open exception requires both start and end times.' });
    return;
  }
  if (timeToMinutes(exception.startTime as string) >= timeToMinutes(exception.endTime as string)) {
    ctx.addIssue({ code: 'custom', path: ['endTime'], message: 'End time must be after start time.' });
  }
});

export const adminBookingUpdateSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED']).optional(),
  dateLocal: dateLocalSchema.optional(),
  startTimeLocal: z.string().regex(timeRegex).optional(),
  adminNote: z.string().trim().max(2000).optional(),
}).superRefine((update, ctx) => {
  if ((update.dateLocal === undefined) !== (update.startTimeLocal === undefined)) {
    ctx.addIssue({ code: 'custom', path: ['dateLocal'], message: 'Rescheduling requires both a date and a start time.' });
  }
  if (Object.values(update).every((value) => value === undefined)) {
    ctx.addIssue({ code: 'custom', message: 'At least one booking field must be updated.' });
  }
});

export const storeSettingsSchema = z.object({
  brandName: z.string().trim().min(1).max(120),
  phone: z.string().trim().max(60),
  telegramHandle: z.string().trim().max(120),
  mapUrl: z.string().trim().max(500),
  addressUz: z.string().trim().max(500),
  addressRu: z.string().trim().max(500),
  addressEn: z.string().trim().max(500),
  workingHoursUz: z.string().trim().max(500),
  workingHoursRu: z.string().trim().max(500),
  workingHoursEn: z.string().trim().max(500),
  deliveryInfoUz: z.string().trim().max(4000),
  deliveryInfoRu: z.string().trim().max(4000),
  deliveryInfoEn: z.string().trim().max(4000),
  paymentInfoUz: z.string().trim().max(4000),
  paymentInfoRu: z.string().trim().max(4000),
  paymentInfoEn: z.string().trim().max(4000),
  aboutBrandUz: z.string().trim().max(6000),
  aboutBrandRu: z.string().trim().max(6000),
  aboutBrandEn: z.string().trim().max(6000),
  privacyPolicyUz: z.string().trim().max(8000),
  privacyPolicyRu: z.string().trim().max(8000),
  privacyPolicyEn: z.string().trim().max(8000),
});

