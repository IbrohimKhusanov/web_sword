import { Minus, Plus, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatUzs } from '../shared/validation';
import { MediaImage } from './MediaImage';

export function CartDrawer() {
  const {
    t,
    cart,
    cartSubtotalUzs,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQuantity,
    removeFromCart,
    navigate,
    localePath,
  } = useStore();

  if (!cartDrawerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label={t.cart.title}
    >
      <div
        className="flex-1"
        onClick={() => setCartDrawerOpen(false)}
        aria-hidden="true"
      />
      <aside className="w-full max-w-md bg-white h-full flex flex-col border-l border-[#E2E2DE]">
        <div className="px-6 py-5 border-b border-[#E2E2DE] flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-[#141619]">{t.cart.title}</h2>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close cart"
            className="p-2 text-[#52565E] hover:text-[#141619] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {cart.length === 0 ? (
            <div className="py-12 text-center space-y-4">
              <p className="text-sm text-[#52565E]">{t.cart.empty}</p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate(localePath('/catalog'));
                }}
                className="px-5 py-2.5 text-sm font-medium bg-[#141619] text-white hover:bg-[#2A2D33] transition-colors"
              >
                {t.cart.continueShopping}
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#ECECE8]">
              {cart.map((item) => (
                <li key={item.productId} className="py-4 flex gap-4">
                  <div className="w-20 h-16 bg-[#EFEFED] shrink-0 overflow-hidden">
                    <MediaImage
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-mono text-[#5B6068]">{item.sku}</div>
                    <div className="text-sm font-semibold text-[#141619] truncate">
                      {item.name}
                    </div>
                    <div className="font-mono tabular-nums text-sm text-[#141619] mt-1">
                      {formatUzs(item.priceUzs)}
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center border border-[#D4D4CF]">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.productId, item.quantity - 1)}
                          aria-label={`${t.cart.quantity} -1: ${item.name}`}
                          className="w-8 h-8 flex items-center justify-center text-[#141619] hover:bg-[#F2F2EE]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-9 text-center font-mono tabular-nums text-xs">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.productId, item.quantity + 1)}
                          aria-label={`${t.cart.quantity} +1: ${item.name}`}
                          className="w-8 h-8 flex items-center justify-center text-[#141619] hover:bg-[#F2F2EE]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId)}
                        aria-label={`${t.cart.remove}: ${item.name}`}
                        className="p-2 text-[#5B6068] hover:text-[#9B2226] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="px-6 py-5 border-t border-[#E2E2DE] bg-[#F7F7F5] space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#52565E]">{t.cart.subtotal}</span>
              <span className="font-mono tabular-nums text-base font-semibold text-[#141619]">
                {formatUzs(cartSubtotalUzs)}
              </span>
            </div>
            <p className="text-xs text-[#5B6068]">{t.common.deliveryFeeByManager}</p>
            <button
              type="button"
              onClick={() => {
                setCartDrawerOpen(false);
                navigate(localePath('/checkout'));
              }}
              className="w-full py-3 px-5 text-sm font-medium bg-[#141619] text-white hover:bg-[#2A2D33] transition-colors"
            >
              {t.cart.checkoutCta}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
