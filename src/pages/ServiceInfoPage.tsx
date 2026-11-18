import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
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

  const heroImage =
    mode === 'SHARPENING'
      ? '/assets/aistudio/photo_2026-04-19_10-55-37_0fbeed46.jpg'
      : '/assets/aistudio/photo_2026-04-19_10-56-06_0f105e18.jpg';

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
    <div className="bg-[#F3F1EC]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch bg-[#111214] text-[#F3F1EC] border border-[#25282E] rounded-[6px] overflow-hidden">
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center space-y-6">
            <div className="flex flex-wrap items-center gap-2 sword-kicker text-[#A8ADB3]">
              <span>{t.home.servicesKicker}</span>
              {service?.isDemo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#A98956]">{t.common.demoLabel}</span>
                </>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
              {title}
            </h1>

            <p className="text-sm sm:text-base text-[#A8ADB3] leading-relaxed">
              {service?.description || service?.shortDescription || t.common.noDataConfigured}
            </p>

            <dl className="divide-y divide-[#25282E] border-y border-[#25282E] text-sm">
              <div className="py-3.5 flex justify-between gap-4">
                <dt className="text-[#A8ADB3]">{t.services.priceLabel}</dt>
                <dd className="font-mono font-semibold text-[#A98956]">{priceDisplay}</dd>
              </div>
              {service && (
                <div className="py-3.5 flex justify-between gap-4">
                  <dt className="text-[#A8ADB3]">{t.services.duration}</dt>
                  <dd className="font-mono tabular-nums text-white">
                    {service.durationMinutes} {t.common.minutesShort}
                  </dd>
                </div>
              )}
              {service?.supportedTools && (
                <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-2">
                  <dt className="text-[#A8ADB3] shrink-0">{t.services.supportedTools}</dt>
                  <dd className="text-[#F3F1EC] sm:text-right">{service.supportedTools}</dd>
                </div>
              )}
              {service?.turnaroundNote && (
                <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-2">
                  <dt className="text-[#A8ADB3] shrink-0">{t.services.turnaround}</dt>
                  <dd className="text-[#F3F1EC] sm:text-right">{service.turnaroundNote}</dd>
                </div>
              )}
            </dl>

            {mode === 'SHARPENING' && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => handleProceedToBooking()}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold bg-[#F3F1EC] text-[#111214] hover:bg-white rounded-[4px] transition-colors"
                >
                  <span>{t.services.bookNow}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 min-h-[280px] bg-[#181A1E]">
            <MediaImage
              src={heroImage}
              alt={title}
              loading="eager"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* 3-Step Workflow Strip */}
        <div className="bg-white border border-[#DFDBD2] rounded-[6px] p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-0 md:divide-x md:divide-[#E6E2D9]">
          {[
            { step: '01', label: t.home.serviceStep1 },
            { step: '02', label: t.home.serviceStep2 },
            { step: '03', label: t.home.serviceStep3 },
          ].map((item, idx) => (
            <div
              key={item.step}
              className={`flex items-center justify-between gap-4 ${idx > 0 ? 'md:pl-8' : ''} ${
                idx < 2 ? 'md:pr-8' : ''
              }`}
            >
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs text-[#8E6F3E] font-medium">{item.step}</span>
                <span className="text-sm sm:text-base font-semibold text-[#111214]">
                  {item.label}
                </span>
              </div>
              {idx < 2 && (
                <ArrowRight className="hidden md:block w-4 h-4 text-[#A8ADB3]" aria-hidden="true" />
              )}
            </div>
          ))}
        </div>

        {mode === 'REPAIR' && (
          <form
            onSubmit={handleProceedToBooking}
            className="bg-white border border-[#DFDBD2] rounded-[6px] p-6 sm:p-8 max-w-2xl space-y-5"
          >
            <div className="space-y-1.5">
              <h2 className="text-xl font-bold text-[#111214]">{t.services.repairPreFormTitle}</h2>
              <p className="text-sm text-[#52565D]">{t.services.repairPreFormSubtitle}</p>
            </div>
            <div>
              <label htmlFor="repair-model" className="block text-xs font-semibold text-[#111214] mb-1.5">
                {t.booking.toolModel}
              </label>
              <input
                id="repair-model"
                type="text"
                value={toolModel}
                onChange={(e) => setToolModel(e.target.value)}
                placeholder="Wahl / Moser / BaByliss / JRL..."
                className="w-full h-11 px-3.5 text-sm bg-[#F3F1EC] text-[#111214] border border-[#D4CFC4] rounded-[4px] focus:border-[#111214] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="repair-problem"
                className="block text-xs font-semibold text-[#111214] mb-1.5"
              >
                {t.booking.problemDescription}
              </label>
              <textarea
                id="repair-problem"
                rows={3}
                value={problemDescription}
                onChange={(e) => setProblemDescription(e.target.value)}
                className="w-full p-3.5 text-sm bg-[#F3F1EC] text-[#111214] border border-[#D4CFC4] rounded-[4px] focus:border-[#111214] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold bg-[#111214] text-[#F3F1EC] hover:bg-[#23262B] rounded-[4px] transition-colors"
            >
              <span>{t.services.bookNow}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
