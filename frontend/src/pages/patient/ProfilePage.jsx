import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { User, Mail, Phone, Calendar, Shield } from 'lucide-react';

export default function ProfilePage() {
  const { user } = useAuth();

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">User Profile</h1>
        <p className="text-sm text-slate-500">View registered personal information and role details</p>
      </div>

      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl gradient-brand text-white flex items-center justify-center font-bold text-2xl shadow-lg shadow-teal-500/20">
            {user?.name?.charAt(0) || 'U'}
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">{user?.name}</h2>
            <span className="inline-block px-3 py-0.5 rounded-full text-xs font-bold bg-teal-100 text-teal-800 border border-teal-300 capitalize">
              {user?.role} Portal User
            </span>
          </div>
        </div>

        <div className="divide-y divide-slate-100 text-sm space-y-3 pt-2">
          <div className="pt-3 flex items-center justify-between">
            <span className="text-slate-500 flex items-center gap-2 font-medium">
              <Mail className="w-4 h-4 text-teal-600" /> Email Address
            </span>
            <span className="font-semibold text-slate-900">{user?.email}</span>
          </div>

          <div className="pt-3 flex items-center justify-between">
            <span className="text-slate-500 flex items-center gap-2 font-medium">
              <Phone className="w-4 h-4 text-teal-600" /> Phone Number
            </span>
            <span className="font-semibold text-slate-900">{user?.phone || 'Not provided'}</span>
          </div>

          <div className="pt-3 flex items-center justify-between">
            <span className="text-slate-500 flex items-center gap-2 font-medium">
              <Shield className="w-4 h-4 text-teal-600" /> Role Permissions
            </span>
            <span className="font-semibold text-slate-900">{user?.role}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
