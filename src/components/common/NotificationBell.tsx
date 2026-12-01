import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Bell, CheckCheck, Clock, ExternalLink } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";
import {
  emitUnreadCountSync,
  getNotificationTypeMeta,
  notificationService,
  notificationWsManager,
  resolveNotificationTargetPath,
  subscribeIncomingNotifications,
  subscribeUnreadCountSync,
  type NotificationItem,
} from "@/service/notificationRealtime";

function formatShortTime(iso?: string): string {
  if (!iso) return "";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
  });
}

export function NotificationBell() {
  const { user, token } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentItems, setRecentItems] = useState<NotificationItem[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const isAuthenticated = Boolean(user && token);

  const loadUnread = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      return;
    }
    try {
      const count = await notificationService.getUnreadCount();
      setUnreadCount(Number.isFinite(count) ? count : 0);
    } catch {
      // Bỏ qua nếu endpoint thông báo tạm thời chưa sẵn sàng
    }
  }, [isAuthenticated]);

  const loadRecentNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingList(true);
    try {
      const list = await notificationService.getMyNotifications({
        page: 0,
        size: 8,
      });
      setRecentItems(list);
    } catch {
      // Bỏ qua lỗi tạm thời khi mở dropdown
    } finally {
      setLoadingList(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void loadUnread();
  }, [loadUnread, location.pathname]);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;
    void loadRecentNotifications();
  }, [open, loadRecentNotifications]);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  // Kết nối WebSocket /user/queue/notifications cho TẤT CẢ các role đã đăng nhập
  useEffect(() => {
    if (!isAuthenticated || !token) {
      notificationWsManager.disconnect();
      return;
    }

    notificationWsManager.connect(token);

    const unsubscribeIncoming = subscribeIncomingNotifications((incoming) => {
      if (!incoming.read) {
        setUnreadCount((prev) => prev + 1);
      }
      setRecentItems((prev) => {
        if (incoming.id && prev.some((x) => x.id === incoming.id)) {
          return prev;
        }
        return [incoming, ...prev].slice(0, 8);
      });
      const shortText = incoming.title
        ? `${incoming.title}${incoming.message ? `: ${incoming.message}` : ""}`
        : incoming.message || "Bạn có thông báo mới";
      toast.info(shortText);
    });

    const unsubscribeSync = subscribeUnreadCountSync(({ delta, exact }) => {
      if (typeof exact === "number") {
        setUnreadCount(Math.max(0, exact));
      } else if (typeof delta === "number") {
        setUnreadCount((prev) => Math.max(0, prev + delta));
      }
    });

    return () => {
      unsubscribeIncoming();
      unsubscribeSync();
    };
  }, [isAuthenticated, token, toast]);

  if (!isAuthenticated) return null;

  const handleToggleOpen = () => {
    setOpen((prev) => !prev);
  };

  const handleSelectItem = async (item: NotificationItem) => {
    if (!item.read) {
      try {
        await notificationService.markAsRead(item.id);
        setRecentItems((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)),
        );
        emitUnreadCountSync({ delta: -1 });
      } catch {
        // Vẫn tiếp tục điều hướng
      }
    }

    setOpen(false);
    const targetPath = resolveNotificationTargetPath(item, user?.role);
    if (targetPath) {
      navigate(targetPath);
      return;
    }

    navigate(`/notifications?highlight=${encodeURIComponent(String(item.id))}`);
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await notificationService.markAllAsRead();
      setRecentItems((prev) => prev.map((n) => ({ ...n, read: true })));
      emitUnreadCountSync({ exact: 0 });
      toast.success("Đã đánh dấu tất cả thông báo là đã đọc.");
    } catch (err) {
      toast.error(extractApiError(err, "Thao tác thất bại."));
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div ref={containerRef} style={{ position: "relative" }}>
      <button
        type="button"
        onClick={handleToggleOpen}
        title={
          unreadCount > 0 ? `${unreadCount} thông báo chưa đọc` : "Thông báo"
        }
        aria-label="Thông báo"
        aria-expanded={open}
        style={{
          position: "relative",
          width: 38,
          height: 38,
          borderRadius: "999px",
          border: "1px solid var(--color-border)",
          background: open ? "var(--color-surface-subtle)" : "#ffffff",
          color: "var(--color-text)",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          transition: "background 0.15s ease, border-color 0.15s ease",
        }}
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span
            style={{
              position: "absolute",
              top: -4,
              right: -4,
              minWidth: 18,
              height: 18,
              padding: "0 4px",
              borderRadius: 999,
              background: "#dc2626",
              color: "#ffffff",
              fontSize: "0.68rem",
              fontWeight: 800,
              lineHeight: "18px",
              textAlign: "center",
              boxShadow: "0 0 0 2px #ffffff",
            }}
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Danh sách thông báo nhanh"
          style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            right: 0,
            width: 360,
            maxWidth: "92vw",
            background: "#ffffff",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-lg, 12px)",
            boxShadow: "0 12px 28px rgba(15, 23, 42, 0.14)",
            zIndex: 80,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "0.7rem 0.9rem",
              borderBottom: "1px solid var(--color-border)",
              background: "var(--color-surface-subtle)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
                fontWeight: 700,
                fontSize: "0.9rem",
              }}
            >
              <span>Thông báo</span>
              {unreadCount > 0 && (
                <span className="ui-badge ui-badge-teal">
                  {unreadCount} mới
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ padding: "0.2rem 0.45rem", fontSize: "0.76rem" }}
                disabled={markingAll}
                onClick={() => void handleMarkAllRead()}
              >
                <CheckCheck size={13} /> Đọc hết
              </button>
            )}
          </div>

          <div
            style={{
              maxHeight: 340,
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {loadingList && recentItems.length === 0 ? (
              <div
                style={{
                  padding: "1rem",
                  fontSize: "0.84rem",
                  color: "var(--color-text-muted)",
                  textAlign: "center",
                }}
              >
                Đang tải thông báo...
              </div>
            ) : recentItems.length === 0 ? (
              <div
                style={{
                  padding: "1.5rem 1rem",
                  fontSize: "0.85rem",
                  color: "var(--color-text-muted)",
                  textAlign: "center",
                }}
              >
                Chưa có thông báo nào.
              </div>
            ) : (
              recentItems.map((item) => {
                const meta = getNotificationTypeMeta(item.type);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void handleSelectItem(item)}
                    style={{
                      width: "100%",
                      textAlign: "left",
                      padding: "0.7rem 0.9rem",
                      border: "none",
                      borderBottom: "1px solid var(--color-border)",
                      background: "#ffffff",
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      gap: 3,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "0.5rem",
                      }}
                    >
                      <span
                        className={`ui-badge ${meta.badgeClass}`}
                        style={{ fontSize: "0.68rem" }}
                      >
                        {meta.label}
                      </span>
                      <span
                        style={{
                          fontSize: "0.72rem",
                          color: "var(--color-text-muted)",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 3,
                          flexShrink: 0,
                        }}
                      >
                        <Clock size={11} />
                        {formatShortTime(item.createdAt)}
                      </span>
                    </div>

                    <div
                      style={{
                        fontSize: "0.86rem",
                        fontWeight: item.read ? 600 : 800,
                        color: "var(--color-text)",
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      {!item.read && (
                        <span
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: "999px",
                            background: "var(--color-primary)",
                            flexShrink: 0,
                          }}
                        />
                      )}
                      <span
                        style={{
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {item.title}
                      </span>
                    </div>

                    {item.message && (
                      <div
                        style={{
                          fontSize: "0.78rem",
                          color: "var(--color-text-muted)",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {item.message}
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div
            style={{
              padding: "0.55rem 0.9rem",
              borderTop: "1px solid var(--color-border)",
              background: "var(--color-surface-subtle)",
              textAlign: "center",
            }}
          >
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                fontSize: "0.82rem",
                fontWeight: 700,
                color: "var(--color-primary-dark)",
                textDecoration: "none",
              }}
            >
              Xem tất cả thông báo
              <ExternalLink size={13} />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
