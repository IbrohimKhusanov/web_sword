import { useStore } from '../context/StoreContext';
import { formatUzs } from '../shared/validation';
import type { PublicProduct } from '../types/store';
import { MediaImage } from './MediaImage';

export function ProductCard({ product }: { product: PublicProduct }) {
  const { t, navigate, localePath, addToCart } = useStore();
  const productUrl = localePath(`/product/${product.slug}`);

  return (
    <article className="group flex flex-col bg-white border border-[#DFDBD2] rounded-[6px] overflow-hidden transition-colors duration-200 hover:border-[#111214]">
      <a
        href={productUrl}
        onClick={(e) => {
          e.preventDefault();
          navigate(productUrl);
        }}
        className="relative block aspect-[4/3] bg-[#EAE7DF] overflow-hidden"
      >
        <MediaImage
          src={product.images[0]?.url}
          alt={product.name}
          fallbackLabel={product.name}
          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </a>

      <div className="flex flex-col flex-1 p-5 sm:p-6 gap-3">
        <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-[#52565D] font-medium whitespace-nowrap overflow-hidden">
          {product.isDemo && (
            <>
              <span className="text-[#8E6F3E] font-semibold shrink-0">{t.common.demoLabel}</span>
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

        <h3 className="text-base font-bold text-[#111214] leading-snug">
          <a
            href={productUrl}
            onClick={(e) => {
              e.preventDefault();
              navigate(productUrl);
            }}
            className="hover:underline decoration-[#A98956] underline-offset-4"
          >
            {product.name}
          </a>
        </h3>

        {product.shortDescription && (
          <p className="text-sm text-[#52565D] line-clamp-2 leading-relaxed">
            {product.shortDescription}
          </p>
        )}

        <div className="mt-auto pt-4 border-t border-[#ECE9E1] flex items-center justify-between gap-3">
          <div className="min-w-0">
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
            className="px-4 py-2.5 text-xs font-semibold bg-[#111214] text-[#F3F1EC] hover:bg-[#23262B] disabled:bg-[#DFDBD2] disabled:text-[#6B6F76] disabled:cursor-not-allowed rounded-[4px] transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            {product.inStock ? t.common.addToCart : t.common.outOfStock}
          </button>
        </div>
      </div>
    </article>
  );
}
