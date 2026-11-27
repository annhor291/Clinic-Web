import axiosClient from "./axiosClient";

export function unwrapData<T>(raw: unknown): T {
  if (
    raw &&
    typeof raw === "object" &&
    "data" in raw &&
    (raw as { data?: unknown }).data !== undefined
  ) {
    return (raw as { data: T }).data;
  }
  return raw as T;
}

export function unwrapList<T>(raw: unknown): T[] {
  const data = unwrapData<unknown>(raw);
  if (Array.isArray(data)) return data as T[];
  if (
    data &&
    typeof data === "object" &&
    "content" in data &&
    Array.isArray((data as { content: unknown }).content)
  ) {
    return (data as { content: T[] }).content;
  }
  return [];
}

export function getCurrentWeekRangeISO(): {
  startDate: string;
  endDate: string;
} {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60000);
  const day = local.getUTCDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;

  const monday = new Date(local);
  monday.setUTCDate(local.getUTCDate() + diffToMonday);

  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);

  return {
    startDate: monday.toISOString().slice(0, 10),
    endDate: sunday.toISOString().slice(0, 10),
  };
}

export interface PatientProfile {
  id?: number;
  fullName: string;
  dateOfBirth: string;
  gender: "MALE" | "FEMALE" | "OTHER" | string;
  phone: string;
  email?: string;
  address?: string;
  identityNumber?: string;
  medicalHistory?: string;
  allergies?: string;
  relationship?: string;
}

export interface SpecialtyItem {
  id: number;
  name: string;
  description?: string;
}

export interface DoctorItem {
  id: number;
  fullName: string;
  specialtyId?: number;
  specialtyName?: string;
  degree?: string;
  title?: string;
  experienceYears?: number;
  consultationFee?: number;
  bio?: string;
  avatarUrl?: string;
  active?: boolean;
}

export interface TimeSlotItem {
  id: number;
  doctorId?: number;
  scheduleId?: number;
  date?: string;
  workDate?: string;
  startTime: string;
  endTime: string;
  available?: boolean;
  isAvailable?: boolean;
  bookedCount?: number;
  maxPatients?: number;
  remainingCapacity?: number;
}

export interface AppointmentItem {
  id: number;
  bookingCode?: string;
  patientId?: number;
  patientName?: string;
  patientPhone?: string;
  doctorId?: number;
  doctorName?: string;
  specialtyName?: string;
  timeSlotId?: number;
  scheduleId?: number;
  appointmentDate?: string;
  startTime?: string;
  endTime?: string;
  appointmentTime?: string;
  status: string;
  note?: string;
  cancellationReason?: string | null;
  cancelReason?: string | null;
  cancelledAt?: string | null;
  cancelledBy?: string | null;
  cancelledByClinic?: boolean;
  rescheduledFromId?: number | null;
  rescheduledFromBookingCode?: string | null;
  queueNumber?: number;
  estimatedTimeLabel?: string;
  estimatedTime?: string;
  arrivalNote?: string;
  delayed?: boolean;
  delayMessage?: string;
  isLateWarning?: boolean;
  paymentStatus?: string;
  transactionCode?: string;
  consultationFee?: number;
  createdAt?: string;
}

export interface AppointmentSuggestionItem {
  timeSlotId: number;
  doctorId: number;
  doctorName: string;
  doctorTitle?: string;
  specialtyName?: string;
  consultationFee?: number;
  slotDate: string;
  startTime: string;
  endTime: string;
  score?: number;
  reasons?: string[];
}

export interface ScheduleQueueStatus {
  currentServingNumber: number | null;
  totalInShift: number;
  delayed: boolean;
  delayMessage: string | null;
}

export interface PaymentResultData {
  id?: number;
  appointmentId?: number;
  gateway?: string;
  transactionCode: string;
  amount?: number;
  status:
    | "PENDING"
    | "SUCCESS"
    | "FAILED"
    | "CANCELLED"
    | "REFUNDED"
    | "REFUND_FAILED"
    | string;
  paymentUrl?: string;
  expiredAt?: string;
  paidAt?: string;
  createdAt?: string;
}

