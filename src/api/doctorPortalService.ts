import axiosClient from "./axiosClient";
import {
  getCurrentWeekRangeISO,
  unwrapData,
  unwrapList,
  type AppointmentItem,
  type DoctorItem,
} from "./patientService";
import type {
  DoctorScheduleItem,
  LeaveRequestItem,
  WorkRegistrationDayItem,
  WorkRegistrationItem,
} from "./staffService";

export interface DoctorWorkRegistrationPayload {
  weekStartDate: string;
  days: WorkRegistrationDayItem[];
}

export interface DoctorLeavePayload {
  type?: string;
  startDate: string;
  endDate: string;
  reason: string;
}

export interface WeeklyScheduleSlotItem {
  id?: number;
  slotId?: number;
  timeSlotId?: number;
  scheduleId?: number;
  doctorId?: number;
  workDate?: string;
  date?: string;
  slotDate?: string;
  startTime: string;
  endTime: string;
  status?: string;
  maxPatients?: number;
  bookedCount?: number;
}

export interface WeeklyScheduleResponse {
  weekStart?: string;
  weekEnd?: string;
  schedules?: DoctorScheduleItem[];
  slots?: WeeklyScheduleSlotItem[];
  days?: Array<{
    date?: string;
    workDate?: string;
    schedules?: DoctorScheduleItem[];
    slots?: WeeklyScheduleSlotItem[];
  }>;
}

const DOCTOR_APPROVED_APPOINTMENT_STATUSES = new Set([
  "CONFIRMED",
  "COMPLETED",
  "NO_SHOW",
]);

export const doctorPortalService = {
  // DOC-03: Hồ sơ bác sĩ
  async getMyDoctorProfile(): Promise<DoctorItem> {
    const res = await axiosClient.get("/doctors/me");
    return unwrapData<DoctorItem>(res.data);
  },
  async updateDoctorProfile(
    id: number,
    data: Partial<DoctorItem>,
  ): Promise<DoctorItem> {
    const res = await axiosClient.put(`/doctors/${id}`, data);
    return unwrapData<DoctorItem>(res.data);
  },

  // DOC-01 & DOC-02: Lịch hẹn khám của bác sĩ (dùng cho danh sách theo ngày)
  async getMyAppointments(params?: {
    date?: string;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<AppointmentItem[]> {
    const res = await axiosClient.get("/appointments/me", {
      params: {
        page: params?.page ?? 0,
        size: params?.size ?? 100,
        ...(params?.date ? { date: params.date } : {}),
        ...(params?.status ? { status: params.status } : {}),
      },
    });
    const rawList = unwrapList<AppointmentItem>(res.data);
    return rawList.filter((item) =>
      DOCTOR_APPROVED_APPOINTMENT_STATUSES.has(
        (item.status || "").toUpperCase(),
      ),
    );
  },

  // Lịch hẹn theo tuần của bác sĩ: GET /appointments/doctor/{doctorId}?fromDate=...&toDate=...&page=0&size=200
  async getDoctorAppointmentsByRange(
    doctorId: number,
    fromDateTime: string,
    toDateTime: string,
  ): Promise<AppointmentItem[]> {
    const res = await axiosClient.get(`/appointments/doctor/${doctorId}`, {
      params: {
        fromDate: fromDateTime,
        toDate: toDateTime,
        page: 0,
        size: 200,
      },
    });
    const rawList = unwrapList<AppointmentItem>(res.data);
    return rawList.filter((item) =>
      DOCTOR_APPROVED_APPOINTMENT_STATUSES.has(
        (item.status || "").toUpperCase(),
      ),
    );
  },

  async getAppointmentById(id: number | string): Promise<AppointmentItem> {
    const res = await axiosClient.get(`/appointments/${id}`);
    return unwrapData<AppointmentItem>(res.data);
  },
  async completeAppointment(id: number) {
    const res = await axiosClient.put(`/appointments/${id}/complete`);
    return unwrapData<AppointmentItem>(res.data);
  },
  async markNoShow(id: number) {
    const res = await axiosClient.put(`/appointments/${id}/no-show`);
    return unwrapData<AppointmentItem>(res.data);
  },

  // DOC-04: Đăng ký lịch làm việc tuần
  async getMyRegistrations(): Promise<WorkRegistrationItem[]> {
    const res = await axiosClient.get("/work-schedule/registrations/me");
    return unwrapList<WorkRegistrationItem>(res.data);
  },
  async createRegistration(payload: DoctorWorkRegistrationPayload) {
    const res = await axiosClient.post("/work-schedule/registrations", payload);
    return unwrapData<WorkRegistrationItem>(res.data);
  },

  // DOC-05: Đơn xin nghỉ
  async getMyLeaveRequests(): Promise<LeaveRequestItem[]> {
    const res = await axiosClient.get("/work-schedule/leave-requests/me");
    return unwrapList<LeaveRequestItem>(res.data);
  },
  async createLeaveRequest(payload: DoctorLeavePayload) {
    const res = await axiosClient.post(
      "/work-schedule/leave-requests",
      payload,
    );
    return unwrapData<LeaveRequestItem>(res.data);
  },

  // Ca làm việc và slot theo tuần: GET /doctor-schedules/doctor/{doctorId}/weekly?weekStart=YYYY-MM-DD
  async getDoctorWeeklySchedule(
    doctorId: number,
    weekStart: string,
  ): Promise<WeeklyScheduleResponse> {
    const res = await axiosClient.get(
      `/doctor-schedules/doctor/${doctorId}/weekly`,
      {
        params: { weekStart },
      },
    );
    return unwrapData<WeeklyScheduleResponse>(res.data);
  },

  // DOC-01 & DOC-06: Lịch làm việc đã duyệt (giữ lại cho các màn hình khác nếu cần)
  async getMySchedules(params?: {
    doctorId?: number;
    startDate?: string;
    endDate?: string;
  }): Promise<DoctorScheduleItem[]> {
    let resolvedDoctorId = params?.doctorId;
    if (!resolvedDoctorId) {
      const me = await this.getMyDoctorProfile();
      resolvedDoctorId = me?.id;
    }
    if (!resolvedDoctorId) {
      return [];
    }

    const defaultWeek = getCurrentWeekRangeISO();
    const startDate = params?.startDate || defaultWeek.startDate;
    const endDate = params?.endDate || defaultWeek.endDate;

    const res = await axiosClient.get(
      `/doctor-schedules/doctor/${resolvedDoctorId}`,
      {
        params: { startDate, endDate },
      },
    );
    return unwrapList<DoctorScheduleItem>(res.data);
  },
};
