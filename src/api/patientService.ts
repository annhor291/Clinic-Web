import axiosClient from "./axiosClient";

// GET /time-slots/available/summary: bác sĩ còn khung trống theo từng ngày
export interface AvailableDoctorSummary {
  doctorId: number;
  doctorName: string;
  /** Có thể không có (BE hiện chưa trả) — khi đó lấy danh hiệu từ danh sách bác sĩ */
  doctorTitle?: string | null;
  specialtyId?: number | null;
  specialtyName?: string | null;
  availableCount: number;
  /** "HH:mm" */
  firstAvailableTime?: string | null;
}

export interface AvailableDaySummary {
  /** "YYYY-MM-DD" */
  date: string;
  doctors: AvailableDoctorSummary[];
}

export interface SpecialtyItem {
  id: number;
  name: string;
  description?: string;
  iconUrl?: string;
}

export interface DoctorItem {
  id: number;
  // Tài khoản (User) gắn với hồ sơ bác sĩ — BE DoctorResponse.userId
  userId?: number;
  fullName: string;
  degree?: string;
  title?: string;
  specialtyId?: number;
  specialtyName?: string;
  experienceYears?: number;
  consultationFee?: number;
  bio?: string;
  avatarUrl?: string;
  isActive?: boolean;
  active?: boolean;
}

export interface TimeSlotItem {
  id: number;
  doctorId?: number;
  date?: string;
  startTime: string;
  endTime: string;
  status?: string;
  maxPatients?: number;
  bookedCount?: number;
  remainingCapacity?: number;
  available?: boolean;
  isAvailable?: boolean;
}

export interface PatientProfile {
  id?: number;
  fullName: string;
  relationshipLabel?: string;
  phone: string;
  dateOfBirth?: string;
  gender?: string;
  identityNumber?: string | null;
  insuranceNumber?: string | null;
  identityCard?: string | null;
  cccd?: string | null;
  email?: string;
  address?: string;
  // BE PatientResponse dùng `medicalNotes` cho tiền sử bệnh
  medicalNotes?: string;
  allergies?: string;
  guardianFullName?: string | null;
  guardianRelationship?: string | null;
  guardianPhone?: string | null;
  guardianEmail?: string | null;
  guardianIdentityNumber?: string | null;
}

export interface PatientProfilePayload {
  fullName: string;
  phone: string;
  dateOfBirth?: string;
  gender?: string;
  identityNumber?: string | null;
  insuranceNumber?: string | null;
  email?: string;
  address?: string;
  medicalNotes?: string;
  allergies?: string;
  guardianFullName?: string | null;
  guardianRelationship?: string | null;
  guardianPhone?: string | null;
  guardianEmail?: string | null;
  guardianIdentityNumber?: string | null;
}

export interface RelativeItem {
  id: number;
  fullName: string;
  // BE trả mối quan hệ trong `relationshipLabel` và email liên hệ trong `contactEmail`
  relationshipLabel?: string;
  contactEmail?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: string;
  identityNumber?: string | null;
  insuranceNumber?: string | null;
  identityCard?: string | null;
  cccd?: string | null;
  email?: string;
  address?: string;
  medicalNotes?: string;
  allergies?: string;
  guardianFullName?: string | null;
  guardianRelationship?: string | null;
  guardianPhone?: string | null;
  guardianEmail?: string | null;
  guardianIdentityNumber?: string | null;
}

// relationshipLabel và contactEmail chỉ gửi khi tạo mới (ManagedPatientCreateRequest);
// PatientUpdateRequest của BE không có hai trường này nên không gửi khi sửa.
export interface RelativePayload {
  fullName: string;
  relationshipLabel?: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  identityNumber: string | null;
  insuranceNumber: string | null;
  contactEmail?: string;
  address: string;
  medicalNotes?: string;
  allergies?: string;
  guardianFullName?: string | null;
  guardianRelationship?: string | null;
  guardianPhone?: string | null;
  guardianEmail?: string | null;
  guardianIdentityNumber?: string | null;
}

