import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import type { PublicProduct } from '../types/store';

export function CatalogPage() {
  const { t, locale, bootstrap } = useStore();

  const initialParams = new URLSearchParams(window.location.search);
  const [category, setCategory] = useState<string>(initialParams.get('category') ?? '');
  const [purpose, setPurpose] = useState<string>(initialParams.get('purpose') ?? '');
  const [size, setSize] = useState<string>(initialParams.get('size') ?? '');
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [sort, setSort] = useState<string>('featured');

  const [items, setItems] = useState<PublicProduct[]>([]);
  const [availableSizes, setAvailableSizes] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E2E2DE] pb-6">
        <div>
          <h1 className="text-3xl font-bold text-[#141619]">{t.catalog.title}</h1>
        </div>

        <div className="relative w-full md:w-80">
          <label htmlFor="catalog-search" className="sr-only">
            {t.catalog.searchPlaceholder}
          </label>
          <Search
            className="w-4 h-4 text-[#5B6068] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            id="catalog-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.catalog.searchPlaceholder}
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#D4D4CF] focus:border-[#141619] focus:outline-none"
          />
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Categories">
        <button
          type="button"
          onClick={() => setCategory('')}
          className={`px-4 py-2 text-xs font-medium border transition-colors whitespace-nowrap ${
            category === ''
              ? 'bg-[#141619] text-white border-[#141619]'
              : 'bg-white text-[#141619] border-[#E2E2DE] hover:border-[#141619]'
          }`}
        >
          {t.catalog.allCategories}
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.slug)}
            className={`px-4 py-2 text-xs font-medium border transition-colors whitespace-nowrap ${
              category === c.slug
                ? 'bg-[#141619] text-white border-[#141619]'
                : 'bg-white text-[#141619] border-[#E2E2DE] hover:border-[#141619]'
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      {/* Filter toolbar */}
      <div className="p-4 bg-white border border-[#E2E2DE] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end">
        <div>
          <label htmlFor="filter-purpose" className="block text-xs font-medium text-[#52565E] mb-1">
            {t.catalog.purposeLabel}
          </label>
          <select
            id="filter-purpose"
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-[#F7F7F5] border border-[#D4D4CF]"
          >
            <option value="">{t.catalog.allPurposes}</option>
            <option value="cutting">{t.catalog.purposeCutting}</option>
            <option value="thinning">{t.catalog.purposeThinning}</option>
            <option value="combs">{t.catalog.purposeCombs}</option>
            <option value="accessories">{t.catalog.purposeAccessories}</option>
          </select>
        </div>

        <div>
          <label htmlFor="filter-size" className="block text-xs font-medium text-[#52565E] mb-1">
            {t.catalog.sizeLabel}
          </label>
          <select
            id="filter-size"
            value={size}
            onChange={(e) => setSize(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-[#F7F7F5] border border-[#D4D4CF] font-mono"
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
          <label htmlFor="filter-min" className="block text-xs font-medium text-[#52565E] mb-1">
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
            className="w-full px-3 py-2 text-sm bg-[#F7F7F5] border border-[#D4D4CF] font-mono tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="filter-max" className="block text-xs font-medium text-[#52565E] mb-1">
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
            className="w-full px-3 py-2 text-sm bg-[#F7F7F5] border border-[#D4D4CF] font-mono tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="filter-sort" className="block text-xs font-medium text-[#52565E] mb-1">
            {t.catalog.sortLabel}
          </label>
          <select
            id="filter-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-[#F7F7F5] border border-[#D4D4CF]"
          >
            <option value="featured">{t.catalog.sortFeatured}</option>
            <option value="price_asc">{t.catalog.sortPriceAsc}</option>
            <option value="price_desc">{t.catalog.sortPriceDesc}</option>
            <option value="newest">{t.catalog.sortNewest}</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-2 pb-1.5">
          <label className="inline-flex items-center gap-2 text-sm text-[#141619] cursor-pointer">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="w-4 h-4 accent-[#141619]"
            />
            <span>{t.catalog.onlyInStock}</span>
          </label>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-white border border-[#9B2226]/30 text-sm text-[#9B2226]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-sm text-[#5B6068]">{t.common.loading}</div>
      ) : items.length === 0 ? (
        <div className="p-10 bg-white border border-[#E2E2DE] text-center space-y-4">
          <h2 className="text-lg font-semibold text-[#141619]">{t.catalog.emptyTitle}</h2>
          <p className="text-sm text-[#52565E]">{t.catalog.emptyBody}</p>
          <button
            type="button"
            onClick={resetAll}
            className="px-5 py-2.5 text-xs font-medium bg-[#141619] text-white hover:bg-[#2A2D33]"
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
  );
}
