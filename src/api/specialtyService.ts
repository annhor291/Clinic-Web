import axiosClient from "./axiosClient";

export interface Specialty {
  id: number;
  name: string;
  description: string;
  active: boolean;
  totalDoctors: number;
  createdAt: string;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

interface PageResponse<T> {
  content: T[];
  pageNumber: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export const specialtyService = {
  getAllActive: async () => {
    const response =
      await axiosClient.get<ApiResponse<Specialty[]>>("/specialties/all");
    return response.data.data;
  },

  search: async (keyword: string) => {
    const response = await axiosClient.get<ApiResponse<PageResponse<Specialty>>>(
      "/specialties",
      { params: { keyword, active: true, size: 50 } }
    );
    return response.data.data.content;
  },
};
