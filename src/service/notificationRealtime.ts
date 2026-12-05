import { Client, type IMessage } from "@stomp/stompjs";
import axiosClient from "@/api/axiosClient";
import { unwrapData, unwrapList } from "@/api/patientService";
import { resolveWsUrl } from "@/config/env";

export interface NotificationItem {
  id: number;
  userId?: number;
  appointmentId?: number | null;
  type?: string;
  title: string;
  // BE NotificationResponse trả nội dung trong `content`; FE hiển thị qua `message`
  content?: string;
  message: string;
  read: boolean;
  isRead?: boolean;
  createdAt?: string;
}

export interface NotificationTypeMeta {
  label: string;
  badgeClass: string;
  iconKey:
    | "calendar_check"
    | "calendar_plus"
    | "calendar_x"
    | "file_plus"
    | "file_check"
    | "file_x"
    | "credit_card"
    | "bell";
}

const TYPE_META_MAP: Record<string, NotificationTypeMeta> = {
  // Đăng ký lịch làm việc tuần
  REGISTRATION_SUBMITTED: {
    label: "Đăng ký lịch mới",
    badgeClass: "ui-badge-info",
    iconKey: "calendar_plus",
  },
  REGISTRATION_APPROVED: {
    label: "Duyệt đăng ký lịch",
    badgeClass: "ui-badge-success",
    iconKey: "calendar_check",
  },
  REGISTRATION_REJECTED: {
    label: "Từ chối đăng ký lịch",
    badgeClass: "ui-badge-danger",
    iconKey: "calendar_x",
  },

  // Đơn xin nghỉ phép
  LEAVE_SUBMITTED: {
    label: "Đơn xin nghỉ mới",
    badgeClass: "ui-badge-warning",
    iconKey: "file_plus",
  },
  LEAVE_APPROVED: {
    label: "Duyệt đơn nghỉ",
    badgeClass: "ui-badge-success",
    iconKey: "file_check",
  },
  LEAVE_REJECTED: {
    label: "Từ chối đơn nghỉ",
    badgeClass: "ui-badge-danger",
    iconKey: "file_x",
  },

  // Hồ sơ nghi trùng
  DUPLICATE_PROFILE_ALERT: {
    label: "Hồ sơ nghi trùng",
    badgeClass: "ui-badge-warning",
    iconKey: "bell",
  },

  // Lịch hẹn khám bệnh nhân
  APPOINTMENT_BOOKED: {
    label: "Đã gửi yêu cầu đặt lịch",
    badgeClass: "ui-badge-info",
    iconKey: "calendar_plus",
  },
  APPOINTMENT_CONFIRMED: {
    label: "Lịch hẹn đã được duyệt",
    badgeClass: "ui-badge-success",
    iconKey: "calendar_check",
  },
  APPOINTMENT_CANCELLED: {
    label: "Hủy lịch hẹn",
    badgeClass: "ui-badge-danger",
    iconKey: "calendar_x",
  },
  APPOINTMENT_EXPIRED: {
    label: "Lịch hẹn hết hạn",
    badgeClass: "ui-badge-warning",
    iconKey: "calendar_x",
  },
  APPOINTMENT_RESCHEDULED: {
    label: "Đổi lịch hẹn",
    badgeClass: "ui-badge-warning",
    iconKey: "calendar_plus",
  },
  APPOINTMENT_REMINDER_24H: {
    label: "Nhắc lịch khám (trước 24 giờ)",
    badgeClass: "ui-badge-info",
    iconKey: "bell",
  },
  APPOINTMENT_REMINDER_1H: {
    label: "Nhắc lịch khám (trước 1 giờ)",
    badgeClass: "ui-badge-info",
    iconKey: "bell",
  },
  APPOINTMENT_COMPLETED: {
    label: "Hoàn thành khám",
    badgeClass: "ui-badge-success",
    iconKey: "calendar_check",
  },
  APPOINTMENT_NO_SHOW: {
    label: "Vắng mặt khám",
    badgeClass: "ui-badge-danger",
    iconKey: "calendar_x",
  },

  // Thanh toán
  PAYMENT_SUCCESS: {
    label: "Thanh toán thành công",
    badgeClass: "ui-badge-success",
    iconKey: "credit_card",
  },
  PAYMENT_REFUNDED: {
    label: "Hoàn tiền 100%",
    badgeClass: "ui-badge-info",
    iconKey: "credit_card",
  },
  PAYMENT_REFUND_FAILED: {
    label: "Hoàn tiền chưa thành công",
    badgeClass: "ui-badge-danger",
    iconKey: "credit_card",
  },

  // Tài khoản
  WELCOME: {
    label: "Chào mừng",
    badgeClass: "ui-badge-teal",
    iconKey: "bell",
  },

  // Thông báo chung
  GENERAL: {
    label: "Thông báo chung",
    badgeClass: "ui-badge-info",
    iconKey: "bell",
  },
};

