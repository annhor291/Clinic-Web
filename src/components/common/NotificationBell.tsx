import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bell } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/common/useToast";
import {
  notificationService,
  notificationWsManager,
  subscribeIncomingNotifications,
  subscribeUnreadCountSync,
} from "@/service/notificationRealtime";

export function NotificationBell() {
  const { user, token } = useAuth();
  const location = useLocation();
  const toast = useToast();
  const [unreadCount, setUnreadCount] = useState(0);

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

  useEffect(() => {
    void loadUnread();
  }, [loadUnread, location.pathname]);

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

  return (
    <Link
      to="/notifications"
      className="notif-bell-btn"
      title={
        unreadCount > 0 ? `${unreadCount} thông báo chưa đọc` : "Thông báo"
      }
      aria-label="Thông báo"
    >
      <Bell size={20} />
      {unreadCount > 0 && (
        <span className="notif-bell-badge">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </Link>
  );
}
