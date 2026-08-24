import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  Activity,
  CalendarCheck,
  Brain,
  ShieldCheck,
  Clock,
  Sparkles,
  ArrowRight,
  User,
  Stethoscope,
  Shield,
  Calendar,
  Bell,
  CheckCircle2,
} from 'lucide-react';

export default function LandingPage() {
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const demoLogin = async (email, role, path) => {
    try {
      await login(email, 'Password123!');
      addToast(`Logged in as ${role} demo user!`, 'success');
      navigate(path);
    } catch (err) {
      addToast(err.message || 'Demo login failed', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-brand flex items-center justify-center text-white shadow-md shadow-teal-500/20">
              <Activity className="w-6 h-6" />
            </div>
            <span className="font-bold text-xl tracking-tight">CareSync</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm font-semibold text-slate-700 hover:text-teal-600 px-3 py-2">
              Sign In
            </Link>
            <Link
              to="/register"
              className="text-sm font-semibold text-white gradient-brand px-4 py-2 rounded-xl shadow-md shadow-teal-500/20 hover:opacity-95"
            >
              Register Patient
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 bg-gradient-to-b from-teal-50/60 via-slate-50 to-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-100/80 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-teal-600" /> AI-Powered Clinical Follow-up Engine
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight">
              Seamless Healthcare Appointments & <span className="text-teal-600">Smart AI Follow-ups</span>
            </h1>

            <p className="text-lg text-slate-600 leading-relaxed">
              Connect patients, doctors, and clinic administrators with conflict-free scheduling, AI pre-visit intake summaries, clinical consultation notes, and automated medication reminders.
            </p>

            {/* Demo Quick Logins */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xl space-y-4 text-left">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider text-center">
                Instant Role-Based Demo Portals (One-Click Login)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  onClick={() => demoLogin('john.doe@example.com', 'Patient', '/patient/dashboard')}
                  className="flex items-center justify-between p-3.5 rounded-xl border border-teal-200 bg-teal-50/50 hover:bg-teal-100/80 transition-all text-left group"
                >
                  <div>
                    <div className="font-bold text-teal-900 text-sm flex items-center gap-1.5">
                      <User className="w-4 h-4 text-teal-600" /> Patient Portal
                    </div>
                    <div className="text-xs text-teal-700">john.doe@example.com</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-teal-600 group-hover:translate-x-1 transition-transform" />
                </button>

                <button
                  onClick={() => demoLogin('dr.jenkins@healthcare.com', 'Doctor', '/doctor/dashboard')}
                  className="flex items-center justify-between p-3.5 rounded-xl border border-indigo-200 bg-indigo-50/50 hover:bg-indigo-100/80 transition-all text-left group"
                >
                  <div>
                    <div className="font-bold text-indigo-900 text-sm flex items-center gap-1.5">
                      <Stethoscope className="w-4 h-4 text-indigo-600" /> Doctor Portal
                    </div>
                    <div className="text-xs text-indigo-700">dr.jenkins@healthcare.com</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-indigo-600 group-hover:translate-x-1 transition-transform" />
                </button>

                <button
                  onClick={() => demoLogin('admin@healthcare.com', 'Admin', '/admin/dashboard')}
                  className="flex items-center justify-between p-3.5 rounded-xl border border-purple-200 bg-purple-50/50 hover:bg-purple-100/80 transition-all text-left group"
                >
                  <div>
                    <div className="font-bold text-purple-900 text-sm flex items-center gap-1.5">
                      <Shield className="w-4 h-4 text-purple-600" /> Admin Portal
                    </div>
                    <div className="text-xs text-purple-700">admin@healthcare.com</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-purple-600 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Cards Grid */}
      <section className="py-16 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-bold text-slate-900">Architected for Clinical Safety & Concurrency</h2>
            <p className="text-slate-600 mt-2">Built with PostgreSQL transactions, row locking, and outbox reliability.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50 hover:shadow-md transition-shadow space-y-3">
              <div className="w-12 h-12 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center font-bold">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-slate-900">Double-Booking Prevention</h3>
              <p className="text-sm text-slate-600">
                Database-level atomic transactions enforce zero schedule conflicts under concurrent booking spikes.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50 hover:shadow-md transition-shadow space-y-3">
              <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-slate-900">5-Minute Temporary Hold</h3>
              <p className="text-sm text-slate-600">
                Reserves selected appointment slots temporarily while patients provide symptoms and details.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50 hover:shadow-md transition-shadow space-y-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                <Brain className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-slate-900">AI Pre & Post Summaries</h3>
              <p className="text-sm text-slate-600">
                Structured urgency classification, chief complaints, suggested questions, and patient-friendly post-visit guides.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50 hover:shadow-md transition-shadow space-y-3">
              <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                <Bell className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-slate-900">Medication Reminders</h3>
              <p className="text-sm text-slate-600">
                Automatically calculates dose timing schedules from doctor prescriptions with background notification retries.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50 hover:shadow-md transition-shadow space-y-3">
              <div className="w-12 h-12 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                <Calendar className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-slate-900">Google Calendar OAuth</h3>
              <p className="text-sm text-slate-600">
                Syncs confirmed, rescheduled, or cancelled consultations directly to Google Calendar for patients & doctors.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50 hover:shadow-md transition-shadow space-y-3">
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-slate-900">Admin Doctor Leave Engine</h3>
              <p className="text-sm text-slate-600">
                Automatically detects existing appointment conflicts when a doctor takes leave, notifies patients, and handles calendar sync.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto py-8 bg-slate-900 text-slate-400 text-center text-sm border-t border-slate-800">
        CareSync Healthcare Appointment & Follow-up Manager &copy; 2026. All Rights Reserved.
      </footer>
    </div>
  );
}