export interface CreateAppointmentPayload {
  doctorId?: number;
  timeSlotId: number;
  appointmentDate?: string;
  patientId?: number;
  symptoms?: string;
  note?: string;
}

export interface AppointmentItem {
  id: number;
  bookingCode?: string;
  transactionCode?: string;
  scheduleId?: number;
  // BE AppointmentResponse.timeSlotId (dùng cho "Đặt lại")
  timeSlotId?: number;
  appointmentDate: string;
  appointmentTime?: string;
  startTime?: string;
  endTime?: string;
  estimatedTime?: string;
  estimatedTimeLabel?: string;
  status: string;
  paymentStatus?: string;
  queueNumber?: number;
  symptoms?: string;
  note?: string;
  arrivalNote?: string;
  cancelReason?: string;
  cancellationReason?: string;
  cancelledByClinic?: boolean;
  cancelledBy?: string;
  delayed?: boolean;
  isLateWarning?: boolean;
  delayMessage?: string;
  consultationFee?: number;
  doctorId?: number;
  doctorName?: string;
  doctorDegree?: string;
  specialtyName?: string;
  patientId?: number;
  patientName?: string;
  patientPhone?: string;
  patientDateOfBirth?: string;
  guardianName?: string | null;
  guardianRelationship?: string | null;
  guardianPhone?: string | null;
  createdAt?: string;
}

export interface AppointmentSuggestionItem {
  id?: number;
  timeSlotId: number;
  doctorId: number;
  doctorName: string;
  doctorTitle?: string;
  doctorDegree?: string;
  specialtyName?: string;
  slotDate: string;
  appointmentDate?: string;
  startTime: string;
  endTime: string;
  consultationFee?: number;
  remainingCapacity?: number;
  reasons?: string[];
}

export interface ScheduleQueueStatus {
  scheduleId?: number;
  currentQueueNumber?: number;
  currentServingNumber?: number;
  servingQueueNumber?: number;
  totalInShift?: number;
  waitingCount?: number;
  averageMinutesPerPatient?: number;
  delayed?: boolean;
  delayMinutes?: number;
  delayMessage?: string;
  status?: string;
}

export interface PaymentResultData {
  id?: number;
  appointmentId?: number;
  bookingCode?: string;
  transactionCode: string;
  amount?: number;
  gateway?: string;
  paymentMethod?: string;
  paymentStatus?: string;
  status: string;
  message?: string;
  paidAt?: string;
  createdAt?: string;
}

export interface TriageSuggestion {
  specialtyId?: number;
  specialtyName?: string;
  confidence?: number;
  reason?: string;
  recommendedDoctors?: DoctorItem[];
}

export interface ClinicInfo {
  id?: number;
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
}

export function unwrapData<T>(raw: unknown): T {
  if (raw && typeof raw === "object" && "data" in raw) {
    return (raw as { data: T }).data;
  }
  return raw as T;
}

export function unwrapList<T>(raw: unknown): T[] {
  const unwrapped = unwrapData<unknown>(raw);
  if (Array.isArray(unwrapped)) return unwrapped as T[];
  if (unwrapped && typeof unwrapped === "object") {
    const record = unwrapped as Record<string, unknown>;
    if (Array.isArray(record.content)) return record.content as T[];
    if (Array.isArray(record.items)) return record.items as T[];
  }
  return [];
}

function toLocalISODate(date: Date): string {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
}

