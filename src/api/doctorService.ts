import axiosClient from "./axiosClient";

export interface Doctor {
  id: number;
  userId: number;
  username: string;
  email: string;
  specialtyId: number;
  specialtyName: string;
  fullName: string;
  title: string;
  experienceYears: number;
  phone: string;
  bio: string;
  consultationFee: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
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

export const doctorService = {
  getBySpecialty: async (specialtyId: number) => {
    const response = await axiosClient.get<ApiResponse<PageResponse<Doctor>>>(
      "/doctors",
      { params: { specialtyId, active: true, size: 100 } },
    );
    return response.data.data.content; // chỉ lấy mảng bác sĩ, bỏ qua thông tin phân trang
  },
  getAll: async () => {
    const response = await axiosClient.get<ApiResponse<PageResponse<Doctor>>>(
      "/doctors",
      { params: { active: true, size: 100 } },
    );
    return response.data.data.content;
  },
  search: async (keyword: string) => {
    const response = await axiosClient.get<ApiResponse<PageResponse<Doctor>>>(
      "/doctors",
      { params: { keyword, active: true, size: 50 } },
    );
    return response.data.data.content;
  },
};
