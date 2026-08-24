import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import {
  Users,
  Stethoscope,
  CalendarCheck,
  XCircle,
  CalendarOff,
  AlertTriangle,
  BellRing,
  ArrowRight,
  Shield,
} from 'lucide-react';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await api.get('/admin/dashboard');
      setStats(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-gradient-to-r from-purple-900 via-slate-900 to-indigo-900 text-white p-8 rounded-3xl shadow-xl flex items-center justify-between">
        <div className="space-y-2">
          <span className="bg-purple-800/80 text-purple-200 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
            System Administration
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight">Admin Operations Center</h1>
          <p className="text-purple-200 text-sm">
            Manage medical staff, working hours, doctor leave conflicts, and system notification outbox logs.
          </p>
        </div>
      </div>

      {/* Stats Cards Grid */}
      {loading ? (
        <div className="text-center py-12 text-slate-400">Loading system metrics...</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
              <Stethoscope className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900">{stats?.totalDoctors || 0}</div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Doctors</div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900">{stats?.totalPatients || 0}</div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Registered Patients</div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center font-bold">
              <CalendarCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900">{stats?.upcomingAppointments || 0}</div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Upcoming Appointments</div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
              <XCircle className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900">{stats?.cancelledAppointments || 0}</div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Cancelled Appointments</div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
              <CalendarOff className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900">{stats?.leaveConflicts || 0}</div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Doctor Leave Conflicts</div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-red-100 text-red-700 flex items-center justify-center font-bold">
              <BellRing className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900">{stats?.notificationFailures || 0}</div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Notification Failures</div>
            </div>
          </div>
        </div>
      )}

      {/* Admin Action Shortcuts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
        <Link
          to="/admin/doctors"
          className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-all group space-y-2"
        >
          <div className="font-bold text-slate-900 text-base flex items-center justify-between">
            <span>Manage Doctors & Schedules</span>
            <ArrowRight className="w-4 h-4 text-purple-600 group-hover:translate-x-1 transition-transform" />
          </div>
          <p className="text-xs text-slate-500">Create new doctor accounts, configure working hours and slot durations.</p>
        </Link>

        <Link
          to="/admin/leave"
          className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-all group space-y-2"
        >
          <div className="font-bold text-slate-900 text-base flex items-center justify-between">
            <span>Doctor Leave & Conflict Engine</span>
            <ArrowRight className="w-4 h-4 text-purple-600 group-hover:translate-x-1 transition-transform" />
          </div>
          <p className="text-xs text-slate-500">Mark doctor leave dates, automatically update affected appointments and queue patient alerts.</p>
        </Link>

        <Link
          to="/admin/notifications"
          className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-all group space-y-2"
        >
          <div className="font-bold text-slate-900 text-base flex items-center justify-between">
            <span>Notification Outbox Logs</span>
            <ArrowRight className="w-4 h-4 text-purple-600 group-hover:translate-x-1 transition-transform" />
          </div>
          <p className="text-xs text-slate-500">Inspect outbox status, email delivery logs, retry counts, and errors.</p>
        </Link>
      </div>
    </div>
  );
}
