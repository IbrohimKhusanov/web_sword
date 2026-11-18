import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { LOCALES, Locale } from '../shared/i18n';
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
    switchLocale,
    navigate,
    localePath,
    cartCount,
    setCartDrawerOpen,
    bootstrap,
  } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const brandName = bootstrap?.settings?.brandName || 'SWORD';

  const navLinks = [
    { label: t.nav.catalog, path: localePath('/catalog') },
    { label: t.nav.sharpening, path: localePath('/services/sharpening') },
    { label: t.nav.repair, path: localePath('/services/repair') },
    { label: t.nav.booking, path: localePath('/booking') },
    { label: t.nav.contacts, path: localePath('/contacts') },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F5] text-[#141619]">
      {/* Non-sticky slim utility strip for language switching & regional info */}
      <div className="bg-[#141619] text-[#D4D4CF] text-xs border-b border-[#26292E]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-9 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 truncate">
            <span>{t.common.uzbekistanTimezone}</span>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <div className="flex items-center gap-2" role="group" aria-label="Language">
              {LOCALES.map((loc, idx) => (
                <React.Fragment key={loc}>
                  {idx > 0 && (
                    <span className="text-[#52565E]" aria-hidden="true">
                      /
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => switchLocale(loc)}
                    className={`uppercase font-mono text-xs transition-colors whitespace-nowrap shrink-0 ${
                      locale === loc ? 'text-white font-semibold underline underline-offset-4' : 'text-[#9BA1A8] hover:text-white'
                    }`}
                  >
                    {loc}
                  </button>
                </React.Fragment>
              ))}
            </div>
            <span className="text-[#52565E]" aria-hidden="true">
              ·
            </span>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                navigate('/admin');
              }}
              className="text-[#9BA1A8] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.admin}
            </a>
          </div>
        </div>
      </div>

      {/* Main sticky Top Bar strictly adhering to the 3-zone contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E2E2DE]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href={localePath('/')}
            onClick={(e) => {
              e.preventDefault();
              navigate(localePath('/'));
            }}
            className="font-display text-xl font-bold tracking-tight text-[#141619] whitespace-nowrap shrink-0"
          >
            {brandName}
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4A4E56]" aria-label="Primary">
            {navLinks.map((item) => (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(item.path);
                }}
                className="hover:text-[#141619] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: 1 primary action (Cart) + mobile drawer trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label={`${t.nav.cart} (${cartCount})`}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#141619] text-white hover:bg-[#2A2D33] transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span>{t.nav.cart}</span>
              <span className="font-mono tabular-nums">({cartCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 border border-[#E2E2DE] text-[#141619]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E2E2DE] bg-white px-4 py-4 space-y-2">
            {navLinks.map((item) => (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  setMobileMenuOpen(false);
                  navigate(item.path);
                }}
                className="block py-2.5 text-sm font-medium text-[#141619] border-b border-[#F0F0EC] last:border-b-0"
              >
                {item.label}
              </a>
            ))}
            <div className="pt-2 flex items-center gap-3 text-xs text-[#52565E]">
              <a
                href={localePath('/delivery')}
                onClick={(e) => {
                  e.preventDefault();
                  setMobileMenuOpen(false);
                  navigate(localePath('/delivery'));
                }}
                className="underline"
              >
                {t.nav.delivery}
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={localePath('/about')}
                onClick={(e) => {
                  e.preventDefault();
                  setMobileMenuOpen(false);
                  navigate(localePath('/about'));
                }}
                className="underline"
              >
                {t.nav.about}
              </a>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-[#141619] text-[#D4D4CF] border-t border-[#26292E] mt-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="font-display text-lg font-bold text-white tracking-tight">
              {brandName}
            </div>
            <p className="text-sm text-[#9BA1A8] leading-relaxed">{t.footer.tagline}</p>
            <div className="flex items-center gap-3 pt-2">
              {LOCALES.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => switchLocale(loc)}
                  className={`text-xs transition-colors ${
                    locale === loc ? 'text-white font-semibold underline underline-offset-4' : 'text-[#9BA1A8] hover:text-white'
                  }`}
                >
                  {LOCALE_LABELS[loc]}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="font-semibold text-white">{t.footer.navigation}</div>
            <ul className="space-y-2 text-[#9BA1A8]">
              <li>
                <a
                  href={localePath('/catalog')}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(localePath('/catalog'));
                  }}
                  className="hover:text-white transition-colors"
                >
                  {t.nav.catalog}
                </a>
              </li>
              <li>
                <a
                  href={localePath('/delivery')}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(localePath('/delivery'));
                  }}
                  className="hover:text-white transition-colors"
                >
                  {t.nav.delivery}
                </a>
              </li>
              <li>
                <a
                  href={localePath('/about')}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(localePath('/about'));
                  }}
                  className="hover:text-white transition-colors"
                >
                  {t.nav.about}
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="font-semibold text-white">{t.footer.services}</div>
            <ul className="space-y-2 text-[#9BA1A8]">
              <li>
                <a
                  href={localePath('/services/sharpening')}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(localePath('/services/sharpening'));
                  }}
                  className="hover:text-white transition-colors"
                >
                  {t.nav.sharpening}
                </a>
              </li>
              <li>
                <a
                  href={localePath('/services/repair')}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(localePath('/services/repair'));
                  }}
                  className="hover:text-white transition-colors"
                >
                  {t.nav.repair}
                </a>
              </li>
              <li>
                <a
                  href={localePath('/booking')}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(localePath('/booking'));
                  }}
                  className="hover:text-white transition-colors"
                >
                  {t.nav.booking}
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="font-semibold text-white">{t.footer.legal}</div>
            <ul className="space-y-2 text-[#9BA1A8]">
              <li>
                <a
                  href={localePath('/contacts')}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(localePath('/contacts'));
                  }}
                  className="hover:text-white transition-colors"
                >
                  {t.nav.contacts}
                </a>
              </li>
              <li>
                <a
                  href={localePath('/privacy')}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(localePath('/privacy'));
                  }}
                  className="hover:text-white transition-colors"
                >
                  {t.nav.privacy}
                </a>
              </li>
              <li>
                <a
                  href="/admin"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/admin');
                  }}
                  className="hover:text-white transition-colors"
                >
                  {t.nav.admin}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[#26292E] py-4 text-xs text-[#80868E]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-4">
            <span>
              © {new Date().getFullYear()} {brandName} · Uzbekistan · UZS
            </span>
            <span>{t.common.uzbekistanTimezone}</span>
          </div>
        </div>
      </footer>

      <CartDrawer />
    </div>
  );
}
