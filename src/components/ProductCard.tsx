import { useStore } from '../context/StoreContext';
import { formatUzs } from '../shared/validation';
import type { PublicProduct } from '../types/store';
import { MediaImage } from './MediaImage';

export function ProductCard({ product }: { product: PublicProduct }) {
  const { t, navigate, localePath, addToCart } = useStore();
  const productUrl = localePath(`/product/${product.slug}`);

  return (
    <article className="group flex flex-col overflow-hidden rounded-[22px] border border-[#DFDBD2] bg-white shadow-[var(--sword-shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B99A68]">
      <a
        href={productUrl}
        onClick={(e) => {
          e.preventDefault();
          navigate(productUrl);
        }}
        className="relative block aspect-[4/3] overflow-hidden bg-[#EAE7DF]"
      >
        <MediaImage
          src={product.images[0]?.url}
          alt={product.name}
          fallbackLabel={product.name}
          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </a>

      <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
        <div className="flex items-center gap-1.5 overflow-hidden whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.12em] text-[#52565D]">
          {product.isDemo && (
            <>
              <span className="shrink-0 font-semibold text-[#76572B]">{t.common.demoLabel}</span>
              <span aria-hidden="true" className="shrink-0">·</span>
            </>
          )}
          <span className="truncate min-w-0">{product.categoryName}</span>
          {product.bladeSizeInches && (
            <>
              <span aria-hidden="true" className="shrink-0">·</span>
              <span className="font-mono tabular-nums text-[#111214] shrink-0">{product.bladeSizeInches}&quot;</span>
            </>
          )}
        </div>

        <h3 className="min-h-[2.75rem] text-base font-bold leading-snug text-[#111214]">
          <a
            href={productUrl}
            onClick={(e) => {
              e.preventDefault();
              navigate(productUrl);
            }}
            className="decoration-[#A98956] underline-offset-4 hover:underline"
          >
            {product.name}
          </a>
        </h3>

        {product.shortDescription && (
          <p className="line-clamp-2 min-h-10 text-sm leading-relaxed text-[#52565D]">
            {product.shortDescription}
          </p>
        )}

        <div className="mt-auto space-y-3 border-t border-[#ECE9E1] pt-4">
          <div className="flex items-end justify-between gap-3">
            <div className="font-mono tabular-nums text-[15px] font-semibold text-[#111214]">
              {formatUzs(product.priceUzs)}
            </div>
            <div
              className={`text-xs mt-0.5 font-medium ${
                product.inStock ? 'text-[#245C43]' : 'text-[#8F2428]'
              }`}
            >
              {product.inStock ? t.common.inStock : t.common.outOfStock}
            </div>
          </div>

          <button
            type="button"
            disabled={!product.inStock}
            onClick={() => addToCart(product, 1)}
            aria-label={`${t.common.addToCart}: ${product.name}`}
            className="sword-button-primary w-full"
          >
            {product.inStock ? t.common.addToCart : t.common.outOfStock}
          </button>
        </div>
      </div>
    </article>
  );
}

