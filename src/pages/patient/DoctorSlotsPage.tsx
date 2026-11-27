import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Calendar, Clock, Stethoscope } from "lucide-react";
import {
  patientService,
  type DoctorItem,
  type TimeSlotItem,
} from "@/api/patientService";
import { BookingSteps } from "@/components/booking/BookingSteps";
import { extractApiError } from "@/utils/apiError";

interface SlotsLocationState {
  backTo?: string;
  backLabel?: string;
  parentBackTo?: string;
  parentBackLabel?: string;
}

function getTodayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
}

export function DoctorSlotsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const navState = (location.state as SlotsLocationState | null) || {};

  const [doctor, setDoctor] = useState<DoctorItem | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(getTodayISO());
  const [slots, setSlots] = useState<TimeSlotItem[]>([]);
  const [loadingDoctor, setLoadingDoctor] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoadingDoctor(true);
    patientService
      .getDoctorById(id)
      .then((doc) => {
        if (active) setDoctor(doc);
      })
      .catch((err) => {
        if (active)
          setErrorMsg(extractApiError(err, "Không thể tải thông tin bác sĩ."));
      })
      .finally(() => {
        if (active) setLoadingDoctor(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!id || !selectedDate) return;
    let active = true;
    setLoadingSlots(true);
    setErrorMsg(null);

    patientService
      .getTimeSlots(id, selectedDate)
      .then((slotList) => {
        if (active) setSlots(slotList);
      })
      .catch((err) => {
        if (active) {
          setSlots([]);
          setErrorMsg(
            extractApiError(err, "Không thể tải khung giờ làm việc."),
          );
        }
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });

    return () => {
      active = false;
    };
  }, [id, selectedDate]);

  const handleChooseSlot = (slot: TimeSlotItem) => {
    if (!doctor) return;
    navigate("/booking/confirm", {
      state: {
        doctor,
        slot,
        appointmentDate: selectedDate,
      },
    });
  };

  const backTo = navState.backTo || "/doctors";
  const backLabel = navState.backLabel || "Quay lại danh sách bác sĩ";

  const handleBack = () => {
    navigate(backTo, {
      state: navState.parentBackTo
        ? {
            backTo: navState.parentBackTo,
            backLabel: navState.parentBackLabel,
          }
        : undefined,
    });
  };

  return (
    <div className="page-container page-narrow">
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        style={{ paddingLeft: 0, marginBottom: "0.75rem" }}
        onClick={handleBack}
      >
        <ArrowLeft size={16} /> {backLabel}
      </button>

      <BookingSteps currentStep={2} />

      {/* Doctor Header Card */}
      {loadingDoctor ? (
        <div className="ui-card" style={{ marginBottom: "1.25rem" }}>
          <div className="skeleton-line" style={{ width: "50%", height: 24 }} />
        </div>
      ) : doctor ? (
        <div
          className="ui-card"
          style={{
            marginBottom: "1.25rem",
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "1rem",
          }}
        >
          <div>
            <span
              className="ui-badge ui-badge-teal"
              style={{ marginBottom: 6 }}
            >
              <Stethoscope size={13} style={{ marginRight: 4 }} />
              {doctor.specialtyName || "Chuyên khoa"}
            </span>
            <h1 style={{ fontSize: "1.4rem", marginBottom: 4 }}>
              {doctor.degree ? `${doctor.degree}. ` : "BS. "}
              {doctor.fullName}
            </h1>
            <p style={{ margin: 0, fontSize: "0.88rem" }}>
              {doctor.experienceYears
                ? `${doctor.experienceYears} năm kinh nghiệm`
                : ""}
              {doctor.consultationFee != null
                ? ` • Phí khám: ${doctor.consultationFee.toLocaleString("vi-VN")} đ`
                : ""}
            </p>
          </div>
        </div>
      ) : null}

      {/* Date Picker & Slots */}
      <div className="ui-card">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
            marginBottom: "1.25rem",
            paddingBottom: "1rem",
            borderBottom: "1px solid var(--color-border)",
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: "1.08rem" }}>
              Chọn ngày & khung giờ khám
            </h3>
            <p style={{ margin: 0, fontSize: "0.84rem" }}>
              Chỉ các khung giờ còn chỗ mới có thể bấm chọn
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Calendar size={18} color="var(--color-primary)" />
            <input
              type="date"
              className="form-input"
              style={{ width: "auto" }}
              min={getTodayISO()}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>
        </div>

        {errorMsg && (
          <div className="alert-banner alert-danger">{errorMsg}</div>
        )}

        {loadingSlots ? (
          <div className="grid-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton-line" style={{ height: 48 }} />
            ))}
          </div>
        ) : slots.length === 0 ? (
          <div className="state-box" style={{ padding: "2rem 1rem" }}>
            <Clock size={32} />
            <h4>Bác sĩ chưa có lịch trống trong ngày {selectedDate}</h4>
            <p>Vui lòng chọn ngày khám khác ở ô phía trên.</p>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(155px, 1fr))",
              gap: "0.75rem",
            }}
          >
            {slots.map((slot) => {
              const isOpen =
                slot.available !== false &&
                slot.isAvailable !== false &&
                (slot.remainingCapacity === undefined ||
                  slot.remainingCapacity > 0);

              return (
                <button
                  key={slot.id}
                  type="button"
                  disabled={!isOpen}
                  onClick={() => handleChooseSlot(slot)}
                  style={{
                    padding: "0.85rem 0.75rem",
                    borderRadius: "var(--radius-sm)",
                    border: isOpen
                      ? "1.5px solid var(--color-primary)"
                      : "1px solid var(--color-border)",
                    background: isOpen ? "var(--color-surface)" : "#f1f4f3",
                    color: isOpen ? "var(--color-primary-dark)" : "#9aa8a4",
                    fontWeight: 700,
                    fontSize: "0.92rem",
                    cursor: isOpen ? "pointer" : "not-allowed",
                    transition: "all 0.15s ease",
                  }}
                >
                  <div>
                    {slot.startTime?.slice(0, 5)} – {slot.endTime?.slice(0, 5)}
                  </div>
                  <div
                    style={{
                      fontSize: "0.75rem",
                      fontWeight: 500,
                      marginTop: 3,
                    }}
                  >
                    {isOpen
                      ? slot.remainingCapacity != null
                        ? `Còn ${slot.remainingCapacity} chỗ`
                        : "Còn trống"
                      : "Đã đầy"}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
