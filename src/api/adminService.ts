import axiosClient from "./axiosClient";
import {
  unwrapData,
  type DoctorItem,
  type SpecialtyItem,
} from "./patientService";

// Khớp DoctorCreateRequest / DoctorUpdateRequest của BE
export interface DoctorFormPayload {
  specialtyId?: number;
  fullName?: string;
  title?: string;
  experienceYears?: number;
  phone?: string;
  bio?: string;
  consultationFee?: number;
}

// Đọc lần lượt các trang của một endpoint PageResponse cho tới trang cuối
async function fetchAllPages<T>(
  url: string,
  params: Record<string, unknown> = {},
  pageSize = 100,
): Promise<T[]> {
  const all: T[] = [];
  for (let page = 0; page < 100; page++) {
    const res = await axiosClient.get(url, {
      params: { ...params, page, size: pageSize },
    });
    const data = unwrapData<unknown>(res.data);
    if (Array.isArray(data)) return [...all, ...(data as T[])];
    const paged = (data ?? {}) as {
      content?: T[];
      last?: boolean;
      totalPages?: number;
    };
    const items = Array.isArray(paged.content) ? paged.content : [];
    all.push(...items);
    const reachedEnd =
      paged.last === true ||
      items.length < pageSize ||
      (paged.totalPages != null && page + 1 >= paged.totalPages);
    if (reachedEnd) break;
  }
  return all;
}

export interface AdminUserItem {
  id: number;
  username: string;
  email: string;
  role: string;
  active?: boolean;
  enabled?: boolean;
  locked?: boolean;
  createdAt?: string;
}

export const AUDIT_ACTION_TYPES = [
  "USER_ROLE_CHANGED",
  "USER_LOCKED",
  "USER_UNLOCKED",
  "USER_DELETED",
  "USER_PASSWORD_RESET_BY_ADMIN",
  "PAYMENT_CREATED",
  "PAYMENT_STATUS_CHANGED",
  "SCHEDULE_MANUALLY_EDITED",
  "SCHEDULE_MANUALLY_CANCELLED",
] as const;

export type AuditActionType = (typeof AUDIT_ACTION_TYPES)[number];

export interface SystemAuditLogItem {
  id: number;
  userId?: number;
  username?: string;
  action: string;
  entityType?: string;
  entityId?: string | number;
  oldValue?: string;
  newValue?: string;
  description?: string;
  createdAt: string;
}

export interface AdminPaymentItem {
  id: number;
  transactionCode: string;
  appointmentId?: number;
  patientName?: string;
  amount: number;
  status: string;
  paymentMethod?: string;
  refundAmount?: number;
  createdAt?: string;
  paidAt?: string;
}

export interface DashboardMonthlyResponse {
  overview?: {
    totalPatients?: number;
    totalDoctors?: number;
    totalAppointmentsToday?: number;
    totalAppointmentsMonth?: number;
    revenueMonth?: number;
  };
  appointmentsByStatus?: Record<string, number>;
  topDoctors?: {
    doctorId: number;
    doctorName: string;
    specialtyName?: string;
    totalAppointments: number;
  }[];
  appointmentsBySpecialty?: {
    specialtyId: number;
    specialtyName: string;
    totalAppointments: number;
  }[];
  monthlyRevenue?: {
    month: number;
    year: number;
    totalAppointments: number;
    totalRevenue: number;
  }[];
}

export interface BroadcastNotificationPayload {
  title: string;
  content: string;
  targetRole?: "PATIENT" | "DOCTOR" | "RECEPTIONIST" | "ADMIN";
}

export interface BroadcastNotificationResponse {
  recipients: number;
}

