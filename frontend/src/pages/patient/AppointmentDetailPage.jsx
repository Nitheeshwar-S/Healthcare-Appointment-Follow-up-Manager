import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  Calendar,
  Clock,
  User,
  Stethoscope,
  Brain,
  FileText,
  Pill,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  HelpCircle,
  ShieldAlert,
} from 'lucide-react';

export default function AppointmentDetailPage() {
  const { id } = useParams();
  const { addToast } = useToast();
  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [retryingPre, setRetryingPre] = useState(false);
  const [retryingPost, setRetryingPost] = useState(false);

  useEffect(() => {
    fetchAppointment();
  }, [id]);

  const fetchAppointment = async () => {
    try {
      const res = await api.get(`/appointments/${id}`);
      setAppointment(res.data);
    } catch (err) {
      addToast(err.message || 'Failed to load appointment details.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRetryPreVisit = async () => {
    setRetryingPre(true);
    try {
      await api.post('/ai/pre-visit-summary/retry', { appointmentId: id });
      addToast('AI pre-visit summary regenerated.', 'success');
      fetchAppointment();
    } catch (err) {
      addToast(err.message || 'Failed to regenerate pre-visit summary.', 'error');
    } finally {
      setRetryingPre(false);
    }
  };

  const handleRetryPostVisit = async () => {
    if (!appointment.consultation?.id) return;
    setRetryingPost(true);
    try {
      await api.post('/ai/post-visit-summary/retry', { consultationId: appointment.consultation.id });
      addToast('AI post-visit summary regenerated.', 'success');
      fetchAppointment();
    } catch (err) {
      addToast(err.message || 'Failed to regenerate post-visit summary.', 'error');
    } finally {
      setRetryingPost(false);
    }
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Loading details...</div>;
  if (!appointment) return <div className="text-center py-12 text-slate-500">Appointment not found.</div>;

  const preSummary = appointment.preVisitSummary;
  const consultation = appointment.consultation;
  const postSummary = consultation?.postVisitSummary;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header Info */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono text-slate-400">Booking Ref: {appointment.bookingReference}</span>
          <span
            className={`text-xs font-bold px-3 py-1 rounded-full border ${
              appointment.status === 'COMPLETED'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : appointment.status === 'CANCELLED' || appointment.status === 'DOCTOR_LEAVE'
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-teal-50 text-teal-700 border-teal-200'
            }`}
          >
            {appointment.status}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Dr. {appointment.doctor?.name}</h1>
            <p className="text-sm text-slate-500">{appointment.doctor?.doctorProfile?.specialization || 'Specialist'}</p>
          </div>
          <div className="text-right text-sm font-semibold text-slate-700">
            <div>{new Date(appointment.appointmentDate).toLocaleDateString()}</div>
            <div className="text-teal-600 font-bold">{appointment.startTime} - {appointment.endTime}</div>
          </div>
        </div>
      </div>

      {/* Symptoms Section */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-3">
        <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
          <FileText className="w-5 h-5 text-teal-600" /> Patient Reported Symptoms
        </h3>
        {appointment.symptoms ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <div><span className="font-bold text-slate-700">Main Symptoms:</span> {appointment.symptoms.mainSymptoms || 'N/A'}</div>
            <div><span className="font-bold text-slate-700">Duration:</span> {appointment.symptoms.duration || 'N/A'}</div>
            <div><span className="font-bold text-slate-700">Severity:</span> {appointment.symptoms.severity || 'N/A'}</div>
            <div><span className="font-bold text-slate-700">Additional Notes:</span> {appointment.symptoms.additionalSymptoms || appointment.symptoms.notes || 'None'}</div>
          </div>
        ) : (
          <div className="text-xs text-slate-500">No symptoms recorded.</div>
        )}
      </div>

      {/* AI Pre-Visit Summary Card */}
      <div className="bg-gradient-to-br from-teal-900 to-slate-900 text-white p-6 rounded-3xl shadow-xl space-y-4 relative overflow-hidden">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-teal-400" />
            <h3 className="font-bold text-base">AI Pre-Visit Intake Analysis</h3>
          </div>
          <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-teal-800 text-teal-200 border border-teal-600">
            AI Generated
          </span>
        </div>

        {preSummary?.generationStatus === 'COMPLETED' ? (
          <div className="space-y-3 text-xs text-teal-100">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-300">Urgency Level:</span>
              <span
                className={`font-extrabold px-2.5 py-0.5 rounded-md border text-xs ${
                  preSummary.urgencyLevel === 'High'
                    ? 'bg-rose-900/80 text-rose-200 border-rose-600'
                    : preSummary.urgencyLevel === 'Medium'
                    ? 'bg-amber-900/80 text-amber-200 border-amber-600'
                    : 'bg-emerald-900/80 text-emerald-200 border-emerald-600'
                }`}
              >
                {preSummary.urgencyLevel} Urgency
              </span>
            </div>

            <div>
              <span className="font-bold text-slate-300">Chief Complaint:</span>
              <p className="mt-1 bg-teal-950/60 p-3 rounded-xl border border-teal-800/60 text-slate-200 leading-relaxed">
                {preSummary.chiefComplaint}
              </p>
            </div>

            {preSummary.suggestedQuestions && (
              <div>
                <span className="font-bold text-slate-300 flex items-center gap-1">
                  <HelpCircle className="w-3.5 h-3.5 text-teal-400" /> Suggested Consultation Questions:
                </span>
                <ul className="mt-1 space-y-1 pl-4 list-disc text-slate-300">
                  {JSON.parse(JSON.stringify(preSummary.suggestedQuestions)).map((q, idx) => (
                    <li key={idx}>{q}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : preSummary?.generationStatus === 'FAILED' ? (
          <div className="flex items-center justify-between bg-rose-900/40 p-4 rounded-xl border border-rose-700/60 text-xs">
            <span>AI summary generation encountered a temporary network timeout. Original symptoms remain fully preserved.</span>
            <button
              onClick={handleRetryPreVisit}
              disabled={retryingPre}
              className="bg-rose-700 hover:bg-rose-600 text-white font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 text-xs shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${retryingPre ? 'animate-spin' : ''}`} /> Retry
            </button>
          </div>
        ) : (
          <div className="text-xs text-teal-300 animate-pulse">Generating AI pre-visit intake summary...</div>
        )}

        <div className="pt-2 border-t border-teal-800/80 text-[11px] text-teal-400/80 flex items-center gap-1.5">
          <ShieldAlert className="w-3.5 h-3.5 text-teal-400" />
          Medical Disclaimer: AI content organizes symptoms for physician review. AI does not diagnose or prescribe.
        </div>
      </div>

      {/* Doctor Consultation & AI Post-Visit Summary (if completed) */}
      {consultation && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-3">
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <Stethoscope className="w-5 h-5 text-indigo-600" /> Doctor Clinical Consultation Notes
            </h3>
            <div className="space-y-2 text-xs">
              <div><span className="font-bold text-slate-700">Diagnosis:</span> {consultation.diagnosis || 'None listed'}</div>
              <div><span className="font-bold text-slate-700">Clinical Notes:</span> {consultation.clinicalNotes}</div>
              <div><span className="font-bold text-slate-700">Follow-up Instructions:</span> {consultation.followUpInstructions || 'None'}</div>
            </div>

            {consultation.prescriptions?.length > 0 && (
              <div className="pt-3 border-t border-slate-100">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 mb-2 flex items-center gap-1">
                  <Pill className="w-4 h-4 text-emerald-600" /> Doctor Prescriptions
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {consultation.prescriptions.map((p) => (
                    <div key={p.id} className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs">
                      <div className="font-bold text-emerald-900">{p.medicationName} ({p.dosage})</div>
                      <div className="text-emerald-700 font-medium">{p.frequency} • {p.duration}</div>
                      {p.instructions && <div className="text-emerald-600 mt-1 italic">{p.instructions}</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* AI Post-Visit Patient Summary */}
          <div className="bg-white p-6 rounded-3xl border border-indigo-200 shadow-md space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-indigo-900 text-base flex items-center gap-2">
                <Brain className="w-5 h-5 text-indigo-600" /> Patient-Friendly Post-Visit Guide
              </h3>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                AI Generated
              </span>
            </div>

            {postSummary?.generationStatus === 'COMPLETED' ? (
              <div className="space-y-3 text-xs text-slate-700">
                <p className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 leading-relaxed font-medium">
                  {postSummary.summary}
                </p>

                {postSummary.followUpSteps && (
                  <div>
                    <span className="font-bold text-slate-900">Next Follow-up Steps:</span>
                    <ul className="mt-1 space-y-1 pl-4 list-disc text-slate-700">
                      {JSON.parse(JSON.stringify(postSummary.followUpSteps)).map((step, idx) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : postSummary?.generationStatus === 'FAILED' ? (
              <div className="flex items-center justify-between bg-rose-50 p-4 rounded-xl border border-rose-200 text-xs text-rose-800">
                <span>AI summary generation encountered a temporary error. Doctor notes above remain 100% available.</span>
                <button
                  onClick={handleRetryPostVisit}
                  disabled={retryingPost}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 text-xs shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${retryingPost ? 'animate-spin' : ''}`} /> Retry Summary
                </button>
              </div>
            ) : (
              <div className="text-xs text-indigo-600 animate-pulse">Generating patient-friendly summary...</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
