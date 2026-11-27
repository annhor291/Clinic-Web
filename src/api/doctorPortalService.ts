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

  // DOC-01 & DOC-02: Lịch hẹn khám của bác sĩ — GET /appointments/me (lọc date & status phía server)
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
    return unwrapList<AppointmentItem>(res.data);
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

  // DOC-01 & DOC-06: Lịch làm việc đã duyệt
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
