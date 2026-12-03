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
import { Card, CardBody, CardHeader } from "@/components/common/Card";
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
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";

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
      return <CalendarPlus size={13} style={{ verticalAlign: "-2px" }} />;
    case "calendar_check":
      return <CalendarCheck size={13} style={{ verticalAlign: "-2px" }} />;
    case "calendar_x":
      return <CalendarX size={13} style={{ verticalAlign: "-2px" }} />;
    case "file_plus":
      return <FilePlus size={13} style={{ verticalAlign: "-2px" }} />;
    case "file_check":
      return <FileCheck size={13} style={{ verticalAlign: "-2px" }} />;
    case "file_x":
      return <FileX size={13} style={{ verticalAlign: "-2px" }} />;
    case "credit_card":
      return <CreditCard size={13} style={{ verticalAlign: "-2px" }} />;
    case "bell":
    default:
      return <Bell size={13} style={{ verticalAlign: "-2px" }} />;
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
    <PageContainer size="narrow">
      <PageHeader
        eyebrow="Trung tâm cập nhật"
        title="Thông báo của bạn"
        description="Cập nhật trạng thái lịch hẹn, lịch làm việc, đơn nghỉ và thanh toán theo thời gian thực"
        actions={
          <>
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
          </>
        }
      />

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
        <div className="info-card-list">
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
              >
                <Card
                  tone={item.read ? "default" : "unread"}
                  className={
                    [
                      item.read ? "notice-read" : "",
                      isHighlighted ? "info-card-highlighted" : "",
                    ]
                      .filter(Boolean)
                      .join(" ") || undefined
                  }
                  onClick={() => void handleOpenNotification(item)}
                  ariaLabel={`${item.read ? "" : "Chưa đọc. "}${item.title}`}
                >
                  <CardHeader
                    leading={
                      !item.read ? (
                        <span className="info-card-dot" aria-hidden="true" />
                      ) : undefined
                    }
                    actions={
                      <span style={{ whiteSpace: "nowrap" }}>
                        <Clock size={12} style={{ verticalAlign: "-1px" }} />{" "}
                        {formatDateTime(item.createdAt)}
                      </span>
                    }
                  >
                    <span className={`ui-badge ${typeMeta.badgeClass}`}>
                      {renderNotificationIcon(typeMeta.iconKey)}{" "}
                      {typeMeta.label}
                    </span>
                    {!item.read && (
                      <span className="ui-badge ui-badge-teal">Mới</span>
                    )}
                  </CardHeader>

                  <CardBody>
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
                          marginBottom: targetPath ? "0.5rem" : 0,
                        }}
                      >
                        {item.message}
                      </p>
                    )}

                    {targetPath && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 2,
                          fontSize: "0.82rem",
                          fontWeight: 600,
                          color: "var(--color-primary-dark)",
                        }}
                      >
                        Xem chi tiết
                        <ChevronRight size={15} />
                      </span>
                    )}
                  </CardBody>
                </Card>
              </div>
            );
          })}
        </div>
      )}
    </PageContainer>
  );
}
