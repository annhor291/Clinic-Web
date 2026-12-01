import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Stethoscope,
} from "lucide-react";
import {
  patientService,
  type AppointmentItem,
  type TimeSlotItem,
} from "@/api/patientService";
import { TimeSlotSeatGrid } from "@/components/booking/TimeSlotSeatGrid";
import {
  ConflictWarningBanner,
  DayAppointmentsPanel,
  buildConflictWarningSentence,
  evaluateAppointmentsConflict,
} from "@/components/booking/BookingConflictChecker";
import { extractApiError } from "@/utils/apiError";
import {
  RESCHEDULE_MIN_HOURS_BEFORE,
  canRescheduleByTime,
} from "@/utils/appointmentBucket";
import { formatDoctorName } from "@/utils/doctorName";
import { formatDateVN } from "@/utils/formatDate";

function getTodayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
}

function extractRawBackendMessage(err: unknown): string | null {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { message?: unknown; error?: unknown }
      | string
      | undefined;
    if (typeof data === "string" && data.trim()) return data.trim();
    if (data && typeof data === "object") {
      if (typeof data.message === "string" && data.message.trim()) {
        return data.message.trim();
      }
      if (typeof data.error === "string" && data.error.trim()) {
        return data.error.trim();
      }
    }
  }
  return null;
}

function isSlotTakenError(message: string, status?: number): boolean {
  if (status === 409) return true;
  const lower = message.toLowerCase();
  return (
    lower.includes("vừa có người đặt") ||
    lower.includes("slot đã được đặt") ||
    lower.includes("khung giờ đã được đặt") ||
    lower.includes("slot này đã được đặt") ||
    lower.includes("không còn khả dụng") ||
    lower.includes("đã đầy") ||
    lower.includes("hết chỗ") ||
    lower.includes("already booked") ||
    lower.includes("not available")
  );
}

