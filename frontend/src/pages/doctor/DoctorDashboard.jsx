import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  Calendar,
  Clock,
  User,
  Stethoscope,
  Brain,
  FileText,
  AlertTriangle,
  ChevronRight,
  CheckCircle2,
  HelpCircle,
} from 'lucide-react';

export default function DoctorDashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDoctorAppointments();
  }, []);

  const fetchDoctorAppointments = async () => {
    try {
      const res = await api.get('/appointments');
      setAppointments(res.data || []);
    } catch (err) {
      console.error('Error fetching doctor schedule:', err);
    } finally {
      setLoading(false);
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const todayAppointments = appointments.filter(
    (a) => a.appointmentDate.split('T')[0] === todayStr && ['CONFIRMED', 'PENDING', 'RESCHEDULED'].includes(a.status)
  );

  const pendingConsultations = appointments.filter(
    (a) => ['CONFIRMED', 'PENDING', 'RESCHEDULED'].includes(a.status)
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-teal-900 text-white p-8 rounded-3xl shadow-xl flex items-center justify-between">
        <div className="space-y-2">
          <span className="bg-indigo-800/80 text-indigo-200 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
            Physician Portal
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight">Dr. {user?.name}</h1>
          <p className="text-indigo-200 text-sm">
            Review patient symptoms, AI pre-visit intake summaries, and complete clinical consultations.
          </p>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{todayAppointments.length}</div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Today's Appointments</div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center font-bold">
            <Stethoscope className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{pendingConsultations.length}</div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Pending Consultations</div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">
              {appointments.filter((a) => a.status === 'COMPLETED').length}
            </div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Completed Consultations</div>
          </div>
        </div>
      </div>

      {/* Today's Schedule & AI Pre-visit Summaries List */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-indigo-600" /> Scheduled Patient Consultations
        </h2>

        {loading ? (
          <div className="text-center py-8 text-slate-400">Loading consultations...</div>
        ) : pendingConsultations.length === 0 ? (
          <div className="text-center py-8 text-slate-500 text-sm">No pending patient appointments scheduled.</div>
        ) : (
          <div className="space-y-4">
            {pendingConsultations.map((appt) => {
              const preSum = appt.preVisitSummary;
              return (
                <div
                  key={appt.id}
                  className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-colors space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/60 pb-3">
                    <div>
                      <div className="font-bold text-slate-900 text-base flex items-center gap-2">
                        <span>Patient: {appt.patient?.name}</span>
                        <span className="text-xs font-mono text-slate-400">Ref: {appt.bookingReference}</span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {new Date(appt.appointmentDate).toLocaleDateString()} •{' '}
                        <span className="font-bold text-indigo-600">{appt.startTime} - {appt.endTime}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {preSum?.urgencyLevel && (
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-md border ${
                            preSum.urgencyLevel === 'High'
                              ? 'bg-rose-100 text-rose-800 border-rose-300'
                              : preSum.urgencyLevel === 'Medium'
                              ? 'bg-amber-100 text-amber-800 border-amber-300'
                              : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          }`}
                        >
                          {preSum.urgencyLevel} Urgency
                        </span>
                      )}

                      <Link
                        to={`/doctor/consultation/${appt.id}`}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition-colors flex items-center gap-1 shadow-md shadow-indigo-600/20"
                      >
                        Start Consultation <ChevronRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>

                  {/* AI Intake Summary Snippet */}
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200 text-xs space-y-2">
                    <div className="flex items-center gap-1.5 font-bold text-slate-800">
                      <Brain className="w-4 h-4 text-indigo-600" /> AI Intake Summary:
                    </div>
                    <div className="text-slate-700">
                      <span className="font-semibold">Chief Complaint:</span>{' '}
                      {preSum?.chiefComplaint || appt.symptoms?.mainSymptoms || 'Not summarized'}
                    </div>

                    {preSum?.suggestedQuestions && (
                      <div className="pt-1 text-slate-600">
                        <span className="font-semibold text-slate-800 flex items-center gap-1">
                          <HelpCircle className="w-3 h-3 text-indigo-500" /> Suggested Intake Questions:
                        </span>
                        <ul className="list-disc pl-4 space-y-0.5 mt-0.5 text-[11px]">
                          {JSON.parse(JSON.stringify(preSum.suggestedQuestions)).slice(0, 3).map((q, idx) => (
                            <li key={idx}>{q}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
