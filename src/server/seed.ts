import { count } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  categories,
  categoryTranslations,
  productImages,
  products,
  productTranslations,
  services,
  serviceTranslations,
  storeSettings,
  workSchedules,
} from '../db/schema.ts';

let seedPromise: Promise<void> | null = null;
let seededDone = false;

export async function ensureSeeded(): Promise<void> {
  if (seededDone) return;
  if (!seedPromise) {
    seedPromise = runSeed().finally(() => {
      seedPromise = null;
    });
  }
  await seedPromise;
}

async function runSeed(): Promise<void> {
  try {
    // 1. Ensure singleton store_settings row exists (without inventing fake addresses/phones/patents)
    const [{ value: settingsCount }] = await db.select({ value: count() }).from(storeSettings);
    if (Number(settingsCount) === 0) {
      await db.insert(storeSettings).values({
        brandName: 'SWORD',
        phone: '',
        telegramHandle: '',
        mapUrl: '',
        addressUz: '',
        addressRu: '',
        addressEn: '',
        workingHoursUz: '',
        workingHoursRu: '',
        workingHoursEn: '',
        deliveryInfoUz: '',
        deliveryInfoRu: '',
        deliveryInfoEn: '',
        paymentInfoUz: '',
        paymentInfoRu: '',
        paymentInfoEn: '',
        aboutBrandUz: '',
        aboutBrandRu: '',
        aboutBrandEn: '',
        privacyPolicyUz: '',
        privacyPolicyRu: '',
        privacyPolicyEn: '',
      });
    }

    if (process.env.SKIP_DEMO_SEED === 'true') {
      seededDone = true;
      return;
    }

    // 2. Ensure weekly schedule exists (demo schedule editable/removable in admin)
    const [{ value: scheduleCount }] = await db.select({ value: count() }).from(workSchedules);
    if (Number(scheduleCount) === 0) {
      await db.insert(workSchedules).values([
        { dayOfWeek: 1, isWorking: true, startTime: '10:00', endTime: '19:00', breakStart: '13:00', breakEnd: '14:00', isDemo: true },
        { dayOfWeek: 2, isWorking: true, startTime: '10:00', endTime: '19:00', breakStart: '13:00', breakEnd: '14:00', isDemo: true },
        { dayOfWeek: 3, isWorking: true, startTime: '10:00', endTime: '19:00', breakStart: '13:00', breakEnd: '14:00', isDemo: true },
        { dayOfWeek: 4, isWorking: true, startTime: '10:00', endTime: '19:00', breakStart: '13:00', breakEnd: '14:00', isDemo: true },
        { dayOfWeek: 5, isWorking: true, startTime: '10:00', endTime: '19:00', breakStart: '13:00', breakEnd: '14:00', isDemo: true },
        { dayOfWeek: 6, isWorking: true, startTime: '10:00', endTime: '17:00', breakStart: '13:00', breakEnd: '14:00', isDemo: true },
        { dayOfWeek: 0, isWorking: false, startTime: '10:00', endTime: '17:00', breakStart: null, breakEnd: null, isDemo: true },
      ]);
    }

    // 3. Seed demo categories & products only if catalog is completely empty
    const [{ value: catCount }] = await db.select({ value: count() }).from(categories);
    if (Number(catCount) === 0) {
      const [catCutting, catThinning, catCombs] = await db
        .insert(categories)
        .values([
          { slug: 'cutting-shears', sortOrder: 1, isActive: true },
          { slug: 'thinning-shears', sortOrder: 2, isActive: true },
          { slug: 'combs-and-tools', sortOrder: 3, isActive: true },
        ])
        .returning();

      await db.insert(categoryTranslations).values([
        {
          categoryId: catCutting.id,
          locale: 'ru',
          name: 'Прямые ножницы (демо)',
          description: 'Демо-категория для примера структуры каталога. Замените реальными данными в админ-панели.',
          seoTitle: 'Прямые парикмахерские ножницы SWORD',
          seoDescription: 'Каталог прямых ножниц SWORD в Узбекистане.',
        },
        {
          categoryId: catCutting.id,
          locale: 'uz',
          name: "Tekis qaychilar (demo)",
          description: "Katalog tuzilmasi uchun demo toifa. Admin panelda haqiqiy ma'lumotlarga almashtiring.",
          seoTitle: 'SWORD tekis sartaroshlik qaychilari',
          seoDescription: "O'zbekistonda SWORD tekis qaychilar katalogi.",
        },
        {
          categoryId: catCutting.id,
          locale: 'en',
          name: 'Cutting Shears (Demo)',
          description: 'Demo category for catalog setup. Edit or replace in Admin panel before launch.',
          seoTitle: 'SWORD Cutting Shears',
          seoDescription: 'SWORD professional cutting shears catalog in Uzbekistan.',
        },
        {
          categoryId: catThinning.id,
          locale: 'ru',
          name: 'Филировочные ножницы (демо)',
          description: 'Демо-категория для филировочных моделей.',
          seoTitle: 'Филировочные ножницы SWORD',
          seoDescription: 'Каталог филировочных ножниц SWORD.',
        },
        {
          categoryId: catThinning.id,
          locale: 'uz',
          name: 'Filirovka qaychilari (demo)',
          description: 'Filirovka modellari uchun demo toifa.',
          seoTitle: 'SWORD filirovka qaychilari',
          seoDescription: 'SWORD filirovka qaychilari katalogi.',
        },
        {
          categoryId: catThinning.id,
          locale: 'en',
          name: 'Thinning Shears (Demo)',
          description: 'Demo category for thinning and texturizing shears.',
          seoTitle: 'SWORD Thinning Shears',
          seoDescription: 'SWORD thinning and texturizing shears catalog.',
        },
        {
          categoryId: catCombs.id,
          locale: 'ru',
          name: 'Расчёски и аксессуары (демо)',
          description: 'Демо-категория для расчёсок и принадлежностей.',
          seoTitle: 'Расчёски и парикмахерские инструменты SWORD',
          seoDescription: 'Карбоновые расчёски и аксессуары SWORD.',
        },
        {
          categoryId: catCombs.id,
          locale: 'uz',
          name: 'Taroqlar va aksessuarlar (demo)',
          description: 'Taroqlar va aksessuarlar uchun demo toifa.',
          seoTitle: 'SWORD taroqlar va aksessuarlar',
          seoDescription: 'SWORD karbon taroqlari va aksessuarlari.',
        },
        {
          categoryId: catCombs.id,
          locale: 'en',
          name: 'Combs & Accessories (Demo)',
          description: 'Demo category for barber combs and salon tools.',
          seoTitle: 'SWORD Combs & Accessories',
          seoDescription: 'SWORD carbon combs and salon accessories.',
        },
      ]);

      const [p1, p2, p3] = await db
        .insert(products)
        .values([
          {
            slug: 'demo-sword-straight-60',
            sku: 'DEMO-SW-60',
            categoryId: catCutting.id,
            priceUzs: 1200000,
            inStock: true,
            isFeatured: true,
            isDemo: true,
            isActive: true,
            bladeSizeInches: '6.0',
            steelType: 'Уточняется владельцем',
            purpose: 'cutting',
            handleType: 'Offset (демо)',
            sortOrder: 1,
          },
          {
            slug: 'demo-sword-thinning-30t',
            sku: 'DEMO-SW-T30',
            categoryId: catThinning.id,
            priceUzs: 1350000,
            inStock: true,
            isFeatured: true,
            isDemo: true,
            isActive: true,
            bladeSizeInches: '6.0',
            steelType: 'Уточняется владельцем',
            purpose: 'thinning',
            handleType: 'Offset (демо)',
            sortOrder: 2,
          },
          {
            slug: 'demo-sword-carbon-comb-set',
            sku: 'DEMO-SW-CB01',
            categoryId: catCombs.id,
            priceUzs: 140000,
            inStock: true,
            isFeatured: true,
            isDemo: true,
            isActive: true,
            bladeSizeInches: '',
            steelType: 'Carbon (демо)',
            purpose: 'combs',
            handleType: '',
            sortOrder: 3,
          },
        ])
        .returning();

      await db.insert(productTranslations).values([
        {
          productId: p1.id,
          locale: 'ru',
          name: '[ДЕМО] Прямые ножницы SWORD 6.0"',
          shortDescription: 'Демонстрационная карточка товара. Замените реальным названием, ценой и характеристиками в админке.',
          description:
            'Это демонстрационная позиция для проверки каталога, корзины и оформления заказа. Перед публикацией сайта замените её реальной моделью SWORD, фотографией и точными характеристиками.',
          specsJson: [
            { label: 'Статус позиции', value: 'Демо-пример (редактируется в админке)' },
            { label: 'Размер полотна', value: '6.0"' },
          ],
          warrantyNote: '',
          seoTitle: '[ДЕМО] Прямые ножницы SWORD 6.0"',
          seoDescription: 'Демонстрационная карточка ножниц SWORD.',
        },
        {
          productId: p1.id,
          locale: 'uz',
          name: '[DEMO] SWORD 6.0" tekis qaychi',
          shortDescription: "Namoyish uchun demo mahsulot. Ishga tushirishdan oldin admin panelda haqiqiy ma'lumotlarga almashtiring.",
          description:
            "Ushbu mahsulot katalog, savat va buyurtma jarayonini tekshirish uchun demo sifatida qo'shilgan. Haqiqiy model va narxni admin paneldan kiriting.",
          specsJson: [
            { label: 'Holati', value: 'Demo namuna' },
            { label: "Tig' o'lchami", value: '6.0"' },
          ],
          warrantyNote: '',
          seoTitle: '[DEMO] SWORD 6.0" tekis qaychi',
          seoDescription: 'SWORD tekis qaychi demo kartochkasi.',
        },
        {
          productId: p1.id,
          locale: 'en',
          name: '[DEMO] SWORD 6.0" Cutting Shears',
          shortDescription: 'Demo product entry for testing catalog and checkout. Replace with real model data in Admin.',
          description:
            'This is a clearly labeled demonstration item for verifying catalog filtering, cart math, and Telegram order checkout before publishing real SWORD inventory.',
          specsJson: [
            { label: 'Entry status', value: 'Demo item (editable in Admin)' },
            { label: 'Blade length', value: '6.0"' },
          ],
          warrantyNote: '',
          seoTitle: '[DEMO] SWORD 6.0" Cutting Shears',
          seoDescription: 'Demo SWORD cutting shears product page.',
        },
        {
          productId: p2.id,
          locale: 'ru',
          name: '[ДЕМО] Филировочные ножницы SWORD 6.0"',
          shortDescription: 'Демонстрационная карточка филировочных ножниц. Цена и характеристики редактируются в админ-панели.',
          description:
            'Демонстрационная позиция филировочных ножниц для проверки фильтров каталога и оформления заказов.',
          specsJson: [
            { label: 'Статус позиции', value: 'Демо-пример (редактируется в админке)' },
            { label: 'Размер полотна', value: '6.0"' },
          ],
          warrantyNote: '',
          seoTitle: '[ДЕМО] Филировочные ножницы SWORD',
          seoDescription: 'Демонстрационная карточка филировочных ножниц SWORD.',
        },
        {
          productId: p2.id,
          locale: 'uz',
          name: '[DEMO] SWORD 6.0" filirovka qaychi',
          shortDescription: 'Filirovka qaychilari uchun demo karta. Admin panelda tahrirlanadi.',
          description: 'Katalog filtrlarini va buyurtmani tekshirish uchun demo filirovka qaychi.',
          specsJson: [
            { label: 'Holati', value: 'Demo namuna' },
            { label: "Tig' o'lchami", value: '6.0"' },
          ],
          warrantyNote: '',
          seoTitle: '[DEMO] SWORD 6.0" filirovka qaychi',
          seoDescription: 'SWORD filirovka qaychi demo kartochkasi.',
        },
        {
          productId: p2.id,
          locale: 'en',
          name: '[DEMO] SWORD 6.0" Thinning Shears',
          shortDescription: 'Demo thinning shears entry. Replace with real pricing and specifications in Admin.',
          description: 'Demonstration thinning shears entry for verifying catalog filters and order creation.',
          specsJson: [
            { label: 'Entry status', value: 'Demo item (editable in Admin)' },
            { label: 'Blade length', value: '6.0"' },
          ],
          warrantyNote: '',
          seoTitle: '[DEMO] SWORD 6.0" Thinning Shears',
          seoDescription: 'Demo SWORD thinning shears product page.',
        },
        {
          productId: p3.id,
          locale: 'ru',
          name: '[ДЕМО] Карбоновая расчёска SWORD',
          shortDescription: 'Демонстрационная карточка расчёски. Замените реальными данными в админке.',
          description: 'Демонстрационная позиция парикмахерской расчёски для проверки каталога и корзины.',
          specsJson: [{ label: 'Статус позиции', value: 'Демо-пример (редактируется в админке)' }],
          warrantyNote: '',
          seoTitle: '[ДЕМО] Карбоновая расчёска SWORD',
          seoDescription: 'Демонстрационная карточка расчёски SWORD.',
        },
        {
          productId: p3.id,
          locale: 'uz',
          name: '[DEMO] SWORD karbon taroq',
          shortDescription: "Taroq uchun demo karta. Admin panelda haqiqiy ma'lumotlarga almashtiring.",
          description: 'Katalog va savatni tekshirish uchun demo taroq.',
          specsJson: [{ label: 'Holati', value: 'Demo namuna' }],
          warrantyNote: '',
          seoTitle: '[DEMO] SWORD karbon taroq',
          seoDescription: 'SWORD karbon taroq demo kartochkasi.',
        },
        {
          productId: p3.id,
          locale: 'en',
          name: '[DEMO] SWORD Carbon Cutting Comb',
          shortDescription: 'Demo comb entry. Edit or replace in Admin panel.',
          description: 'Demonstration barber comb entry for testing catalog and cart.',
          specsJson: [{ label: 'Entry status', value: 'Demo item (editable in Admin)' }],
          warrantyNote: '',
          seoTitle: '[DEMO] SWORD Carbon Cutting Comb',
          seoDescription: 'Demo SWORD carbon comb product page.',
        },
      ]);

      await db.insert(productImages).values([
        {
          productId: p1.id,
          url: '/src/assets/images/product_sword_cutting_shears_1794917776858.jpg',
          alt: 'SWORD cutting shears studio preview (demo)',
          sortOrder: 0,
        },
        {
          productId: p2.id,
          url: '/src/assets/images/product_sword_thinning_shears_1794917777002.jpg',
          alt: 'SWORD thinning shears studio preview (demo)',
          sortOrder: 0,
        },
        {
          productId: p3.id,
          url: '/src/assets/images/product_sword_carbon_comb_1794917776369.jpg',
          alt: 'SWORD carbon comb studio preview (demo)',
          sortOrder: 0,
        },
      ]);
    }

    // 4. Seed demo services only if services table is empty
    const [{ value: srvCount }] = await db.select({ value: count() }).from(services);
    if (Number(srvCount) === 0) {
      const [s1, s2] = await db
        .insert(services)
        .values([
          {
            slug: 'sharpening',
            serviceType: 'SHARPENING',
            durationMinutes: 45,
            priceUzs: null,
            priceNoteMode: 'AFTER_INSPECTION',
            isDemo: true,
            isActive: true,
            sortOrder: 1,
          },
          {
            slug: 'clipper-repair',
            serviceType: 'REPAIR',
            durationMinutes: 60,
            priceUzs: null,
            priceNoteMode: 'AFTER_DIAGNOSTICS',
            isDemo: true,
            isActive: true,
            sortOrder: 2,
          },
        ])
        .returning();

      await db.insert(serviceTranslations).values([
        {
          serviceId: s1.id,
          locale: 'ru',
          name: 'Заточка парикмахерских ножниц',
          shortDescription: 'Профессиональная заточка и регулировка хода. Итоговая цена подтверждается после осмотра.',
          description:
            'Демонстрационное описание услуги: приём ножниц на заточку, проверку геометрии полотен и натяжения. Владелец может обновить точные условия, стоимость и длительность слота в админ-панели.',
          supportedTools: 'Прямые и филировочные парикмахерские ножницы (точные типы уточняются мастером).',
          turnaroundNote: 'Точный срок и стоимость подтверждаются после осмотра инструмента.',
          seoTitle: 'Заточка ножниц SWORD',
          seoDescription: 'Запись на заточку парикмахерских ножниц в мастерской SWORD.',
        },
        {
          serviceId: s1.id,
          locale: 'uz',
          name: 'Sartaroshlik qaychilarini charxlash',
          shortDescription: "Professional charxlash va sozlash. Yakuniy narx ko'rikdan keyin tasdiqlanadi.",
          description:
            "Xizmat tavsifi admin panelda tahrirlanadi. Asbob ko'rikdan o'tkazilgandan so'ng narx va muddat belgilanadi.",
          supportedTools: 'Tekis va filirovka sartaroshlik qaychilari.',
          turnaroundNote: "Aniq muddat va narx asbob ko'rigidan keyin tasdiqlanadi.",
          seoTitle: 'SWORD qaychi charxlash',
          seoDescription: 'SWORD ustaxonasida qaychi charxlashga yozilish.',
        },
        {
          serviceId: s1.id,
          locale: 'en',
          name: 'Professional Scissor Sharpening',
          shortDescription: 'Precision blade sharpening and tension alignment. Price confirmed after inspection.',
          description:
            'Demo service configuration editable from the Admin panel. Final pricing and turnaround are confirmed after inspecting the blades.',
          supportedTools: 'Straight cutting and thinning shears (exact supported models managed by workshop).',
          turnaroundNote: 'Final turnaround and fee are confirmed after tool inspection.',
          seoTitle: 'SWORD Scissor Sharpening',
          seoDescription: 'Book scissor sharpening at SWORD workshop.',
        },
        {
          serviceId: s2.id,
          locale: 'ru',
          name: 'Ремонт парикмахерских машинок',
          shortDescription: 'Диагностика и ремонт машинок и триммеров. Стоимость подтверждается после диагностики.',
          description:
            'Демонстрационное описание услуги ремонта: укажите модель машинки и неисправность при записи. Точные условия и стоимость мастер подтверждает после диагностики.',
          supportedTools: 'Профессиональные машинки для стрижки и триммеры.',
          turnaroundNote: 'Стоимость и срок ремонта согласовываются после диагностики.',
          seoTitle: 'Ремонт парикмахерских машинок SWORD',
          seoDescription: 'Запись на диагностику и ремонт парикмахерских машинок.',
        },
        {
          serviceId: s2.id,
          locale: 'uz',
          name: "Sartaroshlik mashinkalarini ta'mirlash",
          shortDescription: "Mashinka va trimmerlarni diagnostika va ta'mirlash. Narx diagnostikadan keyin.",
          description:
            "Yozilish paytida mashinka modeli va nosozlikni ko'rsating. Narx va muddat diagnostikadan keyin tasdiqlanadi.",
          supportedTools: 'Professional soch olish mashinkalari va trimmerlar.',
          turnaroundNote: "Narx va muddat diagnostikadan so'ng kelishiladi.",
          seoTitle: "SWORD mashinka ta'mirlash",
          seoDescription: "Sartaroshlik mashinkalarini ta'mirlashga yozilish.",
        },
        {
          serviceId: s2.id,
          locale: 'en',
          name: 'Clipper & Trimmer Repair',
          shortDescription: 'Diagnostics and repair for professional clippers and trimmers. Cost confirmed after diagnostics.',
          description:
            'Demo repair service configuration editable in Admin. Enter your clipper model and issue when booking a slot.',
          supportedTools: 'Professional hair clippers and trimmers.',
          turnaroundNote: 'Exact cost and repair time are confirmed after diagnostics.',
          seoTitle: 'SWORD Clipper Repair',
          seoDescription: 'Book hair clipper repair and diagnostics at SWORD.',
        },
      ]);
    }

    seededDone = true;
  } catch (error) {
    console.error('Database seed failed:', error);
    throw new Error('Failed to initialize default catalog and schedule data.', { cause: error });
  }
}
