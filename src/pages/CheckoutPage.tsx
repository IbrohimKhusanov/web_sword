import React, { useState } from 'react';
import { CheckCircle2, Minus, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { createOrderSchema, formatUzs } from '../shared/validation';

interface OrderSuccessData {
  orderNumber: string;
  totalUzs: number;
  telegramStatus: string;
  items: Array<{
    productNameSnapshot: string;
    quantity: number;
    lineTotalUzs: number;
  }>;
}

export function CheckoutPage() {
  const {
    t,
    locale,
    cart,
    cartSubtotalUzs,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    navigate,
    localePath,
  } = useStore();

  const [deliveryMethod, setDeliveryMethod] = useState<'DELIVERY' | 'PICKUP'>('DELIVERY');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [region, setRegion] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successOrder, setSuccessOrder] = useState<OrderSuccessData | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || cart.length === 0) return;

    const payload = {
      locale,
      deliveryMethod,
      customerName,
      customerPhone,
      region,
      city,
      address,
      comment,
      items: cart.map((i) => ({ productId: i.productId, quantity: i.quantity })),
    };

    const parsed = createOrderSchema.safeParse(payload);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      setErrorMsg(firstIssue?.message || 'Please check the required order fields.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const body = await res.json();
      if (!res.ok) {
        setErrorMsg(body?.error || 'Failed to place order.');
        return;
      }
      setSuccessOrder(body as OrderSuccessData);
      clearCart();
    } catch {
      setErrorMsg('Network error while submitting order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (successOrder) {
    return (
      <div className="max-w-[760px] mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#E2E2DE] p-8 space-y-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-[#2D6A4F] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-[#141619]">{t.checkout.successTitle}</h1>
              <div className="text-sm text-[#52565E]">
                {t.checkout.orderNumberLabel}:{' '}
                <span className="font-mono font-semibold text-[#141619]">
                  {successOrder.orderNumber}
                </span>
              </div>
            </div>
          </div>

          <div className="border-y border-[#E2E2DE] py-4 space-y-2 text-sm">
            {successOrder.items.map((item, idx) => (
              <div key={idx} className="flex justify-between gap-4">
                <span>
                  {item.productNameSnapshot} × {item.quantity}
                </span>
                <span className="font-mono tabular-nums">{formatUzs(item.lineTotalUzs)}</span>
              </div>
            ))}
            <div className="pt-2 border-t border-[#ECECE8] flex justify-between font-semibold">
              <span>{t.checkout.total}</span>
              <span className="font-mono tabular-nums">{formatUzs(successOrder.totalUzs)}</span>
            </div>
          </div>

          <p className="text-sm text-[#52565E] leading-relaxed">{t.checkout.nextSteps}</p>
          <p className="text-xs text-[#5B6068]">
            {successOrder.telegramStatus === 'SENT'
              ? t.checkout.telegramNoteSent
              : t.checkout.telegramNotePending}
          </p>

          <button
            type="button"
            onClick={() => navigate(localePath('/catalog'))}
            className="px-6 py-2.5 text-sm font-medium bg-[#141619] text-white hover:bg-[#2A2D33]"
          >
            {t.common.backToCatalog}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-[#E2E2DE] pb-5 space-y-1">
        <h1 className="text-3xl font-bold text-[#141619]">{t.checkout.title}</h1>
        <p className="text-sm text-[#52565E]">{t.checkout.subtitle}</p>
      </div>

      {cart.length === 0 ? (
        <div className="p-10 bg-white border border-[#E2E2DE] text-center space-y-4">
          <p className="text-sm text-[#52565E]">{t.cart.empty}</p>
          <button
            type="button"
            onClick={() => navigate(localePath('/catalog'))}
            className="px-5 py-2.5 text-xs font-medium bg-[#141619] text-white"
          >
            {t.cart.continueShopping}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 bg-white border border-[#E2E2DE] p-6 sm:p-8 space-y-6"
          >
            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 border border-[#9B2226]/40 bg-[#9B2226]/5 text-sm text-[#9B2226]"
              >
                {errorMsg}
              </div>
            )}

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#141619]">
                {t.checkout.deliveryMethod}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDeliveryMethod('DELIVERY')}
                  className={`p-3.5 text-left text-sm border transition-colors ${
                    deliveryMethod === 'DELIVERY'
                      ? 'border-[#141619] bg-[#141619] text-white'
                      : 'border-[#D4D4CF] bg-[#F7F7F5] text-[#141619]'
                  }`}
                >
                  {t.checkout.methodDelivery}
                </button>
                <button
                  type="button"
                  onClick={() => setDeliveryMethod('PICKUP')}
                  className={`p-3.5 text-left text-sm border transition-colors ${
                    deliveryMethod === 'PICKUP'
                      ? 'border-[#141619] bg-[#141619] text-white'
                      : 'border-[#D4D4CF] bg-[#F7F7F5] text-[#141619]'
                  }`}
                >
                  {t.checkout.methodPickup}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="order-name" className="block text-xs font-medium text-[#52565E] mb-1">
                  {t.checkout.customerName} *
                </label>
                <input
                  id="order-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D4D4CF] focus:border-[#141619] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="order-phone" className="block text-xs font-medium text-[#52565E] mb-1">
                  {t.checkout.customerPhone} *
                </label>
                <input
                  id="order-phone"
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+998 90 123 45 67"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D4D4CF] font-mono focus:border-[#141619] focus:outline-none"
                />
              </div>
            </div>

            {deliveryMethod === 'DELIVERY' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="order-region"
                      className="block text-xs font-medium text-[#52565E] mb-1"
                    >
                      {t.checkout.region} *
                    </label>
                    <input
                      id="order-region"
                      type="text"
                      required
                      value={region}
                      onChange={(e) => setRegion(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D4D4CF] focus:border-[#141619] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="order-city"
                      className="block text-xs font-medium text-[#52565E] mb-1"
                    >
                      {t.checkout.city} *
                    </label>
                    <input
                      id="order-city"
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D4D4CF] focus:border-[#141619] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="order-address"
                    className="block text-xs font-medium text-[#52565E] mb-1"
                  >
                    {t.checkout.address} *
                  </label>
                  <input
                    id="order-address"
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D4D4CF] focus:border-[#141619] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="order-comment" className="block text-xs font-medium text-[#52565E] mb-1">
                {t.checkout.comment}
              </label>
              <textarea
                id="order-comment"
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D4D4CF] focus:border-[#141619] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-6 text-sm font-medium bg-[#141619] text-white hover:bg-[#2A2D33] disabled:bg-[#80868E] transition-colors"
            >
              {submitting ? t.checkout.submitting : t.checkout.submitOrder}
            </button>
          </form>

          {/* Order Summary */}
          <div className="lg:col-span-5 bg-white border border-[#E2E2DE] p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#141619]">{t.checkout.orderSummary}</h2>
            <ul className="divide-y divide-[#ECECE8]">
              {cart.map((item) => (
                <li key={item.productId} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-[#141619] truncate">{item.name}</div>
                    <div className="text-xs font-mono tabular-nums text-[#5B6068]">
                      {formatUzs(item.priceUzs)}
                    </div>
                  </div>
                  <div className="inline-flex items-center border border-[#D4D4CF]">
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.productId, item.quantity - 1)}
                      aria-label={`Decrease ${item.name}`}
                      className="w-7 h-7 flex items-center justify-center hover:bg-[#F2F2EE]"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-7 text-center font-mono tabular-nums text-xs">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.productId, item.quantity + 1)}
                      aria-label={`Increase ${item.name}`}
                      className="w-7 h-7 flex items-center justify-center hover:bg-[#F2F2EE]"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.productId)}
                    aria-label={`Remove ${item.name}`}
                    className="p-1.5 text-[#5B6068] hover:text-[#9B2226]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>

            <div className="pt-4 border-t border-[#E2E2DE] space-y-2">
              <div className="flex justify-between text-base font-bold text-[#141619]">
                <span>{t.checkout.total}</span>
                <span className="font-mono tabular-nums">{formatUzs(cartSubtotalUzs)}</span>
              </div>
              <p className="text-xs text-[#5B6068]">{t.common.deliveryFeeByManager}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
