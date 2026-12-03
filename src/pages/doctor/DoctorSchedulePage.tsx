import { Fragment, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Sun, Sunset, User } from "lucide-react";
import { doctorPortalService } from "@/api/doctorPortalService";
import {
  getCurrentWeekRangeISO,
  type AppointmentItem,
} from "@/api/patientService";
import type { DoctorScheduleItem } from "@/api/staffService";
import { extractApiError } from "@/utils/apiError";
import { getAppointmentStatusLabel } from "@/components/common/StatusBadge";
import { formatDateVN } from "@/utils/formatDate";
import { PageHeader } from "@/components/layout/PageLayout";

function addDaysToISO(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(y, m - 1, d + days);
  const offset = dt.getTimezoneOffset();
  return new Date(dt.getTime() - offset * 60000).toISOString().slice(0, 10);
}

function getTodayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
}

function isMorningTime(startTime?: string): boolean {
  if (!startTime) return true;
  const hour = Number(startTime.split(":")[0]);
  return !Number.isNaN(hour) ? hour < 12 : true;
}

const WEEKDAY_LABELS = [
  "Thứ 2",
  "Thứ 3",
  "Thứ 4",
  "Thứ 5",
  "Thứ 6",
  "Thứ 7",
  "Chủ nhật",
];

function getAppointmentStatusMeta(status?: string): {
  label: string;
  bg: string;
  border: string;
  text: string;
} {
  const st = (status || "").toUpperCase();
  switch (st) {
    case "CONFIRMED":
      return {
        label: "Đã xác nhận",
        bg: "#f0fdfa",
        border: "#5eead4",
        text: "#0f766e",
      };
    case "COMPLETED":
      return {
        label: "Đã khám",
        bg: "#f0fdf4",
        border: "#86efac",
        text: "#15803d",
      };
    case "NO_SHOW":
      return {
        label: "Không đến",
        bg: "#fef2f2",
        border: "#fca5a5",
        text: "#b91c1c",
      };
    default:
      return {
        label: status ? getAppointmentStatusLabel(status) : "Lịch hẹn",
        bg: "#f8fafc",
        border: "#cbd5e1",
        text: "#334155",
      };
  }
}

