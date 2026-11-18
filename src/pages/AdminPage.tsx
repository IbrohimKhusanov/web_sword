import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { LogOut, ShieldCheck } from 'lucide-react';
import { auth, googleAuthProvider } from '../lib/firebase';
import { useStore } from '../context/StoreContext';
import { adminFetch } from '../components/admin/AdminApi';
import { CatalogTab } from '../components/admin/CatalogTab';
import { OrdersTab } from '../components/admin/OrdersTab';
import { ServicesScheduleTab } from '../components/admin/ServicesScheduleTab';
import { BookingsTab } from '../components/admin/BookingsTab';
import { SettingsStaffTab } from '../components/admin/SettingsStaffTab';

type AdminTab = 'catalog' | 'orders' | 'bookings' | 'services' | 'settings';

export function AdminPage() {
  const { navigate, localePath, reloadBootstrap } = useStore();
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [verifiedAdmin, setVerifiedAdmin] = useState<{
    email: string;
    role: string;
  } | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('catalog');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setVerifiedAdmin(null);
      setAuthError(null);
      if (!user) {
        setAuthChecking(false);
        return;
      }
      setAuthChecking(true);
      try {
        const res = await adminFetch<{ admin: { email: string; role: string } }>('/api/admin/me');
        setVerifiedAdmin(res.admin);
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Access denied');
      } finally {
        setAuthChecking(false);
      }
    });
    return () => unsub();
  }, []);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setVerifiedAdmin(null);
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#F7F7F5] flex items-center justify-center p-6 text-sm text-[#5B6068]">
        Verifying admin session...
      </div>
    );
  }

  if (!firebaseUser || !verifiedAdmin) {
    return (
      <div className="min-h-screen bg-[#F7F7F5] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-[#E2E2DE] p-8 space-y-6">
          <div className="flex items-center gap-2.5 text-[#141619]">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            <h1 className="text-xl font-bold">SWORD Admin Console</h1>
          </div>
          <p className="text-sm text-[#52565E] leading-relaxed">
            Restricted area for authorized store staff. Sign in with an authorized Google account to manage catalog, orders, schedules, and store settings.
          </p>

          {authError && (
            <div role="alert" className="p-3.5 border border-[#9B2226]/40 bg-[#9B2226]/5 text-xs text-[#9B2226]">
              {authError}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => void handleSignIn()}
              className="w-full py-3 px-5 text-sm font-medium bg-[#141619] text-white hover:bg-[#2A2D33]"
            >
              Sign in with Google
            </button>
            {firebaseUser && (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="w-full py-2.5 px-5 text-xs font-medium border border-[#D4D4CF] text-[#141619]"
              >
                Sign out ({firebaseUser.email})
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate(localePath('/'))}
              className="w-full py-2 text-xs text-[#5B6068] underline"
            >
              Return to Storefront
            </button>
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
    <div className="min-h-screen bg-[#F7F7F5] text-[#141619]">
      <header className="bg-white border-b border-[#E2E2DE]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
              SWORD Admin
            </span>
            <a
              href={localePath('/')}
              onClick={(e) => {
                e.preventDefault();
                navigate(localePath('/'));
              }}
              className="text-xs underline text-[#52565E] whitespace-nowrap"
            >
              View Storefront
            </a>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-xs font-mono text-[#5B6068]">
              {verifiedAdmin.email}
            </span>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#D4D4CF] hover:border-[#141619]"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-6">
        <nav className="flex flex-wrap gap-2 border-b border-[#E2E2DE] pb-4" aria-label="Admin sections">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 text-xs font-medium border transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-[#141619] text-white border-[#141619]'
                  : 'bg-white text-[#141619] border-[#E2E2DE] hover:border-[#141619]'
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
