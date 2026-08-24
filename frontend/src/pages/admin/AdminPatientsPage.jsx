import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Users, Mail, Phone, CalendarCheck } from 'lucide-react';

export default function AdminPatientsPage() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      const res = await api.get('/admin/patients');
      setPatients(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Registered Patient Directory</h1>
        <p className="text-sm text-slate-500">View registered patients, profile information, and appointment booking counts</p>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400">Loading patient directory...</div>
      ) : patients.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center text-slate-500">
          No patients registered in system.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {patients.map((p) => (
            <div key={p.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg">
                  {p.name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-900">{p.name}</h3>
                  <div className="text-xs text-slate-500">{p.email}</div>
                </div>
              </div>

              <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-100">
                <div><span className="font-bold text-slate-800">Phone:</span> {p.phone || 'N/A'}</div>
                <div><span className="font-bold text-slate-800">Gender:</span> {p.patientProfile?.gender || 'N/A'}</div>
                <div><span className="font-bold text-slate-800">Total Bookings:</span> {p._count?.patientAppointments || 0}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
