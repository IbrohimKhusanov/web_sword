import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { AdminBooking } from '../../types/store';
import { adminFetch } from './AdminApi';

export function BookingsTab() {
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reschedId, setReschedId] = useState<number | null>(null);
  const [reschedDate, setReschedDate] = useState('');
  const [reschedTime, setReschedTime] = useState('');

  const loadBookings = async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await adminFetch<AdminBooking[]>('/api/admin/bookings');
      setBookings(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBookings();
  }, []);

  const updateBooking = async (
    id: number,
    payload: { status?: string; dateLocal?: string; startTimeLocal?: string }
  ) => {
    setError(null);
    try {
      await adminFetch(`/api/admin/bookings/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setReschedId(null);
      await loadBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update booking');
    }
  };

  const retryTelegram = async (notificationId: number) => {
    try {
      await adminFetch(`/api/admin/notifications/${notificationId}/retry`, {
        method: 'POST',
      });
      await loadBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Retry failed');
    }
  };

  if (loading) return <div className="text-sm text-[#5B6068]">Loading bookings...</div>;

  return (
    <div className="space-y-4">
      {error && (
        <div role="alert" className="p-3.5 border border-[#9B2226]/40 bg-[#9B2226]/5 text-sm text-[#9B2226]">
          {error}
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="p-8 bg-white border border-[#E2E2DE] text-sm text-[#52565E]">
          No service bookings yet.
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((bk) => {
            const latestTg = bk.notifications[0];
            return (
              <div key={bk.id} className="bg-white border border-[#E2E2DE] p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ECECE8] pb-3">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-base">{bk.bookingNumber}</span>
                      <span className="font-mono text-xs text-[#5B6068]">
                        {bk.dateLocal} · {bk.startTimeLocal}–{bk.endTimeLocal} (Asia/Tashkent)
                      </span>
                    </div>
                    <div className="text-sm font-medium text-[#141619] mt-1">
                      {bk.serviceNameSnapshot}
                    </div>
                    <div className="text-xs text-[#52565E] mt-1">
                      {bk.customerName} · <span className="font-mono">{bk.customerPhone}</span>
                    </div>
                    {bk.toolModel && (
                      <div className="text-xs text-[#52565E] mt-1">Model: {bk.toolModel}</div>
                    )}
                    {bk.problemDescription && (
                      <div className="text-xs text-[#52565E] mt-1">Issue: {bk.problemDescription}</div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-semibold px-2.5 py-1 bg-[#F7F7F5] border border-[#D4D4CF]">
                      {bk.status}
                    </span>
                    {bk.status !== 'CONFIRMED' && bk.status !== 'CANCELLED' && (
                      <button
                        type="button"
                        onClick={() => void updateBooking(bk.id, { status: 'CONFIRMED' })}
                        className="px-3 py-1 bg-[#141619] text-white"
                      >
                        Confirm
                      </button>
                    )}
                    {bk.status !== 'COMPLETED' && bk.status !== 'CANCELLED' && (
                      <button
                        type="button"
                        onClick={() => void updateBooking(bk.id, { status: 'COMPLETED' })}
                        className="px-3 py-1 border border-[#D4D4CF]"
                      >
                        Complete
                      </button>
                    )}
                    {bk.status !== 'CANCELLED' && (
                      <button
                        type="button"
                        onClick={() => {
                          setReschedId(bk.id);
                          setReschedDate(bk.dateLocal);
                          setReschedTime(bk.startTimeLocal);
                        }}
                        className="px-3 py-1 border border-[#D4D4CF]"
                      >
                        Reschedule
                      </button>
                    )}
                    {bk.status !== 'CANCELLED' && (
                      <button
                        type="button"
                        onClick={() => void updateBooking(bk.id, { status: 'CANCELLED' })}
                        className="px-3 py-1 border border-[#9B2226]/40 text-[#9B2226]"
                      >
                        Cancel & Free Slot
                      </button>
                    )}
                  </div>
                </div>

                {reschedId === bk.id && (
                  <div className="p-3 bg-[#F7F7F5] border border-[#D4D4CF] flex flex-wrap items-center gap-3 text-xs">
                    <input
                      type="date"
                      value={reschedDate}
                      onChange={(e) => setReschedDate(e.target.value)}
                      className="px-2.5 py-1.5 bg-white border border-[#D4D4CF] font-mono"
                    />
                    <input
                      type="time"
                      value={reschedTime}
                      onChange={(e) => setReschedTime(e.target.value)}
                      className="px-2.5 py-1.5 bg-white border border-[#D4D4CF] font-mono"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        void updateBooking(bk.id, {
                          dateLocal: reschedDate,
                          startTimeLocal: reschedTime,
                        })
                      }
                      className="px-3 py-1.5 bg-[#141619] text-white"
                    >
                      Save New Time
                    </button>
                    <button
                      type="button"
                      onClick={() => setReschedId(null)}
                      className="underline text-[#52565E]"
                    >
                      Close
                    </button>
                  </div>
                )}

                {latestTg && (
                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="text-[#5B6068]">
                      Telegram: <span className="font-mono font-medium">{latestTg.status}</span>
                      {latestTg.lastError && ` — ${latestTg.lastError}`}
                    </div>
                    {latestTg.status !== 'SENT' && (
                      <button
                        type="button"
                        onClick={() => void retryTelegram(latestTg.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#141619] text-white"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Retry Telegram</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
