import { useEffect, useState } from 'react';
import { ArrowLeft, Minus, Plus } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { pickLocalizedField } from '../shared/i18n';
import { formatUzs } from '../shared/validation';
import type { PublicProductDetail } from '../types/store';
import { MediaImage } from '../components/MediaImage';

export function ProductDetailPage({ slug }: { slug: string }) {
  const { t, locale, navigate, localePath, addToCart, bootstrap } = useStore();
  const [product, setProduct] = useState<PublicProductDetail | null>(null);
  const [selectedImageIdx, setSelectedImageIdx] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadProduct() {
      setLoading(true);
      setError(null);
      setSelectedImageIdx(0);
      setQuantity(1);
      try {
        const res = await fetch(`/api/public/products/${encodeURIComponent(slug)}?locale=${locale}`);
        if (res.status === 404) {
          if (active) {
            setProduct(null);
            setError(t.product.notFound);
          }
          return;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as PublicProductDetail;
        if (active) {
          setProduct(data);
          if (data.seoTitle || data.name) {
            document.title = `${data.seoTitle || data.name} — SWORD`;
          }
        }
      } catch {
        if (active) setError(t.common.errorRetry);
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadProduct();
    return () => {
      active = false;
    };
  }, [slug, locale, t.common.errorRetry, t.product.notFound]);

  const settings = bootstrap?.settings;
  const deliveryText = settings
    ? pickLocalizedField(locale, {
        uz: settings.deliveryInfoUz,
        ru: settings.deliveryInfoRu,
        en: settings.deliveryInfoEn,
      })
    : '';

  if (loading) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 text-sm text-[#5B6068]">
        {t.common.loading}
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 space-y-4">
        <p className="text-base text-[#141619]">{error || t.product.notFound}</p>
        <button
          type="button"
          onClick={() => navigate(localePath('/catalog'))}
          className="px-5 py-2.5 text-xs font-medium bg-[#141619] text-white"
        >
          {t.common.backToCatalog}
        </button>
      </div>
    );
  }

  const activeImage = product.images[selectedImageIdx] ?? product.images[0];

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <a
        href={localePath('/catalog')}
        onClick={(e) => {
          e.preventDefault();
          navigate(localePath('/catalog'));
        }}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#52565E] hover:text-[#141619]"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>{t.common.backToCatalog}</span>
      </a>

      {product.isFallback && (
        <div className="p-3 bg-white border border-[#E2E2DE] text-xs text-[#52565E]">
          {t.common.fallbackNotice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Sticky Gallery Left */}
        <div className="lg:col-span-7 space-y-4 lg:sticky lg:top-24">
          <div className="aspect-[4/3] bg-[#EFEFED] border border-[#E2E2DE] overflow-hidden">
            <MediaImage
              src={activeImage?.url}
              alt={activeImage?.alt || product.name}
              fallbackLabel={product.name}
              className="w-full h-full object-cover"
            />
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={`${img.url}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  aria-label={`Image ${idx + 1}`}
                  className={`aspect-[4/3] bg-[#EFEFED] border overflow-hidden ${
                    idx === selectedImageIdx ? 'border-[#141619] ring-1 ring-[#141619]' : 'border-[#E2E2DE]'
                  }`}
                >
                  <MediaImage
                    src={img.url}
                    alt={img.alt || product.name}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Contiguous Purchase Module Right */}
        <div className="lg:col-span-5 bg-white border border-[#E2E2DE] p-6 sm:p-8 space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B6068]">
              {product.isDemo && (
                <>
                  <span className="font-mono font-medium text-[#9A4A12]">{t.common.demoLabel}</span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span>{product.categoryName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">
                {t.product.sku}: {product.sku}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-[#141619] leading-tight">
              {product.name}
            </h1>

            <div className="flex items-baseline justify-between gap-4 pt-2 border-t border-[#ECECE8]">
              <div className="font-mono tabular-nums text-2xl font-bold text-[#141619]">
                {formatUzs(product.priceUzs)}
              </div>
              <div
                className={`text-sm font-medium ${
                  product.inStock ? 'text-[#2D6A4F]' : 'text-[#9B2226]'
                }`}
              >
                {product.inStock ? t.common.inStock : t.common.outOfStock}
              </div>
            </div>
          </div>

          {product.shortDescription && (
            <p className="text-sm text-[#52565E] leading-relaxed">{product.shortDescription}</p>
          )}

          {/* Quantity + Add to cart */}
          <div className="flex items-center gap-3 pt-2">
            <div className="inline-flex items-center border border-[#D4D4CF] bg-[#F7F7F5]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-10 h-11 flex items-center justify-center hover:bg-[#ECECE8]"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center font-mono tabular-nums text-sm">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                aria-label="Increase quantity"
                className="w-10 h-11 flex items-center justify-center hover:bg-[#ECECE8]"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!product.inStock}
              onClick={() => addToCart(product, quantity)}
              className="flex-1 h-11 px-6 text-sm font-medium bg-[#141619] text-white hover:bg-[#2A2D33] disabled:bg-[#D4D4CF] disabled:text-[#6B6F76] disabled:cursor-not-allowed transition-colors"
            >
              {product.inStock ? t.common.addToCart : t.common.outOfStock}
            </button>
          </div>

          {/* Core technical attributes */}
          <div className="pt-4 border-t border-[#ECECE8] space-y-3">
            <h2 className="text-sm font-semibold text-[#141619]">{t.product.specsTitle}</h2>
            <dl className="divide-y divide-[#F0F0EC] text-sm">
              {product.bladeSizeInches && (
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-[#5B6068]">{t.product.bladeSize}</dt>
                  <dd className="font-mono tabular-nums text-[#141619]">
                    {product.bladeSizeInches}&quot;
                  </dd>
                </div>
              )}
              {product.steelType && (
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-[#5B6068]">{t.product.steelType}</dt>
                  <dd className="text-[#141619] text-right">{product.steelType}</dd>
                </div>
              )}
              {product.handleType && (
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-[#5B6068]">{t.product.handleType}</dt>
                  <dd className="text-[#141619] text-right">{product.handleType}</dd>
                </div>
              )}
              {product.specsJson.map((spec, i) => (
                <div key={i} className="py-2 flex justify-between gap-4">
                  <dt className="text-[#5B6068]">{spec.label}</dt>
                  <dd className="text-[#141619] text-right">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {product.description && (
            <div className="pt-4 border-t border-[#ECECE8] space-y-2">
              <h2 className="text-sm font-semibold text-[#141619]">{t.product.descriptionTitle}</h2>
              <p className="text-sm text-[#52565E] leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </div>
          )}

          {product.warrantyNote && (
            <div className="pt-4 border-t border-[#ECECE8] space-y-1.5">
              <h2 className="text-sm font-semibold text-[#141619]">{t.product.warrantyTitle}</h2>
              <p className="text-sm text-[#52565E] whitespace-pre-line">{product.warrantyNote}</p>
            </div>
          )}

          <div className="pt-4 border-t border-[#ECECE8] space-y-1.5">
            <h2 className="text-sm font-semibold text-[#141619]">{t.product.deliveryTitle}</h2>
            <p className="text-xs text-[#52565E] leading-relaxed">
              {deliveryText || t.common.deliveryFeeByManager}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
