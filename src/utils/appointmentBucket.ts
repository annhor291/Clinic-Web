import type { AppointmentItem } from "@/api/patientService";

export type AppointmentDisplayBucket = "UPCOMING" | "PAST_DUE" | "HISTORY";

// Các trường thời gian của lịch hẹn; danh sách nào thiếu thì để trống
export type AppointmentTimeFields = {
  appointmentDate?: string;
  appointmentTime?: string;
  startTime?: string;
};

export function parseAppointmentDateTime(
  appointment: AppointmentTimeFields,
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
  // BE (Jackson LocalTime) trả "HH:mm" khi giây = 0, "HH:mm:ss" khi có giây.
  // Phần thiếu (undefined → NaN) phải về 0, nếu không sẽ ra Invalid Date và
  // lịch đã qua bị coi là "sắp tới".
  const timeParts = timeStr.split(":").map(Number);
  const part = (v: number | undefined) =>
    v !== undefined && Number.isFinite(v) ? v : 0;
  const hour = part(timeParts[0]);
  const minute = part(timeParts[1]);
  const second = part(timeParts[2]);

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

// Chính sách chốt 2/12 (khớp BE):
// - Bệnh nhân chỉ hủy được trước giờ bắt đầu khám; mọi khoản hoàn là 100%.
// - Lịch CONFIRMED phải đổi trước giờ khám ít nhất 2 giờ (PENDING không giới hạn).
export const RESCHEDULE_MIN_HOURS_BEFORE = 2;

const HOUR_MS = 60 * 60 * 1000;

function msUntilAppointment(
  appointment: AppointmentTimeFields,
  nowMs: number,
): number | null {
  const start = parseAppointmentDateTime(appointment);
  return start ? start.getTime() - nowMs : null;
}

/** Đã đến (hoặc qua) giờ bắt đầu khám → bệnh nhân không hủy / thanh toán trước được nữa. */
export function hasAppointmentStarted(
  appointment: AppointmentTimeFields,
  nowMs: number = Date.now(),
): boolean {
  const ms = msUntilAppointment(appointment, nowMs);
  return ms !== null && ms <= 0;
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

// ---------------------------------------------------------------------------
// Chia nhóm danh sách "Lịch hẹn của tôi" theo tình trạng (hàm thuần túy).
// Trạng thái BE (AppointmentStatus): PENDING, CONFIRMED, COMPLETED, CANCELLED,
// NO_SHOW, EXPIRED.
// ---------------------------------------------------------------------------

export type AppointmentListGroupKey =
  | "UPCOMING"
  | "AWAITING_RESULT"
  | "VISITED"
  | "CANCELLED_EXPIRED";

export const APPOINTMENT_LIST_GROUPS: {
  key: AppointmentListGroupKey;
  title: string;
}[] = [
  { key: "UPCOMING", title: "Sắp tới" },
  { key: "AWAITING_RESULT", title: "Chờ cập nhật kết quả" },
  { key: "VISITED", title: "Đã khám" },
  { key: "CANCELLED_EXPIRED", title: "Đã hủy / Hết hạn" },
];

type GroupableAppointment = Pick<
  AppointmentItem,
  "status" | "appointmentDate" | "appointmentTime" | "startTime"
>;

/**
 * - Sắp tới: PENDING / CONFIRMED, giờ bắt đầu còn ở tương lai (hoặc chưa rõ giờ).
 * - Chờ cập nhật kết quả: CONFIRMED đã qua giờ bắt đầu; PENDING đã qua giờ bắt đầu
 *   (đang chờ BE chuyển sang hết hạn) cũng nằm ở đây.
 * - Đã khám: COMPLETED, NO_SHOW.
 * - Đã hủy / Hết hạn: CANCELLED, EXPIRED và mọi trạng thái khác không nhận ra.
 */
export function classifyAppointmentListGroup(
  appointment: GroupableAppointment,
  nowMs: number = Date.now(),
): AppointmentListGroupKey {
  const status = (appointment.status || "").toUpperCase();

  if (status === "PENDING" || status === "CONFIRMED") {
    return hasAppointmentStarted(appointment, nowMs)
      ? "AWAITING_RESULT"
      : "UPCOMING";
  }
  if (status === "COMPLETED" || status === "NO_SHOW") {
    return "VISITED";
  }
  return "CANCELLED_EXPIRED";
}

function startMsOrNull(appointment: AppointmentTimeFields): number | null {
  const start = parseAppointmentDateTime(appointment);
  return start ? start.getTime() : null;
}

/** Sắp xếp theo giờ khám; lịch không rõ giờ luôn nằm cuối. Không đổi mảng gốc. */
export function sortAppointmentsByStart<T extends AppointmentTimeFields>(
  list: T[],
  direction: "asc" | "desc",
): T[] {
  const sign = direction === "asc" ? 1 : -1;
  return [...list].sort((a, b) => {
    const ta = startMsOrNull(a);
    const tb = startMsOrNull(b);
    if (ta === null && tb === null) return 0;
    if (ta === null) return 1;
    if (tb === null) return -1;
    return (ta - tb) * sign;
  });
}

/** Chia nhóm + sắp xếp: "Sắp tới" tăng dần (gần nhất lên đầu), các nhóm còn lại giảm dần. */
export function groupAppointmentsForList<T extends GroupableAppointment>(
  list: T[],
  nowMs: number = Date.now(),
): Record<AppointmentListGroupKey, T[]> {
  const groups: Record<AppointmentListGroupKey, T[]> = {
    UPCOMING: [],
    AWAITING_RESULT: [],
    VISITED: [],
    CANCELLED_EXPIRED: [],
  };
  for (const item of list) {
    groups[classifyAppointmentListGroup(item, nowMs)].push(item);
  }
  return {
    UPCOMING: sortAppointmentsByStart(groups.UPCOMING, "asc"),
    AWAITING_RESULT: sortAppointmentsByStart(groups.AWAITING_RESULT, "desc"),
    VISITED: sortAppointmentsByStart(groups.VISITED, "desc"),
    CANCELLED_EXPIRED: sortAppointmentsByStart(
      groups.CANCELLED_EXPIRED,
      "desc",
    ),
  };
}

/**
 * Lịch THẬT SỰ sắp tới: đúng nhóm "Sắp tới" của trang "Lịch hẹn của tôi"
 * (PENDING / CONFIRMED, giờ bắt đầu còn ở tương lai hoặc chưa rõ giờ),
 * sắp theo giờ khám gần nhất trước. Dùng cho trang chủ /app.
 */
export function selectUpcomingAppointments<T extends GroupableAppointment>(
  list: T[],
  nowMs: number = Date.now(),
): T[] {
  return groupAppointmentsForList(list, nowMs).UPCOMING;
}

/** Nút "Đặt lại": chỉ lịch CANCELLED / EXPIRED có giờ bắt đầu còn ở tương lai. */
export function canRebookAppointment(
  appointment: GroupableAppointment & Pick<AppointmentItem, "doctorId">,
  nowMs: number = Date.now(),
): boolean {
  const status = (appointment.status || "").toUpperCase();
  if (status !== "CANCELLED" && status !== "EXPIRED") return false;
  if (appointment.doctorId == null || !appointment.appointmentDate) {
    return false;
  }
  const ms = msUntilAppointment(appointment, nowMs);
  return ms !== null && ms > 0;
}
