import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { Activity, AlertCircle, Lock, Mail } from "lucide-react";
import { authService } from "@/api/authService";
import { useAuth } from "@/contexts/AuthContext";
import { extractApiError, getHomeRouteByRole } from "@/utils/apiError";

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

  const fromState = (location.state as { from?: { pathname?: string } } | null)
    ?.from?.pathname;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const redirectAfterLogin = (role: string) => {
    const target = isRouteAllowedForRole(fromState, role)
      ? fromState!
      : getHomeRouteByRole(role);
    navigate(target, { replace: true });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await authService.login({ email: email.trim(), password });
      login(res.token, res.refreshToken, res.user);
      redirectAfterLogin(res.user.role);
    } catch (err) {
      setErrorMsg(extractApiError(err, "Email hoặc mật khẩu không chính xác."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
          <Link
            to="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.55rem",
              textDecoration: "none",
              marginBottom: "0.75rem",
            }}
          >
            <span className="brand-icon">
              <Activity size={20} />
            </span>
            <span className="brand-name">
              Clinic<span>Care</span>
            </span>
          </Link>
          <h1 style={{ fontSize: "1.45rem", marginBottom: "0.25rem" }}>
            Đăng nhập hệ thống
          </h1>
          <p style={{ margin: 0, fontSize: "0.88rem" }}>
            Chào mừng bạn quay trở lại cổng thông tin ClinicCare
          </p>
        </div>

        {errorMsg && (
          <div className="alert-banner alert-danger">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email đăng nhập</label>
            <div style={{ position: "relative" }}>
              <Mail
                size={16}
                style={{
                  position: "absolute",
                  left: 12,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--color-text-muted)",
                }}
              />
              <input
                type="email"
                required
                className="form-input"
                style={{ paddingLeft: 36 }}
                placeholder="example@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
              <label className="form-label">Mật khẩu</label>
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
                size={16}
                style={{
                  position: "absolute",
                  left: 12,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--color-text-muted)",
                }}
              />
              <input
                type="password"
                required
                className="form-input"
                style={{ paddingLeft: 36 }}
                placeholder="Nhập mật khẩu"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-teal btn-block"
            disabled={loading}
            style={{ marginTop: "0.5rem" }}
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
            style={{ flex: 1, height: 1, background: "var(--color-border)" }}
          />
          <span>HOẶC</span>
          <div
            style={{ flex: 1, height: 1, background: "var(--color-border)" }}
          />
        </div>

        <div style={{ display: "flex", justifyContent: "center" }}>
          <GoogleLogin
            onSuccess={async (cred) => {
              if (!cred.credential) return;
              setErrorMsg(null);
              setLoading(true);
              try {
                const res = await authService.loginWithGoogle(cred.credential);
                login(res.token, res.refreshToken, res.user);
                redirectAfterLogin(res.user.role);
              } catch (err) {
                setErrorMsg(extractApiError(err, "Đăng nhập Google thất bại."));
              } finally {
                setLoading(false);
              }
            }}
            onError={() => setErrorMsg("Không thể kết nối xác thực Google.")}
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
  );
}
