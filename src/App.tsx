import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import {
  DEFAULT_CLINIC_SETTINGS,
  INITIAL_SCHEDULES,
  INITIAL_SERVICES,
  INITIAL_STAFF,
} from './config/initialData';
import { AuthProvider } from './contexts/AuthContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import {
  AdminLoginPage,
  ForgotPasswordPage,
  PatientLoginPage,
  PatientRegisterPage,
} from './pages/AuthPages';
import { HomePage } from './pages/HomePage';
import { PatientPortalPage } from './pages/PatientPortalPage';
import { ServiceDetailPage, ServicesPage } from './pages/ServicesPage';
import {
  subscribeClinicSettings,
  subscribeServices,
  subscribeStaff,
  subscribeStaffSchedules,
} from './services/clinicRepository';
import type {
  ClinicService,
  ClinicSettings,
  StaffMember,
  StaffSchedule,
} from './types/clinic';

function AppRoutes() {
  const location = useLocation();
  const isAdminDashboard = location.pathname === '/admin';

  const [services, setServices] = useState<ClinicService[]>(INITIAL_SERVICES);
  const [staff, setStaff] = useState<StaffMember[]>(INITIAL_STAFF);
  const [schedules, setSchedules] = useState<StaffSchedule[]>(INITIAL_SCHEDULES);
  const [settings, setSettings] = useState<ClinicSettings>(DEFAULT_CLINIC_SETTINGS);

  useEffect(() => {
    const unsubServices = subscribeServices(setServices);
    const unsubStaff = subscribeStaff(setStaff);
    const unsubSchedules = subscribeStaffSchedules(setSchedules);
    const unsubSettings = subscribeClinicSettings(setSettings);
    return () => {
      unsubServices();
      unsubStaff();
      unsubSchedules();
      unsubSettings();
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBF9]">
      {!isAdminDashboard && <Navbar />}
      <div className="flex-1">
        <Routes>
          <Route
            path="/"
            element={<HomePage services={services} staff={staff} settings={settings} />}
          />
          <Route path="/layanan" element={<ServicesPage services={services} />} />
          <Route
            path="/layanan/:serviceId"
            element={
              <ServiceDetailPage services={services} staff={staff} settings={settings} />
            }
          />
          <Route path="/login" element={<PatientLoginPage />} />
          <Route path="/register" element={<PatientRegisterPage />} />
          <Route path="/lupa-password" element={<ForgotPasswordPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />

          <Route
            path="/pasien"
            element={
              <PatientPortalPage
                initialTab="antrean"
                services={services}
                staff={staff}
                schedules={schedules}
                settings={settings}
              />
            }
          />
          <Route
            path="/daftar-layanan"
            element={
              <PatientPortalPage
                initialTab="daftar"
                services={services}
                staff={staff}
                schedules={schedules}
                settings={settings}
              />
            }
          />
          <Route
            path="/antrean-saya"
            element={
              <PatientPortalPage
                initialTab="antrean"
                services={services}
                staff={staff}
                schedules={schedules}
                settings={settings}
              />
            }
          />
          <Route
            path="/riwayat"
            element={
              <PatientPortalPage
                initialTab="riwayat"
                services={services}
                staff={staff}
                schedules={schedules}
                settings={settings}
              />
            }
          />
          <Route
            path="/notifikasi"
            element={
              <PatientPortalPage
                initialTab="notifikasi"
                services={services}
                staff={staff}
                schedules={schedules}
                settings={settings}
              />
            }
          />
          <Route
            path="/profil"
            element={
              <PatientPortalPage
                initialTab="profil"
                services={services}
                staff={staff}
                schedules={schedules}
                settings={settings}
              />
            }
          />

          <Route
            path="/admin"
            element={
              <AdminDashboardPage
                services={services}
                staff={staff}
                schedules={schedules}
                settings={settings}
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      {!isAdminDashboard && <Footer settings={settings} />}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
