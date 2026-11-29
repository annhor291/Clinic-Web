import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Hash,
  Phone,
  RefreshCw,
  Stethoscope,
  User,
  UserX,
} from "lucide-react";
import { doctorPortalService } from "@/api/doctorPortalService";
import type { AppointmentItem } from "@/api/patientService";
import { AppointmentStatusBadge } from "@/components/common/StatusBadge";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";

function isBeforeAppointmentStart(
  appointmentDate?: string,
  startTime?: string,
): boolean {
  if (!appointmentDate || !startTime) return false;
  const normalizedTime =
    startTime.length === 5 ? `${startTime}:00` : startTime.slice(0, 8);
  const startAt = new Date(`${appointmentDate}T${normalizedTime}`);
  if (Number.isNaN(startAt.getTime())) return false;
  return new Date() < startAt;
}

export function DoctorAppointmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const toast = useToast();

  const initialAppt =
    (location.state as { appointment?: AppointmentItem } | null)?.appointment ||
    null;

  const [appointment, setAppointment] = useState<AppointmentItem | null>(
    initialAppt,
  );
  const [loading, setLoading] = useState(!initialAppt);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [modalType, setModalType] = useState<"COMPLETE" | "NO_SHOW" | null>(
    null,
  );
  const [submitting, setSubmitting] = useState(false);

  const loadAppointment = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await doctorPortalService.getAppointmentById(id);
      setAppointment(data);
    } catch (err) {
      setErrorMsg(extractApiError(err, "Không thể tải chi tiết lịch hẹn."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAppointment();
  }, [loadAppointment]);

  const handleConfirmAction = async () => {
    if (!appointment || !modalType) return;
    setSubmitting(true);
    try {
      if (modalType === "COMPLETE") {
        const updated = await doctorPortalService.completeAppointment(
          appointment.id,
        );
        setAppointment(updated);
        toast.success("Đã hoàn thành lượt khám!");
      } else {
        const updated = await doctorPortalService.markNoShow(appointment.id);
        setAppointment(updated);
        toast.success("Đã ghi nhận bệnh nhân không đến.");
      }
      setModalType(null);
    } catch (err) {
      toast.error(
        extractApiError(err, "Không thể cập nhật trạng thái lượt khám."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="page-container page-narrow">
        <div className="ui-card">
          <div
            className="skeleton-line"
            style={{ width: "45%", height: 24, marginBottom: 14 }}
          />
          <div className="skeleton-line" style={{ height: 200 }} />
        </div>
      </div>
    );
  }

  if (!appointment) {
    return (
      <div className="page-container page-narrow">
        <div className="ui-card state-box">
          <AlertCircle size={36} />
          <h3>Không tìm thấy lịch hẹn</h3>
          <p>
            {errorMsg || "Lịch hẹn không tồn tại hoặc không thuộc ca trực."}
          </p>
          <Link to="/doctor/appointments" className="btn btn-teal">
            Quay lại danh sách lịch hẹn
          </Link>
        </div>
      </div>
    );
  }

  const st = (appointment.status || "").toUpperCase();
  const canProcess = st === "CONFIRMED";
  const notStartedYet = isBeforeAppointmentStart(
    appointment.appointmentDate,
    appointment.startTime,
  );

  const displayCancelReason =
    appointment.cancellationReason ?? appointment.cancelReason;

  return (
    <div className="page-container page-narrow">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "0.75rem",
        }}
      >
        <Link
          to="/doctor/appointments"
          className="btn btn-ghost btn-sm"
          style={{ paddingLeft: 0 }}
        >
          <ArrowLeft size={16} /> Quay lại danh sách lịch hẹn
        </Link>

        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={loadAppointment}
        >
          <RefreshCw size={14} /> Làm mới
        </button>
      </div>

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

      <div className="ui-card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: "1rem",
            paddingBottom: "1rem",
            borderBottom: "1px solid var(--color-border)",
          }}
        >
          <div>
            <div className="page-eyebrow">Chi tiết lượt khám</div>
            <h1 style={{ fontSize: "1.4rem", margin: 0 }}>
              Mã phiếu: {appointment.bookingCode || `#${appointment.id}`}
            </h1>
            <div
              style={{
                marginTop: 6,
                display: "flex",
                flexWrap: "wrap",
                gap: "0.5rem",
                alignItems: "center",
              }}
            >
              <AppointmentStatusBadge status={appointment.status} />
              {appointment.paymentStatus && (
                <span className="ui-badge">
                  Thanh toán: {appointment.paymentStatus}
                </span>
              )}
            </div>
          </div>

          {appointment.queueNumber != null && (
            <div
              style={{
                background: "var(--color-primary-light)",
                border: "1.5px solid var(--color-primary)",
                borderRadius: "var(--radius-md)",
                padding: "0.65rem 1.15rem",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  color: "var(--color-primary-dark)",
                  textTransform: "uppercase",
                }}
              >
                <Hash size={11} style={{ verticalAlign: "-1px" }} /> Số thứ tự
              </div>
              <div
                style={{
                  fontSize: "1.75rem",
                  fontWeight: 800,
                  color: "var(--color-primary-dark)",
                  lineHeight: 1.1,
                }}
              >
                #{appointment.queueNumber}
              </div>
            </div>
          )}
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "1rem",
            padding: "1.15rem 0",
            borderBottom: "1px solid var(--color-border)",
          }}
        >
          <div>
            <div
              style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}
            >
              <User size={13} /> Bệnh nhân
            </div>
            <div style={{ fontWeight: 700, marginTop: 3 }}>
              {appointment.patientName || "Chưa cập nhật"}
            </div>
          </div>

          <div>
            <div
              style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}
            >
              <Phone size={13} /> Số điện thoại liên hệ
            </div>
            <div style={{ fontWeight: 700, marginTop: 3 }}>
              {appointment.patientPhone || "Chưa cập nhật"}
            </div>
          </div>

          <div>
            <div
              style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}
            >
              <Calendar size={13} /> Ngày khám
            </div>
            <div style={{ fontWeight: 700, marginTop: 3 }}>
              {appointment.appointmentDate}
            </div>
          </div>

          <div>
            <div
              style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}
            >
              <Clock size={13} /> Khung giờ khám
            </div>
            <div style={{ fontWeight: 700, marginTop: 3 }}>
              {appointment.startTime?.slice(0, 5)} –{" "}
              {appointment.endTime?.slice(0, 5)}
            </div>
          </div>

          {appointment.specialtyName && (
            <div>
              <div
                style={{
                  fontSize: "0.78rem",
                  color: "var(--color-text-muted)",
                }}
              >
                <Stethoscope size={13} /> Chuyên khoa
              </div>
              <div style={{ fontWeight: 700, marginTop: 3 }}>
                {appointment.specialtyName}
              </div>
            </div>
          )}

          {appointment.consultationFee != null && (
            <div>
              <div
                style={{
                  fontSize: "0.78rem",
                  color: "var(--color-text-muted)",
                }}
              >
                <CreditCard size={13} /> Phí khám
              </div>
              <div
                style={{
                  fontWeight: 800,
                  color: "var(--color-primary-dark)",
                  marginTop: 3,
                }}
              >
                {appointment.consultationFee.toLocaleString("vi-VN")} VND
              </div>
            </div>
          )}
        </div>

        <div style={{ paddingTop: "1rem" }}>
          <div style={{ marginBottom: "0.75rem" }}>
            <div
              style={{
                fontSize: "0.82rem",
                fontWeight: 600,
                color: "var(--color-text-muted)",
                marginBottom: 4,
              }}
            >
              <FileText size={13} /> Triệu chứng / Lý do khám của bệnh nhân
            </div>
            <div
              style={{
                padding: "0.75rem 0.95rem",
                borderRadius: "var(--radius-sm)",
                background: "var(--color-surface-subtle)",
                border: "1px solid var(--color-border)",
                fontSize: "0.93rem",
              }}
            >
              {appointment.symptoms ||
                appointment.note ||
                "Bệnh nhân không nhập mô tả triệu chứng."}
            </div>
          </div>

          {appointment.symptoms && appointment.note && (
            <div
              style={{
                marginTop: "0.75rem",
                padding: "0.75rem 0.95rem",
                borderRadius: "var(--radius-sm)",
                background: "var(--color-surface-subtle)",
                border: "1px solid var(--color-border)",
                fontSize: "0.9rem",
              }}
            >
              <strong>Ghi chú bổ sung:</strong> {appointment.note}
            </div>
          )}

          {displayCancelReason && (
            <div
              style={{
                marginTop: "0.75rem",
                padding: "0.75rem 0.95rem",
                borderRadius: "var(--radius-sm)",
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#991b1b",
                fontSize: "0.9rem",
              }}
            >
              <strong>
                {appointment.cancelledByClinic
                  ? "Phòng khám huỷ:"
                  : "Lý do huỷ:"}
              </strong>{" "}
              {displayCancelReason}
            </div>
          )}
        </div>

        {canProcess && (
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.65rem",
              marginTop: "1.25rem",
              paddingTop: "1rem",
              borderTop: "1px solid var(--color-border)",
            }}
          >
            <button
              type="button"
              className="btn btn-teal"
              disabled={notStartedYet}
              title={notStartedYet ? "Chưa đến giờ khám" : undefined}
              onClick={() => setModalType("COMPLETE")}
            >
              <CheckCircle2 size={16} /> Hoàn thành khám
            </button>

            <button
              type="button"
              className="btn btn-outline"
              disabled={notStartedYet}
              title={notStartedYet ? "Chưa đến giờ khám" : undefined}
              onClick={() => setModalType("NO_SHOW")}
            >
              <UserX size={16} /> Bệnh nhân không đến
            </button>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(modalType)}
        variant={modalType === "COMPLETE" ? "primary" : "danger"}
        title={
          modalType === "COMPLETE"
            ? "Xác nhận hoàn thành lượt khám"
            : "Đánh dấu bệnh nhân không đến"
        }
        description={
          modalType === "COMPLETE"
            ? "Xác nhận đã khám xong cho bệnh nhân này?"
            : `Ghi nhận bệnh nhân ${appointment.patientName || ""} vắng mặt (NO_SHOW)?`
        }
        confirmText={
          modalType === "COMPLETE" ? "Hoàn thành" : "Xác nhận không đến"
        }
        loading={submitting}
        onConfirm={handleConfirmAction}
        onClose={() => setModalType(null)}
      />
    </div>
  );
}
