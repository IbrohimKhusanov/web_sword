import { ExternalLink } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { pickLocalizedField } from '../shared/i18n';
import { MediaImage } from '../components/MediaImage';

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
    <div className="bg-[#F3F1EC]">
      <div className="sword-site-container max-w-[960px] py-8 sm:py-12 space-y-8 sm:space-y-10">
        <div className="border-b border-[#DCD8CF] pb-5 space-y-1.5">
          <div className="sword-kicker text-[#52565D]">{t.nav.delivery}</div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111214]">
            {t.pages.deliveryTitle}
          </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="bg-white border border-[#DFDBD2] rounded-2xl p-6 sm:p-8 space-y-3 shadow-[0_12px_32px_rgb(17_18_20_/_5%)]">
            <h2 className="text-lg font-bold text-[#111214]">{t.checkout.methodDelivery}</h2>
            <p className="text-sm text-[#52565D] leading-relaxed whitespace-pre-line">
              {deliveryInfo || `${t.common.deliveryFeeByManager}. ${t.common.noDataConfigured}`}
            </p>
          </section>

          <section className="bg-white border border-[#DFDBD2] rounded-2xl p-6 sm:p-8 space-y-3 shadow-[0_12px_32px_rgb(17_18_20_/_5%)]">
            <h2 className="text-lg font-bold text-[#111214]">{t.pages.paymentTitle}</h2>
            <p className="text-sm text-[#52565D] leading-relaxed whitespace-pre-line">
              {paymentInfo || `${t.checkout.subtitle} ${t.common.noDataConfigured}`}
            </p>
          </section>
        </div>
      </div>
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
    <div className="bg-[#F3F1EC]">
      <div className="sword-site-container max-w-[1120px] py-8 sm:py-12 space-y-8 sm:space-y-10">
        <div className="border-b border-[#DCD8CF] pb-5 space-y-1.5">
          <div className="sword-kicker text-[#52565D]">{t.home.storyKicker}</div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111214]">
            {t.pages.aboutTitle}
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-[#08090A] text-[#F3F1EC] border border-[#25282E] rounded-2xl sm:rounded-3xl overflow-hidden shadow-[0_18px_48px_rgb(17_18_20_/_12%)]">
          <div className="lg:col-span-6 min-h-[320px] bg-[#111214]">
            <MediaImage
              src="/assets/aistudio/photo_2026-04-19_10-56-33_0bafeda6.jpg"
              alt={t.pages.aboutTitle}
              loading="eager"
              className="w-full h-full object-cover grayscale contrast-115"
            />
          </div>
          <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-center space-y-5">
            <img
              src="/assets/sword-logo-white.png"
              alt="SWORD"
              className="h-9 w-auto object-contain self-start"
            />
            <p className="text-sm sm:text-base text-[#A8ADB3] leading-relaxed whitespace-pre-line">
              {aboutText || t.home.storyBody}
            </p>
          </div>
        </div>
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
    <div className="bg-[#F3F1EC]">
      <div className="sword-site-container max-w-[960px] py-8 sm:py-12 space-y-8 sm:space-y-10">
        <div className="border-b border-[#DCD8CF] pb-5 space-y-1.5">
          <div className="sword-kicker text-[#52565D]">{t.nav.contacts}</div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111214]">
            {t.pages.contactsTitle}
          </h1>
        </div>

        <div className="bg-white border border-[#DFDBD2] rounded-2xl p-6 sm:p-8 space-y-6 shadow-[0_12px_32px_rgb(17_18_20_/_5%)]">
          <dl className="divide-y divide-[#ECE9E1] text-sm">
            <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-2">
              <dt className="text-[#52565D]">{t.pages.addressLabel}</dt>
              <dd className="font-semibold text-[#111214] sm:text-right">
                {address || t.common.noDataConfigured}
              </dd>
            </div>
            <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-2">
              <dt className="text-[#52565D]">{t.pages.phoneLabel}</dt>
              <dd className="font-mono tabular-nums font-semibold text-[#111214]">
                {s?.phone || t.common.noDataConfigured}
              </dd>
            </div>
            <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-2">
              <dt className="text-[#52565D]">{t.pages.telegramLabel}</dt>
              <dd className="font-mono font-semibold text-[#111214]">
                {s?.telegramHandle || t.common.noDataConfigured}
              </dd>
            </div>
            <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-2">
              <dt className="text-[#52565D]">{t.pages.workingHoursLabel}</dt>
              <dd className="text-[#111214] font-medium sm:text-right">
                {hours || t.common.noDataConfigured}
              </dd>
            </div>
          </dl>

          {s?.mapUrl && (
            <div>
              <a
                href={s.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sword-button-primary"
              >
                <span>{t.pages.mapLinkLabel}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>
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
    <div className="bg-[#F3F1EC]">
      <div className="sword-site-container max-w-[960px] py-8 sm:py-12 space-y-8 sm:space-y-10">
        <div className="border-b border-[#DCD8CF] pb-5 space-y-1.5">
          <div className="sword-kicker text-[#52565D]">{t.footer.legal}</div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111214]">
            {t.pages.privacyTitle}
          </h1>
        </div>
        <div className="bg-white border border-[#DFDBD2] rounded-2xl p-6 sm:p-8 shadow-[0_12px_32px_rgb(17_18_20_/_5%)]">
          <p className="text-sm text-[#52565D] leading-relaxed whitespace-pre-line">
            {text || t.common.noDataConfigured}
          </p>
        </div>
      </div>
    </div>
  );
}

