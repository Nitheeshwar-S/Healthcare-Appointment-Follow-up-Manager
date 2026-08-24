import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';

// Layouts
import AppLayout from './layouts/AppLayout';

// Public Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

// Patient Pages
import PatientDashboard from './pages/patient/PatientDashboard';
import DoctorSearchPage from './pages/patient/DoctorSearchPage';
import BookAppointmentPage from './pages/patient/BookAppointmentPage';
import MyAppointmentsPage from './pages/patient/MyAppointmentsPage';
import AppointmentDetailPage from './pages/patient/AppointmentDetailPage';
import PrescriptionsPage from './pages/patient/PrescriptionsPage';
import CalendarSettingsPage from './pages/patient/CalendarSettingsPage';
import ProfilePage from './pages/patient/ProfilePage';

// Doctor Pages
import DoctorDashboard from './pages/doctor/DoctorDashboard';
import DoctorConsultationPage from './pages/doctor/DoctorConsultationPage';
import DoctorHistoryPage from './pages/doctor/DoctorHistoryPage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminDoctorsPage from './pages/admin/AdminDoctorsPage';
import AdminLeavePage from './pages/admin/AdminLeavePage';
import AdminAppointmentsPage from './pages/admin/AdminAppointmentsPage';
import AdminPatientsPage from './pages/admin/AdminPatientsPage';
import AdminNotificationsPage from './pages/admin/AdminNotificationsPage';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="text-center py-12 text-slate-400">Loading portal session...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    if (user.role === 'PATIENT') return <Navigate to="/patient/dashboard" replace />;
    if (user.role === 'DOCTOR') return <Navigate to="/doctor/dashboard" replace />;
    if (user.role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />;
  }

  return children;
};

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Router>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Patient Routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={['PATIENT']}>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/patient/dashboard" element={<PatientDashboard />} />
              <Route path="/patient/doctors" element={<DoctorSearchPage />} />
              <Route path="/patient/book/:doctorId" element={<BookAppointmentPage />} />
              <Route path="/patient/appointments" element={<MyAppointmentsPage />} />
              <Route path="/patient/appointments/:id" element={<AppointmentDetailPage />} />
              <Route path="/patient/prescriptions" element={<PrescriptionsPage />} />
              <Route path="/patient/calendar" element={<CalendarSettingsPage />} />
              <Route path="/patient/profile" element={<ProfilePage />} />
            </Route>

            {/* Doctor Routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={['DOCTOR']}>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/doctor/dashboard" element={<DoctorDashboard />} />
              <Route path="/doctor/consultation/:id" element={<DoctorConsultationPage />} />
              <Route path="/doctor/history" element={<DoctorHistoryPage />} />
              <Route path="/doctor/calendar" element={<CalendarSettingsPage />} />
              <Route path="/doctor/profile" element={<ProfilePage />} />
            </Route>

            {/* Admin Routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/doctors" element={<AdminDoctorsPage />} />
              <Route path="/admin/leave" element={<AdminLeavePage />} />
              <Route path="/admin/appointments" element={<AdminAppointmentsPage />} />
              <Route path="/admin/patients" element={<AdminPatientsPage />} />
              <Route path="/admin/notifications" element={<AdminNotificationsPage />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </ToastProvider>
    </AuthProvider>
  );
}
