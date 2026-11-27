import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Calendar, CalendarClock, Clock } from "lucide-react";
import {
  patientService,
  type AppointmentItem,
  type TimeSlotItem,
} from "@/api/patientService";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";

const MAX_RESCHEDULE_REASON_LEN = 500;

function getTodayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
}

export function RescheduleAppointmentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [appointment, setAppointment] = useState<AppointmentItem | null>(null);
  const [newDate, setNewDate] = useState(getTodayISO());
  const [slots, setSlots] = useState<TimeSlotItem[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlotItem | null>(null);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    patientService
      .getAppointmentById(id)
      .then((data) => {
        if (!active) return;
        setAppointment(data);
        if (data.appointmentDate && data.appointmentDate >= getTodayISO()) {
          setNewDate(data.appointmentDate);
        }
      })
      .catch((err) => {
        if (active)
          setErrorMsg(
            extractApiError(err, "Không thể tải thông tin lịch hẹn."),
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!appointment?.doctorId || !newDate) return;
    let active = true;
    setLoadingSlots(true);
    setSelectedSlot(null);
    patientService
      .getTimeSlots(appointment.doctorId, newDate)
      .then((list) => {
        if (active) setSlots(list);
      })
      .catch((err) => {
        if (active)
          setErrorMsg(extractApiError(err, "Không thể tải khung giờ trống."));
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [appointment?.doctorId, newDate]);

  const handleConfirmReschedule = async () => {
    if (!appointment || !selectedSlot) return;
    if (reason.trim().length > MAX_RESCHEDULE_REASON_LEN) {
      setErrorMsg(
        `Lý do đổi lịch không được vượt quá ${MAX_RESCHEDULE_REASON_LEN} ký tự.`,
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await patientService.rescheduleAppointment(
        appointment.id,
        selectedSlot.id,
        newDate,
        reason.trim() || undefined,
      );
      toast.success("Đổi lịch khám thành công!");
      navigate(`/appointments/${appointment.id}`, { replace: true });
    } catch (err) {
      setErrorMsg(extractApiError(err, "Không thể đổi sang khung giờ này."));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="page-container page-narrow">
        <div className="ui-card">
          <div className="skeleton-line" style={{ height: 80 }} />
        </div>
      </div>
    );
  }

  return (
    <div className="page-container page-narrow">
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        style={{ paddingLeft: 0, marginBottom: "0.75rem" }}
        onClick={() => navigate(`/appointments/${id}`)}
      >
        <ArrowLeft size={16} /> Quay lại chi tiết lịch hẹn
      </button>

      <div className="page-header">
        <div>
          <div className="page-eyebrow">Thay đổi thời gian khám</div>
          <h1 className="page-title">Đổi lịch khám</h1>
          {appointment && (
            <p className="page-subtitle">
              Lịch hiện tại: <strong>BS. {appointment.doctorName}</strong> •
              Ngày {appointment.appointmentDate} (
              {appointment.startTime?.slice(0, 5)} –{" "}
              {appointment.endTime?.slice(0, 5)})
            </p>
          )}
        </div>
      </div>

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

      <div className="ui-card">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "1rem",
            marginBottom: "1.25rem",
          }}
        >
          <h3 style={{ margin: 0, fontSize: "1.05rem" }}>
            Chọn ngày và khung giờ mới
          </h3>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Calendar size={18} color="var(--color-primary)" />
            <input
              type="date"
              className="form-input"
              style={{ width: "auto" }}
              min={getTodayISO()}
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
            />
          </div>
        </div>

        {loadingSlots ? (
          <div className="grid-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton-line" style={{ height: 46 }} />
            ))}
          </div>
        ) : slots.length === 0 ? (
          <div className="state-box" style={{ padding: "2rem 1rem" }}>
            <Clock size={28} />
            <h4>Không có khung giờ trống trong ngày này</h4>
            <p>Vui lòng chọn ngày khám khác.</p>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(145px, 1fr))",
              gap: "0.7rem",
            }}
          >
            {slots.map((slot) => {
              const isOpen =
                slot.available !== false &&
                slot.isAvailable !== false &&
                (slot.remainingCapacity === undefined ||
                  slot.remainingCapacity > 0);
              const isSelected = selectedSlot?.id === slot.id;

              return (
                <button
                  key={slot.id}
                  type="button"
                  disabled={!isOpen}
                  onClick={() => setSelectedSlot(slot)}
                  style={{
                    padding: "0.75rem 0.65rem",
                    borderRadius: "var(--radius-sm)",
                    border: isSelected
                      ? "2px solid var(--color-primary)"
                      : "1px solid var(--color-border)",
                    background: !isOpen
                      ? "#f1f4f3"
                      : isSelected
                        ? "var(--color-primary-light)"
                        : "var(--color-surface)",
                    color: !isOpen
                      ? "#9aa8a4"
                      : isSelected
                        ? "var(--color-primary-dark)"
                        : "var(--color-text)",
                    fontWeight: 700,
                    cursor: isOpen ? "pointer" : "not-allowed",
                  }}
                >
                  {slot.startTime?.slice(0, 5)} – {slot.endTime?.slice(0, 5)}
                </button>
              );
            })}
          </div>
        )}

        <div className="form-group" style={{ marginTop: "1.35rem" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <label className="form-label" htmlFor="reschedule-reason">
              Lý do đổi lịch (không bắt buộc)
            </label>
            <span
              style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}
            >
              {reason.length}/{MAX_RESCHEDULE_REASON_LEN}
            </span>
          </div>
          <textarea
            id="reschedule-reason"
            maxLength={MAX_RESCHEDULE_REASON_LEN}
            className="form-textarea"
            rows={3}
            placeholder="Nhập lý do đổi lịch khám nếu cần..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            disabled={submitting}
          />
        </div>

        <div
          style={{
            marginTop: "1.25rem",
            paddingTop: "1rem",
            borderTop: "1px solid var(--color-border)",
            display: "flex",
            justifyContent: "flex-end",
          }}
        >
          <button
            type="button"
            className="btn btn-primary"
            disabled={!selectedSlot || submitting}
            onClick={handleConfirmReschedule}
          >
            <CalendarClock size={17} />
            {submitting ? "Đang cập nhật..." : "Xác nhận đổi lịch"}
          </button>
        </div>
      </div>
    </div>
  );
}
