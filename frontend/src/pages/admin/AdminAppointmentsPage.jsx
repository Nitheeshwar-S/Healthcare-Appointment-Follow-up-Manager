import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { CalendarCheck, Calendar, Clock, User, Stethoscope } from 'lucide-react';

export default function AdminAppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      const res = await api.get('/admin/appointments');
      setAppointments(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">All Clinic Appointments</h1>
        <p className="text-sm text-slate-500">System-wide log of patient bookings, doctor consultations, and appointment statuses</p>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400">Loading master appointment ledger...</div>
      ) : appointments.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center text-slate-500">
          No appointments recorded in system.
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
          <div className="divide-y divide-slate-100">
            {appointments.map((appt) => (
              <div key={appt.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-slate-900 text-sm">Ref: #{appt.bookingReference}</span>
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded border ${
                        appt.status === 'COMPLETED'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : appt.status === 'CANCELLED' || appt.status === 'DOCTOR_LEAVE'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-teal-50 text-teal-700 border-teal-200'
                      }`}
                    >
                      {appt.status}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600">
                    Patient: <span className="font-semibold">{appt.patient?.name}</span> ({appt.patient?.email})
                  </div>
                  <div className="text-xs text-slate-600">
                    Doctor: <span className="font-semibold">Dr. {appt.doctor?.name}</span> ({appt.doctor?.doctorProfile?.specialization})
                  </div>
                </div>

                <div className="text-right text-xs font-semibold text-slate-600">
                  <div>Date: {new Date(appt.appointmentDate).toLocaleDateString()}</div>
                  <div className="text-purple-600 font-bold">{appt.startTime} - {appt.endTime}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
