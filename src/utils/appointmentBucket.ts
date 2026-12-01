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

// Quy tắc đã chốt (khớp booking.cancel-window-hours / reschedule-window-hours của BE):
// - Hủy trong 2 giờ cuối trước giờ khám chỉ được hoàn một phần tiền.
// - Lịch CONFIRMED phải đổi trước giờ khám ít nhất 2 giờ (PENDING không giới hạn).
export const CANCEL_PARTIAL_REFUND_WINDOW_HOURS = 2;
export const RESCHEDULE_MIN_HOURS_BEFORE = 2;

const HOUR_MS = 60 * 60 * 1000;

function msUntilAppointment(
  appointment: Pick<
    AppointmentItem,
    "appointmentDate" | "appointmentTime" | "startTime"
  >,
  nowMs: number,
): number | null {
  const start = parseAppointmentDateTime(appointment);
  return start ? start.getTime() - nowMs : null;
}

/** Còn chưa tới giờ khám nhưng đã vào 2 giờ cuối → hủy chỉ hoàn một phần. */
export function isWithinPartialRefundWindow(
  appointment: Pick<
    AppointmentItem,
    "appointmentDate" | "appointmentTime" | "startTime"
  >,
  nowMs: number = Date.now(),
): boolean {
  const ms = msUntilAppointment(appointment, nowMs);
  return (
    ms !== null && ms > 0 && ms <= CANCEL_PARTIAL_REFUND_WINDOW_HOURS * HOUR_MS
  );
}

/**
 * Khớp BE (AppointmentServiceImpl.reschedule): chỉ lịch CONFIRMED mới phải đổi
 * trước giờ khám ít nhất 2 giờ; lịch PENDING không bị giới hạn thời gian.
 */
export function canRescheduleByTime(
  appointment: Pick<
    AppointmentItem,
    "status" | "appointmentDate" | "appointmentTime" | "startTime"
  >,
  nowMs: number = Date.now(),
): boolean {
  if ((appointment.status || "").toUpperCase() !== "CONFIRMED") return true;
  const ms = msUntilAppointment(appointment, nowMs);
  return ms === null || ms >= RESCHEDULE_MIN_HOURS_BEFORE * HOUR_MS;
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
