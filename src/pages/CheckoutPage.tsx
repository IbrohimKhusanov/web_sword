import React, { useState } from 'react';
import { CheckCircle2, Minus, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { createOrderSchema, formatPhoneForInput, formatUzs } from '../shared/validation';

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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [successOrder, setSuccessOrder] = useState<OrderSuccessData | null>(null);

  const validationMessages: Record<string, string> = {
    customerName: t.checkout.nameInvalid,
    customerPhone: t.checkout.phoneInvalid,
    region: t.checkout.regionRequired,
    city: t.checkout.cityRequired,
    address: t.checkout.addressRequired,
  };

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
      const nextFields: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!nextFields[key]) nextFields[key] = validationMessages[key] ?? t.checkout.fieldInvalid;
      }
      setFieldErrors(nextFields);
      setErrorMsg(t.checkout.validationError);
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setFieldErrors({});
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const body = await res.json();
      if (!res.ok) {
        setErrorMsg(body?.error || t.checkout.submitError);
        return;
      }
      setSuccessOrder(body as OrderSuccessData);
      clearCart();
    } catch {
      setErrorMsg(t.checkout.networkError);
    } finally {
      setSubmitting(false);
    }
  };

  if (successOrder) {
    return (
      <div className="bg-[#F3F1EC] py-12 sm:py-16">
        <div className="mx-auto max-w-[760px] px-4 sm:px-6">
          <div className="space-y-6 rounded-[22px] border border-[#DFDBD2] bg-white p-6 shadow-[var(--sword-shadow-card)] sm:p-10" role="status">
            <div className="flex items-start gap-3.5">
              <CheckCircle2 className="w-6 h-6 text-[#245C43] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <h1 className="text-2xl font-bold text-[#111214]">{t.checkout.successTitle}</h1>
                <div className="text-sm text-[#52565D]">
                  {t.checkout.orderNumberLabel}:{' '}
                  <span className="font-mono font-semibold text-[#111214]">
                    {successOrder.orderNumber}
                  </span>
                </div>
              </div>
            </div>

            <div className="border-y border-[#ECE9E1] py-4 space-y-2.5 text-sm">
              {successOrder.items.map((item, idx) => (
                <div key={idx} className="flex justify-between gap-4">
                  <span className="text-[#111214]">
                    {item.productNameSnapshot} × {item.quantity}
                  </span>
                  <span className="font-mono tabular-nums text-[#111214]">
                    {formatUzs(item.lineTotalUzs)}
                  </span>
                </div>
              ))}
              <div className="pt-3 border-t border-[#ECE9E1] flex justify-between font-bold text-[#111214]">
                <span>{t.checkout.total}</span>
                <span className="font-mono tabular-nums">{formatUzs(successOrder.totalUzs)}</span>
              </div>
            </div>

            <p className="text-sm text-[#52565D] leading-relaxed">{t.checkout.nextSteps}</p>
            <p className="text-xs text-[#52565D]">
              {successOrder.telegramStatus === 'SENT'
                ? t.checkout.telegramNoteSent
                : t.checkout.telegramNotePending}
            </p>

            <button
              type="button"
              onClick={() => navigate(localePath('/catalog'))}
              className="sword-button-primary"
            >
              {t.common.backToCatalog}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F3F1EC]">
      <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-10 sm:px-6 sm:py-12">
        <div className="border-b border-[#DCD8CF] pb-5 space-y-1.5">
          <div className="sword-kicker text-[#52565D]">{t.cart.title}</div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111214]">
            {t.checkout.title}
          </h1>
          <p className="text-sm text-[#52565D]">{t.checkout.subtitle}</p>
        </div>

        {cart.length === 0 ? (
          <div className="space-y-4 rounded-[22px] border border-[#DFDBD2] bg-white p-8 text-center shadow-[var(--sword-shadow-card)] sm:p-12">
            <p className="text-sm text-[#52565D]">{t.cart.empty}</p>
            <button
              type="button"
              onClick={() => navigate(localePath('/catalog'))}
              className="sword-button-primary"
            >
              {t.cart.continueShopping}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
            <form
              onSubmit={handleSubmit}
              className="space-y-6 rounded-[22px] border border-[#DFDBD2] bg-white p-6 shadow-[var(--sword-shadow-card)] sm:p-8 lg:col-span-7"
            >
              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#8F2428]/40 bg-[#8F2428]/5 p-4 text-sm text-[#8F2428]"
                >
                  {errorMsg}
                </div>
              )}

              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#111214]">
                  {t.checkout.deliveryMethod}
                </span>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('DELIVERY')}
                    aria-pressed={deliveryMethod === 'DELIVERY'}
                    className={`min-h-14 rounded-xl border p-4 text-left text-sm font-semibold transition-colors ${
                      deliveryMethod === 'DELIVERY'
                        ? 'border-[#A98956] bg-[#A98956] text-[#08090A]'
                        : 'border-[#D4CFC4] bg-[#F8F7F4] text-[#111214] hover:border-[#A98956]'
                    }`}
                  >
                    {t.checkout.methodDelivery}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('PICKUP')}
                    aria-pressed={deliveryMethod === 'PICKUP'}
                    className={`min-h-14 rounded-xl border p-4 text-left text-sm font-semibold transition-colors ${
                      deliveryMethod === 'PICKUP'
                        ? 'border-[#A98956] bg-[#A98956] text-[#08090A]'
                        : 'border-[#D4CFC4] bg-[#F8F7F4] text-[#111214] hover:border-[#A98956]'
                    }`}
                  >
                    {t.checkout.methodPickup}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="order-name" className="block text-xs font-semibold text-[#111214] mb-1.5">
                    {t.checkout.customerName} *
                  </label>
                  <input
                    id="order-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, customerName: '' }));
                    }}
                    aria-invalid={Boolean(fieldErrors.customerName)}
                    aria-describedby={fieldErrors.customerName ? 'order-name-error' : undefined}
                    className={`sword-field h-12 w-full px-3.5 text-sm ${
                      fieldErrors.customerName ? 'border-[#8F2428]' : 'border-[#D4CFC4]'
                    }`}
                  />
                  {fieldErrors.customerName && (
                    <p id="order-name-error" className="mt-1 text-xs text-[#8F2428]">{fieldErrors.customerName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="order-phone" className="block text-xs font-semibold text-[#111214] mb-1.5">
                    {t.checkout.customerPhone} *
                  </label>
                  <input
                    id="order-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => {
                      setCustomerPhone(formatPhoneForInput(e.target.value));
                      setFieldErrors((prev) => ({ ...prev, customerPhone: '' }));
                    }}
                    onFocus={() => {
                      if (!customerPhone) setCustomerPhone('+998');
                    }}
                    placeholder="+998 90 123 45 67"
                    aria-invalid={Boolean(fieldErrors.customerPhone)}
                    aria-describedby={fieldErrors.customerPhone ? 'order-phone-error' : undefined}
                    className={`sword-field h-12 w-full px-3.5 font-mono text-sm ${
                      fieldErrors.customerPhone ? 'border-[#8F2428]' : 'border-[#D4CFC4]'
                    }`}
                  />
                  {fieldErrors.customerPhone && (
                    <p id="order-phone-error" className="mt-1 text-xs text-[#8F2428]">{fieldErrors.customerPhone}</p>
                  )}
                </div>
              </div>

              {deliveryMethod === 'DELIVERY' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="order-region"
                        className="block text-xs font-semibold text-[#111214] mb-1.5"
                      >
                        {t.checkout.region} *
                      </label>
                      <input
                        id="order-region"
                        type="text"
                        required
                        value={region}
                        onChange={(e) => {
                          setRegion(e.target.value);
                          setFieldErrors((prev) => ({ ...prev, region: '' }));
                        }}
                        aria-invalid={Boolean(fieldErrors.region)}
                        aria-describedby={fieldErrors.region ? 'order-region-error' : undefined}
                        className={`sword-field h-12 w-full px-3.5 text-sm ${
                          fieldErrors.region ? 'border-[#8F2428]' : 'border-[#D4CFC4]'
                        }`}
                      />
                      {fieldErrors.region && (
                        <p id="order-region-error" className="mt-1 text-xs text-[#8F2428]">{fieldErrors.region}</p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="order-city"
                        className="block text-xs font-semibold text-[#111214] mb-1.5"
                      >
                        {t.checkout.city} *
                      </label>
                      <input
                        id="order-city"
                        type="text"
                        required
                        value={city}
                        onChange={(e) => {
                          setCity(e.target.value);
                          setFieldErrors((prev) => ({ ...prev, city: '' }));
                        }}
                        aria-invalid={Boolean(fieldErrors.city)}
                        aria-describedby={fieldErrors.city ? 'order-city-error' : undefined}
                        className={`sword-field h-12 w-full px-3.5 text-sm ${
                          fieldErrors.city ? 'border-[#8F2428]' : 'border-[#D4CFC4]'
                        }`}
                      />
                      {fieldErrors.city && (
                        <p id="order-city-error" className="mt-1 text-xs text-[#8F2428]">{fieldErrors.city}</p>
                      )}
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="order-address"
                      className="block text-xs font-semibold text-[#111214] mb-1.5"
                    >
                      {t.checkout.address} *
                    </label>
                    <input
                      id="order-address"
                      type="text"
                      required
                      value={address}
                      onChange={(e) => {
                        setAddress(e.target.value);
                        setFieldErrors((prev) => ({ ...prev, address: '' }));
                      }}
                      aria-invalid={Boolean(fieldErrors.address)}
                      aria-describedby={fieldErrors.address ? 'order-address-error' : undefined}
                      className={`sword-field h-12 w-full px-3.5 text-sm ${
                        fieldErrors.address ? 'border-[#8F2428]' : 'border-[#D4CFC4]'
                      }`}
                    />
                    {fieldErrors.address && (
                      <p id="order-address-error" className="mt-1 text-xs text-[#8F2428]">{fieldErrors.address}</p>
                    )}
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="order-comment" className="block text-xs font-semibold text-[#111214] mb-1.5">
                  {t.checkout.comment}
                </label>
                <textarea
                  id="order-comment"
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="sword-field min-h-28 w-full resize-y p-3.5 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="sword-button-primary w-full"
              >
                {submitting ? t.checkout.submitting : t.checkout.submitOrder}
              </button>
            </form>

            {/* Order Summary */}
            <div className="space-y-5 rounded-[22px] border border-[#DFDBD2] bg-white p-6 shadow-[var(--sword-shadow-card)] sm:p-8 lg:sticky lg:top-24 lg:col-span-5">
              <h2 className="text-lg font-bold text-[#111214]">{t.checkout.orderSummary}</h2>
              <ul className="divide-y divide-[#ECE9E1]">
                {cart.map((item) => (
                  <li key={item.productId} className="py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-[#111214] truncate">{item.name}</div>
                      <div className="text-xs font-mono tabular-nums text-[#52565D] mt-0.5">
                        {formatUzs(item.priceUzs)}
                      </div>
                    </div>
                    <div className="inline-flex items-center rounded-full border border-[#D4CFC4] bg-[#F3F1EC] p-0.5">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.productId, item.quantity - 1)}
                        aria-label={`${t.product.decreaseQuantity}: ${item.name}`}
                        className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-[#E5E1D7]"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-8 text-center font-mono tabular-nums text-xs">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.productId, item.quantity + 1)}
                        aria-label={`${t.product.increaseQuantity}: ${item.name}`}
                        className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-[#E5E1D7]"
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
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>

              <div className="pt-4 border-t border-[#DCD8CF] space-y-2">
                <div className="flex justify-between text-base font-bold text-[#111214]">
                  <span>{t.checkout.total}</span>
                  <span className="font-mono tabular-nums">{formatUzs(cartSubtotalUzs)}</span>
                </div>
                <p className="text-xs text-[#52565D]">{t.common.deliveryFeeByManager}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

