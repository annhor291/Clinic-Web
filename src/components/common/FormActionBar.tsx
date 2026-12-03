import { Save, X } from "lucide-react";

/**
 * Thanh hành động dính đáy màn hình cho trang CẬP NHẬT: chỉ hiện khi form có thay đổi
 * chưa lưu. Đặt bên trong <form> (nút "Lưu thay đổi" là nút submit).
 */
export function FormActionBar({
  visible,
  submitting,
  onCancel,
  saveLabel = "Lưu thay đổi",
  message = "Bạn có thay đổi chưa lưu",
}: {
  visible: boolean;
  submitting: boolean;
  onCancel: () => void;
  saveLabel?: string;
  message?: string;
}) {
  if (!visible) return null;
  return (
    <div className="form-action-bar" role="region" aria-label="Lưu thay đổi">
      <span className="form-action-bar-message" aria-live="polite">
        {message}
      </span>
      <div className="form-action-bar-buttons">
        <button
          type="button"
          className="btn btn-outline"
          onClick={onCancel}
          disabled={submitting}
        >
          <X size={16} /> Hủy
        </button>
        <button type="submit" className="btn btn-primary-action" disabled={submitting}>
          <Save size={16} />
          {submitting ? "Đang lưu..." : saveLabel}
        </button>
      </div>
    </div>
  );
}