export function DoctorSchedulePage() {
  const navigate = useNavigate();

  const [weekOffset, setWeekOffset] = useState<number>(0);
  const [schedules, setSchedules] = useState<DoctorScheduleItem[]>([]);
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [hoveredApptId, setHoveredApptId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const weekRange = useMemo(() => {
    const base = new Date();
    base.setDate(base.getDate() + weekOffset * 7);
    return getCurrentWeekRangeISO(base);
  }, [weekOffset]);

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, idx) => {
      const dateISO = addDaysToISO(weekRange.startDate, idx);
      return {
        dateISO,
        dayLabel: WEEKDAY_LABELS[idx],
        shortDate: `${dateISO.slice(8, 10)}/${dateISO.slice(5, 7)}`,
      };
    });
  }, [weekRange.startDate]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg(null);

    Promise.all([
      doctorPortalService.getMySchedules({
        startDate: weekRange.startDate,
        endDate: weekRange.endDate,
      }),
      doctorPortalService
        .getMyAppointments({ size: 300 })
        .catch(() => [] as AppointmentItem[]),
    ])
      .then(([scheduleList, apptList]) => {
        if (!active) return;
        setSchedules(scheduleList);
        // Bác sĩ chỉ xem lịch đã được duyệt và kết quả sau khám; lịch chờ duyệt/hủy/hết hạn là việc của lễ tân
        const DOCTOR_VISIBLE = ["CONFIRMED", "COMPLETED", "NO_SHOW"];
        const inWeek = apptList.filter((a) => {
          const st = (a.status || "").toUpperCase();
          if (!DOCTOR_VISIBLE.includes(st)) return false;
          return (
            a.appointmentDate >= weekRange.startDate &&
            a.appointmentDate <= weekRange.endDate
          );
        });
        setAppointments(inWeek);
      })
      .catch((err) => {
        if (!active) return;
        setSchedules([]);
        setAppointments([]);
        setErrorMsg(
          extractApiError(err, "Không thể tải lịch làm việc của bạn."),
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [weekRange.startDate, weekRange.endDate]);

  const appointmentsByDate = useMemo(() => {
    const map = new Map<string, AppointmentItem[]>();
    for (const a of appointments) {
      const list = map.get(a.appointmentDate) || [];
      list.push(a);
      map.set(a.appointmentDate, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => (a.startTime || "").localeCompare(b.startTime || ""));
    }
    return map;
  }, [appointments]);

  void schedules;

  const todayISO = getTodayISO();

  const renderGridSessionCell = (
    colIndex: number,
    isToday: boolean,
    sessionLabel: "Sáng" | "Chiều",
    sessionAppointments: AppointmentItem[],
    isBottomRow: boolean,
  ) => {
    const hasContent = sessionAppointments.length > 0;
    const borderColor = isToday ? "#0f766e" : "var(--color-border)";
    const borderWidth = isToday ? "2px" : "1px";

    return (
      <div
        style={{
          gridColumn: colIndex + 1,
          gridRow: isBottomRow ? 3 : 2,
          boxSizing: "border-box",
          background: isBottomRow
            ? "rgba(248, 250, 252, 0.7)"
            : "var(--color-surface, #ffffff)",
          borderLeft: `${borderWidth} solid ${borderColor}`,
          borderRight: `${borderWidth} solid ${borderColor}`,
          borderBottom: isBottomRow
            ? `${borderWidth} solid ${borderColor}`
            : "none",
          borderBottomLeftRadius: isBottomRow ? "var(--radius-lg, 12px)" : 0,
          borderBottomRightRadius: isBottomRow ? "var(--radius-lg, 12px)" : 0,
          boxShadow: isBottomRow ? "0 4px 8px rgba(15, 23, 42, 0.04)" : "none",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            width: "100%",
            boxSizing: "border-box",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0.48rem 0.65rem",
            borderRadius: 0,
            background: "#dbeafe",
            borderTop: isBottomRow ? "1px solid #93c5fd" : "none",
            borderBottom: "1px solid #93c5fd",
            fontSize: "0.75rem",
            fontWeight: 800,
            textTransform: "uppercase",
            letterSpacing: "0.03em",
            color: "#0f172a",
            flexShrink: 0,
          }}
        >
          <span
            style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
          >
            {sessionLabel === "Sáng" ? (
              <Sun size={13} color="#0f172a" />
            ) : (
              <Sunset size={13} color="#0f172a" />
            )}
            Buổi {sessionLabel}
          </span>
          {sessionAppointments.length > 0 && (
            <span
              style={{
                fontSize: "0.68rem",
                padding: "1px 6px",
                borderRadius: 999,
                background: "#bfdbfe",
                color: "#0f172a",
              }}
            >
              {sessionAppointments.length} hẹn
            </span>
          )}
        </div>

        <div
          style={{
            flex: 1,
            padding: "0.65rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.45rem",
          }}
        >
          {sessionAppointments.map((appt) => {
            const meta = getAppointmentStatusMeta(appt.status);
            const isHovered = hoveredApptId === appt.id;

            return (
              <button
                key={appt.id}
                type="button"
                onClick={() =>
                  navigate(`/doctor/appointments/${appt.id}`, {
                    state: { appointment: appt },
                  })
                }
                onMouseEnter={() => setHoveredApptId(appt.id)}
                onMouseLeave={() =>
                  setHoveredApptId((prev) => (prev === appt.id ? null : prev))
                }
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  textAlign: "left",
                  padding: "0.55rem 0.6rem",
                  borderRadius: "var(--radius-md)",
                  border: isHovered
                    ? "1.5px solid #0f766e"
                    : `1.5px solid ${meta.border}`,
                  background: meta.bg,
                  color: "var(--color-text)",
                  cursor: "pointer",
                  transform: isHovered ? "translateY(-2px)" : "none",
                  boxShadow: isHovered
                    ? "0 6px 14px rgba(15, 118, 110, 0.18)"
                    : "none",
                  transition:
                    "transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease",
                  display: "flex",
                  flexDirection: "column",
                  gap: 3,
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 4,
                    fontSize: "0.78rem",
                    fontWeight: 800,
                    color: meta.text,
                  }}
                >
                  <span>
                    {appt.startTime?.slice(0, 5)} – {appt.endTime?.slice(0, 5)}
                  </span>
                  {appt.queueNumber != null && <span>#{appt.queueNumber}</span>}
                </div>

                <div
                  style={{
                    fontSize: "0.82rem",
                    fontWeight: 700,
                    color: "var(--color-text)",
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <User size={12} style={{ flexShrink: 0 }} />
                  <span
                    style={{
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {appt.patientName || "Bệnh nhân"}
                  </span>
                </div>

                <div
                  style={{
                    fontSize: "0.7rem",
                    fontWeight: 600,
                    color: meta.text,
                  }}
                >
                  {meta.label}
                </div>
              </button>
            );
          })}

          {!hasContent && (
            <div
              style={{
                flex: 1,
                minHeight: 110,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "0.76rem",
                color: "var(--color-text-muted)",
                opacity: 0.6,
              }}
            >
              Trống
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="page-container" style={{ paddingBottom: "4rem" }}>
      <PageHeader
        eyebrow="Lịch trực chính thức"
        title="Lịch làm việc của tôi"
        description={
          <>
            Tuần từ <strong>{formatDateVN(weekRange.startDate)}</strong> đến{" "}
            <strong>{formatDateVN(weekRange.endDate)}</strong> — bấm vào từng ô
            lịch hẹn để xem chi tiết bệnh nhân
          </>
        }
        actions={
          <>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                flexWrap: "wrap",
              }}
            >
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setWeekOffset((w) => w - 1)}
              >
                <ChevronLeft size={16} /> Tuần trước
              </button>

              <button
                type="button"
                className={`btn btn-sm ${weekOffset === 0 ? "btn-teal" : "btn-outline"}`}
                onClick={() => setWeekOffset(0)}
              >
                Tuần này
              </button>

              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setWeekOffset((w) => w + 1)}
              >
                Tuần sau <ChevronRight size={16} />
              </button>
            </div>
          </>
        }
      />

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

      {loading ? (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(7, minmax(160px, 1fr))",
            gap: "0.75rem",
            overflowX: "auto",
          }}
        >
          {Array.from({ length: 7 }).map((_, idx) => (
            <div key={idx} className="ui-card" style={{ minHeight: 340 }}>
              <div
                className="skeleton-line"
                style={{ width: "60%", height: 22, marginBottom: 12 }}
              />
              <div className="skeleton-line" style={{ height: 220 }} />
            </div>
          ))}
        </div>
      ) : (
        <div
          style={{
            overflowX: "auto",
            paddingBottom: "2.25rem",
            marginBottom: "1rem",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(7, minmax(170px, 1fr))",
              gridTemplateRows: "auto minmax(185px, auto) minmax(185px, auto)",
              columnGap: "0.75rem",
              rowGap: 0,
              minWidth: 1180,
              alignItems: "stretch",
            }}
          >
            {weekDays.map((day, colIndex) => {
              const isToday = day.dateISO === todayISO;
              const dayAppointments = appointmentsByDate.get(day.dateISO) || [];

              const morningAppointments = dayAppointments.filter((a) =>
                isMorningTime(a.startTime),
              );
              const afternoonAppointments = dayAppointments.filter(
                (a) => !isMorningTime(a.startTime),
              );

              const borderColor = isToday ? "#0f766e" : "var(--color-border)";
              const borderWidth = isToday ? "2px" : "1px";

              return (
                <Fragment key={day.dateISO}>
                  <div
                    style={{
                      gridColumn: colIndex + 1,
                      gridRow: 1,
                      boxSizing: "border-box",
                      padding: "0.75rem 0.85rem",
                      borderTopLeftRadius: "var(--radius-lg, 12px)",
                      borderTopRightRadius: "var(--radius-lg, 12px)",
                      borderTop: `${borderWidth} solid ${borderColor}`,
                      borderLeft: `${borderWidth} solid ${borderColor}`,
                      borderRight: `${borderWidth} solid ${borderColor}`,
                      background: isToday ? "#115e59" : "#0f766e",
                      color: "#ffffff",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: "0.78rem",
                          fontWeight: 600,
                          opacity: 0.9,
                        }}
                      >
                        {day.dayLabel}
                      </div>
                      <div
                        style={{
                          fontSize: "1.08rem",
                          fontWeight: 800,
                          lineHeight: 1.2,
                        }}
                      >
                        {day.shortDate}
                      </div>
                    </div>

                    {isToday && (
                      <span
                        style={{
                          fontSize: "0.68rem",
                          fontWeight: 700,
                          padding: "2px 7px",
                          borderRadius: 999,
                          background: "rgba(255, 255, 255, 0.2)",
                          color: "#ffffff",
                        }}
                      >
                        Hôm nay
                      </span>
                    )}
                  </div>

                  {renderGridSessionCell(
                    colIndex,
                    isToday,
                    "Sáng",
                    morningAppointments,
                    false,
                  )}

                  {renderGridSessionCell(
                    colIndex,
                    isToday,
                    "Chiều",
                    afternoonAppointments,
                    true,
                  )}
                </Fragment>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
