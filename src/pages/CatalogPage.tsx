import { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import type { PublicProduct } from '../types/store';

export function CatalogPage() {
  const { t, locale, bootstrap, pathname } = useStore();

  const initialParams = new URLSearchParams(window.location.search);
  const [category, setCategory] = useState<string>(initialParams.get('category') ?? '');
  const [purpose, setPurpose] = useState<string>(initialParams.get('purpose') ?? '');
  const [size, setSize] = useState<string>(initialParams.get('size') ?? '');
  const [inStockOnly, setInStockOnly] = useState<boolean>(
    initialParams.get('inStock') === 'true'
  );
  const [minPrice, setMinPrice] = useState<string>(initialParams.get('minPrice') ?? '');
  const [maxPrice, setMaxPrice] = useState<string>(initialParams.get('maxPrice') ?? '');
  const [search, setSearch] = useState<string>(initialParams.get('search') ?? '');
  const [sort, setSort] = useState<string>(initialParams.get('sort') ?? 'featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);

  const [items, setItems] = useState<PublicProduct[]>([]);
  const [availableSizes, setAvailableSizes] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setCategory(params.get('category') ?? '');
    setPurpose(params.get('purpose') ?? '');
    setSize(params.get('size') ?? '');
    setInStockOnly(params.get('inStock') === 'true');
    setMinPrice(params.get('minPrice') ?? '');
    setMaxPrice(params.get('maxPrice') ?? '');
    setSearch(params.get('search') ?? '');
    setSort(params.get('sort') ?? 'featured');
  }, [pathname]);

  // Sync URL query params cleanly without reloading page
  useEffect(() => {
    const urlParams = new URLSearchParams();
    if (category) urlParams.set('category', category);
    if (purpose) urlParams.set('purpose', purpose);
    if (size) urlParams.set('size', size);
    if (inStockOnly) urlParams.set('inStock', 'true');
    if (minPrice.trim()) urlParams.set('minPrice', minPrice.trim());
    if (maxPrice.trim()) urlParams.set('maxPrice', maxPrice.trim());
    if (search.trim()) urlParams.set('search', search.trim());
    if (sort && sort !== 'featured') urlParams.set('sort', sort);

    const qs = urlParams.toString();
    const targetUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    if (targetUrl !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState({}, '', targetUrl);
    }
  }, [category, purpose, size, inStockOnly, minPrice, maxPrice, search, sort]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function fetchCatalog() {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      params.set('locale', locale);
      if (category) params.set('category', category);
      if (purpose) params.set('purpose', purpose);
      if (size) params.set('size', size);
      if (inStockOnly) params.set('inStock', 'true');
      if (minPrice.trim()) params.set('minPrice', minPrice.trim());
      if (maxPrice.trim()) params.set('maxPrice', maxPrice.trim());
      if (search.trim()) params.set('search', search.trim());
      params.set('sort', sort);

      try {
        const res = await fetch(`/api/public/products?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as {
          items: PublicProduct[];
          availableSizes: string[];
        };
        if (active) {
          setItems(data.items);
          setAvailableSizes(data.availableSizes);
        }
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        if (active) setError(t.common.errorRetry);
      } finally {
        if (active) setLoading(false);
      }
    }

    const timer = setTimeout(() => {
      void fetchCatalog();
    }, 150);

    return () => {
      active = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [locale, category, purpose, size, inStockOnly, minPrice, maxPrice, search, sort, t.common.errorRetry]);

  const categories = bootstrap?.categories ?? [];

  const activeFilterCount = [
    purpose,
    size,
    inStockOnly ? '1' : '',
    minPrice.trim(),
    maxPrice.trim(),
    sort !== 'featured' ? sort : '',
  ].filter(Boolean).length;

  const resetAll = () => {
    setCategory('');
    setPurpose('');
    setSize('');
    setInStockOnly(false);
    setMinPrice('');
    setMaxPrice('');
    setSearch('');
    setSort('featured');
  };

  const filterControls = (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end">
      <div>
        <label htmlFor="filter-purpose" className="block text-xs font-semibold text-[#111214] mb-1.5">
          {t.catalog.purposeLabel}
        </label>
        <select
          id="filter-purpose"
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
          className="w-full h-10 px-3 text-sm bg-[#F3F1EC] text-[#111214] border border-[#D4CFC4] rounded-[4px] focus:border-[#111214] focus:outline-none"
        >
          <option value="">{t.catalog.allPurposes}</option>
          <option value="cutting">{t.catalog.purposeCutting}</option>
          <option value="thinning">{t.catalog.purposeThinning}</option>
          <option value="combs">{t.catalog.purposeCombs}</option>
          <option value="accessories">{t.catalog.purposeAccessories}</option>
        </select>
      </div>

      <div>
        <label htmlFor="filter-size" className="block text-xs font-semibold text-[#111214] mb-1.5">
          {t.catalog.sizeLabel}
        </label>
        <select
          id="filter-size"
          value={size}
          onChange={(e) => setSize(e.target.value)}
          className="w-full h-10 px-3 text-sm bg-[#F3F1EC] text-[#111214] border border-[#D4CFC4] rounded-[4px] font-mono focus:border-[#111214] focus:outline-none"
        >
          <option value="">{t.catalog.allSizes}</option>
          {availableSizes.map((s) => (
            <option key={s} value={s}>
              {s}&quot;
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-min" className="block text-xs font-semibold text-[#111214] mb-1.5">
          {t.catalog.minPrice}
        </label>
        <input
          id="filter-min"
          type="number"
          min={0}
          step={10000}
          value={minPrice}
          onChange={(e) => setMinPrice(e.target.value)}
          placeholder="0"
          className="w-full h-10 px-3 text-sm bg-[#F3F1EC] text-[#111214] border border-[#D4CFC4] rounded-[4px] font-mono tabular-nums focus:border-[#111214] focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="filter-max" className="block text-xs font-semibold text-[#111214] mb-1.5">
          {t.catalog.maxPrice}
        </label>
        <input
          id="filter-max"
          type="number"
          min={0}
          step={10000}
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          placeholder="5000000"
          className="w-full h-10 px-3 text-sm bg-[#F3F1EC] text-[#111214] border border-[#D4CFC4] rounded-[4px] font-mono tabular-nums focus:border-[#111214] focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="filter-sort" className="block text-xs font-semibold text-[#111214] mb-1.5">
          {t.catalog.sortLabel}
        </label>
        <select
          id="filter-sort"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="w-full h-10 px-3 text-sm bg-[#F3F1EC] text-[#111214] border border-[#D4CFC4] rounded-[4px] focus:border-[#111214] focus:outline-none"
        >
          <option value="featured">{t.catalog.sortFeatured}</option>
          <option value="price_asc">{t.catalog.sortPriceAsc}</option>
          <option value="price_desc">{t.catalog.sortPriceDesc}</option>
          <option value="newest">{t.catalog.sortNewest}</option>
        </select>
      </div>

      <div className="flex items-center justify-between gap-3 h-10">
        <label className="inline-flex items-center gap-2.5 text-sm font-medium text-[#111214] cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="w-4 h-4 accent-[#111214] rounded-[2px]"
          />
          <span>{t.catalog.onlyInStock}</span>
        </label>
      </div>
    </div>
  );

  return (
    <div className="bg-[#F3F1EC] min-h-full">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-8">
        {/* Catalog Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 border-b border-[#DCD8CF] pb-6">
          <div className="space-y-1.5">
            <div className="sword-kicker text-[#52565D]">{t.home.featuredKicker}</div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111214]">
              {t.catalog.title}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 w-full md:w-auto">
            <div className="relative flex-1 md:w-80">
              <label htmlFor="catalog-search" className="sr-only">
                {t.catalog.searchPlaceholder}
              </label>
              <Search
                className="w-4 h-4 text-[#52565D] absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="catalog-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.catalog.searchPlaceholder}
                className="w-full h-11 pl-10 pr-4 text-sm bg-white text-[#111214] border border-[#D4CFC4] rounded-[4px] focus:border-[#111214] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              aria-expanded={mobileFiltersOpen}
              className="lg:hidden inline-flex items-center gap-2 h-11 px-4 text-xs font-semibold bg-[#111214] text-[#F3F1EC] rounded-[4px] whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.catalog.filtersButton}</span>
              {activeFilterCount > 0 && (
                <span className="font-mono tabular-nums text-[#A98956]">({activeFilterCount})</span>
              )}
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Categories">
            <button
              type="button"
              onClick={() => setCategory('')}
              className={`px-4 py-2 text-xs font-semibold border rounded-[4px] transition-colors whitespace-nowrap ${
                category === ''
                  ? 'bg-[#111214] text-[#F3F1EC] border-[#111214]'
                  : 'bg-white text-[#111214] border-[#DCD8CF] hover:border-[#111214]'
              }`}
            >
              {t.catalog.allCategories}
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.slug)}
                className={`px-4 py-2 text-xs font-semibold border rounded-[4px] transition-colors whitespace-nowrap ${
                  category === c.slug
                    ? 'bg-[#111214] text-[#F3F1EC] border-[#111214]'
                    : 'bg-white text-[#111214] border-[#DCD8CF] hover:border-[#111214]'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          <div className="text-xs font-mono tabular-nums text-[#52565D]">
            {t.catalog.resultsCount}: <span className="font-semibold text-[#111214]">{items.length}</span>
          </div>
        </div>

        {/* Desktop Compact Filter Bar */}
        <div className="hidden lg:block p-5 bg-white border border-[#DFDBD2] rounded-[6px]">
          {filterControls}
        </div>

        {/* Mobile Working Filter Drawer */}
        {mobileFiltersOpen && (
          <div className="lg:hidden bg-white border border-[#111214] rounded-[6px] p-5 space-y-5">
            <div className="flex items-center justify-between border-b border-[#ECE9E1] pb-3">
              <span className="text-sm font-bold text-[#111214]">{t.catalog.filtersTitle}</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="p-1.5 text-[#52565D] hover:text-[#111214]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {filterControls}
            <div className="flex items-center gap-3 pt-2 border-t border-[#ECE9E1]">
              <button
                type="button"
                onClick={resetAll}
                className="px-4 py-2.5 text-xs font-semibold border border-[#D4CFC4] text-[#111214] rounded-[4px]"
              >
                {t.catalog.resetFilters}
              </button>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="flex-1 py-2.5 text-xs font-semibold bg-[#111214] text-[#F3F1EC] rounded-[4px]"
              >
                {t.catalog.applyFilters} ({items.length})
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="p-4 bg-white border border-[#8F2428]/35 rounded-[4px] text-sm text-[#8F2428]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-16 text-sm text-[#52565D]">{t.common.loading}</div>
        ) : items.length === 0 ? (
          <div className="p-12 bg-white border border-[#DFDBD2] rounded-[6px] text-center space-y-4">
            <h2 className="text-lg font-bold text-[#111214]">{t.catalog.emptyTitle}</h2>
            <p className="text-sm text-[#52565D]">{t.catalog.emptyBody}</p>
            <button
              type="button"
              onClick={resetAll}
              className="px-6 py-2.5 text-xs font-semibold bg-[#111214] text-[#F3F1EC] hover:bg-[#23262B] rounded-[4px] transition-colors"
            >
              {t.catalog.resetFilters}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
