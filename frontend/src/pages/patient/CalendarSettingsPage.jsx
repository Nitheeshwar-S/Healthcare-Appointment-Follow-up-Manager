import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Calendar, CheckCircle2, ExternalLink, ShieldCheck } from 'lucide-react';

export default function CalendarSettingsPage() {
  const [connectUrl, setConnectUrl] = useState(null);
  const [configured, setConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  useEffect(() => {
    fetchConnectUrl();
  }, []);

  const fetchConnectUrl = async () => {
    try {
      const res = await api.get('/calendar/google/connect');
      setConfigured(res.configured);
      setConnectUrl(res.url);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = () => {
    if (connectUrl) {
      window.open(connectUrl, '_blank', 'width=600,height=700');
    } else {
      addToast('Google Calendar Client ID is not configured in .env environment variables.', 'info');
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Google Calendar Synchronization</h1>
        <p className="text-sm text-slate-500">Automatically sync confirmed healthcare consultations to your personal Google Calendar</p>
      </div>

      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6 text-center">
        <div className="w-16 h-16 rounded-3xl bg-teal-100 text-teal-700 mx-auto flex items-center justify-center font-bold">
          <Calendar className="w-8 h-8" />
        </div>

        <div className="space-y-2 max-w-md mx-auto">
          <h3 className="font-bold text-xl text-slate-900">Connect Google Calendar</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            When authorized, CareSync creates events for new consultations, updates rescheduled times, and removes cancelled appointments automatically.
          </p>
        </div>

        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs text-slate-600 text-left space-y-2">
          <div className="font-bold text-slate-800 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-teal-600" /> OAuth 2.0 Security Guarantees:
          </div>
          <ul className="list-disc pl-5 space-y-1">
            <li>Tokens stored with AES encryption in database.</li>
            <li>Tokens never exposed to client-side scripts.</li>
            <li>Sync failures never cause appointment bookings to fail.</li>
          </ul>
        </div>

        <button
          onClick={handleConnect}
          className="w-full py-3.5 rounded-2xl font-bold text-white gradient-brand shadow-lg shadow-teal-600/25 hover:opacity-95 transition-opacity flex items-center justify-center gap-2 text-sm"
        >
          <ExternalLink className="w-4 h-4" /> Authorize Google Calendar Sync
        </button>
      </div>
    </div>
  );
}
