import axiosClient from "./axiosClient";

export interface TimeSlot {
  id: number;
  doctorId: number;
  doctorName: string;
  scheduleId: number;
  slotDate: string;
  startTime: string;
  endTime: string;
  status: string;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export const timeSlotService = {
  getAvailableByDoctorAndDate: async (doctorId: number, date: string) => {
    const response = await axiosClient.get<ApiResponse<TimeSlot[]>>(
      `/time-slots/doctor/${doctorId}/available`,
      { params: { date } },
    );
    return response.data.data;
  },
};
