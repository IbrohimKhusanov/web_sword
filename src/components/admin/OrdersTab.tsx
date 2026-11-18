import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { formatUzs } from '../../shared/validation';
import type { AdminOrder } from '../../types/store';
import { adminFetch } from './AdminApi';

const ORDER_STATUSES = ['NEW', 'CONFIRMED', 'SHIPPED', 'COMPLETED', 'CANCELLED'];

export function OrdersTab() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await adminFetch<AdminOrder[]>('/api/admin/orders');
      setOrders(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders();
  }, []);

  const updateStatus = async (orderId: number, status: string) => {
    try {
      await adminFetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  const retryTelegram = async (notificationId: number) => {
    try {
      await adminFetch(`/api/admin/notifications/${notificationId}/retry`, {
        method: 'POST',
      });
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Retry failed');
    }
  };

  if (loading) return <div className="text-sm text-[#5B6068]">Loading orders...</div>;

  return (
    <div className="space-y-4">
      {error && (
        <div role="alert" className="p-3.5 border border-[#9B2226]/40 bg-[#9B2226]/5 text-sm text-[#9B2226]">
          {error}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="p-8 bg-white border border-[#E2E2DE] text-sm text-[#52565E]">
          No orders have been placed yet.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const latestTg = order.notifications[0];
            return (
              <div key={order.id} className="bg-white border border-[#E2E2DE] p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ECECE8] pb-3">
                  <div>
                    <div className="font-mono font-bold text-base text-[#141619]">
                      {order.orderNumber}
                    </div>
                    <div className="text-xs text-[#5B6068] mt-0.5">
                      {order.customerName} · <span className="font-mono">{order.customerPhone}</span> ·{' '}
                      {order.deliveryMethod}
                    </div>
                    {order.deliveryMethod === 'DELIVERY' && (
                      <div className="text-xs text-[#52565E] mt-1">
                        {[order.region, order.city, order.address].filter(Boolean).join(', ')}
                      </div>
                    )}
                    {order.comment && (
                      <div className="text-xs text-[#52565E] mt-1">Comment: {order.comment}</div>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-mono tabular-nums font-bold text-sm">
                      {formatUzs(order.totalUzs)}
                    </span>
                    <select
                      aria-label={`Status for ${order.orderNumber}`}
                      value={order.status}
                      onChange={(e) => void updateStatus(order.id, e.target.value)}
                      className="px-2.5 py-1.5 text-xs bg-[#F7F7F5] border border-[#D4D4CF] font-mono"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <ul className="text-xs space-y-1 text-[#141619]">
                  {order.items.map((item) => (
                    <li key={item.id} className="flex justify-between">
                      <span>
                        <span className="font-mono text-[#5B6068]">{item.productSkuSnapshot}</span> ·{' '}
                        {item.productNameSnapshot} × {item.quantity}
                      </span>
                      <span className="font-mono tabular-nums">{formatUzs(item.lineTotalUzs)}</span>
                    </li>
                  ))}
                </ul>

                {latestTg && (
                  <div className="pt-2 border-t border-[#ECECE8] flex flex-wrap items-center justify-between gap-3 text-xs">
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