export function getNotificationTypeMeta(type?: string): NotificationTypeMeta {
  const normalized = (type || "").trim().toUpperCase();
  if (normalized && TYPE_META_MAP[normalized]) {
    return TYPE_META_MAP[normalized];
  }
  return {
    label: "Thông báo",
    badgeClass: "ui-badge-teal",
    iconKey: "bell",
  };
}

export function resolveNotificationTargetPath(
  item: NotificationItem,
  role?: string | null,
): string | null {
  const type = (item.type || "").trim().toUpperCase();
  const normalizedRole = (role || "").trim().toUpperCase();

  if (type === "DUPLICATE_PROFILE_ALERT") {
    if (normalizedRole === "ADMIN") {
      return "/admin/patient-links";
    }
    if (normalizedRole === "RECEPTIONIST") {
      return "/staff/patient-links";
    }
  }

  // Duyệt đăng ký ca / đơn nghỉ: CHỈ ADMIN. Lễ tân (nếu vẫn nhận thông báo cũ) => null:
  // thông báo chỉ đánh dấu đã đọc, không dẫn tới trang 403.
  if (type === "REGISTRATION_SUBMITTED") {
    if (normalizedRole === "ADMIN") {
      return "/staff/registrations";
    }
    return null;
  }

  if (type === "LEAVE_SUBMITTED") {
    if (normalizedRole === "ADMIN") {
      return "/staff/leave-requests";
    }
    return null;
  }

  if (type === "REGISTRATION_APPROVED" || type === "REGISTRATION_REJECTED") {
    if (normalizedRole === "DOCTOR") {
      return "/doctor/registrations";
    }
    if (normalizedRole === "ADMIN") {
      return "/staff/registrations";
    }
    return null;
  }

  if (type === "LEAVE_APPROVED" || type === "LEAVE_REJECTED") {
    if (normalizedRole === "DOCTOR") {
      return "/doctor/leave";
    }
    if (normalizedRole === "ADMIN") {
      return "/staff/leave-requests";
    }
    return null;
  }

  if (item.appointmentId != null) {
    if (normalizedRole === "DOCTOR") {
      return `/doctor/appointments/${item.appointmentId}`;
    }
    if (normalizedRole === "RECEPTIONIST" || normalizedRole === "ADMIN") {
      return "/staff/appointments";
    }
    if (normalizedRole === "PATIENT") {
      return `/appointments/${item.appointmentId}`;
    }
  }

  return null;
}

function normalizeNotification(raw: NotificationItem): NotificationItem {
  return {
    ...raw,
    message: raw.message ?? raw.content ?? "",
    read: Boolean(raw.read ?? raw.isRead),
  };
}

