import { useState, type FormEvent, type MouseEvent } from 'react';
import { ArrowRight, Scissors } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { pickLocalizedField } from '../shared/i18n';
import { formatUzs } from '../shared/validation';
import { MediaImage } from '../components/MediaImage';
import { ProductCard } from '../components/ProductCard';
import type { PublicProduct } from '../types/store';

type ShearFinderPurpose = 'cutting' | 'thinning';
type ShearFinderExperience = 'new' | 'experienced';
type ShearFinderHand = 'small' | 'medium' | 'large';

function navigateInternalLink(
  event: MouseEvent<HTMLAnchorElement>,
  navigate: (path: string) => void,
  target: string,
) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigate(target);
}

function ShearFinder() {
  const { t, locale } = useStore();
  const [purpose, setPurpose] = useState<ShearFinderPurpose>('cutting');
  const [experience, setExperience] = useState<ShearFinderExperience>('experienced');
  const [hand, setHand] = useState<ShearFinderHand>('medium');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [matches, setMatches] = useState<PublicProduct[] | null>(null);

  const findMatches = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setMatches(null);
    try {
      const params = new URLSearchParams({ locale, purpose, inStock: 'true' });
      const response = await fetch(`/api/public/products?${params.toString()}`);
      if (!response.ok) throw new Error('catalog');
      const data = (await response.json()) as { items: PublicProduct[] };
      const [minSize, maxSize] = {
        small: [5, 5.5],
        medium: [5.5, 6],
        large: [6, 7],
      }[hand];
      const sized = data.items
        .map((product) => ({ product, size: Number.parseFloat(product.bladeSizeInches) }))
        .filter(({ size }) => Number.isFinite(size));
      const inRange = sized.filter(({ size }) => size >= minSize && size <= maxSize);
      const center = (minSize + maxSize) / 2;
      const ranked = (inRange.length > 0 ? inRange : sized).sort(
        (a, b) => Math.abs(a.size - center) - Math.abs(b.size - center)
      );
      setMatches(ranked.slice(0, 3).map(({ product }) => product));
    } catch {
      setError(t.home.finderError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 sm:py-18" aria-labelledby="shear-finder-title">
      <div className="grid gap-8 overflow-hidden border border-[#D7DCE2] bg-white p-5 shadow-[var(--sword-shadow-card)] sm:p-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12 lg:p-10">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 text-[#2B5C8A]">
            <Scissors className="h-4 w-4" aria-hidden="true" />
            <span className="sword-kicker">{t.home.categoriesKicker}</span>
          </div>
          <h2 id="shear-finder-title" className="text-2xl font-bold tracking-tight text-[#10151C] sm:text-3xl">
            {t.home.finderTitle}
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-[#4A5663]">{t.home.finderBody}</p>
        </div>

        <form onSubmit={findMatches} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="finder-purpose" className="mb-1.5 block text-xs font-semibold text-[#10151C]">
              {t.home.finderWorkLabel}
            </label>
            <select id="finder-purpose" value={purpose} onChange={(event) => setPurpose(event.target.value as ShearFinderPurpose)} className="sword-field min-h-12 w-full px-3 text-sm">
              <option value="cutting">{t.home.finderStraight}</option>
              <option value="thinning">{t.home.finderThinning}</option>
            </select>
          </div>
          <div>
            <label htmlFor="finder-experience" className="mb-1.5 block text-xs font-semibold text-[#10151C]">
              {t.home.finderExperienceLabel}
            </label>
            <select id="finder-experience" value={experience} onChange={(event) => setExperience(event.target.value as ShearFinderExperience)} className="sword-field min-h-12 w-full px-3 text-sm">
              <option value="new">{t.home.finderNew}</option>
              <option value="experienced">{t.home.finderExperienced}</option>
            </select>
          </div>
          <div>
            <label htmlFor="finder-hand" className="mb-1.5 block text-xs font-semibold text-[#10151C]">
              {t.home.finderHandLabel}
            </label>
            <select id="finder-hand" value={hand} onChange={(event) => setHand(event.target.value as ShearFinderHand)} className="sword-field min-h-12 w-full px-3 text-sm">
              <option value="small">{t.home.finderSmall}</option>
              <option value="medium">{t.home.finderMedium}</option>
              <option value="large">{t.home.finderLarge}</option>
            </select>
          </div>
          <div className="flex items-end">
            <button type="submit" disabled={loading} className="sword-button-primary sword-cut-edge min-h-12 w-full rounded-none px-4">
              {loading ? t.home.finderLoading : t.home.finderSubmit}
              {!loading && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </form>

        {(matches !== null || error) && (
          <div className="lg:col-span-2" aria-live="polite">
            {error ? <p role="alert" className="text-sm font-medium text-[#8F2428]">{error}</p> : null}
            {matches?.length === 0 ? <p className="text-sm text-[#4A5663]">{t.home.finderEmpty}</p> : null}
            {matches && matches.length > 0 && (
              <div className="space-y-4">
                <p className="text-sm leading-relaxed text-[#4A5663]">
                  {t.home.finderNote} {experience === 'new' ? t.home.finderNewNote : t.home.finderExperiencedNote}
                </p>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {matches.map((product) => <ProductCard key={product.id} product={product} />)}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function ShearSizeGuide() {
  const { t, navigate, localePath } = useStore();
  const sizes = ['5.0', '5.5', '6.0', '6.5', '7.0'];
  return (
    <section className="mx-auto max-w-[1280px] px-4 pb-14 sm:px-6 sm:pb-18" aria-labelledby="shear-size-guide-title">
      <div className="border border-[#D7DCE2] bg-white p-5 sm:p-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="sword-kicker text-[#2B5C8A]">{t.product.bladeSize}</div>
            <h2 id="shear-size-guide-title" className="mt-1 text-xl font-bold text-[#10151C] sm:text-2xl">{t.home.sizeGuideTitle}</h2>
          </div>
          <p className="max-w-xl text-sm leading-relaxed text-[#4A5663]">{t.home.sizeGuideBody}</p>
        </div>
        <div className="relative mt-6 grid grid-cols-5 gap-2 border-t-2 border-[#A9B4C0] pt-3 sm:gap-4">
          {sizes.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => navigate(`${localePath('/catalog')}?purpose=cutting&size=${size}`)}
              className="group flex min-h-12 flex-col items-center justify-start gap-1 text-xs font-mono tabular-nums text-[#10151C] hover:text-[#2B5C8A] focus-visible:rounded-sm"
              aria-label={`${t.product.bladeSize} ${size} inches`}
            >
              <span aria-hidden="true" className="-mt-3 h-3 w-px bg-[#2B5C8A] transition-transform group-hover:scale-y-125" />
              <span>{size}&quot;</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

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
    if (!srv) return '';
    if (srv.priceUzs !== null) return formatUzs(srv.priceUzs);
    return srv.priceNoteMode === 'AFTER_DIAGNOSTICS'
      ? t.common.priceAfterDiagnostics
      : t.common.priceAfterInspection;
  };

  return (
    <div className="bg-[#F5F2EB] text-[#10151C]">
      <section className="relative isolate overflow-hidden border-b border-[#D7DCE2] bg-white text-[#10151C]">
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
            stroke="#A9B4C0"
            strokeWidth="1"
          />
          <line
            x1="1260"
            y1="0"
            x2="920"
            y2="800"
            stroke="#2B5C8A"
            strokeOpacity="0.24"
            strokeWidth="1"
          />
        </svg>

        <div className="relative mx-auto flex min-h-[min(760px,calc(100svh-4.25rem))] max-w-[1280px] items-center px-4 py-10 sm:px-6 sm:py-14 lg:py-16">
          <div className="grid w-full grid-cols-1 items-center gap-9 lg:grid-cols-12 lg:gap-12">
            <div className="space-y-6 sword-enter lg:col-span-6 lg:space-y-7">
              <div className="inline-flex items-center gap-3 text-[#2B5C8A]">
                <span className="h-px w-8 bg-[#F26A1B]" aria-hidden="true" />
                <span className="sword-kicker">{t.home.eyebrow}</span>
              </div>

              <h1 className="max-w-xl text-[clamp(2.5rem,5.4vw,5.25rem)] font-extrabold leading-[1.01] tracking-[-0.045em] text-[#10151C]">
                {t.home.heroTitle}
              </h1>

              <p className="max-w-lg text-base leading-relaxed text-[#4A5663] sm:text-lg">
                {t.home.heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate(localePath('/catalog'))}
                  className="sword-button-primary"
                >
                  <span>{t.home.ctaCatalog}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate(localePath('/services/sharpening'))}
                  className="sword-button-secondary"
                >
                  {t.home.ctaBooking}
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="sword-cut-edge relative aspect-[4/3] overflow-hidden border border-[#D7DCE2] bg-[#E9EDF1] shadow-[var(--sword-shadow-card)] lg:aspect-[5/4]">
                <MediaImage
                  src="/assets/aistudio/IMG_0080_9106cbf1.JPG"
                  alt={t.home.heroTitle}
                  loading="eager"
                  className="w-full h-full object-cover"
                />
                {/* Subtle measured edge vignette for contrast and blade motif */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#10151C]/20 via-transparent to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 right-0 w-24 h-24 border-t border-[#F26A1B]/60 origin-bottom-right -rotate-45 translate-x-12 translate-y-12"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-[#D7DCE2] bg-[#F5F2EB] text-[#10151C]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-[#D7DCE2]">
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
              <span className="font-mono text-xs text-[#2B5C8A] shrink-0">{item.num}</span>
              <span className="text-sm font-medium text-[#10151C] leading-snug">{item.text}</span>
            </div>
          ))}
        </div>
      </section>

      {bootstrapError && (
        <div className="mx-auto max-w-[1280px] px-4 pt-8 sm:px-6">
          <div
            className="flex flex-col items-start justify-between gap-4 rounded-xl border border-[#8F2428]/35 bg-white p-4 shadow-[var(--sword-shadow-card)] sm:flex-row sm:items-center"
            role="alert"
          >
            <p className="min-w-0 text-sm text-[#8F2428]">{bootstrapError}</p>
            <button
              type="button"
              onClick={() => void reloadBootstrap()}
              className="min-h-10 shrink-0 rounded-full bg-[#111214] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#303238]"
            >
              {t.common.retryAction}
            </button>
          </div>
        </div>
      )}

      {/* 3. Three Editorial Category Cards */}
      {editorialCategories.length > 0 && (
        <section className="mx-auto max-w-[1280px] space-y-8 px-4 py-16 sm:px-6 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DCD8CF] pb-5">
            <div className="space-y-1.5">
              <div className="sword-kicker text-[#52565D]">{t.home.categoriesKicker}</div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111214]">
                {t.home.categoriesTitle}
              </h2>
            </div>
            <a
              href={localePath('/catalog')}
              onClick={(e) => navigateInternalLink(e, navigate, localePath('/catalog'))}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#111214] hover:text-[#8E6F3E] transition-colors whitespace-nowrap shrink-0"
            >
              <span>{t.home.featuredAction}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
            {editorialCategories.map((cat) => (
              <a
                key={cat.id}
                href={`${localePath('/catalog')}?category=${encodeURIComponent(cat.slug)}`}
                onClick={(e) => navigateInternalLink(e, navigate, `${localePath('/catalog')}?category=${encodeURIComponent(cat.slug)}`)}
                className="group flex min-w-0 items-center gap-4 overflow-hidden rounded-2xl border border-[#DFDBD2] bg-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B99A68] hover:shadow-[var(--sword-shadow-card)] sm:gap-5 sm:p-5"
              >
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border border-[#E5E0D6] bg-[#111214] sm:h-24 sm:w-24">
                  <MediaImage
                    src={getCategoryImage(cat.slug)}
                    alt={cat.name}
                    fallbackLabel={cat.name}
                    className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex min-w-0 flex-1 items-center justify-between gap-3 py-1 sm:gap-4">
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

      <ShearFinder />
      <ShearSizeGuide />

      {/* 4. Bestsellers Grid (real products from DB) */}
      <section className="mx-auto max-w-[1280px] space-y-8 px-4 pb-16 sm:px-6 sm:pb-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DCD8CF] pb-5">
          <div className="space-y-1.5">
            <div className="sword-kicker text-[#52565D]">{t.home.featuredKicker}</div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111214]">
              {t.home.featuredTitle}
            </h2>
          </div>
          <a
            href={localePath('/catalog')}
            onClick={(e) => navigateInternalLink(e, navigate, localePath('/catalog'))}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#111214] hover:text-[#8E6F3E] transition-colors whitespace-nowrap shrink-0"
          >
            <span>{t.home.featuredAction}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>

        {bootstrapLoading && featured.length === 0 ? (
          <div className="py-12 text-sm text-[#52565D]">{t.common.loading}</div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {featured.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        )}
      </section>

      <section className="relative overflow-hidden border-y border-[#D7DCE2] bg-[#E9EDF1] text-[#10151C]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6">
            <div className="sword-cut-edge aspect-[4/3] overflow-hidden border border-[#D7DCE2] bg-white">
              <MediaImage
                src="/assets/aistudio/photo_2026-04-19_10-56-27_d742b919.jpg"
                alt={t.home.storyTitle}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-6 space-y-6 lg:pl-4">
            <div className="sword-kicker text-[#2B5C8A]">{t.home.storyKicker}</div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#10151C] leading-[1.15] max-w-lg">
              {t.home.storyTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#4A5663] leading-relaxed max-w-lg whitespace-pre-line">
              {aboutBrand || t.home.storyBody}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate(localePath('/about'))}
                className="sword-button-secondary"
              >
                <span>{t.home.storyCta}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Sharpening & Repair (Two large visual blocks + 3-step workflow) */}
      <section className="mx-auto max-w-[1280px] space-y-10 px-4 py-16 sm:px-6 sm:py-20">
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
          <div className="flex flex-col overflow-hidden border border-[#D7DCE2] bg-white text-[#10151C] shadow-[var(--sword-shadow-card)]">
            <div className="aspect-[16/10] bg-[#E9EDF1] overflow-hidden">
              <MediaImage
                src="/assets/aistudio/photo_2026-04-19_10-55-37_0fbeed46.jpg"
                alt={t.home.sharpeningCardTitle}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 sm:p-8 flex flex-col flex-1 justify-between gap-6">
              <div className="space-y-3">
                {sharpeningService && (
                  <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-xs tabular-nums text-[#4A5663]">
                    <span>{`${sharpeningService.durationMinutes} ${t.common.minutesShort}`}</span>
                    <span className="text-[#9A3F0B]">{formatServicePrice(sharpeningService)}</span>
                  </div>
                )}
                <h3 className="text-xl sm:text-2xl font-bold text-[#10151C]">
                  {sharpeningService?.name || t.home.sharpeningCardTitle}
                </h3>
                <p className="text-sm text-[#4A5663] leading-relaxed">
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
                  className="sword-button-primary"
                >
                  <span>{t.services.bookNow}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <a
                  href={localePath('/services/sharpening')}
                  onClick={(e) => navigateInternalLink(e, navigate, localePath('/services/sharpening'))}
                  className="text-xs font-semibold text-[#2B5C8A] hover:text-[#10151C] underline underline-offset-4 whitespace-nowrap"
                >
                  {t.common.viewDetails}
                </a>
              </div>
            </div>
          </div>

          {/* Repair Visual Block */}
          <div className="flex flex-col overflow-hidden border border-[#D7DCE2] bg-white text-[#10151C] shadow-[var(--sword-shadow-card)]">
            <div className="aspect-[16/10] bg-[#E9EDF1] overflow-hidden">
              <MediaImage
                src="/assets/aistudio/photo_2026-04-19_10-56-06_0f105e18.jpg"
                alt={t.home.repairCardTitle}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 sm:p-8 flex flex-col flex-1 justify-between gap-6">
              <div className="space-y-3">
                {repairService && (
                  <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-xs tabular-nums text-[#4A5663]">
                    <span>{`${repairService.durationMinutes} ${t.common.minutesShort}`}</span>
                    <span className="text-[#9A3F0B]">{formatServicePrice(repairService)}</span>
                  </div>
                )}
                <h3 className="text-xl sm:text-2xl font-bold text-[#10151C]">
                  {repairService?.name || t.home.repairCardTitle}
                </h3>
                <p className="text-sm text-[#4A5663] leading-relaxed">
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
                  className="sword-button-primary"
                >
                  <span>{t.services.bookNow}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <a
                  href={localePath('/services/repair')}
                  onClick={(e) => navigateInternalLink(e, navigate, localePath('/services/repair'))}
                  className="text-xs font-semibold text-[#2B5C8A] hover:text-[#10151C] underline underline-offset-4 whitespace-nowrap"
                >
                  {t.common.viewDetails}
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* 3-Step Real Workshop Process */}
        <div className="grid grid-cols-1 gap-6 rounded-[22px] border border-[#DFDBD2] bg-white p-6 shadow-[var(--sword-shadow-card)] sm:p-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-[#E6E2D9]">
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
      <section className="mx-auto max-w-[1280px] px-4 pb-16 sm:px-6 sm:pb-20">
        <div className="grid grid-cols-1 items-start gap-8 rounded-[22px] border border-[#DFDBD2] bg-white p-6 shadow-[var(--sword-shadow-card)] sm:p-8 lg:grid-cols-12 lg:p-10">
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
                className="min-h-11 rounded-full bg-[#111214] px-5 py-2.5 text-xs font-semibold text-[#F3F1EC] transition-colors hover:bg-[#303238]"
              >
                {t.nav.delivery}
              </button>
              <button
                type="button"
                onClick={() => navigate(localePath('/contacts'))}
                className="min-h-11 rounded-full border border-[#D4CFC4] px-5 py-2.5 text-xs font-semibold text-[#111214] transition-colors hover:border-[#111214]"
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

