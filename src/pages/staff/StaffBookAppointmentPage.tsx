import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarCheck } from "lucide-react";
import { staffService } from "@/api/staffService";
import {
  patientService,
  type DoctorItem,
  type PatientProfile,
  type TimeSlotItem,
} from "@/api/patientService";
import { useToast } from "@/components/common/useToast";
import { ListSearch } from "@/components/common/ListSearch";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { extractApiError } from "@/utils/apiError";
import { formatDoctorName } from "@/utils/doctorName";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";

// BE /patients trả trang ({content,totalElements}) hoặc mảng
function parsePatientPage(raw: unknown): { items: PatientProfile[]; total: number } {
  if (Array.isArray(raw)) return { items: raw as PatientProfile[], total: raw.length };
  const paged = raw as { content?: PatientProfile[]; totalElements?: number } | null;
  const items = Array.isArray(paged?.content) ? paged.content : [];
  return { items, total: paged?.totalElements ?? items.length };
}

function getTodayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
}

export function StaffBookAppointmentPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [patients, setPatients] = useState<PatientProfile[]>([]);
  const [doctors, setDoctors] = useState<DoctorItem[]>([]);
  const [slots, setSlots] = useState<TimeSlotItem[]>([]);

  const [selectedPatientId, setSelectedPatientId] = useState("");
  // Tìm bệnh nhân phía server (BE /patients?keyword: họ tên, SĐT, CCCD), debounce 300ms.
  // Hồ sơ đang chọn được giữ lại trong danh sách dù không khớp từ khóa mới.
  const [patientSearch, setPatientSearch] = useState("");
  const debouncedPatientSearch = useDebouncedValue(patientSearch, 300);
  const [patientTotal, setPatientTotal] = useState<number | null>(null);
  const [selectedPatient, setSelectedPatient] = useState<PatientProfile | null>(null);
  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [selectedSlotId, setSelectedSlotId] = useState<number | null>(null);
  const [note, setNote] = useState("");

  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    patientService
      .getDoctors()
      .catch(() => [])
      .then(setDoctors);
  }, []);

  useEffect(() => {
    let active = true;
    const keyword = debouncedPatientSearch.trim();
    setPatientTotal(null);
    staffService
      .getPatients(keyword ? { keyword, size: 50 } : { size: 200 })
      .then((raw) => {
        if (!active) return;
        const { items, total } = parsePatientPage(raw);
        setPatients(items);
        setPatientTotal(total);
      })
      .catch(() => {
        if (!active) return;
        setPatients([]);
        setPatientTotal(0);
      });
    return () => {
      active = false;
    };
  }, [debouncedPatientSearch]);

  const patientOptions =
    selectedPatient && !patients.some((p) => p.id === selectedPatient.id)
      ? [selectedPatient, ...patients]
      : patients;

  useEffect(() => {
    if (!selectedDoctorId || !selectedDate) {
      setSlots([]);
      return;
    }
    let active = true;
    setLoadingSlots(true);
    setSelectedSlotId(null);
    patientService
      .getTimeSlots(selectedDoctorId, selectedDate)
      .then((list) => {
        if (active) setSlots(list);
      })
      .catch(() => {
        if (active) setSlots([]);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [selectedDoctorId, selectedDate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!selectedPatientId || !selectedDoctorId || !selectedSlotId) {
      setErrorMsg("Vui lòng chọn đầy đủ bệnh nhân, bác sĩ và khung giờ khám.");
      return;
    }

    setSubmitting(true);
    try {
      await patientService.createAppointment({
        patientId: Number(selectedPatientId),
        timeSlotId: selectedSlotId,
        note: note.trim() || undefined,
      });
      toast.success("Đặt lịch hộ cho bệnh nhân thành công!");
      navigate("/staff/appointments");
    } catch (err) {
      setErrorMsg(extractApiError(err, "Không thể tạo lịch hẹn."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageContainer size="narrow">
      <PageHeader
        backTo="/staff/appointments"
        eyebrow="Tiếp đón trực tiếp"
        title="Đặt lịch hộ bệnh nhân"
      />

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

      <form className="ui-card" onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="book-patient-select">
            1. Chọn bệnh nhân *
          </label>
          <ListSearch
            value={patientSearch}
            onChange={setPatientSearch}
            placeholder="Tìm bệnh nhân theo họ tên, số điện thoại hoặc CCCD..."
            label="Tìm hồ sơ bệnh nhân"
            query={debouncedPatientSearch}
            resultCount={patientTotal}
          />
          <select
            id="book-patient-select"
            required
            className="form-select"
            style={{ marginTop: "0.25rem" }}
            value={selectedPatientId}
            onChange={(e) => {
              const id = e.target.value;
              setSelectedPatientId(id);
              setSelectedPatient(
                patientOptions.find((p) => String(p.id) === id) ?? null,
              );
            }}
          >
            <option value="">
              {debouncedPatientSearch.trim()
                ? "-- Chọn trong kết quả tìm kiếm --"
                : "-- Chọn hồ sơ bệnh nhân --"}
            </option>
            {patientOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.fullName} — SĐT: {p.phone}
              </option>
            ))}
          </select>
          {patientTotal != null && patientTotal > patients.length && (
            <p className="list-search-meta">
              Đang hiện {patients.length}/{patientTotal} hồ sơ. Gõ họ tên, SĐT
              hoặc CCCD để tìm đúng bệnh nhân.
            </p>
          )}
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">2. Chọn bác sĩ *</label>
            <select
              required
              className="form-select"
              value={selectedDoctorId}
              onChange={(e) => setSelectedDoctorId(e.target.value)}
            >
              <option value="">-- Chọn bác sĩ --</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {formatDoctorName(d.fullName)} ({d.specialtyName})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">3. Ngày khám *</label>
            <input
              type="date"
              required
              className="form-input"
              min={getTodayISO()}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">4. Chọn khung giờ còn chỗ *</label>
          {!selectedDoctorId ? (
            <p style={{ fontSize: "0.86rem" }}>
              Vui lòng chọn bác sĩ để xem khung giờ làm việc.
            </p>
          ) : loadingSlots ? (
            <div className="skeleton-line" style={{ height: 44 }} />
          ) : slots.length === 0 ? (
            <div
              className="alert-banner alert-warning"
              style={{ marginBottom: 0 }}
            >
              Bác sĩ không có khung giờ trống trong ngày {selectedDate}.
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(135px, 1fr))",
                gap: "0.6rem",
              }}
            >
              {slots.map((s) => {
                const isOpen =
                  s.available !== false &&
                  s.isAvailable !== false &&
                  (s.remainingCapacity === undefined ||
                    s.remainingCapacity > 0);
                const active = selectedSlotId === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={!isOpen}
                    onClick={() => setSelectedSlotId(s.id)}
                    style={{
                      padding: "0.65rem",
                      borderRadius: "var(--radius-sm)",
                      border: active
                        ? "2px solid var(--color-primary)"
                        : "1px solid var(--color-border)",
                      background: !isOpen
                        ? "#f1f4f3"
                        : active
                          ? "var(--color-primary-light)"
                          : "var(--color-surface)",
                      fontWeight: 700,
                      cursor: isOpen ? "pointer" : "not-allowed",
                    }}
                  >
                    {s.startTime?.slice(0, 5)} – {s.endTime?.slice(0, 5)}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="form-group">
          <label className="form-label">Ghi chú / Triệu chứng</label>
          <textarea
            className="form-textarea"
            placeholder="Ghi chú tiếp nhận tại quầy..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary-action btn-block"
          disabled={submitting || !selectedSlotId}
        >
          <CalendarCheck size={17} />
          {submitting ? "Đang tạo lịch..." : "Xác nhận đặt lịch hộ"}
        </button>
      </form>
    </PageContainer>
  );
}
