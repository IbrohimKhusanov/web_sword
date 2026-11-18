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
      className="fixed inset-0 z-50 flex justify-end bg-[#08090A]/70 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={t.cart.title}
    >
      <div
        className="flex-1"
        onClick={() => setCartDrawerOpen(false)}
        aria-hidden="true"
      />
      <aside className="w-full max-w-md bg-[#FFFFFF] h-full flex flex-col border-l border-[#DCD8CF]">
        <div className="px-6 py-5 bg-[#111214] text-[#F3F1EC] border-b border-[#25282E] flex items-center justify-between gap-4">
          <h2 className="text-base font-bold tracking-tight">{t.cart.title}</h2>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close cart"
            className="p-2 text-[#A8ADB3] hover:text-white rounded-[4px] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 bg-[#FFFFFF]">
          {cart.length === 0 ? (
            <div className="py-16 text-center space-y-5">
              <p className="text-sm text-[#52565D]">{t.cart.empty}</p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate(localePath('/catalog'));
                }}
                className="px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] bg-[#111214] text-[#F3F1EC] hover:bg-[#23262B] rounded-[4px] transition-colors"
              >
                {t.cart.continueShopping}
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#ECE9E1]">
              {cart.map((item) => (
                <li key={item.productId} className="py-4 flex gap-4">
                  <div className="w-20 h-16 bg-[#EAE7DF] border border-[#E4E1D8] rounded-[4px] shrink-0 overflow-hidden">
                    <MediaImage
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] font-mono text-[#52565D]">{item.sku}</div>
                    <div className="text-sm font-semibold text-[#111214] truncate mt-0.5">
                      {item.name}
                    </div>
                    <div className="font-mono tabular-nums text-sm font-medium text-[#111214] mt-1">
                      {formatUzs(item.priceUzs)}
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center border border-[#D8D4CA] rounded-[4px] bg-[#F3F1EC]">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.productId, item.quantity - 1)}
                          aria-label={`${t.cart.quantity} -1: ${item.name}`}
                          className="w-8 h-8 flex items-center justify-center text-[#111214] hover:bg-[#E5E1D7] transition-colors"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-9 text-center font-mono tabular-nums text-xs text-[#111214]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.productId, item.quantity + 1)}
                          aria-label={`${t.cart.quantity} +1: ${item.name}`}
                          className="w-8 h-8 flex items-center justify-center text-[#111214] hover:bg-[#E5E1D7] transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId)}
                        aria-label={`${t.cart.remove}: ${item.name}`}
                        className="p-2 text-[#52565D] hover:text-[#8F2428] transition-colors"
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
          <div className="px-6 py-5 border-t border-[#DCD8CF] bg-[#F3F1EC] space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#52565D]">{t.cart.subtotal}</span>
              <span className="font-mono tabular-nums text-base font-bold text-[#111214]">
                {formatUzs(cartSubtotalUzs)}
              </span>
            </div>
            <p className="text-xs text-[#52565D]">{t.common.deliveryFeeByManager}</p>
            <button
              type="button"
              onClick={() => {
                setCartDrawerOpen(false);
                navigate(localePath('/checkout'));
              }}
              className="w-full py-3.5 px-5 text-sm font-semibold bg-[#111214] text-[#F3F1EC] hover:bg-[#23262B] rounded-[4px] transition-colors"
            >
              {t.cart.checkoutCta}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
