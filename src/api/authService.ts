import axiosClient from "./axiosClient";

interface AuthResponseData {
  token: string;
  refreshToken: string;
  userId: number;
  username: string;
  email: string;
  role: string;
  profileId: number | null;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export const authService = {
  login: async (email: string, password: string) => {
    const response = await axiosClient.post<ApiResponse<AuthResponseData>>(
      "/auth/login",
      { email, password },
    );
    return response.data.data;
  },
};