export const notificationService = {
  async getMyNotifications(params?: {
    unreadOnly?: boolean;
    page?: number;
    size?: number;
  }): Promise<NotificationItem[]> {
    const res = await axiosClient.get("/notifications", {
      params: {
        page: params?.page ?? 0,
        size: params?.size ?? 50,
        ...(params?.unreadOnly ? { unreadOnly: true } : {}),
      },
    });
    return unwrapList<NotificationItem>(res.data).map(normalizeNotification);
  },

  // Phân trang thật từ BE (GET /notifications?page&size trả PagedModel:
  // { content, page: { totalElements, ... } }), mới nhất trước.
  async getMyNotificationsPage(params: {
    unreadOnly?: boolean;
    page: number;
    size: number;
  }): Promise<{ items: NotificationItem[]; totalElements: number | null }> {
    const res = await axiosClient.get("/notifications", {
      params: {
        page: params.page,
        size: params.size,
        ...(params.unreadOnly ? { unreadOnly: true } : {}),
      },
    });
    const data = unwrapData<{
      page?: { totalElements?: number };
      totalElements?: number;
    } | null>(res.data);
    const total = data?.page?.totalElements ?? data?.totalElements;
    return {
      items: unwrapList<NotificationItem>(res.data).map(normalizeNotification),
      totalElements: typeof total === "number" ? total : null,
    };
  },

  async getUnreadCount(): Promise<number> {
    const res = await axiosClient.get("/notifications/unread-count");
    const data = unwrapData<number | { count?: number; unreadCount?: number }>(
      res.data,
    );
    if (typeof data === "number") return data;
    return Number(data?.unreadCount ?? data?.count ?? 0);
  },

  async markAsRead(id: number): Promise<void> {
    await axiosClient.put(`/notifications/${id}/read`);
  },

  async markAllAsRead(): Promise<void> {
    await axiosClient.put("/notifications/read-all");
  },
};

type NotificationListener = (notification: NotificationItem) => void;
type UnreadSyncListener = (payload: { delta?: number; exact?: number }) => void;

const notificationListeners = new Set<NotificationListener>();
const unreadSyncListeners = new Set<UnreadSyncListener>();

export function subscribeIncomingNotifications(
  listener: NotificationListener,
): () => void {
  notificationListeners.add(listener);
  return () => {
    notificationListeners.delete(listener);
  };
}

export function subscribeUnreadCountSync(
  listener: UnreadSyncListener,
): () => void {
  unreadSyncListeners.add(listener);
  return () => {
    unreadSyncListeners.delete(listener);
  };
}

export function emitUnreadCountSync(payload: {
  delta?: number;
  exact?: number;
}) {
  unreadSyncListeners.forEach((fn) => fn(payload));
}

class NotificationWebSocketManager {
  private client: Client | null = null;
  private activeToken: string | null = null;

  connect(accessToken: string | null) {
    if (!accessToken) {
      this.disconnect();
      return;
    }

    if (this.client && this.activeToken === accessToken) {
      if (!this.client.active) {
        this.client.activate();
      }
      return;
    }

    this.disconnect();
    this.activeToken = accessToken;

    const brokerURL = resolveWsUrl();

    const stompClient = new Client({
      brokerURL,
      connectHeaders: {
        Authorization: `Bearer ${accessToken}`,
      },
      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: () => {
        stompClient.subscribe("/user/queue/notifications", (msg: IMessage) => {
          try {
            const parsed = JSON.parse(msg.body) as NotificationItem;
            if (!parsed || typeof parsed !== "object") return;
            const normalized = normalizeNotification({
              ...parsed,
              createdAt: parsed.createdAt || new Date().toISOString(),
            });
            notificationListeners.forEach((fn) => fn(normalized));
          } catch {
            // Bỏ qua payload không hợp lệ
          }
        });
      },
    });

    this.client = stompClient;
    stompClient.activate();
  }

  disconnect() {
    if (this.client) {
      try {
        this.client.deactivate();
      } catch {
        // Ignore deactivate error
      }
      this.client = null;
    }
    this.activeToken = null;
  }
}

export const notificationWsManager = new NotificationWebSocketManager();
