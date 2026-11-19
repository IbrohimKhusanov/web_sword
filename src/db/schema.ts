import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export type Locale = 'uz' | 'ru' | 'en';

export interface ProductSpecItem {
  label: string;
  value: string;
}

// Admin & Staff users authenticated via Firebase Auth
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash'),
  name: text('name').notNull().default(''),
  role: text('role').notNull().default('VIEWER'), // 'ADMIN' | 'VIEWER'
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// Configurable store details & public copy (no hardcoded fake addresses/phones)
export const storeSettings = pgTable('store_settings', {
  id: serial('id').primaryKey(),
  brandName: text('brand_name').notNull().default('SWORD'),
  phone: text('phone').notNull().default(''),
  telegramHandle: text('telegram_handle').notNull().default(''),
  mapUrl: text('map_url').notNull().default(''),
  addressUz: text('address_uz').notNull().default(''),
  addressRu: text('address_ru').notNull().default(''),
  addressEn: text('address_en').notNull().default(''),
  workingHoursUz: text('working_hours_uz').notNull().default(''),
  workingHoursRu: text('working_hours_ru').notNull().default(''),
  workingHoursEn: text('working_hours_en').notNull().default(''),
  deliveryInfoUz: text('delivery_info_uz').notNull().default(''),
  deliveryInfoRu: text('delivery_info_ru').notNull().default(''),
  deliveryInfoEn: text('delivery_info_en').notNull().default(''),
  paymentInfoUz: text('payment_info_uz').notNull().default(''),
  paymentInfoRu: text('payment_info_ru').notNull().default(''),
  paymentInfoEn: text('payment_info_en').notNull().default(''),
  aboutBrandUz: text('about_brand_uz').notNull().default(''),
  aboutBrandRu: text('about_brand_ru').notNull().default(''),
  aboutBrandEn: text('about_brand_en').notNull().default(''),
  privacyPolicyUz: text('privacy_policy_uz').notNull().default(''),
  privacyPolicyRu: text('privacy_policy_ru').notNull().default(''),
  privacyPolicyEn: text('privacy_policy_en').notNull().default(''),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const categories = pgTable(
  'categories',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    sortOrder: integer('sort_order').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('categories_active_sort_idx').on(table.isActive, table.sortOrder)]
);

export const categoryTranslations = pgTable(
  'category_translations',
  {
    id: serial('id').primaryKey(),
    categoryId: integer('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'cascade' }),
    locale: text('locale').notNull(), // 'uz' | 'ru' | 'en'
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    seoTitle: text('seo_title').notNull().default(''),
    seoDescription: text('seo_description').notNull().default(''),
  },
  (table) => [
    uniqueIndex('category_translations_cat_locale_uidx').on(table.categoryId, table.locale),
  ]
);

export const products = pgTable(
  'products',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    sku: text('sku').notNull().unique(),
    categoryId: integer('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    priceUzs: integer('price_uzs').notNull(),
    inStock: boolean('in_stock').notNull().default(true),
    isFeatured: boolean('is_featured').notNull().default(false),
    isDemo: boolean('is_demo').notNull().default(false),
    isActive: boolean('is_active').notNull().default(true),
    bladeSizeInches: text('blade_size_inches').notNull().default(''),
    steelType: text('steel_type').notNull().default(''),
    purpose: text('purpose').notNull().default('cutting'), // 'cutting' | 'thinning' | 'combs' | 'accessories'
    handleType: text('handle_type').notNull().default(''),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('products_category_idx').on(table.categoryId),
    index('products_active_stock_idx').on(table.isActive, table.inStock),
    index('products_price_idx').on(table.priceUzs),
    index('products_purpose_idx').on(table.purpose),
  ]
);

export const productTranslations = pgTable(
  'product_translations',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    locale: text('locale').notNull(), // 'uz' | 'ru' | 'en'
    name: text('name').notNull(),
    shortDescription: text('short_description').notNull().default(''),
    description: text('description').notNull().default(''),
    specsJson: jsonb('specs_json').$type<ProductSpecItem[]>().notNull().default([]),
    warrantyNote: text('warranty_note').notNull().default(''),
    seoTitle: text('seo_title').notNull().default(''),
    seoDescription: text('seo_description').notNull().default(''),
  },
  (table) => [
    uniqueIndex('product_translations_prod_locale_uidx').on(table.productId, table.locale),
  ]
);

export const productImages = pgTable(
  'product_images',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    alt: text('alt').notNull().default(''),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [index('product_images_prod_sort_idx').on(table.productId, table.sortOrder)]
);

export const services = pgTable(
  'services',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    serviceType: text('service_type').notNull(), // 'SHARPENING' | 'REPAIR' | 'OTHER'
    durationMinutes: integer('duration_minutes').notNull().default(45),
    priceUzs: integer('price_uzs'), // nullable when price is confirmed after inspection/diagnostics
    priceNoteMode: text('price_note_mode').notNull().default('AFTER_INSPECTION'), // 'FIXED' | 'AFTER_INSPECTION' | 'AFTER_DIAGNOSTICS'
    isDemo: boolean('is_demo').notNull().default(false),
    isActive: boolean('is_active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('services_active_sort_idx').on(table.isActive, table.sortOrder)]
);

export const serviceTranslations = pgTable(
  'service_translations',
  {
    id: serial('id').primaryKey(),
    serviceId: integer('service_id')
      .notNull()
      .references(() => services.id, { onDelete: 'cascade' }),
    locale: text('locale').notNull(), // 'uz' | 'ru' | 'en'
    name: text('name').notNull(),
    shortDescription: text('short_description').notNull().default(''),
    description: text('description').notNull().default(''),
    supportedTools: text('supported_tools').notNull().default(''),
    turnaroundNote: text('turnaround_note').notNull().default(''),
    seoTitle: text('seo_title').notNull().default(''),
    seoDescription: text('seo_description').notNull().default(''),
  },
  (table) => [
    uniqueIndex('service_translations_srv_locale_uidx').on(table.serviceId, table.locale),
  ]
);

export const workSchedules = pgTable('work_schedules', {
  id: serial('id').primaryKey(),
  dayOfWeek: integer('day_of_week').notNull().unique(), // 0 = Sun .. 6 = Sat
  isWorking: boolean('is_working').notNull().default(true),
  startTime: text('start_time').notNull().default('10:00'),
  endTime: text('end_time').notNull().default('19:00'),
  breakStart: text('break_start'),
  breakEnd: text('break_end'),
  isDemo: boolean('is_demo').notNull().default(false),
});

export const scheduleExceptions = pgTable(
  'schedule_exceptions',
  {
    id: serial('id').primaryKey(),
    dateLocal: text('date_local').notNull(), // YYYY-MM-DD in Asia/Tashkent
    isClosedAllDay: boolean('is_closed_all_day').notNull().default(true),
    startTime: text('start_time'), // HH:MM
    endTime: text('end_time'), // HH:MM
    reason: text('reason').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('schedule_exceptions_date_idx').on(table.dateLocal)]
);

export const orders = pgTable(
  'orders',
  {
    id: serial('id').primaryKey(),
    orderNumber: text('order_number').notNull().unique(),
    locale: text('locale').notNull().default('ru'),
    status: text('status').notNull().default('NEW'), // 'NEW' | 'CONFIRMED' | 'SHIPPED' | 'COMPLETED' | 'CANCELLED'
    deliveryMethod: text('delivery_method').notNull(), // 'DELIVERY' | 'PICKUP'
    customerName: text('customer_name').notNull(),
    customerPhone: text('customer_phone').notNull(),
    region: text('region').notNull().default(''),
    city: text('city').notNull().default(''),
    address: text('address').notNull().default(''),
    comment: text('comment').notNull().default(''),
    subtotalUzs: integer('subtotal_uzs').notNull(),
    totalUzs: integer('total_uzs').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('orders_status_created_idx').on(table.status, table.createdAt)]
);

export const orderItems = pgTable(
  'order_items',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    productId: integer('product_id').references(() => products.id, { onDelete: 'set null' }),
    productSkuSnapshot: text('product_sku_snapshot').notNull(),
    productNameSnapshot: text('product_name_snapshot').notNull(),
    unitPriceUzsSnapshot: integer('unit_price_uzs_snapshot').notNull(),
    quantity: integer('quantity').notNull(),
    lineTotalUzs: integer('line_total_uzs').notNull(),
  },
  (table) => [index('order_items_order_idx').on(table.orderId)]
);

export const bookings = pgTable(
  'bookings',
  {
    id: serial('id').primaryKey(),
    bookingNumber: text('booking_number').notNull().unique(),
    serviceId: integer('service_id')
      .notNull()
      .references(() => services.id, { onDelete: 'restrict' }),
    serviceNameSnapshot: text('service_name_snapshot').notNull(),
    durationMinutesSnapshot: integer('duration_minutes_snapshot').notNull(),
    locale: text('locale').notNull().default('ru'),
    dateLocal: text('date_local').notNull(), // YYYY-MM-DD (Asia/Tashkent)
    startTimeLocal: text('start_time_local').notNull(), // HH:MM
    endTimeLocal: text('end_time_local').notNull(), // HH:MM
    startAt: timestamp('start_at', { withTimezone: true }).notNull(),
    endAt: timestamp('end_at', { withTimezone: true }).notNull(),
    status: text('status').notNull().default('PENDING'), // 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED'
    customerName: text('customer_name').notNull(),
    customerPhone: text('customer_phone').notNull(),
    toolModel: text('tool_model').notNull().default(''),
    problemDescription: text('problem_description').notNull().default(''),
    adminNote: text('admin_note').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('bookings_date_status_idx').on(table.dateLocal, table.status),
    index('bookings_start_end_idx').on(table.startAt, table.endAt),
  ]
);

// DB-level concurrency protection: each 15-minute slot owned by an active booking gets a unique row.
// Two concurrent transactions cannot insert overlapping slotStartAt rows (PG 23505 unique_violation).
// Cancelled bookings delete their lock rows inside the transaction so the time re-opens.
export const bookingSlotLocks = pgTable(
  'booking_slot_locks',
  {
    id: serial('id').primaryKey(),
    bookingId: integer('booking_id')
      .notNull()
      .references(() => bookings.id, { onDelete: 'cascade' }),
    slotStartAt: timestamp('slot_start_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    uniqueIndex('booking_slot_locks_slot_start_at_uidx').on(table.slotStartAt),
    index('booking_slot_locks_booking_idx').on(table.bookingId),
  ]
);

export const telegramNotifications = pgTable(
  'telegram_notifications',
  {
    id: serial('id').primaryKey(),
    entityType: text('entity_type').notNull(), // 'ORDER' | 'BOOKING'
    entityId: integer('entity_id').notNull(),
    referenceNumber: text('reference_number').notNull(),
    payloadText: text('payload_text').notNull(),
    status: text('status').notNull().default('NOT_CONFIGURED'), // 'SENT' | 'FAILED' | 'NOT_CONFIGURED' | 'PENDING'
    attempts: integer('attempts').notNull().default(0),
    lastError: text('last_error').notNull().default(''),
    telegramMessageId: text('telegram_message_id').notNull().default(''),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('telegram_notifications_entity_idx').on(table.entityType, table.entityId),
    index('telegram_notifications_status_idx').on(table.status),
  ]
);

// Relations
export const categoriesRelations = relations(categories, ({ many }) => ({
  translations: many(categoryTranslations),
  products: many(products),
}));

export const categoryTranslationsRelations = relations(categoryTranslations, ({ one }) => ({
  category: one(categories, {
    fields: [categoryTranslations.categoryId],
    references: [categories.id],
  }),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  translations: many(productTranslations),
  images: many(productImages),
}));

export const productTranslationsRelations = relations(productTranslations, ({ one }) => ({
  product: one(products, {
    fields: [productTranslations.productId],
    references: [products.id],
  }),
}));

export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, {
    fields: [productImages.productId],
    references: [products.id],
  }),
}));

export const servicesRelations = relations(services, ({ many }) => ({
  translations: many(serviceTranslations),
  bookings: many(bookings),
}));

export const serviceTranslationsRelations = relations(serviceTranslations, ({ one }) => ({
  service: one(services, {
    fields: [serviceTranslations.serviceId],
    references: [services.id],
  }),
}));

export const ordersRelations = relations(orders, ({ many }) => ({
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  service: one(services, {
    fields: [bookings.serviceId],
    references: [services.id],
  }),
  slotLocks: many(bookingSlotLocks),
}));

export const bookingSlotLocksRelations = relations(bookingSlotLocks, ({ one }) => ({
  booking: one(bookings, {
    fields: [bookingSlotLocks.bookingId],
    references: [bookings.id],
  }),
}));

