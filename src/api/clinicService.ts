import { useEffect, useState } from "react";
import axiosClient from "@/api/axiosClient";

// Thông tin phòng khám công khai (GET /clinic), dùng ở trang chủ công khai và trang Hỗ trợ.
export interface ClinicInfo {
  name?: string;
  tagline?: string;
  description?: string;
  address?: string;
  phone?: string;
  email?: string;
  // Giờ làm việc lấy từ BE (GET /clinic -> openingHours); không có giá trị dự phòng
  openingHours?: string;
  latitude?: number;
  longitude?: number;
  mapEmbedUrl?: string;
}

export const DEFAULT_CLINIC: ClinicInfo = {
  name: "Phòng Khám Đa Khoa NUNU-Clinic",
  tagline: "Chăm sóc tận tâm — Đặt lịch chủ động, không cần chờ đợi",
  description:
    "Hệ thống phòng khám đa khoa tiêu chuẩn với đội ngũ bác sĩ chuyên khoa giàu kinh nghiệm, quy trình đặt lịch trực tuyến thông minh và thanh toán minh bạch.",
  address: "120 Nguyễn Văn Nghi, Phường 7, Quận Gò Vấp, TP. Hồ Chí Minh",
  phone: "1900 6868",
};

function fixUtf8Mojibake(str?: string): string | undefined {
  if (!str) return str;
  if (!/[ÃÄá»]/.test(str)) return str;
  try {
    const bytes = new Uint8Array([...str].map((ch) => ch.charCodeAt(0) & 0xff));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return str;
  }
}

// Bắt đầu bằng DEFAULT_CLINIC rồi ghép dữ liệu BE khi tải xong;
// lỗi mạng thì giữ thông tin mặc định (không hiện lỗi).
export function useClinicInfo(): ClinicInfo {
  const [clinic, setClinic] = useState<ClinicInfo>(DEFAULT_CLINIC);

  useEffect(() => {
    let active = true;
    axiosClient
      .get("/clinic")
      .then((res) => {
        if (!active) return;
        const payload = res.data?.data ?? res.data;
        if (payload && typeof payload === "object") {
          setClinic((prev) => ({
            ...prev,
            ...payload,
            name: fixUtf8Mojibake(payload.name) ?? prev.name,
            address: fixUtf8Mojibake(payload.address) ?? prev.address,
            description:
              fixUtf8Mojibake(payload.description) ?? prev.description,
            openingHours: fixUtf8Mojibake(payload.openingHours),
          }));
        }
      })
      .catch(() => {
        // Dùng thông tin mặc định nếu endpoint chưa sẵn sàng
      });
    return () => {
      active = false;
    };
  }, []);

  return clinic;
}
