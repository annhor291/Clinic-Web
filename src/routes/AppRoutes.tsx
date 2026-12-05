import { Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./ProtectedRoute";
import { MainLayout } from "@/layouts/MainLayout";

// Public & Auth & Error (PUB-01, AUTH-01..04, ERR-01)
import { HomePage } from "@/pages/public/HomePage";
import { LoginPage } from "@/pages/LoginPage";
import { RegisterPage } from "@/pages/auth/RegisterPage";
import { VerifyEmailPage } from "@/pages/auth/VerifyEmailPage";
import { ForgotPasswordPage } from "@/pages/auth/ForgotPasswordPage";
import { ResetPasswordPage } from "@/pages/auth/ResetPasswordPage";
import { ErrorPage } from "@/pages/ErrorPage";

// Patient Pages (PAT-01 -> PAT-12)
import { PatientDashboardPage } from "@/pages/patient/PatientDashboardPage";
import { SupportPage } from "@/pages/patient/SupportPage";
import { PatientProfilePage } from "@/pages/patient/PatientProfilePage";
import { RelativesPage } from "@/pages/patient/RelativesPage";
import { SpecialtyListPage } from "@/pages/patient/SpecialtyListPage";
import { AllDoctorsListPage } from "@/pages/patient/AllDoctorsListPage";
import { DoctorListPage } from "@/pages/patient/DoctorListPage";
import { DoctorDetailPage } from "@/pages/patient/DoctorDetailPage";
import { DoctorSlotsPage } from "@/pages/patient/DoctorSlotsPage";
import { BookingConfirmPage } from "@/pages/patient/BookingConfirmPage";
import { PaymentResultPage } from "@/pages/patient/PaymentResultPage";
import { PatientProfileEditPage } from "@/pages/patient/PatientProfileEditPage";
import { RelativeDetailPage } from "@/pages/patient/RelativeDetailPage";
import { RelativeEditPage } from "@/pages/patient/RelativeEditPage";
import { RelativeCreatePage } from "@/pages/patient/RelativeCreatePage";
import { AppointmentListPage } from "@/pages/patient/AppointmentListPage";
import { AppointmentDetailPage } from "@/pages/patient/AppointmentDetailPage";
import { RescheduleAppointmentPage } from "@/pages/patient/RescheduleAppointmentPage";
import { NotificationsPage } from "@/pages/patient/NotificationsPage";
import { AccountSettingsPage } from "@/pages/patient/AccountSettingsPage";
import { TriagePage } from "@/pages/public/TriagePage";

// Receptionist Pages (REC-01 -> REC-09)
import { StaffDashboardPage } from "@/pages/staff/StaffDashboardPage";
import { StaffAppointmentsPage } from "@/pages/staff/StaffAppointmentsPage";
import { StaffBookAppointmentPage } from "@/pages/staff/StaffBookAppointmentPage";
import { StaffPatientsPage } from "@/pages/staff/StaffPatientsPage";
import { StaffPatientDetailPage } from "@/pages/staff/StaffPatientDetailPage";
import { StaffPatientLinksPage } from "@/pages/staff/StaffPatientLinksPage";
import { StaffRegistrationsPage } from "@/pages/staff/StaffRegistrationsPage";
import { StaffLeaveRequestsPage } from "@/pages/staff/StaffLeaveRequestsPage";
import { StaffSchedulesPage } from "@/pages/staff/StaffSchedulesPage";
import { StaffWorkAuditPage } from "@/pages/staff/StaffWorkAuditPage";

// Doctor Pages (DOC-01 -> DOC-06)
import { DoctorDashboardPage } from "@/pages/doctor/DoctorDashboardPage";
import { DoctorAppointmentsPage } from "@/pages/doctor/DoctorAppointmentsPage";
import { DoctorAppointmentDetailPage } from "@/pages/doctor/DoctorAppointmentDetailPage";
import { DoctorProfilePage } from "@/pages/doctor/DoctorProfilePage";
import { DoctorRegistrationsPage } from "@/pages/doctor/DoctorRegistrationsPage";
import { DoctorLeavePage } from "@/pages/doctor/DoctorLeavePage";
import { DoctorSchedulePage } from "@/pages/doctor/DoctorSchedulePage";

// Admin Pages (ADM-01 -> ADM-08)
import { AdminDashboardPage } from "@/pages/admin/AdminDashboardPage";
import { AdminUsersPage } from "@/pages/admin/AdminUsersPage";
import { AdminDoctorsPage } from "@/pages/admin/AdminDoctorsPage";
import { AdminSpecialtiesPage } from "@/pages/admin/AdminSpecialtiesPage";
import { AdminSchedulesPage } from "@/pages/admin/AdminSchedulesPage";
import { AdminAuditLogsPage } from "@/pages/admin/AdminAuditLogsPage";
import { AdminPaymentsPage } from "@/pages/admin/AdminPaymentsPage";
import { AdminNotificationsPage } from "@/pages/admin/AdminNotificationsPage";

export function AppRoutes() {
  return (
    <Routes>
      {/* PUB-01 & AUTH-01..04 */}
      <Route path="/" element={<HomePage />} />
      <Route path="/triage" element={<TriagePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Hộp thông báo và Tài khoản (đổi mật khẩu) dùng chung cho mọi vai trò đã đăng nhập */}
      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/account" element={<AccountSettingsPage />} />
        </Route>
      </Route>

      {/* Cụm trang Bệnh nhân (PAT-01 .. PAT-12) */}
      <Route element={<ProtectedRoute allowedRoles={["PATIENT"]} />}>
        <Route element={<MainLayout />}>
          <Route path="/app" element={<PatientDashboardPage />} />
          <Route path="/app/support" element={<SupportPage />} />
          <Route path="/profile" element={<PatientProfilePage />} />
          <Route path="/profile/edit" element={<PatientProfileEditPage />} />
          <Route path="/relatives" element={<RelativesPage />} />
          {/* Route tĩnh /relatives/new được React Router xếp hạng cao hơn /relatives/:id */}
          <Route path="/relatives/new" element={<RelativeCreatePage />} />
          <Route path="/relatives/:id" element={<RelativeDetailPage />} />
          <Route path="/relatives/:id/edit" element={<RelativeEditPage />} />
          <Route path="/specialties" element={<SpecialtyListPage />} />
          <Route path="/doctors" element={<DoctorListPage />} />
          <Route path="/doctors/all" element={<AllDoctorsListPage />} />
          <Route path="/doctors/:id" element={<DoctorSlotsPage />} />
          <Route path="/doctors/:id/detail" element={<DoctorDetailPage />} />
          <Route path="/booking/confirm" element={<BookingConfirmPage />} />
          <Route path="/payment/result" element={<PaymentResultPage />} />
          <Route path="/appointments" element={<AppointmentListPage />} />
          <Route path="/appointments/:id" element={<AppointmentDetailPage />} />
          <Route
            path="/appointments/:id/reschedule"
            element={<RescheduleAppointmentPage />}
          />

          {/* Alias redirect đường dẫn cũ */}
          <Route
            path="/patient/dashboard"
            element={<Navigate to="/app" replace />}
          />
          <Route
            path="/patient/doctors"
            element={<Navigate to="/doctors" replace />}
          />
          <Route
            path="/patient/appointments"
            element={<Navigate to="/appointments" replace />}
          />
          <Route
            path="/patient/booking/confirm"
            element={<Navigate to="/booking/confirm" replace />}
          />
        </Route>
      </Route>

      {/* Cụm trang Lễ tân (REC-01 .. REC-09) — Admin có toàn quyền dùng lại */}
      <Route
        element={<ProtectedRoute allowedRoles={["RECEPTIONIST", "ADMIN"]} />}
      >
        <Route element={<MainLayout />}>
          <Route path="/staff" element={<StaffDashboardPage />} />
          <Route
            path="/staff/appointments"
            element={<StaffAppointmentsPage />}
          />
          <Route
            path="/staff/appointments/new"
            element={<StaffBookAppointmentPage />}
          />
          <Route path="/staff/patients" element={<StaffPatientsPage />} />
          <Route
            path="/staff/patients/:id"
            element={<StaffPatientDetailPage />}
          />
          <Route
            path="/staff/patient-links"
            element={<StaffPatientLinksPage />}
          />
          <Route path="/staff/schedules" element={<StaffSchedulesPage />} />
        </Route>
      </Route>

      {/* Điều phối lịch làm bác sĩ: CHỈ ADMIN (giữ đường dẫn /staff/...).
          Lễ tân gõ URL trực tiếp => ProtectedRoute chuyển về /403. */}
      <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
        <Route element={<MainLayout />}>
          <Route
            path="/staff/registrations"
            element={<StaffRegistrationsPage />}
          />
          <Route
            path="/staff/leave-requests"
            element={<StaffLeaveRequestsPage />}
          />
          <Route path="/staff/work-audit" element={<StaffWorkAuditPage />} />
        </Route>
      </Route>

      {/* Cụm trang Bác sĩ (DOC-01 .. DOC-06) */}
      <Route element={<ProtectedRoute allowedRoles={["DOCTOR"]} />}>
        <Route element={<MainLayout />}>
          <Route path="/doctor" element={<DoctorDashboardPage />} />
          <Route
            path="/doctor/appointments"
            element={<DoctorAppointmentsPage />}
          />
          <Route
            path="/doctor/appointments/:id"
            element={<DoctorAppointmentDetailPage />}
          />
          <Route path="/doctor/profile" element={<DoctorProfilePage />} />
          <Route
            path="/doctor/registrations"
            element={<DoctorRegistrationsPage />}
          />
          <Route path="/doctor/leave" element={<DoctorLeavePage />} />
          <Route path="/doctor/schedule" element={<DoctorSchedulePage />} />
        </Route>
      </Route>

      {/* Cụm trang Admin (ADM-01 .. ADM-08) */}
      <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
        <Route element={<MainLayout />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/users" element={<AdminUsersPage />} />
          <Route path="/admin/doctors" element={<AdminDoctorsPage />} />
          <Route path="/admin/specialties" element={<AdminSpecialtiesPage />} />
          <Route path="/admin/schedules" element={<AdminSchedulesPage />} />
          <Route
            path="/admin/patient-links"
            element={<StaffPatientLinksPage />}
          />
          <Route path="/admin/payments" element={<AdminPaymentsPage />} />
          <Route
            path="/admin/notifications"
            element={<AdminNotificationsPage />}
          />
          <Route path="/admin/audit-logs" element={<AdminAuditLogsPage />} />
        </Route>
      </Route>

      {/* ERR-01 */}
      <Route path="/403" element={<ErrorPage code={403} />} />
      <Route path="*" element={<ErrorPage code={404} />} />
    </Routes>
  );
}
