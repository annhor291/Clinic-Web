import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, FileHeart, X } from "lucide-react";
import { patientService, type PatientProfile } from "@/api/patientService";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";
import { GuardianFieldsSection } from "@/components/patient/GuardianFieldsSection";
import { validatePhone } from "@/components/patient/patientFormModel";
import {
  isUnder14,
  normalizeNullableString,
  validateProfileWithGuardian,
  type GuardianFormErrors,
} from "@/utils/guardian";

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
    medicalNotes: "",
    allergies: "",
    guardianFullName: "",
    guardianRelationship: "",
    guardianPhone: "",
    guardianEmail: "",
    guardianIdentityNumber: "",
  });
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string | undefined> & GuardianFormErrors
  >({});

  useEffect(() => {
    if (open && user?.email) {
      setForm((prev) => ({ ...prev, email: prev.email || user.email }));
    }
  }, [open, user?.email]);

  if (!open) return null;

  const under14 = isUnder14(form.dateOfBirth);

  const handleGuardianChange = (
    field:
      | "guardianFullName"
      | "guardianRelationship"
      | "guardianPhone"
      | "guardianEmail"
      | "guardianIdentityNumber",
    value: string,
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    setErrorMsg(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const errs: Record<string, string | undefined> & GuardianFormErrors = {};
    if (!form.fullName.trim()) {
      errs.fullName = "Vui lòng nhập họ và tên.";
    }
    // Cùng quy tắc SĐT với form hồ sơ (patientFormModel.validatePhone)
    const phoneError = validatePhone(form.phone);
    if (phoneError) {
      errs.phone = phoneError;
    }
    if (!form.dateOfBirth) {
      errs.dateOfBirth = "Vui lòng chọn ngày sinh.";
    }

    const guardianErrs = validateProfileWithGuardian({
      dateOfBirth: form.dateOfBirth,
      identityNumber: form.identityNumber || "",
      guardianFullName: form.guardianFullName || "",
      guardianRelationship: form.guardianRelationship || "",
      guardianPhone: form.guardianPhone || "",
      guardianEmail: form.guardianEmail || "",
      guardianIdentityNumber: form.guardianIdentityNumber || "",
    });
    Object.assign(errs, guardianErrs);

    setFieldErrors(errs);
    if (Object.keys(errs).some((k) => Boolean(errs[k]))) {
      return;
    }

    setSaving(true);
    try {
      const trimmedAddress = (form.address || "").trim();
      const payload: PatientProfile = {
        ...form,
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        email: (form.email || user?.email || "").trim(),
        address: trimmedAddress || undefined,
        identityNumber: normalizeNullableString(form.identityNumber),
        guardianFullName: under14
          ? normalizeNullableString(form.guardianFullName)
          : null,
        guardianRelationship: under14
          ? normalizeNullableString(form.guardianRelationship)
          : null,
        guardianPhone: under14
          ? normalizeNullableString(form.guardianPhone)
          : null,
        guardianEmail: under14
          ? normalizeNullableString(form.guardianEmail)
          : null,
        guardianIdentityNumber: under14
          ? normalizeNullableString(form.guardianIdentityNumber)
          : null,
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

        <form onSubmit={handleSubmit} noValidate>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Họ và tên *</label>
              <input
                type="text"
                required
                className="form-input"
                placeholder="Nguyễn Văn A"
                value={form.fullName}
                onChange={(e) => {
                  setForm({ ...form, fullName: e.target.value });
                  setFieldErrors((p) => ({ ...p, fullName: undefined }));
                }}
                disabled={saving}
              />
              {fieldErrors.fullName && (
                <div className="form-error">{fieldErrors.fullName}</div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Số điện thoại *</label>
              <input
                type="tel"
                required
                className="form-input"
                placeholder="0901234567"
                value={form.phone}
                onChange={(e) => {
                  setForm({ ...form, phone: e.target.value });
                  setFieldErrors((p) => ({ ...p, phone: undefined }));
                }}
                disabled={saving}
              />
              {fieldErrors.phone && (
                <div className="form-error">{fieldErrors.phone}</div>
              )}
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
                onChange={(e) => {
                  setForm({ ...form, dateOfBirth: e.target.value });
                  setFieldErrors((p) => ({
                    ...p,
                    dateOfBirth: undefined,
                    identityNumber: undefined,
                  }));
                }}
                disabled={saving}
              />
              {fieldErrors.dateOfBirth && (
                <div className="form-error">{fieldErrors.dateOfBirth}</div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">
                Số định danh (CCCD/CMND){under14 ? "" : " *"}
              </label>
              <input
                type="text"
                className="form-input"
                placeholder={
                  under14
                    ? "Nếu trẻ đã có số định danh thì nhập"
                    : "079099001234"
                }
                value={form.identityNumber || ""}
                onChange={(e) => {
                  setForm({ ...form, identityNumber: e.target.value });
                  setFieldErrors((p) => ({ ...p, identityNumber: undefined }));
                }}
                disabled={saving}
              />
              {under14 && (
                <div
                  style={{
                    fontSize: "0.78rem",
                    color: "var(--color-text-muted)",
                    marginTop: 4,
                  }}
                >
                  Nếu trẻ đã có số định danh thì nhập
                </div>
              )}
              {fieldErrors.identityNumber && (
                <div className="form-error">{fieldErrors.identityNumber}</div>
              )}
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

          {under14 && (
            <GuardianFieldsSection
              guardianFullName={form.guardianFullName || ""}
              guardianRelationship={form.guardianRelationship || ""}
              guardianPhone={form.guardianPhone || ""}
              guardianEmail={form.guardianEmail || ""}
              guardianIdentityNumber={form.guardianIdentityNumber || ""}
              onChangeField={handleGuardianChange}
              errors={fieldErrors}
            />
          )}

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
              {mode === "booking_required" ? "Hủy" : "Làm sau"}
            </button>
            <button type="submit" className="btn btn-primary-action" disabled={saving}>
              <CheckCircle2 size={17} />
              {saving ? "Đang lưu..." : "Lưu hồ sơ"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
