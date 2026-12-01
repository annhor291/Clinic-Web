import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Bell,
  BellOff,
  CalendarCheck,
  CalendarPlus,
  CalendarX,
  CheckCheck,
  ChevronRight,
  Clock,
  CreditCard,
  FileCheck,
  FilePlus,
  FileX,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";
import {
  emitUnreadCountSync,
  getNotificationTypeMeta,
  notificationService,
  resolveNotificationTargetPath,
  subscribeIncomingNotifications,
  type NotificationItem,
  type NotificationTypeMeta,
} from "@/service/notificationRealtime";

function formatDateTime(iso?: string): string {
  if (!iso) return "";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function renderNotificationIcon(iconKey: NotificationTypeMeta["iconKey"]) {
  switch (iconKey) {
    case "calendar_plus":
      return <CalendarPlus size={18} />;
    case "calendar_check":
      return <CalendarCheck size={18} />;
    case "calendar_x":
      return <CalendarX size={18} />;
    case "file_plus":
      return <FilePlus size={18} />;
    case "file_check":
      return <FileCheck size={18} />;
    case "file_x":
      return <FileX size={18} />;
    case "credit_card":
      return <CreditCard size={18} />;
    case "bell":
    default:
      return <Bell size={18} />;
  }
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const toast = useToast();

  const highlightedId = searchParams.get("highlight");
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [filterUnread, setFilterUnread] = useState(false);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await notificationService.getMyNotifications({
        unreadOnly: filterUnread,
        size: 50,
      });
      setNotifications(list);
    } catch (err) {
      setErrorMsg(extractApiError(err, "Không thể tải danh sách thông báo."));
    } finally {
      setLoading(false);
    }
  }, [filterUnread]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (loading || !highlightedId) return;
    const targetEl = itemRefs.current[highlightedId];
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [loading, highlightedId, notifications]);

  useEffect(() => {
    return subscribeIncomingNotifications((incoming) => {
      setNotifications((prev) => {
        if (incoming.id && prev.some((x) => x.id === incoming.id)) {
          return prev;
        }
        return [incoming, ...prev];
      });
    });
  }, []);

  const handleOpenNotification = async (item: NotificationItem) => {
    if (!item.read) {
      try {
        await notificationService.markAsRead(item.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)),
        );
        emitUnreadCountSync({ delta: -1 });
      } catch {
        // Vẫn điều hướng ngay cả khi đánh dấu đọc lỗi mạng tạm thời
      }
    }

    const targetPath = resolveNotificationTargetPath(item, user?.role);
    if (targetPath) {
      navigate(targetPath);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      emitUnreadCountSync({ exact: 0 });
      toast.success("Đã đánh dấu tất cả thông báo là đã đọc.");
    } catch (err) {
      toast.error(extractApiError(err, "Thao tác thất bại."));
    } finally {
      setMarkingAll(false);
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="page-container page-narrow">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Trung tâm cập nhật</div>
          <h1 className="page-title">Thông báo của bạn</h1>
          <p className="page-subtitle">
            Cập nhật trạng thái lịch hẹn, lịch làm việc, đơn nghỉ và thanh toán
            theo thời gian thực
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <button
            type="button"
            className={`btn btn-sm ${filterUnread ? "btn-teal" : "btn-outline"}`}
            onClick={() => setFilterUnread((v) => !v)}
          >
            {filterUnread ? "Đang lọc: Chưa đọc" : "Chỉ xem chưa đọc"}
          </button>

          {unreadCount > 0 && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={markingAll}
              onClick={() => void handleMarkAllRead()}
            >
              <CheckCheck size={16} />
              {markingAll ? "Đang xử lý..." : "Đánh dấu đọc tất cả"}
            </button>
          )}
        </div>
      </div>

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

      {loading ? (
        <div
          style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="ui-card">
              <div
                className="skeleton-line"
                style={{ width: "45%", height: 20, marginBottom: 8 }}
              />
              <div className="skeleton-line" style={{ width: "80%" }} />
            </div>
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="ui-card state-box">
          <BellOff size={36} />
          <h3>
            {filterUnread
              ? "Không có thông báo nào chưa đọc"
              : "Hộp thông báo đang trống"}
          </h3>
          <p>
            Các thông báo mới về lịch khám, lịch trực và đơn từ sẽ tự động hiển
            thị tại đây.
          </p>
        </div>
      ) : (
        <div
          style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}
        >
          {notifications.map((item) => {
            const typeMeta = getNotificationTypeMeta(item.type);
            const targetPath = resolveNotificationTargetPath(item, user?.role);
            const isHighlighted = highlightedId === String(item.id);

            return (
              <div
                key={item.id}
                ref={(el) => {
                  itemRefs.current[String(item.id)] = el;
                }}
                onClick={() => void handleOpenNotification(item)}
                className="ui-card"
                style={{
                  cursor: "pointer",
                  background: "var(--color-surface, #ffffff)",
                  border: isHighlighted
                    ? "2px solid var(--color-primary)"
                    : "1px solid var(--color-border)",
                  transition: "transform 0.15s ease",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "1rem",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "0.75rem",
                      flex: 1,
                      minWidth: 0,
                    }}
                  >
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: "var(--radius-md)",
                        background: "var(--color-surface-subtle)",
                        border: "1px solid var(--color-border)",
                        color: "var(--color-primary-dark)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                        marginTop: 2,
                      }}
                    >
                      {renderNotificationIcon(typeMeta.iconKey)}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          gap: "0.45rem",
                          marginBottom: "0.3rem",
                        }}
                      >
                        <span className={`ui-badge ${typeMeta.badgeClass}`}>
                          {typeMeta.label}
                        </span>
                        {!item.read && (
                          <span className="ui-badge ui-badge-teal">Mới</span>
                        )}
                      </div>

                      <h3
                        style={{
                          fontSize: "0.98rem",
                          fontWeight: item.read ? 600 : 800,
                          marginBottom: "0.25rem",
                        }}
                      >
                        {item.title}
                      </h3>

                      {item.message && (
                        <p
                          style={{
                            fontSize: "0.88rem",
                            color: "var(--color-text-secondary)",
                            marginBottom: "0.35rem",
                          }}
                        >
                          {item.message}
                        </p>
                      )}

                      <div
                        style={{
                          fontSize: "0.78rem",
                          color: "var(--color-text-muted)",
                        }}
                      >
                        <Clock size={12} style={{ verticalAlign: "-1px" }} />{" "}
                        {formatDateTime(item.createdAt)}
                      </div>
                    </div>
                  </div>

                  {targetPath && (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 2,
                        fontSize: "0.82rem",
                        fontWeight: 600,
                        color: "var(--color-primary-dark)",
                        whiteSpace: "nowrap",
                        flexShrink: 0,
                      }}
                    >
                      Xem chi tiết
                      <ChevronRight size={15} />
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
