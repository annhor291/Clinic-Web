import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays } from "lucide-react";
import {
  patientService,
  type AvailableDaySummary,
  type AvailableDoctorSummary,
  type SpecialtyItem,
} from "@/api/patientService";
import { Card, CardBody, CardHeader } from "@/components/common/Card";
import { formatDoctorName } from "@/utils/doctorName";

// Khung "Lịch trống 7 ngày tới" ở trang chủ bệnh nhân (khi chưa có lịch hẹn sắp tới).
// Chỉ dùng MỘT API tổng hợp: GET /time-slots/available/summary.

const DAYS = 7;
const MAX_PER_DAY = 3;
const WEEKDAY_LABELS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

// YYYY-MM-DD theo giờ ĐỊA PHƯƠNG (không dùng toISOString vì lệch ngày ở UTC+7)
function toLocalISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

type DayColumn = { iso: string; weekday: string; label: string; isToday: boolean };

function buildDays(): DayColumn[] {
  const today = new Date();
  return Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    return {
      iso: toLocalISODate(d),
      weekday: WEEKDAY_LABELS[d.getDay()],
      label: `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`,
      isToday: i === 0,
    };
  });
}

type Status = "loading" | "ready" | "error";

export function WeekAvailabilityGrid({
  specialties,
  doctorTitles,
  renderError,
}: {
  /** Danh sách chuyên khoa trang chủ đã tải (cho bộ lọc) */
  specialties: SpecialtyItem[];
  /** doctorId -> danh hiệu, dùng khi API chưa trả doctorTitle */
  doctorTitles: Record<number, string | undefined>;
  /** Nội dung khi lỗi (trạng thái rỗng cũ + nút Thử lại) */
  renderError: (retry: () => void) => ReactNode;
}) {
  const [specialtyId, setSpecialtyId] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [status, setStatus] = useState<Status>("loading");
  const [summary, setSummary] = useState<AvailableDaySummary[]>([]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  // Ngày tính tại thời điểm tải (đổi chuyên khoa / thử lại thì tính lại)
  const [days, setDays] = useState<DayColumn[]>(buildDays);

  useEffect(() => {
    let active = true;
    const nextDays = buildDays();
    setDays(nextDays);
    setStatus("loading");
    setExpanded({});
    patientService
      .getAvailableSummary(
        nextDays[0].iso,
        nextDays[DAYS - 1].iso,
        specialtyId ? Number(specialtyId) : undefined,
      )
      .then((data) => {
        if (!active) return;
        setSummary(data);
        setStatus("ready");
      })
      .catch(() => {
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, [specialtyId, reloadKey]);

  const doctorsByDate = useMemo(() => {
    const map: Record<string, AvailableDoctorSummary[]> = {};
    for (const day of summary) {
      if (day?.date) map[day.date] = Array.isArray(day.doctors) ? day.doctors : [];
    }
    return map;
  }, [summary]);

  if (status === "error") {
    return <>{renderError(() => setReloadKey((k) => k + 1))}</>;
  }

  const hasAny =
    status === "ready" && days.some((d) => (doctorsByDate[d.iso] ?? []).length > 0);
  const selectedSpecialty = specialties.find((s) => String(s.id) === specialtyId);

  return (
    <Card className="week-avail">
      <CardHeader
        title="Lịch trống 7 ngày tới"
        leading={<CalendarDays size={17} aria-hidden="true" />}
      />
      <CardBody>
        <div className="week-avail-toolbar">
          <p className="week-avail-sub">
            Bạn chưa có lịch hẹn sắp tới. Chọn bác sĩ còn lịch trống để đặt lịch
            nhanh.
          </p>
          <div className="week-avail-actions">
            <label className="sr-only" htmlFor="week-avail-specialty">
              Lọc theo chuyên khoa
            </label>
            <select
              id="week-avail-specialty"
              className="form-input week-avail-select"
              value={specialtyId}
              onChange={(e) => setSpecialtyId(e.target.value)}
            >
              <option value="">Tất cả chuyên khoa</option>
              {specialties.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {s.name}
                </option>
              ))}
            </select>
            <Link to="/doctors" className="btn btn-outline btn-sm">
              Xem tất cả bác sĩ <ArrowRight size={15} />
            </Link>
          </div>
        </div>

        {status === "ready" && !hasAny ? (
          <div className="week-avail-empty">
            <p>
              {selectedSpecialty
                ? `Chuyên khoa ${selectedSpecialty.name} chưa có bác sĩ còn lịch trống trong 7 ngày tới.`
                : "Chưa có bác sĩ nào còn lịch trống trong 7 ngày tới."}
            </p>
            <Link to="/doctors" className="btn btn-accent btn-sm">
              Tìm bác sĩ &amp; đặt lịch
            </Link>
          </div>
        ) : (
          <div className="week-grid-scroll">
            <div className="week-grid" aria-busy={status === "loading"}>
              {days.map((day) => {
                const doctors = doctorsByDate[day.iso] ?? [];
                const isOpen = expanded[day.iso];
                const visible = isOpen ? doctors : doctors.slice(0, MAX_PER_DAY);
                const hidden = doctors.length - MAX_PER_DAY;
                return (
                  <section
                    key={day.iso}
                    className={`week-col${day.isToday ? " is-today" : ""}`}
                    aria-label={`${day.weekday} ${day.label}${day.isToday ? " (hôm nay)" : ""}`}
                  >
                    <header className="week-col-head">
                      <span className="week-col-weekday">
                        {day.isToday ? "Hôm nay" : day.weekday}
                      </span>
                      <span className="week-col-date">{day.label}</span>
                    </header>
                    <div className="week-col-body">
                      {status === "loading" ? (
                        <>
                          <div className="skeleton-line" style={{ height: 54 }} />
                          <div className="skeleton-line" style={{ height: 54 }} />
                        </>
                      ) : doctors.length === 0 ? (
                        <div className="week-col-empty">Chưa có lịch trống</div>
                      ) : (
                        <>
                          {visible.map((doc) => {
                            const name = formatDoctorName(
                              doc.doctorName,
                              doc.doctorTitle ?? doctorTitles[doc.doctorId],
                            );
                            const meta = `${doc.availableCount} khung trống${
                              doc.firstAvailableTime
                                ? ` · từ ${doc.firstAvailableTime.slice(0, 5)}`
                                : ""
                            }`;
                            return (
                              <Link
                                key={doc.doctorId}
                                to={`/doctors/${doc.doctorId}?date=${day.iso}`}
                                className="week-doc"
                                aria-label={`Đặt lịch với ${name}${
                                  doc.specialtyName ? `, ${doc.specialtyName}` : ""
                                }, ngày ${day.label}, ${meta}`}
                              >
                                <span className="week-doc-name">{name}</span>
                                {doc.specialtyName && (
                                  <span className="week-doc-spec">
                                    {doc.specialtyName}
                                  </span>
                                )}
                                <span className="week-doc-meta">{meta}</span>
                              </Link>
                            );
                          })}
                          {hidden > 0 && (
                            <button
                              type="button"
                              className="week-more-btn"
                              aria-expanded={Boolean(isOpen)}
                              onClick={() =>
                                setExpanded((prev) => ({
                                  ...prev,
                                  [day.iso]: !prev[day.iso],
                                }))
                              }
                            >
                              {isOpen ? "Thu gọn" : `+${hidden} bác sĩ khác`}
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
