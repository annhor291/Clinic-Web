import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Clock,
  CreditCard,
  FileText,
  Stethoscope,
  User,
} from "lucide-react";
import {
  patientService,
  type AppointmentItem,
  type DoctorItem,
  type PatientProfile,
  type RelativeItem,
  type TimeSlotItem,
} from "@/api/patientService";
import { BookingSteps } from "@/components/booking/BookingSteps";
import {
  ConflictWarningBanner,
  DayAppointmentsPanel,
  buildConflictWarningSentence,
  evaluateAppointmentsConflict,
} from "@/components/booking/BookingConflictChecker";
import { useAuth } from "@/contexts/AuthContext";
import { extractApiError } from "@/utils/apiError";
import { formatDoctorName } from "@/utils/doctorName";
import { formatDateVN } from "@/utils/formatDate";
import { PageContainer } from "@/components/layout/PageLayout";
import { formatCurrency } from "@/utils/formatCurrency";

interface BookingLocationState {
  doctor?: DoctorItem;
  slot?: TimeSlotItem;
  appointmentDate?: string;
  // Điền sẵn khi "Đặt lại" một lịch đã hủy / hết hạn
  patientId?: number;
  symptoms?: string;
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

function isHotlineDuplicateWarning(message: string, status?: number): boolean {
  if (status !== 400) return false;
  const lower = message.toLowerCase();
  const hasPhoneNumber = /(?:\+84|0)\d(?:[\s.-]?\d){7,10}/.test(message);
  return lower.includes("hotline") || hasPhoneNumber;
}

function isMissingIdentityError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes("số định danh") ||
    lower.includes("định danh") ||
    lower.includes("cccd") ||
    lower.includes("cmnd") ||
    lower.includes("identity")
  );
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

function formatDoctorDisplayName(doctor: DoctorItem): string {
  return formatDoctorName(doctor.fullName, doctor.title);
}