export const adminService = {
  // ADM-01: Dashboard
  async getDashboardOverview(params: { fromDate: string; toDate: string }) {
    const res = await axiosClient.get("/dashboard", { params });
    return unwrapData<DashboardMonthlyResponse>(res.data);
  },
  async getDashboardMonthly(month: number, year: number) {
    const res = await axiosClient.get("/dashboard/monthly", {
      params: { month, year },
    });
    return unwrapData<DashboardMonthlyResponse>(res.data);
  },

  // ADM-02: Quản lý người dùng
  async getUsers(params?: {
    keyword?: string;
    role?: string;
    page?: number;
    size?: number;
  }) {
    const res = await axiosClient.get("/users", { params });
    return unwrapData<unknown>(res.data);
  },
  async createUser(payload: {
    username: string;
    email: string;
    password: string;
    role: string;
  }) {
    const res = await axiosClient.post("/users", payload);
    return unwrapData<AdminUserItem>(res.data);
  },
  async updateUser(
    id: number,
    payload: { username?: string; email?: string; role?: string },
  ) {
    const res = await axiosClient.put(`/users/${id}`, payload);
    return unwrapData<AdminUserItem>(res.data);
  },
  async changeUserRole(id: number, role: string) {
    return axiosClient.put(`/users/${id}/role`, { role });
  },
  async toggleUserLock(id: number, locked: boolean) {
    return axiosClient.put(`/users/${id}/${locked ? "lock" : "unlock"}`);
  },
  async resetUserPassword(id: number, newPassword: string) {
    return axiosClient.put(`/users/${id}/reset-password`, { newPassword });
  },
  async activateUsers(ids: number[]) {
    return axiosClient.put("/users/active", { ids });
  },
  async deactivateUsers(ids: number[]) {
    return axiosClient.put("/users/deactive", { ids });
  },
  async deleteUsers(ids: number[]) {
    return axiosClient.delete("/users", { data: { ids } });
  },
  async bulkToggleUserLock(ids: number[], locked: boolean) {
    const results = await Promise.allSettled(
      ids.map((id) =>
        axiosClient.put(`/users/${id}/${locked ? "lock" : "unlock"}`),
      ),
    );
    const succeeded = results.filter((r) => r.status === "fulfilled").length;
    const failed = results.length - succeeded;
    return { succeeded, failed };
  },

  // ADM-03: Quản lý bác sĩ
  // Lấy đủ mọi trang (BE phân trang /doctors), dùng để so tài khoản đã có hồ sơ bác sĩ
  async getAllDoctors(): Promise<DoctorItem[]> {
    return fetchAllPages<DoctorItem>("/doctors");
  },
  // Lấy đủ mọi trang tài khoản role DOCTOR
  async getAllDoctorAccounts(): Promise<AdminUserItem[]> {
    return fetchAllPages<AdminUserItem>("/users", { role: "DOCTOR" });
  },
  // BE: POST /doctors?userId=… — userId là tham số đường dẫn bắt buộc,
  // body chỉ gồm các trường của DoctorCreateRequest.
  async createDoctor(userId: number, payload: DoctorFormPayload) {
    const res = await axiosClient.post("/doctors", payload, {
      params: { userId },
    });
    return unwrapData<DoctorItem>(res.data);
  },
  // BE: PUT /doctors/{id} với DoctorUpdateRequest (không có userId)
  async updateDoctor(id: number, payload: DoctorFormPayload) {
    const res = await axiosClient.put(`/doctors/${id}`, payload);
    return unwrapData<DoctorItem>(res.data);
  },
  async deactivateDoctor(id: number) {
    return axiosClient.put(`/doctors/${id}/deactive`);
  },
  async activateDoctor(id: number) {
    return axiosClient.put(`/doctors/${id}/active`);
  },

  // ADM-04: Quản lý chuyên khoa
  async createSpecialty(payload: { name: string; description?: string }) {
    const res = await axiosClient.post("/specialties", payload);
    return unwrapData<SpecialtyItem>(res.data);
  },
  async updateSpecialty(
    id: number,
    payload: { name: string; description?: string },
  ) {
    const res = await axiosClient.put(`/specialties/${id}`, payload);
    return unwrapData<SpecialtyItem>(res.data);
  },
  async deleteSpecialty(id: number) {
    return axiosClient.delete(`/specialties/${id}`);
  },

  // ADM-05: Lịch làm việc & khung giờ
  async createDoctorSchedule(payload: {
    doctorId: number;
    workDate: string;
    startTime: string;
    endTime: string;
    slotDurationMinutes?: number;
  }) {
    const res = await axiosClient.post("/doctor-schedules", payload);
    return unwrapData<unknown>(res.data);
  },
  async deactivateDoctorSchedule(id: number) {
    return axiosClient.put(`/doctor-schedules/${id}/deactivate`);
  },
  async activateDoctorSchedule(id: number) {
    return axiosClient.put(`/doctor-schedules/${id}/activate`);
  },
  async deleteDoctorSchedule(id: number) {
    return axiosClient.delete(`/doctor-schedules/${id}`);
  },

  // ADM-06: Nhật ký hệ thống
  async getAuditLogs(params?: {
    actionType?: string;
    targetEntityType?: string;
    // Tìm phía server: người thực hiện, hành động, đối tượng, mô tả
    keyword?: string;
    page?: number;
    size?: number;
  }) {
    const res = await axiosClient.get("/audit-logs/search", { params });
    return unwrapData<unknown>(res.data);
  },

  // ADM-07: Thanh toán & Hoàn tiền
  async getPayments(params?: {
    status?: string;
    // Tìm phía server: mã giao dịch, mã đặt lịch, tên bệnh nhân
    keyword?: string;
    page?: number;
    size?: number;
  }) {
    const res = await axiosClient.get("/payments", { params });
    return unwrapData<unknown>(res.data);
  },
  async retryRefund(paymentId: number) {
    const res = await axiosClient.post(`/payments/${paymentId}/refund`);
    return unwrapData<AdminPaymentItem>(res.data);
  },

  // ADM-08: Thông báo chung (Broadcast)
  async broadcastNotification(
    payload: BroadcastNotificationPayload,
  ): Promise<BroadcastNotificationResponse> {
    const res = await axiosClient.post("/notifications/broadcast", payload);
    return unwrapData<BroadcastNotificationResponse>(res.data);
  },
};
