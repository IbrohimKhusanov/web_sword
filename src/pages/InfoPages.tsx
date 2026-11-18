import { ExternalLink } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { pickLocalizedField } from '../shared/i18n';

export function DeliveryPage() {
  const { t, locale, bootstrap } = useStore();
  const s = bootstrap?.settings;

  const deliveryInfo = s
    ? pickLocalizedField(locale, {
        uz: s.deliveryInfoUz,
        ru: s.deliveryInfoRu,
        en: s.deliveryInfoEn,
      })
    : '';
  const paymentInfo = s
    ? pickLocalizedField(locale, {
        uz: s.paymentInfoUz,
        ru: s.paymentInfoRu,
        en: s.paymentInfoEn,
      })
    : '';

  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <h1 className="text-3xl font-bold text-[#141619] border-b border-[#E2E2DE] pb-5">
        {t.pages.deliveryTitle}
      </h1>

      <section className="bg-white border border-[#E2E2DE] p-6 sm:p-8 space-y-3">
        <h2 className="text-lg font-bold text-[#141619]">{t.checkout.methodDelivery}</h2>
        <p className="text-sm text-[#52565E] leading-relaxed whitespace-pre-line">
          {deliveryInfo || `${t.common.deliveryFeeByManager}. ${t.common.noDataConfigured}`}
        </p>
      </section>

      <section className="bg-white border border-[#E2E2DE] p-6 sm:p-8 space-y-3">
        <h2 className="text-lg font-bold text-[#141619]">{t.pages.paymentTitle}</h2>
        <p className="text-sm text-[#52565E] leading-relaxed whitespace-pre-line">
          {paymentInfo || `${t.checkout.subtitle} ${t.common.noDataConfigured}`}
        </p>
      </section>
    </div>
  );
}

export function AboutPage() {
  const { t, locale, bootstrap } = useStore();
  const s = bootstrap?.settings;
  const aboutText = s
    ? pickLocalizedField(locale, {
        uz: s.aboutBrandUz,
        ru: s.aboutBrandRu,
        en: s.aboutBrandEn,
      })
    : '';

  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <h1 className="text-3xl font-bold text-[#141619] border-b border-[#E2E2DE] pb-5">
        {t.pages.aboutTitle}
      </h1>
      <div className="bg-white border border-[#E2E2DE] p-6 sm:p-8">
        <p className="text-sm text-[#52565E] leading-relaxed whitespace-pre-line">
          {aboutText || t.common.noDataConfigured}
        </p>
      </div>
    </div>
  );
}

export function ContactsPage() {
  const { t, locale, bootstrap } = useStore();
  const s = bootstrap?.settings;

  const address = s
    ? pickLocalizedField(locale, { uz: s.addressUz, ru: s.addressRu, en: s.addressEn })
    : '';
  const hours = s
    ? pickLocalizedField(locale, {
        uz: s.workingHoursUz,
        ru: s.workingHoursRu,
        en: s.workingHoursEn,
      })
    : '';

  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <h1 className="text-3xl font-bold text-[#141619] border-b border-[#E2E2DE] pb-5">
        {t.pages.contactsTitle}
      </h1>

      <div className="bg-white border border-[#E2E2DE] p-6 sm:p-8 space-y-6">
        <dl className="divide-y divide-[#ECECE8] text-sm">
          <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-2">
            <dt className="text-[#5B6068]">{t.pages.addressLabel}</dt>
            <dd className="font-medium text-[#141619] sm:text-right">
              {address || t.common.noDataConfigured}
            </dd>
          </div>
          <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-2">
            <dt className="text-[#5B6068]">{t.pages.phoneLabel}</dt>
            <dd className="font-mono tabular-nums font-medium text-[#141619]">
              {s?.phone || t.common.noDataConfigured}
            </dd>
          </div>
          <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-2">
            <dt className="text-[#5B6068]">{t.pages.telegramLabel}</dt>
            <dd className="font-mono font-medium text-[#141619]">
              {s?.telegramHandle || t.common.noDataConfigured}
            </dd>
          </div>
          <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-2">
            <dt className="text-[#5B6068]">{t.pages.workingHoursLabel}</dt>
            <dd className="text-[#141619] sm:text-right">{hours || t.common.noDataConfigured}</dd>
          </div>
        </dl>

        {s?.mapUrl && (
          <div>
            <a
              href={s.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-[#141619] text-white hover:bg-[#2A2D33]"
            >
              <span>{t.pages.mapLinkLabel}</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

export function PrivacyPage() {
  const { t, locale, bootstrap } = useStore();
  const s = bootstrap?.settings;
  const text = s
    ? pickLocalizedField(locale, {
        uz: s.privacyPolicyUz,
        ru: s.privacyPolicyRu,
        en: s.privacyPolicyEn,
      })
    : '';

  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <h1 className="text-3xl font-bold text-[#141619] border-b border-[#E2E2DE] pb-5">
        {t.pages.privacyTitle}
      </h1>
      <div className="bg-white border border-[#E2E2DE] p-6 sm:p-8">
        <p className="text-sm text-[#52565E] leading-relaxed whitespace-pre-line">
          {text || t.common.noDataConfigured}
        </p>
      </div>
    </div>
  );
}
