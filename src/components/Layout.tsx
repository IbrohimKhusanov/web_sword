import React, { useEffect, useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { LOCALES, Locale, pickLocalizedField } from '../shared/i18n';
import { CartDrawer } from './CartDrawer';

const LOCALE_LABELS: Record<Locale, string> = {
  uz: "O'zbekcha",
  ru: 'Русский',
  en: 'English',
};

export function Layout({ children }: { children: React.ReactNode }) {
  const {
    t,
    locale,
    routeSubpath,
    switchLocale,
    navigate,
    localePath,
    cartCount,
    setCartDrawerOpen,
    bootstrap,
  } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const settings = bootstrap?.settings;
  const brandName = settings?.brandName || 'SWORD';
  const workingHours = settings
    ? pickLocalizedField(locale, {
        uz: settings.workingHoursUz,
        ru: settings.workingHoursRu,
        en: settings.workingHoursEn,
      })
    : '';

  const navLinks = [
    { label: t.nav.catalog, path: localePath('/catalog'), match: '/catalog' },
    { label: t.nav.sharpening, path: localePath('/services/sharpening'), match: '/services/sharpening' },
    { label: t.nav.repair, path: localePath('/services/repair'), match: '/services/repair' },
    { label: t.nav.booking, path: localePath('/booking'), match: '/booking' },
    { label: t.nav.contacts, path: localePath('/contacts'), match: '/contacts' },
  ];

  const handleLinkClick = (e: React.MouseEvent, target: string) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setMobileMenuOpen(false);
    navigate(target);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F2EB] text-[#10151C]">
      <header className="sticky top-0 z-40 border-b border-[#D7DCE2] bg-white/95 text-[#10151C] shadow-[0_8px_24px_rgb(16_21_28_/_6%)] backdrop-blur-xl">
        <div className="sword-site-container flex h-[68px] items-center justify-between gap-3 lg:gap-6">
          <a
            href={localePath('/')}
            onClick={(e) => handleLinkClick(e, localePath('/'))}
            aria-label={brandName}
            className="flex shrink-0 items-center py-1"
          >
            <img
              src="/assets/sword-logo-dark.png"
              alt={brandName}
              className="h-7 w-auto select-none object-contain sm:h-8"
            />
          </a>

          <nav
            className="hidden items-center gap-5 text-[13px] font-medium xl:gap-7 lg:flex"
            aria-label={t.nav.primaryNavigation}
          >
            {navLinks.map((item) => {
              const isActive =
                routeSubpath === item.match ||
                (item.match === '/catalog' && routeSubpath.startsWith('/product/'));
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => handleLinkClick(e, item.path)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative shrink-0 whitespace-nowrap py-2 transition-colors duration-150 ${
                    isActive
                      ? 'text-[#10151C]'
                      : 'text-[#4A5663] hover:text-[#2B5C8A]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#2B5C8A]"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {settings?.phone && (
              <a
                href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`}
                  className="hidden flex-col leading-tight text-[#10151C] transition-colors hover:text-[#2B5C8A] xl:flex"
              >
                <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#4A5663]">
                  {t.pages.phoneLabel}
                </span>
                <span className="mt-1 font-mono text-xs tabular-nums">{settings.phone}</span>
              </a>
            )}

            <div
              className="hidden items-center gap-1.5 border-r border-[#D7DCE2] pr-3.5 sm:flex"
              role="group"
              aria-label={t.nav.language}
            >
              {LOCALES.map((loc, idx) => (
                <React.Fragment key={loc}>
                  {idx > 0 && (
                    <span className="text-[#A9B4C0] text-xs" aria-hidden="true">
                      /
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => switchLocale(loc)}
                    className={`uppercase font-mono text-xs px-1 py-0.5 transition-colors duration-150 whitespace-nowrap shrink-0 ${
                      locale === loc
                        ? 'text-[#2B5C8A] font-semibold underline decoration-[#F26A1B] underline-offset-4'
                        : 'text-[#4A5663] hover:text-[#2B5C8A]'
                    }`}
                    aria-pressed={locale === loc}
                  >
                    {loc}
                  </button>
                </React.Fragment>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label={`${t.nav.cart} (${cartCount})`}
              className="sword-header-action"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{t.nav.cart}</span>
              <span className="font-mono tabular-nums">({cartCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? t.nav.closeMenu : t.nav.openMenu}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-site-navigation"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#D7DCE2] bg-white text-[#10151C] transition-colors hover:border-[#2B5C8A] hover:text-[#2B5C8A] lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div id="mobile-site-navigation" className="border-t border-[#D7DCE2] bg-white px-4 py-4 sm:px-6 lg:hidden">
            <nav className="sword-site-container grid grid-cols-1 divide-y divide-[#E7EAEE]" aria-label={t.nav.mobileNavigation}>
              {navLinks.map((item) => (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => handleLinkClick(e, item.path)}
                  className="flex min-h-12 items-center justify-between py-3 text-sm font-medium text-[#10151C] transition-colors hover:text-[#2B5C8A]"
                >
                  <span>{item.label}</span>
                  <span className="text-xs font-mono text-[#4A5663]">→</span>
                </a>
              ))}
            </nav>

            <div className="sword-site-container flex flex-wrap items-center justify-between gap-3 border-t border-[#D7DCE2] pt-4">
              <div className="flex items-center gap-2" role="group" aria-label={t.nav.language}>
                {LOCALES.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      switchLocale(loc);
                    }}
                    aria-pressed={locale === loc}
                    className={`min-h-10 rounded-full border px-3 font-mono text-xs uppercase transition-colors ${
                      locale === loc
                        ? 'border-[#2B5C8A] bg-[#2B5C8A] font-semibold text-white'
                        : 'border-[#D7DCE2] text-[#4A5663] hover:border-[#2B5C8A] hover:text-[#2B5C8A]'
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-5 text-xs text-[#4A5663]">
                <a
                  href={localePath('/delivery')}
                  onClick={(e) => handleLinkClick(e, localePath('/delivery'))}
                  className="hover:text-[#2B5C8A] transition-colors"
                >
                  {t.nav.delivery}
                </a>
                <a
                  href={localePath('/about')}
                  onClick={(e) => handleLinkClick(e, localePath('/about'))}
                  className="hover:text-[#2B5C8A] transition-colors"
                >
                  {t.nav.about}
                </a>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#D7DCE2] bg-white text-[#10151C]">
        <div className="sword-site-container grid grid-cols-1 gap-10 py-12 sm:grid-cols-2 sm:py-14 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-4">
            <a
              href={localePath('/')}
              onClick={(e) => handleLinkClick(e, localePath('/'))}
              className="inline-block"
              aria-label={brandName}
            >
              <img
                src="/assets/sword-logo-dark.png"
                alt={brandName}
                className="h-8 w-auto object-contain select-none"
              />
            </a>
            <p className="text-sm text-[#4A5663] leading-relaxed max-w-xs">{t.footer.tagline}</p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {LOCALES.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => switchLocale(loc)}
                  aria-pressed={locale === loc}
                  className={`text-xs transition-colors ${
                    locale === loc
                      ? 'text-[#2B5C8A] font-semibold underline decoration-[#F26A1B] underline-offset-4'
                      : 'text-[#4A5663] hover:text-[#2B5C8A]'
                  }`}
                >
                  {LOCALE_LABELS[loc]}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-3 text-sm">
            <div className="sword-kicker text-[#4A5663]">{t.footer.navigation}</div>
            <ul className="space-y-2.5 text-[#4A5663]">
              <li>
                <a
                  href={localePath('/catalog')}
                  onClick={(e) => handleLinkClick(e, localePath('/catalog'))}
                  className="hover:text-[#2B5C8A] transition-colors"
                >
                  {t.nav.catalog}
                </a>
              </li>
              <li>
                <a
                  href={localePath('/delivery')}
                  onClick={(e) => handleLinkClick(e, localePath('/delivery'))}
                  className="hover:text-[#2B5C8A] transition-colors"
                >
                  {t.nav.delivery}
                </a>
              </li>
              <li>
                <a
                  href={localePath('/about')}
                  onClick={(e) => handleLinkClick(e, localePath('/about'))}
                  className="hover:text-[#2B5C8A] transition-colors"
                >
                  {t.nav.about}
                </a>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3 text-sm">
            <div className="sword-kicker text-[#4A5663]">{t.footer.services}</div>
            <ul className="space-y-2.5 text-[#4A5663]">
              <li>
                <a
                  href={localePath('/services/sharpening')}
                  onClick={(e) => handleLinkClick(e, localePath('/services/sharpening'))}
                  className="hover:text-[#2B5C8A] transition-colors"
                >
                  {t.nav.sharpening}
                </a>
              </li>
              <li>
                <a
                  href={localePath('/services/repair')}
                  onClick={(e) => handleLinkClick(e, localePath('/services/repair'))}
                  className="hover:text-[#2B5C8A] transition-colors"
                >
                  {t.nav.repair}
                </a>
              </li>
              <li>
                <a
                  href={localePath('/booking')}
                  onClick={(e) => handleLinkClick(e, localePath('/booking'))}
                  className="hover:text-[#2B5C8A] transition-colors"
                >
                  {t.nav.booking}
                </a>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3 text-sm">
            <div className="sword-kicker text-[#4A5663]">{t.nav.contacts}</div>
            <ul className="space-y-2.5 text-[#4A5663]">
              <li>
                <a
                  href={localePath('/contacts')}
                  onClick={(e) => handleLinkClick(e, localePath('/contacts'))}
                  className="hover:text-[#2B5C8A] transition-colors"
                >
                  {t.nav.contacts}
                </a>
              </li>
              {settings?.telegramHandle && (
                <li className="text-xs font-mono text-[#4A5663]">
                  {t.pages.telegramLabel}: <span className="text-[#10151C]">{settings.telegramHandle}</span>
                </li>
              )}
              {settings?.phone && (
                <li className="text-xs font-mono tabular-nums text-[#4A5663]">
                  <a
                    href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`}
                    className="transition-colors hover:text-[#2B5C8A]"
                  >
                    {settings.phone}
                  </a>
                </li>
              )}
              {workingHours && (
                <li className="text-xs text-[#4A5663] leading-relaxed">
                  {workingHours}
                </li>
              )}
              <li className="pt-1">
                <a
                  href={localePath('/privacy')}
                  onClick={(e) => handleLinkClick(e, localePath('/privacy'))}
                  className="text-xs text-[#4A5663] hover:text-[#2B5C8A] transition-colors"
                >
                  {t.nav.privacy}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[#E7EAEE] py-5 text-xs text-[#4A5663]">
          <div className="sword-site-container flex flex-wrap items-center justify-between gap-4">
            <span>
              © {new Date().getFullYear()} {brandName} · Uzbekistan · UZS
            </span>
          </div>
        </div>
      </footer>

      <CartDrawer />
    </div>
  );
}

