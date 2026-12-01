import { AlertTriangle, Calendar, Clock } from "lucide-react";
import type { AppointmentItem } from "@/api/patientService";
import { formatDoctorName } from "@/utils/doctorName";
import { formatDateVN } from "@/utils/formatDate";

export const BOOKING_BUFFER_MINUTES = 15;

export type ConflictKind = "OVERLAP" | "TOO_CLOSE";

export interface EvaluatedDayAppointment {
  appointment: AppointmentItem;
  conflictKind: ConflictKind | null;
  gapMinutes: number | null;
  detailText: string | null;
}

function parseTimeToMinutes(timeStr?: string): number | null {
  if (!timeStr) return null;
  const parts = timeStr.split(":").map(Number);
  if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) {
    return null;
  }
  return parts[0] * 60 + parts[1];
}

export function evaluateAppointmentsConflict(
  appointments: AppointmentItem[],
  selectedStartTime?: string,
  selectedEndTime?: string,
): EvaluatedDayAppointment[] {
  const newStart = parseTimeToMinutes(selectedStartTime);
  const newEnd = parseTimeToMinutes(selectedEndTime);

  const sorted = [...appointments].sort((a, b) =>
    (a.startTime || "").localeCompare(b.startTime || ""),
  );

  return sorted.map((appt) => {
    if (newStart === null || newEnd === null) {
      return {
        appointment: appt,
        conflictKind: null,
        gapMinutes: null,
        detailText: null,
      };
    }

    const oldStart = parseTimeToMinutes(appt.startTime);
    const oldEnd = parseTimeToMinutes(appt.endTime);

    if (oldStart === null || oldEnd === null) {
      return {
        appointment: appt,
        conflictKind: null,
        gapMinutes: null,
        detailText: null,
      };
    }

    // Trùng: giờ mới bắt đầu trước giờ kết thúc cũ và giờ mới kết thúc sau giờ bắt đầu cũ
    if (newStart < oldEnd && newEnd > oldStart) {
      return {
        appointment: appt,
        conflictKind: "OVERLAP",
        gapMinutes: 0,
        detailText: "Trùng với khung giờ bạn chọn",
      };
    }

    // Không trùng: tính khoảng cách phút giữa hai lịch
    const gapMinutes =
      newEnd <= oldStart ? oldStart - newEnd : newStart - oldEnd;

    if (gapMinutes < BOOKING_BUFFER_MINUTES) {
      return {
        appointment: appt,
        conflictKind: "TOO_CLOSE",
        gapMinutes,
        detailText: `Cách khung giờ bạn chọn ${gapMinutes} phút, cần tối thiểu ${BOOKING_BUFFER_MINUTES} phút`,
      };
    }

    return {
      appointment: appt,
      conflictKind: null,
      gapMinutes,
      detailText: null,
    };
  });
}

export function buildConflictWarningSentence(
  firstConflict: EvaluatedDayAppointment,
  selectedStartTime: string,
  selectedEndTime: string,
  profileName: string,
): string {
  const appt = firstConflict.appointment;
  const newRange = `${selectedStartTime.slice(0, 5)}–${selectedEndTime.slice(0, 5)}`;
  const oldRange = `${(appt.startTime || "").slice(0, 5)}–${(appt.endTime || "").slice(0, 5)}`;
  const doctorName = (appt.doctorName || "Bác sĩ").replace(/^BS\.\s*/i, "");
  const specialty = appt.specialtyName || "Chuyên khoa";
  const bookingCode = appt.bookingCode || `#${appt.id}`;
  const relationLabel =
    firstConflict.conflictKind === "OVERLAP" ? "trùng với" : "sát với";

  return `Khung giờ ${newRange} ${relationLabel} lịch hẹn ${oldRange} (${formatDoctorName(doctorName)}, ${specialty}, mã ${bookingCode}) của hồ sơ ${profileName}`;
}

interface DayAppointmentsPanelProps {
  appointmentDate: string;
  evaluatedAppointments: EvaluatedDayAppointment[];
}

export function DayAppointmentsPanel({
  appointmentDate,
  evaluatedAppointments,
}: DayAppointmentsPanelProps) {
  if (evaluatedAppointments.length === 0) return null;

  return (
    <div
      className="ui-card"
      style={{
        marginBottom: "1.25rem",
        border: "1px solid var(--color-border)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          marginBottom: "0.75rem",
        }}
      >
        <Calendar size={17} color="var(--color-primary)" />
        <h3 style={{ margin: 0, fontSize: "1rem" }}>
          Lịch hẹn khác của hồ sơ này trong ngày {formatDateVN(appointmentDate)}
        </h3>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
        {evaluatedAppointments.map(
          ({ appointment, conflictKind, detailText }) => {
            const isViolated = conflictKind !== null;
            const doctorDisplay = formatDoctorName(
              appointment.doctorName,
              "Bác sĩ chuyên khoa",
            );

            return (
              <div
                key={appointment.id}
                style={{
                  padding: "0.75rem 0.95rem",
                  borderRadius: "var(--radius-md)",
                  border: isViolated
                    ? "1px solid #fca5a5"
                    : "1px solid var(--color-border)",
                  background: isViolated
                    ? "#fef2f2"
                    : "var(--color-surface-subtle)",
                  color: isViolated ? "#991b1b" : "var(--color-text)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.5rem",
                    fontSize: "0.9rem",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      gap: "0.5rem",
                    }}
                  >
                    <span style={{ fontWeight: 700 }}>
                      <Clock
                        size={13}
                        style={{ verticalAlign: "-2px", marginRight: 4 }}
                      />
                      {appointment.startTime?.slice(0, 5)}–
                      {appointment.endTime?.slice(0, 5)}
                    </span>
                    <span>•</span>
                    <span style={{ fontWeight: 600 }}>{doctorDisplay}</span>
                    {appointment.specialtyName && (
                      <>
                        <span>•</span>
                        <span>{appointment.specialtyName}</span>
                      </>
                    )}
                  </div>

                  <span
                    style={{
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      opacity: 0.9,
                    }}
                  >
                    Mã: {appointment.bookingCode || `#${appointment.id}`}
                  </span>
                </div>

                {detailText && (
                  <div
                    style={{
                      marginTop: 5,
                      fontSize: "0.83rem",
                      fontWeight: 700,
                      color: "#b91c1c",
                    }}
                  >
                    {detailText}
                  </div>
                )}
              </div>
            );
          },
        )}
      </div>
    </div>
  );
}

interface ConflictWarningBannerProps {
  warningText: string;
  onChangeSlot?: () => void;
}

export function ConflictWarningBanner({
  warningText,
  onChangeSlot,
}: ConflictWarningBannerProps) {
  return (
    <div
      className="alert-banner alert-warning"
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "0.75rem",
        marginTop: "1rem",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: "0.55rem",
          flex: 1,
          minWidth: 240,
        }}
      >
        <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <span style={{ lineHeight: 1.5 }}>{warningText}</span>
      </div>

      {onChangeSlot && (
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={onChangeSlot}
        >
          Chọn khung giờ khác
        </button>
      )}
    </div>
  );
}
