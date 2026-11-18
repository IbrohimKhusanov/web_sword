import { useStore } from '../context/StoreContext';
import { formatUzs } from '../shared/validation';
import type { PublicProduct } from '../types/store';
import { MediaImage } from './MediaImage';

export function ProductCard({ product }: { product: PublicProduct }) {
  const { t, navigate, localePath, addToCart } = useStore();
  const productUrl = localePath(`/product/${product.slug}`);

  return (
    <article className="group flex flex-col bg-white border border-[#E2E2DE] transition-transform duration-150 hover:-translate-y-0.5">
      <a
        href={productUrl}
        onClick={(e) => {
          e.preventDefault();
          navigate(productUrl);
        }}
        className="block aspect-[4/3] bg-[#EFEFED] overflow-hidden"
      >
        <MediaImage
          src={product.images[0]?.url}
          alt={product.name}
          fallbackLabel={product.name}
          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
        />
      </a>

      <div className="flex flex-col flex-1 p-5 gap-3">
        {/* Clean unboxed metadata with typographic separators (no pill badges) */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#5B6068]">
          {product.isDemo && (
            <>
              <span className="font-mono font-medium text-[#9A4A12]">{t.common.demoLabel}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span>{product.categoryName}</span>
          {product.bladeSizeInches && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{product.bladeSizeInches}&quot;</span>
            </>
          )}
        </div>

        <h3 className="text-base font-semibold text-[#141619] leading-snug">
          <a
            href={productUrl}
            onClick={(e) => {
              e.preventDefault();
              navigate(productUrl);
            }}
            className="hover:underline underline-offset-4"
          >
            {product.name}
          </a>
        </h3>

        {product.shortDescription && (
          <p className="text-sm text-[#52565E] line-clamp-2 leading-relaxed">
            {product.shortDescription}
          </p>
        )}

        <div className="mt-auto pt-3 border-t border-[#ECECE8] flex items-center justify-between gap-3">
          <div>
            <div className="font-mono tabular-nums text-[15px] font-medium text-[#141619]">
              {formatUzs(product.priceUzs)}
            </div>
            <div
              className={`text-xs mt-0.5 ${
                product.inStock ? 'text-[#2D6A4F]' : 'text-[#9B2226]'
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
            className="px-4 py-2 text-xs font-medium bg-[#141619] text-white hover:bg-[#2A2D33] disabled:bg-[#D4D4CF] disabled:text-[#6B6F76] disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            {product.inStock ? t.common.addToCart : t.common.outOfStock}
          </button>
        </div>
      </div>
    </article>
  );
}
