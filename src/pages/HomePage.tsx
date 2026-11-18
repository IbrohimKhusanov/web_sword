import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { pickLocalizedField } from '../shared/i18n';
import { MediaImage } from '../components/MediaImage';
import { ProductCard } from '../components/ProductCard';

export function HomePage() {
  const { t, locale, navigate, localePath, bootstrap, bootstrapLoading, bootstrapError, reloadBootstrap } =
    useStore();

  const settings = bootstrap?.settings;
  const categories = bootstrap?.categories ?? [];
  const featured = bootstrap?.featuredProducts ?? [];
  const services = bootstrap?.services ?? [];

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

  return (
    <div>
      {/* Section 1: Storefront Split Hero */}
      <section className="border-b border-[#E2E2DE] bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div className="text-xs font-medium tracking-wide text-[#5B6068]">
              {t.home.eyebrow}
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-[#141619] leading-[1.12] max-w-xl">
              {t.home.heroTitle}
            </h1>
            <p className="text-base text-[#52565E] leading-relaxed max-w-lg">
              {t.home.heroSubtitle}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => navigate(localePath('/catalog'))}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium bg-[#141619] text-white hover:bg-[#2A2D33] transition-colors whitespace-nowrap shrink-0"
              >
                <span>{t.home.ctaCatalog}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <a
                href={localePath('/booking')}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(localePath('/booking'));
                }}
                className="inline-flex items-center px-5 py-3 text-sm font-medium border border-[#D4D4CF] text-[#141619] hover:border-[#141619] transition-colors whitespace-nowrap shrink-0"
              >
                {t.home.ctaBooking}
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[280px] lg:min-h-[380px] bg-[#1C1E22] overflow-hidden">
              <MediaImage
                src="/src/assets/images/hero_sword_shears_1794917776237.jpg"
                alt={t.home.heroTitle}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {bootstrapError && (
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8">
          <div className="p-4 border border-[#9B2226]/30 bg-white flex items-center justify-between gap-4">
            <p className="text-sm text-[#9B2226]">{bootstrapError}</p>
            <button
              type="button"
              onClick={() => void reloadBootstrap()}
              className="px-4 py-2 text-xs font-medium bg-[#141619] text-white"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Section 2: Core Categories + Featured Instruments */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 space-y-10">
        {categories.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#141619]">{t.home.categoriesTitle}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {categories.map((cat) => (
                <a
                  key={cat.id}
                  href={`${localePath('/catalog')}?category=${encodeURIComponent(cat.slug)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`${localePath('/catalog')}?category=${encodeURIComponent(cat.slug)}`);
                  }}
                  className="p-5 bg-white border border-[#E2E2DE] hover:border-[#141619] transition-colors flex flex-col justify-between gap-2"
                >
                  <div className="text-base font-semibold text-[#141619]">{cat.name}</div>
                  {cat.description && (
                    <p className="text-xs text-[#52565E] line-clamp-2">{cat.description}</p>
                  )}
                </a>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-6">
          <div className="flex items-end justify-between gap-4 border-b border-[#E2E2DE] pb-4">
            <h2 className="text-2xl font-bold text-[#141619]">{t.home.featuredTitle}</h2>
            <a
              href={localePath('/catalog')}
              onClick={(e) => {
                e.preventDefault();
                navigate(localePath('/catalog'));
              }}
              className="text-sm font-medium text-[#141619] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {t.home.featuredAction} →
            </a>
          </div>

          {bootstrapLoading && featured.length === 0 ? (
            <div className="py-12 text-sm text-[#5B6068]">{t.common.loading}</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {featured.map((prod) => (
                <ProductCard key={prod.id} product={prod} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section 3: Service Workshop (Sharpening & Repair) */}
      <section className="border-y border-[#E2E2DE] bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5">
            <div className="h-full min-h-[260px] bg-[#1C1E22] overflow-hidden">
              <MediaImage
                src="/src/assets/images/service_sharpening_craft_1794917777924.jpg"
                alt={t.home.servicesTitle}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-[#141619]">{t.home.servicesTitle}</h2>
              <p className="text-sm text-[#52565E]">{t.home.servicesSubtitle}</p>
            </div>

            <div className="divide-y divide-[#E2E2DE] border-y border-[#E2E2DE]">
              {services.map((srv) => {
                const servicePath =
                  srv.serviceType === 'SHARPENING'
                    ? localePath('/services/sharpening')
                    : srv.serviceType === 'REPAIR'
                    ? localePath('/services/repair')
                    : localePath('/booking');

                const priceText =
                  srv.priceUzs !== null
                    ? `${srv.priceUzs.toLocaleString('ru-RU')} UZS`
                    : srv.priceNoteMode === 'AFTER_DIAGNOSTICS'
                    ? t.common.priceAfterDiagnostics
                    : t.common.priceAfterInspection;

                return (
                  <div
                    key={srv.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="text-base font-semibold text-[#141619]">{srv.name}</div>
                      <div className="text-xs text-[#5B6068] flex flex-wrap items-center gap-2">
                        <span className="font-mono tabular-nums">
                          {srv.durationMinutes} {t.common.minutesShort}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{priceText}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <a
                        href={servicePath}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(servicePath);
                        }}
                        className="text-xs font-medium text-[#141619] underline underline-offset-4 whitespace-nowrap"
                      >
                        {t.common.viewDetails}
                      </a>
                      <button
                        type="button"
                        onClick={() => navigate(`${localePath('/booking')}?service=${srv.slug}`)}
                        className="px-4 py-2 text-xs font-medium bg-[#141619] text-white hover:bg-[#2A2D33] transition-colors whitespace-nowrap"
                      >
                        {t.nav.booking}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Store Principles & Contacts Summary */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 space-y-12">
        <div className="space-y-6">
          <h2 className="text-xl font-bold text-[#141619]">{t.home.advantagesTitle}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 bg-white border border-[#E2E2DE] space-y-2">
              <div className="text-xs font-mono text-[#5B6068]">01.</div>
              <h3 className="text-base font-semibold text-[#141619]">{t.home.advantage1Title}</h3>
              <p className="text-sm text-[#52565E] leading-relaxed">{t.home.advantage1Body}</p>
            </div>
            <div className="p-6 bg-white border border-[#E2E2DE] space-y-2">
              <div className="text-xs font-mono text-[#5B6068]">02.</div>
              <h3 className="text-base font-semibold text-[#141619]">{t.home.advantage2Title}</h3>
              <p className="text-sm text-[#52565E] leading-relaxed">{t.home.advantage2Body}</p>
            </div>
            <div className="p-6 bg-white border border-[#E2E2DE] space-y-2">
              <div className="text-xs font-mono text-[#5B6068]">03.</div>
              <h3 className="text-base font-semibold text-[#141619]">{t.home.advantage3Title}</h3>
              <p className="text-sm text-[#52565E] leading-relaxed">{t.home.advantage3Body}</p>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 bg-white border border-[#E2E2DE] flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-[#141619]">{t.home.contactsTitle}</h2>
            <div className="text-sm text-[#52565E] space-y-1">
              <p>
                <span className="font-medium text-[#141619]">{t.pages.addressLabel}: </span>
                {address || t.common.noDataConfigured}
              </p>
              <p>
                <span className="font-medium text-[#141619]">{t.pages.workingHoursLabel}: </span>
                {workingHours || t.common.noDataConfigured}
              </p>
              {settings?.phone && (
                <p>
                  <span className="font-medium text-[#141619]">{t.pages.phoneLabel}: </span>
                  <span className="font-mono tabular-nums">{settings.phone}</span>
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate(localePath('/contacts'))}
              className="px-5 py-2.5 text-xs font-medium border border-[#D4D4CF] text-[#141619] hover:border-[#141619] transition-colors whitespace-nowrap"
            >
              {t.nav.contacts}
            </button>
            <button
              type="button"
              onClick={() => navigate(localePath('/catalog'))}
              className="px-5 py-2.5 text-xs font-medium bg-[#141619] text-white hover:bg-[#2A2D33] transition-colors whitespace-nowrap"
            >
              {t.home.ctaCatalog}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
