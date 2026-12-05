import axiosClient from "./axiosClient";
import {
  getCurrentWeekRangeISO,
  patientService,
  unwrapData,
  unwrapList,
  type AppointmentItem,
  type PatientProfile,
} from "./patientService";

export interface WorkRegistrationDayItem {
  dayOfWeek: string;
  shiftType: string;
}

export interface WorkRegistrationItem {
  id: number;
  doctorId: number;
  doctorName?: string;
  weekStartDate: string;
  status: string;
  submittedAt?: string;
  decidedByName?: string;
  decidedAt?: string;
  rejectionReason?: string;
  days?: WorkRegistrationDayItem[];
}

export interface LeaveRequestItem {
  id: number;
  doctorId: number;
  doctorName?: string;
  type?: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
  submittedAt?: string;
  decidedByName?: string;
  decidedAt?: string;
  rejectionReason?: string;
}

export interface DoctorScheduleItem {
  id: number;
  doctorId: number;
  doctorName?: string;
  specialtyName?: string;
  workDate: string;
  startTime: string;
  endTime: string;
  active?: boolean;
}

export interface WorkAuditLogItem {
  id: number;
  doctorId?: number;
  doctorName?: string;
  actionType: string;
  performedById?: number;
  performedByName?: string;
  performedAt: string;
  details?: string;
  relatedEntityType?: string;
  relatedEntityId?: number;
}

