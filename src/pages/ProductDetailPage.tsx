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
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 text-sm text-[#52565D]">
        {t.common.loading}
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 space-y-5">
        <p className="text-base text-[#111214]">{error || t.product.notFound}</p>
        <button
          type="button"
          onClick={() => navigate(localePath('/catalog'))}
          className="px-6 py-3 text-xs font-semibold bg-[#111214] text-[#F3F1EC] rounded-[4px]"
        >
          {t.common.backToCatalog}
        </button>
      </div>
    );
  }

  const activeImage = product.images[selectedImageIdx] ?? product.images[0];

  return (
    <div className="bg-[#F3F1EC] pb-20 lg:pb-14">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        <a
          href={localePath('/catalog')}
          onClick={(e) => {
            e.preventDefault();
            navigate(localePath('/catalog'));
          }}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#52565D] hover:text-[#111214] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.common.backToCatalog}</span>
        </a>

        {product.isFallback && (
          <div className="p-3.5 bg-white border border-[#DCD8CF] rounded-[4px] text-xs text-[#52565D]">
            {t.common.fallbackNotice}
          </div>
        )}

        {/* Desktop 60% Gallery / 40% Info & Purchase Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left ~60% (7 cols): Gallery */}
          <div className="lg:col-span-7 space-y-4 lg:sticky lg:top-24">
            <div className="aspect-[4/3] bg-[#EAE7DF] border border-[#DFDBD2] rounded-[6px] overflow-hidden">
              <MediaImage
                src={activeImage?.url}
                alt={activeImage?.alt || product.name}
                fallbackLabel={product.name}
                loading="eager"
                className="w-full h-full object-cover"
              />
            </div>

            {product.images.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                {product.images.map((img, idx) => (
                  <button
                    key={`${img.url}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    aria-label={`Image ${idx + 1}`}
                    className={`aspect-[4/3] bg-[#EAE7DF] border rounded-[4px] overflow-hidden transition-colors ${
                      idx === selectedImageIdx
                        ? 'border-[#111214] ring-1 ring-[#111214]'
                        : 'border-[#DCD8CF] hover:border-[#52565D]'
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

          {/* Right ~40% (5 cols): Contiguous Purchase Module */}
          <div className="lg:col-span-5 bg-white border border-[#DFDBD2] rounded-[6px] p-6 sm:p-8 space-y-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-[#52565D] font-medium">
                {product.isDemo && (
                  <>
                    <span className="text-[#8E6F3E] font-semibold">{t.common.demoLabel}</span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span>{product.categoryName}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[#111214]">
                  {t.product.sku}: {product.sku}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-[#111214] tracking-tight leading-tight">
                {product.name}
              </h1>

              <div className="flex items-baseline justify-between gap-4 pt-3 border-t border-[#ECE9E1]">
                <div className="font-mono tabular-nums text-2xl font-bold text-[#111214]">
                  {formatUzs(product.priceUzs)}
                </div>
                <div
                  className={`text-sm font-semibold ${
                    product.inStock ? 'text-[#245C43]' : 'text-[#8F2428]'
                  }`}
                >
                  {product.inStock ? t.common.inStock : t.common.outOfStock}
                </div>
              </div>
            </div>

            {product.shortDescription && (
              <p className="text-sm text-[#52565D] leading-relaxed">{product.shortDescription}</p>
            )}

            {/* Quantity + Add to cart CTA */}
            <div className="flex items-center gap-3 pt-1">
              <div className="inline-flex items-center border border-[#D4CFC4] bg-[#F3F1EC] rounded-[4px]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-11 h-11 flex items-center justify-center text-[#111214] hover:bg-[#E5E1D7] transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center font-mono tabular-nums text-sm font-semibold text-[#111214]">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                  aria-label="Increase quantity"
                  className="w-11 h-11 flex items-center justify-center text-[#111214] hover:bg-[#E5E1D7] transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!product.inStock}
                onClick={() => addToCart(product, quantity)}
                className="flex-1 h-11 px-6 text-sm font-semibold bg-[#111214] text-[#F3F1EC] hover:bg-[#23262B] disabled:bg-[#DFDBD2] disabled:text-[#6B6F76] disabled:cursor-not-allowed rounded-[4px] transition-colors"
              >
                {product.inStock ? t.common.addToCart : t.common.outOfStock}
              </button>
            </div>

            {/* Specifications */}
            <div className="pt-4 border-t border-[#ECE9E1] space-y-3">
              <h2 className="sword-kicker text-[#52565D]">{t.product.specsTitle}</h2>
              <dl className="divide-y divide-[#F0EDE5] text-sm">
                {product.bladeSizeInches && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#52565D]">{t.product.bladeSize}</dt>
                    <dd className="font-mono tabular-nums font-medium text-[#111214]">
                      {product.bladeSizeInches}&quot;
                    </dd>
                  </div>
                )}
                {product.steelType && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#52565D]">{t.product.steelType}</dt>
                    <dd className="text-[#111214] font-medium text-right">{product.steelType}</dd>
                  </div>
                )}
                {product.handleType && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#52565D]">{t.product.handleType}</dt>
                    <dd className="text-[#111214] font-medium text-right">{product.handleType}</dd>
                  </div>
                )}
                {product.specsJson.map((spec, i) => (
                  <div key={i} className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#52565D]">{spec.label}</dt>
                    <dd className="text-[#111214] font-medium text-right">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {product.warrantyNote && (
              <div className="pt-4 border-t border-[#ECE9E1] space-y-1.5">
                <h2 className="sword-kicker text-[#52565D]">{t.product.warrantyTitle}</h2>
                <p className="text-sm text-[#52565D] whitespace-pre-line">{product.warrantyNote}</p>
              </div>
            )}

            <div className="pt-4 border-t border-[#ECE9E1] space-y-1.5">
              <h2 className="sword-kicker text-[#52565D]">{t.product.deliveryTitle}</h2>
              <p className="text-xs text-[#52565D] leading-relaxed">
                {deliveryText || t.common.deliveryFeeByManager}
              </p>
            </div>
          </div>
        </div>

        {/* Lower Detailed Description & Additional Photos */}
        {(product.description || product.images.length > 1) && (
          <div className="bg-white border border-[#DFDBD2] rounded-[6px] p-6 sm:p-8 space-y-6">
            {product.description && (
              <div className="max-w-3xl space-y-3">
                <h2 className="text-lg font-bold text-[#111214]">{t.product.descriptionTitle}</h2>
                <p className="text-sm sm:text-base text-[#52565D] leading-relaxed whitespace-pre-line">
                  {product.description}
                </p>
              </div>
            )}

            {product.images.length > 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-4 border-t border-[#ECE9E1]">
                {product.images.slice(1).map((img, idx) => (
                  <div
                    key={`${img.url}-extra-${idx}`}
                    className="aspect-[4/3] bg-[#EAE7DF] border border-[#DFDBD2] rounded-[6px] overflow-hidden"
                  >
                    <MediaImage
                      src={img.url}
                      alt={img.alt || product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Compact Mobile Sticky CTA Bar (< lg, total sticky height < 15% of mobile viewport) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#111214] text-[#F3F1EC] border-t border-[#25282E] px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs text-[#A8ADB3] truncate">{product.name}</div>
          <div className="font-mono tabular-nums text-sm font-bold text-white">
            {formatUzs(product.priceUzs)}
          </div>
        </div>
        <button
          type="button"
          disabled={!product.inStock}
          onClick={() => addToCart(product, quantity)}
          className="h-10 px-5 text-xs font-semibold bg-[#F3F1EC] text-[#111214] hover:bg-white disabled:bg-[#343840] disabled:text-[#A8ADB3] rounded-[4px] whitespace-nowrap shrink-0"
        >
          {product.inStock ? t.common.addToCart : t.common.outOfStock}
        </button>
      </div>
    </div>
  );
}
