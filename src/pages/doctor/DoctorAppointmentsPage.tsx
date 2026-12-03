import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  Hash,
  Phone,
  Stethoscope,
  UserX,
} from "lucide-react";
import { doctorPortalService } from "@/api/doctorPortalService";
import type { AppointmentItem } from "@/api/patientService";
import {
  AppointmentStatusBadge,
  PaymentStatusBadge,
} from "@/components/common/StatusBadge";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";
import { formatDateVN } from "@/utils/formatDate";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";

function getTodayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
}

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

export function DoctorAppointmentsPage() {
  const toast = useToast();
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [modalState, setModalState] = useState<{
    type: "COMPLETE" | "NO_SHOW";
    appt: AppointmentItem;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await doctorPortalService.getMyAppointments({
        date: selectedDate || undefined,
        size: 100,
      });
      setAppointments(Array.isArray(list) ? list : []);
    } catch (err) {
      setErrorMsg(extractApiError(err, "Không thể tải danh sách lịch khám."));
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const handleConfirmAction = async () => {
    if (!modalState) return;
    setSubmitting(true);
    try {
      if (modalState.type === "COMPLETE") {
        await doctorPortalService.completeAppointment(modalState.appt.id);
        toast.success("Đã hoàn thành lượt khám!");
      } else {
        await doctorPortalService.markNoShow(modalState.appt.id);
        toast.success("Đã ghi nhận bệnh nhân không đến.");
      }
      setModalState(null);
      await fetchAppointments();
    } catch (err) {
      toast.error(
        extractApiError(err, "Không thể cập nhật trạng thái lượt khám."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Khám chữa bệnh hàng ngày"
        title="Lịch hẹn khám"
        description="Danh sách bệnh nhân đặt hẹn theo ngày và cập nhật kết quả lượt khám"
        actions={
          <>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Calendar size={18} color="var(--color-primary)" />
              <input
                type="date"
                className="form-input"
                style={{ width: "auto" }}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
              {selectedDate && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setSelectedDate("")}
                >
                  Tất cả ngày
                </button>
              )}
            </div>
          </>
        }
      />

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

      {loading ? (
        <div
          style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="ui-card">
              <div
                className="skeleton-line"
                style={{ width: "45%", height: 22, marginBottom: 10 }}
              />
              <div className="skeleton-line" style={{ width: "75%" }} />
            </div>
          ))}
        </div>
      ) : appointments.length === 0 ? (
        <div className="ui-card state-box">
          <Stethoscope size={36} />
          <h3>
            {selectedDate
              ? `Không có lịch hẹn nào trong ngày ${selectedDate}`
              : "Chưa có lịch hẹn khám nào"}
          </h3>
          <p>Chọn ngày khác hoặc bấm "Tất cả ngày" để xem toàn bộ lịch hẹn.</p>
        </div>
      ) : (
        <div
          style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}
        >
          {appointments.map((appt) => {
            const st = appt.status?.toUpperCase();
            const canProcess = st === "CONFIRMED";
            const notStartedYet = isBeforeAppointmentStart(
              appt.appointmentDate,
              appt.startTime,
            );

            return (
              <div
                key={appt.id}
                className="ui-card"
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "1rem",
                }}
              >
                <div style={{ flex: 1, minWidth: 260 }}>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      gap: "0.55rem",
                      marginBottom: "0.45rem",
                    }}
                  >
                    <span className="mono-code">
                      {appt.bookingCode || `#${appt.id}`}
                    </span>
                    {appt.queueNumber != null && (
                      <span className="ui-badge ui-badge-info">
                        <Hash size={12} /> STT: {appt.queueNumber}
                      </span>
                    )}
                    <AppointmentStatusBadge status={appt.status} />
                    <PaymentStatusBadge appointment={appt} />
                    {appt.delayed && (
                      <span className="ui-badge ui-badge-warning">
                        <AlertTriangle size={12} style={{ marginRight: 3 }} />
                        Trễ giờ
                      </span>
                    )}
                  </div>

                  <h3 style={{ fontSize: "1.08rem", marginBottom: "0.25rem" }}>
                    Bệnh nhân: {appt.patientName || "Chưa cập nhật"}
                    {appt.specialtyName && (
                      <span
                        style={{
                          fontWeight: 500,
                          fontSize: "0.9rem",
                          color: "var(--color-text-muted)",
                        }}
                      >
                        {" "}
                        - {appt.specialtyName}
                      </span>
                    )}
                  </h3>

                  <div
                    style={{
                      fontSize: "0.86rem",
                      color: "var(--color-text-muted)",
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "1rem",
                    }}
                  >
                    <span>
                      <Calendar size={14} style={{ verticalAlign: "-2px" }} />{" "}
                      Ngày: <strong>{formatDateVN(appt.appointmentDate)}</strong>
                    </span>
                    <span>
                      <Clock size={14} style={{ verticalAlign: "-2px" }} />{" "}
                      Khung giờ:{" "}
                      <strong>
                        {appt.startTime?.slice(0, 5)} –{" "}
                        {appt.endTime?.slice(0, 5)}
                      </strong>
                    </span>
                    {appt.patientPhone && (
                      <span>
                        <Phone size={14} style={{ verticalAlign: "-2px" }} />{" "}
                        SĐT: <strong>{appt.patientPhone}</strong>
                      </span>
                    )}
                  </div>

                  {(appt.symptoms || appt.note) && (
                    <div
                      style={{
                        marginTop: "0.55rem",
                        padding: "0.55rem 0.8rem",
                        borderRadius: "var(--radius-sm)",
                        background: "var(--color-surface-subtle)",
                        fontSize: "0.86rem",
                      }}
                    >
                      <strong>Triệu chứng / Ghi chú:</strong>{" "}
                      {appt.symptoms || appt.note}
                    </div>
                  )}

                  {appt.cancellationReason && (
                    <div
                      style={{
                        marginTop: "0.5rem",
                        fontSize: "0.84rem",
                        color: "var(--color-danger)",
                      }}
                    >
                      <strong>
                        {appt.cancelledByClinic
                          ? "Phòng khám hủy:"
                          : "Lý do hủy:"}
                      </strong>{" "}
                      {appt.cancellationReason}
                    </div>
                  )}
                </div>

                <div
                  style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}
                >
                  <Link
                    to={`/doctor/appointments/${appt.id}`}
                    state={{ appointment: appt }}
                    className="btn btn-outline btn-sm"
                  >
                    <Eye size={15} /> Chi tiết
                  </Link>

                  {canProcess && (
                    <>
                      <button
                        type="button"
                        className="btn btn-teal btn-sm"
                        disabled={notStartedYet}
                        title={notStartedYet ? "Chưa đến giờ khám" : undefined}
                        onClick={() =>
                          setModalState({ type: "COMPLETE", appt })
                        }
                      >
                        <CheckCircle2 size={15} /> Hoàn thành khám
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={notStartedYet}
                        title={notStartedYet ? "Chưa đến giờ khám" : undefined}
                        onClick={() => setModalState({ type: "NO_SHOW", appt })}
                      >
                        <UserX size={15} /> Không đến
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(modalState)}
        variant={modalState?.type === "COMPLETE" ? "primary" : "danger"}
        title={
          modalState?.type === "COMPLETE"
            ? "Xác nhận hoàn thành lượt khám"
            : "Đánh dấu bệnh nhân không đến"
        }
        description={
          modalState?.type === "COMPLETE"
            ? "Xác nhận đã khám xong cho bệnh nhân này?"
            : `Ghi nhận bệnh nhân ${modalState?.appt.patientName || ""} vắng mặt (NO_SHOW)?`
        }
        confirmText={
          modalState?.type === "COMPLETE" ? "Hoàn thành" : "Xác nhận không đến"
        }
        loading={submitting}
        onConfirm={handleConfirmAction}
        onClose={() => setModalState(null)}
      />
    </PageContainer>
  );
}
