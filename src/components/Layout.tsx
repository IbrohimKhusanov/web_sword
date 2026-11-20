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
    e.preventDefault();
    setMobileMenuOpen(false);
    navigate(target);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F1EC] text-[#111214]">
      <header className="sticky top-0 z-40 border-b border-[#303238] bg-[#08090A]/95 text-[#F3F1EC] shadow-[var(--sword-shadow-header)] backdrop-blur-xl">
        <div className="sword-site-container flex h-[68px] items-center justify-between gap-3 lg:gap-6">
          <a
            href={localePath('/')}
            onClick={(e) => handleLinkClick(e, localePath('/'))}
            aria-label={brandName}
            className="flex shrink-0 items-center py-1"
          >
            <img
              src="/assets/sword-logo-white.png"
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
                      ? 'text-white'
                      : 'text-[#B9BDC2] hover:text-white'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#A98956]"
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
                className="hidden flex-col leading-tight text-[#F3F1EC] transition-colors hover:text-[#C3A674] xl:flex"
              >
                <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#A8ADB3]">
                  {t.pages.phoneLabel}
                </span>
                <span className="mt-1 font-mono text-xs tabular-nums">{settings.phone}</span>
              </a>
            )}

            <div
              className="hidden items-center gap-1.5 border-r border-[#303238] pr-3.5 sm:flex"
              role="group"
              aria-label={t.nav.language}
            >
              {LOCALES.map((loc, idx) => (
                <React.Fragment key={loc}>
                  {idx > 0 && (
                    <span className="text-[#3C4047] text-xs" aria-hidden="true">
                      /
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => switchLocale(loc)}
                    className={`uppercase font-mono text-xs px-1 py-0.5 transition-colors duration-150 whitespace-nowrap shrink-0 ${
                      locale === loc
                        ? 'text-white font-semibold underline decoration-[#C3A674] underline-offset-4'
                        : 'text-[#B9BDC2] hover:text-white'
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
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#34373E] bg-[#111214] text-[#F3F1EC] transition-colors hover:border-[#C3A674] lg:hidden"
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
          <div id="mobile-site-navigation" className="border-t border-[#303238] bg-[#111214] px-4 py-4 sm:px-6 lg:hidden">
            <nav className="sword-site-container grid grid-cols-1 divide-y divide-[#303238]" aria-label={t.nav.mobileNavigation}>
              {navLinks.map((item) => (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => handleLinkClick(e, item.path)}
                  className="flex min-h-12 items-center justify-between py-3 text-sm font-medium text-[#F3F1EC] transition-colors hover:text-[#C3A674]"
                >
                  <span>{item.label}</span>
                  <span className="text-xs font-mono text-[#A8ADB3]">→</span>
                </a>
              ))}
            </nav>

            <div className="sword-site-container flex flex-wrap items-center justify-between gap-3 border-t border-[#303238] pt-4">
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
                        ? 'border-[#C3A674] bg-[#C3A674] font-semibold text-[#08090A]'
                        : 'border-[#3B3E45] text-[#C1C4C9] hover:border-[#C3A674] hover:text-white'
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-5 text-xs text-[#B9BDC2]">
                <a
                  href={localePath('/delivery')}
                  onClick={(e) => handleLinkClick(e, localePath('/delivery'))}
                  className="hover:text-white transition-colors"
                >
                  {t.nav.delivery}
                </a>
                <a
                  href={localePath('/about')}
                  onClick={(e) => handleLinkClick(e, localePath('/about'))}
                  className="hover:text-white transition-colors"
                >
                  {t.nav.about}
                </a>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Dark Structured Footer */}
      <footer className="border-t border-[#303238] bg-[#08090A] text-[#F3F1EC]">
        <div className="sword-site-container grid grid-cols-1 gap-10 py-12 sm:grid-cols-2 sm:py-14 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-4">
            <a
              href={localePath('/')}
              onClick={(e) => handleLinkClick(e, localePath('/'))}
              className="inline-block"
              aria-label={brandName}
            >
              <img
                src="/assets/sword-logo-white.png"
                alt={brandName}
                className="h-8 w-auto object-contain select-none"
              />
            </a>
            <p className="text-sm text-[#A8ADB3] leading-relaxed max-w-xs">{t.footer.tagline}</p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {LOCALES.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => switchLocale(loc)}
                  aria-pressed={locale === loc}
                  className={`text-xs transition-colors ${
                    locale === loc
                      ? 'text-white font-semibold underline decoration-[#C3A674] underline-offset-4'
                      : 'text-[#B9BDC2] hover:text-white'
                  }`}
                >
                  {LOCALE_LABELS[loc]}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-3 text-sm">
            <div className="sword-kicker text-[#A8ADB3]">{t.footer.navigation}</div>
            <ul className="space-y-2.5 text-[#D5D8DC]">
              <li>
                <a
                  href={localePath('/catalog')}
                  onClick={(e) => handleLinkClick(e, localePath('/catalog'))}
                  className="hover:text-white transition-colors"
                >
                  {t.nav.catalog}
                </a>
              </li>
              <li>
                <a
                  href={localePath('/delivery')}
                  onClick={(e) => handleLinkClick(e, localePath('/delivery'))}
                  className="hover:text-white transition-colors"
                >
                  {t.nav.delivery}
                </a>
              </li>
              <li>
                <a
                  href={localePath('/about')}
                  onClick={(e) => handleLinkClick(e, localePath('/about'))}
                  className="hover:text-white transition-colors"
                >
                  {t.nav.about}
                </a>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3 text-sm">
            <div className="sword-kicker text-[#A8ADB3]">{t.footer.services}</div>
            <ul className="space-y-2.5 text-[#D5D8DC]">
              <li>
                <a
                  href={localePath('/services/sharpening')}
                  onClick={(e) => handleLinkClick(e, localePath('/services/sharpening'))}
                  className="hover:text-white transition-colors"
                >
                  {t.nav.sharpening}
                </a>
              </li>
              <li>
                <a
                  href={localePath('/services/repair')}
                  onClick={(e) => handleLinkClick(e, localePath('/services/repair'))}
                  className="hover:text-white transition-colors"
                >
                  {t.nav.repair}
                </a>
              </li>
              <li>
                <a
                  href={localePath('/booking')}
                  onClick={(e) => handleLinkClick(e, localePath('/booking'))}
                  className="hover:text-white transition-colors"
                >
                  {t.nav.booking}
                </a>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3 text-sm">
            <div className="sword-kicker text-[#A8ADB3]">{t.nav.contacts}</div>
            <ul className="space-y-2.5 text-[#D5D8DC]">
              <li>
                <a
                  href={localePath('/contacts')}
                  onClick={(e) => handleLinkClick(e, localePath('/contacts'))}
                  className="hover:text-white transition-colors"
                >
                  {t.nav.contacts}
                </a>
              </li>
              {settings?.telegramHandle && (
                <li className="text-xs font-mono text-[#A8ADB3]">
                  {t.pages.telegramLabel}: <span className="text-white">{settings.telegramHandle}</span>
                </li>
              )}
              {settings?.phone && (
                <li className="text-xs font-mono tabular-nums text-[#B9BDC2]">
                  <a
                    href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`}
                    className="transition-colors hover:text-white"
                  >
                    {settings.phone}
                  </a>
                </li>
              )}
              {workingHours && (
                <li className="text-xs text-[#A8ADB3] leading-relaxed">
                  {workingHours}
                </li>
              )}
              <li className="pt-1">
                <a
                  href={localePath('/privacy')}
                  onClick={(e) => handleLinkClick(e, localePath('/privacy'))}
                  className="text-xs text-[#A8ADB3] hover:text-white transition-colors"
                >
                  {t.nav.privacy}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[#1D2025] py-5 text-xs text-[#B9BDC2]">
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

