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
      <div className="mx-auto max-w-[1280px] px-4 py-16 text-sm text-[#52565D] sm:px-6">
        {t.common.loading}
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-[1280px] space-y-5 px-4 py-16 sm:px-6">
        <p className="text-base text-[#111214]">{error || t.product.notFound}</p>
        <button
          type="button"
          onClick={() => navigate(localePath('/catalog'))}
          className="sword-button-primary"
        >
          {t.common.backToCatalog}
        </button>
      </div>
    );
  }

  const activeImage = product.images[selectedImageIdx] ?? product.images[0];

  return (
    <div className="bg-[#F3F1EC] pb-20 lg:pb-14">
      <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-6 sm:py-10">
        <a
          href={localePath('/catalog')}
          onClick={(e) => {
            if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            navigate(localePath('/catalog'));
          }}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#DFDBD2] bg-white px-4 text-xs font-semibold text-[#52565D] transition-colors hover:border-[#B99A68] hover:text-[#111214]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.common.backToCatalog}</span>
        </a>

        {product.isFallback && (
          <div className="rounded-xl border border-[#DCD8CF] bg-white p-4 text-xs text-[#52565D]" role="status">
            {t.common.fallbackNotice}
          </div>
        )}

        {/* Desktop 60% Gallery / 40% Info & Purchase Panel */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-10">
          {/* Left ~60% (7 cols): Gallery */}
          <div className="lg:col-span-7 space-y-4 lg:sticky lg:top-24">
            <div className="aspect-[4/3] overflow-hidden rounded-[22px] border border-[#DFDBD2] bg-[#EAE7DF] shadow-[var(--sword-shadow-card)]">
              <MediaImage
                src={activeImage?.url}
                alt={activeImage?.alt || product.name}
                fallbackLabel={product.name}
                loading="eager"
                className="w-full h-full object-cover"
              />
            </div>

            {product.images.length > 1 && (
              <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
                {product.images.map((img, idx) => (
                  <button
                    key={`${img.url}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    aria-label={`${t.product.imageLabel} ${idx + 1}`}
                    aria-pressed={idx === selectedImageIdx}
                    className={`aspect-[4/3] overflow-hidden rounded-xl border bg-[#EAE7DF] transition-colors ${
                      idx === selectedImageIdx
                        ? 'border-[#A98956] ring-1 ring-[#A98956]'
                        : 'border-[#DCD8CF] hover:border-[#B99A68]'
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
          <div className="space-y-6 rounded-[22px] border border-[#DFDBD2] bg-white p-6 shadow-[var(--sword-shadow-card)] sm:p-8 lg:col-span-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-[#52565D] font-medium">
                {product.isDemo && (
                  <>
                    <span className="font-semibold text-[#76572B]">{t.common.demoLabel}</span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span>{product.categoryName}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[#111214]">
                  {t.product.sku}: {product.sku}
                </span>
              </div>

              <h1 className="text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-tight tracking-[-0.03em] text-[#111214]">
                {product.name}
              </h1>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ECE9E1] pt-4">
                <div className="font-mono text-2xl font-bold tabular-nums text-[#111214]">
                  {formatUzs(product.priceUzs)}
                </div>
                <div
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                    product.inStock
                      ? 'bg-[#EAF2EC] text-[#245C43]'
                      : 'bg-[#F8ECEC] text-[#8F2428]'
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
            <div className="flex flex-col items-stretch gap-3 pt-1 sm:flex-row sm:items-center">
              <div className="inline-flex items-center rounded-full border border-[#D4CFC4] bg-[#F3F1EC] p-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  aria-label={t.product.decreaseQuantity}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-[#111214] transition-colors hover:bg-[#E5E1D7] disabled:cursor-not-allowed disabled:text-[#A8ADB3]"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="w-10 text-center font-mono tabular-nums text-sm font-semibold text-[#111214]">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                  disabled={quantity >= 50}
                  aria-label={t.product.increaseQuantity}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-[#111214] transition-colors hover:bg-[#E5E1D7] disabled:cursor-not-allowed disabled:text-[#A8ADB3]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                disabled={!product.inStock}
                onClick={() => addToCart(product, quantity)}
                className="sword-button-primary w-full sm:flex-1"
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
          <div className="space-y-6 rounded-[22px] border border-[#DFDBD2] bg-white p-6 shadow-[var(--sword-shadow-card)] sm:p-8">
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
                    className="aspect-[4/3] overflow-hidden rounded-2xl border border-[#DFDBD2] bg-[#EAE7DF]"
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
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-[#34373E] bg-[#111214] px-4 py-2.5 text-[#F3F1EC] shadow-[0_-12px_36px_rgb(0_0_0_/_18%)] lg:hidden">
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
          className="sword-button-primary min-h-11 shrink-0 px-4 text-xs"
        >
          {product.inStock ? t.common.addToCart : t.common.outOfStock}
        </button>
      </div>
    </div>
  );
}

