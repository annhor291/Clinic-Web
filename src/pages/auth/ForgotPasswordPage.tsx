import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import { authService } from "@/api/authService";

const NEUTRAL_MESSAGE =
  "Nếu địa chỉ email này tồn tại trong hệ thống (và không đăng ký bằng Google), chúng tôi đã gửi hướng dẫn đặt lại mật khẩu. Vui lòng kiểm tra hộp thư đến hoặc thư rác (link có hiệu lực trong 15 phút).";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authService.forgotPassword(email.trim());
    } catch {
      // Cố tình không phân biệt lỗi email không tồn tại để chống dò tài khoản (enumeration)
    } finally {
      setLoading(false);
      setSubmitted(true);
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

        <h2 style={{ fontSize: "1.45rem" }}>Quên mật khẩu</h2>
        <p style={{ fontSize: "0.9rem", marginBottom: "1.35rem" }}>
          Nhập email đăng ký tài khoản để nhận liên kết đặt lại mật khẩu.
        </p>

        {submitted ? (
          <div>
            <div className="alert-banner alert-teal">
              <CheckCircle2 size={20} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{NEUTRAL_MESSAGE}</span>
            </div>
            <Link
              to="/login"
              className="btn btn-teal btn-block"
              style={{ marginTop: "1rem" }}
            >
              Quay về trang đăng nhập
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="fp-email">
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
                  }}
                />
                <input
                  id="fp-email"
                  type="email"
                  required
                  className="form-input"
                  style={{ paddingLeft: 38 }}
                  placeholder="example@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div
              className="alert-banner alert-warning"
              style={{ fontSize: "0.82rem" }}
            >
              Lưu ý: Tài khoản đăng nhập bằng Google không sử dụng chức năng đặt
              lại mật khẩu này.
            </div>

            <button
              type="submit"
              className="btn btn-teal btn-block"
              disabled={loading}
            >
              {loading
                ? "Đang gửi yêu cầu..."
                : "Gửi liên kết đặt lại mật khẩu"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
