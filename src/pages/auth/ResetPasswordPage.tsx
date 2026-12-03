import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, Lock } from "lucide-react";
import { authService } from "@/api/authService";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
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
      setErrorMsg(
        "Liên kết đặt lại mật khẩu không hợp lệ hoặc thiếu mã xác thực.",
      );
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
      <div className="auth-card">
        <Link
          to="/login"
          className="btn btn-ghost btn-sm"
          style={{ paddingLeft: 0, marginBottom: "0.75rem" }}
        >
          <ArrowLeft size={15} /> Quay lại đăng nhập
        </Link>

        <h2 style={{ fontSize: "1.45rem" }}>Đặt lại mật khẩu</h2>
        <p style={{ fontSize: "0.9rem", marginBottom: "1.35rem" }}>
          Nhập mật khẩu mới cho tài khoản của bạn (liên kết có hiệu lực 15
          phút).
        </p>

        {!token ? (
          <div>
            <div className="alert-banner alert-danger">
              <AlertTriangle size={20} style={{ flexShrink: 0 }} />
              <span>Liên kết thiếu token xác thực hoặc đã hết hạn.</span>
            </div>
            <Link to="/forgot-password" className="btn btn-teal btn-block">
              Yêu cầu gửi lại liên kết mới
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {errorMsg && (
              <div className="alert-banner alert-danger">{errorMsg}</div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="rp-new">
                Mật khẩu mới *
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
                  }}
                />
                <input
                  id="rp-new"
                  type="password"
                  required
                  minLength={6}
                  className="form-input"
                  style={{ paddingLeft: 38 }}
                  placeholder="Tối thiểu 6 ký tự"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="rp-confirm">
                Xác nhận mật khẩu mới *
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
                  }}
                />
                <input
                  id="rp-confirm"
                  type="password"
                  required
                  className="form-input"
                  style={{ paddingLeft: 38 }}
                  placeholder="Nhập lại mật khẩu mới"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary-action btn-block"
              disabled={loading}
            >
              {loading ? "Đang cập nhật..." : "Xác nhận đổi mật khẩu"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
