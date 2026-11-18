import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { formatUzs } from '../shared/validation';
import { MediaImage } from '../components/MediaImage';

export function ServiceInfoPage({ mode }: { mode: 'SHARPENING' | 'REPAIR' }) {
  const { t, bootstrap, navigate, localePath, setBookingPrefill } = useStore();
  const [toolModel, setToolModel] = useState('');
  const [problemDescription, setProblemDescription] = useState('');

  const services = bootstrap?.services ?? [];
  const service =
    services.find((s) => s.serviceType === mode) ??
    services[0] ??
    null;

  const title =
    service?.name ||
    (mode === 'SHARPENING' ? t.services.sharpeningTitle : t.services.repairTitle);

  const priceDisplay =
    service && service.priceUzs !== null
      ? formatUzs(service.priceUzs)
      : mode === 'REPAIR' || service?.priceNoteMode === 'AFTER_DIAGNOSTICS'
      ? t.common.priceAfterDiagnostics
      : t.common.priceAfterInspection;

  const handleProceedToBooking = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setBookingPrefill({
      serviceSlug: service?.slug,
      toolModel: toolModel.trim(),
      problemDescription: problemDescription.trim(),
    });
    const query = service ? `?service=${encodeURIComponent(service.slug)}` : '';
    navigate(`${localePath('/booking')}${query}`);
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch bg-white border border-[#E2E2DE] p-6 sm:p-10">
        <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
          {service?.isDemo && (
            <div className="text-xs font-mono font-medium text-[#9A4A12]">
              {t.common.demoLabel}
            </div>
          )}
          <h1 className="text-3xl font-bold text-[#141619]">{title}</h1>
          <p className="text-sm text-[#52565E] leading-relaxed">
            {service?.description || service?.shortDescription || t.common.noDataConfigured}
          </p>

          <dl className="divide-y divide-[#ECECE8] border-y border-[#ECECE8] text-sm">
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#5B6068]">{t.services.priceLabel}</dt>
              <dd className="font-mono font-semibold text-[#141619]">{priceDisplay}</dd>
            </div>
            {service && (
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#5B6068]">{t.services.duration}</dt>
                <dd className="font-mono tabular-nums text-[#141619]">
                  {service.durationMinutes} {t.common.minutesShort}
                </dd>
              </div>
            )}
            {service?.supportedTools && (
              <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-2">
                <dt className="text-[#5B6068] shrink-0">{t.services.supportedTools}</dt>
                <dd className="text-[#141619] sm:text-right">{service.supportedTools}</dd>
              </div>
            )}
            {service?.turnaroundNote && (
              <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-2">
                <dt className="text-[#5B6068] shrink-0">{t.services.turnaround}</dt>
                <dd className="text-[#141619] sm:text-right">{service.turnaroundNote}</dd>
              </div>
            )}
          </dl>

          {mode === 'SHARPENING' && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => handleProceedToBooking()}
                className="px-6 py-3 text-sm font-medium bg-[#141619] text-white hover:bg-[#2A2D33] transition-colors"
              >
                {t.services.bookNow}
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="h-full min-h-[260px] bg-[#1C1E22] overflow-hidden">
            <MediaImage
              src="/src/assets/images/service_sharpening_craft_1794917777924.jpg"
              alt={title}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {mode === 'REPAIR' && (
        <form
          onSubmit={handleProceedToBooking}
          className="bg-white border border-[#E2E2DE] p-6 sm:p-8 max-w-2xl space-y-5"
        >
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-[#141619]">{t.services.repairPreFormTitle}</h2>
            <p className="text-sm text-[#52565E]">{t.services.repairPreFormSubtitle}</p>
          </div>
          <div>
            <label htmlFor="repair-model" className="block text-xs font-medium text-[#52565E] mb-1">
              {t.booking.toolModel}
            </label>
            <input
              id="repair-model"
              type="text"
              value={toolModel}
              onChange={(e) => setToolModel(e.target.value)}
              placeholder="Wahl / Moser / BaByliss / JRL..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D4D4CF] focus:border-[#141619] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="repair-problem"
              className="block text-xs font-medium text-[#52565E] mb-1"
            >
              {t.booking.problemDescription}
            </label>
            <textarea
              id="repair-problem"
              rows={3}
              value={problemDescription}
              onChange={(e) => setProblemDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] border border-[#D4D4CF] focus:border-[#141619] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 text-sm font-medium bg-[#141619] text-white hover:bg-[#2A2D33] transition-colors"
          >
            {t.services.bookNow}
          </button>
        </form>
      )}
    </div>
  );
}
