import type { AppointmentStatus, PaymentStatus } from "@/types/common";

const APPOINTMENT_MAP: Record<
  string,
  { label: string; variant: "warning" | "teal" | "info" | "neutral" | "danger" }
> = {
  PENDING: { label: "Chờ xác nhận", variant: "warning" },
  CONFIRMED: { label: "Đã xác nhận", variant: "teal" },
  COMPLETED: { label: "Hoàn thành", variant: "neutral" },
  CANCELLED: { label: "Đã huỷ", variant: "danger" },
  NO_SHOW: { label: "Không đến", variant: "danger" },
  EXPIRED: { label: "Hết hạn", variant: "neutral" },
};

const PAYMENT_MAP: Record<
  string,
  { label: string; variant: "warning" | "teal" | "info" | "neutral" | "danger" }
> = {
  PENDING: { label: "Chờ thanh toán", variant: "warning" },
  SUCCESS: { label: "Đã thanh toán", variant: "teal" },
  FAILED: { label: "Thất bại", variant: "danger" },
  CANCELLED: { label: "Đã hủy", variant: "neutral" },
  REFUNDED: { label: "Đã hoàn tiền", variant: "info" },
  REFUND_FAILED: { label: "Hoàn tiền lỗi", variant: "danger" },
};

export function AppointmentStatusBadge({
  status,
}: {
  status?: AppointmentStatus | string | null;
}) {
  if (!status) return null;
  const info = APPOINTMENT_MAP[status.toUpperCase()] ?? {
    label: status,
    variant: "neutral" as const,
  };
  return (
    <span className={`ui-badge ui-badge-${info.variant}`}>{info.label}</span>
  );
}

export function PaymentStatusBadge({
  status,
}: {
  status?: PaymentStatus | string | null;
}) {
  if (!status) {
    return <span className="ui-badge ui-badge-neutral">Chưa thanh toán</span>;
  }
  const info = PAYMENT_MAP[status.toUpperCase()] ?? {
    label: status,
    variant: "neutral" as const,
  };
  return (
    <span className={`ui-badge ui-badge-${info.variant}`}>{info.label}</span>
  );
}