export function RescheduleAppointmentPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  const slotSectionRef = useRef<HTMLDivElement | null>(null);

  const initialAppt =
    (location.state as { appointment?: AppointmentItem } | null)?.appointment ||
    null;

  const [appointment, setAppointment] = useState<AppointmentItem | null>(
    initialAppt,
  );
  const [newDate, setNewDate] = useState<string>(
    initialAppt?.appointmentDate || getTodayISO(),
  );
  const [slots, setSlots] = useState<TimeSlotItem[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState<number | null>(null);
  const [sameDayAppointments, setSameDayAppointments] = useState<
    AppointmentItem[]
  >([]);
  const [reason, setReason] = useState("");
  const [loadingAppt, setLoadingAppt] = useState(!initialAppt);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // Lỗi khi bấm "Xác nhận đổi lịch" — hiện ngay cạnh nút, tách khỏi lỗi tải dữ liệu
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (initialAppt || !id) return;
    let active = true;
    setLoadingAppt(true);
    patientService
      .getAppointmentById(id)
      .then((data) => {
        if (!active) return;
        setAppointment(data);
        if (data.appointmentDate) setNewDate(data.appointmentDate);
      })
      .catch((err) => {
        if (active)
          setErrorMsg(
            extractApiError(err, "Không thể tải thông tin lịch hẹn."),
          );
      })
      .finally(() => {
        if (active) setLoadingAppt(false);
      });
    return () => {
      active = false;
    };
  }, [id, initialAppt]);

  const fetchSlotsForDate = async (doctorId: number, date: string) => {
    setLoadingSlots(true);
    try {
      const list = await patientService.getTimeSlots(doctorId, date);
      setSlots(list);
    } catch (err) {
      setSlots([]);
      setErrorMsg(extractApiError(err, "Không thể tải khung giờ mới."));
    } finally {
      setLoadingSlots(false);
    }
  };

  useEffect(() => {
    if (!appointment?.doctorId || !newDate) return;
    setSelectedSlotId(null);
    fetchSlotsForDate(appointment.doctorId, newDate);
  }, [appointment?.doctorId, newDate]);

  useEffect(() => {
    if (!appointment || !newDate) {
      setSameDayAppointments([]);
      return;
    }

    let active = true;
    patientService
      .getMyAppointments({ date: newDate, size: 50 })
      .then((list) => {
        if (!active) return;
        const filtered = list.filter((item) => {
          if (Number(item.id) === Number(appointment.id)) return false;
          const st = (item.status || "").toUpperCase();
          const isRelevantStatus = st === "PENDING" || st === "CONFIRMED";
          const isSameDate =
            !item.appointmentDate || item.appointmentDate === newDate;
          const isSamePatient =
            appointment.patientId != null && item.patientId != null
              ? Number(item.patientId) === Number(appointment.patientId)
              : true;
          return isRelevantStatus && isSameDate && isSamePatient;
        });
        setSameDayAppointments(filtered);
      })
      .catch(() => {
        if (active) setSameDayAppointments([]);
      });

    return () => {
      active = false;
    };
  }, [appointment, newDate]);

  const selectedSlot = useMemo(
    () => slots.find((s) => s.id === selectedSlotId) || null,
    [slots, selectedSlotId],
  );

  const evaluatedDayAppointments = useMemo(
    () =>
      evaluateAppointmentsConflict(
        sameDayAppointments,
        selectedSlot?.startTime,
        selectedSlot?.endTime,
      ),
    [sameDayAppointments, selectedSlot?.startTime, selectedSlot?.endTime],
  );

  const firstConflict = useMemo(
    () =>
      evaluatedDayAppointments.find((item) => item.conflictKind !== null) ||
      null,
    [evaluatedDayAppointments],
  );

  const handleReschedule = async () => {
    if (!appointment || !selectedSlotId || !newDate || firstConflict) return;
    if (!canRescheduleByTime(appointment)) {
      setSubmitError(
        `Lịch đã xác nhận chỉ có thể đổi trước giờ khám ít nhất ${RESCHEDULE_MIN_HOURS_BEFORE} giờ.`,
      );
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      await patientService.rescheduleAppointment(
        appointment.id,
        selectedSlotId,
        newDate,
        reason.trim() || undefined,
      );
      navigate(`/appointments/${appointment.id}`);
    } catch (err) {
      const status = axios.isAxiosError(err) ? err.response?.status : undefined;
      const rawMsg = extractRawBackendMessage(err);
      const displayMsg =
        rawMsg || extractApiError(err, "Không thể đổi sang khung giờ đã chọn.");

      if (isSlotTakenError(displayMsg, status) && appointment.doctorId) {
        setSelectedSlotId(null);
        setSubmitError(
          "Khung giờ này vừa có người đặt, vui lòng chọn khung giờ khác",
        );
        await fetchSlotsForDate(appointment.doctorId, newDate);
        return;
      }

      setSubmitError(displayMsg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingAppt) {
    return (
      <div className="page-container page-narrow">
        <div className="ui-card">
          <div className="skeleton-line" style={{ height: 180 }} />
        </div>
      </div>
    );
  }

  if (!appointment) {
    return (
      <div className="page-container page-narrow">
        <div className="ui-card state-box">
          <AlertCircle size={36} />
          <h3>Không tìm thấy lịch hẹn cần đổi</h3>
          <Link to="/appointments" className="btn btn-teal">
            Quay lại danh sách
          </Link>
        </div>
      </div>
    );
  }

  const rescheduleAllowed = canRescheduleByTime(appointment);

  return (
    <div className="page-container page-narrow">
      <Link
        to={`/appointments/${appointment.id}`}
        className="btn btn-ghost btn-sm"
        style={{ paddingLeft: 0, marginBottom: "0.75rem" }}
      >
        <ArrowLeft size={16} /> Quay lại chi tiết lịch hẹn
      </Link>

      <div className="page-header">
        <div>
          <div className="page-eyebrow">Thay đổi thời gian khám</div>
          <h1 className="page-title">Đổi lịch khám</h1>
          <p className="page-subtitle">
            Mã phiếu: {appointment.bookingCode || `#${appointment.id}`}
          </p>
        </div>
      </div>

      {errorMsg && (
        <div
          className="alert-banner alert-danger"
          style={{ whiteSpace: "pre-line" }}
        >
          {errorMsg}
        </div>
      )}

      {/* Current Appointment Summary */}
      <div
        className="ui-card"
        style={{
          marginBottom: "1.25rem",
          background: "var(--color-surface-subtle)",
        }}
      >
        <div
          style={{
            fontSize: "0.8rem",
            fontWeight: 700,
            color: "var(--color-text-muted)",
            marginBottom: "0.5rem",
          }}
        >
          LỊCH HẸN HIỆN TẠI
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "1.5rem" }}>
          <div>
            <Stethoscope size={14} />{" "}
            <strong>
              {formatDoctorName(appointment.doctorName)}
            </strong>
          </div>
          <div>
            <Calendar size={14} /> Ngày cũ:{" "}
            <strong>{formatDateVN(appointment.appointmentDate)}</strong>
          </div>
          <div>
            <Clock size={14} /> Giờ cũ:{" "}
            <strong>
              {appointment.startTime?.slice(0, 5)} –{" "}
              {appointment.endTime?.slice(0, 5)}
            </strong>
          </div>
        </div>
      </div>

      {/* Lịch hẹn khác của hồ sơ này trong ngày */}
      <DayAppointmentsPanel
        appointmentDate={newDate}
        evaluatedAppointments={evaluatedDayAppointments}
      />

      {/* New Date & Slot Picker */}
      <div className="ui-card" ref={slotSectionRef}>
        <div className="form-group">
          <label className="form-label">Chọn ngày khám mới *</label>
          <input
            type="date"
            className="form-input"
            min={getTodayISO()}
            value={newDate}
            onChange={(e) => {
              setNewDate(e.target.value);
              setErrorMsg(null);
              setSubmitError(null);
            }}
            style={{ maxWidth: 240 }}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Chọn khung giờ mới *</label>
          <TimeSlotSeatGrid
            slots={slots}
            selectedDate={newDate}
            selectedSlotId={selectedSlotId}
            currentSlot={{
              appointmentDate: appointment.appointmentDate,
              startTime: appointment.startTime,
              endTime: appointment.endTime,
            }}
            loading={loadingSlots}
            onSelectSlot={(slot) => {
              setSelectedSlotId(slot.id);
              setSubmitError(null);
            }}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Lý do đổi lịch (không bắt buộc)</label>
          <input
            type="text"
            className="form-input"
            placeholder="Ví dụ: Bận công việc đột xuất..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>

        {firstConflict && selectedSlot && (
          <ConflictWarningBanner
            warningText={buildConflictWarningSentence(
              firstConflict,
              selectedSlot.startTime,
              selectedSlot.endTime,
              appointment.patientName || "Bệnh nhân",
            )}
            onChangeSlot={() => {
              setSelectedSlotId(null);
              slotSectionRef.current?.scrollIntoView({ behavior: "smooth" });
            }}
          />
        )}

        {!rescheduleAllowed && (
          <div className="alert-banner alert-warning" style={{ marginTop: "1rem" }}>
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Đã quá thời hạn đổi lịch: lịch đã xác nhận chỉ có thể đổi trước giờ khám ít
              nhất {RESCHEDULE_MIN_HOURS_BEFORE} giờ.
            </span>
          </div>
        )}

        {submitError && (
          <div
            className="alert-banner alert-danger"
            style={{ whiteSpace: "pre-line", marginTop: "1rem" }}
          >
            {submitError}
          </div>
        )}

        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "0.75rem",
            marginTop: "1rem",
          }}
        >
          <Link
            to={`/appointments/${appointment.id}`}
            className="btn btn-secondary"
          >
            Hủy bỏ
          </Link>
          <button
            type="button"
            className="btn btn-primary"
            disabled={
              !selectedSlotId ||
              submitting ||
              Boolean(firstConflict) ||
              !rescheduleAllowed
            }
            onClick={handleReschedule}
          >
            <CheckCircle2 size={16} />
            {submitting ? "Đang cập nhật..." : "Xác nhận đổi lịch"}
          </button>
        </div>
      </div>
    </div>
  );
}
