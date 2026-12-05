import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, Lock } from "lucide-react";
import { authService } from "@/api/authService";
import { useToast } from "@/components/common/useToast";
import { PasswordInput } from "@/components/common/PasswordInput";
import { extractApiError } from "@/utils/apiError";
import { APP_NAME } from "@/config/brand";
import { Logo } from "@/components/common/Logo";

const LOCK_ICON_STYLE = {
  position: "absolute",
  left: 12,
  top: "50%",
  transform: "translateY(-50%)",
  color: "var(--color-text-muted)",
  pointerEvents: "none",
  zIndex: 1,
} as const;

// /reset-password?token=<mã> — token lấy từ query "token", gửi lên BE dưới tên "resetToken"
export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = (searchParams.get("token") || "").trim();
  const navigate = useNavigate();
  const toast = useToast();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!token) {
      setErrorMsg("Liên kết không hợp lệ, vui lòng yêu cầu lại.");
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg("Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Mật khẩu xác nhận không khớp.");
      return;
    }

    setLoading(true);
    try {
      await authService.resetPassword(token, newPassword);
      toast.success(
        "Đặt lại mật khẩu thành công! Vui lòng đăng nhập bằng mật khẩu mới.",
      );
      navigate("/login", { replace: true });
    } catch (err) {
      setErrorMsg(
        extractApiError(
          err,
          "Liên kết đã hết hạn (sau 15 phút) hoặc không hợp lệ. Vui lòng yêu cầu lại.",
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
            Đặt lại mật khẩu
          </h1>
          <p style={{ fontSize: "1rem" }}>
            Tạo mật khẩu mới để tiếp tục đăng nhập và quản lý lịch khám của
            bạn một cách an toàn.
          </p>
        </div>

        <div style={{ fontSize: "0.85rem", opacity: 0.8 }}>
          © 2026 {APP_NAME}
        </div>
      </div>

      <div className="auth-form-pane">
        <div className="auth-card">
          <Link
            to="/login"
            className="btn btn-ghost btn-sm"
            style={{ paddingLeft: 0, marginBottom: "0.75rem" }}
          >
            <ArrowLeft size={15} /> Quay lại đăng nhập
          </Link>

          <h2 style={{ fontSize: "1.5rem", marginBottom: "0.3rem" }}>
            Tạo mật khẩu mới
          </h2>
          <p style={{ marginBottom: "1.35rem", fontSize: "0.9rem" }}>
            Nhập mật khẩu mới cho tài khoản của bạn. Liên kết đặt lại mật khẩu
            chỉ có hiệu lực trong 15 phút kể từ khi được gửi.
          </p>

          {!token ? (
            <div>
              <div className="alert-banner alert-danger" role="alert">
                <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>Liên kết không hợp lệ, vui lòng yêu cầu lại.</span>
              </div>
              <Link to="/forgot-password" className="btn btn-teal btn-block">
                Yêu cầu gửi lại liên kết mới
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              {errorMsg && (
                <div className="alert-banner alert-danger" role="alert">
                  <AlertTriangle
                    size={18}
                    style={{ flexShrink: 0, marginTop: 2 }}
                  />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="rp-new">
                  Mật khẩu mới *
                </label>
                <div style={{ position: "relative" }}>
                  <Lock size={17} style={LOCK_ICON_STYLE} />
                  <PasswordInput
                    id="rp-new"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    style={{ paddingLeft: 38 }}
                    placeholder="Tối thiểu 6 ký tự"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="rp-confirm">
                  Xác nhận mật khẩu mới *
                </label>
                <div style={{ position: "relative" }}>
                  <Lock size={17} style={LOCK_ICON_STYLE} />
                  <PasswordInput
                    id="rp-confirm"
                    required
                    autoComplete="new-password"
                    style={{ paddingLeft: 38 }}
                    placeholder="Nhập lại mật khẩu mới"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={loading}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary-action btn-block"
                style={{ padding: "0.75rem" }}
                disabled={loading}
              >
                {loading ? "Đang cập nhật..." : "Xác nhận đổi mật khẩu"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
