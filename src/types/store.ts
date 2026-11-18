import type { Locale } from '../shared/i18n';

export interface ProductSpecItem {
  label: string;
  value: string;
}

export interface StoreSettings {
  id: number;
  brandName: string;
  phone: string;
  telegramHandle: string;
  mapUrl: string;
  addressUz: string;
  addressRu: string;
  addressEn: string;
  workingHoursUz: string;
  workingHoursRu: string;
  workingHoursEn: string;
  deliveryInfoUz: string;
  deliveryInfoRu: string;
  deliveryInfoEn: string;
  paymentInfoUz: string;
  paymentInfoRu: string;
  paymentInfoEn: string;
  aboutBrandUz: string;
  aboutBrandRu: string;
  aboutBrandEn: string;
  privacyPolicyUz: string;
  privacyPolicyRu: string;
  privacyPolicyEn: string;
}

export interface PublicCategory {
  id: number;
  slug: string;
  name: string;
  description: string;
  isFallback?: boolean;
}

export interface ProductImageItem {
  id?: number;
  url: string;
  alt: string;
  sortOrder: number;
}

export interface PublicProduct {
  id: number;
  slug: string;
  sku: string;
  categoryId: number;
  categorySlug: string;
  categoryName: string;
  priceUzs: number;
  inStock: boolean;
  isFeatured: boolean;
  isDemo: boolean;
  bladeSizeInches: string;
  steelType: string;
  purpose: string;
  handleType: string;
  name: string;
  shortDescription: string;
  images: ProductImageItem[];
  isFallback?: boolean;
}

export interface PublicProductDetail extends PublicProduct {
  description: string;
  specsJson: ProductSpecItem[];
  warrantyNote: string;
  seoTitle: string;
  seoDescription: string;
}

export interface PublicService {
  id: number;
  slug: string;
  serviceType: 'SHARPENING' | 'REPAIR' | 'OTHER' | string;
  durationMinutes: number;
  priceUzs: number | null;
  priceNoteMode: 'FIXED' | 'AFTER_INSPECTION' | 'AFTER_DIAGNOSTICS' | string;
  isDemo: boolean;
  name: string;
  shortDescription: string;
  description: string;
  supportedTools: string;
  turnaroundNote: string;
  isFallback?: boolean;
}

export interface AvailableSlot {
  startTimeLocal: string;
  endTimeLocal: string;
  startAtIso: string;
  endAtIso: string;
}

export interface CartItem {
  productId: number;
  slug: string;
  sku: string;
  name: string;
  priceUzs: number;
  imageUrl: string;
  quantity: number;
}

export interface BookingPrefill {
  serviceSlug?: string;
  toolModel?: string;
  problemDescription?: string;
}

export interface BootstrapPayload {
  settings: StoreSettings | null;
  categories: PublicCategory[];
  featuredProducts: PublicProduct[];
  services: PublicService[];
}

export interface AdminUserRecord {
  id: number;
  uid: string;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
}

export interface AdminProductTranslation {
  locale: Locale;
  name: string;
  shortDescription: string;
  description: string;
  specsJson: ProductSpecItem[];
  warrantyNote: string;
  seoTitle: string;
  seoDescription: string;
}

export interface AdminProduct {
  id: number;
  slug: string;
  sku: string;
  categoryId: number;
  priceUzs: number;
  inStock: boolean;
  isFeatured: boolean;
  isDemo: boolean;
  isActive: boolean;
  bladeSizeInches: string;
  steelType: string;
  purpose: 'cutting' | 'thinning' | 'combs' | 'accessories';
  handleType: string;
  sortOrder: number;
  translations: AdminProductTranslation[];
  images: ProductImageItem[];
}

export interface AdminCategory {
  id: number;
  slug: string;
  sortOrder: number;
  isActive: boolean;
  translations: Array<{
    locale: Locale;
    name: string;
    description: string;
    seoTitle: string;
    seoDescription: string;
  }>;
}

export interface AdminService {
  id: number;
  slug: string;
  serviceType: 'SHARPENING' | 'REPAIR' | 'OTHER';
  durationMinutes: number;
  priceUzs: number | null;
  priceNoteMode: 'FIXED' | 'AFTER_INSPECTION' | 'AFTER_DIAGNOSTICS';
  isDemo: boolean;
  isActive: boolean;
  sortOrder: number;
  translations: Array<{
    locale: Locale;
    name: string;
    shortDescription: string;
    description: string;
    supportedTools: string;
    turnaroundNote: string;
    seoTitle: string;
    seoDescription: string;
  }>;
}

export interface TelegramNotificationRecord {
  id: number;
  entityType: 'ORDER' | 'BOOKING';
  entityId: number;
  referenceNumber: string;
  payloadText: string;
  status: 'SENT' | 'FAILED' | 'NOT_CONFIGURED' | 'PENDING';
  attempts: number;
  lastError: string;
  telegramMessageId: string;
  sentAt: string | null;
  createdAt: string;
}

export interface AdminOrder {
  id: number;
  orderNumber: string;
  locale: string;
  status: string;
  deliveryMethod: 'DELIVERY' | 'PICKUP';
  customerName: string;
  customerPhone: string;
  region: string;
  city: string;
  address: string;
  comment: string;
  subtotalUzs: number;
  totalUzs: number;
  createdAt: string;
  items: Array<{
    id: number;
    productSkuSnapshot: string;
    productNameSnapshot: string;
    unitPriceUzsSnapshot: number;
    quantity: number;
    lineTotalUzs: number;
  }>;
  notifications: TelegramNotificationRecord[];
}

export interface AdminBooking {
  id: number;
  bookingNumber: string;
  serviceId: number;
  serviceNameSnapshot: string;
  durationMinutesSnapshot: number;
  locale: string;
  dateLocal: string;
  startTimeLocal: string;
  endTimeLocal: string;
  status: string;
  customerName: string;
  customerPhone: string;
  toolModel: string;
  problemDescription: string;
  adminNote: string;
  createdAt: string;
  notifications: TelegramNotificationRecord[];
}
