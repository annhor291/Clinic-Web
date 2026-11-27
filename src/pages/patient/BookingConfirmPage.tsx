import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CalendarCheck,
  Clock,
  Stethoscope,
  User,
  Users,
} from "lucide-react";
import {
  patientService,
  type DoctorItem,
  type PatientProfile,
  type TimeSlotItem,
} from "@/api/patientService";
import { BookingSteps } from "@/components/booking/BookingSteps";
import { CompleteProfileModal } from "@/components/patient/CompleteProfileModal";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";

interface BookingLocationState {
  doctor?: DoctorItem;
  slot?: TimeSlotItem;
  appointmentDate?: string;
  patientId?: number;
}

export function BookingConfirmPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();

  const state = (location.state as BookingLocationState) || {};
  const { doctor, slot, appointmentDate, patientId: presetPatientId } = state;

  const [myProfile, setMyProfile] = useState<PatientProfile | null>(null);
  const [relatives, setRelatives] = useState<PatientProfile[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<
    number | undefined
  >(presetPatientId);
  const [note, setNote] = useState("");
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [ruleError, setRuleError] = useState<string | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      patientService.getMyProfile().catch(() => null),
      patientService.getManagedPatients().catch(() => []),
    ])
      .then(([me, managed]) => {
        if (!active) return;
        setMyProfile(me);
        setRelatives(managed);

        const validPreset =
          presetPatientId != null &&
          (me?.id === presetPatientId ||
            managed.some((rel) => rel.id === presetPatientId));

        if (validPreset) {
          setSelectedPatientId(presetPatientId);
        } else if (me?.id) {
          setSelectedPatientId(me.id);
        } else if (managed.length > 0 && managed[0].id) {
          setSelectedPatientId(managed[0].id);
        }
      })
      .finally(() => {
        if (active) setLoadingProfiles(false);
      });

    return () => {
      active = false;
    };
  }, [presetPatientId]);

  if (!doctor || !slot) {
    return (
      <div className="page-container page-narrow">
        <div className="ui-card state-box">
          <h3>Chưa có thông tin khung giờ đặt khám</h3>
          <p>Vui lòng chọn bác sĩ và khung giờ khám trước khi xác nhận.</p>
          <Link to="/doctors" className="btn btn-teal">
            Chọn bác sĩ ngay
          </Link>
        </div>
      </div>
    );
  }

  const handleConfirmBooking = async (e: FormEvent) => {
    e.preventDefault();
    setRuleError(null);

    if (!myProfile?.id && !selectedPatientId) {
      setRuleError(
        "Bạn cần hoàn thiện hồ sơ bệnh nhân mới có thể đặt lịch khám.",
      );
      setShowProfileModal(true);
      return;
    }

    setSubmitting(true);
    try {
      const created = await patientService.createAppointment({
        patientId: selectedPatientId ?? myProfile?.id,
        timeSlotId: slot.id,
        note: note.trim() || undefined,
      });

      toast.success(
        "Đặt lịch thành công! Vui lòng hoàn tất thanh toán để giữ chỗ.",
      );
      navigate("/payment/result", {
        replace: true,
        state: { appointment: created },
      });
    } catch (err) {
      setRuleError(
        extractApiError(
          err,
          "Không thể đặt lịch do vi phạm quy tắc đặt khám (trùng lịch hoặc vượt giới hạn lượt trong ngày).",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container page-narrow">
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        style={{ paddingLeft: 0, marginBottom: "0.75rem" }}
        onClick={() => navigate(-1)}
      >
        <ArrowLeft size={16} /> Chọn lại khung giờ
      </button>

      <BookingSteps currentStep={3} />

      <div className="page-header">
        <div>
          <div className="page-eyebrow">Bước cuối</div>
          <h1 className="page-title">Xác nhận thông tin đặt khám</h1>
        </div>
      </div>

      {ruleError && (
        <div
          className="alert-banner alert-danger"
          style={{ padding: "1rem 1.15rem" }}
        >
          <AlertCircle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <div style={{ fontWeight: 700, marginBottom: 2 }}>
              Không thể hoàn tất đặt lịch
            </div>
            <div>{ruleError}</div>
          </div>
        </div>
      )}

      {/* Tóm tắt lịch khám */}
      <div
        className="ui-card"
        style={{
          marginBottom: "1.25rem",
          background: "var(--color-surface-subtle)",
          borderColor: "var(--color-primary)",
        }}
      >
        <h3
          style={{
            fontSize: "1rem",
            marginBottom: "0.85rem",
            color: "var(--color-primary-dark)",
          }}
        >
          Thông tin ca khám đã chọn
        </h3>
        <div className="grid-2" style={{ gap: "0.85rem" }}>
          <div style={{ display: "flex", gap: "0.6rem" }}>
            <Stethoscope size={18} color="var(--color-primary)" />
            <div>
              <div
                style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}
              >
                Bác sĩ phụ trách
              </div>
              <div style={{ fontWeight: 700 }}>
                {doctor.degree ? `${doctor.degree}. ` : "BS. "}
                {doctor.fullName}
              </div>
              <div
                style={{ fontSize: "0.82rem", color: "var(--color-primary)" }}
              >
                {doctor.specialtyName}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: "0.6rem" }}>
            <Clock size={18} color="var(--color-primary)" />
            <div>
              <div
                style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}
              >
                Thời gian khám
              </div>
              <div style={{ fontWeight: 700 }}>
                {slot.startTime?.slice(0, 5)} – {slot.endTime?.slice(0, 5)}
              </div>
              <div style={{ fontSize: "0.85rem" }}>Ngày {appointmentDate}</div>
            </div>
          </div>
        </div>

        {doctor.consultationFee != null && (
          <div
            style={{
              marginTop: "0.85rem",
              paddingTop: "0.75rem",
              borderTop: "1px dashed var(--color-border)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span
              style={{ fontSize: "0.9rem", color: "var(--color-text-muted)" }}
            >
              Chi phí khám dự kiến:
            </span>
            <strong
              style={{ fontSize: "1.1rem", color: "var(--color-primary-dark)" }}
            >
              {doctor.consultationFee.toLocaleString("vi-VN")} đ
            </strong>
          </div>
        )}
      </div>

      {/* Form chọn người khám & ghi chú */}
      <form className="ui-card" onSubmit={handleConfirmBooking}>
        <div className="form-group">
          <label className="form-label">Người đến khám *</label>
          {loadingProfiles ? (
            <div className="skeleton-line" style={{ height: 42 }} />
          ) : !myProfile?.id && relatives.length === 0 ? (
            <div
              className="alert-banner alert-warning"
              style={{
                marginBottom: 0,
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.75rem",
              }}
            >
              <span>Bạn cần hoàn thiện hồ sơ bệnh nhân mới đặt được lịch.</span>
              <button
                type="button"
                className="btn btn-teal btn-sm"
                onClick={() => setShowProfileModal(true)}
              >
                Hoàn thiện hồ sơ ngay
              </button>
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.6rem",
              }}
            >
              {myProfile?.id && (
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.75rem 1rem",
                    borderRadius: "var(--radius-sm)",
                    border:
                      selectedPatientId === myProfile.id
                        ? "2px solid var(--color-primary)"
                        : "1px solid var(--color-border)",
                    background:
                      selectedPatientId === myProfile.id
                        ? "var(--color-primary-light)"
                        : "var(--color-surface)",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="radio"
                    name="patientChoice"
                    checked={selectedPatientId === myProfile.id}
                    onChange={() => setSelectedPatientId(myProfile.id)}
                  />
                  <User size={18} color="var(--color-primary)" />
                  <div>
                    <div style={{ fontWeight: 700 }}>
                      {myProfile.fullName} (Bản thân)
                    </div>
                    <div
                      style={{
                        fontSize: "0.82rem",
                        color: "var(--color-text-muted)",
                      }}
                    >
                      SĐT: {myProfile.phone}
                    </div>
                  </div>
                </label>
              )}

              {relatives.map((rel) => (
                <label
                  key={rel.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.75rem 1rem",
                    borderRadius: "var(--radius-sm)",
                    border:
                      selectedPatientId === rel.id
                        ? "2px solid var(--color-primary)"
                        : "1px solid var(--color-border)",
                    background:
                      selectedPatientId === rel.id
                        ? "var(--color-primary-light)"
                        : "var(--color-surface)",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="radio"
                    name="patientChoice"
                    checked={selectedPatientId === rel.id}
                    onChange={() => setSelectedPatientId(rel.id)}
                  />
                  <Users size={18} color="var(--color-primary)" />
                  <div>
                    <div style={{ fontWeight: 700 }}>
                      {rel.fullName}{" "}
                      <span
                        style={{
                          fontWeight: 500,
                          color: "var(--color-text-muted)",
                        }}
                      >
                        ({rel.relationship || "Người thân"})
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: "0.82rem",
                        color: "var(--color-text-muted)",
                      }}
                    >
                      SĐT: {rel.phone}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="booking-note">
            Triệu chứng / Ghi chú cho bác sĩ
          </label>
          <textarea
            id="booking-note"
            className="form-textarea"
            placeholder="Mô tả ngắn gọn triệu chứng hiện tại hoặc yêu cầu đặc biệt..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-block"
          style={{ padding: "0.85rem", fontSize: "1rem" }}
          disabled={submitting || loadingProfiles}
        >
          <CalendarCheck size={18} />
          {submitting
            ? "Đang tạo lịch hẹn..."
            : "Xác nhận đặt lịch & Chuyển thanh toán"}
        </button>
      </form>

      <CompleteProfileModal
        open={showProfileModal}
        mode="booking_required"
        onClose={() => setShowProfileModal(false)}
        onCompleted={(createdProfile) => {
          setMyProfile(createdProfile);
          if (createdProfile.id) {
            setSelectedPatientId(createdProfile.id);
          }
          setRuleError(null);
        }}
      />
    </div>
  );
}
