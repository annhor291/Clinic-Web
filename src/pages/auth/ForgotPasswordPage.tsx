import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Mail,
  MailCheck,
} from "lucide-react";
import { authService } from "@/api/authService";
import { extractApiError } from "@/utils/apiError";
import { APP_NAME } from "@/config/brand";
import { Logo } from "@/components/common/Logo";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      const res = await authService.forgotPassword(email.trim());
      setSubmittedMessage(
        res?.message ||
          "Nếu email tồn tại trong hệ thống, liên kết đặt lại mật khẩu đã được gửi tới hộp thư của bạn.",
      );
    } catch (err) {
      setErrorMsg(
        extractApiError(
          err,
          "Không thể gửi yêu cầu đặt lại mật khẩu. Vui lòng thử lại.",
        ),
      );
    } finally {
      setLoading(false);
    }
  };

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
            Khôi phục quyền truy cập tài khoản
          </h1>
          <p style={{ fontSize: "1rem" }}>
            Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu an toàn và
            tiếp tục quản lý lịch khám của bạn.
          </p>
        </div>

        <div style={{ fontSize: "0.85rem", opacity: 0.8 }}>
          © 2026 {APP_NAME}
        </div>
      </div>

      <div className="auth-form-pane">
        <div className="auth-card">
          {submittedMessage ? (
            <div style={{ textAlign: "center", padding: "0.5rem 0" }}>
              <div
                style={{
                  width: 60,
                  height: 60,
                  borderRadius: "50%",
                  background: "var(--color-primary-light)",
                  color: "var(--color-primary)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 1rem",
                }}
              >
                <MailCheck size={30} />
              </div>

              <h2 style={{ fontSize: "1.45rem", marginBottom: "0.6rem" }}>
                Kiểm tra email của bạn
              </h2>

              <p
                style={{
                  fontSize: "0.95rem",
                  color: "var(--color-text)",
                  lineHeight: 1.6,
                  marginBottom: "1rem",
                }}
              >
                {submittedMessage}
              </p>

              <div
                className="alert-banner alert-warning"
                style={{
                  textAlign: "left",
                  fontSize: "0.86rem",
                  marginBottom: "1.5rem",
                }}
              >
                <AlertCircle
                  size={17}
                  style={{ flexShrink: 0, marginTop: 2 }}
                />
                <span>
                  Nếu chưa thấy thư trong hộp thư đến, vui lòng kiểm tra thêm
                  mục <strong>Thư rác (Spam / Junk)</strong> hoặc{" "}
                  <strong>Quảng cáo</strong>.
                </span>
              </div>

              <Link to="/login" className="btn btn-teal btn-block">
                <ArrowLeft size={16} /> Quay lại đăng nhập
              </Link>
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className="btn btn-ghost btn-sm"
                style={{ paddingLeft: 0, marginBottom: "0.75rem" }}
              >
                <ArrowLeft size={15} /> Quay lại đăng nhập
              </Link>

              <h2 style={{ fontSize: "1.5rem", marginBottom: "0.3rem" }}>
                Quên mật khẩu
              </h2>
              <p style={{ marginBottom: "1.35rem", fontSize: "0.9rem" }}>
                Nhập email đăng ký tài khoản để nhận liên kết đặt lại mật khẩu.
              </p>

              {errorMsg && (
                <div className="alert-banner alert-danger">{errorMsg}</div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label" htmlFor="forgot-email">
                    Email tài khoản
                  </label>
                  <div style={{ position: "relative" }}>
                    <Mail
                      size={17}
                      style={{
                        position: "absolute",
                        left: 12,
                        top: "50%",
                        transform: "translateY(-50%)",
                        color: "var(--color-text-muted)",
                        pointerEvents: "none",
                      }}
                    />
                    <input
                      id="forgot-email"
                      type="email"
                      required
                      className="form-input"
                      style={{ paddingLeft: 38 }}
                      placeholder="example@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={loading}
                    />
                  </div>
                </div>

                <div
                  className="alert-banner alert-warning"
                  style={{ fontSize: "0.85rem", marginBottom: "1rem" }}
                >
                  <span>
                    Lưu ý: Tài khoản đăng nhập bằng Google không sử dụng chức
                    năng đặt lại mật khẩu này.
                  </span>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary-action btn-block"
                  style={{ padding: "0.75rem" }}
                  disabled={loading}
                >
                  {loading
                    ? "Đang gửi liên kết..."
                    : "Gửi liên kết đặt lại mật khẩu"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
