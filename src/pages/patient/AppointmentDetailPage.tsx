import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CalendarClock,
  CalendarPlus,
  Clock,
  CreditCard,
  Hash,
  Info,
  Stethoscope,
  User,
  XCircle,
} from "lucide-react";
import {
  patientService,
  type AppointmentItem,
  type AppointmentSuggestionItem,
  type DoctorItem,
  type ScheduleQueueStatus,
  type TimeSlotItem,
} from "@/api/patientService";
import {
  AppointmentStatusBadge,
  PaymentStatusBadge,
} from "@/components/common/StatusBadge";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";

const MAX_CANCEL_REASON_LEN = 500;
const QUEUE_POLL_MS = 30000;

function getTodayLocalISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
}

export function AppointmentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [appointment, setAppointment] = useState<AppointmentItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Gợi ý khung giờ tương tự khi phòng khám hủy
  const [suggestions, setSuggestions] = useState<AppointmentSuggestionItem[]>(
    [],
  );
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  // Trạng thái hàng chờ trong ngày khám
  const [queueStatus, setQueueStatus] = useState<ScheduleQueueStatus | null>(
    null,
  );

  // Hủy lịch hẹn
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelTouched, setCancelTouched] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [repaying, setRepaying] = useState(false);

  const fetchDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await patientService.getAppointmentById(id);
      setAppointment(data);
    } catch (err) {
      setErrorMsg(extractApiError(err, "Không thể tải thông tin phiếu khám."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  // Chỉ gọi GET /appointments/{id}/suggestions khi status === "CANCELLED" và cancelledByClinic === true
  useEffect(() => {
    if (
      !appointment?.id ||
      appointment.status?.toUpperCase() !== "CANCELLED" ||
      appointment.cancelledByClinic !== true
    ) {
      setSuggestions([]);
      return;
    }

    let active = true;
    setLoadingSuggestions(true);
    patientService
      .getAppointmentSuggestions(appointment.id)
      .then((list) => {
        if (active) setSuggestions(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (active) setSuggestions([]);
      })
      .finally(() => {
        if (active) setLoadingSuggestions(false);
      });

    return () => {
      active = false;
    };
  }, [appointment?.id, appointment?.status, appointment?.cancelledByClinic]);

  // Gọi GET /doctor-schedules/{scheduleId}/queue-status mỗi 30s khi CONFIRMED + hôm nay + có scheduleId
  useEffect(() => {
    const isConfirmed = appointment?.status?.toUpperCase() === "CONFIRMED";
    const isToday = appointment?.appointmentDate === getTodayLocalISO();
    const scheduleId = appointment?.scheduleId;

    if (!isConfirmed || !isToday || !scheduleId) {
      setQueueStatus(null);
      return;
    }

    let active = true;

    const loadQueueStatus = () => {
      patientService
        .getScheduleQueueStatus(scheduleId)
        .then((data) => {
          if (active) setQueueStatus(data);
        })
        .catch(() => {
          if (active) setQueueStatus(null);
        });
    };

    loadQueueStatus();
    const intervalId = window.setInterval(loadQueueStatus, QUEUE_POLL_MS);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [
    appointment?.status,
    appointment?.appointmentDate,
    appointment?.scheduleId,
  ]);

  const trimmedCancelReason = cancelReason.trim();
  const cancelReasonInvalid =
    trimmedCancelReason.length === 0 ||
    trimmedCancelReason.length > MAX_CANCEL_REASON_LEN;

  const handleCancel = async () => {
    if (!appointment) return;
    setCancelTouched(true);
    if (cancelReasonInvalid) return;

    setCancelling(true);
    try {
      await patientService.cancelAppointment(
        appointment.id,
        trimmedCancelReason,
      );
      toast.success("Đã huỷ lịch hẹn.");
      setCancelOpen(false);
      setCancelReason("");
      setCancelTouched(false);
      await fetchDetail();
    } catch (err) {
      toast.error(extractApiError(err, "Không thể huỷ lịch hẹn này."));
    } finally {
      setCancelling(false);
    }
  };

  const handleRetryPayment = async () => {
    if (!appointment) return;
    setRepaying(true);
    try {
      const res = await patientService.createPayment(appointment.id);
      if (res.paymentUrl) {
        window.location.href = res.paymentUrl;
      } else {
        toast.info("Đã khởi tạo yêu cầu thanh toán.");
        await fetchDetail();
      }
    } catch (err) {
      toast.error(extractApiError(err, "Không thể khởi tạo thanh toán lại."));
    } finally {
      setRepaying(false);
    }
  };

  const handleSelectSuggestion = (item: AppointmentSuggestionItem) => {
    const doctorPayload: DoctorItem = {
      id: item.doctorId,
      fullName: item.doctorName,
      degree: item.doctorTitle,
      title: item.doctorTitle,
      specialtyName: item.specialtyName,
      consultationFee: item.consultationFee,
    };

    const slotPayload: TimeSlotItem = {
      id: item.timeSlotId,
      doctorId: item.doctorId,
      date: item.slotDate,
      startTime: item.startTime,
      endTime: item.endTime,
      available: true,
    };

    navigate("/booking/confirm", {
      state: {
        doctor: doctorPayload,
        slot: slotPayload,
        appointmentDate: item.slotDate,
        patientId: appointment?.patientId,
      },
    });
  };

  if (loading) {
    return (
      <div className="page-container page-narrow">
        <div className="ui-card">
          <div
            className="skeleton-line"
            style={{ width: "45%", height: 26, marginBottom: 14 }}
          />
          <div className="skeleton-line" style={{ height: 120 }} />
        </div>
      </div>
    );
  }

  if (errorMsg || !appointment) {
    return (
      <div className="page-container page-narrow">
        <div className="alert-banner alert-danger">
          {errorMsg || "Không tìm thấy phiếu khám."}
        </div>
        <Link to="/appointments" className="btn btn-secondary">
          Quay lại danh sách lịch hẹn
        </Link>
      </div>
    );
  }

  const canCancelOrReschedule = ["PENDING", "CONFIRMED"].includes(
    appointment.status?.toUpperCase(),
  );
  const needsPayment =
    appointment.status?.toUpperCase() === "PENDING" &&
    (!appointment.paymentStatus ||
      ["PENDING", "FAILED", "CANCELLED"].includes(
        appointment.paymentStatus.toUpperCase(),
      ));

  const isClinicCancelled =
    appointment.status?.toUpperCase() === "CANCELLED" &&
    appointment.cancelledByClinic === true;

  const displayCancelReason =
    appointment.cancellationReason ?? appointment.cancelReason;
  const displayEstimated =
    appointment.estimatedTimeLabel ??
    (appointment.estimatedTime ? appointment.estimatedTime.slice(0, 5) : null);

  const currentServing = queueStatus?.currentServingNumber ?? null;
  const myQueueNumber = appointment.queueNumber ?? null;
  const turnsAhead =
    currentServing != null && myQueueNumber != null
      ? Math.max(0, myQueueNumber - currentServing)
      : null;

  return (
    <div className="page-container page-narrow">
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        style={{ paddingLeft: 0, marginBottom: "0.75rem" }}
        onClick={() => navigate("/appointments")}
      >
        <ArrowLeft size={16} /> Quay lại danh sách lịch hẹn
      </button>

      {/* Thẻ Tình trạng khám hôm nay */}
      {queueStatus && (
        <div
          className="ui-card"
          style={{
            marginBottom: "1.25rem",
            borderColor: "var(--color-primary)",
            background: "var(--color-primary-light)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "0.75rem",
              marginBottom: queueStatus.delayed ? "0.75rem" : 0,
            }}
          >
            <div
              style={{ display: "flex", alignItems: "center", gap: "0.7rem" }}
            >
              <Activity size={22} color="var(--color-primary-dark)" />
              <div>
                <div
                  style={{
                    fontSize: "0.8rem",
                    fontWeight: 700,
                    color: "var(--color-primary-dark)",
                    textTransform: "uppercase",
                  }}
                >
                  Tình trạng khám hôm nay
                </div>
                <div style={{ fontSize: "1.05rem", fontWeight: 800 }}>
                  {currentServing == null
                    ? "Ca khám chưa bắt đầu"
                    : `Đang khám số ${currentServing} / ${queueStatus.totalInShift}`}
                </div>
              </div>
            </div>

            {myQueueNumber != null && currentServing != null && (
              <div style={{ textAlign: "right" }}>
                <div
                  style={{
                    fontSize: "0.86rem",
                    fontWeight: 700,
                    color: "var(--color-primary-dark)",
                  }}
                >
                  Số của bạn: #{myQueueNumber}
                </div>
                <div
                  style={{
                    fontSize: "0.9rem",
                    fontWeight: 800,
                    color:
                      turnsAhead === 0
                        ? "var(--color-accent)"
                        : "var(--color-text)",
                  }}
                >
                  {turnsAhead === 0
                    ? "Đến lượt bạn"
                    : `Còn ${turnsAhead} lượt trước bạn`}
                </div>
              </div>
            )}
          </div>

          {queueStatus.delayed && queueStatus.delayMessage && (
            <div
              className="alert-banner alert-warning"
              style={{ marginBottom: 0 }}
            >
              <AlertTriangle
                size={18}
                style={{ flexShrink: 0, marginTop: 2 }}
              />
              <span>{queueStatus.delayMessage}</span>
            </div>
          )}
        </div>
      )}

      {/* Cảnh báo trễ giờ từ backend (delayed / delayMessage) */}
      {(appointment.delayed || appointment.isLateWarning) && (
        <div className="alert-banner alert-warning">
          <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Thông báo tiến độ khám:</strong>{" "}
            {appointment.delayMessage ||
              "Lịch khám hiện đang có điều chỉnh về thời gian dự kiến. Vui lòng theo dõi thông báo từ phòng khám."}
          </div>
        </div>
      )}

      {/* Ghi chú hướng dẫn đến khám (arrivalNote) */}
      {appointment.arrivalNote && (
        <div className="alert-banner alert-teal">
          <Info size={19} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{appointment.arrivalNote}</span>
        </div>
      )}

      {/* Phiếu khám điện tử */}
      <div className="ui-card" style={{ padding: 0, overflow: "hidden" }}>
        {/* Header phiếu */}
        <div
          style={{
            background:
              "linear-gradient(135deg, var(--color-primary-dark), var(--color-primary))",
            color: "#fff",
            padding: "1.5rem 1.75rem",
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "1rem",
          }}
        >
          <div>
            <div
              style={{
                fontSize: "0.78rem",
                textTransform: "uppercase",
                opacity: 0.85,
              }}
            >
              Phiếu khám bệnh điện tử
            </div>
            <h1
              style={{
                color: "#fff",
                fontSize: "1.45rem",
                margin: "0.2rem 0 0",
              }}
            >
              Mã đặt lịch: {appointment.bookingCode || `#${appointment.id}`}
            </h1>
          </div>

          {appointment.queueNumber != null && (
            <div
              style={{
                background: "rgba(255,255,255,0.18)",
                border: "1px solid rgba(255,255,255,0.35)",
                borderRadius: "var(--radius-md)",
                padding: "0.65rem 1.15rem",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontSize: "0.72rem",
                  textTransform: "uppercase",
                  opacity: 0.9,
                }}
              >
                Số thứ tự khám
              </div>
              <div
                style={{
                  fontSize: "1.75rem",
                  fontWeight: 800,
                  lineHeight: 1.1,
                }}
              >
                <Hash size={18} style={{ verticalAlign: "-2px" }} />
                {appointment.queueNumber}
              </div>
            </div>
          )}
        </div>

        {/* Body phiếu */}
        <div style={{ padding: "1.75rem" }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.65rem",
              marginBottom: "1.5rem",
            }}
          >
            <AppointmentStatusBadge status={appointment.status} />
            <PaymentStatusBadge status={appointment.paymentStatus} />
          </div>

          <div
            className="grid-2"
            style={{ gap: "1.15rem", marginBottom: "1.5rem" }}
          >
            <div style={{ display: "flex", gap: "0.65rem" }}>
              <Stethoscope size={19} color="var(--color-primary)" />
              <div>
                <div
                  style={{
                    fontSize: "0.8rem",
                    color: "var(--color-text-muted)",
                  }}
                >
                  Bác sĩ khám
                </div>
                <div style={{ fontWeight: 700 }}>
                  {appointment.doctorName
                    ? `BS. ${appointment.doctorName}`
                    : "Bác sĩ phụ trách"}
                </div>
                {appointment.specialtyName && (
                  <div
                    style={{
                      fontSize: "0.84rem",
                      color: "var(--color-primary)",
                    }}
                  >
                    {appointment.specialtyName}
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: "flex", gap: "0.65rem" }}>
              <User size={19} color="var(--color-primary)" />
              <div>
                <div
                  style={{
                    fontSize: "0.8rem",
                    color: "var(--color-text-muted)",
                  }}
                >
                  Bệnh nhân
                </div>
                <div style={{ fontWeight: 700 }}>
                  {appointment.patientName || "Bản thân"}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: "0.65rem" }}>
              <Calendar size={19} color="var(--color-primary)" />
              <div>
                <div
                  style={{
                    fontSize: "0.8rem",
                    color: "var(--color-text-muted)",
                  }}
                >
                  Ngày khám
                </div>
                <div style={{ fontWeight: 700 }}>
                  {appointment.appointmentDate}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: "0.65rem" }}>
              <Clock size={19} color="var(--color-primary)" />
              <div>
                <div
                  style={{
                    fontSize: "0.8rem",
                    color: "var(--color-text-muted)",
                  }}
                >
                  Khung giờ & Giờ dự kiến
                </div>
                <div style={{ fontWeight: 700 }}>
                  {appointment.startTime?.slice(0, 5)} –{" "}
                  {appointment.endTime?.slice(0, 5)}
                  {displayEstimated && (
                    <span
                      style={{ color: "var(--color-primary)", marginLeft: 6 }}
                    >
                      ({displayEstimated})
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {appointment.note && (
            <div
              style={{
                padding: "0.9rem 1rem",
                borderRadius: "var(--radius-sm)",
                background: "var(--color-surface-subtle)",
                border: "1px solid var(--color-border)",
                marginBottom: "1.25rem",
              }}
            >
              <div
                style={{ fontSize: "0.8rem", fontWeight: 700, marginBottom: 4 }}
              >
                Triệu chứng / Ghi chú:
              </div>
              <div style={{ fontSize: "0.9rem" }}>{appointment.note}</div>
            </div>
          )}

          {displayCancelReason && (
            <div className="alert-banner alert-danger">
              <div>
                <strong>
                  {appointment.cancelledByClinic
                    ? "Phòng khám đã huỷ lịch hẹn:"
                    : "Lý do huỷ:"}
                </strong>{" "}
                {displayCancelReason}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div
            style={{
              paddingTop: "1.25rem",
              borderTop: "1px solid var(--color-border)",
              display: "flex",
              flexWrap: "wrap",
              gap: "0.75rem",
            }}
          >
            {needsPayment && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleRetryPayment}
                disabled={repaying}
              >
                <CreditCard size={16} />
                {repaying ? "Đang chuyển VNPay..." : "Thanh toán lại ngay"}
              </button>
            )}

            {canCancelOrReschedule && (
              <>
                <Link
                  to={`/appointments/${appointment.id}/reschedule`}
                  className="btn btn-secondary"
                >
                  <CalendarClock size={16} /> Đổi lịch khám
                </Link>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => {
                    setCancelReason("");
                    setCancelTouched(false);
                    setCancelOpen(true);
                  }}
                >
                  <XCircle size={16} /> Huỷ lịch hẹn
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Khối Gợi ý khung giờ tương tự khi phòng khám hủy */}
      {isClinicCancelled && (
        <div className="ui-card" style={{ marginTop: "1.5rem" }}>
          <div style={{ marginBottom: "1rem" }}>
            <h2 style={{ fontSize: "1.15rem", marginBottom: "0.25rem" }}>
              Gợi ý khung giờ tương tự
            </h2>
            <p style={{ margin: 0, fontSize: "0.88rem" }}>
              Chọn nhanh một khung giờ thay thế phù hợp cho{" "}
              <strong>{appointment.patientName || "bệnh nhân"}</strong>
            </p>
          </div>

          {loadingSuggestions ? (
            <div className="skeleton-line" style={{ height: 90 }} />
          ) : suggestions.length === 0 ? (
            <div className="state-box" style={{ padding: "1.75rem 1rem" }}>
              <p style={{ marginBottom: "0.85rem" }}>
                Hiện chưa có khung giờ phù hợp, bạn có thể chọn lịch khác.
              </p>
              <Link to="/doctors" className="btn btn-teal btn-sm">
                <CalendarPlus size={15} /> Chọn lịch khác
              </Link>
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.85rem",
              }}
            >
              {suggestions.map((sg) => (
                <div
                  key={`${sg.timeSlotId}-${sg.slotDate}`}
                  style={{
                    padding: "1rem 1.15rem",
                    borderRadius: "var(--radius-md)",
                    border: "1px solid var(--color-border)",
                    background: "var(--color-surface-subtle)",
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "1rem",
                  }}
                >
                  <div style={{ flex: 1, minWidth: 230 }}>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        gap: "0.65rem",
                        marginBottom: "0.35rem",
                        fontWeight: 700,
                      }}
                    >
                      <span>
                        <Calendar
                          size={14}
                          style={{
                            verticalAlign: "-2px",
                            marginRight: 4,
                            color: "var(--color-primary)",
                          }}
                        />
                        {sg.slotDate}
                      </span>
                      <span>
                        <Clock
                          size={14}
                          style={{
                            verticalAlign: "-2px",
                            marginRight: 4,
                            color: "var(--color-primary)",
                          }}
                        />
                        {sg.startTime?.slice(0, 5)} – {sg.endTime?.slice(0, 5)}
                      </span>
                    </div>

                    <div style={{ fontWeight: 700, fontSize: "0.98rem" }}>
                      {sg.doctorTitle ? `${sg.doctorTitle}. ` : "BS. "}
                      {sg.doctorName}
                      {sg.specialtyName && (
                        <span
                          style={{
                            fontWeight: 500,
                            color: "var(--color-text-muted)",
                          }}
                        >
                          {" "}
                          — {sg.specialtyName}
                        </span>
                      )}
                    </div>

                    {sg.consultationFee != null && (
                      <div
                        style={{
                          fontSize: "0.85rem",
                          color: "var(--color-primary-dark)",
                          fontWeight: 600,
                          marginTop: 3,
                        }}
                      >
                        Phí khám: {sg.consultationFee.toLocaleString("vi-VN")} đ
                      </div>
                    )}

                    {sg.reasons && sg.reasons.length > 0 && (
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "0.4rem",
                          marginTop: "0.55rem",
                        }}
                      >
                        {sg.reasons.map((reasonText, rIdx) => (
                          <span key={rIdx} className="ui-badge ui-badge-teal">
                            {reasonText}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => handleSelectSuggestion(sg)}
                  >
                    <CalendarPlus size={15} /> Đặt khung giờ này
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal xác nhận huỷ */}
      <ConfirmModal
        open={cancelOpen}
        title="Xác nhận huỷ lịch hẹn"
        description="Bạn có chắc chắn muốn huỷ lịch hẹn này không? Hành động này không thể hoàn tác."
        confirmText="Xác nhận huỷ"
        confirmDisabled={cancelReasonInvalid}
        loading={cancelling}
        onConfirm={handleCancel}
        onClose={() => {
          setCancelOpen(false);
          setCancelReason("");
          setCancelTouched(false);
        }}
      >
        <div
          className="form-group"
          style={{ marginTop: "0.85rem", marginBottom: 0 }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <label className="form-label">Lý do huỷ *</label>
            <span
              style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}
            >
              {cancelReason.length}/{MAX_CANCEL_REASON_LEN}
            </span>
          </div>
          <textarea
            required
            maxLength={MAX_CANCEL_REASON_LEN}
            className="form-textarea"
            rows={3}
            placeholder="Nhập lý do huỷ lịch hẹn (bắt buộc)..."
            value={cancelReason}
            onBlur={() => setCancelTouched(true)}
            onChange={(e) => setCancelReason(e.target.value)}
          />
          {cancelTouched && trimmedCancelReason.length === 0 && (
            <div
              style={{
                color: "var(--color-danger)",
                fontSize: "0.82rem",
                marginTop: 4,
              }}
            >
              Vui lòng nhập lý do hủy
            </div>
          )}
          {trimmedCancelReason.length > MAX_CANCEL_REASON_LEN && (
            <div
              style={{
                color: "var(--color-danger)",
                fontSize: "0.82rem",
                marginTop: 4,
              }}
            >
              Lý do hủy không được vượt quá {MAX_CANCEL_REASON_LEN} ký tự
            </div>
          )}
        </div>
      </ConfirmModal>
    </div>
  );
}
