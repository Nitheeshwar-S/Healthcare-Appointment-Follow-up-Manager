import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Search,
  CalendarCheck,
  Pill,
  Calendar,
  User,
  CheckSquare,
  Users,
  Stethoscope,
  Clock,
  CalendarOff,
  BellRing,
} from 'lucide-react';

export default function Sidebar() {
  const { isPatient, isDoctor, isAdmin } = useAuth();

  const patientLinks = [
    { to: '/patient/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/patient/doctors', icon: Search, label: 'Find Doctors' },
    { to: '/patient/appointments', icon: CalendarCheck, label: 'My Appointments' },
    { to: '/patient/prescriptions', icon: Pill, label: 'Prescriptions & Reminders' },
    { to: '/patient/calendar', icon: Calendar, label: 'Google Calendar' },
    { to: '/patient/profile', icon: User, label: 'Profile' },
  ];

  const doctorLinks = [
    { to: '/doctor/dashboard', icon: LayoutDashboard, label: 'Today\'s Schedule' },
    { to: '/doctor/history', icon: CheckSquare, label: 'Past Consultations' },
    { to: '/doctor/calendar', icon: Calendar, label: 'Google Calendar' },
    { to: '/doctor/profile', icon: User, label: 'Doctor Profile' },
  ];

  const adminLinks = [
    { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Overview' },
    { to: '/admin/doctors', icon: Stethoscope, label: 'Doctors & Working Hours' },
    { to: '/admin/leave', icon: CalendarOff, label: 'Doctor Leave & Conflicts' },
    { to: '/admin/appointments', icon: CalendarCheck, label: 'All Appointments' },
    { to: '/admin/patients', icon: Users, label: 'Registered Patients' },
    { to: '/admin/notifications', icon: BellRing, label: 'Notification Logs' },
  ];

  const links = isPatient ? patientLinks : isDoctor ? doctorLinks : isAdmin ? adminLinks : [];

  return (
    <aside className="w-64 bg-white border-r border-slate-200 min-h-[calc(100vh-4rem)] p-4 shrink-0 hidden md:block">
      <div className="space-y-1">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all ${
                  isActive
                    ? 'bg-teal-50 text-teal-700 shadow-sm border border-teal-200/60 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{link.label}</span>
            </NavLink>
          );
        })}
      </div>
    </aside>
  );
}
