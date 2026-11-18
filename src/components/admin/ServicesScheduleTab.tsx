import React, { useEffect, useState } from 'react';
import type { Locale } from '../../shared/i18n';
import type { AdminService } from '../../types/store';
import { adminFetch } from './AdminApi';

interface WorkScheduleRow {
  dayOfWeek: number;
  isWorking: boolean;
  startTime: string;
  endTime: string;
  breakStart: string | null;
  breakEnd: string | null;
  isDemo: boolean;
}

interface ExceptionRow {
  id: number;
  dateLocal: string;
  isClosedAllDay: boolean;
  startTime: string | null;
  endTime: string | null;
  reason: string;
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const LOCALES: Locale[] = ['ru', 'uz', 'en'];

export function ServicesScheduleTab({ onMutated }: { onMutated: () => void }) {
  const [services, setServices] = useState<AdminService[]>([]);
  const [weekly, setWeekly] = useState<WorkScheduleRow[]>([]);
  const [exceptions, setExceptions] = useState<ExceptionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const [exDate, setExDate] = useState('');
  const [exAllDay, setExAllDay] = useState(true);
  const [exStart, setExStart] = useState('14:00');
  const [exEnd, setExEnd] = useState('16:00');
  const [exReason, setExReason] = useState('');

  const [editingSrv, setEditingSrv] = useState<AdminService | null>(null);
  const [srvLocale, setSrvLocale] = useState<Locale>('ru');

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [srvs, sch] = await Promise.all([
        adminFetch<AdminService[]>('/api/admin/services'),
        adminFetch<{ weekly: WorkScheduleRow[]; exceptions: ExceptionRow[] }>('/api/admin/schedule'),
      ]);
      setServices(srvs);
      setWeekly(sch.weekly);
      setExceptions(sch.exceptions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load services/schedule');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const saveSchedule = async () => {
    setError(null);
    setMsg(null);
    try {
      await adminFetch('/api/admin/schedule', {
        method: 'PUT',
        body: JSON.stringify({
          weekly: weekly.map((w) => ({ ...w, isDemo: false })),
        }),
      });
      setMsg('Weekly schedule saved.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save schedule');
    }
  };

  const addException = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await adminFetch('/api/admin/schedule/exceptions', {
        method: 'POST',
        body: JSON.stringify({
          dateLocal: exDate,
          isClosedAllDay: exAllDay,
          startTime: exAllDay ? null : exStart,
          endTime: exAllDay ? null : exEnd,
          reason: exReason,
        }),
      });
      setExDate('');
      setExReason('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add exception');
    }
  };

  const deleteException = async (id: number) => {
    try {
      await adminFetch(`/api/admin/schedule/exceptions/${id}`, { method: 'DELETE' });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const saveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSrv) return;
    setError(null);
    setMsg(null);
    try {
      await adminFetch(`/api/admin/services/${editingSrv.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...editingSrv,
          translations: editingSrv.translations.filter((t) => t.name.trim().length > 0),
        }),
      });
      setMsg('Service updated.');
      setEditingSrv(null);
      await loadAll();
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save service');
    }
  };

  if (loading) return <div className="text-sm text-[#5B6068]">Loading services & schedule...</div>;

  const activeSrvTrans = editingSrv?.translations.find((tr) => tr.locale === srvLocale) ?? null;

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

      {/* Services */}
      <div className="bg-white border border-[#E2E2DE] p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#141619]">Services ({services.length})</h2>
        <div className="divide-y divide-[#ECECE8]">
          {services.map((s) => (
            <div key={s.id} className="py-3 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="font-medium text-sm">
                  {s.isDemo && <span className="font-mono text-xs text-[#9A4A12] mr-2">[DEMO]</span>}
                  {s.translations.find((tr) => tr.locale === 'ru')?.name || s.slug}
                </div>
                <div className="text-xs text-[#5B6068] font-mono">
                  {s.durationMinutes} min · {s.priceUzs !== null ? `${s.priceUzs} UZS` : s.priceNoteMode}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingSrv(JSON.parse(JSON.stringify(s)))}
                className="text-xs underline"
              >
                Edit Service
              </button>
            </div>
          ))}
        </div>

        {editingSrv && (
          <form onSubmit={saveService} className="p-5 bg-[#F7F7F5] border border-[#D4D4CF] space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold">Edit Service #{editingSrv.id}</h3>
              <button type="button" onClick={() => setEditingSrv(null)} className="text-xs underline">
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs text-[#52565E] mb-1">Duration (min)</label>
                <input
                  type="number"
                  min={15}
                  max={240}
                  step={15}
                  value={editingSrv.durationMinutes}
                  onChange={(e) =>
                    setEditingSrv({ ...editingSrv, durationMinutes: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CF] font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-[#52565E] mb-1">Price UZS (empty = after inspection)</label>
                <input
                  type="number"
                  min={0}
                  value={editingSrv.priceUzs ?? ''}
                  onChange={(e) =>
                    setEditingSrv({
                      ...editingSrv,
                      priceUzs: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CF] font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-[#52565E] mb-1">Price note mode</label>
                <select
                  value={editingSrv.priceNoteMode}
                  onChange={(e) =>
                    setEditingSrv({
                      ...editingSrv,
                      priceNoteMode: e.target.value as 'FIXED' | 'AFTER_INSPECTION' | 'AFTER_DIAGNOSTICS',
                    })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CF]"
                >
                  <option value="AFTER_INSPECTION">AFTER_INSPECTION</option>
                  <option value="AFTER_DIAGNOSTICS">AFTER_DIAGNOSTICS</option>
                  <option value="FIXED">FIXED</option>
                </select>
              </div>
              <div className="flex items-end pb-2 gap-4 text-xs">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={editingSrv.isDemo}
                    onChange={(e) => setEditingSrv({ ...editingSrv, isDemo: e.target.checked })}
                  />
                  <span>Demo</span>
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={editingSrv.isActive}
                    onChange={(e) => setEditingSrv({ ...editingSrv, isActive: e.target.checked })}
                  />
                  <span>Active</span>
                </label>
              </div>
            </div>

            <div className="flex gap-2">
              {LOCALES.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setSrvLocale(loc)}
                  className={`px-3 py-1 text-xs font-mono uppercase border ${
                    srvLocale === loc ? 'bg-[#141619] text-white' : 'bg-white'
                  }`}
                >
                  {loc}
                </button>
              ))}
            </div>

            {activeSrvTrans && (
              <div className="space-y-3">
                <input
                  type="text"
                  value={activeSrvTrans.name}
                  onChange={(e) =>
                    setEditingSrv({
                      ...editingSrv,
                      translations: editingSrv.translations.map((tr) =>
                        tr.locale === srvLocale ? { ...tr, name: e.target.value } : tr
                      ),
                    })
                  }
                  placeholder="Service name"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CF]"
                />
                <textarea
                  rows={2}
                  value={activeSrvTrans.description}
                  onChange={(e) =>
                    setEditingSrv({
                      ...editingSrv,
                      translations: editingSrv.translations.map((tr) =>
                        tr.locale === srvLocale ? { ...tr, description: e.target.value } : tr
                      ),
                    })
                  }
                  placeholder="Description"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CF]"
                />
                <input
                  type="text"
                  value={activeSrvTrans.supportedTools}
                  onChange={(e) =>
                    setEditingSrv({
                      ...editingSrv,
                      translations: editingSrv.translations.map((tr) =>
                        tr.locale === srvLocale ? { ...tr, supportedTools: e.target.value } : tr
                      ),
                    })
                  }
                  placeholder="Supported tools"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CF]"
                />
                <input
                  type="text"
                  value={activeSrvTrans.turnaroundNote}
                  onChange={(e) =>
                    setEditingSrv({
                      ...editingSrv,
                      translations: editingSrv.translations.map((tr) =>
                        tr.locale === srvLocale ? { ...tr, turnaroundNote: e.target.value } : tr
                      ),
                    })
                  }
                  placeholder="Turnaround note"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CF]"
                />
              </div>
            )}

            <button type="submit" className="px-5 py-2 text-xs font-medium bg-[#141619] text-white">
              Save Service
            </button>
          </form>
        )}
      </div>

      {/* Weekly Work Schedule */}
      <div className="bg-white border border-[#E2E2DE] p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-[#141619]">Weekly Workshop Schedule (Asia/Tashkent)</h2>
          <button
            type="button"
            onClick={() => void saveSchedule()}
            className="px-4 py-2 text-xs font-medium bg-[#141619] text-white"
          >
            Save Schedule
          </button>
        </div>

        <div className="space-y-2">
          {weekly.map((day, idx) => (
            <div
              key={day.dayOfWeek}
              className="grid grid-cols-2 sm:grid-cols-6 gap-3 items-center py-2 border-b border-[#F0F0EC] text-xs"
            >
              <label className="inline-flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={day.isWorking}
                  onChange={(e) =>
                    setWeekly(
                      weekly.map((d, i) => (i === idx ? { ...d, isWorking: e.target.checked } : d))
                    )
                  }
                />
                <span>{DAY_NAMES[day.dayOfWeek]}</span>
              </label>

              <input
                type="time"
                value={day.startTime}
                disabled={!day.isWorking}
                onChange={(e) =>
                  setWeekly(
                    weekly.map((d, i) => (i === idx ? { ...d, startTime: e.target.value } : d))
                  )
                }
                className="px-2 py-1.5 border border-[#D4D4CF] font-mono"
              />
              <input
                type="time"
                value={day.endTime}
                disabled={!day.isWorking}
                onChange={(e) =>
                  setWeekly(
                    weekly.map((d, i) => (i === idx ? { ...d, endTime: e.target.value } : d))
                  )
                }
                className="px-2 py-1.5 border border-[#D4D4CF] font-mono"
              />
              <input
                type="time"
                value={day.breakStart ?? ''}
                disabled={!day.isWorking}
                placeholder="Break start"
                onChange={(e) =>
                  setWeekly(
                    weekly.map((d, i) =>
                      i === idx ? { ...d, breakStart: e.target.value || null } : d
                    )
                  )
                }
                className="px-2 py-1.5 border border-[#D4D4CF] font-mono"
              />
              <input
                type="time"
                value={day.breakEnd ?? ''}
                disabled={!day.isWorking}
                placeholder="Break end"
                onChange={(e) =>
                  setWeekly(
                    weekly.map((d, i) =>
                      i === idx ? { ...d, breakEnd: e.target.value || null } : d
                    )
                  )
                }
                className="px-2 py-1.5 border border-[#D4D4CF] font-mono"
              />
              <span className="text-[#5B6068]">{day.isWorking ? 'Open' : 'Closed'}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Holidays & Blocked Intervals */}
      <div className="bg-white border border-[#E2E2DE] p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#141619]">Holidays & Blocked Dates</h2>
        <form onSubmit={addException} className="grid grid-cols-1 sm:grid-cols-6 gap-3 items-end text-xs">
          <input
            type="date"
            required
            value={exDate}
            onChange={(e) => setExDate(e.target.value)}
            className="px-3 py-2 border border-[#D4D4CF] font-mono"
          />
          <label className="inline-flex items-center gap-2 py-2">
            <input
              type="checkbox"
              checked={exAllDay}
              onChange={(e) => setExAllDay(e.target.checked)}
            />
            <span>Closed all day</span>
          </label>
          <input
            type="time"
            disabled={exAllDay}
            value={exStart}
            onChange={(e) => setExStart(e.target.value)}
            className="px-3 py-2 border border-[#D4D4CF] font-mono"
          />
          <input
            type="time"
            disabled={exAllDay}
            value={exEnd}
            onChange={(e) => setExEnd(e.target.value)}
            className="px-3 py-2 border border-[#D4D4CF] font-mono"
          />
          <input
            type="text"
            value={exReason}
            onChange={(e) => setExReason(e.target.value)}
            placeholder="Reason"
            className="px-3 py-2 border border-[#D4D4CF]"
          />
          <button type="submit" className="px-4 py-2 bg-[#141619] text-white font-medium">
            Block Date/Time
          </button>
        </form>

        <ul className="divide-y divide-[#F0F0EC] text-xs">
          {exceptions.map((ex) => (
            <li key={ex.id} className="py-2 flex items-center justify-between gap-4">
              <div>
                <span className="font-mono font-semibold mr-3">{ex.dateLocal}</span>
                <span>
                  {ex.isClosedAllDay ? 'Closed all day' : `Blocked ${ex.startTime}–${ex.endTime}`}
                </span>
                {ex.reason && <span className="text-[#5B6068] ml-2">({ex.reason})</span>}
              </div>
              <button
                type="button"
                onClick={() => void deleteException(ex.id)}
                className="text-[#9B2226] underline"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
