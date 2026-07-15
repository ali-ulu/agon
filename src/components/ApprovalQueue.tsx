import { useState, useEffect, useCallback } from 'react';
import { CheckCircle, XCircle, Clock, RefreshCw, ShieldAlert } from 'lucide-react';
import { fetchJSON, toErrorMessage } from '../lib/api';
import type { ApprovalQueueItem } from '../lib/api';

const SEVERITY_COLOR: Record<string, string> = {
  CRITICAL: 'text-red-400',
  HIGH: 'text-orange-400',
  MEDIUM: 'text-yellow-400',
  LOW: 'text-blue-400',
  INFO: 'text-gray-400',
};

export default function ApprovalQueue() {
  const [items, setItems] = useState<ApprovalQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acting, setActing] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await fetchJSON<ApprovalQueueItem[]>('/approval-queue?status=PENDING');
      setItems(data);
    } catch (err) {
      setError(toErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => { void load(); });
    const interval = window.setInterval(() => { void load(); }, 30_000);
    return () => window.clearInterval(interval);
  }, [load]);

  async function act(id: number, action: 'APPROVE' | 'REJECT') {
    setActing(id);
    try {
      await fetchJSON('/approval-queue', {
        method: 'POST',
        body: JSON.stringify({ id, action }),
      });
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(toErrorMessage(err));
    } finally {
      setActing(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        <RefreshCw className="animate-spin mr-2" size={16} />
        Loading queue…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-100 flex items-center gap-2">
          <ShieldAlert size={18} className="text-yellow-400" />
          APPROVAL QUEUE
          {items.length > 0 && (
            <span className="ml-2 bg-yellow-500 text-black text-xs font-bold px-2 py-0.5 rounded-full">
              {items.length}
            </span>
          )}
        </h2>
        <button
          onClick={() => { void load(); }}
          className="text-gray-400 hover:text-gray-100 transition-colors"
          title="Refresh"
        >
          <RefreshCw size={14} />
        </button>
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-700 text-red-300 text-sm px-4 py-3 rounded-lg flex items-center justify-between">
          {error}
          <button onClick={() => { void load(); }} className="text-red-400 hover:text-red-200 ml-4 underline text-xs">
            Retry
          </button>
        </div>
      )}

      {items.length === 0 && !error ? (
        <div className="flex flex-col items-center justify-center h-48 text-gray-500 border border-gray-800 rounded-xl bg-gray-900/40">
          <CheckCircle size={32} className="mb-3 text-green-600" />
          <p className="text-sm">No pending reviews</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-800">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-400 uppercase bg-gray-800/60">
              <tr>
                <th className="px-4 py-3">Event Type</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Risk</th>
                <th className="px-4 py-3">IP</th>
                <th className="px-4 py-3 max-w-xs">Message</th>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {items.map((item) => (
                <tr key={item.id} className="bg-gray-900 hover:bg-gray-800/50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-gray-200">{item.event_type ?? '—'}</td>
                  <td className={`px-4 py-3 font-semibold text-xs ${SEVERITY_COLOR[item.severity ?? ''] ?? 'text-gray-400'}`}>
                    {item.severity ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-orange-300 font-mono">{item.risk_score ?? '—'}</td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-400">{item.ip ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-300 max-w-xs truncate" title={item.message}>
                    {item.message ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">
                    <Clock size={10} className="inline mr-1" />
                    {item.created_at ? new Date(item.created_at).toLocaleTimeString() : '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex gap-2 justify-end">
                      <button
                        disabled={acting === item.id}
                        onClick={() => void act(item.id, 'APPROVE')}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-900/40 hover:bg-green-800/60 text-green-400 hover:text-green-300 text-xs font-medium border border-green-800 transition-colors disabled:opacity-40"
                      >
                        <CheckCircle size={12} />
                        APPROVE
                      </button>
                      <button
                        disabled={acting === item.id}
                        onClick={() => void act(item.id, 'REJECT')}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-900/40 hover:bg-red-800/60 text-red-400 hover:text-red-300 text-xs font-medium border border-red-800 transition-colors disabled:opacity-40"
                      >
                        <XCircle size={12} />
                        REJECT
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
