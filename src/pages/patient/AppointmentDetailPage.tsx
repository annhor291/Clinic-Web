import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  RefreshCw,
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
  RESCHEDULE_MIN_HOURS_BEFORE,
  canRebookAppointment,
  canRescheduleByTime,
  classifyAppointmentBucket,
  hasAppointmentStarted,
  isTodayLocalISO,
} from "@/utils/appointmentBucket";
import { extractApiError } from "@/utils/apiError";
import { PaymentStatusBadge } from "@/components/common/StatusBadge";
import { getCancelledByLabel } from "@/utils/cancelledBy";
import { formatDoctorName } from "@/utils/doctorName";
import { formatDateVN } from "@/utils/formatDate";
import { subscribeIncomingNotifications } from "@/service/notificationRealtime";
import { RebookButton } from "@/components/booking/RebookButton";

function formatVnd(amount: number): string {
  return `${amount.toLocaleString("vi-VN")} VND`;
}

function renderBackendStatusBadge(status?: string) {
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

export function AppointmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  // Cờ justBooked chỉ dùng một lần ngay sau khi đặt lịch: đọc vào state rồi xoá khỏi
  // history state để F5 / quay lại trang không hiện lại banner "đã gửi yêu cầu đặt lịch".
  const justBookedFromState = Boolean(
    (location.state as { justBooked?: boolean } | null)?.justBooked,
  );
  const [justBooked] = useState(justBookedFromState);

  useEffect(() => {
    if (justBookedFromState) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [justBookedFromState, location.pathname, navigate]);

  const [appointment, setAppointment] = useState<AppointmentItem | null>(null);
  const [clinicHotline, setClinicHotline] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  const [showCancelBox, setShowCancelBox] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const [suggestions, setSuggestions] = useState<AppointmentSuggestionItem[]>(
    [],
  );
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [queueStatus, setQueueStatus] = useState<ScheduleQueueStatus | null>(
    null,
  );

  const loadAppointment = async () => {
    if (!id) return;
    setLoading(true);
    setErrorMsg(null);
    // Banner kết quả thao tác (vd. "Đã hủy lịch hẹn thành công") chỉ hiện một lần
    setActionMsg(null);
    try {
      const data = await patientService.getAppointmentById(id);
      setAppointment(data);
    } catch (err) {
      setErrorMsg(extractApiError(err, "Không thể tải chi tiết lịch hẹn."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAppointment();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Nhận thông báo realtime thanh toán / hủy lịch của đúng lịch đang xem thì tải lại
  // (không bật trạng thái loading để tránh nháy trang) để cập nhật nhãn thanh toán.
  useEffect(() => {
    if (!id) return;
    return subscribeIncomingNotifications((incoming) => {
      const type = (incoming.type || "").trim().toUpperCase();
      const relevant =
        type.startsWith("PAYMENT_") || type === "APPOINTMENT_CANCELLED";
      if (!relevant || String(incoming.appointmentId ?? "") !== String(id)) {
        return;
      }
      patientService
        .getAppointmentById(id)
        .then((data) => setAppointment(data))
        .catch(() => {
          // Bỏ qua: giữ dữ liệu đang hiển thị
        });
    });
  }, [id]);

  // Lấy hotline phòng khám khi ở chế độ PAST_DUE
  useEffect(() => {
    if (!appointment) return;
    if (classifyAppointmentBucket(appointment) !== "PAST_DUE") return;

    let active = true;
    patientService
      .getClinicInfo()
      .then((clinic) => {
        if (active && clinic?.phone) {
          setClinicHotline(clinic.phone);
        }
      })
      .catch(() => {
        // ignore
      });

    return () => {
      active = false;
    };
  }, [appointment]);

  // BE chỉ trả gợi ý lịch thay thế cho lịch CANCELLED do phòng khám hủy
  useEffect(() => {
    if (!appointment?.id) return;
    const shouldFetchSuggestions =
      (appointment.status || "").toUpperCase() === "CANCELLED" &&
      appointment.cancelledByClinic === true;

    if (!shouldFetchSuggestions) return;

    let active = true;
    setLoadingSuggestions(true);
    patientService
      .getAppointmentSuggestions(appointment.id)
      .then((list) => {
        if (active) setSuggestions(list);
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
  }, [appointment]);

  // Polling queue-status (cập nhật 30 giây) CHỈ khi lịch UPCOMING và ngày khám là hôm nay
  useEffect(() => {
    if (!appointment?.scheduleId) return;
    const bucket = classifyAppointmentBucket(appointment);
    const isToday = isTodayLocalISO(appointment.appointmentDate);

    if (bucket !== "UPCOMING" || !isToday) {
      setQueueStatus(null);
      return;
    }

    let active = true;
    const scheduleId = appointment.scheduleId;

    const fetchQueue = () => {
      patientService
        .getScheduleQueueStatus(scheduleId)
        .then((data) => {
          if (active) setQueueStatus(data);
        })
        .catch(() => {
          // ignore
        });
    };

    fetchQueue();
    const timer = window.setInterval(fetchQueue, 30000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [appointment]);

  const handleCancel = async () => {
    if (!appointment) return;
    if (hasAppointmentStarted(appointment)) {
      setCancelError("Lịch hẹn đã đến giờ khám, không thể hủy");
      return;
    }
    setCancelling(true);
    setCancelError(null);
    try {
      const updated = await patientService.cancelAppointment(
        appointment.id,
        cancelReason.trim() || "Bệnh nhân chủ động hủy lịch",
      );
      setAppointment(updated);
      setShowCancelBox(false);
      setActionMsg("Đã hủy lịch hẹn thành công.");
    } catch (err) {
      setCancelError(extractApiError(err, "Không thể hủy lịch hẹn này."));
    } finally {
      setCancelling(false);
    }
  };

  const handlePrepayConsultationFee = async () => {
    if (!appointment) return;
    setPaying(true);
    setPayError(null);
    try {
      const res = await patientService.createPayment(appointment.id);
      const payUrl = res.paymentUrl || res.vnpUrl || res.url;
      if (payUrl) {
        window.location.href = payUrl;
        return;
      }
      if (res.transactionCode) {
        navigate(
          `/payment/result?transactionCode=${encodeURIComponent(res.transactionCode)}`,
          { state: { appointment } },
        );
        return;
      }
      setPayError("Hệ thống chưa trả về đường dẫn thanh toán.");
    } catch (err) {
      setPayError(extractApiError(err, "Không thể tạo giao dịch thanh toán."));
    } finally {
      setPaying(false);
    }
  };

  const handleSelectSuggestion = (item: AppointmentSuggestionItem) => {
    const suggestedDoctor: DoctorItem = {
      id: item.doctorId,
      fullName: item.doctorName,
      degree: item.doctorTitle,
      title: item.doctorTitle,
      specialtyName: item.specialtyName,
      consultationFee: item.consultationFee,
    };

    const suggestedSlot: TimeSlotItem = {
      id: item.timeSlotId,
      doctorId: item.doctorId,
      date: item.slotDate,
      startTime: item.startTime,
      endTime: item.endTime,
      remainingCapacity: item.remainingCapacity,
      available: true,
    };

    navigate("/booking/confirm", {
      state: {
        doctor: suggestedDoctor,
        slot: suggestedSlot,
        appointmentDate: item.slotDate,
      },
    });
  };

  if (loading) {
    return (
      <div className="page-container page-narrow">
        <div className="ui-card">
          <div
            className="skeleton-line"
            style={{ width: "45%", height: 26, marginBottom: 16 }}
          />
          <div className="skeleton-line" style={{ height: 220 }} />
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
            {errorMsg ||
              "Lịch hẹn không tồn tại hoặc bạn không có quyền truy cập."}
          </p>
          <Link to="/appointments" className="btn btn-teal">
            Quay lại danh sách lịch hẹn
          </Link>
        </div>
      </div>
    );
  }

  const bucket = classifyAppointmentBucket(appointment);
  const isUpcoming = bucket === "UPCOMING";
  const isPastDue = bucket === "PAST_DUE";
  const isHistory = bucket === "HISTORY";

  const normalizedStatus = (appointment.status || "").toUpperCase();
  // Số thứ tự, giờ dự kiến, nhắc đến sớm chỉ có ý nghĩa khi lịch đã được duyệt
  const isUpcomingConfirmed = isUpcoming && normalizedStatus === "CONFIRMED";
  const normalizedPaymentStatus = (
    appointment.paymentStatus || ""
  ).toUpperCase();

  const isToday = isTodayLocalISO(appointment.appointmentDate);
  const isPaidSuccess = normalizedPaymentStatus === "SUCCESS";
  const hasStarted = hasAppointmentStarted(appointment);

  const feeAmount = Number(appointment.consultationFee ?? 0);
  // BE chỉ cho thanh toán trước khi lịch đã được duyệt (CONFIRMED), chưa có
  // giao dịch SUCCESS và chưa đến giờ khám.
  const canShowConsultationFeeCard =
    isUpcoming &&
    normalizedStatus === "CONFIRMED" &&
    !isPaidSuccess &&
    !hasStarted &&
    feeAmount > 0;
  const showPrepayAfterApprovalHint =
    isUpcoming && normalizedStatus === "PENDING" && feeAmount > 0;

  const isClinicCancelled =
    normalizedStatus === "CANCELLED" && appointment.cancelledByClinic === true;

  const showJustBookedBanner =
    justBooked && !actionMsg && normalizedStatus === "PENDING";

  const canReschedule = canRescheduleByTime(appointment);
  const canCancel = !hasStarted;
  const showCannotCancelNote =
    (normalizedStatus === "PENDING" || normalizedStatus === "CONFIRMED") &&
    hasStarted;

  const displayCancelReason =
    appointment.cancellationReason ?? appointment.cancelReason;

  const estimatedTimeDisplay =
    appointment.estimatedTimeLabel ??
    (appointment.estimatedTime ? appointment.estimatedTime.slice(0, 5) : null);

  const currentServing =
    isUpcoming && isToday ? (queueStatus?.currentServingNumber ?? null) : null;

  const showLateBanner =
    isUpcoming &&
    isToday &&
    Boolean(appointment.delayed || appointment.isLateWarning);

  const hotlineDisplay = clinicHotline || "hotline phòng khám";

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
          to="/appointments"
          className="btn btn-ghost btn-sm"
          style={{ paddingLeft: 0 }}
        >
          <ArrowLeft size={16} /> Danh sách lịch hẹn
        </Link>

        {isUpcoming && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={loadAppointment}
          >
            <RefreshCw size={14} /> Làm mới trạng thái
          </button>
        )}
      </div>

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}
      {showJustBookedBanner && (
        <div
          className="alert-banner alert-info"
          style={{ alignItems: "flex-start" }}
        >
          <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Đã gửi yêu cầu đặt lịch.</strong> Lịch hẹn đang chờ phòng
            khám duyệt và <strong>chưa được xác nhận</strong>. Bạn sẽ nhận được
            thông báo khi phòng khám duyệt lịch.
          </div>
        </div>
      )}
      {actionMsg && (
        <div className="alert-banner alert-success">
          <CheckCircle2 size={18} /> {actionMsg}
        </div>
      )}

      {/* Chế độ PAST_DUE: Khối vàng thông báo qua giờ khám nhưng phòng khám chưa cập nhật kết quả */}
      {isPastDue && (
        <div
          className="alert-banner alert-warning"
          style={{ alignItems: "flex-start" }}
        >
          <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ lineHeight: 1.55 }}>
            Lịch hẹn này đã qua giờ khám nhưng phòng khám chưa cập nhật kết quả.
            Nếu bạn đã đi khám, phòng khám sẽ cập nhật sớm. Cần hỗ trợ, vui lòng
            liên hệ <strong>{hotlineDisplay}</strong>.
          </div>
        </div>
      )}

      {/* Banner thông báo khi phòng khám hủy lịch */}
      {isClinicCancelled && (
        <div
          className="alert-banner alert-danger"
          style={{ alignItems: "flex-start" }}
        >
          <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Phòng khám đã hủy lịch hẹn này</strong>
            {displayCancelReason && (
              <div style={{ marginTop: 4 }}>Lý do: {displayCancelReason}</div>
            )}
          </div>
        </div>
      )}

      {/* Thẻ Số thứ tự trực tiếp tại quầy (chỉ hiện khi lịch CONFIRMED và ngày khám là hôm nay) */}
      {isUpcomingConfirmed &&
        isToday &&
        currentServing != null &&
        currentServing > 0 && (
          <div
            className="ui-card"
            style={{
              marginBottom: "1rem",
              background: "#f0fdfa",
              border: "1px solid #99f6e4",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.75rem",
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    color: "#0f766e",
                    textTransform: "uppercase",
                  }}
                >
                  Tiến độ phòng khám trực tiếp
                </div>
                <div
                  style={{
                    fontSize: "1.05rem",
                    fontWeight: 700,
                    marginTop: 2,
                    color: "#115e59",
                  }}
                >
                  {queueStatus?.totalInShift == null
                    ? `Bác sĩ đang khám số ${currentServing}`
                    : currentServing > queueStatus.totalInShift
                      ? `Đã khám xong (${queueStatus.totalInShift} lượt)`
                      : `Đang khám số ${currentServing} / ${queueStatus.totalInShift}`}
                </div>
                {appointment.queueNumber != null && (
                  <div
                    style={{
                      fontSize: "0.85rem",
                      color: "#0f766e",
                      marginTop: 2,
                    }}
                  >
                    Số thứ tự của bạn:{" "}
                    <strong>#{appointment.queueNumber}</strong>
                    {currentServing <= (queueStatus?.totalInShift ?? 9999) &&
                      appointment.queueNumber > currentServing && (
                        <span>
                          {" "}
                          (còn{" "}
                          <strong>
                            {appointment.queueNumber - currentServing}
                          </strong>{" "}
                          lượt nữa tới bạn)
                        </span>
                      )}
                  </div>
                )}
              </div>
              {estimatedTimeDisplay && (
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "0.75rem", color: "#0f766e" }}>
                    Dự kiến tới lượt
                  </div>
                  <div
                    style={{
                      fontSize: "1.2rem",
                      fontWeight: 800,
                      color: "#0d9488",
                    }}
                  >
                    {estimatedTimeDisplay}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

      {/* Banner cảnh báo bác sĩ trễ lịch (chỉ chạy khi UPCOMING và ngày khám là hôm nay) */}
      {showLateBanner && (
        <div
          className="alert-banner alert-warning"
          style={{ alignItems: "flex-start" }}
        >
          <Clock size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            {appointment.delayMessage ||
              "Lịch hẹn đang bị trễ so với giờ dự kiến. Nếu không thể chờ, bạn có thể chọn một khung giờ khác bên dưới."}
          </div>
        </div>
      )}

      {/* Ghi chú đến trước 15–20 phút: chỉ khi lịch đã được duyệt (CONFIRMED) */}
      {isUpcomingConfirmed && (
        <div className="alert-banner alert-info">
          <Clock size={18} style={{ flexShrink: 0 }} />
          <span>
            {appointment.arrivalNote ||
              "Vui lòng có mặt tại phòng khám trước giờ hẹn 15–20 phút để làm thủ tục tiếp đón."}
          </span>
        </div>
      )}

      {/* Thẻ thông tin chính */}
      <div className="ui-card" style={{ marginBottom: "1.25rem" }}>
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
            <div className="page-eyebrow">
              {isUpcoming ? "Phiếu khám điện tử" : "Chi tiết lịch hẹn"}
            </div>
            <h1 style={{ fontSize: "1.45rem", margin: 0 }}>
              {isUpcoming
                ? `Mã phiếu: ${appointment.bookingCode || `#${appointment.id}`}`
                : `Chi tiết lịch hẹn · ${appointment.bookingCode || `#${appointment.id}`}`}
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
              {isPastDue ? (
                <span className="ui-badge ui-badge-warning">
                  Đã qua giờ hẹn · chờ cập nhật kết quả
                </span>
              ) : (
                renderBackendStatusBadge(appointment.status)
              )}

              <PaymentStatusBadge appointment={appointment} />
            </div>
          </div>

          {/* Ô Số thứ tự khám chỉ hiện khi lịch đã được duyệt (CONFIRMED) và chưa tới giờ */}
          {isUpcomingConfirmed && appointment.queueNumber != null && (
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
                Số thứ tự khám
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

        {/* Chi tiết bác sĩ & thời gian */}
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
              <Stethoscope size={13} /> Bác sĩ khám
            </div>
            <div style={{ fontWeight: 700, marginTop: 3 }}>
              {formatDoctorName(appointment.doctorName, undefined, "Bác sĩ chuyên khoa")}
            </div>
            {appointment.specialtyName && (
              <div
                style={{
                  fontSize: "0.83rem",
                  color: "var(--color-text-muted)",
                }}
              >
                Chuyên khoa: {appointment.specialtyName}
              </div>
            )}
          </div>

          <div>
            <div
              style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}
            >
              <User size={13} /> Bệnh nhân
            </div>
            <div style={{ fontWeight: 700, marginTop: 3 }}>
              {appointment.patientName || "Bệnh nhân"}
            </div>
          </div>

          <div>
            <div
              style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}
            >
              <Calendar size={13} /> Ngày khám
            </div>
            <div style={{ fontWeight: 700, marginTop: 3 }}>
              {formatDateVN(appointment.appointmentDate)}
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
            {/* Giờ dự kiến gộp vào cùng dòng, chỉ khi lịch đã được duyệt */}
            {isUpcomingConfirmed && estimatedTimeDisplay && (
              <div
                style={{
                  fontSize: "0.83rem",
                  marginTop: 2,
                  color: "var(--color-primary-dark)",
                  fontWeight: 600,
                }}
              >
                Dự kiến: {estimatedTimeDisplay}
              </div>
            )}
          </div>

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
                {formatVnd(appointment.consultationFee)}
              </div>
            </div>
          )}
        </div>

        {/* Triệu chứng & Lý do hủy */}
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
              <FileText size={13} /> Triệu chứng / Lý do khám
            </div>
            {/* BE trả nội dung bệnh nhân nhập khi đặt lịch trong `note` */}
            <div style={{ fontSize: "0.93rem", whiteSpace: "pre-line" }}>
              {appointment.note?.trim() ||
                appointment.symptoms?.trim() ||
                "Không có ghi chú"}
            </div>
          </div>

          {/* Với CANCELLED (hoặc có lý do hủy): hiển thị lý do hủy và người hủy */}
          {(normalizedStatus === "CANCELLED" || displayCancelReason) && (
            <div
              style={{
                marginTop: "0.75rem",
                padding: "0.75rem",
                background: "#fef2f2",
                border: "1px solid #fecaca",
                borderRadius: "var(--radius-sm)",
                color: "#991b1b",
              }}
            >
              <div style={{ fontSize: "0.78rem", fontWeight: 700 }}>
                Người hủy:{" "}
                {getCancelledByLabel(
                  appointment.cancelledBy,
                  appointment.cancelledByClinic,
                )}
              </div>
              {displayCancelReason && (
                <div style={{ fontSize: "0.9rem", marginTop: 2 }}>
                  Lý do hủy: {displayCancelReason}
                </div>
              )}
              {normalizedPaymentStatus === "REFUNDED" && (
                <div style={{ fontSize: "0.9rem", marginTop: 2 }}>
                  Phí khám đã thanh toán trước được hoàn 100%.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Lịch PENDING: chỉ nhắc có thể thanh toán trước sau khi được duyệt */}
        {showPrepayAfterApprovalHint && (
          <p
            style={{
              margin: "1rem 0 0",
              fontSize: "0.84rem",
              color: "var(--color-text-muted)",
            }}
          >
            <CreditCard size={13} /> Bạn có thể thanh toán trước sau khi phòng
            khám duyệt lịch.
          </p>
        )}

        {/* Khối Thanh toán trước: chỉ khi lịch CONFIRMED, chưa có giao dịch SUCCESS, chưa đến giờ khám và phí > 0 */}
        {canShowConsultationFeeCard && (
          <div
            style={{
              marginTop: "1.25rem",
              padding: "1rem 1.15rem",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--color-border)",
              background: "var(--color-surface-subtle)",
            }}
          >
            <div
              style={{
                fontSize: "0.78rem",
                fontWeight: 700,
                textTransform: "uppercase",
                color: "var(--color-text-muted)",
                marginBottom: 6,
              }}
            >
              Thanh toán trước
            </div>

            <p
              style={{
                margin: "0 0 0.65rem",
                fontSize: "0.88rem",
                color: "var(--color-text)",
                lineHeight: 1.5,
              }}
            >
              Lịch hẹn đã được duyệt. Bạn có thể thanh toán trước phí khám bệnh
              qua VNPay (không bắt buộc). Nếu hủy lịch hoặc phòng khám hủy, bạn
              được hoàn 100%.
            </p>

            <div
              style={{
                fontSize: "1.02rem",
                fontWeight: 700,
                color: "var(--color-text)",
                marginBottom: 6,
              }}
            >
              Phí khám bệnh với bác sĩ{" "}
              {appointment.doctorName || "Bác sĩ chuyên khoa"}:{" "}
              <span style={{ color: "var(--color-primary-dark)" }}>
                {formatVnd(feeAmount)}
              </span>
            </div>

            <p
              style={{
                margin: "0 0 0.85rem",
                fontSize: "0.84rem",
                color: "var(--color-text-muted)",
                lineHeight: 1.5,
              }}
            >
              Đây là phí khám bệnh với bác sĩ, chưa bao gồm phí dịch vụ xét
              nghiệm, siêu âm, thuốc và các dịch vụ phát sinh khác.
            </p>

            {payError && (
              <div className="alert-banner alert-danger">{payError}</div>
            )}

            <button
              type="button"
              className="btn btn-primary"
              disabled={paying}
              onClick={handlePrepayConsultationFee}
            >
              <CreditCard size={16} />
              {paying
                ? "Đang chuyển sang thanh toán..."
                : "Thanh toán trước phí khám"}
            </button>
          </div>
        )}

        {/* Các nút hành động: chỉ hiện ở chế độ UPCOMING (ẩn hoàn toàn ở PAST_DUE và HISTORY) */}
        {isUpcoming && !isHistory && (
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
            {canReschedule ? (
              <Link
                to={`/appointments/${appointment.id}/reschedule`}
                state={{ appointment }}
                className="btn btn-outline"
              >
                <Calendar size={16} /> Đổi lịch khám
              </Link>
            ) : (
              <button
                type="button"
                className="btn btn-outline"
                disabled
                title={`Lịch đã xác nhận chỉ có thể đổi trước giờ khám ít nhất ${RESCHEDULE_MIN_HOURS_BEFORE} giờ`}
              >
                <Calendar size={16} /> Đổi lịch khám
              </button>
            )}

            <button
              type="button"
              className="btn btn-danger"
              disabled={!canCancel}
              title={
                canCancel
                  ? undefined
                  : "Lịch hẹn đã đến giờ khám, không thể hủy"
              }
              onClick={() => {
                setShowCancelBox((v) => !v);
                setCancelError(null);
              }}
            >
              <XCircle size={16} /> Hủy lịch hẹn
            </button>

            {!canCancel && (
              <div
                style={{
                  flexBasis: "100%",
                  fontSize: "0.8rem",
                  color: "var(--color-text-muted)",
                }}
              >
                Lịch hẹn đã đến giờ khám, không thể hủy.
              </div>
            )}

            {!canReschedule && (
              <div
                style={{
                  flexBasis: "100%",
                  fontSize: "0.8rem",
                  color: "var(--color-text-muted)",
                }}
              >
                Đã quá thời hạn đổi lịch: lịch đã xác nhận chỉ có thể đổi trước
                giờ khám ít nhất {RESCHEDULE_MIN_HOURS_BEFORE} giờ.
              </div>
            )}
          </div>
        )}

        {/* Lịch đã hủy / hết hạn nhưng giờ khám còn ở tương lai → cho "Đặt lại" */}
        {canRebookAppointment(appointment) && (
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
            <RebookButton appointment={appointment} className="btn btn-primary" />
          </div>
        )}

        {/* Form xác nhận hủy lịch */}
        {/* Lịch đã đến/qua giờ khám (PAST_DUE): không còn nút hủy, nêu rõ lý do */}
        {!isUpcoming && showCannotCancelNote && (
          <div
            style={{
              marginTop: "1.25rem",
              paddingTop: "1rem",
              borderTop: "1px solid var(--color-border)",
              fontSize: "0.85rem",
              color: "var(--color-text-muted)",
            }}
          >
            Lịch hẹn đã đến giờ khám, không thể hủy.
          </div>
        )}

        {isUpcoming && canCancel && showCancelBox && (
          <div
            style={{
              marginTop: "1rem",
              padding: "1rem",
              borderRadius: "var(--radius-md)",
              background: "#fef2f2",
              border: "1px solid #fecaca",
            }}
          >
            <h4
              style={{
                margin: "0 0 0.5rem",
                color: "#991b1b",
                fontSize: "0.95rem",
              }}
            >
              Xác nhận hủy lịch hẹn
            </h4>
            {isPaidSuccess && (
              <div className="alert-banner alert-info">
                <CreditCard size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  Phí khám bạn đã thanh toán trước sẽ được hoàn 100% sau khi hủy
                  lịch.
                </div>
              </div>
            )}
            {cancelError && (
              <div className="alert-banner alert-danger">{cancelError}</div>
            )}
            <div className="form-group" style={{ marginBottom: "0.65rem" }}>
              <input
                type="text"
                className="form-input"
                placeholder="Nhập lý do hủy lịch (không bắt buộc)..."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />
            </div>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={cancelling}
                onClick={handleCancel}
              >
                {cancelling ? "Đang hủy..." : "Xác nhận hủy"}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setShowCancelBox(false);
                  setCancelError(null);
                }}
              >
                Đóng
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Gợi ý khung giờ / bác sĩ thay thế: chỉ cho lịch bị phòng khám hủy */}
      {isClinicCancelled && (loadingSuggestions || suggestions.length > 0) && (
        <div className="ui-card">
          <div style={{ marginBottom: "0.85rem" }}>
            <h3 style={{ margin: 0, fontSize: "1.05rem" }}>
              Gợi ý khung giờ khám thay thế phù hợp
            </h3>
            <p
              style={{
                margin: "3px 0 0",
                fontSize: "0.84rem",
                color: "var(--color-text-muted)",
              }}
            >
              Các khung giờ cùng chuyên khoa còn chỗ trong những ngày gần nhất
            </p>
          </div>

          {loadingSuggestions ? (
            <div className="skeleton-line" style={{ height: 76 }} />
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: "0.85rem",
              }}
            >
              {suggestions.map((sg) => (
                <div
                  key={`${sg.timeSlotId}-${sg.slotDate}`}
                  style={{
                    border: "1px solid var(--color-border)",
                    borderRadius: "var(--radius-md)",
                    padding: "0.85rem",
                    background: "var(--color-surface-subtle)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: "0.65rem",
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "0.5rem",
                      }}
                    >
                      <span className="ui-badge ui-badge-teal">
                        {formatDateVN(sg.slotDate)}
                      </span>
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: "0.86rem",
                          color: "var(--color-primary-dark)",
                        }}
                      >
                        {sg.startTime?.slice(0, 5)} – {sg.endTime?.slice(0, 5)}
                      </span>
                    </div>

                    <div style={{ fontWeight: 700, marginTop: 6 }}>
                      {formatDoctorName(sg.doctorName, sg.doctorTitle)}
                    </div>

                    {sg.specialtyName && (
                      <div
                        style={{
                          fontSize: "0.8rem",
                          color: "var(--color-text-muted)",
                        }}
                      >
                        {sg.specialtyName}
                      </div>
                    )}

                    {Array.isArray(sg.reasons) && sg.reasons.length > 0 && (
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "0.35rem",
                          marginTop: 6,
                        }}
                      >
                        {sg.reasons.map((reasonText, rIdx) => (
                          <span
                            key={rIdx}
                            style={{
                              fontSize: "0.72rem",
                              padding: "2px 6px",
                              borderRadius: "999px",
                              background: "#e0f2fe",
                              color: "#0369a1",
                            }}
                          >
                            {reasonText}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn btn-teal btn-sm"
                    onClick={() => handleSelectSuggestion(sg)}
                  >
                    Đặt khung giờ này
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
