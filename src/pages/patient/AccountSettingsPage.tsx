import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound, LogOut, ShieldCheck } from "lucide-react";
import { authService } from "@/api/authService";
import { useAuth } from "@/contexts/AuthContext";
import { FlashBanner } from "@/components/common/FlashBanner";
import { PasswordInput } from "@/components/common/PasswordInput";
import { extractApiError, getRoleLabel } from "@/utils/apiError";

// Quy tắc mật khẩu mới đang áp dụng ở FE (giống trang đăng ký / đặt lại mật khẩu;
// BE đăng ký cũng yêu cầu tối thiểu 6 ký tự). BE đổi mật khẩu còn từ chối mật khẩu mới
// trùng mật khẩu hiện tại.
const MIN_PASSWORD_LENGTH = 6;

export function AccountSettingsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const newPasswordValid = newPassword.length >= MIN_PASSWORD_LENGTH;
  const confirmMismatch =
    confirmPassword.length > 0 && confirmPassword !== newPassword;
  const canSubmit =
    oldPassword.length > 0 &&
    newPasswordValid &&
    confirmPassword.length > 0 &&
    !confirmMismatch &&
    !loading;

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setErrorMsg(null);

    setLoading(true);
    try {
      await authService.changePassword(
        oldPassword,
        newPassword,
        confirmPassword,
      );
      // BE đã thu hồi mọi refresh token → đăng xuất ngay, đăng nhập lại bằng mật khẩu mới.
      // Thứ tự: điều hướng tới /login (kèm lời nhắn) TRƯỚC, rồi mới xóa phiên, để
      // ProtectedRoute không kịp chuyển hướng ghi đè state. Không gọi /auth/logout
      // (refresh token đã bị thu hồi). Trang này không dùng bộ chặn thay đổi chưa lưu.
      navigate("/login", {
        replace: true,
        state: {
          flash:
            "Đổi mật khẩu thành công. Vui lòng đăng nhập lại bằng mật khẩu mới.",
        },
      });
      logout();
      return;
    } catch (err) {
      setErrorMsg(
        extractApiError(
          err,
          "Đổi mật khẩu thất bại. Vui lòng kiểm tra mật khẩu hiện tại.",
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

      {/* Lỗi đổi mật khẩu từ BE: ngay phía trên khối đổi mật khẩu.
          Thành công thì đăng xuất và hiện lời nhắn ở trang đăng nhập. */}
      <FlashBanner
        variant="error"
        message={errorMsg}
        onDismiss={() => setErrorMsg(null)}
      />

      {/* Change Password */}
      <form
        className="ui-card"
        style={{ marginBottom: "1.25rem" }}
        onSubmit={handleChangePassword}
        noValidate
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

        <fieldset disabled={loading} className="form-fieldset">
          <div className="form-group">
            <label className="form-label" htmlFor="acc-old-password">
              Mật khẩu hiện tại *
            </label>
            <PasswordInput
              id="acc-old-password"
              autoComplete="current-password"
              value={oldPassword}
              onChange={(e) => {
                setOldPassword(e.target.value);
                setErrorMsg(null);
              }}
            />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="acc-new-password">
                Mật khẩu mới *
              </label>
              <PasswordInput
                id="acc-new-password"
                autoComplete="new-password"
                placeholder="Tối thiểu 6 ký tự"
                aria-describedby="acc-new-password-hint"
                aria-invalid={
                  newPassword.length > 0 && !newPasswordValid ? true : undefined
                }
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setErrorMsg(null);
                }}
              />
              <div className="form-hint" id="acc-new-password-hint">
                Tối thiểu {MIN_PASSWORD_LENGTH} ký tự và phải khác mật khẩu
                hiện tại.
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="acc-confirm-password">
                Xác nhận mật khẩu mới *
              </label>
              <PasswordInput
                id="acc-confirm-password"
                autoComplete="new-password"
                aria-invalid={confirmMismatch ? true : undefined}
                aria-describedby={
                  confirmMismatch ? "acc-confirm-password-error" : undefined
                }
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setErrorMsg(null);
                }}
              />
              {confirmMismatch && (
                <div className="form-error" id="acc-confirm-password-error">
                  Mật khẩu xác nhận không khớp
                </div>
              )}
            </div>
          </div>
        </fieldset>

        <button type="submit" className="btn btn-teal" disabled={!canSubmit}>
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
            Kết thúc phiên đăng nhập trên thiết bị này.
          </p>
        </div>
        <button type="button" className="btn btn-danger" onClick={handleLogout}>
          <LogOut size={16} /> Đăng xuất
        </button>
      </div>
    </div>
  );
}
