import { Link } from "react-router-dom";
import { Calendar, Clock, Eye, Stethoscope, User } from "lucide-react";
import type { AppointmentItem } from "@/api/patientService";
import {
  canRebookAppointment,
  classifyAppointmentBucket,
} from "@/utils/appointmentBucket";
import { RebookButton } from "@/components/booking/RebookButton";
import { PaymentStatusBadge } from "@/components/common/StatusBadge";
import { Card, CardBody, CardHeader } from "@/components/common/Card";
import { formatDoctorName } from "@/utils/doctorName";
import { formatDateVN } from "@/utils/formatDate";

// Thẻ lịch hẹn của bệnh nhân, dùng chung cho "Lịch hẹn của tôi" và trang chủ /app:
// đầu thẻ xanh (mã lịch + trạng thái + thanh toán + STT), thân trắng (bác sĩ, ngày, giờ, nút).

export function AppointmentBackendStatusBadge({ status }: { status?: string }) {
  const normalized = (status || "").toUpperCase();
  const map: Record<string, { label: string; className: string }> = {
    PENDING: { label: "Chờ xác nhận", className: "ui-badge ui-badge-warning" },
    CONFIRMED: { label: "Đã xác nhận", className: "ui-badge ui-badge-teal" },
    COMPLETED: { label: "Hoàn thành", className: "ui-badge ui-badge-success" },
    CANCELLED: { label: "Đã hủy", className: "ui-badge ui-badge-danger" },
    EXPIRED: { label: "Hết hạn", className: "ui-badge" },
    NO_SHOW: { label: "Không đến khám", className: "ui-badge ui-badge-danger" },
  };
  const info = map[normalized] || {
    label: status ? "Khác" : "Không xác định",
    className: "ui-badge",
  };
  return <span className={info.className}>{info.label}</span>;
}

function formatDoctorDisplayName(appt: AppointmentItem): string {
  return formatDoctorName(appt.doctorName, undefined, "Bác sĩ chuyên khoa");
}

function AppointmentCardBody({
  appt,
  nowMs,
  action,
}: {
  appt: AppointmentItem;
  nowMs: number;
  action: { label: string; className: string };
}) {
  return (
    <CardBody>
      <div
        style={{
          fontWeight: 700,
          fontSize: "1rem",
          marginBottom: "0.4rem",
        }}
      >
        <Stethoscope size={15} style={{ verticalAlign: "-2px", marginRight: 5 }} />
        {formatDoctorDisplayName(appt)}
        {appt.specialtyName ? ` — ${appt.specialtyName}` : ""}
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.4rem 1rem",
          fontSize: "0.86rem",
          color: "var(--color-text-strong)",
        }}
      >
        <span>
          <Calendar size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />
          Ngày: <strong>{formatDateVN(appt.appointmentDate)}</strong>
        </span>
        <span>
          <Clock size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />
          Khung giờ:{" "}
          <strong>
            {appt.startTime?.slice(0, 5)} – {appt.endTime?.slice(0, 5)}
          </strong>
        </span>
        {appt.patientName && (
          <span>
            <User size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />
            Bệnh nhân: <strong>{appt.patientName}</strong>
          </span>
        )}
      </div>

      {/* Chỉ nút này dẫn tới chi tiết (tránh bấm nhầm cả thẻ) */}
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          marginTop: "0.85rem",
        }}
      >
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {canRebookAppointment(appt, nowMs) && (
            <RebookButton appointment={appt} />
          )}
          <Link to={`/appointments/${appt.id}`} className={action.className}>
            <Eye size={15} /> {action.label}
          </Link>
        </div>
      </div>
    </CardBody>
  );
}

export function AppointmentCard({
  appt,
  nowMs,
}: {
  appt: AppointmentItem;
  nowMs: number;
}) {
  const bucket = classifyAppointmentBucket(appt, nowMs);
  const code = appt.bookingCode || `#${appt.id}`;

  if (bucket === "PAST_DUE") {
    return (
      <Card hoverable>
        <CardHeader title={code}>
          <span className="ui-badge ui-badge-warning">
            Đã qua giờ hẹn · chờ cập nhật kết quả
          </span>
        </CardHeader>
        <AppointmentCardBody
          appt={appt}
          nowMs={nowMs}
          action={{
            label: "Chi tiết phiếu khám",
            className: "btn btn-outline btn-sm",
          }}
        />
      </Card>
    );
  }

  if (bucket === "HISTORY") {
    return (
      <Card hoverable>
        <CardHeader title={code}>
          <AppointmentBackendStatusBadge status={appt.status} />
          <PaymentStatusBadge appointment={appt} />
        </CardHeader>
        <AppointmentCardBody
          appt={appt}
          nowMs={nowMs}
          action={{ label: "Xem chi tiết", className: "btn btn-ghost btn-sm" }}
        />
      </Card>
    );
  }

  // UPCOMING
  return (
    <Card hoverable>
      <CardHeader title={code}>
        <AppointmentBackendStatusBadge status={appt.status} />
        <PaymentStatusBadge appointment={appt} />
        {appt.queueNumber != null && (
          <span className="ui-badge ui-badge-info">STT: {appt.queueNumber}</span>
        )}
      </CardHeader>
      <AppointmentCardBody
        appt={appt}
        nowMs={nowMs}
        action={{
          label: "Chi tiết phiếu khám",
          className: "btn btn-outline btn-sm",
        }}
      />
    </Card>
  );
}
