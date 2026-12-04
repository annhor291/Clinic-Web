import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { authService } from "@/api/authService";
import { extractApiError } from "@/utils/apiError";
import { APP_NAME } from "@/config/brand";
import { Logo } from "@/components/common/Logo";

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token")?.trim() || "";

  const [status, setStatus] = useState<"loading" | "success" | "error">(
    token ? "loading" : "error",
  );
  const [message, setMessage] = useState<string>(
    token ? "" : "Liên kết xác minh không hợp lệ hoặc thiếu mã token.",
  );

  // Chặn React StrictMode gọi POST /auth/verify-email hai lần cho cùng 1 token
  const verifiedTokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (!token) return;
    if (verifiedTokenRef.current === token) return;
    verifiedTokenRef.current = token;

    authService
      .verifyEmail(token)
      .then((res) => {
        setStatus("success");
        setMessage(
          res?.message ||
            "Email của bạn đã được xác minh. Bạn có thể đăng nhập ngay bây giờ.",
        );
      })
      .catch((err) => {
        setStatus("error");
        setMessage(
          extractApiError(
            err,
            "Liên kết xác minh không hợp lệ hoặc đã hết hạn.",
          ),
        );
      });
  }, [token]);

  return (
    <div className="auth-split">
      <div className="auth-hero">
        <Link
          to="/"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.6rem",
            color: "#fff",
            textDecoration: "none",
            fontWeight: 800,
            fontSize: "1.25rem",
          }}
        >
          <Logo variant="dark" height={42} />
        </Link>

        <div style={{ maxWidth: 440 }}>
          <h1
            style={{
              fontSize: "2.1rem",
              lineHeight: 1.25,
              marginBottom: "1rem",
            }}
          >
            Xác minh địa chỉ email
          </h1>
          <p style={{ fontSize: "1rem" }}>
            Hoàn tất bước kích hoạt tài khoản để đặt lịch khám và quản lý hồ sơ
            sức khoẻ trực tuyến.
          </p>
        </div>

        <div style={{ fontSize: "0.85rem", opacity: 0.8 }}>
          © 2026 {APP_NAME}
        </div>
      </div>

      <div className="auth-form-pane">
        <div className="auth-card" style={{ textAlign: "center" }}>
          {status === "loading" && (
            <div style={{ padding: "1.5rem 0" }}>
              <div className="spinner" style={{ margin: "0 auto 1rem" }} />
              <h2 style={{ fontSize: "1.35rem", marginBottom: "0.35rem" }}>
                Đang xác minh email...
              </h2>
              <p style={{ margin: 0, fontSize: "0.9rem" }}>
                Vui lòng chờ trong giây lát.
              </p>
            </div>
          )}

          {status === "success" && (
            <div style={{ padding: "0.5rem 0" }}>
              <div
                style={{
                  width: 62,
                  height: 62,
                  borderRadius: "50%",
                  background: "var(--color-success-light, #dcfce7)",
                  color: "var(--color-success, #16a34a)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 1rem",
                }}
              >
                <CheckCircle2 size={34} />
              </div>

              <h2 style={{ fontSize: "1.45rem", marginBottom: "0.5rem" }}>
                Xác minh thành công
              </h2>
              <p
                style={{
                  fontSize: "0.94rem",
                  color: "var(--color-text)",
                  marginBottom: "1.5rem",
                }}
              >
                {message}
              </p>

              <Link to="/login" className="btn btn-teal btn-block">
                Đăng nhập <ArrowRight size={16} />
              </Link>
            </div>
          )}

          {status === "error" && (
            <div style={{ padding: "0.5rem 0" }}>
              <div
                style={{
                  width: 62,
                  height: 62,
                  borderRadius: "50%",
                  background: "var(--color-danger-light, #fee2e2)",
                  color: "var(--color-danger, #dc2626)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 1rem",
                }}
              >
                <XCircle size={34} />
              </div>

              <h2 style={{ fontSize: "1.4rem", marginBottom: "0.5rem" }}>
                Xác minh không thành công
              </h2>
              <p
                style={{
                  fontSize: "0.94rem",
                  color: "var(--color-text)",
                  marginBottom: "0.65rem",
                }}
              >
                {message}
              </p>
              <p
                style={{
                  fontSize: "0.86rem",
                  color: "var(--color-text-muted)",
                  marginBottom: "1.5rem",
                }}
              >
                Vui lòng <strong>đăng ký lại để nhận liên kết mới</strong>.
              </p>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.6rem",
                }}
              >
                <Link to="/register" className="btn btn-teal btn-block">
                  <RotateCcw size={16} /> Đăng ký lại để nhận liên kết mới
                </Link>
                <Link to="/login" className="btn btn-ghost btn-block">
                  Quay lại đăng nhập
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
