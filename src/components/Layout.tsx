import React, { useState } from 'react';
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
      {/* Dark compact sticky Header */}
      <header className="sticky top-0 z-40 bg-[#08090A]/95 backdrop-blur-md border-b border-[#23262B] text-[#F3F1EC]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-8">
          {/* Left: Original transparent white SWORD logo */}
          <a
            href={localePath('/')}
            onClick={(e) => handleLinkClick(e, localePath('/'))}
            aria-label={`${brandName} — Home`}
            className="flex items-center shrink-0 py-1 focus-visible:outline-[#A98956]"
          >
            <img
              src="/assets/sword-logo-white.png"
              alt={brandName}
              className="h-7 sm:h-8 w-auto object-contain select-none"
            />
          </a>

          {/* Center: Clean single-line navigation */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium" aria-label="Primary">
            {navLinks.map((item) => {
              const isActive =
                routeSubpath === item.match ||
                (item.match === '/catalog' && routeSubpath.startsWith('/product/'));
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => handleLinkClick(e, item.path)}
                  className={`relative py-1 transition-colors duration-150 whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-white'
                      : 'text-[#A8ADB3] hover:text-white'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-[#A98956]"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Right: Languages, Cart, Admin & mobile trigger */}
          <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
            <div
              className="hidden sm:flex items-center gap-1.5 border-r border-[#23262B] pr-3.5"
              role="group"
              aria-label="Language"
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
                        ? 'text-white font-semibold underline decoration-[#A98956] underline-offset-4'
                        : 'text-[#A8ADB3] hover:text-white'
                    }`}
                  >
                    {loc}
                  </button>
                </React.Fragment>
              ))}
            </div>

            <a
              href="/admin"
              onClick={(e) => handleLinkClick(e, '/admin')}
              className="hidden md:inline-block text-xs font-medium text-[#A8ADB3] hover:text-white transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              {t.nav.admin}
            </a>

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label={`${t.nav.cart} (${cartCount})`}
              className="inline-flex items-center gap-2 h-9 px-3.5 sm:px-4 text-xs font-semibold bg-[#F3F1EC] text-[#111214] hover:bg-white rounded-[4px] transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden xs:inline sm:inline">{t.nav.cart}</span>
              <span className="font-mono tabular-nums">({cartCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden h-9 w-9 inline-flex items-center justify-center border border-[#2A2D34] bg-[#111214] text-[#F3F1EC] rounded-[4px] hover:border-[#A8ADB3] transition-colors"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer — flows cleanly inside header without covering screen uncontrollably */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#23262B] bg-[#111214] px-4 py-4 space-y-4">
            <nav className="grid grid-cols-1 divide-y divide-[#23262B]" aria-label="Mobile Primary">
              {navLinks.map((item) => (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => handleLinkClick(e, item.path)}
                  className="py-3 text-sm font-medium text-[#F3F1EC] hover:text-[#A98956] transition-colors flex items-center justify-between"
                >
                  <span>{item.label}</span>
                  <span className="text-xs font-mono text-[#A8ADB3]">→</span>
                </a>
              ))}
            </nav>

            <div className="pt-2 border-t border-[#23262B] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2" role="group" aria-label="Mobile Language">
                {LOCALES.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      switchLocale(loc);
                    }}
                    className={`uppercase font-mono text-xs px-2.5 py-1.5 rounded-[4px] border transition-colors ${
                      locale === loc
                        ? 'bg-[#F3F1EC] text-[#111214] border-[#F3F1EC] font-semibold'
                        : 'border-[#2A2D34] text-[#A8ADB3] hover:text-white'
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-4 text-xs text-[#A8ADB3]">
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
                <a
                  href="/admin"
                  onClick={(e) => handleLinkClick(e, '/admin')}
                  className="hover:text-white transition-colors"
                >
                  {t.nav.admin}
                </a>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Dark Structured Footer */}
      <footer className="bg-[#08090A] text-[#F3F1EC] border-t border-[#23262B]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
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
                  className={`text-xs transition-colors ${
                    locale === loc
                      ? 'text-white font-semibold underline decoration-[#A98956] underline-offset-4'
                      : 'text-[#A8ADB3] hover:text-white'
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
                  Telegram: <span className="text-white">{settings.telegramHandle}</span>
                </li>
              )}
              {settings?.phone && (
                <li className="text-xs font-mono tabular-nums text-[#A8ADB3]">
                  {settings.phone}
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

        <div className="border-t border-[#1D2025] py-5 text-xs text-[#A8ADB3]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-4">
            <span>
              © {new Date().getFullYear()} {brandName} · Uzbekistan · UZS
            </span>
            <a
              href="/admin"
              onClick={(e) => handleLinkClick(e, '/admin')}
              className="hover:text-white transition-colors"
            >
              {t.nav.admin}
            </a>
          </div>
        </div>
      </footer>

      <CartDrawer />
    </div>
  );
}
