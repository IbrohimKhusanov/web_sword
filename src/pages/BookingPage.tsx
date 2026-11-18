import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getTashkentNowParts } from '../shared/scheduling';
import { createBookingSchema, formatUzs } from '../shared/validation';
import type { AvailableSlot } from '../types/store';

interface BookingSuccessData {
  bookingNumber: string;
  serviceName: string;
  dateLocal: string;
  startTimeLocal: string;
  endTimeLocal: string;
  timezone: string;
  telegramStatus: string;
}

export function BookingPage() {
  const { t, locale, bootstrap, bookingPrefill, setBookingPrefill, navigate, localePath } = useStore();

  const services = bootstrap?.services ?? [];
  const todayTashkent = useMemo(() => getTashkentNowParts().dateLocal, []);

  const initialServiceSlug =
    new URLSearchParams(window.location.search).get('service') ?? bookingPrefill.serviceSlug ?? '';

  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null);
  const [dateLocal, setDateLocal] = useState<string>(todayTashkent);
  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState<boolean>(false);
  const [selectedTime, setSelectedTime] = useState<string>('');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [toolModel, setToolModel] = useState(bookingPrefill.toolModel ?? '');
  const [problemDescription, setProblemDescription] = useState(
    bookingPrefill.problemDescription ?? ''
  );

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successBooking, setSuccessBooking] = useState<BookingSuccessData | null>(null);

  // Sync default selected service when services load
  useEffect(() => {
    if (services.length === 0) return;
    if (selectedServiceId && services.some((s) => s.id === selectedServiceId)) return;
    const matched = services.find((s) => s.slug === initialServiceSlug);
    setSelectedServiceId(matched ? matched.id : services[0].id);
  }, [services, selectedServiceId, initialServiceSlug]);

  // Fetch free slots whenever serviceId or dateLocal changes
  const reloadSlots = async (srvId: number, date: string) => {
    setSlotsLoading(true);
    setSelectedTime('');
    try {
      const res = await fetch(`/api/public/slots?serviceId=${srvId}&date=${encodeURIComponent(date)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = (await res.json()) as { slots: AvailableSlot[] };
      setSlots(body.slots);
    } catch {
      setSlots([]);
    } finally {
      setSlotsLoading(false);
    }
  };

  useEffect(() => {
    if (!selectedServiceId || !dateLocal) return;
    void reloadSlots(selectedServiceId, dateLocal);
  }, [selectedServiceId, dateLocal]);

  const activeService = services.find((s) => s.id === selectedServiceId) ?? null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedServiceId || submitting) return;

    const payload = {
      locale,
      serviceId: selectedServiceId,
      dateLocal,
      startTimeLocal: selectedTime,
      customerName,
      customerPhone,
      toolModel,
      problemDescription,
    };

    const parsed = createBookingSchema.safeParse(payload);
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || 'Please complete all required fields.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const body = await res.json();
      if (res.status === 409) {
        setErrorMsg(t.booking.slotConflictError);
        await reloadSlots(selectedServiceId, dateLocal);
        return;
      }
      if (!res.ok) {
        setErrorMsg(body?.error || 'Failed to create booking.');
        return;
      }
      setSuccessBooking(body as BookingSuccessData);
      setBookingPrefill({});
    } catch {
      setErrorMsg('Network error while creating booking.');
    } finally {
      setSubmitting(false);
    }
  };

  if (successBooking) {
    return (
      <div className="max-w-[720px] mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#E2E2DE] p-8 space-y-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-[#2D6A4F] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-[#141619]">{t.booking.successTitle}</h1>
              <div className="text-sm text-[#52565E]">
                {t.booking.bookingNumberLabel}:{' '}
                <span className="font-mono font-semibold text-[#141619]">
                  {successBooking.bookingNumber}
                </span>
              </div>
            </div>
          </div>

          <dl className="border-y border-[#E2E2DE] py-4 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-[#5B6068]">{t.booking.selectService}</dt>
              <dd className="font-medium text-[#141619]">{successBooking.serviceName}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#5B6068]">{t.booking.scheduledFor}</dt>
              <dd className="font-mono tabular-nums font-semibold text-[#141619]">
                {successBooking.dateLocal} · {successBooking.startTimeLocal}–
                {successBooking.endTimeLocal}
              </dd>
            </div>
          </dl>

          <p className="text-xs text-[#5B6068]">
            {successBooking.telegramStatus === 'SENT'
              ? t.checkout.telegramNoteSent
              : t.checkout.telegramNotePending}
          </p>

          <button
            type="button"
            onClick={() => navigate(localePath('/'))}
            className="px-6 py-2.5 text-sm font-medium bg-[#141619] text-white"
          >
            {t.common.backToCatalog}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-[#E2E2DE] pb-5 space-y-1">
        <h1 className="text-3xl font-bold text-[#141619]">{t.booking.title}</h1>
        <p className="text-sm text-[#52565E]">{t.booking.subtitle}</p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-white border border-[#E2E2DE] p-6 sm:p-8 space-y-6">
          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 border border-[#9B2226]/40 bg-[#9B2226]/5 text-sm text-[#9B2226]"
            >
              {errorMsg}
            </div>
          )}

          {/* Service selection */}
          <div className="space-y-2">
            <label htmlFor="booking-service" className="block text-xs font-semibold text-[#141619]">
              {t.booking.selectService}
            </label>
            <select
              id="booking-service"
              value={selectedServiceId ?? ''}
              onChange={(e) => setSelectedServiceId(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D4D4CF]"
            >
              {services.map((srv) => (
                <option key={srv.id} value={srv.id}>
                  {srv.name} ({srv.durationMinutes} {t.common.minutesShort})
                </option>
              ))}
            </select>
          </div>

          {/* Date picker */}
          <div className="space-y-2">
            <label
              htmlFor="booking-date"
              className="flex items-center gap-2 text-xs font-semibold text-[#141619]"
            >
              <Calendar className="w-4 h-4" aria-hidden="true" />
              <span>{t.booking.selectDate}</span>
            </label>
            <input
              id="booking-date"
              type="date"
              min={todayTashkent}
              value={dateLocal}
              onChange={(e) => setDateLocal(e.target.value)}
              className="w-full sm:w-64 px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D4D4CF] font-mono"
            />
          </div>

          {/* Available slots */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#141619]">
              <Clock className="w-4 h-4" aria-hidden="true" />
              <span>{t.booking.selectTime}</span>
            </div>

            {slotsLoading ? (
              <div className="text-sm text-[#5B6068] py-3">{t.common.loading}</div>
            ) : slots.length === 0 ? (
              <div className="p-4 bg-[#F7F7F5] border border-[#E2E2DE] text-sm text-[#52565E]">
                {t.booking.noSlotsForDate}
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {slots.map((slot) => {
                  const selected = selectedTime === slot.startTimeLocal;
                  return (
                    <button
                      key={slot.startTimeLocal}
                      type="button"
                      onClick={() => setSelectedTime(slot.startTimeLocal)}
                      aria-pressed={selected}
                      className={`py-2.5 px-3 text-xs font-mono tabular-nums border transition-colors ${
                        selected
                          ? 'bg-[#141619] text-white border-[#141619]'
                          : 'bg-[#F7F7F5] text-[#141619] border-[#D4D4CF] hover:border-[#141619]'
                      }`}
                    >
                      {slot.startTimeLocal}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Customer fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#ECECE8]">
            <div>
              <label htmlFor="booking-name" className="block text-xs font-medium text-[#52565E] mb-1">
                {t.booking.customerName} *
              </label>
              <input
                id="booking-name"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D4D4CF]"
              />
            </div>

            <div>
              <label
                htmlFor="booking-phone"
                className="block text-xs font-medium text-[#52565E] mb-1"
              >
                {t.booking.customerPhone} *
              </label>
              <input
                id="booking-phone"
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+998 90 123 45 67"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D4D4CF] font-mono"
              />
            </div>
          </div>

          <div>
            <label htmlFor="booking-model" className="block text-xs font-medium text-[#52565E] mb-1">
              {t.booking.toolModel}
            </label>
            <input
              id="booking-model"
              type="text"
              value={toolModel}
              onChange={(e) => setToolModel(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D4D4CF]"
            />
          </div>

          <div>
            <label
              htmlFor="booking-problem"
              className="block text-xs font-medium text-[#52565E] mb-1"
            >
              {t.booking.problemDescription}
            </label>
            <textarea
              id="booking-problem"
              rows={3}
              value={problemDescription}
              onChange={(e) => setProblemDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D4D4CF]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !selectedTime}
            className="w-full py-3.5 px-6 text-sm font-medium bg-[#141619] text-white hover:bg-[#2A2D33] disabled:bg-[#D4D4CF] disabled:text-[#6B6F76] disabled:cursor-not-allowed transition-colors"
          >
            {submitting ? t.booking.submitting : t.booking.submitBooking}
          </button>
        </div>

        {/* Summary panel */}
        <div className="lg:col-span-5 bg-white border border-[#E2E2DE] p-6 space-y-4">
          {activeService ? (
            <>
              <div className="space-y-1">
                {activeService.isDemo && (
                  <div className="text-xs font-mono text-[#9A4A12]">{t.common.demoLabel}</div>
                )}
                <h2 className="text-lg font-bold text-[#141619]">{activeService.name}</h2>
                <p className="text-sm text-[#52565E]">{activeService.shortDescription}</p>
              </div>

              <dl className="divide-y divide-[#ECECE8] border-t border-[#ECECE8] text-sm">
                <div className="py-2.5 flex justify-between">
                  <dt className="text-[#5B6068]">{t.services.duration}</dt>
                  <dd className="font-mono tabular-nums">
                    {activeService.durationMinutes} {t.common.minutesShort}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-[#5B6068]">{t.services.priceLabel}</dt>
                  <dd className="font-mono font-medium">
                    {activeService.priceUzs !== null
                      ? formatUzs(activeService.priceUzs)
                      : activeService.priceNoteMode === 'AFTER_DIAGNOSTICS'
                      ? t.common.priceAfterDiagnostics
                      : t.common.priceAfterInspection}
                  </dd>
                </div>
                {selectedTime && (
                  <div className="py-2.5 flex justify-between">
                    <dt className="text-[#5B6068]">{t.booking.scheduledFor}</dt>
                    <dd className="font-mono tabular-nums font-semibold">
                      {dateLocal} {selectedTime}
                    </dd>
                  </div>
                )}
              </dl>
            </>
          ) : (
            <div className="text-sm text-[#5B6068]">{t.common.loading}</div>
          )}
        </div>
      </form>
    </div>
  );
}