export function BookingConfirmPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();

  const state = (location.state as BookingLocationState | null) || {};
  const { doctor, slot, appointmentDate } = state;
  const prefillPatientId = state.patientId;

  const [myProfile, setMyProfile] = useState<PatientProfile | null>(null);
  const [relatives, setRelatives] = useState<RelativeItem[]>([]);
  const [selectedPatientType, setSelectedPatientType] = useState<
    "SELF" | "RELATIVE"
  >("SELF");
  const [selectedRelativeId, setSelectedRelativeId] = useState<number | null>(
    null,
  );
  const [sameDayAppointments, setSameDayAppointments] = useState<
    AppointmentItem[]
  >([]);
  const [symptoms, setSymptoms] = useState(state.symptoms ?? "");
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorIsHotlineWarning, setErrorIsHotlineWarning] = useState(false);
  const [showCompleteProfileBtn, setShowCompleteProfileBtn] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      patientService.getMyProfile().catch(() => null),
      patientService.getRelatives().catch(() => []),
    ])
      .then(([profile, relList]) => {
        if (!active) return;
        setMyProfile(profile);
        if (profile?.id && user?.profileId !== profile.id) {
          updateUser({ profileId: profile.id, username: profile.fullName });
        }
        setRelatives(relList);
        const prefillRelative =
          prefillPatientId != null
            ? relList.find((r) => Number(r.id) === Number(prefillPatientId))
            : undefined;
        if (prefillRelative) {
          setSelectedPatientType("RELATIVE");
          setSelectedRelativeId(prefillRelative.id);
        } else if (
          prefillPatientId != null &&
          profile?.id != null &&
          Number(profile.id) === Number(prefillPatientId)
        ) {
          setSelectedPatientType("SELF");
          if (relList.length > 0) setSelectedRelativeId(relList[0].id);
        } else if (!profile && relList.length > 0) {
          setSelectedPatientType("RELATIVE");
          setSelectedRelativeId(relList[0].id);
        } else if (relList.length > 0) {
          setSelectedRelativeId(relList[0].id);
        }
      })
      .finally(() => {
        if (active) setLoadingProfiles(false);
      });

    return () => {
      active = false;
    };
  }, [updateUser, user?.profileId, prefillPatientId]);

  const activePatientId =
    selectedPatientType === "RELATIVE" && selectedRelativeId
      ? selectedRelativeId
      : myProfile?.id || user?.profileId || undefined;

  const activeProfileName = useMemo(() => {
    if (selectedPatientType === "RELATIVE" && selectedRelativeId) {
      const found = relatives.find((r) => r.id === selectedRelativeId);
      if (found?.fullName) return found.fullName;
    }
    return myProfile?.fullName || user?.username || "Bệnh nhân";
  }, [
    selectedPatientType,
    selectedRelativeId,
    relatives,
    myProfile?.fullName,
    user?.username,
  ]);

  useEffect(() => {
    if (!appointmentDate || !activePatientId) {
      setSameDayAppointments([]);
      return;
    }

    let active = true;
    patientService
      .getMyAppointments({ date: appointmentDate, size: 50 })
      .then((list) => {
        if (!active) return;
        const filtered = list.filter((item) => {
          const st = (item.status || "").toUpperCase();
          const isRelevantStatus = st === "PENDING" || st === "CONFIRMED";
          const isSameDate =
            !item.appointmentDate || item.appointmentDate === appointmentDate;
          const isSamePatient =
            item.patientId != null
              ? Number(item.patientId) === Number(activePatientId)
              : selectedPatientType === "SELF";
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
  }, [appointmentDate, activePatientId, selectedPatientType]);

  const evaluatedDayAppointments = useMemo(
    () =>
      evaluateAppointmentsConflict(
        sameDayAppointments,
        slot?.startTime,
        slot?.endTime,
      ),
    [sameDayAppointments, slot?.startTime, slot?.endTime],
  );

  const firstConflict = useMemo(
    () =>
      evaluatedDayAppointments.find((item) => item.conflictKind !== null) ||
      null,
    [evaluatedDayAppointments],
  );

  if (!doctor || !slot || !appointmentDate) {
    return (
      <PageContainer size="narrow">
        <div className="ui-card state-box">
          <AlertCircle size={36} />
          <h3>Chưa có thông tin khung giờ khám</h3>
          <p>Vui lòng chọn bác sĩ và khung giờ khám trước khi xác nhận.</p>
          <Link to="/doctors" className="btn btn-teal">
            Chọn bác sĩ & khung giờ
          </Link>
        </div>
      </PageContainer>
    );
  }

  const handleBackToSlots = (conflictMessage?: string) => {
    navigate(
      `/doctors/${doctor.id}?date=${encodeURIComponent(appointmentDate)}`,
      {
        state: {
          appointmentDate,
          selectedSlotId: conflictMessage ? undefined : slot.id,
          slotConflictMessage: conflictMessage,
        },
      },
    );
  };

  const hasValidProfile = Boolean(
    myProfile?.id || user?.profileId || relatives.length > 0,
  );

  const handleConfirmBooking = async () => {
    if (firstConflict) return;
    setErrorMsg(null);
    setErrorIsHotlineWarning(false);
    setShowCompleteProfileBtn(false);
    setSubmitting(true);

    try {
      const created = await patientService.createAppointment({
        doctorId: doctor.id,
        timeSlotId: slot.id,
        appointmentDate,
        patientId: activePatientId,
        note: symptoms.trim() || undefined,
      });

      const bookingId = created?.id;
      if (!bookingId) {
        navigate("/appointments");
        return;
      }

      navigate(`/appointments/${bookingId}`, {
        state: { justBooked: true },
      });
    } catch (err) {
      const status = axios.isAxiosError(err) ? err.response?.status : undefined;
      const rawMsg = extractRawBackendMessage(err);
      const displayMsg =
        rawMsg ||
        extractApiError(err, "Đặt lịch khám thất bại. Vui lòng thử lại.");

      if (isSlotTakenError(displayMsg, status)) {
        await patientService
          .getTimeSlots(doctor.id, appointmentDate)
          .catch(() => []);
        handleBackToSlots(
          "Khung giờ này vừa có người đặt, vui lòng chọn khung giờ khác",
        );
        return;
      }

      const isHotline = isHotlineDuplicateWarning(displayMsg, status);
      setErrorIsHotlineWarning(isHotline);
      setErrorMsg(displayMsg);
      setShowCompleteProfileBtn(
        !isHotline && isMissingIdentityError(displayMsg),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageContainer size="narrow">
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        style={{ paddingLeft: 0, marginBottom: "0.75rem" }}
        onClick={() => handleBackToSlots()}
      >
        <ArrowLeft size={16} /> Đổi khung giờ khác
      </button>

      <BookingSteps currentStep={3} />

      {!loadingProfiles && !hasValidProfile && (
        <div className="alert-banner alert-warning">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Bạn chưa kích hoạt hồ sơ bệnh nhân:</strong> Vui lòng{" "}
            <Link
              to="/profile/edit"
              style={{
                fontWeight: 700,
                color: "inherit",
                textDecoration: "underline",
              }}
            >
              cập nhật hồ sơ bệnh nhân
            </Link>{" "}
            hoặc{" "}
            <Link
              to="/relatives/new"
              style={{
                fontWeight: 700,
                color: "inherit",
                textDecoration: "underline",
              }}
            >
              thêm hồ sơ người thân
            </Link>{" "}
            trước khi hoàn tất đặt lịch.
          </div>
        </div>
      )}

      {errorMsg && (
        <div
          className={`alert-banner ${errorIsHotlineWarning ? "alert-warning" : "alert-danger"}`}
          style={
            errorIsHotlineWarning
              ? {
                  border: "2px solid #eab308",
                  background: "#fef9c3",
                  color: "#713f12",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "0.65rem",
                }
              : {
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "0.75rem",
                }
          }
        >
          <AlertCircle size={19} style={{ flexShrink: 0, marginTop: 2 }} />
          <span style={{ whiteSpace: "pre-line", flex: 1 }}>{errorMsg}</span>
          {showCompleteProfileBtn && (
            <button
              type="button"
              className="btn btn-teal btn-sm"
              onClick={() =>
                navigate(
                  selectedPatientType === "RELATIVE" && selectedRelativeId
                    ? `/relatives/${selectedRelativeId}/edit`
                    : "/profile/edit",
                )
              }
            >
              Bổ sung hồ sơ
            </button>
          )}
        </div>
      )}

      {/* Summary Card */}
      <div className="ui-card" style={{ marginBottom: "1.25rem" }}>
        <h3 style={{ marginBottom: "1rem", fontSize: "1.1rem" }}>
          Thông tin lịch khám đã chọn
        </h3>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 210px), 1fr))",
            gap: "0.9rem",
            padding: "1rem",
            background: "var(--color-surface-subtle)",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--color-border)",
          }}
        >
          <div>
            <div
              style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}
            >
              <Stethoscope size={13} /> Bác sĩ phụ trách
            </div>
            <div style={{ fontWeight: 700, marginTop: 2 }}>
              {formatDoctorDisplayName(doctor)}
            </div>
            <div
              style={{ fontSize: "0.82rem", color: "var(--color-text-strong)" }}
            >
              {doctor.specialtyName}
            </div>
          </div>

          <div>
            <div
              style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}
            >
              <Calendar size={13} /> Ngày khám
            </div>
            <div style={{ fontWeight: 700, marginTop: 2 }}>
              {formatDateVN(appointmentDate)}
            </div>
          </div>

          <div>
            <div
              style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}
            >
              <Clock size={13} /> Khung giờ khám
            </div>
            <div style={{ fontWeight: 700, marginTop: 2 }}>
              {slot.startTime?.slice(0, 5)} – {slot.endTime?.slice(0, 5)}
            </div>
          </div>

          <div>
            <div
              style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}
            >
              <CreditCard size={13} /> Phí khám dự kiến
            </div>
            <div
              style={{
                fontWeight: 800,
                color: "var(--color-primary-dark)",
                marginTop: 2,
              }}
            >
              {doctor.consultationFee != null
                ? formatCurrency(doctor.consultationFee)
                : "Thanh toán tại phòng khám"}
            </div>
          </div>
        </div>
      </div>

      {/* Lịch hẹn khác của hồ sơ này trong ngày */}
      <DayAppointmentsPanel
        appointmentDate={appointmentDate}
        evaluatedAppointments={evaluatedDayAppointments}
      />

      {/* Patient Selection & Symptoms */}
      <div className="ui-card">
        <h3 style={{ marginBottom: "1rem", fontSize: "1.1rem" }}>
          <User size={18} style={{ verticalAlign: "-3px", marginRight: 6 }} />
          Người đến khám & Triệu chứng
        </h3>

        <div className="form-group">
          <label className="form-label">Đặt lịch cho</label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
            <button
              type="button"
              className={`btn btn-sm ${selectedPatientType === "SELF" ? "btn-teal" : "btn-outline"}`}
              onClick={() => {
                setSelectedPatientType("SELF");
                setErrorMsg(null);
              }}
              disabled={!myProfile && !user?.profileId}
            >
              Bản thân (
              {myProfile?.fullName || user?.username || "Chưa có hồ sơ"})
            </button>

            {relatives.length > 0 && (
              <button
                type="button"
                className={`btn btn-sm ${selectedPatientType === "RELATIVE" ? "btn-teal" : "btn-outline"}`}
                onClick={() => {
                  setSelectedPatientType("RELATIVE");
                  setErrorMsg(null);
                }}
              >
                Người thân ({relatives.length} hồ sơ)
              </button>
            )}

            <Link to="/relatives/new" className="btn btn-ghost btn-sm">
              + Thêm hồ sơ người thân
            </Link>
          </div>
        </div>

        {selectedPatientType === "RELATIVE" && relatives.length > 0 && (
          <div className="form-group">
            <label className="form-label">Chọn hồ sơ người thân</label>
            <select
              className="form-select"
              value={selectedRelativeId ?? ""}
              onChange={(e) => {
                setSelectedRelativeId(Number(e.target.value));
                setErrorMsg(null);
              }}
            >
              {relatives.map((rel) => (
                <option key={rel.id} value={rel.id}>
                  {rel.fullName}{" "}
                  {rel.relationshipLabel ? `(${rel.relationshipLabel})` : ""} –{" "}
                  {rel.phone || "Chưa có SĐT"}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="form-group">
          <label className="form-label">
            <FileText
              size={14}
              style={{ verticalAlign: "-2px", marginRight: 4 }}
            />
            Triệu chứng / Lý do khám (không bắt buộc)
          </label>
          <textarea
            className="form-textarea"
            placeholder="Mô tả ngắn gọn triệu chứng, thời gian khởi phát hoặc ghi chú cho bác sĩ..."
            value={symptoms}
            onChange={(e) => setSymptoms(e.target.value)}
          />
        </div>

        {firstConflict && (
          <ConflictWarningBanner
            warningText={buildConflictWarningSentence(
              firstConflict,
              slot.startTime,
              slot.endTime,
              activeProfileName,
            )}
            onChangeSlot={() => handleBackToSlots()}
          />
        )}

        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "0.75rem",
            marginTop: "1rem",
          }}
        >
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => handleBackToSlots()}
          >
            Quay lại
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={submitting || !hasValidProfile || Boolean(firstConflict)}
            onClick={handleConfirmBooking}
            style={{ padding: "0.75rem 1.75rem" }}
          >
            {submitting ? "Đang đặt lịch..." : "Xác nhận đặt lịch"}
          </button>
        </div>
      </div>
    </PageContainer>
  );
}
