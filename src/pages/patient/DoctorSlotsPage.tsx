import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Award, Calendar, Clock, Stethoscope } from "lucide-react";
import {
  patientService,
  type DoctorItem,
  type TimeSlotItem,
} from "@/api/patientService";
import { useAuth } from "@/contexts/AuthContext";
import { BookingSteps } from "@/components/booking/BookingSteps";
import { CompleteProfileModal } from "@/components/patient/CompleteProfileModal";
import { extractApiError } from "@/utils/apiError";

function getTodayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60000);
  return local.toISOString().slice(0, 10);
}

export function DoctorSlotsPage() {
  const { id, doctorId } = useParams();
  const targetDoctorId = id || doctorId || "";
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();

  const [doctor, setDoctor] = useState<DoctorItem | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(getTodayISO());
  const [slots, setSlots] = useState<TimeSlotItem[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlotItem | null>(null);
  const [loadingDoctor, setLoadingDoctor] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);

  useEffect(() => {
    if (!targetDoctorId) return;
    let active = true;
    setLoadingDoctor(true);
    patientService
      .getDoctorById(targetDoctorId)
      .then((doc) => {
        if (active) setDoctor(doc);
      })
      .catch((err) => {
        if (active)
          setErrorMsg(extractApiError(err, "Không tìm thấy thông tin bác sĩ."));
      })
      .finally(() => {
        if (active) setLoadingDoctor(false);
      });

    return () => {
      active = false;
    };
  }, [targetDoctorId]);

  useEffect(() => {
    if (!targetDoctorId || !selectedDate) return;
    let active = true;
    setLoadingSlots(true);
    setSelectedSlot(null);

    Promise.all([
      patientService.getTimeSlots(targetDoctorId, selectedDate),
      patientService
        .getDoctorSchedules(targetDoctorId, selectedDate)
        .catch(() => []),
    ])
      .then(([slotList]) => {
        if (active) setSlots(slotList);
      })
      .catch((err) => {
        if (active)
          setErrorMsg(extractApiError(err, "Không thể tải khung giờ khám."));
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });

    return () => {
      active = false;
    };
  }, [targetDoctorId, selectedDate]);

  const handleContinue = async () => {
    if (!doctor || !selectedSlot) return;

    if (user?.role?.toUpperCase() === "PATIENT" && user.profileId == null) {
      const existing = await patientService.getMyProfile().catch(() => null);
      if (existing?.id) {
        updateUser({
          profileId: existing.id,
          username: existing.fullName || user.username,
        });
      } else {
        setShowProfileModal(true);
        return;
      }
    }

    navigate("/booking/confirm", {
      state: {
        doctor,
        slot: selectedSlot,
        appointmentDate: selectedDate,
      },
    });
  };

  return (
    <div className="page-container page-narrow">
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        style={{ paddingLeft: 0, marginBottom: "0.75rem" }}
        onClick={() => navigate("/doctors")}
      >
        <ArrowLeft size={16} /> Quay lại danh sách bác sĩ
      </button>

      <BookingSteps currentStep={2} />

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

      {/* Doctor Profile Card */}
      {loadingDoctor ? (
        <div className="ui-card" style={{ marginBottom: "1.25rem" }}>
          <div
            className="skeleton-line"
            style={{ width: "50%", height: 24, marginBottom: 10 }}
          />
          <div className="skeleton-line" style={{ width: "80%" }} />
        </div>
      ) : (
        doctor && (
          <div className="ui-card" style={{ marginBottom: "1.25rem" }}>
            <div
              style={{ display: "flex", gap: "1rem", alignItems: "flex-start" }}
            >
              <div
                style={{
                  width: 62,
                  height: 62,
                  borderRadius: "50%",
                  background: "var(--color-primary-light)",
                  color: "var(--color-primary-dark)",
                  fontWeight: 800,
                  fontSize: "1.35rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                {doctor.fullName?.charAt(0) || "B"}
              </div>
              <div style={{ flex: 1 }}>
                <span
                  className="ui-badge ui-badge-teal"
                  style={{ marginBottom: 6 }}
                >
                  <Stethoscope size={13} style={{ marginRight: 4 }} />
                  {doctor.specialtyName || "Chuyên khoa"}
                </span>
                <h1 style={{ fontSize: "1.35rem", marginBottom: "0.35rem" }}>
                  {doctor.degree ? `${doctor.degree}. ` : "BS. "}
                  {doctor.fullName}
                </h1>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "1rem",
                    fontSize: "0.88rem",
                    color: "var(--color-text-muted)",
                  }}
                >
                  {doctor.experienceYears != null && (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <Award size={15} color="var(--color-primary)" />
                      {doctor.experienceYears} năm kinh nghiệm
                    </span>
                  )}
                  {doctor.consultationFee != null && (
                    <span>
                      Giá khám:{" "}
                      <strong style={{ color: "var(--color-primary-dark)" }}>
                        {doctor.consultationFee.toLocaleString("vi-VN")} đ
                      </strong>
                    </span>
                  )}
                </div>
                {doctor.bio && (
                  <p
                    style={{
                      marginTop: "0.65rem",
                      marginBottom: 0,
                      fontSize: "0.9rem",
                    }}
                  >
                    {doctor.bio}
                  </p>
                )}
              </div>
            </div>
          </div>
        )
      )}

      {/* Date & Time Slot Picker */}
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
          <div>
            <h3 style={{ margin: 0, fontSize: "1.1rem" }}>
              Chọn ngày & Khung giờ khám
            </h3>
            <p style={{ margin: "0.2rem 0 0", fontSize: "0.86rem" }}>
              Chỉ hiển thị các khung giờ bác sĩ có lịch làm việc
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

        {loadingSlots ? (
          <div className="grid-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="skeleton-line" style={{ height: 46 }} />
            ))}
          </div>
        ) : slots.length === 0 ? (
          <div className="state-box" style={{ padding: "2rem 1rem" }}>
            <Clock size={30} />
            <h4>Không có khung giờ trống trong ngày {selectedDate}</h4>
            <p>
              Bác sĩ không có lịch làm việc hoặc đã kín chỗ. Vui lòng chọn ngày
              khác.
            </p>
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
                    fontSize: "0.9rem",
                    cursor: isOpen ? "pointer" : "not-allowed",
                    textAlign: "center",
                    transition: "all 0.14s ease",
                  }}
                >
                  <div>
                    {slot.startTime?.slice(0, 5)} – {slot.endTime?.slice(0, 5)}
                  </div>
                  <div
                    style={{
                      fontSize: "0.73rem",
                      fontWeight: 500,
                      marginTop: 3,
                    }}
                  >
                    {!isOpen
                      ? "Đã đầy"
                      : slot.remainingCapacity != null
                        ? `Còn ${slot.remainingCapacity} chỗ`
                        : "Còn chỗ"}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div
          style={{
            marginTop: "1.5rem",
            paddingTop: "1rem",
            borderTop: "1px solid var(--color-border)",
            display: "flex",
            justifyContent: "flex-end",
          }}
        >
          <button
            type="button"
            className="btn btn-primary"
            disabled={!selectedSlot}
            onClick={handleContinue}
          >
            Tiếp tục xác nhận đặt lịch
          </button>
        </div>
      </div>

      <CompleteProfileModal
        open={showProfileModal}
        mode="booking_required"
        onClose={() => setShowProfileModal(false)}
        onCompleted={() => {
          if (doctor && selectedSlot) {
            navigate("/booking/confirm", {
              state: {
                doctor,
                slot: selectedSlot,
                appointmentDate: selectedDate,
              },
            });
          }
        }}
      />
    </div>
  );
}
