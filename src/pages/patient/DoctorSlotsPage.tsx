import { useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Stethoscope,
} from "lucide-react";
import {
  patientService,
  type DoctorItem,
  type TimeSlotItem,
} from "@/api/patientService";
import { BookingSteps } from "@/components/booking/BookingSteps";
import {
  TimeSlotSeatGrid,
  evaluateDaySlots,
} from "@/components/booking/TimeSlotSeatGrid";
import { extractApiError } from "@/utils/apiError";

function getTodayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
}

function formatDoctorDisplayName(doctor: DoctorItem): string {
  const rawName = (doctor.fullName || "").trim();
  if (/^BS\./i.test(rawName)) return rawName;
  return `${doctor.degree ? `${doctor.degree}. ` : "BS. "}${rawName}`;
}

interface DoctorSlotsLocationState {
  appointmentDate?: string;
  selectedSlotId?: number;
  slotConflictMessage?: string;
}

export function DoctorSlotsPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const navState = (location.state as DoctorSlotsLocationState | null) || {};
  const initialDate =
    navState.appointmentDate || searchParams.get("date") || getTodayISO();

  const [doctor, setDoctor] = useState<DoctorItem | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(initialDate);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlotItem | null>(null);
  const [slots, setSlots] = useState<TimeSlotItem[]>([]);
  const [loadingDoctor, setLoadingDoctor] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    navState.slotConflictMessage || null,
  );

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoadingDoctor(true);
    patientService
      .getDoctorById(id)
      .then((res) => {
        if (active) setDoctor(res);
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
    patientService
      .getTimeSlots(id, selectedDate)
      .then((list) => {
        if (!active) return;
        setSlots(list);
        if (navState.selectedSlotId) {
          const evaluated = evaluateDaySlots(list, selectedDate);
          const matched = evaluated.find(
            (item) =>
              item.slot.id === navState.selectedSlotId && item.selectable,
          );
          if (matched) {
            setSelectedSlot(matched.slot);
          }
        }
      })
      .catch((err) => {
        if (active) {
          setSlots([]);
          setErrorMsg(
            extractApiError(err, "Không thể tải danh sách khung giờ khám."),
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

  const handleDateChange = (nextDate: string) => {
    setSelectedDate(nextDate);
    setSelectedSlot(null);
    setErrorMsg(null);
    if (nextDate) {
      setSearchParams({ date: nextDate }, { replace: true });
    }
  };

  const handleSelectSlot = (slot: TimeSlotItem) => {
    setSelectedSlot(slot);
    setErrorMsg(null);
  };

  const handleProceedToBooking = () => {
    if (!doctor || !selectedSlot) return;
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
      <Link
        to="/doctors"
        className="btn btn-ghost btn-sm"
        style={{ paddingLeft: 0, marginBottom: "0.75rem" }}
      >
        <ArrowLeft size={16} /> Quay lại danh sách bác sĩ
      </Link>

      <BookingSteps currentStep={2} />

      {loadingDoctor ? (
        <div className="ui-card" style={{ marginBottom: "1.25rem" }}>
          <div
            className="skeleton-line"
            style={{ width: "45%", height: 24, marginBottom: 10 }}
          />
          <div className="skeleton-line" style={{ width: "65%" }} />
        </div>
      ) : doctor ? (
        <div className="ui-card" style={{ marginBottom: "1.25rem" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "1rem",
              alignItems: "center",
            }}
          >
            <div>
              {doctor.specialtyName && (
                <span
                  className="ui-badge ui-badge-teal"
                  style={{ marginBottom: 6 }}
                >
                  <Stethoscope size={13} style={{ marginRight: 4 }} />
                  {doctor.specialtyName}
                </span>
              )}
              <h1 style={{ fontSize: "1.4rem", marginBottom: 4 }}>
                {formatDoctorDisplayName(doctor)}
              </h1>
              <p
                style={{
                  margin: 0,
                  fontSize: "0.9rem",
                  color: "var(--color-text-muted)",
                }}
              >
                {doctor.experienceYears != null
                  ? `${doctor.experienceYears} năm kinh nghiệm`
                  : "Bác sĩ chuyên khoa"}
                {doctor.consultationFee != null
                  ? ` • Phí khám: ${doctor.consultationFee.toLocaleString("vi-VN")} đ`
                  : ""}
              </p>
            </div>
          </div>
        </div>
      ) : null}

      <div className="ui-card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.85rem",
            marginBottom: "1.25rem",
            paddingBottom: "1rem",
            borderBottom: "1px solid var(--color-border)",
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: "1.1rem" }}>
              Chọn ngày & khung giờ khám
            </h3>
            <p
              style={{
                margin: "2px 0 0",
                fontSize: "0.85rem",
                color: "var(--color-text-muted)",
              }}
            >
              Bấm chọn một khung giờ còn trống bên dưới rồi nhấn Tiến hành đặt
              lịch
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Calendar size={18} color="var(--color-primary)" />
            <input
              type="date"
              className="form-input"
              min={getTodayISO()}
              value={selectedDate}
              onChange={(e) => handleDateChange(e.target.value)}
              style={{ width: "auto" }}
            />
          </div>
        </div>

        {errorMsg && (
          <div className="alert-banner alert-danger">{errorMsg}</div>
        )}

        <TimeSlotSeatGrid
          slots={slots}
          selectedDate={selectedDate}
          selectedSlotId={selectedSlot?.id ?? null}
          loading={loadingSlots}
          onSelectSlot={handleSelectSlot}
        />

        {!loadingSlots && slots.length > 0 && (
          <div
            style={{
              marginTop: "1.25rem",
              paddingTop: "1rem",
              borderTop: "1px solid var(--color-border)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "0.85rem",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                fontSize: "0.82rem",
                color: "var(--color-text-muted)",
              }}
            >
              <AlertCircle size={15} />
              <span>
                {selectedSlot
                  ? `Đã chọn khung giờ ${selectedSlot.startTime?.slice(0, 5)} – ${selectedSlot.endTime?.slice(0, 5)} ngày ${selectedDate}.`
                  : "Vui lòng chọn một khung giờ còn trống ở phía trên."}
              </span>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              disabled={!selectedSlot || !doctor}
              onClick={handleProceedToBooking}
              style={{ padding: "0.7rem 1.5rem" }}
            >
              Tiến hành đặt lịch <ArrowRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
