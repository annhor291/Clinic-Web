import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound, LogOut, ShieldCheck } from "lucide-react";
import { authService } from "@/api/authService";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/common/useToast";
import { extractApiError, getRoleLabel } from "@/utils/apiError";

export function AccountSettingsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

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
      await authService.changePassword(
        oldPassword,
        newPassword,
        confirmPassword,
      );
      toast.success("Đổi mật khẩu thành công!");
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setErrorMsg(
        extractApiError(
          err,
          "Đổi mật khẩu thất bại. Vui lòng kiểm tra mật khẩu cũ.",
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    const refreshToken = localStorage.getItem("refreshToken");
    try {
      await authService.logout(refreshToken);
    } catch {
      // Vẫn đăng xuất local kể cả khi backend trả lỗi token hết hạn
    } finally {
      logout();
      navigate("/login", { replace: true });
    }
  };

  return (
    <div className="page-container page-narrow">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Bảo mật & Phiên đăng nhập</div>
          <h1 className="page-title">Tài khoản</h1>
        </div>
      </div>

      {/* Account Info */}
      <div className="ui-card" style={{ marginBottom: "1.25rem" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            marginBottom: "0.75rem",
          }}
        >
          <ShieldCheck size={22} color="var(--color-primary)" />
          <h3 style={{ margin: 0, fontSize: "1.05rem" }}>
            Thông tin đăng nhập
          </h3>
        </div>
        <div
          style={{
            fontSize: "0.92rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.35rem",
          }}
        >
          <div>
            Tên tài khoản: <strong>{user?.username}</strong>
          </div>
          <div>
            Email: <strong>{user?.email}</strong>
          </div>
          <div>
            Vai trò:{" "}
            <span className="ui-badge ui-badge-teal">
              {getRoleLabel(user?.role)}
            </span>
          </div>
        </div>
      </div>

      {/* Change Password */}
      <form
        className="ui-card"
        style={{ marginBottom: "1.25rem" }}
        onSubmit={handleChangePassword}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.6rem",
            marginBottom: "1rem",
          }}
        >
          <KeyRound size={20} color="var(--color-primary)" />
          <h3 style={{ margin: 0, fontSize: "1.05rem" }}>Đổi mật khẩu</h3>
        </div>

        {errorMsg && (
          <div className="alert-banner alert-danger">{errorMsg}</div>
        )}

        <div className="form-group">
          <label className="form-label">Mật khẩu hiện tại *</label>
          <input
            type="password"
            required
            className="form-input"
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
          />
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Mật khẩu mới *</label>
            <input
              type="password"
              required
              minLength={6}
              className="form-input"
              placeholder="Tối thiểu 6 ký tự"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Xác nhận mật khẩu mới *</label>
            <input
              type="password"
              required
              className="form-input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
        </div>

        <button type="submit" className="btn btn-teal" disabled={loading}>
          {loading ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
        </button>
      </form>

      {/* Logout */}
      <div
        className="ui-card"
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "1rem",
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: "1rem" }}>
            Đăng xuất khỏi thiết bị này
          </h3>
          <p style={{ margin: "0.2rem 0 0", fontSize: "0.86rem" }}>
            Kết thúc phiên làm việc hiện tại và thu hồi refresh token.
          </p>
        </div>
        <button type="button" className="btn btn-danger" onClick={handleLogout}>
          <LogOut size={16} /> Đăng xuất
        </button>
      </div>
    </div>
  );
}
