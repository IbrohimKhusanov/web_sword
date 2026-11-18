export const LOCALES = ['uz', 'ru', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'ru';

export function isLocale(value: string | undefined | null): value is Locale {
  return value === 'uz' || value === 'ru' || value === 'en';
}

export interface TranslationRecord {
  locale: string;
}

/**
 * Fallback policy: requested locale -> 'ru' -> 'en' -> 'uz' -> first item.
 * Prevents blank pages when a translation in one language has not been entered yet.
 */
export function pickTranslation<T extends TranslationRecord>(
  translations: T[],
  requestedLocale: Locale
): { item: T | undefined; isFallback: boolean } {
  if (!translations || translations.length === 0) {
    return { item: undefined, isFallback: false };
  }
  const exact = translations.find((t) => t.locale === requestedLocale);
  if (exact) {
    return { item: exact, isFallback: false };
  }
  const order: Locale[] = ['ru', 'en', 'uz'];
  for (const fallback of order) {
    const found = translations.find((t) => t.locale === fallback);
    if (found) {
      return { item: found, isFallback: true };
    }
  }
  return { item: translations[0], isFallback: true };
}

export function pickLocalizedField(
  locale: Locale,
  values: { uz?: string | null; ru?: string | null; en?: string | null }
): string {
  const direct = values[locale]?.trim();
  if (direct) return direct;
  const fallbackOrder: Locale[] = ['ru', 'en', 'uz'];
  for (const fb of fallbackOrder) {
    const val = values[fb]?.trim();
    if (val) return val;
  }
  return '';
}

export interface UiDictionary {
  nav: {
    catalog: string;
    sharpening: string;
    repair: string;
    booking: string;
    delivery: string;
    about: string;
    contacts: string;
    privacy: string;
    cart: string;
    admin: string;
  };
  common: {
    currency: string;
    uzbekistanTimezone: string;
    demoLabel: string;
    inStock: string;
    outOfStock: string;
    addToCart: string;
    addedToCart: string;
    viewDetails: string;
    backToCatalog: string;
    loading: string;
    errorRetry: string;
    noDataConfigured: string;
    deliveryFeeByManager: string;
    priceAfterInspection: string;
    priceAfterDiagnostics: string;
    minutesShort: string;
    fallbackNotice: string;
  };
  home: {
    eyebrow: string;
    heroTitle: string;
    heroSubtitle: string;
    ctaCatalog: string;
    ctaBooking: string;
    categoriesTitle: string;
    featuredTitle: string;
    featuredAction: string;
    servicesTitle: string;
    servicesSubtitle: string;
    advantagesTitle: string;
    advantage1Title: string;
    advantage1Body: string;
    advantage2Title: string;
    advantage2Body: string;
    advantage3Title: string;
    advantage3Body: string;
    contactsTitle: string;
  };
  catalog: {
    title: string;
    searchPlaceholder: string;
    allCategories: string;
    purposeLabel: string;
    allPurposes: string;
    purposeCutting: string;
    purposeThinning: string;
    purposeCombs: string;
    purposeAccessories: string;
    sizeLabel: string;
    allSizes: string;
    onlyInStock: string;
    sortLabel: string;
    sortFeatured: string;
    sortPriceAsc: string;
    sortPriceDesc: string;
    sortNewest: string;
    emptyTitle: string;
    emptyBody: string;
    resetFilters: string;
    minPrice: string;
    maxPrice: string;
  };
  product: {
    sku: string;
    bladeSize: string;
    steelType: string;
    handleType: string;
    specsTitle: string;
    descriptionTitle: string;
    warrantyTitle: string;
    deliveryTitle: string;
    notFound: string;
  };
  cart: {
    title: string;
    empty: string;
    subtotal: string;
    checkoutCta: string;
    remove: string;
    quantity: string;
    continueShopping: string;
  };
  checkout: {
    title: string;
    subtitle: string;
    customerName: string;
    customerPhone: string;
    deliveryMethod: string;
    methodDelivery: string;
    methodPickup: string;
    region: string;
    city: string;
    address: string;
    comment: string;
    submitOrder: string;
    submitting: string;
    orderSummary: string;
    total: string;
    successTitle: string;
    orderNumberLabel: string;
    nextSteps: string;
    telegramNoteSent: string;
    telegramNotePending: string;
  };
  services: {
    sharpeningTitle: string;
    repairTitle: string;
    supportedTools: string;
    turnaround: string;
    duration: string;
    priceLabel: string;
    bookNow: string;
    repairPreFormTitle: string;
    repairPreFormSubtitle: string;
  };
  booking: {
    title: string;
    subtitle: string;
    selectService: string;
    selectDate: string;
    selectTime: string;
    noSlotsForDate: string;
    customerName: string;
    customerPhone: string;
    toolModel: string;
    problemDescription: string;
    submitBooking: string;
    submitting: string;
    successTitle: string;
    bookingNumberLabel: string;
    scheduledFor: string;
    slotConflictError: string;
  };
  pages: {
    deliveryTitle: string;
    paymentTitle: string;
    aboutTitle: string;
    contactsTitle: string;
    privacyTitle: string;
    addressLabel: string;
    phoneLabel: string;
    telegramLabel: string;
    workingHoursLabel: string;
    mapLinkLabel: string;
  };
  footer: {
    tagline: string;
    navigation: string;
    services: string;
    legal: string;
  };
}

export const DICTIONARIES: Record<Locale, UiDictionary> = {
  ru: {
    nav: {
      catalog: 'Каталог',
      sharpening: 'Заточка',
      repair: 'Ремонт',
      booking: 'Запись',
      delivery: 'Доставка',
      about: 'О бренде',
      contacts: 'Контакты',
      privacy: 'Конфиденциальность',
      cart: 'Корзина',
      admin: 'Админ',
    },
    common: {
      currency: 'UZS',
      uzbekistanTimezone: 'Время: Asia/Tashkent (UTC+5)',
      demoLabel: 'ДЕМО-ПОЗИЦИЯ',
      inStock: 'В наличии',
      outOfStock: 'Нет в наличии',
      addToCart: 'Добавить в корзину',
      addedToCart: 'Добавлено в корзину',
      viewDetails: 'Подробнее',
      backToCatalog: 'Вернуться в каталог',
      loading: 'Загрузка...',
      errorRetry: 'Ошибка загрузки данных. Попробуйте обновить страницу.',
      noDataConfigured: 'Данные ещё не заполнены владельцем (настраивается в админ-панели).',
      deliveryFeeByManager: 'Стоимость доставки подтвердит менеджер',
      priceAfterInspection: 'Цена после осмотра',
      priceAfterDiagnostics: 'Стоимость после диагностики',
      minutesShort: 'мин',
      fallbackNotice: 'Перевод для выбранного языка пока не заполнен — показана доступная версия.',
    },
    home: {
      eyebrow: 'Узбекистан · Профессиональный инструмент',
      heroTitle: 'Профессиональные парикмахерские инструменты SWORD',
      heroSubtitle:
        'Точные ножницы для стрижки и филировки, карбоновые расчёски, профессиональная заточка ножниц и ремонт парикмахерских машинок.',
      ctaCatalog: 'Перейти в каталог',
      ctaBooking: 'Записаться на сервис',
      categoriesTitle: 'Основные категории',
      featuredTitle: 'Популярные инструменты',
      featuredAction: 'Весь каталог',
      servicesTitle: 'Сервисный центр: заточка и ремонт',
      servicesSubtitle:
        'Онлайн-запись на свободное время по графику мастерской (часовой пояс Asia/Tashkent).',
      advantagesTitle: 'Подход магазина SWORD',
      advantage1Title: 'Проверка каждой модели',
      advantage1Body:
        'Актуальные цены в UZS и наличие обновляются напрямую из базы магазина без скрытых наценок.',
      advantage2Title: 'Заказ с подтверждением менеджера',
      advantage2Body:
        'Оформляйте заказ на сайте — менеджер свяжется с вами для согласования оплаты и доставки по Узбекистану.',
      advantage3Title: 'Мастерская заточки и ремонта',
      advantage3Body:
        'Запись строго на свободные интервалы времени без накладок и ожидания в очереди.',
      contactsTitle: 'Магазин и контакты',
    },
    catalog: {
      title: 'Каталог инструментов SWORD',
      searchPlaceholder: 'Поиск по названию или артикулу...',
      allCategories: 'Все категории',
      purposeLabel: 'Назначение',
      allPurposes: 'Любое',
      purposeCutting: 'Прямой срез',
      purposeThinning: 'Филировка',
      purposeCombs: 'Расчёски',
      purposeAccessories: 'Принадлежности',
      sizeLabel: 'Размер (дюймы)',
      allSizes: 'Все размеры',
      onlyInStock: 'Только в наличии',
      sortLabel: 'Сортировка',
      sortFeatured: 'Рекомендуемые',
      sortPriceAsc: 'Сначала дешевле',
      sortPriceDesc: 'Сначала дороже',
      sortNewest: 'Новые поступления',
      emptyTitle: 'Инструменты не найдены',
      emptyBody: 'Попробуйте сбросить фильтры или изменить поисковый запрос.',
      resetFilters: 'Сбросить фильтры',
      minPrice: 'Цена от (UZS)',
      maxPrice: 'Цена до (UZS)',
    },
    product: {
      sku: 'Артикул',
      bladeSize: 'Размер полотна',
      steelType: 'Марка стали',
      handleType: 'Тип рукоятки',
      specsTitle: 'Характеристики',
      descriptionTitle: 'Описание',
      warrantyTitle: 'Гарантия и оригинальность',
      deliveryTitle: 'Доставка и оплата',
      notFound: 'Товар не найден.',
    },
    cart: {
      title: 'Корзина',
      empty: 'Корзина пуста. Добавьте инструменты из каталога.',
      subtotal: 'Сумма товаров',
      checkoutCta: 'Оформить заказ',
      remove: 'Удалить',
      quantity: 'Количество',
      continueShopping: 'В каталог',
    },
    checkout: {
      title: 'Оформление заказа',
      subtitle: 'Онлайн-оплата на сайте не требуется. Менеджер свяжется для подтверждения заказа.',
      customerName: 'Ваше имя',
      customerPhone: 'Телефон (например, +998 90 123 45 67)',
      deliveryMethod: 'Способ получения',
      methodDelivery: 'Доставка по Узбекистану',
      methodPickup: 'Самовывоз из магазина',
      region: 'Регион / область',
      city: 'Город / район',
      address: 'Адрес доставки',
      comment: 'Комментарий к заказу',
      submitOrder: 'Отправить заказ',
      submitting: 'Оформление...',
      orderSummary: 'Состав заказа',
      total: 'Итого к подтверждению',
      successTitle: 'Заказ принят',
      orderNumberLabel: 'Номер заказа',
      nextSteps:
        'Менеджер свяжется с вами по указанному телефону, подтвердит наличие, стоимость доставки и согласует оплату.',
      telegramNoteSent: 'Уведомление передано менеджеру в Telegram.',
      telegramNotePending:
        'Заказ сохранён в системе магазина. Передача уведомления в Telegram ожидает настройки или повторной отправки администратором.',
    },
    services: {
      sharpeningTitle: 'Заточка парикмахерских ножниц',
      repairTitle: 'Ремонт парикмахерских машинок',
      supportedTools: 'Поддерживаемые инструменты',
      turnaround: 'Условия и ориентировочный срок',
      duration: 'Длительность слота',
      priceLabel: 'Стоимость',
      bookNow: 'Записаться на удобное время',
      repairPreFormTitle: 'Укажите инструмент перед записью',
      repairPreFormSubtitle:
        'Модель машинки и описание неисправности будут автоматически перенесены в форму записи.',
    },
    booking: {
      title: 'Запись на сервис',
      subtitle: 'Отображаются только свободные интервалы в часовом поясе Asia/Tashkent.',
      selectService: 'Выберите услугу',
      selectDate: 'Выберите дату',
      selectTime: 'Свободное время',
      noSlotsForDate: 'На выбранную дату свободных интервалов нет (выходной или всё занято).',
      customerName: 'Ваше имя',
      customerPhone: 'Телефон для связи',
      toolModel: 'Модель инструмента',
      problemDescription: 'Описание задачи или неисправности',
      submitBooking: 'Подтвердить запись',
      submitting: 'Бронирование...',
      successTitle: 'Запись создана',
      bookingNumberLabel: 'Номер записи',
      scheduledFor: 'Выбранное время (Asia/Tashkent)',
      slotConflictError: 'Это время только что заняли. Выберите другой свободный интервал.',
    },
    pages: {
      deliveryTitle: 'Доставка по Узбекистану и самовывоз',
      paymentTitle: 'Порядок подтверждения и оплата',
      aboutTitle: 'О бренде SWORD',
      contactsTitle: 'Контакты магазина',
      privacyTitle: 'Политика конфиденциальности',
      addressLabel: 'Адрес магазина',
      phoneLabel: 'Телефон',
      telegramLabel: 'Telegram',
      workingHoursLabel: 'График работы',
      mapLinkLabel: 'Открыть на карте',
    },
    footer: {
      tagline: 'Профессиональные парикмахерские инструменты и сервисная мастерская в Узбекистане.',
      navigation: 'Разделы',
      services: 'Сервис',
      legal: 'Информация',
    },
  },
  uz: {
    nav: {
      catalog: 'Katalog',
      sharpening: 'Charxlash',
      repair: "Ta'mirlash",
      booking: 'Yozilish',
      delivery: 'Yetkazib berish',
      about: 'Brend haqida',
      contacts: 'Kontaktlar',
      privacy: 'Maxfiylik',
      cart: 'Savat',
      admin: 'Admin',
    },
    common: {
      currency: 'UZS',
      uzbekistanTimezone: 'Vaqt: Asia/Tashkent (UTC+5)',
      demoLabel: 'DEMO MAHSULOT',
      inStock: 'Mavjud',
      outOfStock: 'Mavjud emas',
      addToCart: "Savatga qo'shish",
      addedToCart: "Savatga qo'shildi",
      viewDetails: 'Batafsil',
      backToCatalog: 'Katalogga qaytish',
      loading: 'Yuklanmoqda...',
      errorRetry: "Ma'lumotlarni yuklashda xatolik. Sahifani yangilang.",
      noDataConfigured: "Ma'lumotlar egasi tomonidan hali kiritilmagan (admin panelda sozlanadi).",
      deliveryFeeByManager: 'Yetkazib berish narxini menejer tasdiqlaydi',
      priceAfterInspection: "Ko'rikdan keyin narx",
      priceAfterDiagnostics: 'Diagnostikadan keyin narx',
      minutesShort: 'daq',
      fallbackNotice: "Tanlangan til uchun tarjima hali kiritilmagan — mavjud matn ko'rsatilmoqda.",
    },
    home: {
      eyebrow: "O'zbekiston · Professional asboblar",
      heroTitle: 'SWORD professional sartaroshlik asboblari',
      heroSubtitle:
        "Kesish va filirovka qaychilari, karbon taroqlar, qaychilarni professional charxlash va sartaroshlik mashinkalarini ta'mirlash.",
      ctaCatalog: "Katalogga o'tish",
      ctaBooking: 'Xizmatga yozilish',
      categoriesTitle: 'Asosiy toifalar',
      featuredTitle: 'Ommabop asboblar',
      featuredAction: 'Barcha katalog',
      servicesTitle: "Servis markazi: charxlash va ta'mirlash",
      servicesSubtitle:
        "Ustaxona jadvali bo'yicha bo'sh vaqtga onlayn yozilish (Asia/Tashkent vaqti).",
      advantagesTitle: "SWORD do'koni yondashuvi",
      advantage1Title: 'Har bir model tekshiruvi',
      advantage1Body:
        "UZS dagi amaldagi narxlar va mavjudlik to'g'ridan-to'g'ri do'kon bazasidan yangilanadi.",
      advantage2Title: 'Menejer tasdig‘i bilan buyurtma',
      advantage2Body:
        "Saytda buyurtma bering — menejer siz bilan bog'lanib, to'lov va yetkazib berishni kelishadi.",
      advantage3Title: "Charxlash va ta'mirlash ustaxonasi",
      advantage3Body:
        "Faqat bo'sh vaqt oralig'iga yozilish — navbatsiz va ortiqcha kutishsiz.",
      contactsTitle: "Do'kon va kontaktlar",
    },
    catalog: {
      title: 'SWORD asboblar katalogi',
      searchPlaceholder: "Nomi yoki artikul bo'yicha qidirish...",
      allCategories: 'Barcha toifalar',
      purposeLabel: 'Vazifasi',
      allPurposes: 'Barchasi',
      purposeCutting: 'Tekis kesish',
      purposeThinning: 'Filirovka',
      purposeCombs: 'Taroqlar',
      purposeAccessories: 'Aksessuarlar',
      sizeLabel: "O'lchami (dyuym)",
      allSizes: "Barcha o'lchamlar",
      onlyInStock: 'Faqat mavjudlari',
      sortLabel: 'Saralash',
      sortFeatured: 'Tavsiya etilgan',
      sortPriceAsc: 'Avval arzonlari',
      sortPriceDesc: 'Avval qimmatlari',
      sortNewest: 'Yangi kelganlar',
      emptyTitle: 'Asboblar topilmadi',
      emptyBody: "Filtrlarni tozalab ko'ring yoki qidiruv so'zini o'zgartiring.",
      resetFilters: 'Filtrlarni tozalash',
      minPrice: 'Narx dan (UZS)',
      maxPrice: 'Narx gacha (UZS)',
    },
    product: {
      sku: 'Artikul',
      bladeSize: "Tig' o'lchami",
      steelType: "Po'lat turi",
      handleType: 'Tutqich turi',
      specsTitle: 'Texnik xususiyatlar',
      descriptionTitle: 'Tavsif',
      warrantyTitle: 'Kafolat va originallik',
      deliveryTitle: "Yetkazib berish va to'lov",
      notFound: 'Mahsulot topilmadi.',
    },
    cart: {
      title: 'Savat',
      empty: "Savat bo'sh. Katalogdan asboblarni tanlang.",
      subtotal: 'Mahsulotlar summasi',
      checkoutCta: 'Buyurtmani rasmiylashtirish',
      remove: "O'chirish",
      quantity: 'Soni',
      continueShopping: 'Katalogga qaytish',
    },
    checkout: {
      title: 'Buyurtmani rasmiylashtirish',
      subtitle: "Saytda onlayn to'lov talab qilinmaydi. Menejer tasdiqlash uchun bog'lanadi.",
      customerName: 'Ismingiz',
      customerPhone: 'Telefon (masalan, +998 90 123 45 67)',
      deliveryMethod: 'Olish usuli',
      methodDelivery: "O'zbekiston bo'ylab yetkazib berish",
      methodPickup: "Do'kondan olib ketish",
      region: 'Viloyat / hudud',
      city: 'Shahar / tuman',
      address: 'Yetkazib berish manzili',
      comment: 'Buyurtmaga izoh',
      submitOrder: 'Buyurtmani yuborish',
      submitting: 'Rasmiylashtirilmoqda...',
      orderSummary: 'Buyurtma tarkibi',
      total: 'Tasdiqlash uchun jami',
      successTitle: 'Buyurtma qabul qilindi',
      orderNumberLabel: 'Buyurtma raqami',
      nextSteps:
        "Menejer ko'rsatilgan telefon raqamingizga qo'ng'iroq qilib, mavjudlik, yetkazib berish narxi va to'lovni kelishadi.",
      telegramNoteSent: 'Xabarnoma Telegram orqali menejerga yuborildi.',
      telegramNotePending:
        "Buyurtma bazada saqlandi. Telegram xabarnomasi sozlanishini yoki administrator qayta yuborishini kutmoqda.",
    },
    services: {
      sharpeningTitle: 'Sartaroshlik qaychilarini charxlash',
      repairTitle: "Sartaroshlik mashinkalarini ta'mirlash",
      supportedTools: "Qo'llab-quvvatlanadigan asboblar",
      turnaround: 'Shartlar va taxminiy muddat',
      duration: 'Vaqt davomiyligi',
      priceLabel: 'Narxi',
      bookNow: 'Qulay vaqtga yozilish',
      repairPreFormTitle: "Yozilishdan oldin asbobni ko'rsating",
      repairPreFormSubtitle:
        "Mashinka modeli va nosozlik tavsifi yozilish shakliga avtomatik o'tkaziladi.",
    },
    booking: {
      title: 'Xizmatga yozilish',
      subtitle: "Faqat Asia/Tashkent vaqt mintaqasidagi bo'sh oraliqlar ko'rsatiladi.",
      selectService: 'Xizmatni tanlang',
      selectDate: 'Sanani tanlang',
      selectTime: "Bo'sh vaqtlar",
      noSlotsForDate: "Tanlangan sanada bo'sh vaqt yo'q (dam olish kuni yoki hammasi band).",
      customerName: 'Ismingiz',
      customerPhone: 'Aloqa telefoni',
      toolModel: 'Asbob modeli',
      problemDescription: 'Vazifa yoki nosozlik tavsifi',
      submitBooking: 'Yozilishni tasdiqlash',
      submitting: 'Band qilinmoqda...',
      successTitle: 'Yozilish yaratildi',
      bookingNumberLabel: 'Yozilish raqami',
      scheduledFor: 'Tanlangan vaqt (Asia/Tashkent)',
      slotConflictError: "Bu vaqt hozirgina band qilindi. Boshqa bo'sh vaqtni tanlang.",
    },
    pages: {
      deliveryTitle: "O'zbekiston bo'ylab yetkazib berish va olib ketish",
      paymentTitle: "Tasdiqlash tartibi va to'lov",
      aboutTitle: 'SWORD brendi haqida',
      contactsTitle: "Do'kon kontaktlari",
      privacyTitle: 'Maxfiylik siyosati',
      addressLabel: "Do'kon manzili",
      phoneLabel: 'Telefon',
      telegramLabel: 'Telegram',
      workingHoursLabel: 'Ish jadvali',
      mapLinkLabel: 'Xaritada ochish',
    },
    footer: {
      tagline: "O'zbekistondagi professional sartaroshlik asboblari va servis ustaxonasi.",
      navigation: "Bo'limlar",
      services: 'Servis',
      legal: "Ma'lumot",
    },
  },
  en: {
    nav: {
      catalog: 'Catalog',
      sharpening: 'Sharpening',
      repair: 'Repair',
      booking: 'Book Service',
      delivery: 'Delivery',
      about: 'About SWORD',
      contacts: 'Contacts',
      privacy: 'Privacy',
      cart: 'Cart',
      admin: 'Admin',
    },
    common: {
      currency: 'UZS',
      uzbekistanTimezone: 'Timezone: Asia/Tashkent (UTC+5)',
      demoLabel: 'DEMO ITEM',
      inStock: 'In stock',
      outOfStock: 'Out of stock',
      addToCart: 'Add to cart',
      addedToCart: 'Added to cart',
      viewDetails: 'View details',
      backToCatalog: 'Back to catalog',
      loading: 'Loading...',
      errorRetry: 'Failed to load data. Please refresh the page.',
      noDataConfigured: 'Details have not been provided by the store owner yet (editable in Admin).',
      deliveryFeeByManager: 'Delivery fee will be confirmed by the manager',
      priceAfterInspection: 'Price after inspection',
      priceAfterDiagnostics: 'Price after diagnostics',
      minutesShort: 'min',
      fallbackNotice: 'Translation for the selected language is not yet entered — showing available version.',
    },
    home: {
      eyebrow: 'Uzbekistan · Professional Instruments',
      heroTitle: 'SWORD Professional Hairdressing Instruments',
      heroSubtitle:
        'Precision cutting and thinning shears, carbon combs, professional scissor sharpening, and clipper repair.',
      ctaCatalog: 'Browse Catalog',
      ctaBooking: 'Book Service',
      categoriesTitle: 'Core Categories',
      featuredTitle: 'Featured Instruments',
      featuredAction: 'Full Catalog',
      servicesTitle: 'Service Workshop: Sharpening & Repair',
      servicesSubtitle:
        'Real-time slot booking based on workshop schedule (Asia/Tashkent timezone).',
      advantagesTitle: 'The SWORD Standard',
      advantage1Title: 'Verified Catalog & Pricing',
      advantage1Body:
        'All UZS prices and stock statuses are validated directly against the store database.',
      advantage2Title: 'Manager-Confirmed Orders',
      advantage2Body:
        'Place your order online — our manager contacts you to confirm payment and delivery across Uzbekistan.',
      advantage3Title: 'Precision Workshop Booking',
      advantage3Body:
        'Reserve exact open slots with database-enforced conflict prevention.',
      contactsTitle: 'Store & Contacts',
    },
    catalog: {
      title: 'SWORD Instrument Catalog',
      searchPlaceholder: 'Search by name or SKU...',
      allCategories: 'All Categories',
      purposeLabel: 'Purpose',
      allPurposes: 'Any',
      purposeCutting: 'Cutting',
      purposeThinning: 'Thinning',
      purposeCombs: 'Combs',
      purposeAccessories: 'Accessories',
      sizeLabel: 'Size (inches)',
      allSizes: 'All sizes',
      onlyInStock: 'In stock only',
      sortLabel: 'Sort by',
      sortFeatured: 'Featured',
      sortPriceAsc: 'Price: Low to High',
      sortPriceDesc: 'Price: High to Low',
      sortNewest: 'Newest',
      emptyTitle: 'No instruments found',
      emptyBody: 'Try resetting your filters or adjusting your search query.',
      resetFilters: 'Reset filters',
      minPrice: 'Min price (UZS)',
      maxPrice: 'Max price (UZS)',
    },
    product: {
      sku: 'SKU',
      bladeSize: 'Blade size',
      steelType: 'Steel grade',
      handleType: 'Handle geometry',
      specsTitle: 'Specifications',
      descriptionTitle: 'Description',
      warrantyTitle: 'Warranty & Authenticity',
      deliveryTitle: 'Delivery & Payment',
      notFound: 'Product not found.',
    },
    cart: {
      title: 'Shopping Cart',
      empty: 'Your cart is empty. Add instruments from the catalog.',
      subtotal: 'Subtotal',
      checkoutCta: 'Proceed to Checkout',
      remove: 'Remove',
      quantity: 'Qty',
      continueShopping: 'Browse catalog',
    },
    checkout: {
      title: 'Checkout',
      subtitle: 'No online prepayment required. Our manager confirms your order and payment separately.',
      customerName: 'Your name',
      customerPhone: 'Phone number (e.g. +998 90 123 45 67)',
      deliveryMethod: 'Fulfillment method',
      methodDelivery: 'Delivery across Uzbekistan',
      methodPickup: 'In-store pickup',
      region: 'Region',
      city: 'City / District',
      address: 'Street address',
      comment: 'Order comment',
      submitOrder: 'Submit Order',
      submitting: 'Submitting...',
      orderSummary: 'Order Summary',
      total: 'Total to confirm',
      successTitle: 'Order Received',
      orderNumberLabel: 'Order Number',
      nextSteps:
        'Our manager will call you to confirm availability, delivery cost, and payment method.',
      telegramNoteSent: 'Order notification delivered to manager via Telegram.',
      telegramNotePending:
        'Order saved in the store database. Telegram delivery is awaiting configuration or admin retry.',
    },
    services: {
      sharpeningTitle: 'Professional Scissor Sharpening',
      repairTitle: 'Clipper & Trimmer Repair',
      supportedTools: 'Supported tools',
      turnaround: 'Conditions & estimated turnaround',
      duration: 'Slot duration',
      priceLabel: 'Pricing',
      bookNow: 'Book available slot',
      repairPreFormTitle: 'Specify your clipper before booking',
      repairPreFormSubtitle:
        'Your model and fault description will carry straight into the booking form.',
    },
    booking: {
      title: 'Service Booking',
      subtitle: 'Only genuinely open time slots in Asia/Tashkent timezone are shown.',
      selectService: 'Select service',
      selectDate: 'Select date',
      selectTime: 'Available time slots',
      noSlotsForDate: 'No available time slots for this date (closed or fully booked).',
      customerName: 'Your name',
      customerPhone: 'Contact phone',
      toolModel: 'Instrument model',
      problemDescription: 'Task or issue description',
      submitBooking: 'Confirm Booking',
      submitting: 'Booking...',
      successTitle: 'Booking Confirmed',
      bookingNumberLabel: 'Booking Number',
      scheduledFor: 'Scheduled time (Asia/Tashkent)',
      slotConflictError: 'This slot was just booked by someone else. Please pick another time.',
    },
    pages: {
      deliveryTitle: 'Delivery Across Uzbekistan & Store Pickup',
      paymentTitle: 'Confirmation & Payment Terms',
      aboutTitle: 'About SWORD',
      contactsTitle: 'Store Contacts',
      privacyTitle: 'Privacy Policy',
      addressLabel: 'Store address',
      phoneLabel: 'Phone',
      telegramLabel: 'Telegram',
      workingHoursLabel: 'Working hours',
      mapLinkLabel: 'Open on map',
    },
    footer: {
      tagline: 'Professional hairdressing instruments and service workshop in Uzbekistan.',
      navigation: 'Storefront',
      services: 'Workshop',
      legal: 'Information',
    },
  },
};
