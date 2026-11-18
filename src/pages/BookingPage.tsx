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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [successBooking, setSuccessBooking] = useState<BookingSuccessData | null>(null);

  useEffect(() => {
    if (services.length === 0) return;
    if (selectedServiceId && services.some((s) => s.id === selectedServiceId)) return;
    const matched = services.find((s) => s.slug === initialServiceSlug);
    setSelectedServiceId(matched ? matched.id : services[0].id);
  }, [services, selectedServiceId, initialServiceSlug]);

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
      const nextFields: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!nextFields[key]) nextFields[key] = issue.message;
      }
      setFieldErrors(nextFields);
      setErrorMsg(parsed.error.issues[0]?.message || 'Please complete all required fields.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setFieldErrors({});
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
      <div className="bg-[#F3F1EC] py-12 sm:py-16">
        <div className="max-w-[720px] mx-auto px-4 sm:px-6">
          <div className="bg-white border border-[#DFDBD2] rounded-[6px] p-6 sm:p-10 space-y-6">
            <div className="flex items-start gap-3.5">
              <CheckCircle2 className="w-6 h-6 text-[#245C43] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <h1 className="text-2xl font-bold text-[#111214]">{t.booking.successTitle}</h1>
                <div className="text-sm text-[#52565D]">
                  {t.booking.bookingNumberLabel}:{' '}
                  <span className="font-mono font-semibold text-[#111214]">
                    {successBooking.bookingNumber}
                  </span>
                </div>
              </div>
            </div>

            <dl className="border-y border-[#ECE9E1] py-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-[#52565D]">{t.booking.selectService}</dt>
                <dd className="font-semibold text-[#111214] text-right">{successBooking.serviceName}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#52565D]">{t.booking.scheduledFor}</dt>
                <dd className="font-mono tabular-nums font-semibold text-[#111214]">
                  {successBooking.dateLocal} · {successBooking.startTimeLocal}–
                  {successBooking.endTimeLocal}
                </dd>
              </div>
            </dl>

            <p className="text-xs text-[#52565D] leading-relaxed">
              {successBooking.telegramStatus === 'SENT'
                ? t.checkout.telegramNoteSent
                : t.checkout.telegramNotePending}
            </p>

            <button
              type="button"
              onClick={() => navigate(localePath('/'))}
              className="px-6 py-3 text-xs font-semibold bg-[#111214] text-[#F3F1EC] hover:bg-[#23262B] rounded-[4px] transition-colors"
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
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-8">
        <div className="border-b border-[#DCD8CF] pb-5 space-y-1.5">
          <div className="sword-kicker text-[#52565D]">{t.home.servicesKicker}</div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111214]">
            {t.booking.title}
          </h1>
          <p className="text-sm text-[#52565D]">{t.booking.subtitle}</p>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-white border border-[#DFDBD2] rounded-[6px] p-6 sm:p-8 space-y-6">
            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 border border-[#8F2428]/40 bg-[#8F2428]/5 rounded-[4px] text-sm text-[#8F2428]"
              >
                {errorMsg}
              </div>
            )}

            {/* Service selection */}
            <div className="space-y-1.5">
              <label htmlFor="booking-service" className="block text-xs font-semibold text-[#111214]">
                {t.booking.selectService}
              </label>
              <select
                id="booking-service"
                value={selectedServiceId ?? ''}
                onChange={(e) => setSelectedServiceId(Number(e.target.value))}
                className="w-full h-11 px-3.5 text-sm bg-[#F3F1EC] text-[#111214] border border-[#D4CFC4] rounded-[4px] focus:border-[#111214] focus:outline-none"
              >
                {services.map((srv) => (
                  <option key={srv.id} value={srv.id}>
                    {srv.name} ({srv.durationMinutes} {t.common.minutesShort})
                  </option>
                ))}
              </select>
            </div>

            {/* Date picker */}
            <div className="space-y-1.5">
              <label
                htmlFor="booking-date"
                className="flex items-center gap-2 text-xs font-semibold text-[#111214]"
              >
                <Calendar className="w-4 h-4 text-[#8E6F3E]" aria-hidden="true" />
                <span>{t.booking.selectDate}</span>
              </label>
              <input
                id="booking-date"
                type="date"
                min={todayTashkent}
                value={dateLocal}
                onChange={(e) => setDateLocal(e.target.value)}
                className="w-full sm:w-64 h-11 px-3.5 text-sm bg-[#F3F1EC] text-[#111214] border border-[#D4CFC4] rounded-[4px] font-mono focus:border-[#111214] focus:outline-none"
              />
            </div>

            {/* Available slots */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#111214]">
                <Clock className="w-4 h-4 text-[#8E6F3E]" aria-hidden="true" />
                <span>{t.booking.selectTime}</span>
              </div>

              {slotsLoading ? (
                <div className="text-sm text-[#52565D] py-3">{t.common.loading}</div>
              ) : slots.length === 0 ? (
                <div className="p-4 bg-[#F3F1EC] border border-[#DCD8CF] rounded-[4px] text-sm text-[#52565D]">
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
                        onClick={() => {
                          setSelectedTime(slot.startTimeLocal);
                          setFieldErrors((prev) => ({ ...prev, startTimeLocal: '' }));
                        }}
                        aria-pressed={selected}
                        className={`h-11 px-3 text-xs font-mono tabular-nums font-semibold border rounded-[4px] transition-colors ${
                          selected
                            ? 'bg-[#111214] text-white border-[#111214] ring-2 ring-[#A98956]'
                            : 'bg-[#F3F1EC] text-[#111214] border-[#D4CFC4] hover:border-[#111214] hover:bg-white'
                        }`}
                      >
                        {slot.startTimeLocal}
                      </button>
                    );
                  })}
                </div>
              )}
              {fieldErrors.startTimeLocal && (
                <p className="text-xs text-[#8F2428]">{fieldErrors.startTimeLocal}</p>
              )}
            </div>

            {/* Customer fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#ECE9E1]">
              <div>
                <label htmlFor="booking-name" className="block text-xs font-semibold text-[#111214] mb-1.5">
                  {t.booking.customerName} *
                </label>
                <input
                  id="booking-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, customerName: '' }));
                  }}
                  aria-invalid={Boolean(fieldErrors.customerName)}
                  className={`w-full h-11 px-3.5 text-sm bg-[#F3F1EC] text-[#111214] border rounded-[4px] focus:border-[#111214] focus:outline-none ${
                    fieldErrors.customerName ? 'border-[#8F2428]' : 'border-[#D4CFC4]'
                  }`}
                />
                {fieldErrors.customerName && (
                  <p className="text-xs text-[#8F2428] mt-1">{fieldErrors.customerName}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="booking-phone"
                  className="block text-xs font-semibold text-[#111214] mb-1.5"
                >
                  {t.booking.customerPhone} *
                </label>
                <input
                  id="booking-phone"
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => {
                    setCustomerPhone(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, customerPhone: '' }));
                  }}
                  placeholder="+998 90 123 45 67"
                  aria-invalid={Boolean(fieldErrors.customerPhone)}
                  className={`w-full h-11 px-3.5 text-sm bg-[#F3F1EC] text-[#111214] border rounded-[4px] font-mono focus:border-[#111214] focus:outline-none ${
                    fieldErrors.customerPhone ? 'border-[#8F2428]' : 'border-[#D4CFC4]'
                  }`}
                />
                {fieldErrors.customerPhone && (
                  <p className="text-xs text-[#8F2428] mt-1">{fieldErrors.customerPhone}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="booking-model" className="block text-xs font-semibold text-[#111214] mb-1.5">
                {t.booking.toolModel}
              </label>
              <input
                id="booking-model"
                type="text"
                value={toolModel}
                onChange={(e) => setToolModel(e.target.value)}
                className="w-full h-11 px-3.5 text-sm bg-[#F3F1EC] text-[#111214] border border-[#D4CFC4] rounded-[4px] focus:border-[#111214] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="booking-problem"
                className="block text-xs font-semibold text-[#111214] mb-1.5"
              >
                {t.booking.problemDescription}
              </label>
              <textarea
                id="booking-problem"
                rows={3}
                value={problemDescription}
                onChange={(e) => setProblemDescription(e.target.value)}
                className="w-full p-3.5 text-sm bg-[#F3F1EC] text-[#111214] border border-[#D4CFC4] rounded-[4px] focus:border-[#111214] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !selectedTime}
              className="w-full h-12 px-6 text-sm font-semibold bg-[#111214] text-[#F3F1EC] hover:bg-[#23262B] disabled:bg-[#DFDBD2] disabled:text-[#6B6F76] disabled:cursor-not-allowed rounded-[4px] transition-colors"
            >
              {submitting ? t.booking.submitting : t.booking.submitBooking}
            </button>
          </div>

          {/* Summary panel */}
          <div className="lg:col-span-5 bg-[#111214] text-[#F3F1EC] border border-[#25282E] rounded-[6px] p-6 sm:p-8 space-y-5 lg:sticky lg:top-24">
            {activeService ? (
              <>
                <div className="space-y-2">
                  {activeService.isDemo && (
                    <div className="sword-kicker text-[#A98956]">{t.common.demoLabel}</div>
                  )}
                  <h2 className="text-xl font-bold text-white">{activeService.name}</h2>
                  <p className="text-sm text-[#A8ADB3] leading-relaxed">
                    {activeService.shortDescription}
                  </p>
                </div>

                <dl className="divide-y divide-[#25282E] border-t border-[#25282E] text-sm">
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-[#A8ADB3]">{t.services.duration}</dt>
                    <dd className="font-mono tabular-nums text-white">
                      {activeService.durationMinutes} {t.common.minutesShort}
                    </dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-[#A8ADB3]">{t.services.priceLabel}</dt>
                    <dd className="font-mono font-semibold text-[#A98956]">
                      {activeService.priceUzs !== null
                        ? formatUzs(activeService.priceUzs)
                        : activeService.priceNoteMode === 'AFTER_DIAGNOSTICS'
                        ? t.common.priceAfterDiagnostics
                        : t.common.priceAfterInspection}
                    </dd>
                  </div>
                  {selectedTime && (
                    <div className="py-3 flex justify-between gap-4">
                      <dt className="text-[#A8ADB3]">{t.booking.scheduledFor}</dt>
                      <dd className="font-mono tabular-nums font-semibold text-white">
                        {dateLocal} · {selectedTime}
                      </dd>
                    </div>
                  )}
                </dl>
              </>
            ) : (
              <div className="text-sm text-[#A8ADB3]">{t.common.loading}</div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
