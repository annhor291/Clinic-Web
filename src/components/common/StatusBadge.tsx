import type { AppointmentStatus, PaymentStatus } from "@/types/common";
import { hasAppointmentStarted } from "@/utils/appointmentBucket";

type BadgeVariant = "warning" | "teal" | "info" | "neutral" | "danger" | "success";

const APPOINTMENT_MAP: Record<string, { label: string; variant: BadgeVariant }> =
  {
    PENDING: { label: "Chờ xác nhận", variant: "warning" },
    CONFIRMED: { label: "Đã xác nhận", variant: "teal" },
    COMPLETED: { label: "Hoàn thành", variant: "neutral" },
    CANCELLED: { label: "Đã hủy", variant: "danger" },
    NO_SHOW: { label: "Không đến", variant: "danger" },
    EXPIRED: { label: "Hết hạn", variant: "neutral" },
  };

export function getAppointmentStatusLabel(status?: string | null): string {
  if (!status) return "Không xác định";
  return APPOINTMENT_MAP[status.toUpperCase()]?.label ?? "Khác";
}

export function AppointmentStatusBadge({
  status,
}: {
  status?: AppointmentStatus | string | null;
}) {
  if (!status) return null;
  const info = APPOINTMENT_MAP[status.toUpperCase()] ?? {
    label: "Khác",
    variant: "neutral" as const,
  };
  return (
    <span className={`ui-badge ui-badge-${info.variant}`}>{info.label}</span>
  );
}

export type FeePaymentSource = {
  status?: AppointmentStatus | string | null;
  paymentStatus?: PaymentStatus | string | null;
  appointmentDate?: string;
  appointmentTime?: string;
  startTime?: string;
};

/**
 * Hàm chung quyết định nhãn phí khám của một lịch hẹn (bệnh nhân / nhân viên / bác sĩ):
 * - SUCCESS → "Đã thanh toán"; REFUNDED → "Đã hoàn tiền"; REFUND_FAILED → "Hoàn tiền lỗi"
 *   (tiền thật, hiện ở mọi trạng thái lịch).
 * - "Chưa thanh toán" chỉ khi lịch CONFIRMED và chưa đến giờ bắt đầu khám
 *   (thiếu giờ để so sánh thì chỉ dựa vào CONFIRMED).
 * - Còn lại (PENDING, COMPLETED, NO_SHOW, CANCELLED, EXPIRED, CONFIRMED đã qua giờ,
 *   giao dịch dở dang PENDING/FAILED/CANCELLED) → null, không hiện nhãn.
 */
export function getFeePaymentLabel(
  appt: FeePaymentSource,
  nowMs: number = Date.now(),
): { label: string; variant: BadgeVariant } | null {
  const pay = (appt.paymentStatus || "").toUpperCase();
  if (pay === "SUCCESS") return { label: "Đã thanh toán", variant: "success" };
  if (pay === "REFUNDED") return { label: "Đã hoàn tiền", variant: "info" };
  if (pay === "REFUND_FAILED")
    return { label: "Hoàn tiền lỗi", variant: "danger" };

  const status = (appt.status || "").toUpperCase();
  if (status === "CONFIRMED" && !hasAppointmentStarted(appt, nowMs)) {
    return { label: "Chưa thanh toán", variant: "neutral" };
  }
  return null;
}

export function PaymentStatusBadge({
  appointment,
}: {
  appointment: FeePaymentSource;
}) {
  const info = getFeePaymentLabel(appointment);
  if (!info) return null;
  return (
    <span className={`ui-badge ui-badge-${info.variant}`}>{info.label}</span>
  );
}

// Trạng thái chi tiết của từng giao dịch — chỉ dùng ở trang quản trị thanh toán.
const TRANSACTION_MAP: Record<string, { label: string; variant: BadgeVariant }> =
  {
    PENDING: { label: "Đang chờ cổng thanh toán", variant: "warning" },
    SUCCESS: { label: "Thành công", variant: "success" },
    FAILED: { label: "Thất bại", variant: "danger" },
    CANCELLED: { label: "Giao dịch đã hủy", variant: "neutral" },
    REFUNDED: { label: "Đã hoàn tiền", variant: "info" },
    REFUND_FAILED: { label: "Hoàn tiền lỗi", variant: "danger" },
  };

export function TransactionStatusBadge({
  status,
}: {
  status?: PaymentStatus | string | null;
}) {
  if (!status) return null;
  const info = TRANSACTION_MAP[status.toUpperCase()] ?? {
    label: "Khác",
    variant: "neutral" as const,
  };
  return (
    <span className={`ui-badge ui-badge-${info.variant}`}>{info.label}</span>
  );
}
