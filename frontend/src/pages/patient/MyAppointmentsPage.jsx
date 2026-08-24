import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Calendar, Clock, Stethoscope, FileText, ChevronRight, XCircle, RefreshCw } from 'lucide-react';

export default function MyAppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      const res = await api.get('/appointments');
      setAppointments(res.data || []);
    } catch (err) {
      addToast('Failed to load appointments.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) return;
    try {
      await api.post(`/appointments/${id}/cancel`, { reason: 'Cancelled by patient' });
      addToast('Appointment cancelled.', 'success');
      fetchAppointments();
    } catch (err) {
      addToast(err.message || 'Failed to cancel appointment.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">My Appointments</h1>
          <p className="text-sm text-slate-500">View upcoming bookings, past consultations, and AI follow-up summaries</p>
        </div>
        <Link
          to="/patient/doctors"
          className="bg-teal-600 hover:bg-teal-700 text-white font-bold px-4 py-2 rounded-xl text-sm transition-colors"
        >
          + Book New
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400">Loading your appointments...</div>
      ) : appointments.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center text-slate-500">
          No appointments recorded.
        </div>
      ) : (
        <div className="space-y-4">
          {appointments.map((appt) => (
            <div
              key={appt.id}
              className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                      appt.status === 'COMPLETED'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : appt.status === 'CANCELLED' || appt.status === 'DOCTOR_LEAVE'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-teal-50 text-teal-700 border-teal-200'
                    }`}
                  >
                    {appt.status}
                  </span>
                  <span className="text-xs font-mono text-slate-400">Ref: {appt.bookingReference}</span>
                </div>

                <h3 className="font-bold text-lg text-slate-900">Dr. {appt.doctor?.name}</h3>
                <p className="text-xs text-slate-500">{appt.doctor?.doctorProfile?.specialization || 'General Care'}</p>

                <div className="flex items-center gap-4 text-xs font-semibold text-slate-600 pt-1">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-teal-600" /> {new Date(appt.appointmentDate).toLocaleDateString()}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-teal-600" /> {appt.startTime} - {appt.endTime}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                {['CONFIRMED', 'PENDING', 'RESCHEDULED'].includes(appt.status) && (
                  <button
                    onClick={() => handleCancel(appt.id)}
                    className="px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl border border-rose-200"
                  >
                    Cancel
                  </button>
                )}
                <Link
                  to={`/patient/appointments/${appt.id}`}
                  className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-colors flex items-center gap-1.5"
                >
                  View Details & AI Summary <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
