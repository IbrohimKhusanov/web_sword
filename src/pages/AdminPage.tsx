import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Loader2, LogOut, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  AdminTab,
  getAdminPathForTab,
  getAdminTabFromPath,
  sanitizeAdminRedirect,
} from '../shared/adminRouting';
import { CatalogTab } from '../components/admin/CatalogTab';
import { OrdersTab } from '../components/admin/OrdersTab';
import { ServicesScheduleTab } from '../components/admin/ServicesScheduleTab';
import { BookingsTab } from '../components/admin/BookingsTab';
import { SettingsStaffTab } from '../components/admin/SettingsStaffTab';

interface VerifiedAdmin {
  email: string;
  role: string;
}

export function AdminPage() {
  const { pathname, routeSubpath, navigate, localePath, reloadBootstrap } = useStore();
  const isLoginRoute =
    routeSubpath === '/admin/login' || routeSubpath === '/admin/login/';

  const [authChecking, setAuthChecking] = useState(true);
  const [verifiedAdmin, setVerifiedAdmin] = useState<VerifiedAdmin | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const submittingRef = useRef(false);

  const activeTab: AdminTab = getAdminTabFromPath(routeSubpath);

  const getNextTarget = useCallback((): string => {
    const params = new URLSearchParams(window.location.search);
    return sanitizeAdminRedirect(params.get('next'));
  }, []);

  const checkSession = useCallback(async () => {
    setAuthChecking(true);
    try {
      const res = await fetch('/api/admin/me', {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (!res.ok) {
        setVerifiedAdmin(null);
        return;
      }
      const data = (await res.json()) as { admin?: VerifiedAdmin };
      if (data.admin?.email) {
        setVerifiedAdmin(data.admin);
      } else {
        setVerifiedAdmin(null);
      }
    } catch {
      setVerifiedAdmin(null);
    } finally {
      setAuthChecking(false);
    }
  }, []);

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  // Listen for session expiration (401) from any admin API call
  useEffect(() => {
    const onUnauthorized = () => {
      setVerifiedAdmin(null);
      const currentClean = sanitizeAdminRedirect(window.location.pathname + window.location.search);
      const nextSuffix =
        currentClean !== '/admin' ? `?next=${encodeURIComponent(currentClean)}` : '';
      navigate(`/admin/login${nextSuffix}`);
    };
    window.addEventListener('sword-admin-unauthorized', onUnauthorized);
    return () => window.removeEventListener('sword-admin-unauthorized', onUnauthorized);
  }, [navigate]);

  // Enforce strict /admin <-> /admin/login redirects based on verified session state
  useEffect(() => {
    if (authChecking) return;

    if (!verifiedAdmin && !isLoginRoute) {
      const requested = sanitizeAdminRedirect(
        `${routeSubpath}${window.location.search}`
      );
      const loginUrl =
        requested !== '/admin'
          ? `/admin/login?next=${encodeURIComponent(requested)}`
          : '/admin/login';
      navigate(loginUrl);
      return;
    }

    if (verifiedAdmin && isLoginRoute) {
      navigate(getNextTarget());
    }
  }, [authChecking, verifiedAdmin, isLoginRoute, routeSubpath, pathname, navigate, getNextTarget]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;

    submittingRef.current = true;
    setSubmitting(true);
    setAuthError(null);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const body = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        admin?: VerifiedAdmin;
        error?: string;
        missingEnvVar?: string;
        configReason?: string;
      };

      if (res.status === 401) {
        setAuthError('Неверный email или пароль');
        return;
      }

      if (res.status === 503 && body.configReason) {
        setAuthError(`${body.error || 'Серверная авторизация не настроена.'} (${body.configReason})`);
        return;
      }

      if (!res.ok || !body.ok || !body.admin) {
        setAuthError(body.error || 'Неверный email или пароль');
        return;
      }

      setPassword('');
      setVerifiedAdmin(body.admin);
      navigate(getNextTarget());
    } catch {
      setAuthError('Ошибка соединения с сервером. Попробуйте ещё раз.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch('/api/admin/logout', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
      });
    } catch {
      // Proceed to login screen regardless
    } finally {
      setVerifiedAdmin(null);
      setPassword('');
      setSigningOut(false);
      navigate('/admin/login');
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#F3F1EC] flex items-center justify-center p-6 text-sm text-[#52565D]">
        Проверка сессии администратора...
      </div>
    );
  }

  // Never render admin panel content without an active server-verified session
  if (!verifiedAdmin) {
    if (!isLoginRoute) {
      return (
        <div className="min-h-screen bg-[#F3F1EC] flex items-center justify-center p-6 text-sm text-[#52565D]">
          Перенаправление на страницу входа...
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#08090A] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-[#DFDBD2] rounded-[6px] p-8 space-y-6">
          <div className="space-y-4">
            <img
              src="/assets/sword-logo-dark.png"
              alt="SWORD"
              className="h-7 w-auto object-contain"
            />
            <div className="flex items-center gap-2.5 text-[#111214]">
              <ShieldCheck className="w-5 h-5 text-[#8E6F3E]" aria-hidden="true" />
              <h1 className="text-xl font-bold">SWORD Admin Console</h1>
            </div>
          </div>

          <p className="text-sm text-[#52565D] leading-relaxed">
            Служебный вход для администратора магазина. Введите email и пароль.
          </p>

          {authError && (
            <div
              role="alert"
              className="p-3.5 border border-[#8F2428]/40 bg-[#8F2428]/5 rounded-[4px] text-xs text-[#8F2428]"
            >
              {authError}
            </div>
          )}

          <form onSubmit={(e) => void handleLoginSubmit(e)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="block text-xs font-medium text-[#111214]">
                Email
              </label>
              <input
                id="admin-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                disabled={submitting}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@sword.uz"
                className="w-full px-3.5 py-2.5 text-sm border border-[#D4CFC4] rounded-[4px] bg-white text-[#111214] focus:outline-none focus:border-[#111214] disabled:opacity-60"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="block text-xs font-medium text-[#111214]">
                Пароль
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  disabled={submitting}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-11 text-sm border border-[#D4CFC4] rounded-[4px] bg-white text-[#111214] focus:outline-none focus:border-[#111214] disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                  aria-pressed={showPassword}
                  disabled={submitting}
                  className="absolute inset-y-0 right-0 px-3 inline-flex items-center justify-center text-[#52565D] hover:text-[#111214] focus:outline-none"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-5 text-sm font-semibold bg-[#111214] text-[#F3F1EC] hover:bg-[#23262B] disabled:opacity-60 disabled:cursor-not-allowed rounded-[4px] transition-colors inline-flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{submitting ? 'Выполняется вход...' : 'Войти'}</span>
            </button>
          </form>

          <div className="pt-1 text-center">
            <a
              href={localePath('/')}
              onClick={(e) => {
                e.preventDefault();
                navigate(localePath('/'));
              }}
              className="inline-block py-2 text-xs text-[#52565D] underline hover:text-[#111214]"
            >
              Вернуться в магазин
            </a>
          </div>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: 'catalog', label: 'Catalog & Categories' },
    { id: 'orders', label: 'Orders' },
    { id: 'bookings', label: 'Bookings' },
    { id: 'services', label: 'Services & Schedule' },
    { id: 'settings', label: 'Settings & Telegram' },
  ];

  return (
    <div className="min-h-screen bg-[#F3F1EC] text-[#111214]">
      <header className="bg-[#08090A] text-[#F3F1EC] border-b border-[#23262B]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <img
              src="/assets/sword-logo-white.png"
              alt="SWORD"
              className="h-6 w-auto object-contain"
            />
            <span className="font-mono text-xs uppercase tracking-widest text-[#A98956] whitespace-nowrap">
              Admin
            </span>
            <a
              href={localePath('/')}
              onClick={(e) => {
                e.preventDefault();
                navigate(localePath('/'));
              }}
              className="text-xs underline underline-offset-4 text-[#A8ADB3] hover:text-white whitespace-nowrap"
            >
              View Storefront
            </a>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-xs font-mono text-[#A8ADB3]">
              {verifiedAdmin.email}
            </span>
            <button
              type="button"
              disabled={signingOut}
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#2D3138] hover:border-white disabled:opacity-50 rounded-[4px]"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{signingOut ? 'Выход...' : 'Выйти'}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
        <nav className="flex flex-wrap gap-2 border-b border-[#DCD8CF] pb-4" aria-label="Admin sections">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigate(getAdminPathForTab(tab.id))}
              className={`px-4 py-2 text-xs font-semibold border rounded-[4px] transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-[#111214] text-[#F3F1EC] border-[#111214]'
                  : 'bg-white text-[#111214] border-[#DCD8CF] hover:border-[#111214]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {activeTab === 'catalog' && <CatalogTab onMutated={() => void reloadBootstrap()} />}
        {activeTab === 'orders' && <OrdersTab />}
        {activeTab === 'bookings' && <BookingsTab />}
        {activeTab === 'services' && <ServicesScheduleTab onMutated={() => void reloadBootstrap()} />}
        {activeTab === 'settings' && <SettingsStaffTab onMutated={() => void reloadBootstrap()} />}
      </div>
    </div>
  );
}
