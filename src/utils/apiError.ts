import axios from "axios";
import type { UserRole } from "@/types/common";

export function extractApiError(
  err: unknown,
  fallback = "Đã có lỗi xảy ra, vui lòng thử lại.",
): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | {
          message?: string;
          error?: string;
          errors?: Record<string, string> | string[];
        }
      | undefined;

    if (data?.message) return data.message;
    if (data?.error) return data.error;
    if (Array.isArray(data?.errors) && data.errors.length > 0) {
      return data.errors.join(", ");
    }
    if (data?.errors && typeof data.errors === "object") {
      return Object.values(data.errors).join(", ");
    }
    if (err.message === "Network Error") {
      return "Không thể kết nối đến máy chủ. Vui lòng kiểm tra mạng.";
    }
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export function getHomeRouteByRole(role?: string | null): string {
  switch (role?.toUpperCase() as UserRole) {
    case "ADMIN":
      return "/admin";
    case "RECEPTIONIST":
      return "/staff";
    case "DOCTOR":
      return "/doctor";
    case "PATIENT":
    default:
      return "/app";
  }
}

export function getRoleLabel(role?: string | null): string {
  switch (role?.toUpperCase() as UserRole) {
    case "ADMIN":
      return "Quản trị viên";
    case "RECEPTIONIST":
      return "Lễ tân";
    case "DOCTOR":
      return "Bác sĩ";
    case "PATIENT":
    default:
      return "Bệnh nhân";
  }
}
