import type { ReactNode } from "react";

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "primary";
  headerTone?: "default" | "primary";
  loading?: boolean;
  confirmDisabled?: boolean;
  onConfirm: () => void;
  onClose: () => void;
  children?: ReactNode;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmText = "Xác nhận",
  cancelText = "Đóng",
  variant = "danger",
  headerTone = "default",
  loading = false,
  confirmDisabled = false,
  onConfirm,
  onClose,
  children,
}: ConfirmModalProps) {
  if (!open) return null;

  const isPrimaryTone = headerTone === "primary";

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        style={isPrimaryTone ? { overflow: "hidden" } : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="modal-header"
          style={
            isPrimaryTone
              ? {
                  background:
                    "linear-gradient(135deg, var(--color-primary-dark) 0%, var(--color-primary) 100%)",
                  color: "#fff",
                  borderBottom: "none",
                }
              : undefined
          }
        >
          <h3
            className="modal-title"
            style={isPrimaryTone ? { color: "#fff" } : undefined}
          >
            {title}
          </h3>
        </div>
        <div className="modal-body">
          {description && (
            <p style={{ marginBottom: children ? "0.75rem" : 0 }}>
              {description}
            </p>
          )}
          {children}
        </div>
        <div
          className="modal-footer"
          style={
            isPrimaryTone
              ? {
                  background: "var(--color-primary-light)",
                  borderTop: "1px solid #cde8e4",
                }
              : undefined
          }
        >
          <button
            type="button"
            className={isPrimaryTone ? "btn btn-outline" : "btn btn-ghost"}
            style={isPrimaryTone ? { background: "#fff" } : undefined}
            onClick={onClose}
            disabled={loading}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className={`btn ${
              variant === "danger" ? "btn-danger-solid" : "btn-primary"
            }`}
            onClick={onConfirm}
            disabled={loading || confirmDisabled}
          >
            {loading ? "Đang xử lý..." : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
