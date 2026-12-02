import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

const AUTO_HIDE_MS = 6000;

export interface FlashState {
  flash?: string;
}

/**
 * Thông báo một lần truyền qua location.state ({ flash: "..." }) khi điều hướng sau
 * khi lưu. Đọc vào state cục bộ rồi xoá khỏi history state để tải lại trang (F5)
 * hay quay lại không hiện lại. Mặc định tự ẩn sau vài giây; `autoHide: false` để giữ
 * tới khi người dùng đóng (vd. lời nhắn đăng nhập lại). Luôn có nút đóng.
 */
export function useFlashMessage({ autoHide = true }: { autoHide?: boolean } = {}) {
  const location = useLocation();
  const navigate = useNavigate();
  const incoming = (location.state as FlashState | null)?.flash ?? null;
  const [message, setMessage] = useState<string | null>(incoming);

  useEffect(() => {
    if (!incoming) return;
    setMessage(incoming);
    navigate(
      { pathname: location.pathname, search: location.search },
      { replace: true, state: null },
    );
  }, [incoming, location.pathname, location.search, navigate]);

  useEffect(() => {
    if (!message || !autoHide) return;
    const timer = window.setTimeout(() => setMessage(null), AUTO_HIDE_MS);
    return () => window.clearTimeout(timer);
  }, [message, autoHide]);

  return { message, dismiss: () => setMessage(null) };
}

export function FlashBanner({
  message,
  onDismiss,
  variant = "success",
}: {
  message: string | null;
  onDismiss: () => void;
  // "error": khung đỏ cho lỗi từ BE (vd. sai mật khẩu hiện tại)
  variant?: "success" | "error";
}) {
  if (!message) return null;
  const isError = variant === "error";
  const Icon = isError ? AlertCircle : CheckCircle2;
  return (
    <div
      className={`alert-banner ${isError ? "alert-danger" : "alert-success"}`}
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}
    >
      <Icon size={18} style={{ flexShrink: 0 }} />
      <span style={{ flex: 1 }}>{message}</span>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        onClick={onDismiss}
        aria-label="Đóng thông báo"
        style={{ padding: "0.15rem 0.35rem" }}
      >
        <X size={16} />
      </button>
    </div>
  );
}
