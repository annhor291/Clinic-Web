import { useState, type FormEvent } from "react";
import { Megaphone, Send } from "lucide-react";
import {
  adminService,
  type BroadcastNotificationPayload,
} from "@/api/adminService";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";

const MAX_TITLE_LEN = 200;
const MAX_CONTENT_LEN = 2000;

type TargetRoleOption = "" | "PATIENT" | "DOCTOR" | "RECEPTIONIST" | "ADMIN";

const TARGET_ROLE_OPTIONS: { value: TargetRoleOption; label: string }[] = [
  { value: "", label: "Tất cả người dùng" },
  { value: "PATIENT", label: "Bệnh nhân" },
  { value: "DOCTOR", label: "Bác sĩ" },
  { value: "RECEPTIONIST", label: "Lễ tân" },
  { value: "ADMIN", label: "Quản trị viên" },
];

export function AdminNotificationsPage() {
  const toast = useToast();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [targetRole, setTargetRole] = useState<TargetRoleOption>("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sending, setSending] = useState(false);

  const trimmedTitle = title.trim();
  const trimmedContent = content.trim();
  const isFormInvalid =
    trimmedTitle.length === 0 ||
    trimmedTitle.length > MAX_TITLE_LEN ||
    trimmedContent.length === 0 ||
    trimmedContent.length > MAX_CONTENT_LEN;

  const targetLabel =
    TARGET_ROLE_OPTIONS.find((opt) => opt.value === targetRole)?.label ||
    "Tất cả người dùng";

  const handleOpenConfirm = (e: FormEvent) => {
    e.preventDefault();
    if (isFormInvalid) return;
    setConfirmOpen(true);
  };

  const handleConfirmSend = async () => {
    if (isFormInvalid) return;
    setSending(true);
    try {
      const payload: BroadcastNotificationPayload = {
        title: trimmedTitle,
        content: trimmedContent,
        ...(targetRole ? { targetRole } : {}),
      };
      const result = await adminService.broadcastNotification(payload);
      const count = Number(result?.recipients ?? 0);
      toast.success(`Đã gửi thông báo tới ${count} người dùng`);
      setTitle("");
      setContent("");
      setTargetRole("");
      setConfirmOpen(false);
    } catch (err) {
      toast.error(extractApiError(err, "Gửi thông báo chung thất bại."));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="page-container page-narrow">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Truyền thông hệ thống</div>
          <h1 className="page-title">Thông báo chung</h1>
          <p className="page-subtitle">
            Gửi thông báo hệ thống tới toàn bộ người dùng hoặc theo từng nhóm
            vai trò
          </p>
        </div>
      </div>

      <form className="ui-card" onSubmit={handleOpenConfirm}>
        <h3 style={{ fontSize: "1.05rem", marginBottom: "1rem" }}>
          <Megaphone
            size={18}
            style={{ verticalAlign: "-3px", marginRight: 6 }}
          />
          Soạn thông báo phát hành
        </h3>

        <div className="form-group">
          <label className="form-label" htmlFor="broadcast-target">
            Đối tượng nhận *
          </label>
          <select
            id="broadcast-target"
            className="form-select"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value as TargetRoleOption)}
            disabled={sending}
          >
            {TARGET_ROLE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <label className="form-label" htmlFor="broadcast-title">
              Tiêu đề *
            </label>
            <span
              style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}
            >
              {title.length}/{MAX_TITLE_LEN}
            </span>
          </div>
          <input
            id="broadcast-title"
            type="text"
            required
            maxLength={MAX_TITLE_LEN}
            className="form-input"
            placeholder="Nhập tiêu đề thông báo..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={sending}
          />
        </div>

        <div className="form-group">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <label className="form-label" htmlFor="broadcast-content">
              Nội dung *
            </label>
            <span
              style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}
            >
              {content.length}/{MAX_CONTENT_LEN}
            </span>
          </div>
          <textarea
            id="broadcast-content"
            required
            maxLength={MAX_CONTENT_LEN}
            className="form-textarea"
            rows={5}
            placeholder="Nhập nội dung chi tiết của thông báo..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            disabled={sending}
          />
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button
            type="submit"
            className="btn btn-teal"
            disabled={sending || isFormInvalid}
          >
            <Send size={16} /> Gửi thông báo
          </button>
        </div>
      </form>

      <ConfirmModal
        open={confirmOpen}
        variant="primary"
        title="Xác nhận gửi thông báo chung"
        description={`Bạn có chắc chắn muốn gửi thông báo "${trimmedTitle}" tới đối tượng: ${targetLabel}?`}
        confirmText="Xác nhận gửi"
        loading={sending}
        onConfirm={handleConfirmSend}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  );
}
