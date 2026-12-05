import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  Mail,
} from "lucide-react";
import axios from "axios";
import { authService } from "@/api/authService";
import { useAuth, type User } from "@/contexts/AuthContext";
import { useToast } from "@/components/common/useToast";
import { extractApiError, getHomeRouteByRole } from "@/utils/apiError";
import { FlashBanner, useFlashMessage } from "@/components/common/FlashBanner";
import { APP_NAME } from "@/config/brand";
import { Logo } from "@/components/common/Logo";

function isRouteAllowedForRole(
  path: string | undefined,
  role: string,
): boolean {
  if (!path || path === "/login" || path === "/403") return false;
  const normalizedRole = role.toUpperCase();
  if (normalizedRole === "ADMIN") {
    return (
      path.startsWith("/admin") ||
      path.startsWith("/staff") ||
      path === "/notifications"
    );
  }
  if (normalizedRole === "RECEPTIONIST") {
    return path.startsWith("/staff") || path === "/notifications";
  }
  if (normalizedRole === "DOCTOR") {
    return path.startsWith("/doctor") || path === "/notifications";
  }
  if (normalizedRole === "PATIENT") {
    return (
      !path.startsWith("/admin") &&
      !path.startsWith("/staff") &&
      !path.startsWith("/doctor")
    );
  }
  return false;
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  // Lời nhắn truyền qua location.state.flash (vd. sau khi đổi mật khẩu); không tự ẩn,
  // không hiện lại khi tải lại trang
  const flash = useFlashMessage({ autoHide: false });

  const fromState = (location.state as { from?: { pathname?: string } } | null)
    ?.from?.pathname;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // BE trả errorCode EMAIL_NOT_VERIFIED (403) khi tài khoản chưa bấm liên kết xác minh
  const [emailNotVerified, setEmailNotVerified] = useState(false);

  const toast = useToast();

  const redirectAfterLogin = (loggedIn: User) => {
    const role = loggedIn.role;
    // Bệnh nhân chưa có hồ sơ (cùng điều kiện "PATIENT && profileId == null" mà MainLayout/AuthContext
    // đang dùng): chỉ ngay sau lần đăng nhập này mới đưa thẳng tới trang tạo hồ sơ sẵn có /profile/edit.
    // Tải lại trang hay chuyển trang sau đó không chuyển hướng lại.
    if (role?.toUpperCase() === "PATIENT" && loggedIn.profileId == null) {
      toast.info("Hoàn tất hồ sơ để có thể đặt lịch nhanh chóng");
      navigate("/profile/edit", { replace: true });
      return;
    }
    const target = isRouteAllowedForRole(fromState, role)
      ? fromState!
      : getHomeRouteByRole(role);
    navigate(target, { replace: true });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setEmailNotVerified(false);
    setLoading(true);
    try {
      const res = await authService.login({ email: email.trim(), password });
      login(res.token, res.refreshToken, res.user);
      redirectAfterLogin(res.user);
    } catch (err) {
      setEmailNotVerified(
        axios.isAxiosError(err) &&
          (err.response?.data as { errorCode?: string } | undefined)
            ?.errorCode === "EMAIL_NOT_VERIFIED",
      );
      setErrorMsg(extractApiError(err, "Email hoặc mật khẩu không chính xác."));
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
            Chăm sóc sức khoẻ chủ động, đặt lịch dễ dàng
          </h1>
          <p style={{ fontSize: "1rem" }}>
            Chủ động chọn bác sĩ, khung giờ khám và lưu trữ toàn bộ lịch sử khám
            bệnh của bạn an toàn.
          </p>
        </div>

        <div style={{ fontSize: "0.85rem", opacity: 0.8 }}>
          © 2026 {APP_NAME}
        </div>
      </div>

      <div className="auth-form-pane">
        <div className="auth-card">
          <Link
            to="/"
            className="btn btn-ghost btn-sm"
            style={{ paddingLeft: 0, marginBottom: "0.75rem" }}
          >
            <ArrowLeft size={15} /> Về trang chủ
          </Link>

          <h2 style={{ fontSize: "1.5rem", marginBottom: "0.3rem" }}>
            Đăng nhập hệ thống
          </h2>
          <p style={{ marginBottom: "1.35rem", fontSize: "0.9rem" }}>
            Chào mừng bạn quay trở lại cổng thông tin {APP_NAME}
          </p>

          <FlashBanner message={flash.message} onDismiss={flash.dismiss} />

          {errorMsg && (
            <div className="alert-banner alert-danger">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                {errorMsg}
                {emailNotVerified && (
                  <span
                    style={{
                      display: "block",
                      marginTop: "0.3rem",
                      fontSize: "0.84rem",
                    }}
                  >
                    Không thấy thư? Hãy kiểm tra cả thư mục Spam/Thư rác.
                  </span>
                )}
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">
                Email đăng nhập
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
                  id="login-email"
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

            <div className="form-group">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <label className="form-label" htmlFor="login-password">
                  Mật khẩu
                </label>
                <Link
                  to="/forgot-password"
                  style={{
                    fontSize: "0.82rem",
                    color: "var(--color-primary)",
                    fontWeight: 600,
                    textDecoration: "none",
                  }}
                >
                  Quên mật khẩu?
                </Link>
              </div>
              <div style={{ position: "relative" }}>
                <Lock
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
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  className="form-input"
                  style={{ paddingLeft: 38, paddingRight: 40 }}
                  placeholder="Nhập mật khẩu"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={loading}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  title={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  style={{
                    position: "absolute",
                    right: 10,
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    padding: 4,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "var(--color-text-muted)",
                    cursor: "pointer",
                  }}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary-action btn-block"
              style={{ marginTop: "0.5rem", padding: "0.75rem" }}
              disabled={loading}
            >
              {loading ? "Đang đăng nhập..." : "Đăng nhập"}
            </button>
          </form>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              margin: "1.25rem 0",
              color: "var(--color-text-muted)",
              fontSize: "0.8rem",
            }}
          >
            <div
              style={{
                flex: 1,
                height: 1,
                background: "var(--color-border)",
              }}
            />
            <span>HOẶC</span>
            <div
              style={{
                flex: 1,
                height: 1,
                background: "var(--color-border)",
              }}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "center" }}>
            <GoogleLogin
              onSuccess={async (cred) => {
                if (!cred.credential) return;
                setErrorMsg(null);
                setEmailNotVerified(false);
                setLoading(true);
                try {
                  const res = await authService.loginWithGoogle(
                    cred.credential,
                  );
                  login(res.token, res.refreshToken, res.user);
                  redirectAfterLogin(res.user);
                } catch (err) {
                  setErrorMsg(
                    extractApiError(err, "Đăng nhập Google thất bại."),
                  );
                } finally {
                  setLoading(false);
                }
              }}
              onError={() => {
                setEmailNotVerified(false);
                setErrorMsg("Không thể kết nối xác thực Google.");
              }}
            />
          </div>

          <p
            style={{
              textAlign: "center",
              marginTop: "1.25rem",
              marginBottom: 0,
              fontSize: "0.88rem",
            }}
          >
            Chưa có tài khoản bệnh nhân?{" "}
            <Link
              to="/register"
              style={{
                color: "var(--color-primary)",
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              Đăng ký ngay
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
