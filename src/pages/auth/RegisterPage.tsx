import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MailCheck,
} from "lucide-react";
import { authService } from "@/api/authService";
import { extractApiError } from "@/utils/apiError";
import { APP_NAME } from "@/config/brand";
import { Logo } from "@/components/common/Logo";

interface FieldErrors {
  email?: string;
  password?: string;
}

function extractFieldErrors(err: unknown): FieldErrors {
  if (!axios.isAxiosError(err) || err.response?.status !== 400) return {};
  const data = err.response.data as
    | {
        errors?: Record<string, string>;
        fieldErrors?: Record<string, string>;
        data?: Record<string, string>;
      }
    | undefined;

  const rawMap =
    (data?.errors && !Array.isArray(data.errors) ? data.errors : undefined) ||
    data?.fieldErrors ||
    (data?.data && typeof data.data === "object" ? data.data : undefined);

  if (!rawMap || typeof rawMap !== "object") return {};

  const result: FieldErrors = {};
  if (typeof rawMap.email === "string") result.email = rawMap.email;
  if (typeof rawMap.password === "string") result.password = rawMap.password;
  return result;
}

export function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // Trạng thái sau khi nhận HTTP 202 từ POST /auth/register
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors({});

    if (password.length < 6) {
      setFieldErrors({ password: "Mật khẩu phải có ít nhất 6 ký tự." });
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Mật khẩu xác nhận không khớp.");
      return;
    }

    setLoading(true);
    try {
      const res = await authService.register({
        email: email.trim(),
        password,
      });
      setSubmittedMessage(
        res?.message ||
          "Vui lòng kiểm tra hộp thư email của bạn để hoàn tất bước xác minh.",
      );
    } catch (err) {
      const perField = extractFieldErrors(err);
      setFieldErrors(perField);
      if (Object.keys(perField).length === 0) {
        setErrorMsg(
          extractApiError(
            err,
            "Đăng ký không thành công. Vui lòng kiểm tra lại thông tin.",
          ),
        );
      }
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
            Tạo tài khoản bệnh nhân miễn phí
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
                Đăng ký tài khoản
              </h2>
              <p style={{ marginBottom: "1.35rem", fontSize: "0.9rem" }}>
                Nhập email và mật khẩu để nhận liên kết xác minh tài khoản
              </p>

              {errorMsg && (
                <div className="alert-banner alert-danger">{errorMsg}</div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label" htmlFor="reg-email">
                    Email *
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
                      id="reg-email"
                      type="email"
                      required
                      className="form-input"
                      style={{
                        paddingLeft: 38,
                        borderColor: fieldErrors.email
                          ? "var(--color-danger)"
                          : undefined,
                      }}
                      placeholder="example@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={loading}
                    />
                  </div>
                  {fieldErrors.email && (
                    <div
                      style={{
                        color: "var(--color-danger)",
                        fontSize: "0.82rem",
                        marginTop: 4,
                      }}
                    >
                      {fieldErrors.email}
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="reg-password">
                    Mật khẩu *
                  </label>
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
                      id="reg-password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      className="form-input"
                      style={{
                        paddingLeft: 38,
                        paddingRight: 40,
                        borderColor: fieldErrors.password
                          ? "var(--color-danger)"
                          : undefined,
                      }}
                      placeholder="Tối thiểu 6 ký tự"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={loading}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      disabled={loading}
                      aria-label={
                        showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"
                      }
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
                  {fieldErrors.password && (
                    <div
                      style={{
                        color: "var(--color-danger)",
                        fontSize: "0.82rem",
                        marginTop: 4,
                      }}
                    >
                      {fieldErrors.password}
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="reg-confirm">
                    Xác nhận mật khẩu *
                  </label>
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
                      id="reg-confirm"
                      type={showConfirmPassword ? "text" : "password"}
                      required
                      minLength={6}
                      className="form-input"
                      style={{ paddingLeft: 38, paddingRight: 40 }}
                      placeholder="Nhập lại mật khẩu"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      disabled={loading}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      disabled={loading}
                      aria-label={
                        showConfirmPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"
                      }
                      title={
                        showConfirmPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"
                      }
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
                      {showConfirmPassword ? (
                        <EyeOff size={17} />
                      ) : (
                        <Eye size={17} />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary-action btn-block"
                  style={{ marginTop: "0.5rem", padding: "0.75rem" }}
                  disabled={loading}
                >
                  {loading ? "Đang gửi yêu cầu..." : "Đăng ký tài khoản"}
                </button>
              </form>

              <p
                style={{
                  textAlign: "center",
                  marginTop: "1.25rem",
                  marginBottom: 0,
                  fontSize: "0.88rem",
                }}
              >
                Đã có tài khoản?{" "}
                <Link
                  to="/login"
                  style={{
                    color: "var(--color-primary)",
                    fontWeight: 700,
                    textDecoration: "none",
                  }}
                >
                  Đăng nhập
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
