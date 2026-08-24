import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Pill, Clock, CheckCircle2, AlertCircle, Calendar } from 'lucide-react';

export default function PrescriptionsPage() {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReminders();
  }, []);

  const fetchReminders = async () => {
    try {
      const res = await api.get('/patient/reminders').catch(() => ({ data: [] }));
      setReminders(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Prescriptions & Medication Schedule</h1>
        <p className="text-sm text-slate-500">Track medication dosages, frequency timings, and scheduled reminder alerts</p>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400">Loading medication schedule...</div>
      ) : reminders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center text-slate-500 space-y-2">
          <Pill className="w-10 h-10 text-slate-300 mx-auto" />
          <div className="font-bold text-slate-800 text-base">No Active Medication Reminders</div>
          <p className="text-xs text-slate-400">
            Once a doctor completes a consultation with prescribed medications, your daily schedules appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <Clock className="w-5 h-5 text-teal-600" /> Scheduled Dose Reminders
            </h3>
            <div className="divide-y divide-slate-100">
              {reminders.map((rem) => (
                <div key={rem.id} className="py-3.5 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="font-bold text-slate-900 text-sm">
                      {rem.prescription?.medicationName} ({rem.prescription?.dosage})
                    </div>
                    <div className="text-xs text-slate-500">
                      Frequency: {rem.prescription?.frequency} • Scheduled:{' '}
                      <span className="font-semibold text-slate-700">
                        {new Date(rem.scheduledAt).toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                      rem.status === 'SENT'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {rem.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
