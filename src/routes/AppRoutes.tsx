import { Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { MainLayout } from '@/layouts/MainLayout';
import { LoginPage } from '@/pages/LoginPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { PatientDashboardPage } from '@/pages/patient/PatientDashboardPage';
import { SpecialtyListPage } from '@/pages/patient/SpecialtyListPage';
import { DoctorListPage } from '@/pages/patient/DoctorListPage';
import { DoctorSlotsPage } from '@/pages/patient/DoctorSlotsPage';
import { BookingConfirmPage } from '@/pages/patient/BookingConfirmPage';
import { BookingSuccessPage } from '@/pages/patient/BookingSuccessPage';
import { AppointmentListPage } from '@/pages/patient/AppointmentListPage';
import { AllDoctorsListPage } from '@/pages/patient/AllDoctorsListPage';
import { SearchResultsPage } from '@/pages/patient/SearchResultsPage';




export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
        <Route path="/patient/specialties" element={<SpecialtyListPage />} />
        <Route path="/patient/doctors/:doctorId/slots" element={<DoctorSlotsPage />} />
        <Route path="/patient/specialties/:specialtyId/doctors" element={<DoctorListPage />} />
        <Route path="/patient/appointments" element={<AppointmentListPage />} />
        <Route path="/patient/search" element={<SearchResultsPage />} />
        <Route path="/patient/booking/confirm" element={<BookingConfirmPage />} />
        <Route path="/patient/booking/success" element={<BookingSuccessPage />} />
        <Route path="/patient/doctors" element={<AllDoctorsListPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/patient/dashboard" element={<PatientDashboardPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
