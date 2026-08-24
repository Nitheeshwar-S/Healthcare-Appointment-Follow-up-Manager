import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Stethoscope, Calendar, Clock, CheckCircle2, FileText, Pill } from 'lucide-react';

export default function DoctorHistoryPage() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const res = await api.get('/appointments');
      setAppointments((res.data || []).filter((a) => a.status === 'COMPLETED'));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Completed Consultation History</h1>
        <p className="text-sm text-slate-500">View past patient diagnoses, clinical notes, and generated post-visit guides</p>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400">Loading consultation archive...</div>
      ) : appointments.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center text-slate-500">
          No completed consultations in record.
        </div>
      ) : (
        <div className="space-y-4">
          {appointments.map((appt) => (
            <div key={appt.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-bold text-lg text-slate-900">Patient: {appt.patient?.name}</h3>
                  <div className="text-xs text-slate-500">
                    Consultation Date: {new Date(appt.appointmentDate).toLocaleDateString()} at {appt.startTime}
                  </div>
                </div>
                <span className="text-xs font-mono text-slate-400">Ref: {appt.bookingReference}</span>
              </div>

              {appt.consultation && (
                <div className="space-y-2 text-xs text-slate-700 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div><span className="font-bold text-slate-900">Diagnosis:</span> {appt.consultation.diagnosis || 'None'}</div>
                  <div><span className="font-bold text-slate-900">Clinical Notes:</span> {appt.consultation.clinicalNotes}</div>
                  <div><span className="font-bold text-slate-900">Follow-up:</span> {appt.consultation.followUpInstructions || 'None'}</div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
