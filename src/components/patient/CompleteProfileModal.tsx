import { useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, FileHeart, X } from "lucide-react";
import { patientService, type PatientProfile } from "@/api/patientService";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";

interface CompleteProfileModalProps {
  open: boolean;
  mode: "onboarding" | "booking_required";
  onClose: () => void;
  onCompleted?: (profile: PatientProfile) => void;
}

export function CompleteProfileModal({
  open,
  mode,
  onClose,
  onCompleted,
}: CompleteProfileModalProps) {
  const { user, updateUser } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState<PatientProfile>({
    fullName: "",
    phone: "",
    gender: "MALE",
    dateOfBirth: "",
    email: user?.email || "",
    address: "",
    identityNumber: "",
    medicalHistory: "",
    allergies: "",
  });
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!form.fullName.trim()) {
      setErrorMsg("Vui lòng nhập họ và tên.");
      return;
    }

    setSaving(true);
    try {
      const payload: PatientProfile = {
        ...form,
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        email: (form.email || user?.email || "").trim(),
      };
      const saved = await patientService.createMyProfile(payload);
      const resolvedName = saved?.fullName || payload.fullName;

      updateUser({
        profileId: saved?.id ?? 0,
        username: resolvedName,
      });

      sessionStorage.removeItem("promptPatientProfile");
      toast.success("Hoàn thiện hồ sơ bệnh nhân thành công!");
      onCompleted?.(saved);
      onClose();
    } catch (err) {
      setErrorMsg(
        extractApiError(err, "Không thể tạo hồ sơ. Vui lòng kiểm tra lại."),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 28, 26, 0.55)",
        zIndex: 60,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
        overflowY: "auto",
      }}
    >
      <div
        className="ui-card"
        style={{
          width: "100%",
          maxWidth: 620,
          maxHeight: "92vh",
          overflowY: "auto",
          padding: "1.75rem",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "1rem",
            marginBottom: "1rem",
          }}
        >
          <div
            style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}
          >
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 10,
                background: "var(--color-primary-light)",
                color: "var(--color-primary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <FileHeart size={22} />
            </div>
            <div>
              <h2 style={{ fontSize: "1.25rem", margin: 0 }}>
                {mode === "booking_required"
                  ? "Cần hoàn thiện hồ sơ để đặt lịch"
                  : "Hãy hoàn thiện hồ sơ để đặt lịch nhanh chóng"}
              </h2>
              <p style={{ margin: "0.2rem 0 0", fontSize: "0.88rem" }}>
                {mode === "booking_required"
                  ? "Bạn cần tạo hồ sơ bệnh nhân trước khi tiếp tục đặt lịch khám."
                  : "Thông tin hồ sơ giúp phòng khám cấp số thứ tự và lưu bệnh án chính xác."}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Đóng"
          >
            <X size={20} />
          </button>
        </div>

        {errorMsg && (
          <div className="alert-banner alert-danger">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Họ và tên *</label>
              <input
                type="text"
                required
                className="form-input"
                placeholder="Nguyễn Văn A"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Số điện thoại *</label>
              <input
                type="tel"
                required
                className="form-input"
                placeholder="0901234567"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Giới tính *</label>
              <select
                className="form-select"
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                disabled={saving}
              >
                <option value="MALE">Nam</option>
                <option value="FEMALE">Nữ</option>
                <option value="OTHER">Khác</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Ngày sinh *</label>
              <input
                type="date"
                required
                className="form-input"
                value={form.dateOfBirth}
                onChange={(e) =>
                  setForm({ ...form, dateOfBirth: e.target.value })
                }
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Số CCCD / CMND</label>
              <input
                type="text"
                className="form-input"
                placeholder="079099001234"
                value={form.identityNumber || ""}
                onChange={(e) =>
                  setForm({ ...form, identityNumber: e.target.value })
                }
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Địa chỉ</label>
              <input
                type="text"
                className="form-input"
                placeholder="Số nhà, đường, phường/xã, quận/huyện..."
                value={form.address || ""}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                disabled={saving}
              />
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "0.75rem",
              marginTop: "0.75rem",
            }}
          >
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onClose}
              disabled={saving}
            >
              {mode === "booking_required" ? "Huỷ" : "Làm sau"}
            </button>
            <button type="submit" className="btn btn-teal" disabled={saving}>
              <CheckCircle2 size={17} />
              {saving ? "Đang lưu..." : "Lưu hồ sơ"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
