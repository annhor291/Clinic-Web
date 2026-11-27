import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CalendarCheck,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Megaphone,
  Sparkles,
} from "lucide-react";
import axiosClient from "@/api/axiosClient";
import { unwrapData } from "@/api/patientService";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";

interface NotificationItem {
  id: number;
  title?: string;
  message: string;
  type?: string;
  appointmentId?: number | null;
  read?: boolean;
  isRead?: boolean;
  createdAt?: string;
}

const NOTIFICATION_TYPE_META: Record<
  string,
  { label: string; badgeClass: string }
> = {
  WELCOME: { label: "Chào mừng", badgeClass: "ui-badge-teal" },
  GENERAL: { label: "Thông báo chung", badgeClass: "ui-badge-info" },
  APPOINTMENT_CONFIRMED: {
    label: "Xác nhận lịch hẹn",
    badgeClass: "ui-badge-teal",
  },
  APPOINTMENT_CANCELLED: {
    label: "Huỷ lịch hẹn",
    badgeClass: "ui-badge-danger",
  },
  APPOINTMENT_REMINDER: {
    label: "Nhắc lịch khám",
    badgeClass: "ui-badge-warning",
  },
  PAYMENT_SUCCESS: {
    label: "Thanh toán",
    badgeClass: "ui-badge-teal",
  },
};

