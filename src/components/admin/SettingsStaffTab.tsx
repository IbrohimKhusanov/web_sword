import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { AdminUserRecord, StoreSettings, TelegramNotificationRecord } from '../../types/store';
import { adminFetch } from './AdminApi';

export function SettingsStaffTab({ onMutated }: { onMutated: () => void }) {
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [notifications, setNotifications] = useState<TelegramNotificationRecord[]>([]);
  const [telegramConfigured, setTelegramConfigured] = useState(false);
  const [staff, setStaff] = useState<AdminUserRecord[]>([]);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [st, notif, stf] = await Promise.all([
        adminFetch<StoreSettings>('/api/admin/settings'),
        adminFetch<{ telegramConfigured: boolean; items: TelegramNotificationRecord[] }>(
          '/api/admin/notifications'
        ),
        adminFetch<AdminUserRecord[]>('/api/admin/staff'),
      ]);
      setSettings(st);
      setTelegramConfigured(notif.telegramConfigured);
      setNotifications(notif.items);
      setStaff(stf);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setError(null);
    setMsg(null);
    try {
      await adminFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
      setMsg('Store settings saved.');
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    }
  };

  const addAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await adminFetch('/api/admin/staff', {
        method: 'POST',
        body: JSON.stringify({ email: newAdminEmail, role: 'ADMIN' }),
      });
      setNewAdminEmail('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add admin');
    }
  };

  const retryNotif = async (id: number) => {
    try {
      await adminFetch(`/api/admin/notifications/${id}/retry`, { method: 'POST' });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Retry failed');
    }
  };

  if (loading) return <div className="text-sm text-[#5B6068]">Loading settings...</div>;

  return (
    <div className="space-y-8">
      {error && (
        <div role="alert" className="p-3.5 border border-[#9B2226]/40 bg-[#9B2226]/5 text-sm text-[#9B2226]">
          {error}
        </div>
      )}
      {msg && (
        <div className="p-3.5 border border-[#2D6A4F]/40 bg-[#2D6A4F]/5 text-sm text-[#2D6A4F]">
          {msg}
        </div>
      )}

      {/* Store Settings & Multilingual Texts */}
      {settings && (
        <form onSubmit={saveSettings} className="bg-white border border-[#E2E2DE] p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-[#141619]">Store Contacts & Public Texts</h2>
            <button type="submit" className="px-5 py-2 text-xs font-medium bg-[#141619] text-white">
              Save All Settings
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block text-[#52565E] mb-1">Brand Name</label>
              <input
                type="text"
                value={settings.brandName}
                onChange={(e) => setSettings({ ...settings, brandName: e.target.value })}
                className="w-full px-3 py-2 border border-[#D4D4CF]"
              />
            </div>
            <div>
              <label className="block text-[#52565E] mb-1">Phone</label>
              <input
                type="text"
                value={settings.phone}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                className="w-full px-3 py-2 border border-[#D4D4CF] font-mono"
              />
            </div>
            <div>
              <label className="block text-[#52565E] mb-1">Telegram Handle</label>
              <input
                type="text"
                value={settings.telegramHandle}
                onChange={(e) => setSettings({ ...settings, telegramHandle: e.target.value })}
                className="w-full px-3 py-2 border border-[#D4D4CF] font-mono"
              />
            </div>
            <div>
              <label className="block text-[#52565E] mb-1">Map URL</label>
              <input
                type="text"
                value={settings.mapUrl}
                onChange={(e) => setSettings({ ...settings, mapUrl: e.target.value })}
                className="w-full px-3 py-2 border border-[#D4D4CF]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-[#52565E] mb-1">Address (RU)</label>
              <input
                type="text"
                value={settings.addressRu}
                onChange={(e) => setSettings({ ...settings, addressRu: e.target.value })}
                className="w-full px-3 py-2 border border-[#D4D4CF]"
              />
            </div>
            <div>
              <label className="block text-[#52565E] mb-1">Address (UZ)</label>
              <input
                type="text"
                value={settings.addressUz}
                onChange={(e) => setSettings({ ...settings, addressUz: e.target.value })}
                className="w-full px-3 py-2 border border-[#D4D4CF]"
              />
            </div>
            <div>
              <label className="block text-[#52565E] mb-1">Address (EN)</label>
              <input
                type="text"
                value={settings.addressEn}
                onChange={(e) => setSettings({ ...settings, addressEn: e.target.value })}
                className="w-full px-3 py-2 border border-[#D4D4CF]"
              />
            </div>

            <div>
              <label className="block text-[#52565E] mb-1">Working Hours (RU)</label>
              <input
                type="text"
                value={settings.workingHoursRu}
                onChange={(e) => setSettings({ ...settings, workingHoursRu: e.target.value })}
                className="w-full px-3 py-2 border border-[#D4D4CF]"
              />
            </div>
            <div>
              <label className="block text-[#52565E] mb-1">Working Hours (UZ)</label>
              <input
                type="text"
                value={settings.workingHoursUz}
                onChange={(e) => setSettings({ ...settings, workingHoursUz: e.target.value })}
                className="w-full px-3 py-2 border border-[#D4D4CF]"
              />
            </div>
            <div>
              <label className="block text-[#52565E] mb-1">Working Hours (EN)</label>
              <input
                type="text"
                value={settings.workingHoursEn}
                onChange={(e) => setSettings({ ...settings, workingHoursEn: e.target.value })}
                className="w-full px-3 py-2 border border-[#D4D4CF]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-[#52565E] mb-1">Delivery Info (RU)</label>
              <textarea
                rows={3}
                value={settings.deliveryInfoRu}
                onChange={(e) => setSettings({ ...settings, deliveryInfoRu: e.target.value })}
                className="w-full px-3 py-2 border border-[#D4D4CF]"
              />
            </div>
            <div>
              <label className="block text-[#52565E] mb-1">Delivery Info (UZ)</label>
              <textarea
                rows={3}
                value={settings.deliveryInfoUz}
                onChange={(e) => setSettings({ ...settings, deliveryInfoUz: e.target.value })}
                className="w-full px-3 py-2 border border-[#D4D4CF]"
              />
            </div>
            <div>
              <label className="block text-[#52565E] mb-1">Delivery Info (EN)</label>
              <textarea
                rows={3}
                value={settings.deliveryInfoEn}
                onChange={(e) => setSettings({ ...settings, deliveryInfoEn: e.target.value })}
                className="w-full px-3 py-2 border border-[#D4D4CF]"
              />
            </div>

            <div>
              <label className="block text-[#52565E] mb-1">Payment Info (RU)</label>
              <textarea
                rows={3}
                value={settings.paymentInfoRu}
                onChange={(e) => setSettings({ ...settings, paymentInfoRu: e.target.value })}
                className="w-full px-3 py-2 border border-[#D4D4CF]"
              />
            </div>
            <div>
              <label className="block text-[#52565E] mb-1">Payment Info (UZ)</label>
              <textarea
                rows={3}
                value={settings.paymentInfoUz}
                onChange={(e) => setSettings({ ...settings, paymentInfoUz: e.target.value })}
                className="w-full px-3 py-2 border border-[#D4D4CF]"
              />
            </div>
            <div>
              <label className="block text-[#52565E] mb-1">Payment Info (EN)</label>
              <textarea
                rows={3}
                value={settings.paymentInfoEn}
                onChange={(e) => setSettings({ ...settings, paymentInfoEn: e.target.value })}
                className="w-full px-3 py-2 border border-[#D4D4CF]"
              />
            </div>

            <div>
              <label className="block text-[#52565E] mb-1">About SWORD (RU)</label>
              <textarea
                rows={3}
                value={settings.aboutBrandRu}
                onChange={(e) => setSettings({ ...settings, aboutBrandRu: e.target.value })}
                className="w-full px-3 py-2 border border-[#D4D4CF]"
              />
            </div>
            <div>
              <label className="block text-[#52565E] mb-1">About SWORD (UZ)</label>
              <textarea
                rows={3}
                value={settings.aboutBrandUz}
                onChange={(e) => setSettings({ ...settings, aboutBrandUz: e.target.value })}
                className="w-full px-3 py-2 border border-[#D4D4CF]"
              />
            </div>
            <div>
              <label className="block text-[#52565E] mb-1">About SWORD (EN)</label>
              <textarea
                rows={3}
                value={settings.aboutBrandEn}
                onChange={(e) => setSettings({ ...settings, aboutBrandEn: e.target.value })}
                className="w-full px-3 py-2 border border-[#D4D4CF]"
              />
            </div>

            <div>
              <label className="block text-[#52565E] mb-1">Privacy Policy (RU)</label>
              <textarea
                rows={3}
                value={settings.privacyPolicyRu}
                onChange={(e) => setSettings({ ...settings, privacyPolicyRu: e.target.value })}
                className="w-full px-3 py-2 border border-[#D4D4CF]"
              />
            </div>
            <div>
              <label className="block text-[#52565E] mb-1">Privacy Policy (UZ)</label>
              <textarea
                rows={3}
                value={settings.privacyPolicyUz}
                onChange={(e) => setSettings({ ...settings, privacyPolicyUz: e.target.value })}
                className="w-full px-3 py-2 border border-[#D4D4CF]"
              />
            </div>
            <div>
              <label className="block text-[#52565E] mb-1">Privacy Policy (EN)</label>
              <textarea
                rows={3}
                value={settings.privacyPolicyEn}
                onChange={(e) => setSettings({ ...settings, privacyPolicyEn: e.target.value })}
                className="w-full px-3 py-2 border border-[#D4D4CF]"
              />
            </div>
          </div>
        </form>
      )}

      {/* Telegram Notification Queue */}
      <div className="bg-white border border-[#E2E2DE] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-[#141619]">Telegram Notification Log</h2>
          <span className="text-xs font-mono text-[#52565E]">
            Secrets status: {telegramConfigured ? 'CONFIGURED' : 'NOT_CONFIGURED'}
          </span>
        </div>

        <ul className="divide-y divide-[#F0F0EC] text-xs">
          {notifications.map((n) => (
            <li key={n.id} className="py-2.5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-mono font-semibold mr-2">{n.referenceNumber}</span>
                <span className="text-[#5B6068] mr-2">[{n.entityType}]</span>
                <span className="font-mono">{n.status}</span>
                {n.lastError && <span className="text-[#9B2226] ml-2">({n.lastError})</span>}
              </div>
              {n.status !== 'SENT' && (
                <button
                  type="button"
                  onClick={() => void retryNotif(n.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#141619] text-white"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Retry</span>
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>

      {/* Staff Access */}
      <div className="bg-white border border-[#E2E2DE] p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#141619]">Authorized Admin Emails</h2>
        <form onSubmit={addAdmin} className="flex flex-wrap gap-3 text-xs">
          <input
            type="email"
            required
            value={newAdminEmail}
            onChange={(e) => setNewAdminEmail(e.target.value)}
            placeholder="manager@example.com"
            className="px-3 py-2 border border-[#D4D4CF] min-w-[240px]"
          />
          <button type="submit" className="px-4 py-2 bg-[#141619] text-white font-medium">
            Grant Admin Role
          </button>
        </form>
        <ul className="divide-y divide-[#F0F0EC] text-xs">
          {staff.map((u) => (
            <li key={u.id} className="py-2 flex justify-between">
              <span className="font-mono">{u.email}</span>
              <span className="font-mono">{u.role}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
