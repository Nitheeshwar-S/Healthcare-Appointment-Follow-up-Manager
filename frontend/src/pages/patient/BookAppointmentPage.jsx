import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  Calendar,
  Clock,
  Stethoscope,
  Lock,
  CheckCircle2,
  AlertCircle,
  FileText,
  Timer,
  ChevronRight,
} from 'lucide-react';

export default function BookAppointmentPage() {
  const { doctorId } = useParams(); // doctor user ID
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [doctor, setDoctor] = useState(null);
  const [selectedDate, setSelectedDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  });

  const [availability, setAvailability] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [hold, setHold] = useState(null);
  const [holdTimeLeft, setHoldTimeLeft] = useState(0);

  const [symptoms, setSymptoms] = useState({
    mainSymptoms: '',
    duration: '',
    severity: 'Moderate',
    additionalSymptoms: '',
    notes: '',
  });

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchDoctorAndAvailability();
  }, [doctorId, selectedDate]);

  // Hold Timer countdown
  useEffect(() => {
    if (!hold || !hold.expiresAt) return;
    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.floor((new Date(hold.expiresAt).getTime() - Date.now()) / 1000));
      setHoldTimeLeft(remaining);
      if (remaining === 0) {
        setHold(null);
        setSelectedSlot(null);
        addToast('Your temporary slot hold has expired. Please select a slot again.', 'info');
        fetchDoctorAndAvailability();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [hold]);

  const fetchDoctorAndAvailability = async () => {
    setLoading(true);
    try {
      const [docRes, availRes] = await Promise.all([
        api.get(`/doctors/${doctorId}`).catch(() => null),
        api.get(`/doctors/${doctorId}/availability?date=${selectedDate}`),
      ]);
      if (docRes?.data) setDoctor(docRes.data);
      setAvailability(availRes.data);
    } catch (err) {
      addToast(err.message || 'Error fetching availability.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSlot = async (slot) => {
    if (!slot.available) return;
    setSelectedSlot(slot);

    // Call Slot Hold API
    try {
      const res = await api.post('/appointments/hold', {
        doctorId,
        date: selectedDate,
        startTime: slot.startTime,
        endTime: slot.endTime,
      });
      setHold(res.data);
      addToast('Slot temporarily held for 5 minutes!', 'success');
    } catch (err) {
      setSelectedSlot(null);
      addToast(err.message || 'Failed to hold slot. It may be reserved by another user.', 'error');
      fetchDoctorAndAvailability();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSlot) {
      addToast('Please select an available appointment slot.', 'error');
      return;
    }
    if (!symptoms.mainSymptoms.trim()) {
      addToast('Please describe your main symptoms before confirming.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/appointments', {
        doctorId,
        date: selectedDate,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        symptoms,
      });

      addToast(`Appointment confirmed! Booking Ref: ${res.data.bookingReference}`, 'success');
      navigate('/patient/appointments');
    } catch (err) {
      addToast(err.message || 'Failed to complete appointment booking.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Book Appointment</h1>
        <p className="text-sm text-slate-500">Select date, hold a slot, and detail symptoms for doctor pre-visit AI analysis</p>
      </div>

      {/* Doctor Summary Header */}
      {doctor && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center font-bold">
              <Stethoscope className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-bold text-lg text-slate-900">Dr. {doctor.name}</h2>
              <p className="text-sm text-slate-500">{doctor.specialization} • {doctor.qualification}</p>
            </div>
          </div>
          <span className="text-xs font-semibold px-3 py-1 bg-teal-50 text-teal-700 rounded-full border border-teal-200">
            {doctor.consultationDuration} min consultation
          </span>
        </div>
      )}

      {/* Date Picker & Availability Grid */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <label className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-teal-600" /> Select Appointment Date:
          </label>
          <input
            type="date"
            min={new Date().toISOString().split('T')[0]}
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              setSelectedSlot(null);
              setHold(null);
            }}
            className="px-4 py-2 rounded-xl border border-slate-300 text-sm outline-none font-semibold text-slate-700"
          />
        </div>

        {/* Hold Timer Banner */}
        {hold && holdTimeLeft > 0 && (
          <div className="bg-teal-900 text-teal-100 p-4 rounded-2xl flex items-center justify-between border border-teal-700 shadow-inner">
            <div className="flex items-center gap-2.5 text-sm font-bold">
              <Timer className="w-5 h-5 text-teal-400 animate-pulse" />
              <span>Slot Temporarily Held: {selectedSlot?.startTime} - {selectedSlot?.endTime}</span>
            </div>
            <div className="bg-teal-800 px-3 py-1 rounded-xl text-xs font-mono font-bold text-teal-200 border border-teal-600">
              Expires in: {formatTimer(holdTimeLeft)}
            </div>
          </div>
        )}

        {/* Slots Grid */}
        {loading ? (
          <div className="text-center py-8 text-slate-400">Checking slot availability...</div>
        ) : !availability?.available ? (
          <div className="bg-rose-50 text-rose-800 p-4 rounded-2xl text-sm font-semibold border border-rose-200 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
            {availability?.reason || 'Doctor is unavailable on this date.'}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Available Slots ({selectedDate})
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {availability.slots.map((slot) => {
                const isSelected = selectedSlot?.startTime === slot.startTime;
                return (
                  <button
                    key={slot.startTime}
                    type="button"
                    disabled={!slot.available}
                    onClick={() => handleSelectSlot(slot)}
                    className={`py-3 px-3 rounded-xl border text-xs font-bold flex items-center justify-between transition-all ${
                      isSelected
                        ? 'bg-teal-600 text-white border-teal-700 shadow-md ring-2 ring-teal-400'
                        : slot.available
                        ? 'bg-slate-50 border-slate-200 text-slate-800 hover:border-teal-400 hover:bg-teal-50/50'
                        : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <span>{slot.startTime} - {slot.endTime}</span>
                    {slot.status === 'HELD' && <Lock className="w-3.5 h-3.5 text-amber-500" />}
                    {slot.status === 'BOOKED' && <span className="text-[10px] text-slate-400">Booked</span>}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Symptom Input Form */}
      {selectedSlot && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <FileText className="w-5 h-5 text-teal-600" />
            <h3 className="font-bold text-base text-slate-900">Symptom & Visit Information</h3>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Main Symptoms <span className="text-rose-500">*</span>
              </label>
              <textarea
                required
                rows={3}
                value={symptoms.mainSymptoms}
                onChange={(e) => setSymptoms({ ...symptoms, mainSymptoms: e.target.value })}
                placeholder="e.g. Persistent dry cough, mild fever, chest pain when breathing deeply..."
                className="w-full p-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Symptom Duration
                </label>
                <input
                  type="text"
                  value={symptoms.duration}
                  onChange={(e) => setSymptoms({ ...symptoms, duration: e.target.value })}
                  placeholder="e.g. 3 days, 2 weeks"
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-sm outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Severity Level
                </label>
                <select
                  value={symptoms.severity}
                  onChange={(e) => setSymptoms({ ...symptoms, severity: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-sm outline-none bg-white font-medium"
                >
                  <option value="Mild">Mild</option>
                  <option value="Moderate">Moderate</option>
                  <option value="Severe">Severe</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Additional Symptoms / Relevant Medical History Notes
              </label>
              <textarea
                rows={2}
                value={symptoms.additionalSymptoms}
                onChange={(e) => setSymptoms({ ...symptoms, additionalSymptoms: e.target.value })}
                placeholder="e.g. Fatigue, allergies to penicillin, previous asthma diagnosis..."
                className="w-full p-3 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-2xl font-bold text-white gradient-brand shadow-xl shadow-teal-600/25 hover:opacity-95 transition-opacity flex items-center justify-center gap-2 text-base"
          >
            {submitting ? (
              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5" /> Confirm Appointment & Generate AI Summary
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