export const staffService = {
  // REC-01 & REC-02: Quản lý lịch hẹn (GET /appointments/search)
  async getAppointments(params?: {
    date?: string;
    fromDate?: string;
    toDate?: string;
    patientId?: number | string;
    doctorId?: number | string;
    status?: string;
    // Tìm phía server: mã đặt lịch, tên/SĐT bệnh nhân, tên bác sĩ, chuyên khoa
    keyword?: string;
    page?: number;
    size?: number;
    // BE nhận sort = "<createdAt|appointmentTime|id>,<asc|desc>"; mặc định createdAt,desc
    sort?: string;
  }) {
    const query: Record<string, unknown> = {
      page: params?.page ?? 0,
      size: params?.size ?? 15,
    };
    if (params?.sort) query.sort = params.sort;
    if (params?.patientId) query.patientId = params.patientId;
    if (params?.doctorId) query.doctorId = params.doctorId;
    if (params?.status) query.status = params.status;
    if (params?.keyword?.trim()) query.keyword = params.keyword.trim();

    if (params?.fromDate) {
      query.fromDate = params.fromDate;
    } else if (params?.date) {
      query.fromDate = `${params.date}T00:00:00`;
    }

    if (params?.toDate) {
      query.toDate = params.toDate;
    } else if (params?.date) {
      query.toDate = `${params.date}T23:59:59`;
    }

    const res = await axiosClient.get("/appointments/search", {
      params: query,
    });
    return unwrapData<unknown>(res.data);
  },
  async getAppointmentByCode(code: string): Promise<AppointmentItem> {
    const res = await axiosClient.get(
      `/appointments/code/${encodeURIComponent(code.trim())}`,
    );
    return unwrapData<AppointmentItem>(res.data);
  },
  async confirmAppointment(id: number) {
    const res = await axiosClient.put(`/appointments/${id}/confirm`);
    return unwrapData<AppointmentItem>(res.data);
  },
  async cancelAppointment(
    id: number,
    reason: string,
    onBehalfOfPatient: boolean,
  ) {
    const res = await axiosClient.put(`/appointments/${id}/cancel`, {
      reason,
      onBehalfOfPatient,
    });
    return unwrapData<AppointmentItem>(res.data);
  },
  async markNoShow(id: number) {
    const res = await axiosClient.put(`/appointments/${id}/no-show`);
    return unwrapData<AppointmentItem>(res.data);
  },

  // REC-04 & REC-05: Quản lý bệnh nhân
  async getPatients(params?: {
    keyword?: string;
    search?: string;
    page?: number;
    size?: number;
  }) {
    const res = await axiosClient.get("/patients", { params });
    return unwrapData<unknown>(res.data);
  },
  async getPatientById(id: string | number): Promise<PatientProfile> {
    const res = await axiosClient.get(`/patients/${id}`);
    return unwrapData<PatientProfile>(res.data);
  },
  async createPatient(data: PatientProfile): Promise<PatientProfile> {
    const res = await axiosClient.post("/patients", data);
    return unwrapData<PatientProfile>(res.data);
  },
  async updatePatient(
    id: number,
    data: PatientProfile,
  ): Promise<PatientProfile> {
    const res = await axiosClient.put(`/patients/${id}`, data);
    return unwrapData<PatientProfile>(res.data);
  },
  async deletePatient(id: number) {
    return axiosClient.delete(`/patients/${id}`);
  },

  // REC-06: Duyệt đăng ký lịch làm việc
  async getPendingRegistrations(): Promise<WorkRegistrationItem[]> {
    const res = await axiosClient.get("/work-schedule/registrations/pending");
    return unwrapList<WorkRegistrationItem>(res.data);
  },
  async getAllRegistrations(params?: {
    status?: string;
    // Tìm phía server theo tên bác sĩ
    keyword?: string;
    page?: number;
    size?: number;
  }) {
    const res = await axiosClient.get("/work-schedule/registrations", {
      params: {
        status: params?.status || undefined,
        keyword: params?.keyword?.trim() || undefined,
        page: params?.page ?? 0,
        size: params?.size ?? 15,
      },
    });
    return unwrapData<unknown>(res.data);
  },
  async approveRegistration(id: number) {
    return axiosClient.put(`/work-schedule/registrations/${id}/approve`);
  },
  async rejectRegistration(id: number, reason: string) {
    return axiosClient.put(`/work-schedule/registrations/${id}/reject`, {
      reason,
    });
  },

  // REC-07: Duyệt đơn xin nghỉ
  async getPendingLeaveRequests(): Promise<LeaveRequestItem[]> {
    const res = await axiosClient.get("/work-schedule/leave-requests/pending");
    return unwrapList<LeaveRequestItem>(res.data);
  },
  async getAllLeaveRequests(params?: {
    status?: string;
    // Tìm phía server theo tên bác sĩ
    keyword?: string;
    page?: number;
    size?: number;
  }) {
    const res = await axiosClient.get("/work-schedule/leave-requests", {
      params: {
        status: params?.status || undefined,
        keyword: params?.keyword?.trim() || undefined,
        page: params?.page ?? 0,
        size: params?.size ?? 15,
      },
    });
    return unwrapData<unknown>(res.data);
  },
  async approveLeaveRequest(id: number) {
    return axiosClient.put(`/work-schedule/leave-requests/${id}/approve`);
  },
  async rejectLeaveRequest(id: number, reason: string) {
    return axiosClient.put(`/work-schedule/leave-requests/${id}/reject`, {
      reason,
    });
  },

  // REC-08 & REC-09: Lịch làm việc bác sĩ & Nhật ký
  async getDoctorSchedules(params?: {
    doctorId?: number | string;
    startDate?: string;
    endDate?: string;
  }): Promise<DoctorScheduleItem[]> {
    const defaultWeek = getCurrentWeekRangeISO();
    const startDate = params?.startDate || defaultWeek.startDate;
    const endDate = params?.endDate || defaultWeek.endDate;

    if (params?.doctorId) {
      const res = await axiosClient.get(
        `/doctor-schedules/doctor/${params.doctorId}`,
        {
          params: { startDate, endDate },
        },
      );
      return unwrapList<DoctorScheduleItem>(res.data);
    }

    const doctors = await patientService.getDoctors().catch(() => []);
    if (doctors.length === 0) return [];

    const results = await Promise.all(
      doctors.map((doc) =>
        axiosClient
          .get(`/doctor-schedules/doctor/${doc.id}`, {
            params: { startDate, endDate },
          })
          .then((res) =>
            unwrapList<DoctorScheduleItem>(res.data).map((item) => ({
              ...item,
              doctorId: item.doctorId ?? doc.id,
              doctorName: item.doctorName || doc.fullName,
              specialtyName: item.specialtyName || doc.specialtyName,
            })),
          )
          .catch(() => [] as DoctorScheduleItem[]),
      ),
    );

    return results.flat();
  },
  async getWorkAuditLogs(params?: { page?: number; size?: number }) {
    const res = await axiosClient.get("/work-schedule/audit-logs", {
      params: {
        page: params?.page ?? 0,
        size: params?.size ?? 20,
      },
    });
    return unwrapData<unknown>(res.data);
  },
};
