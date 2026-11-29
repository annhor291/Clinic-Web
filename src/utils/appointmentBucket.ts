import type { AppointmentItem } from "@/api/patientService";

export type AppointmentDisplayBucket = "UPCOMING" | "PAST_DUE" | "HISTORY";

export function parseAppointmentDateTime(
  appointment: Pick<
    AppointmentItem,
    "appointmentDate" | "appointmentTime" | "startTime"
  >,
): Date | null {
  if (appointment.appointmentTime) {
    const parsed = new Date(appointment.appointmentTime);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  if (!appointment.appointmentDate) return null;
  const dateParts = appointment.appointmentDate.split("-").map(Number);
  if (dateParts.length !== 3 || dateParts.some(Number.isNaN)) return null;

  const [year, month, day] = dateParts;
  const timeStr = appointment.startTime || "00:00";
  const timeParts = timeStr.split(":").map(Number);
  const hour = !Number.isNaN(timeParts[0]) ? timeParts[0] : 0;
  const minute = !Number.isNaN(timeParts[1]) ? timeParts[1] : 0;
  const second = !Number.isNaN(timeParts[2]) ? timeParts[2] : 0;

  return new Date(year, month - 1, day, hour, minute, second);
}

export function classifyAppointmentBucket(
  appointment: Pick<
    AppointmentItem,
    "status" | "appointmentDate" | "appointmentTime" | "startTime"
  >,
  nowMs: number = Date.now(),
): AppointmentDisplayBucket {
  const status = (appointment.status || "").toUpperCase();

  if (
    status === "COMPLETED" ||
    status === "CANCELLED" ||
    status === "EXPIRED" ||
    status === "NO_SHOW"
  ) {
    return "HISTORY";
  }

  if (status === "PENDING" || status === "CONFIRMED") {
    const apptDateTime = parseAppointmentDateTime(appointment);
    if (apptDateTime && apptDateTime.getTime() < nowMs) {
      return "PAST_DUE";
    }
    return "UPCOMING";
  }

  return "UPCOMING";
}

export function isTodayLocalISO(dateStr?: string): boolean {
  if (!dateStr) return false;
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const todayISO = new Date(now.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
  return dateStr === todayISO;
}
