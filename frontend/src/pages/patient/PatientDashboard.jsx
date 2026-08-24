import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  Calendar,
  Clock,
  User,
  Stethoscope,
  Pill,
  Brain,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  CalendarCheck,
} from 'lucide-react';

export default function PatientDashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [apptsRes, remRes] = await Promise.all([
          api.get('/appointments'),
          api.get('/patient/reminders').catch(() => ({ data: [] })),
        ]);
        setAppointments(apptsRes.data || []);
        setReminders(remRes.data || []);
      } catch (err) {
        console.error('Error loading patient dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const upcomingAppointments = appointments.filter(
    (a) => ['CONFIRMED', 'PENDING', 'RESCHEDULED'].includes(a.status)
  );

  const nextAppt = upcomingAppointments[0];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="gradient-brand text-white p-8 rounded-3xl shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="space-y-2 max-w-xl z-10">
          <span className="bg-white/20 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
            Patient Portal
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight">Welcome back, {user?.name}!</h1>
          <p className="text-teal-100 text-sm">
            Manage your medical appointments, symptom reports, AI pre & post visit summaries, and medication schedules.
          </p>
        </div>
        <Link
          to="/patient/doctors"
          className="z-10 bg-white text-teal-800 font-bold px-5 py-3 rounded-2xl shadow-lg hover:bg-teal-50 transition-colors flex items-center gap-2 text-sm shrink-0"
        >
          <Stethoscope className="w-4 h-4 text-teal-600" /> Book New Consultation
        </Link>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center font-bold">
            <CalendarCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{upcomingAppointments.length}</div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Upcoming Appointments</div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
            <Pill className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{reminders.length}</div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Scheduled Dose Reminders</div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
            <Brain className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">
              {appointments.filter((a) => a.consultation?.postVisitSummary).length}
            </div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">AI Post-Visit Summaries</div>
          </div>
        </div>
      </div>

      {/* Next Appointment Feature Card */}
      {nextAppt ? (
        <div className="bg-white p-6 rounded-3xl border border-teal-200 shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-teal-700 uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-teal-600" /> Next Upcoming Consultation
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-teal-100 text-teal-800 border border-teal-300">
              {nextAppt.status}
            </span>
          </div>

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pt-2">
            <div>
              <h3 className="text-xl font-bold text-slate-900">Dr. {nextAppt.doctor?.name}</h3>
              <p className="text-sm text-slate-500">{nextAppt.doctor?.doctorProfile?.specialization || 'General Care'}</p>
              <div className="flex items-center gap-4 text-sm text-slate-700 mt-2">
                <span className="font-semibold">{new Date(nextAppt.appointmentDate).toLocaleDateString()}</span>
                <span>•</span>
                <span className="font-semibold">{nextAppt.startTime} - {nextAppt.endTime}</span>
                <span>•</span>
                <span className="text-xs text-slate-500 font-mono">Ref: {nextAppt.bookingReference}</span>
              </div>
            </div>

            <Link
              to={`/patient/appointments/${nextAppt.id}`}
              className="bg-teal-600 hover:bg-teal-700 text-white font-semibold px-4 py-2.5 rounded-xl text-sm transition-colors flex items-center gap-2"
            >
              View Appointment Details <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center space-y-3">
          <Calendar className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-lg font-bold text-slate-900">No Upcoming Appointments</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            You currently have no scheduled appointments. Search our specialist directory to book a doctor.
          </p>
          <Link
            to="/patient/doctors"
            className="inline-flex items-center gap-2 bg-teal-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-teal-700"
          >
            Find a Doctor
          </Link>
        </div>
      )}

      {/* Recent Consultation History Grid */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900">Appointment History</h3>
          <Link to="/patient/appointments" className="text-sm font-bold text-teal-600 hover:underline">
            View All
          </Link>
        </div>

        {appointments.length === 0 ? (
          <div className="text-center py-6 text-slate-500 text-sm">No appointment records found.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {appointments.slice(0, 5).map((appt) => (
              <div key={appt.id} className="py-3.5 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-slate-900 text-sm">Dr. {appt.doctor?.name}</div>
                  <div className="text-xs text-slate-500">
                    {new Date(appt.appointmentDate).toLocaleDateString()} at {appt.startTime}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                    appt.status === 'COMPLETED'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : appt.status === 'CANCELLED' || appt.status === 'DOCTOR_LEAVE'
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : 'bg-teal-50 text-teal-700 border-teal-200'
                  }`}>
                    {appt.status}
                  </span>
                  <Link
                    to={`/patient/appointments/${appt.id}`}
                    className="text-xs font-bold text-teal-600 hover:underline"
                  >
                    Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
