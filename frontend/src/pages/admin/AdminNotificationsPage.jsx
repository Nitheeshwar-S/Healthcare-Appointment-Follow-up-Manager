import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { BellRing, Mail, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';

export default function AdminNotificationsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const res = await api.get('/admin/notifications');
      setLogs(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Notification Outbox Audit Logs</h1>
          <p className="text-sm text-slate-500">Track email dispatch status, retry attempts, exponential backoff, and error reports</p>
        </div>
        <button
          onClick={fetchLogs}
          className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Logs
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400">Loading outbox logs...</div>
      ) : logs.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center text-slate-500">
          No notification outbox records generated yet.
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
          <div className="divide-y divide-slate-100">
            {logs.map((log) => (
              <div key={log.id} className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-xs">{log.subject}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                        log.status === 'SENT'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : log.status === 'FAILED'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {log.status}
                    </span>
                  </div>

                  <div className="text-xs text-slate-500">
                    To: <span className="font-semibold text-slate-700">{log.recipient}</span> • Type:{' '}
                    <span className="font-semibold text-purple-700">{log.type}</span>
                  </div>

                  {log.lastError && (
                    <div className="text-[11px] text-rose-600 font-mono bg-rose-50 p-2 rounded-lg border border-rose-200">
                      Error: {log.lastError} (Retries: {log.retryCount})
                    </div>
                  )}
                </div>

                <div className="text-right text-[11px] font-semibold text-slate-500 shrink-0">
                  <div>Queued: {new Date(log.createdAt).toLocaleString()}</div>
                  {log.sentAt && <div className="text-emerald-600">Sent: {new Date(log.sentAt).toLocaleString()}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