export function getCurrentWeekRangeISO(baseDate: Date = new Date()): {
  startDate: string;
  endDate: string;
  from: string;
  to: string;
} {
  const day = baseDate.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(baseDate);
  monday.setDate(baseDate.getDate() + diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const startDate = toLocalISODate(monday);
  const endDate = toLocalISODate(sunday);
  return {
    startDate,
    endDate,
    from: startDate,
    to: endDate,
  };
}

export const patientService = {
  async getClinicInfo(): Promise<ClinicInfo | null> {
    const res = await axiosClient.get("/clinic");
    return unwrapData<ClinicInfo | null>(res.data);
  },

  // `active: true` để chỉ lấy chuyên khoa/bác sĩ đang hoạt động (trang bệnh nhân);
  // admin/lễ tân không truyền để thấy cả mục đã ngừng hoạt động.
  async getSpecialties(params?: { active?: boolean }): Promise<SpecialtyItem[]> {
    const res = await axiosClient.get("/specialties", {
      params: { size: 100, ...params },
    });
    return unwrapList<SpecialtyItem>(res.data);
  },

  async getDoctors(params?: {
    specialtyId?: number;
    keyword?: string;
    active?: boolean;
    page?: number;
    size?: number;
  }): Promise<DoctorItem[]> {
    const res = await axiosClient.get("/doctors", {
      params: {
        size: 100,
        ...params,
      },
    });
    return unwrapList<DoctorItem>(res.data);
  },

  async getDoctorById(id: number | string): Promise<DoctorItem> {
    const res = await axiosClient.get(`/doctors/${id}`);
    return unwrapData<DoctorItem>(res.data);
  },

  // Tối đa 14 ngày, startDate không trước hôm nay (BE trả 400 nếu sai)
  async getAvailableSummary(
    startDate: string,
    endDate: string,
    specialtyId?: number,
  ): Promise<AvailableDaySummary[]> {
    const res = await axiosClient.get("/time-slots/available/summary", {
      params: {
        startDate,
        endDate,
        ...(specialtyId != null ? { specialtyId } : {}),
      },
    });
    const data = unwrapData<unknown>(res.data);
    return Array.isArray(data) ? (data as AvailableDaySummary[]) : [];
  },

  async getTimeSlots(
    doctorId: number | string,
    date: string,
  ): Promise<TimeSlotItem[]> {
    const res = await axiosClient.get(`/time-slots/doctor/${doctorId}`, {
      params: { date },
    });
    return unwrapList<TimeSlotItem>(res.data);
  },

  async getMyProfile(): Promise<PatientProfile | null> {
    const res = await axiosClient.get("/patients/me");
    return unwrapData<PatientProfile | null>(res.data);
  },

  async createMyProfile(
    payload: PatientProfilePayload,
  ): Promise<PatientProfile> {
    const res = await axiosClient.post("/patients/me", payload);
    return unwrapData<PatientProfile>(res.data);
  },

  async updateMyProfile(
    payload: PatientProfilePayload,
  ): Promise<PatientProfile> {
    const res = await axiosClient.put("/patients/me", payload);
    return unwrapData<PatientProfile>(res.data);
  },

  async getManagedPatients(): Promise<PatientProfile[]> {
    const res = await axiosClient.get("/patients/managed");
    return unwrapList<PatientProfile>(res.data);
  },

  async getRelatives(): Promise<RelativeItem[]> {
    const res = await axiosClient.get("/patients/managed");
    return unwrapList<RelativeItem>(res.data);
  },

  async createRelative(payload: RelativePayload): Promise<RelativeItem> {
    const res = await axiosClient.post("/patients/managed", payload);
    return unwrapData<RelativeItem>(res.data);
  },

  async updateRelative(
    id: number,
    payload: RelativePayload,
  ): Promise<RelativeItem> {
    // Bệnh nhân sửa hồ sơ người thân do mình quản lý (BE kiểm tra quyền sở hữu → 404)
    const res = await axiosClient.put(`/patients/managed/${id}`, payload);
    return unwrapData<RelativeItem>(res.data);
  },

  async deleteRelative(id: number): Promise<void> {
    // 404: không thuộc tài khoản; 409: người thân còn lịch hẹn chưa hoàn tất
    await axiosClient.delete(`/patients/managed/${id}`);
  },

  async createAppointment(
    payload: CreateAppointmentPayload,
  ): Promise<AppointmentItem> {
    const res = await axiosClient.post("/appointments", payload);
    return unwrapData<AppointmentItem>(res.data);
  },

  async getMyAppointments(params?: {
    page?: number;
    size?: number;
    status?: string;
    date?: string;
  }): Promise<AppointmentItem[]> {
    const res = await axiosClient.get("/appointments/me", {
      params: { page: 0, size: 50, ...params },
    });
    return unwrapList<AppointmentItem>(res.data);
  },

  async getAppointmentsByPatientId(
    patientId: number | string,
    params?: { page?: number; size?: number; status?: string },
  ): Promise<AppointmentItem[]> {
    const res = await axiosClient.get(`/appointments/patient/${patientId}`, {
      params: { page: 0, size: 50, ...params },
    });
    return unwrapList<AppointmentItem>(res.data);
  },

  async getAppointmentById(id: number | string): Promise<AppointmentItem> {
    const res = await axiosClient.get(`/appointments/${id}`);
    return unwrapData<AppointmentItem>(res.data);
  },

  async cancelAppointment(
    id: number | string,
    reason?: string,
  ): Promise<AppointmentItem> {
    const res = await axiosClient.put(`/appointments/${id}/cancel`, {
      reason,
    });
    return unwrapData<AppointmentItem>(res.data);
  },

  async rescheduleAppointment(
    id: number | string,
    newTimeSlotIdOrPayload:
      | number
      | {
          doctorId?: number;
          timeSlotId: number;
          appointmentDate: string;
          reason?: string;
        },
    newDate?: string,
    reason?: string,
  ): Promise<AppointmentItem> {
    // BE RescheduleRequest chỉ nhận { newTimeSlotId, reason }
    void newDate;
    const payload =
      typeof newTimeSlotIdOrPayload === "object"
        ? {
            newTimeSlotId: Number(newTimeSlotIdOrPayload.timeSlotId),
            reason: newTimeSlotIdOrPayload.reason,
          }
        : {
            newTimeSlotId: Number(newTimeSlotIdOrPayload),
            reason,
          };
    const res = await axiosClient.put(
      `/appointments/${id}/reschedule`,
      payload,
    );
    return unwrapData<AppointmentItem>(res.data);
  },

  async getAppointmentSuggestions(
    appointmentId: number | string,
  ): Promise<AppointmentSuggestionItem[]> {
    const res = await axiosClient.get(
      `/appointments/${appointmentId}/suggestions`,
    );
    return unwrapList<AppointmentSuggestionItem>(res.data);
  },

  async getScheduleQueueStatus(
    scheduleId: number | string,
  ): Promise<ScheduleQueueStatus> {
    const res = await axiosClient.get(
      `/doctor-schedules/${scheduleId}/queue-status`,
    );
    return unwrapData<ScheduleQueueStatus>(res.data);
  },

  async createPayment(appointmentId: number | string): Promise<{
    paymentUrl?: string;
    url?: string;
    vnpUrl?: string;
    transactionCode?: string;
  }> {
    const res = await axiosClient.post("/payments", {
      appointmentId: Number(appointmentId),
    });
    const data = unwrapData<Record<string, unknown> | string>(res.data);
    if (typeof data === "string") {
      return { paymentUrl: data, url: data, vnpUrl: data };
    }
    const resolvedUrl = String(
      data?.paymentUrl ?? data?.vnpUrl ?? data?.url ?? data?.redirectUrl ?? "",
    );
    return {
      ...data,
      paymentUrl: resolvedUrl,
      url: resolvedUrl,
      vnpUrl: resolvedUrl,
      transactionCode:
        typeof data?.transactionCode === "string"
          ? data.transactionCode
          : undefined,
    };
  },

  async createVnPayPaymentUrl(appointmentId: number | string): Promise<string> {
    const res = await this.createPayment(appointmentId);
    return res.paymentUrl || "";
  },

  async getPaymentByTransactionCode(
    transactionCode: string,
  ): Promise<PaymentResultData> {
    const res = await axiosClient.get(
      `/payments/${encodeURIComponent(transactionCode)}`,
    );
    return unwrapData<PaymentResultData>(res.data);
  },

  async suggestSpecialtyBySymptoms(
    symptoms: string,
  ): Promise<TriageSuggestion> {
    const res = await axiosClient.post("/triage/suggest", { symptoms });
    return unwrapData<TriageSuggestion>(res.data);
  },
};
