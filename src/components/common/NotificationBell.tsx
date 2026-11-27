import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Client } from "@stomp/stompjs";
import { Bell } from "lucide-react";
import axiosClient from "@/api/axiosClient";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "./useToast";

const REALTIME_TYPE_PREFIX: Record<string, string> = {
  WELCOME: "Chào mừng: ",
  GENERAL: "Thông báo chung: ",
};

export function NotificationBell() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const { info } = useToast();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!token) return;
    let active = true;
    axiosClient
      .get("/notifications/unread-count")
      .then((res) => {
        if (!active) return;
        const count =
          typeof res.data === "number" ? res.data : (res.data?.data ?? 0);
        setUnreadCount(Number(count) || 0);
      })
      .catch(() => {
        // Bỏ qua lỗi âm thầm
      });
    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    if (!token) return;

    const baseUrl = (import.meta.env.VITE_API_BASE_URL || "").replace(
      /\/api\/?$/,
      "",
    );
    const wsUrl = baseUrl.replace(/^http/, "ws") + "/ws";

    const client = new Client({
      brokerURL: wsUrl,
      connectHeaders: {
        Authorization: `Bearer ${token}`,
      },
      reconnectDelay: 5000,
      onConnect: () => {
        client.subscribe("/user/queue/notifications", (msg) => {
          setUnreadCount((prev) => prev + 1);
          try {
            const payload = JSON.parse(msg.body) as {
              type?: string;
              title?: string;
              message?: string;
            };
            const prefix = payload?.type
              ? REALTIME_TYPE_PREFIX[payload.type.toUpperCase()] || ""
              : "";
            const text = payload?.title || payload?.message;
            if (text) {
              info(`${prefix}${text}`);
            } else {
              info("Bạn có thông báo mới");
            }
          } catch {
            info("Bạn có thông báo mới");
          }
        });
      },
    });

    client.activate();
    return () => {
      client.deactivate();
    };
  }, [token, info]);

  return (
    <button
      type="button"
      className="bell-btn"
      onClick={() => navigate("/notifications")}
      title="Hộp thông báo"
      aria-label="Hộp thông báo"
    >
      <Bell size={20} />
      {unreadCount > 0 && (
        <span className="bell-badge">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </button>
  );
}