function renderNotificationIcon(type?: string) {
  switch (type?.toUpperCase()) {
    case "WELCOME":
      return <Sparkles size={18} color="var(--color-primary)" />;
    case "GENERAL":
      return <Megaphone size={18} color="var(--color-info)" />;
    case "APPOINTMENT_CONFIRMED":
    case "APPOINTMENT_CANCELLED":
    case "APPOINTMENT_REMINDER":
      return <CalendarCheck size={18} color="var(--color-primary)" />;
    default:
      return <Bell size={18} color="var(--color-text-muted)" />;
  }
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get("/notifications", {
        params: {
          page,
          size: 15,
          unreadOnly: unreadOnly ? true : undefined,
          isRead: unreadOnly ? false : undefined,
        },
      });
      const payload = unwrapData<unknown>(res.data);
      if (Array.isArray(payload)) {
        setItems(payload);
        setTotalPages(1);
      } else if (
        payload &&
        typeof payload === "object" &&
        "content" in payload
      ) {
        const paged = payload as {
          content: NotificationItem[];
          totalPages?: number;
        };
        setItems(paged.content || []);
        setTotalPages(paged.totalPages || 1);
      }
    } catch (err) {
      toast.error(extractApiError(err, "Không thể tải danh sách thông báo."));
    } finally {
      setLoading(false);
    }
  }, [page, unreadOnly, toast]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markAsReadOnly = async (item: NotificationItem) => {
    const alreadyRead = item.read ?? item.isRead;
    if (alreadyRead) return;
    try {
      await axiosClient.put(`/notifications/${item.id}/read`);
      setItems((prev) =>
        prev.map((n) =>
          n.id === item.id ? { ...n, read: true, isRead: true } : n,
        ),
      );
    } catch (err) {
      toast.error(extractApiError(err, "Không thể đánh dấu đã đọc."));
    }
  };

  const handleClickNotification = async (item: NotificationItem) => {
    await markAsReadOnly(item);
    if (item.appointmentId != null) {
      navigate(`/appointments/${item.appointmentId}`);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await axiosClient.put("/notifications/read-all");
      setItems((prev) => prev.map((n) => ({ ...n, read: true, isRead: true })));
      toast.success("Đã đánh dấu tất cả thông báo là đã đọc.");
    } catch (err) {
      toast.error(extractApiError(err, "Thao tác thất bại."));
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="page-container page-narrow">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Trung tâm cập nhật</div>
          <h1 className="page-title">Hộp thông báo</h1>
          <p className="page-subtitle">
            Thông báo nhắc lịch khám, xác nhận thanh toán và thông báo chung từ
            phòng khám
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleMarkAllRead}
          disabled={markingAll || items.length === 0}
        >
          <CheckCheck size={16} />
          {markingAll ? "Đang xử lý..." : "Đọc tất cả"}
        </button>
      </div>

      {/* Filter */}
      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
        <button
          type="button"
          className={`btn btn-sm ${!unreadOnly ? "btn-teal" : "btn-outline"}`}
          onClick={() => {
            setPage(0);
            setUnreadOnly(false);
          }}
        >
          Tất cả thông báo
        </button>
        <button
          type="button"
          className={`btn btn-sm ${unreadOnly ? "btn-teal" : "btn-outline"}`}
          onClick={() => {
            setPage(0);
            setUnreadOnly(true);
          }}
        >
          Chưa đọc
        </button>
      </div>

      {loading ? (
        <div
          style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="ui-card">
              <div
                className="skeleton-line"
                style={{ width: "60%", height: 18 }}
              />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="ui-card state-box">
          <Bell size={34} />
          <h3>Không có thông báo nào</h3>
          <p>
            {unreadOnly
              ? "Bạn đã đọc hết toàn bộ thông báo."
              : "Hộp thông báo của bạn đang trống."}
          </p>
        </div>
      ) : (
        <div
          style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}
        >
          {items.map((item) => {
            const isRead = Boolean(item.read ?? item.isRead);
            const hasLink = item.appointmentId != null;
            const upperType = item.type?.toUpperCase() || "";
            const typeMeta = NOTIFICATION_TYPE_META[upperType];

            return (
              <div
                key={item.id}
                className="ui-card"
                onClick={() => void handleClickNotification(item)}
                style={{
                  borderLeft: isRead
                    ? "1px solid var(--color-border)"
                    : "4px solid var(--color-primary)",
                  background: isRead
                    ? "var(--color-surface)"
                    : "var(--color-surface-subtle)",
                  cursor: !isRead || hasLink ? "pointer" : "default",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: "1rem",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "0.75rem",
                    flex: 1,
                  }}
                >
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      background: "var(--color-surface)",
                      border: "1px solid var(--color-border)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                      marginTop: 2,
                    }}
                  >
                    {renderNotificationIcon(item.type)}
                  </div>

                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        gap: "0.5rem",
                        marginBottom: 4,
                      }}
                    >
                      {typeMeta ? (
                        <span className={`ui-badge ${typeMeta.badgeClass}`}>
                          {typeMeta.label}
                        </span>
                      ) : item.type ? (
                        <span className="ui-badge ui-badge-neutral">
                          {item.type}
                        </span>
                      ) : null}

                      {item.title && (
                        <span style={{ fontWeight: 700, fontSize: "0.96rem" }}>
                          {item.title}
                        </span>
                      )}
                    </div>

                    <div
                      style={{
                        fontSize: "0.9rem",
                        color: "var(--color-text)",
                        whiteSpace: "pre-line",
                      }}
                    >
                      {item.message}
                    </div>

                    {item.createdAt && (
                      <div
                        style={{
                          fontSize: "0.78rem",
                          color: "var(--color-text-muted)",
                          marginTop: 6,
                        }}
                      >
                        {new Date(item.createdAt).toLocaleString("vi-VN")}
                      </div>
                    )}
                  </div>
                </div>

                {!isRead && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    title="Đánh dấu đã đọc"
                    onClick={(e) => {
                      e.stopPropagation();
                      void markAsReadOnly(item);
                    }}
                  >
                    <CheckCircle2 size={16} color="var(--color-primary)" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: "1rem",
          }}
        >
          <span
            style={{ fontSize: "0.85rem", color: "var(--color-text-muted)" }}
          >
            Trang {page + 1} / {totalPages}
          </span>
          <div style={{ display: "flex", gap: "0.4rem" }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={page <= 0}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft size={15} /> Trước
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={page + 1 >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Sau <ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
