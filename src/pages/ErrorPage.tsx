import { useNavigate } from "react-router-dom";
import { AlertOctagon, Home, ShieldX, WifiOff } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getHomeRouteByRole } from "@/utils/apiError";
import { APP_NAME } from "@/config/brand";

interface ErrorPageProps {
  code?: 403 | 404 | 503;
}

export function ErrorPage({ code = 404 }: ErrorPageProps) {
  const navigate = useNavigate();
  const { user, token } = useAuth();

  const homeTarget = token && user ? getHomeRouteByRole(user.role) : "/";

  const config = {
    403: {
      icon: <ShieldX size={42} color="var(--color-danger)" />,
      title: "403 — Không có quyền truy cập",
      description:
        "Tài khoản của bạn không được cấp quyền để xem trang này. Vui lòng quay về trang chính của vai trò hiện tại.",
    },
    404: {
      icon: <AlertOctagon size={42} color="var(--color-warning)" />,
      title: "404 — Không tìm thấy trang",
      description:
        "Đường dẫn bạn truy cập không tồn tại hoặc đã được thay đổi trong hệ thống.",
    },
    503: {
      icon: <WifiOff size={42} color="var(--color-danger)" />,
      title: "Mất kết nối máy chủ",
      description:
        `Không thể kết nối đến hệ thống ${APP_NAME}. Vui lòng kiểm tra đường truyền mạng và thử lại.`,
    },
  }[code];

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1.5rem",
        background: "var(--color-bg)",
      }}
    >
      <div
        className="ui-card"
        style={{
          maxWidth: 460,
          width: "100%",
          textAlign: "center",
          padding: "2.5rem 2rem",
        }}
      >
        <div
          style={{
            width: 76,
            height: 76,
            borderRadius: "50%",
            background: "var(--color-surface-subtle)",
            border: "1px solid var(--color-border)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 1.25rem",
          }}
        >
          {config.icon}
        </div>
        <h2 style={{ fontSize: "1.4rem", marginBottom: "0.5rem" }}>
          {config.title}
        </h2>
        <p style={{ marginBottom: "1.75rem" }}>{config.description}</p>
        <button
          type="button"
          className="btn btn-teal"
          onClick={() => navigate(homeTarget, { replace: true })}
        >
          <Home size={16} /> Quay về trang chủ
        </button>
      </div>
    </div>
  );
}
