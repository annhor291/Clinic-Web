import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  Mail,
} from "lucide-react";
import { GoogleLogin, type CredentialResponse } from "@react-oauth/google";
import { authService, type AuthUserResponse } from "@/api/authService";
import { useAuth } from "@/contexts/AuthContext";
import { extractApiError, getHomeRouteByRole } from "@/utils/apiError";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const hasGoogleClientId = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

  const handleAuthSuccess = (authData: AuthUserResponse) => {
    login(authData.token, authData.refreshToken, authData.user);

    if (
      authData.user.role?.toUpperCase() === "PATIENT" &&
      authData.user.profileId == null
    ) {
      sessionStorage.setItem("promptPatientProfile", "1");
    } else {
      sessionStorage.removeItem("promptPatientProfile");
    }

    const state = location.state as {
      redirectTo?: string;
      from?: { pathname?: string; search?: string };
    } | null;

    const targetUrl =
      state?.redirectTo ||
      (state?.from?.pathname
        ? `${state.from.pathname}${state.from.search || ""}`
        : null) ||
      getHomeRouteByRole(authData.user.role);

    navigate(targetUrl, { replace: true });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const authData = await authService.login({
        email: email.trim(),
        password,
      });
      handleAuthSuccess(authData);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 403) {
        const backendMsg = (err.response.data as { message?: string })?.message;
        setErrorMsg(
          backendMsg ||
            "Email của bạn chưa được xác minh. Vui lòng kiểm tra hộp thư để kích hoạt tài khoản.",
        );
      } else {
        setErrorMsg(
          extractApiError(err, "Email hoặc mật khẩu không chính xác."),
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSuccess = async (
    credentialResponse: CredentialResponse,
  ) => {
    const idToken = credentialResponse.credential;
    if (!idToken) {
      setErrorMsg("Không nhận được mã xác thực từ Google. Vui lòng thử lại.");
      return;
    }

    setErrorMsg(null);
    setGoogleSubmitting(true);
    try {
      const authData = await authService.loginWithGoogle(idToken);
      handleAuthSuccess(authData);
    } catch (err) {
      setErrorMsg(extractApiError(err, "Đăng nhập bằng Google thất bại."));
    } finally {
      setGoogleSubmitting(false);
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
          <Activity size={24} /> ClinicCare
        </Link>

        <div style={{ maxWidth: 440 }}>
          <h1
            style={{
              fontSize: "2.1rem",
              lineHeight: 1.25,
              marginBottom: "1rem",
            }}
          >
            Chăm sóc sức khỏe chủ động mỗi ngày
          </h1>
          <p style={{ fontSize: "1rem" }}>
            Đặt lịch khám trực tuyến, nhận số thứ tự tự động và theo dõi hồ sơ
            bệnh án của cả gia đình trên một nền tảng duy nhất.
          </p>
        </div>

        <div style={{ fontSize: "0.85rem", opacity: 0.8 }}>
          © 2026 ClinicCare Medical System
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
            Truy cập cổng đặt lịch khám & quản lý hồ sơ y tế
          </p>

          {errorMsg && (
            <div className="alert-banner alert-danger">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">
                Email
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
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={submitting || googleSubmitting}
                />
              </div>
            </div>

            <div className="form-group">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "0.35rem",
                }}
              >
                <label
                  className="form-label"
                  htmlFor="login-password"
                  style={{ marginBottom: 0 }}
                >
                  Mật khẩu
                </label>
                <Link
                  to="/forgot-password"
                  style={{
                    fontSize: "0.82rem",
                    color: "var(--color-primary)",
                    textDecoration: "none",
                    fontWeight: 600,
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
                  disabled={submitting || googleSubmitting}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={submitting || googleSubmitting}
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
              className="btn btn-teal btn-block"
              style={{ marginTop: "0.5rem", padding: "0.75rem" }}
              disabled={submitting || googleSubmitting}
            >
              {submitting ? "Đang đăng nhập..." : "Đăng nhập"}
            </button>
          </form>

          {hasGoogleClientId && (
            <>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.75rem",
                  margin: "1.25rem 0",
                  color: "var(--color-text-muted)",
                  fontSize: "0.82rem",
                }}
              >
                <div
                  style={{
                    flex: 1,
                    height: 1,
                    background: "var(--color-border)",
                  }}
                />
                <span>hoặc</span>
                <div
                  style={{
                    flex: 1,
                    height: 1,
                    background: "var(--color-border)",
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "center" }}>
                {googleSubmitting ? (
                  <button
                    type="button"
                    className="btn btn-outline btn-block"
                    disabled
                  >
                    Đang xác thực với Google...
                  </button>
                ) : (
                  <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={() =>
                      setErrorMsg(
                        "Không thể kết nối cửa sổ đăng nhập Google. Vui lòng thử lại.",
                      )
                    }
                    useOneTap={false}
                    width="360"
                    text="signin_with"
                    shape="rectangular"
                  />
                )}
              </div>
            </>
          )}

          <div
            style={{
              textAlign: "center",
              marginTop: "1.35rem",
              fontSize: "0.88rem",
              color: "var(--color-text-muted)",
            }}
          >
            Chưa có tài khoản?{" "}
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
          </div>
        </div>
      </div>
    </div>
  );
}
