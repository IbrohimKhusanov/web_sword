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
    primaryNavigation: string;
    mobileNavigation: string;
    language: string;
    openMenu: string;
    closeMenu: string;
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
    pageNotFound: string;
    backHome: string;
    retryAction: string;
  };
  home: {
    eyebrow: string;
    heroTitle: string;
    heroSubtitle: string;
    ctaCatalog: string;
    ctaBooking: string;
    categoriesKicker: string;
    categoriesTitle: string;
    featuredKicker: string;
    featuredTitle: string;
    featuredAction: string;
    storyKicker: string;
    storyTitle: string;
    storyBody: string;
    storyCta: string;
    servicesKicker: string;
    servicesTitle: string;
    servicesSubtitle: string;
    sharpeningCardTitle: string;
    sharpeningCardBody: string;
    repairCardTitle: string;
    repairCardBody: string;
    serviceStep1: string;
    serviceStep2: string;
    serviceStep3: string;
    advantage1Title: string;
    advantage2Title: string;
    advantage3Title: string;
    advantage4Title: string;
    advantagesTitle: string;
    advantage1Body: string;
    advantage2Body: string;
    advantage3Body: string;
    contactsKicker: string;
    contactsTitle: string;
    deliverySummaryTitle: string;
    deliverySummaryBody: string;
    pickupSummaryTitle: string;
    finderTitle: string;
    finderBody: string;
    finderWorkLabel: string;
    finderStraight: string;
    finderThinning: string;
    finderExperienceLabel: string;
    finderNew: string;
    finderExperienced: string;
    finderHandLabel: string;
    finderSmall: string;
    finderMedium: string;
    finderLarge: string;
    finderSubmit: string;
    finderLoading: string;
    finderEmpty: string;
    finderError: string;
    finderNote: string;
    finderNewNote: string;
    finderExperiencedNote: string;
    sizeGuideTitle: string;
    sizeGuideBody: string;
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
    filtersButton: string;
    filtersTitle: string;
    applyFilters: string;
    resultsCount: string;
    categoryGroupLabel: string;
    closeFilters: string;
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
    decreaseQuantity: string;
    increaseQuantity: string;
    imageLabel: string;
  };
  cart: {
    title: string;
    close: string;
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
    validationError: string;
    submitError: string;
    networkError: string;
    nameInvalid: string;
    phoneInvalid: string;
    regionRequired: string;
    cityRequired: string;
    addressRequired: string;
    fieldInvalid: string;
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
    previousStep: string;
    nextStep: string;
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
      primaryNavigation: 'Основная навигация',
      mobileNavigation: 'Мобильная навигация',
      language: 'Выбор языка',
      openMenu: 'Открыть меню',
      closeMenu: 'Закрыть меню',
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
      pageNotFound: 'Страница не найдена.',
      backHome: 'На главную',
      retryAction: 'Повторить',
    },
    home: {
      eyebrow: 'SWORD UZBEKISTAN / PROFESSIONAL TOOLS',
      heroTitle: 'Точность в каждом движении',
      heroSubtitle:
        'Профессиональные прямые и филировочные ножницы SWORD, расчёски и принадлежности, а также заточка и ремонт парикмахерского инструмента.',
      ctaCatalog: 'Выбрать ножницы',
      ctaBooking: 'Заточка и ремонт',
      categoriesKicker: 'АССОРТИМЕНТ',
      categoriesTitle: 'Основные категории',
      featuredKicker: 'КАТАЛОГ В UZS',
      featuredTitle: 'Бестселлеры',
      featuredAction: 'Весь каталог',
      storyKicker: 'О БРЕНДЕ',
      storyTitle: 'Инструмент, созданный для чистой геометрии среза',
      storyBody:
        'SWORD — профессиональный инструмент для мастеров, которым важны баланс полотен, предсказуемый ход и сервис без компромиссов.',
      storyCta: 'О бренде',
      servicesKicker: 'СЕРВИСНАЯ МАСТЕРСКАЯ',
      servicesTitle: 'Заточка и ремонт',
      servicesSubtitle:
        'Онлайн-запись на свободное время по графику мастерской.',
      sharpeningCardTitle: 'Профессиональная заточка ножниц',
      sharpeningCardBody:
        'Восстановление остроты кромки, проверка хода и натяжения полотен. Итоговая стоимость подтверждается после осмотра.',
      repairCardTitle: 'Ремонт парикмахерских машинок',
      repairCardBody:
        'Диагностика и обслуживание профессиональных машинок и триммеров с предварительным описанием неисправности при записи.',
      serviceStep1: 'Заявка',
      serviceStep2: 'Передача инструмента',
      serviceStep3: 'Выполнение работы',
      advantagesTitle: 'Стандарты SWORD',
      advantage1Title: 'Профессиональные инструменты SWORD',
      advantage1Body:
        'Актуальный ассортимент ножниц и принадлежностей с честными ценами в UZS.',
      advantage2Title: 'Доставка по Узбекистану',
      advantage2Body:
        'Отправка заказов по регионам Узбекистана и самовывоз из магазина.',
      advantage3Title: 'Заточка и ремонт',
      advantage3Body:
        'Сервисное обслуживание ножниц и машинок по предварительной записи.',
      advantage4Title: 'Помощь с выбором через менеджера',
      contactsKicker: 'ДОСТАВКА И КОНТАКТЫ',
      contactsTitle: 'Доставка, самовывоз и связь с магазином',
      deliverySummaryTitle: 'Доставка по Узбекистану',
      deliverySummaryBody: 'Стоимость и условия доставки подтверждает менеджер при оформлении заказа.',
      pickupSummaryTitle: 'Самовывоз и график',
      finderTitle: 'Подберите ножницы под свою работу',
      finderBody: 'Ответьте на три вопроса — покажем модели из каталога с подходящим назначением и размером полотна.',
      finderWorkLabel: 'Какой срез нужен чаще?',
      finderStraight: 'Прямой срез',
      finderThinning: 'Филировка',
      finderExperienceLabel: 'Ваш опыт',
      finderNew: 'Начинаю работать',
      finderExperienced: 'Опытный мастер',
      finderHandLabel: 'Размер руки',
      finderSmall: 'Небольшая',
      finderMedium: 'Средняя',
      finderLarge: 'Крупная',
      finderSubmit: 'Подобрать модели',
      finderLoading: 'Ищем модели в каталоге…',
      finderEmpty: 'Подходящих моделей сейчас нет. Посмотрите полный каталог или свяжитесь с менеджером.',
      finderError: 'Не удалось загрузить каталог. Попробуйте ещё раз.',
      finderNote: 'Подбор опирается на назначение и размер, указанные в карточках товаров. Проверьте характеристики модели перед заказом.',
      finderNewNote: 'Если вы только начинаете, сверьте длину полотна и посадку рукояти с менеджером перед покупкой.',
      finderExperiencedNote: 'Для точного выбора сравните длину полотна и параметры рукояти в карточках моделей.',
      sizeGuideTitle: 'Сравните длину полотна',
      sizeGuideBody: 'Шкала показывает дюймы. Нажмите размер, чтобы открыть соответствующие модели из каталога.',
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
      filtersButton: 'Фильтры',
      filtersTitle: 'Фильтры каталога',
      applyFilters: 'Показать',
      resultsCount: 'Позиций',
      categoryGroupLabel: 'Категории каталога',
      closeFilters: 'Закрыть фильтры',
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
      decreaseQuantity: 'Уменьшить количество',
      increaseQuantity: 'Увеличить количество',
      imageLabel: 'Фото товара',
    },
    cart: {
      title: 'Корзина',
      close: 'Закрыть корзину',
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
      validationError: 'Проверьте данные в форме.',
      submitError: 'Не удалось оформить заказ. Попробуйте ещё раз.',
      networkError: 'Не удалось связаться с сервером. Проверьте подключение и повторите попытку.',
      nameInvalid: 'Введите имя длиной не менее двух символов.',
      phoneInvalid: 'Введите телефон в допустимом формате.',
      regionRequired: 'Укажите регион для доставки.',
      cityRequired: 'Укажите город для доставки.',
      addressRequired: 'Введите адрес доставки.',
      fieldInvalid: 'Проверьте значение в этом поле.',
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
      previousStep: 'Назад',
      nextStep: 'Далее',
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
      primaryNavigation: 'Asosiy navigatsiya',
      mobileNavigation: 'Mobil navigatsiya',
      language: 'Tilni tanlash',
      openMenu: 'Menyuni ochish',
      closeMenu: 'Menyuni yopish',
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
      pageNotFound: 'Sahifa topilmadi.',
      backHome: 'Bosh sahifaga',
      retryAction: 'Qayta urinish',
    },
    home: {
      eyebrow: 'SWORD UZBEKISTAN / PROFESSIONAL TOOLS',
      heroTitle: 'Har bir harakatda aniqlik',
      heroSubtitle:
        "SWORD professional tekis va filirovka qaychilari, taroqlar va sartaroshlik aksessuarlari, shuningdek qaychi charxlash hamda mashinkalarni ta'mirlash.",
      ctaCatalog: 'Qaychi tanlash',
      ctaBooking: "Charxlash va ta'mirlash",
      categoriesKicker: 'ASSORTIMENT',
      categoriesTitle: 'Asosiy toifalar',
      featuredKicker: 'UZS KATALOGI',
      featuredTitle: 'Ommabop modellar',
      featuredAction: 'Barcha katalog',
      storyKicker: 'BREND HAQIDA',
      storyTitle: 'Toza kesish geometriyasi uchun yaratilgan asbob',
      storyBody:
        "SWORD — tig' balansi, aniq yurish va ishonchli servisni qadrlaydigan ustalar uchun professional asboblar.",
      storyCta: 'Brend haqida',
      servicesKicker: 'SERVIS USTAXONASI',
      servicesTitle: "Charxlash va ta'mirlash",
      servicesSubtitle:
        "Ustaxona jadvali bo'yicha bo'sh vaqtga onlayn yozilish.",
      sharpeningCardTitle: 'Qaychilarni professional charxlash',
      sharpeningCardBody:
        "Tig' o'tkirligini tiklash, yurish va tortish kuchini sozlash. Yakuniy narx ko'rikdan keyin tasdiqlanadi.",
      repairCardTitle: "Sartaroshlik mashinkalarini ta'mirlash",
      repairCardBody:
        "Professional mashinka va trimmerlarni diagnostika qilish va ta'mirlash, yozilishda nosozlikni ko'rsatish imkoniyati bilan.",
      serviceStep1: 'Ariza',
      serviceStep2: 'Asbobni topshirish',
      serviceStep3: 'Ishni bajarish',
      advantagesTitle: 'SWORD standartlari',
      advantage1Title: 'SWORD professional asboblari',
      advantage1Body:
        "UZS dagi amaldagi narxlar va mavjudlik holati bilan do'kon assortimenti.",
      advantage2Title: "O'zbekiston bo'ylab yetkazib berish",
      advantage2Body:
        "Buyurtmalarni hududlarga yetkazib berish va do'kondan olib ketish.",
      advantage3Title: "Charxlash va ta'mirlash",
      advantage3Body:
        "Qaychi va mashinkalar uchun oldindan yozilish asosida servis xizmati.",
      advantage4Title: 'Menejer orqali tanlashda yordam',
      contactsKicker: 'YETKAZIB BERISH VA KONTAKTLAR',
      contactsTitle: "Yetkazib berish, olib ketish va do'kon bilan aloqa",
      deliverySummaryTitle: "O'zbekiston bo'ylab yetkazib berish",
      deliverySummaryBody: 'Yetkazib berish narxi va shartlarini buyurtma vaqtida menejer tasdiqlaydi.',
      pickupSummaryTitle: 'Olib ketish va ish vaqti',
      finderTitle: 'Ishingizga mos qaychini toping',
      finderBody: "Uchta savolga javob bering — katalogdagi vazifasi va tig' o'lchami mos modellarni ko'rsatamiz.",
      finderWorkLabel: 'Ko‘proq qaysi kesim kerak?',
      finderStraight: 'Tekis kesish',
      finderThinning: 'Filirovka',
      finderExperienceLabel: 'Tajribangiz',
      finderNew: 'Endi boshlayapman',
      finderExperienced: 'Tajribali usta',
      finderHandLabel: 'Qo‘l o‘lchami',
      finderSmall: 'Kichik',
      finderMedium: 'O‘rtacha',
      finderLarge: 'Katta',
      finderSubmit: 'Modellarni tanlash',
      finderLoading: 'Katalogdan modellar qidirilmoqda…',
      finderEmpty: 'Hozir mos model topilmadi. To‘liq katalogni ko‘ring yoki menejerga yozing.',
      finderError: 'Katalogni yuklab bo‘lmadi. Qayta urinib ko‘ring.',
      finderNote: 'Tanlov mahsulot kartasidagi vazifa va tig‘ o‘lchamiga asoslanadi. Buyurtmadan oldin model xususiyatlarini tekshiring.',
      finderNewNote: "Yangi boshlayotgan bo'lsangiz, xariddan oldin tig' uzunligi va dastak qulayligini menejer bilan aniqlashtiring.",
      finderExperiencedNote: "Aniq tanlov uchun modellardagi tig' uzunligi va dastak xususiyatlarini solishtiring.",
      sizeGuideTitle: "Tig' uzunligini solishtiring",
      sizeGuideBody: "Shkala dyuymda berilgan. O'lchamni bosing — katalogdagi mos modellar ochiladi.",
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
      filtersButton: 'Filtrlar',
      filtersTitle: 'Katalog filtrlari',
      applyFilters: "Ko'rsatish",
      resultsCount: 'Pozitsiyalar',
      categoryGroupLabel: 'Katalog toifalari',
      closeFilters: 'Filtrlarni yopish',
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
      decreaseQuantity: 'Miqdorni kamaytirish',
      increaseQuantity: 'Miqdorni oshirish',
      imageLabel: 'Mahsulot rasmi',
    },
    cart: {
      title: 'Savat',
      close: 'Savatni yopish',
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
      validationError: "Shakldagi ma'lumotlarni tekshiring.",
      submitError: "Buyurtmani rasmiylashtirib bo'lmadi. Qayta urinib ko'ring.",
      networkError: "Server bilan bog'lanib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring.",
      nameInvalid: 'Kamida ikki belgidan iborat ism kiriting.',
      phoneInvalid: 'Telefon raqamini toʻgʻri formatda kiriting.',
      regionRequired: 'Yetkazib berish hududini kiriting.',
      cityRequired: 'Yetkazib berish shahrini kiriting.',
      addressRequired: 'Yetkazib berish manzilini kiriting.',
      fieldInvalid: "Bu maydondagi qiymatni tekshiring.",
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
      previousStep: 'Orqaga',
      nextStep: 'Keyingi',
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
      primaryNavigation: 'Primary navigation',
      mobileNavigation: 'Mobile navigation',
      language: 'Language selection',
      openMenu: 'Open menu',
      closeMenu: 'Close menu',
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
      pageNotFound: 'Page not found.',
      backHome: 'Back to Home',
      retryAction: 'Try again',
    },
    home: {
      eyebrow: 'SWORD UZBEKISTAN / PROFESSIONAL TOOLS',
      heroTitle: 'Precision in every movement',
      heroSubtitle:
        'Professional SWORD straight and thinning shears, barber combs and tools, plus precision scissor sharpening and clipper repair.',
      ctaCatalog: 'Choose shears',
      ctaBooking: 'Sharpening & repair',
      categoriesKicker: 'COLLECTION',
      categoriesTitle: 'Core categories',
      featuredKicker: 'UZS CATALOG',
      featuredTitle: 'Bestsellers',
      featuredAction: 'Full catalog',
      storyKicker: 'ABOUT THE BRAND',
      storyTitle: 'Instruments engineered for clean cutting geometry',
      storyBody:
        'SWORD brings professional cutting instruments and workshop care to stylists and barbers who rely on blade balance and reliable service.',
      storyCta: 'About SWORD',
      servicesKicker: 'SERVICE WORKSHOP',
      servicesTitle: 'Sharpening & Repair',
      servicesSubtitle:
        'Real-time online slot booking synced with the workshop schedule.',
      sharpeningCardTitle: 'Professional scissor sharpening',
      sharpeningCardBody:
        'Edge restoration, blade balance, and pivot tension alignment. Final pricing is confirmed after inspection.',
      repairCardTitle: 'Hair clipper & trimmer repair',
      repairCardBody:
        'Diagnostics and servicing for professional clippers and trimmers with issue details carried straight into booking.',
      serviceStep1: 'Request',
      serviceStep2: 'Tool handover',
      serviceStep3: 'Workshop service',
      advantagesTitle: 'The SWORD Standard',
      advantage1Title: 'SWORD professional instruments',
      advantage1Body:
        'Verified catalog pricing in UZS and real-time availability straight from the store database.',
      advantage2Title: 'Delivery across Uzbekistan',
      advantage2Body:
        'Nationwide delivery across Uzbekistan and in-store pickup options.',
      advantage3Title: 'Sharpening & repair',
      advantage3Body:
        'Dedicated workshop servicing for shears and clippers with reserved appointment slots.',
      advantage4Title: 'Manager selection guidance',
      contactsKicker: 'DELIVERY & CONTACTS',
      contactsTitle: 'Delivery, pickup and store contacts',
      deliverySummaryTitle: 'Delivery across Uzbekistan',
      deliverySummaryBody: 'Delivery cost and arrangement are confirmed directly by our manager.',
      pickupSummaryTitle: 'Store pickup & hours',
      finderTitle: 'Find shears for your work',
      finderBody: 'Answer three questions to see catalog models with a matching purpose and blade size.',
      finderWorkLabel: 'Which cutting work do you do most?',
      finderStraight: 'Straight cutting',
      finderThinning: 'Thinning',
      finderExperienceLabel: 'Your experience',
      finderNew: 'I’m getting started',
      finderExperienced: 'Experienced stylist',
      finderHandLabel: 'Hand size',
      finderSmall: 'Small',
      finderMedium: 'Medium',
      finderLarge: 'Large',
      finderSubmit: 'Find matching models',
      finderLoading: 'Searching the catalog…',
      finderEmpty: 'No matching models are available right now. Browse the full catalog or contact the store.',
      finderError: 'The catalog could not be loaded. Please try again.',
      finderNote: 'Recommendations use the purpose and blade size listed on each product. Review the model specifications before ordering.',
      finderNewNote: 'If you are new to the craft, ask the store to help confirm blade length and handle fit before ordering.',
      finderExperiencedNote: 'For a precise choice, compare blade length and handle details across the product cards.',
      sizeGuideTitle: 'Compare blade lengths',
      sizeGuideBody: 'The scale is in inches. Select a size to view matching models in the catalog.',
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
      filtersButton: 'Filters',
      filtersTitle: 'Catalog filters',
      applyFilters: 'Apply',
      resultsCount: 'Items',
      categoryGroupLabel: 'Catalog categories',
      closeFilters: 'Close filters',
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
      decreaseQuantity: 'Decrease quantity',
      increaseQuantity: 'Increase quantity',
      imageLabel: 'Product image',
    },
    cart: {
      title: 'Shopping Cart',
      close: 'Close cart',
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
      validationError: 'Check the information in the form.',
      submitError: 'The order could not be submitted. Please try again.',
      networkError: 'Could not reach the server. Check your connection and try again.',
      nameInvalid: 'Enter a name with at least two characters.',
      phoneInvalid: 'Enter a phone number in a valid format.',
      regionRequired: 'Enter a delivery region.',
      cityRequired: 'Enter a delivery city.',
      addressRequired: 'Enter a delivery address.',
      fieldInvalid: 'Check the value in this field.',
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
      previousStep: 'Back',
      nextStep: 'Continue',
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

