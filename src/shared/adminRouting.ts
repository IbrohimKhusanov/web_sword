export type AdminTab = 'catalog' | 'orders' | 'bookings' | 'services' | 'settings';

const TAB_PATH_MAP: Record<AdminTab, string> = {
  catalog: '/admin',
  orders: '/admin/orders',
  bookings: '/admin/bookings',
  services: '/admin/services',
  settings: '/admin/settings',
};

/**
 * Strictly restricts post-login redirects to internal /admin* paths.
 * Rejects protocol-relative URLs, external URLs, backslashes, credentials, and /admin/login loops.
 */
export function sanitizeAdminRedirect(raw: string | null | undefined): string {
  if (!raw || typeof raw !== 'string') return '/admin';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/admin')) return '/admin';
  if (trimmed.startsWith('//') || trimmed.includes('\\') || trimmed.includes('@')) {
    return '/admin';
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return '/admin';
  }

  try {
    const parsed = new URL(trimmed, 'https://sword.internal');
    if (parsed.origin !== 'https://sword.internal') return '/admin';
    if (parsed.pathname !== '/admin' && !parsed.pathname.startsWith('/admin/')) {
      return '/admin';
    }
    if (parsed.pathname === '/admin/login' || parsed.pathname.startsWith('/admin/login/')) {
      return '/admin';
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return '/admin';
  }
}

export function getAdminTabFromPath(pathname: string): AdminTab {
  const clean = pathname.split('?')[0] || '/admin';
  if (clean === '/admin/orders') return 'orders';
  if (clean === '/admin/bookings') return 'bookings';
  if (clean === '/admin/services') return 'services';
  if (clean === '/admin/settings') return 'settings';
  return 'catalog';
}

export function getAdminPathForTab(tab: AdminTab): string {
  return TAB_PATH_MAP[tab] ?? '/admin';
}
