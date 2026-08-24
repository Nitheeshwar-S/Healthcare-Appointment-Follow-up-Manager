import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { CalendarOff, AlertTriangle, CheckCircle2, User, Clock, Bell } from 'lucide-react';

export default function AdminLeavePage() {
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [leaveDate, setLeaveDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split('T')[0];
  });
  const [reason, setReason] = useState('');
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const { addToast } = useToast();

  useEffect(() => {
    fetchDoctors();
  }, []);

  const fetchDoctors = async () => {
    try {
      const res = await api.get('/doctors');
      setDoctors(res.data || []);
      if (res.data?.length > 0) {
        setSelectedDoctorId(res.data[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmitLeave = async (e) => {
    e.preventDefault();
    if (!selectedDoctorId) {
      addToast('Please select a doctor.', 'error');
      return;
    }

    setSubmitting(true);
    setResult(null);
    try {
      const res = await api.post(`/admin/doctors/${selectedDoctorId}/leave`, {
        leaveDate,
        reason,
      });

      setResult(res.data);
      addToast(res.message || 'Leave logged and affected patients notified.', 'success');
    } catch (err) {
      addToast(err.message || 'Failed to process doctor leave.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Doctor Leave & Conflict Resolution Engine</h1>
        <p className="text-sm text-slate-500">Apply doctor leave dates, automatically detect scheduled appointment conflicts, and trigger outbox notifications</p>
      </div>

      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        <form onSubmit={handleSubmitLeave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Select Doctor
              </label>
              <select
                value={selectedDoctorId}
                onChange={(e) => setSelectedDoctorId(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-300 text-sm font-semibold bg-white outline-none"
              >
                {doctors.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    Dr. {doc.name} ({doc.specialization})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Leave Date
              </label>
              <input
                type="date"
                required
                value={leaveDate}
                onChange={(e) => setLeaveDate(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 text-sm font-semibold outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Reason for Absence
            </label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Attending Cardiology World Congress Symposium"
              className="w-full p-3 rounded-xl border border-slate-300 text-sm outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-2xl font-bold text-white bg-purple-600 hover:bg-purple-700 shadow-lg shadow-purple-600/20 transition-all flex items-center justify-center gap-2 text-sm"
          >
            {submitting ? (
              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            ) : (
              <>
                <CalendarOff className="w-5 h-5" /> Schedule Doctor Leave & Resolve Conflicts
              </>
            )}
          </button>
        </form>

        {/* Affected Appointments Results Report */}
        {result && (
          <div className="pt-6 border-t border-slate-100 space-y-4">
            <div className="bg-amber-50 p-4 rounded-2xl border border-amber-200 text-amber-900 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                <span>Leave Conflict Resolution Summary</span>
              </div>
              <span className="bg-amber-200 text-amber-900 font-extrabold px-3 py-1 rounded-full text-xs">
                {result.affectedAppointmentCount} Appointments Affected
              </span>
            </div>

            {result.affectedAppointments?.length > 0 ? (
              <div className="space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Affected Patient Appointments (Marked DOCTOR_LEAVE & Notified via Email):
                </div>

                <div className="divide-y divide-slate-100 bg-slate-50 rounded-2xl border border-slate-200 p-4">
                  {result.affectedAppointments.map((appt) => (
                    <div key={appt.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-slate-900">{appt.patientName}</div>
                        <div className="text-slate-500">Email: {appt.patientEmail} • Time: {appt.startTime}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-slate-400">Ref: {appt.bookingReference}</span>
                        <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold border border-rose-300">
                          {appt.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-500 text-center py-2">
                No existing patient appointments were scheduled on {leaveDate}. Doctor is now blocked for new bookings on this date.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
