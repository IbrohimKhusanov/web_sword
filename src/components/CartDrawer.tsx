import { useEffect, useRef } from 'react';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatUzs } from '../shared/validation';
import { MediaImage } from './MediaImage';

export function CartDrawer() {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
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

  useEffect(() => {
    if (!cartDrawerOpen) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setCartDrawerOpen(false);
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
      ).filter((element) => element.getClientRects().length > 0);
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus();
    };
  }, [cartDrawerOpen, setCartDrawerOpen]);

  if (!cartDrawerOpen) return null;

  return (
    <div
      ref={dialogRef}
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
      <aside className="flex h-full w-full max-w-md flex-col rounded-l-[22px] border-l border-[#DCD8CF] bg-white shadow-[-16px_0_48px_rgb(0_0_0_/_18%)]">
        <div className="flex items-center justify-between gap-4 border-b border-[#34373E] bg-[#111214] px-6 py-5 text-[#F3F1EC]">
          <h2 className="text-base font-bold tracking-tight">{t.cart.title}</h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label={t.cart.close}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#3B3E45] text-[#C1C4C9] transition-colors hover:border-[#C3A674] hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto bg-white px-5 py-4 sm:px-6 sm:py-5">
          {cart.length === 0 ? (
            <div className="py-16 text-center space-y-5">
              <p className="text-sm text-[#52565D]">{t.cart.empty}</p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate(localePath('/catalog'));
                }}
                className="sword-button-primary"
              >
                {t.cart.continueShopping}
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#ECE9E1]">
              {cart.map((item) => (
                <li key={item.productId} className="flex gap-4 py-5">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[#E4E1D8] bg-[#EAE7DF]">
                    <MediaImage
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-[11px] text-[#52565D]">{item.sku}</div>
                    <div className="mt-0.5 truncate text-sm font-semibold text-[#111214]">
                      {item.name}
                    </div>
                    <div className="mt-1 font-mono text-sm font-medium tabular-nums text-[#111214]">
                      {formatUzs(item.priceUzs)}
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-full border border-[#D8D4CA] bg-[#F3F1EC] p-0.5">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.productId, item.quantity - 1)}
                          aria-label={`${t.product.decreaseQuantity}: ${item.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-full text-[#111214] transition-colors hover:bg-[#E5E1D7]"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="w-9 text-center font-mono text-xs tabular-nums text-[#111214]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.productId, item.quantity + 1)}
                          aria-label={`${t.product.increaseQuantity}: ${item.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-full text-[#111214] transition-colors hover:bg-[#E5E1D7]"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId)}
                        aria-label={`${t.cart.remove}: ${item.name}`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#52565D] transition-colors hover:bg-[#F8ECEC] hover:text-[#8F2428]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="space-y-4 border-t border-[#DCD8CF] bg-[#F8F7F4] px-6 py-5">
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
              className="sword-button-primary w-full"
            >
              {t.cart.checkoutCta}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}