export const patientService = {
  // PAT-02: Hồ sơ cá nhân
  async getMyProfile(): Promise<PatientProfile> {
    const res = await axiosClient.get("/patients/me");
    return unwrapData<PatientProfile>(res.data);
  },
  async createMyProfile(data: PatientProfile): Promise<PatientProfile> {
    const res = await axiosClient.post("/patients/me", data);
    return unwrapData<PatientProfile>(res.data);
  },
  async updateMyProfile(data: PatientProfile): Promise<PatientProfile> {
    const res = await axiosClient.put("/patients/me", data);
    return unwrapData<PatientProfile>(res.data);
  },

  // PAT-03: Hồ sơ người thân
  async getManagedPatients(): Promise<PatientProfile[]> {
    const res = await axiosClient.get("/patients/managed");
    return unwrapList<PatientProfile>(res.data);
  },
  async createManagedPatient(data: PatientProfile): Promise<PatientProfile> {
    const res = await axiosClient.post("/patients/managed", data);
    return unwrapData<PatientProfile>(res.data);
  },

  // PAT-04 & PAT-05: Chuyên khoa, Bác sĩ, Lịch làm việc & Khung giờ
  async getSpecialties(): Promise<SpecialtyItem[]> {
    const res = await axiosClient.get("/specialties", {
      params: { size: 100 },
    });
    return unwrapList<SpecialtyItem>(res.data);
  },
  async getDoctors(params?: {
    specialtyId?: number;
    keyword?: string;
    name?: string;
  }): Promise<DoctorItem[]> {
    const res = await axiosClient.get("/doctors", {
      params: { size: 100, ...params },
    });
    return unwrapList<DoctorItem>(res.data);
  },
  async getDoctorById(id: string | number): Promise<DoctorItem> {
    const res = await axiosClient.get(`/doctors/${id}`);
    return unwrapData<DoctorItem>(res.data);
  },
  async getDoctorSchedules(
    doctorId: string | number,
    dateOrRange?: string | { startDate?: string; endDate?: string },
  ) {
    const defaultWeek = getCurrentWeekRangeISO();
    let startDate = defaultWeek.startDate;
    let endDate = defaultWeek.endDate;

    if (typeof dateOrRange === "string" && dateOrRange) {
      startDate = dateOrRange;
      endDate = dateOrRange;
    } else if (dateOrRange && typeof dateOrRange === "object") {
      startDate = dateOrRange.startDate || defaultWeek.startDate;
      endDate = dateOrRange.endDate || defaultWeek.endDate;
    }

    const res = await axiosClient.get(`/doctor-schedules/doctor/${doctorId}`, {
      params: { startDate, endDate },
    });
    return unwrapList<Record<string, unknown>>(res.data);
  },
  async getTimeSlots(
    doctorId: string | number,
    date: string,
  ): Promise<TimeSlotItem[]> {
    const res = await axiosClient.get(
      `/time-slots/doctor/${doctorId}/available`,
      {
        params: { date },
      },
    );
    return unwrapList<TimeSlotItem>(res.data);
  },

  // PAT-06, PAT-08, PAT-09, PAT-10: Đặt lịch & Quản lý lịch hẹn
  async createAppointment(payload: {
    patientId?: number;
    doctorId?: number;
    timeSlotId: number;
    appointmentDate?: string;
    note?: string;
    notes?: string;
  }): Promise<AppointmentItem> {
    const resolvedNote = (payload.note ?? payload.notes)?.trim();
    const res = await axiosClient.post("/appointments", {
      patientId: payload.patientId,
      timeSlotId: payload.timeSlotId,
      ...(resolvedNote ? { note: resolvedNote } : {}),
    });
    return unwrapData<AppointmentItem>(res.data);
  },

  // GET /appointments/me?page=&size=&status= (lọc phía server)
  async getMyAppointments(params?: {
    status?: string;
    page?: number;
    size?: number;
  }): Promise<AppointmentItem[]> {
    const res = await axiosClient.get("/appointments/me", {
      params: {
        page: params?.page ?? 0,
        size: params?.size ?? 50,
        ...(params?.status ? { status: params.status } : {}),
      },
    });
    return unwrapList<AppointmentItem>(res.data);
  },

  // GET /appointments/patient/{patientId} (giữ lọc status phía client)
  async getAppointmentsByPatientId(
    patientId: number,
    params?: {
      status?: string;
      page?: number;
      size?: number;
    },
  ): Promise<AppointmentItem[]> {
    const res = await axiosClient.get(`/appointments/patient/${patientId}`, {
      params: {
        page: params?.page ?? 0,
        size: params?.size ?? 50,
      },
    });
    let list = unwrapList<AppointmentItem>(res.data);
    if (params?.status) {
      const targetStatus = params.status.toUpperCase();
      list = list.filter((item) => item.status?.toUpperCase() === targetStatus);
    }
    return list;
  },

  async getAppointmentById(id: string | number): Promise<AppointmentItem> {
    const res = await axiosClient.get(`/appointments/${id}`);
    return unwrapData<AppointmentItem>(res.data);
  },

  async getAppointmentSuggestions(
    id: string | number,
  ): Promise<AppointmentSuggestionItem[]> {
    const res = await axiosClient.get(`/appointments/${id}/suggestions`);
    return unwrapList<AppointmentSuggestionItem>(res.data);
  },

  async getScheduleQueueStatus(
    scheduleId: number,
  ): Promise<ScheduleQueueStatus> {
    const res = await axiosClient.get(
      `/doctor-schedules/${scheduleId}/queue-status`,
    );
    return unwrapData<ScheduleQueueStatus>(res.data);
  },

  async cancelAppointment(id: string | number, reason: string) {
    const res = await axiosClient.put(`/appointments/${id}/cancel`, {
      reason,
    });
    return unwrapData<AppointmentItem>(res.data);
  },

  async rescheduleAppointment(
    id: string | number,
    newTimeSlotId: number,
    _appointmentDate?: string,
    reason?: string,
  ) {
    const trimmedReason = reason?.trim();
    const res = await axiosClient.put(`/appointments/${id}/reschedule`, {
      newTimeSlotId,
      ...(trimmedReason ? { reason: trimmedReason } : {}),
    });
    return unwrapData<AppointmentItem>(res.data);
  },

  // PAT-07: Thanh toán VNPay
  async createPayment(appointmentId: number): Promise<PaymentResultData> {
    const res = await axiosClient.post("/payments", {
      appointmentId,
      paymentMethod: "VNPAY",
    });
    return unwrapData<PaymentResultData>(res.data);
  },
  async getPaymentByTransactionCode(
    transactionCode: string,
  ): Promise<PaymentResultData> {
    const res = await axiosClient.get(`/payments/${transactionCode}`);
    return unwrapData<PaymentResultData>(res.data);
  },
};
