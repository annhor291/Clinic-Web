import axios from "axios";
import type { UserRole } from "@/types/common";

export function extractApiError(
  err: unknown,
  fallback = "Đã có lỗi xảy ra, vui lòng thử lại.",
): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | {
          success?: boolean;
          message?: string;
          error?: string;
          errors?: Record<string, string> | string[];
          data?: unknown;
        }
      | undefined;

    // Lỗi validation của BE: message chung "Dữ liệu không hợp lệ",
    // chi tiết từng trường nằm trong data: { field: "thông báo" }
    if (
      data?.success === false &&
      data.data &&
      typeof data.data === "object" &&
      !Array.isArray(data.data)
    ) {
      const fieldMessages = Object.values(data.data as Record<string, unknown>)
        .filter((v): v is string => typeof v === "string" && v.trim() !== "")
        .map((v) => v.trim());
      if (fieldMessages.length > 0) return fieldMessages.join(", ");
    }

    if (data?.message) return data.message;
    // Spring Security trả 403 không kèm message (chỉ "Forbidden")
    if (err.response?.status === 403) {
      return "Bạn không có quyền thực hiện thao tác này.";
    }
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

/** Lỗi 404 từ BE (vd. GET /patients/me khi tài khoản chưa có hồ sơ). */
export function isNotFoundError(err: unknown): boolean {
  return axios.isAxiosError(err) && err.response?.status === 404;
}
