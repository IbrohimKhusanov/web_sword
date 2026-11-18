import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_LOCALE,
  DICTIONARIES,
  isLocale,
  Locale,
  LOCALES,
  UiDictionary,
} from '../shared/i18n';
import type {
  BookingPrefill,
  BootstrapPayload,
  CartItem,
  PublicProduct,
} from '../types/store';

interface StoreContextValue {
  pathname: string;
  locale: Locale;
  isAdminRoute: boolean;
  routeSubpath: string;
  t: UiDictionary;
  navigate: (to: string) => void;
  switchLocale: (nextLocale: Locale) => void;
  localePath: (subpath?: string) => string;
  bootstrap: BootstrapPayload | null;
  bootstrapLoading: boolean;
  bootstrapError: string | null;
  reloadBootstrap: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartSubtotalUzs: number;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  addToCart: (product: PublicProduct, quantity?: number) => void;
  updateCartQuantity: (productId: number, quantity: number) => void;
  removeFromCart: (productId: number) => void;
  clearCart: () => void;
  bookingPrefill: BookingPrefill;
  setBookingPrefill: (prefill: BookingPrefill) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);
const CART_STORAGE_KEY = 'sword_uz_cart_v1';

function parseRoute(pathname: string): {
  locale: Locale;
  isAdminRoute: boolean;
  subpath: string;
} {
  const clean = pathname.split('?')[0] || '/';
  if (clean === '/admin' || clean.startsWith('/admin/')) {
    return { locale: DEFAULT_LOCALE, isAdminRoute: true, subpath: clean };
  }
  const segments = clean.split('/').filter(Boolean);
  if (segments.length > 0 && isLocale(segments[0])) {
    const rest = segments.slice(1).join('/');
    return {
      locale: segments[0],
      isAdminRoute: false,
      subpath: rest ? `/${rest}` : '/',
    };
  }
  return {
    locale: DEFAULT_LOCALE,
    isAdminRoute: false,
    subpath: clean === '/' ? '/' : clean,
  };
}

function readInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item.productId === 'number' &&
        typeof item.quantity === 'number' &&
        item.quantity > 0
    );
  } catch {
    return [];
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname || '/ru');
  const [bootstrap, setBootstrap] = useState<BootstrapPayload | null>(null);
  const [bootstrapLoading, setBootstrapLoading] = useState<boolean>(true);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [cart, setCart] = useState<CartItem[]>(readInitialCart);
  const [cartDrawerOpen, setCartDrawerOpen] = useState<boolean>(false);
  const [bookingPrefill, setBookingPrefill] = useState<BookingPrefill>({});

  const parsed = useMemo(() => parseRoute(pathname), [pathname]);
  const { locale, isAdminRoute, subpath: routeSubpath } = parsed;
  const t = DICTIONARIES[locale];

  // Ensure root "/" redirects cleanly to "/ru"
  useEffect(() => {
    if (pathname === '/') {
      const target = `/${DEFAULT_LOCALE}${window.location.search}`;
      window.history.replaceState({}, '', target);
      setPathname(target);
    }
  }, [pathname]);

  useEffect(() => {
    const onPopState = () => {
      setPathname(window.location.pathname || `/${DEFAULT_LOCALE}`);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Update <html lang>, robots meta for admin routes, localized document.title, and hreflang links dynamically
  useEffect(() => {
    document.documentElement.lang = locale;

    let robotsMeta = document.querySelector<HTMLMetaElement>('meta[name="robots"][data-admin-robots]');
    if (isAdminRoute) {
      document.title = 'SWORD Admin';
      document.querySelectorAll('link[data-hreflang]').forEach((el) => el.remove());
      if (!robotsMeta) {
        robotsMeta = document.createElement('meta');
        robotsMeta.name = 'robots';
        robotsMeta.setAttribute('data-admin-robots', 'true');
        document.head.appendChild(robotsMeta);
      }
      robotsMeta.content = 'noindex, nofollow, noarchive';
      return;
    }

    if (robotsMeta) {
      robotsMeta.remove();
    }

    const titles: Record<Locale, string> = {
      ru: 'SWORD — Профессиональные парикмахерские инструменты | Узбекистан',
      uz: "SWORD — Professional sartaroshlik asboblari | O'zbekiston",
      en: 'SWORD — Professional Hairdressing Instruments | Uzbekistan',
    };
    if (!routeSubpath.startsWith('/product/')) {
      document.title = titles[locale];
    }

    document.querySelectorAll('link[data-hreflang]').forEach((el) => el.remove());
    const origin = window.location.origin;
    const suffix = routeSubpath === '/' ? '' : routeSubpath;
    for (const loc of LOCALES) {
      const link = document.createElement('link');
      link.rel = 'alternate';
      link.hreflang = loc;
      link.href = `${origin}/${loc}${suffix}`;
      link.setAttribute('data-hreflang', 'true');
      document.head.appendChild(link);
    }
  }, [locale, isAdminRoute, routeSubpath]);

  // Persist cart
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  const loadBootstrap = useCallback(async () => {
    setBootstrapLoading(true);
    setBootstrapError(null);
    try {
      const res = await fetch(`/api/public/bootstrap?locale=${locale}`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as BootstrapPayload;
      setBootstrap(data);
    } catch (err) {
      console.error('Bootstrap load error:', err);
      setBootstrapError(DICTIONARIES[locale].common.errorRetry);
    } finally {
      setBootstrapLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  const navigate = useCallback((to: string) => {
    const currentFull = `${window.location.pathname}${window.location.search}`;
    if (to === currentFull) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState({}, '', to);
    setPathname(to);
    window.scrollTo({ top: 0 });
  }, []);

  const localePath = useCallback(
    (subpath: string = '') => {
      if (!subpath || subpath === '/') return `/${locale}`;
      const normalized = subpath.startsWith('/') ? subpath : `/${subpath}`;
      return `/${locale}${normalized}`;
    },
    [locale]
  );

  const switchLocale = useCallback(
    (nextLocale: Locale) => {
      if (isAdminRoute) {
        navigate(`/${nextLocale}`);
        return;
      }
      const suffix = routeSubpath === '/' ? '' : routeSubpath;
      navigate(`/${nextLocale}${suffix}`);
    },
    [isAdminRoute, navigate, routeSubpath]
  );

  const addToCart = useCallback((product: PublicProduct, quantity: number = 1) => {
    if (!product.inStock) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: Math.min(50, i.quantity + quantity) } : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          slug: product.slug,
          sku: product.sku,
          name: product.name,
          priceUzs: product.priceUzs,
          imageUrl: product.images[0]?.url ?? '',
          quantity: Math.max(1, quantity),
        },
      ];
    });
    setCartDrawerOpen(true);
  }, []);

  const updateCartQuantity = useCallback((productId: number, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.productId === productId ? { ...i, quantity: Math.min(50, quantity) } : i
      )
    );
  }, []);

  const removeFromCart = useCallback((productId: number) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartCount = useMemo(() => cart.reduce((acc, item) => acc + item.quantity, 0), [cart]);
  const cartSubtotalUzs = useMemo(
    () => cart.reduce((acc, item) => acc + item.priceUzs * item.quantity, 0),
    [cart]
  );

  const value: StoreContextValue = {
    pathname,
    locale,
    isAdminRoute,
    routeSubpath,
    t,
    navigate,
    switchLocale,
    localePath,
    bootstrap,
    bootstrapLoading,
    bootstrapError,
    reloadBootstrap: loadBootstrap,
    cart,
    cartCount,
    cartSubtotalUzs,
    cartDrawerOpen,
    setCartDrawerOpen,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    bookingPrefill,
    setBookingPrefill,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
