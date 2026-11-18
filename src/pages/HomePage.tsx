import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { pickLocalizedField } from '../shared/i18n';
import { formatUzs } from '../shared/validation';
import { MediaImage } from '../components/MediaImage';
import { ProductCard } from '../components/ProductCard';

function getCategoryImage(slug: string): string {
  if (slug.includes('cutting')) {
    return '/assets/aistudio/IMG_0138_c034dced.JPG';
  }
  if (slug.includes('thinning')) {
    return '/assets/aistudio/IMG_0139_737660bf.JPG';
  }
  if (slug.includes('comb') || slug.includes('tool')) {
    return '/src/assets/images/product_sword_carbon_comb_1794917776369.jpg';
  }
  return '/assets/aistudio/photo_2026-04-19_10-55-49_e553f091.jpg';
}

export function HomePage() {
  const {
    t,
    locale,
    navigate,
    localePath,
    bootstrap,
    bootstrapLoading,
    bootstrapError,
    reloadBootstrap,
  } = useStore();

  const settings = bootstrap?.settings;
  const allCategories = bootstrap?.categories ?? [];
  const featured = bootstrap?.featuredProducts ?? [];
  const services = bootstrap?.services ?? [];

  // Select the 3 core editorial categories in logical order
  const preferredSlugs = ['cutting-shears', 'thinning-shears', 'combs-and-tools'];
  const preferredCats = preferredSlugs
    .map((slug) => allCategories.find((c) => c.slug === slug))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  const editorialCategories =
    preferredCats.length >= 3
      ? preferredCats.slice(0, 3)
      : allCategories.slice(0, 3);

  const sharpeningService = services.find((s) => s.serviceType === 'SHARPENING') ?? services[0];
  const repairService = services.find((s) => s.serviceType === 'REPAIR') ?? services[1];

  const address = settings
    ? pickLocalizedField(locale, {
        uz: settings.addressUz,
        ru: settings.addressRu,
        en: settings.addressEn,
      })
    : '';
  const workingHours = settings
    ? pickLocalizedField(locale, {
        uz: settings.workingHoursUz,
        ru: settings.workingHoursRu,
        en: settings.workingHoursEn,
      })
    : '';
  const aboutBrand = settings
    ? pickLocalizedField(locale, {
        uz: settings.aboutBrandUz,
        ru: settings.aboutBrandRu,
        en: settings.aboutBrandEn,
      })
    : '';
  const deliveryInfo = settings
    ? pickLocalizedField(locale, {
        uz: settings.deliveryInfoUz,
        ru: settings.deliveryInfoRu,
        en: settings.deliveryInfoEn,
      })
    : '';

  const formatServicePrice = (srv?: (typeof services)[number]) => {
    if (!srv) return t.common.priceAfterInspection;
    if (srv.priceUzs !== null) return formatUzs(srv.priceUzs);
    return srv.priceNoteMode === 'AFTER_DIAGNOSTICS'
      ? t.common.priceAfterDiagnostics
      : t.common.priceAfterInspection;
  };

  return (
    <div className="bg-[#F3F1EC] text-[#111214]">
      {/* 1. Fullscreen Dark Steel Hero */}
      <section className="relative bg-[#08090A] text-[#F3F1EC] overflow-hidden border-b border-[#23262B]">
        {/* Subtle blade-edge diagonal architectural vector lines */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 800"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-45"
        >
          <line
            x1="880"
            y1="0"
            x2="420"
            y2="800"
            stroke="#272A30"
            strokeWidth="1"
          />
          <line
            x1="1260"
            y1="0"
            x2="920"
            y2="800"
            stroke="#A98956"
            strokeOpacity="0.35"
            strokeWidth="1"
          />
        </svg>

        <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 py-10 sm:py-14 lg:py-16 min-h-[calc(100svh-4rem)] flex items-center">
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6 sword-enter">
              <div className="sword-kicker text-[#A8ADB3]">{t.home.eyebrow}</div>

              <h1 className="text-[clamp(2.25rem,4.5vw,4.125rem)] font-extrabold tracking-[-0.025em] text-white leading-[1.06] max-w-xl">
                {t.home.heroTitle}
              </h1>

              <p className="text-base sm:text-[17px] text-[#A8ADB3] leading-relaxed max-w-lg">
                {t.home.heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => navigate(localePath('/catalog'))}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold bg-[#F3F1EC] text-[#111214] hover:bg-white rounded-[4px] transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  <span>{t.home.ctaCatalog}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate(localePath('/services/sharpening'))}
                  className="inline-flex items-center px-6 py-3.5 text-sm font-semibold border border-[#343840] text-[#F3F1EC] hover:border-[#A98956] hover:text-white rounded-[4px] transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  {t.home.ctaBooking}
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative aspect-[4/3] lg:aspect-[5/4] bg-[#111214] border border-[#25282E] rounded-[6px] overflow-hidden">
                <MediaImage
                  src="/assets/aistudio/IMG_0080_9106cbf1.JPG"
                  alt={t.home.heroTitle}
                  loading="eager"
                  className="w-full h-full object-cover"
                />
                {/* Subtle measured edge vignette for contrast and blade motif */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#08090A]/45 via-transparent to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 right-0 w-24 h-24 border-t border-[#A98956]/40 origin-bottom-right -rotate-45 translate-x-12 translate-y-12"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Confirmed Advantages Strip */}
      <section className="bg-[#111214] text-[#F3F1EC] border-b border-[#25282E]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-[#25282E]">
          {[
            { num: '01', text: t.home.advantage1Title },
            { num: '02', text: t.home.advantage2Title },
            { num: '03', text: t.home.advantage3Title },
            { num: '04', text: t.home.advantage4Title },
          ].map((item, idx) => (
            <div
              key={item.num}
              className={`flex items-baseline gap-3.5 ${idx > 0 ? 'lg:pl-7' : ''} ${
                idx < 3 ? 'lg:pr-7' : ''
              }`}
            >
              <span className="font-mono text-xs text-[#A98956] shrink-0">{item.num}</span>
              <span className="text-sm font-medium text-[#F3F1EC] leading-snug">{item.text}</span>
            </div>
          ))}
        </div>
      </section>

      {bootstrapError && (
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-8">
          <div className="p-4 border border-[#8F2428]/35 bg-white rounded-[4px] flex items-center justify-between gap-4">
            <p className="text-sm text-[#8F2428]">{bootstrapError}</p>
            <button
              type="button"
              onClick={() => void reloadBootstrap()}
              className="px-4 py-2 text-xs font-semibold bg-[#111214] text-white rounded-[4px]"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* 3. Three Editorial Category Cards */}
      {editorialCategories.length > 0 && (
        <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DCD8CF] pb-5">
            <div className="space-y-1.5">
              <div className="sword-kicker text-[#52565D]">{t.home.categoriesKicker}</div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111214]">
                {t.home.categoriesTitle}
              </h2>
            </div>
            <a
              href={localePath('/catalog')}
              onClick={(e) => {
                e.preventDefault();
                navigate(localePath('/catalog'));
              }}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#111214] hover:text-[#8E6F3E] transition-colors whitespace-nowrap shrink-0"
            >
              <span>{t.home.featuredAction}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {editorialCategories.map((cat) => (
              <a
                key={cat.id}
                href={`${localePath('/catalog')}?category=${encodeURIComponent(cat.slug)}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`${localePath('/catalog')}?category=${encodeURIComponent(cat.slug)}`);
                }}
                className="group flex flex-col bg-white border border-[#DFDBD2] rounded-[6px] overflow-hidden hover:border-[#111214] transition-colors duration-200"
              >
                <div className="relative aspect-[4/3] bg-[#111214] overflow-hidden">
                  <MediaImage
                    src={getCategoryImage(cat.slug)}
                    alt={cat.name}
                    fallbackLabel={cat.name}
                    className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5 sm:p-6 flex items-center justify-between gap-4 flex-1">
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-lg font-bold text-[#111214] leading-snug">{cat.name}</h3>
                    {cat.description && (
                      <p className="text-xs text-[#52565D] line-clamp-2 leading-relaxed">
                        {cat.description}
                      </p>
                    )}
                  </div>
                  <ArrowRight
                    className="w-4 h-4 text-[#111214] shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* 4. Bestsellers Grid (real products from DB) */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-16 sm:pb-20 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DCD8CF] pb-5">
          <div className="space-y-1.5">
            <div className="sword-kicker text-[#52565D]">{t.home.featuredKicker}</div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111214]">
              {t.home.featuredTitle}
            </h2>
          </div>
          <a
            href={localePath('/catalog')}
            onClick={(e) => {
              e.preventDefault();
              navigate(localePath('/catalog'));
            }}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#111214] hover:text-[#8E6F3E] transition-colors whitespace-nowrap shrink-0"
          >
            <span>{t.home.featuredAction}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>

        {bootstrapLoading && featured.length === 0 ? (
          <div className="py-12 text-sm text-[#52565D]">{t.common.loading}</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featured.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        )}
      </section>

      {/* 5. Brand Story (Wide Monochrome Dark Steel Block) */}
      <section className="relative bg-[#08090A] text-[#F3F1EC] border-y border-[#23262B] overflow-hidden">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6">
            <div className="aspect-[4/3] bg-[#111214] border border-[#25282E] rounded-[6px] overflow-hidden">
              <MediaImage
                src="/assets/aistudio/photo_2026-04-19_10-56-27_d742b919.jpg"
                alt={t.home.storyTitle}
                className="w-full h-full object-cover grayscale contrast-125"
              />
            </div>
          </div>

          <div className="lg:col-span-6 space-y-6 lg:pl-4">
            <div className="sword-kicker text-[#A98956]">{t.home.storyKicker}</div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white leading-[1.15] max-w-lg">
              {t.home.storyTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#A8ADB3] leading-relaxed max-w-lg whitespace-pre-line">
              {aboutBrand || t.home.storyBody}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate(localePath('/about'))}
                className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold border border-[#343840] text-[#F3F1EC] hover:border-[#F3F1EC] hover:bg-[#111214] rounded-[4px] transition-colors duration-150"
              >
                <span>{t.home.storyCta}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Sharpening & Repair (Two large visual blocks + 3-step workflow) */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#DCD8CF] pb-5">
          <div className="space-y-1.5">
            <div className="sword-kicker text-[#52565D]">{t.home.servicesKicker}</div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111214]">
              {t.home.servicesTitle}
            </h2>
          </div>
          <p className="text-sm text-[#52565D] max-w-md">{t.home.servicesSubtitle}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Sharpening Visual Block */}
          <div className="flex flex-col bg-[#111214] text-[#F3F1EC] border border-[#25282E] rounded-[6px] overflow-hidden">
            <div className="aspect-[16/10] bg-[#181A1E] overflow-hidden">
              <MediaImage
                src="/assets/aistudio/photo_2026-04-19_10-55-37_0fbeed46.jpg"
                alt={t.home.sharpeningCardTitle}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 sm:p-8 flex flex-col flex-1 justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3 text-xs text-[#A8ADB3] font-mono tabular-nums">
                  <span>
                    {sharpeningService
                      ? `${sharpeningService.durationMinutes} ${t.common.minutesShort}`
                      : `45 ${t.common.minutesShort}`}
                  </span>
                  <span className="text-[#A98956]">{formatServicePrice(sharpeningService)}</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-white">
                  {sharpeningService?.name || t.home.sharpeningCardTitle}
                </h3>
                <p className="text-sm text-[#A8ADB3] leading-relaxed">
                  {sharpeningService?.shortDescription || t.home.sharpeningCardBody}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      sharpeningService
                        ? `${localePath('/booking')}?service=${encodeURIComponent(sharpeningService.slug)}`
                        : localePath('/booking')
                    )
                  }
                  className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold bg-[#F3F1EC] text-[#111214] hover:bg-white rounded-[4px] transition-colors whitespace-nowrap"
                >
                  <span>{t.services.bookNow}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <a
                  href={localePath('/services/sharpening')}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(localePath('/services/sharpening'));
                  }}
                  className="text-xs font-semibold text-[#A8ADB3] hover:text-white underline underline-offset-4 whitespace-nowrap"
                >
                  {t.common.viewDetails}
                </a>
              </div>
            </div>
          </div>

          {/* Repair Visual Block */}
          <div className="flex flex-col bg-[#111214] text-[#F3F1EC] border border-[#25282E] rounded-[6px] overflow-hidden">
            <div className="aspect-[16/10] bg-[#181A1E] overflow-hidden">
              <MediaImage
                src="/assets/aistudio/photo_2026-04-19_10-56-06_0f105e18.jpg"
                alt={t.home.repairCardTitle}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 sm:p-8 flex flex-col flex-1 justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3 text-xs text-[#A8ADB3] font-mono tabular-nums">
                  <span>
                    {repairService
                      ? `${repairService.durationMinutes} ${t.common.minutesShort}`
                      : `60 ${t.common.minutesShort}`}
                  </span>
                  <span className="text-[#A98956]">{formatServicePrice(repairService)}</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-white">
                  {repairService?.name || t.home.repairCardTitle}
                </h3>
                <p className="text-sm text-[#A8ADB3] leading-relaxed">
                  {repairService?.shortDescription || t.home.repairCardBody}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      repairService
                        ? `${localePath('/booking')}?service=${encodeURIComponent(repairService.slug)}`
                        : localePath('/booking')
                    )
                  }
                  className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold bg-[#F3F1EC] text-[#111214] hover:bg-white rounded-[4px] transition-colors whitespace-nowrap"
                >
                  <span>{t.services.bookNow}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <a
                  href={localePath('/services/repair')}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(localePath('/services/repair'));
                  }}
                  className="text-xs font-semibold text-[#A8ADB3] hover:text-white underline underline-offset-4 whitespace-nowrap"
                >
                  {t.common.viewDetails}
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* 3-Step Real Workshop Process */}
        <div className="bg-white border border-[#DFDBD2] rounded-[6px] p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-0 md:divide-x md:divide-[#E6E2D9]">
          {[
            { step: '01', label: t.home.serviceStep1 },
            { step: '02', label: t.home.serviceStep2 },
            { step: '03', label: t.home.serviceStep3 },
          ].map((item, idx) => (
            <div
              key={item.step}
              className={`flex items-center justify-between gap-4 ${idx > 0 ? 'md:pl-8' : ''} ${
                idx < 2 ? 'md:pr-8' : ''
              }`}
            >
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs text-[#8E6F3E] font-medium">{item.step}</span>
                <span className="text-sm sm:text-base font-semibold text-[#111214]">
                  {item.label}
                </span>
              </div>
              {idx < 2 && (
                <ArrowRight className="hidden md:block w-4 h-4 text-[#A8ADB3]" aria-hidden="true" />
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 7. Delivery & Contacts Light Block */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-16 sm:pb-20">
        <div className="bg-white border border-[#DFDBD2] rounded-[6px] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-3">
            <div className="sword-kicker text-[#52565D]">{t.home.contactsKicker}</div>
            <h2 className="text-2xl font-bold tracking-tight text-[#111214]">
              {t.home.contactsTitle}
            </h2>
            <p className="text-sm text-[#52565D] leading-relaxed">
              {deliveryInfo || t.home.deliverySummaryBody}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate(localePath('/delivery'))}
                className="px-5 py-2.5 text-xs font-semibold bg-[#111214] text-[#F3F1EC] hover:bg-[#23262B] rounded-[4px] transition-colors whitespace-nowrap"
              >
                {t.nav.delivery}
              </button>
              <button
                type="button"
                onClick={() => navigate(localePath('/contacts'))}
                className="px-5 py-2.5 text-xs font-semibold border border-[#D4CFC4] text-[#111214] hover:border-[#111214] rounded-[4px] transition-colors whitespace-nowrap"
              >
                {t.nav.contacts}
              </button>
            </div>
          </div>

          <dl className="lg:col-span-7 divide-y divide-[#ECE9E1] border-t lg:border-t-0 lg:border-l border-[#ECE9E1] lg:pl-8 text-sm">
            <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1.5">
              <dt className="text-[#52565D]">{t.pages.addressLabel}</dt>
              <dd className="font-medium text-[#111214] sm:text-right">
                {address || t.common.noDataConfigured}
              </dd>
            </div>
            <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1.5">
              <dt className="text-[#52565D]">{t.pages.workingHoursLabel}</dt>
              <dd className="font-medium text-[#111214] sm:text-right">
                {workingHours || t.common.noDataConfigured}
              </dd>
            </div>
            <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1.5">
              <dt className="text-[#52565D]">{t.pages.phoneLabel}</dt>
              <dd className="font-mono tabular-nums font-medium text-[#111214] sm:text-right">
                {settings?.phone || t.common.noDataConfigured}
              </dd>
            </div>
            <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1.5">
              <dt className="text-[#52565D]">{t.pages.telegramLabel}</dt>
              <dd className="font-mono font-medium text-[#111214] sm:text-right">
                {settings?.telegramHandle || t.common.noDataConfigured}
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </div>
  );
}
