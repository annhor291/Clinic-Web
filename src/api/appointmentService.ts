import axiosClient from "./axiosClient";

export type AppointmentStatus =
  | "PENDING"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW"
  | "EXPIRED";

export interface Appointment {
  id: number;
  bookingCode: string;
  patientId: number;
  patientName: string;
  patientPhone?: string;
  doctorId: number;
  doctorName?: string;
  specialtyName?: string;
  timeSlotId?: number;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  appointmentTime?: string;
  status: AppointmentStatus;
  note?: string;
  cancellationReason?: string | null;
  cancelledAt?: string | null;
  cancelledBy?: string | null;
  cancelledByClinic?: boolean;
  rescheduledFromId?: number | null;
  rescheduledFromBookingCode?: string | null;
  queueNumber?: number;
  estimatedTimeLabel?: string;
  arrivalNote?: string;
  delayed?: boolean;
  delayMessage?: string;
  paymentStatus?: string;
  createdAt?: string;
}

interface PageResponse<T> {
  content: T[];
  pageNumber: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

interface AppointmentCreateRequest {
  patientId: number;
  timeSlotId: number;
  note?: string;
}

export const appointmentService = {
  create: async (request: AppointmentCreateRequest) => {
    const response = await axiosClient.post<ApiResponse<Appointment>>(
      "/appointments",
      request,
    );
    return response.data.data;
  },

  getMe: async (page = 0, size = 10) => {
    const response = await axiosClient.get<
      ApiResponse<PageResponse<Appointment>>
    >("/appointments/me", { params: { page, size } });
    return response.data.data;
  },

  getByPatient: async (patientId: number, page = 0, size = 10) => {
    const response = await axiosClient.get<
      ApiResponse<PageResponse<Appointment>>
    >(`/appointments/patient/${patientId}`, { params: { page, size } });
    return response.data.data;
  },

  cancel: async (id: number, reason: string) => {
    const response = await axiosClient.put<ApiResponse<Appointment>>(
      `/appointments/${id}/cancel`,
      { reason },
    );
    return response.data.data;
  },
};
