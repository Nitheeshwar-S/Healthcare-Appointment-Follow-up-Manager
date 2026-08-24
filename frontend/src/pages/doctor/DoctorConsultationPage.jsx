import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  User,
  FileText,
  Brain,
  Stethoscope,
  Pill,
  Plus,
  Trash2,
  CheckCircle2,
  HelpCircle,
  AlertCircle,
} from 'lucide-react';

export default function DoctorConsultationPage() {
  const { id } = useParams(); // appointmentId
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [clinicalNotes, setClinicalNotes] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [followUpInstructions, setFollowUpInstructions] = useState('');
  const [prescriptions, setPrescriptions] = useState([
    { medicationName: '', dosage: '', frequency: 'Once daily', duration: '7 days', instructions: '' },
  ]);

  useEffect(() => {
    fetchAppointment();
  }, [id]);

  const fetchAppointment = async () => {
    try {
      const res = await api.get(`/appointments/${id}`);
      setAppointment(res.data);

      if (res.data?.consultation) {
        setClinicalNotes(res.data.consultation.clinicalNotes || '');
        setDiagnosis(res.data.consultation.diagnosis || '');
        setFollowUpInstructions(res.data.consultation.followUpInstructions || '');
        if (res.data.consultation.prescriptions?.length > 0) {
          setPrescriptions(res.data.consultation.prescriptions);
        }
      }
    } catch (err) {
      addToast(err.message || 'Error loading appointment details.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAddPrescription = () => {
    setPrescriptions([
      ...prescriptions,
      { medicationName: '', dosage: '', frequency: 'Once daily', duration: '7 days', instructions: '' },
    ]);
  };

  const handleRemovePrescription = (index) => {
    setPrescriptions(prescriptions.filter((_, i) => i !== index));
  };

  const handlePrescriptionChange = (index, field, value) => {
    const updated = [...prescriptions];
    updated[index][field] = value;
    setPrescriptions(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!clinicalNotes.trim()) {
      addToast('Clinical notes are required.', 'error');
      return;
    }

    // Filter out empty prescription entries
    const validPrescriptions = prescriptions.filter((p) => p.medicationName.trim() !== '');

    setSubmitting(true);
    try {
      await api.post(`/doctor/appointments/${id}/consultation`, {
        clinicalNotes,
        diagnosis,
        followUpInstructions,
        prescriptions: validPrescriptions,
      });

      addToast('Consultation saved successfully! AI post-visit guide generated.', 'success');
      navigate('/doctor/dashboard');
    } catch (err) {
      addToast(err.message || 'Failed to submit consultation.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Loading consultation room...</div>;
  if (!appointment) return <div className="text-center py-12 text-slate-500">Appointment record not found.</div>;

  const preSum = appointment.preVisitSummary;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Clinical Consultation Room</h1>
        <p className="text-sm text-slate-500">Review AI intake analysis, enter clinical notes, diagnosis, and prescription details</p>
      </div>

      {/* Patient & Appointment Banner */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">Patient: {appointment.patient?.name}</h2>
            <span className="text-xs font-mono text-slate-400">Ref: {appointment.bookingReference}</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Email: {appointment.patient?.email} • Phone: {appointment.patient?.phone || 'N/A'}
          </p>
        </div>

        <div className="text-right text-xs font-semibold text-slate-700 bg-slate-50 p-3 rounded-2xl border border-slate-200">
          <div>{new Date(appointment.appointmentDate).toLocaleDateString()}</div>
          <div className="text-indigo-600 font-bold text-sm">{appointment.startTime} - {appointment.endTime}</div>
        </div>
      </div>

      {/* AI Pre-Visit Summary Card */}
      <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-teal-950 text-white p-6 rounded-3xl shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-indigo-400" />
            <h3 className="font-bold text-base">AI Pre-Visit Patient Summary</h3>
          </div>

          {preSum?.urgencyLevel && (
            <span
              className={`font-extrabold px-3 py-1 rounded-full text-xs border ${
                preSum.urgencyLevel === 'High'
                  ? 'bg-rose-900 text-rose-200 border-rose-600'
                  : preSum.urgencyLevel === 'Medium'
                  ? 'bg-amber-900 text-amber-200 border-amber-600'
                  : 'bg-emerald-900 text-emerald-200 border-emerald-600'
              }`}
            >
              {preSum.urgencyLevel} Urgency
            </span>
          )}
        </div>

        {preSum ? (
          <div className="space-y-3 text-xs text-indigo-100">
            <div>
              <span className="font-bold text-slate-300">Chief Complaint:</span>
              <p className="mt-1 bg-indigo-900/40 p-3 rounded-xl border border-indigo-800 text-slate-200 leading-relaxed">
                {preSum.chiefComplaint || appointment.symptoms?.mainSymptoms}
              </p>
            </div>

            {preSum.suggestedQuestions && (
              <div>
                <span className="font-bold text-slate-300 flex items-center gap-1">
                  <HelpCircle className="w-3.5 h-3.5 text-indigo-400" /> 3 Suggested Diagnostic Questions:
                </span>
                <ul className="mt-1 space-y-1 pl-4 list-disc text-slate-300">
                  {JSON.parse(JSON.stringify(preSum.suggestedQuestions)).map((q, idx) => (
                    <li key={idx}>{q}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div className="text-xs text-slate-300">Original Symptoms: {appointment.symptoms?.mainSymptoms || 'None'}</div>
        )}
      </div>

      {/* Consultation Entry Form */}
      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <Stethoscope className="w-5 h-5 text-indigo-600" />
          <h3 className="font-bold text-base text-slate-900">Clinical Records & Instructions</h3>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Diagnosis
            </label>
            <input
              type="text"
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              placeholder="e.g. Acute Migraine Headache without aura"
              className="w-full p-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Clinical Notes <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              rows={4}
              value={clinicalNotes}
              onChange={(e) => setClinicalNotes(e.target.value)}
              placeholder="Detailed physical exam observations, history, diagnostic rationale..."
              className="w-full p-3 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Follow-up Instructions
            </label>
            <textarea
              rows={2}
              value={followUpInstructions}
              onChange={(e) => setFollowUpInstructions(e.target.value)}
              placeholder="e.g. Return in 14 days for blood work evaluation. Contact clinic if symptoms worsen."
              className="w-full p-3 rounded-xl border border-slate-300 text-sm outline-none"
            />
          </div>
        </div>

        {/* Prescription Builder */}
        <div className="space-y-3 pt-3 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
              <Pill className="w-4 h-4 text-emerald-600" /> Prescriptions
            </h4>
            <button
              type="button"
              onClick={handleAddPrescription}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
            >
              <Plus className="w-4 h-4" /> Add Medication
            </button>
          </div>

          <div className="space-y-3">
            {prescriptions.map((p, idx) => (
              <div key={idx} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-600">Medication #{idx + 1}</span>
                  {prescriptions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemovePrescription(idx)}
                      className="text-rose-500 hover:text-rose-700 text-xs font-bold flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    type="text"
                    placeholder="Medication Name"
                    value={p.medicationName}
                    onChange={(e) => handlePrescriptionChange(idx, 'medicationName', e.target.value)}
                    className="p-2 rounded-xl border border-slate-300 text-xs outline-none bg-white font-medium"
                  />
                  <input
                    type="text"
                    placeholder="Dosage (e.g. 50mg)"
                    value={p.dosage}
                    onChange={(e) => handlePrescriptionChange(idx, 'dosage', e.target.value)}
                    className="p-2 rounded-xl border border-slate-300 text-xs outline-none bg-white font-medium"
                  />
                  <select
                    value={p.frequency}
                    onChange={(e) => handlePrescriptionChange(idx, 'frequency', e.target.value)}
                    className="p-2 rounded-xl border border-slate-300 text-xs outline-none bg-white font-medium"
                  >
                    <option value="Once daily">Once daily</option>
                    <option value="Twice daily">Twice daily</option>
                    <option value="Three times daily">Three times daily</option>
                    <option value="Every 6 hours">Every 6 hours</option>
                    <option value="Every 8 hours">Every 8 hours</option>
                    <option value="Every 12 hours">Every 12 hours</option>
                    <option value="As directed">As directed</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Duration (e.g. 7 days)"
                    value={p.duration}
                    onChange={(e) => handlePrescriptionChange(idx, 'duration', e.target.value)}
                    className="p-2 rounded-xl border border-slate-300 text-xs outline-none bg-white font-medium"
                  />
                </div>

                <input
                  type="text"
                  placeholder="Intake Instructions (e.g. Take with breakfast)"
                  value={p.instructions}
                  onChange={(e) => handlePrescriptionChange(idx, 'instructions', e.target.value)}
                  className="w-full p-2 rounded-xl border border-slate-300 text-xs outline-none bg-white"
                />
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3.5 rounded-2xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xl shadow-indigo-600/25 transition-all flex items-center justify-center gap-2 text-base"
        >
          {submitting ? (
            <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
          ) : (
            <>
              <CheckCircle2 className="w-5 h-5" /> Submit Consultation & Generate AI Post-Visit Guide
            </>
          )}
        </button>
      </form>
    </div>
  );
}
