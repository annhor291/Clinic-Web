import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2, Users, X } from "lucide-react";
import {
  patientService,
  type RelativeItem,
  type RelativePayload,
} from "@/api/patientService";
import { useToast } from "@/components/common/useToast";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { extractApiError } from "@/utils/apiError";
import { GuardianFieldsSection } from "@/components/patient/GuardianFieldsSection";
import {
  isUnder14,
  needsGuardianSupplement,
  normalizeNullableString,
  validateProfileWithGuardian,
  type GuardianFormErrors,
} from "@/utils/guardian";

const RELATIONSHIP_OPTIONS = [
  "Con",
  "Vợ / Chồng",
  "Cha / Mẹ",
  "Anh / Chị / Em",
  "Ông / Bà",
  "Người thân khác",
];

function formatGender(g?: string): string {
  if (g === "MALE") return "Nam";
  if (g === "FEMALE") return "Nữ";
  return g || "Khác";
}

export function RelativesPage() {
  const toast = useToast();

  const [relatives, setRelatives] = useState<RelativeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<RelativeItem | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string | undefined> & GuardianFormErrors
  >({});
  const [submitting, setSubmitting] = useState(false);

  const [fullName, setFullName] = useState("");
  const [relationship, setRelationship] = useState("Con");
  const [phone, setPhone] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("MALE");
  const [identityNumber, setIdentityNumber] = useState("");
  const [insuranceNumber, setInsuranceNumber] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [medicalHistory, setMedicalHistory] = useState("");
  const [allergies, setAllergies] = useState("");

  const [guardianFullName, setGuardianFullName] = useState("");
  const [guardianRelationship, setGuardianRelationship] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [guardianEmail, setGuardianEmail] = useState("");
  const [guardianIdentityNumber, setGuardianIdentityNumber] = useState("");

  const [deletingTarget, setDeletingTarget] = useState<RelativeItem | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);

  const loadRelatives = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await patientService.getRelatives();
      setRelatives(list);
    } catch (err) {
      setErrorMsg(
        extractApiError(err, "Không thể tải danh sách hồ sơ người thân."),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRelatives();
  }, [loadRelatives]);

  const under14 = isUnder14(dateOfBirth);

  const openCreateForm = () => {
    setEditingItem(null);
    setFullName("");
    setRelationship("Con");
    setPhone("");
    setDateOfBirth("");
    setGender("MALE");
    setIdentityNumber("");
    setInsuranceNumber("");
    setEmail("");
    setAddress("");
    setMedicalHistory("");
    setAllergies("");
    setGuardianFullName("");
    setGuardianRelationship("");
    setGuardianPhone("");
    setGuardianEmail("");
    setGuardianIdentityNumber("");
    setFieldErrors({});
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (item: RelativeItem) => {
    setEditingItem(item);
    setFullName(item.fullName || "");
    setRelationship(item.relationshipLabel || "");
    setPhone(item.phone || "");
    setDateOfBirth(item.dateOfBirth?.slice(0, 10) || "");
    setGender(item.gender || "MALE");
    setIdentityNumber(
      item.identityNumber || item.identityCard || item.cccd || "",
    );
    setInsuranceNumber(item.insuranceNumber || "");
    setEmail(item.contactEmail || "");
    setAddress(item.address || "");
    setMedicalHistory(item.medicalNotes || "");
    setAllergies(item.allergies || "");
    setGuardianFullName(item.guardianFullName || "");
    setGuardianRelationship(item.guardianRelationship || "");
    setGuardianPhone(item.guardianPhone || "");
    setGuardianEmail(item.guardianEmail || "");
    setGuardianIdentityNumber(item.guardianIdentityNumber || "");
    setFieldErrors({});
    setFormError(null);
    setFormOpen(true);
  };

  const handleGuardianChange = (
    field:
      | "guardianFullName"
      | "guardianRelationship"
      | "guardianPhone"
      | "guardianEmail"
      | "guardianIdentityNumber",
    value: string,
  ) => {
    if (field === "guardianFullName") setGuardianFullName(value);
    if (field === "guardianRelationship") setGuardianRelationship(value);
    if (field === "guardianPhone") setGuardianPhone(value);
    if (field === "guardianEmail") setGuardianEmail(value);
    if (field === "guardianIdentityNumber") setGuardianIdentityNumber(value);

    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    setFormError(null);
  };

  const validate = (): boolean => {
    const errs: Record<string, string | undefined> & GuardianFormErrors = {};
    if (!fullName.trim()) {
      errs.fullName = "Vui lòng nhập họ và tên.";
    }
    if (!phone.trim()) {
      errs.phone = "Vui lòng nhập số điện thoại.";
    } else if (!/^0\d{9,10}$/.test(phone.trim())) {
      errs.phone = "Số điện thoại phải gồm 10–11 chữ số.";
    }
    if (!dateOfBirth) {
      errs.dateOfBirth = "Vui lòng chọn ngày sinh.";
    }
    if (!address.trim()) {
      errs.address = "Vui lòng nhập địa chỉ.";
    }

    const guardianErrs = validateProfileWithGuardian({
      dateOfBirth,
      identityNumber,
      guardianFullName,
      guardianRelationship,
      guardianPhone,
      guardianEmail,
      guardianIdentityNumber,
    });

    Object.assign(errs, guardianErrs);
    setFieldErrors(errs);
    return Object.keys(errs).some((k) => Boolean(errs[k])) === false;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!validate()) return;

    const isEditing = Boolean(editingItem?.id);
    const payload: RelativePayload = {
      fullName: fullName.trim(),
      // BE chỉ nhận mối quan hệ và email liên hệ khi tạo mới
      ...(isEditing
        ? {}
        : {
            relationshipLabel: relationship.trim() || "Người thân",
            contactEmail: email.trim() || undefined,
          }),
      phone: phone.trim(),
      dateOfBirth,
      gender,
      identityNumber: normalizeNullableString(identityNumber),
      insuranceNumber: normalizeNullableString(insuranceNumber),
      address: address.trim(),
      medicalNotes: medicalHistory.trim(),
      allergies: allergies.trim(),
      guardianFullName: under14
        ? normalizeNullableString(guardianFullName)
        : null,
      guardianRelationship: under14
        ? normalizeNullableString(guardianRelationship)
        : null,
      guardianPhone: under14 ? normalizeNullableString(guardianPhone) : null,
      guardianEmail: under14 ? normalizeNullableString(guardianEmail) : null,
      guardianIdentityNumber: under14
        ? normalizeNullableString(guardianIdentityNumber)
        : null,
    };

    setSubmitting(true);
    try {
      if (editingItem?.id) {
        await patientService.updateRelative(editingItem.id, payload);
        toast.success("Đã cập nhật hồ sơ người thân.");
      } else {
        await patientService.createRelative(payload);
        toast.success("Đã thêm hồ sơ người thân.");
      }
      setFormOpen(false);
      await loadRelatives();
    } catch (err) {
      setFormError(extractApiError(err, "Không thể lưu hồ sơ người thân."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTarget) return;
    setDeleting(true);
    try {
      await patientService.deleteRelative(deletingTarget.id);
      toast.success("Đã xóa hồ sơ người thân.");
      setDeletingTarget(null);
      await loadRelatives();
    } catch (err) {
      toast.error(extractApiError(err, "Không thể xóa hồ sơ người thân."));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Quản lý hồ sơ liên kết</div>
          <h1 className="page-title">Hồ sơ người thân</h1>
          <p className="page-subtitle">
            Tạo và quản lý hồ sơ cho người thân để đặt lịch khám nhanh chóng
          </p>
        </div>

        <button type="button" className="btn btn-teal" onClick={openCreateForm}>
          <Plus size={16} /> Thêm người thân
        </button>
      </div>

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

      {formOpen && (
        <div className="ui-card" style={{ marginBottom: "1.25rem" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "1rem",
            }}
          >
            <h3 style={{ fontSize: "1.08rem", margin: 0 }}>
              {editingItem
                ? `Chỉnh sửa hồ sơ: ${editingItem.fullName}`
                : "Thêm hồ sơ người thân mới"}
            </h3>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setFormOpen(false)}
              aria-label="Đóng biểu mẫu"
            >
              <X size={18} />
            </button>
          </div>

          {formError && (
            <div className="alert-banner alert-danger">{formError}</div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "0.85rem",
              }}
            >
              <div className="form-group">
                <label className="form-label">Họ và tên *</label>
                <input
                  type="text"
                  className="form-input"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setFieldErrors((p) => ({ ...p, fullName: undefined }));
                  }}
                />
                {fieldErrors.fullName && (
                  <div className="form-error">{fieldErrors.fullName}</div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Mối quan hệ</label>
                {editingItem ? (
                  <>
                    <input
                      type="text"
                      className="form-input"
                      value={relationship || "Người thân"}
                      disabled
                      readOnly
                    />
                    <div
                      style={{
                        fontSize: "0.78rem",
                        color: "var(--color-text-muted)",
                        marginTop: 4,
                      }}
                    >
                      Không thể thay đổi sau khi tạo hồ sơ.
                    </div>
                  </>
                ) : (
                  <select
                    className="form-select"
                    value={relationship}
                    onChange={(e) => setRelationship(e.target.value)}
                  >
                    {RELATIONSHIP_OPTIONS.map((rel) => (
                      <option key={rel} value={rel}>
                        {rel}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Số điện thoại *</label>
                <input
                  type="tel"
                  className="form-input"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setFieldErrors((p) => ({ ...p, phone: undefined }));
                  }}
                />
                {fieldErrors.phone && (
                  <div className="form-error">{fieldErrors.phone}</div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Ngày sinh *</label>
                <input
                  type="date"
                  className="form-input"
                  value={dateOfBirth}
                  onChange={(e) => {
                    setDateOfBirth(e.target.value);
                    setFieldErrors((p) => ({
                      ...p,
                      dateOfBirth: undefined,
                      identityNumber: undefined,
                    }));
                  }}
                />
                {fieldErrors.dateOfBirth && (
                  <div className="form-error">{fieldErrors.dateOfBirth}</div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Giới tính</label>
                <select
                  className="form-select"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                >
                  <option value="MALE">Nam</option>
                  <option value="FEMALE">Nữ</option>
                  <option value="OTHER">Khác</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">
                  Số định danh (CCCD/CMND){under14 ? "" : " *"}
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={identityNumber}
                  onChange={(e) => {
                    setIdentityNumber(e.target.value);
                    setFieldErrors((p) => ({
                      ...p,
                      identityNumber: undefined,
                    }));
                  }}
                  placeholder={
                    under14
                      ? "Nếu trẻ đã có số định danh thì nhập"
                      : "9 hoặc 12 chữ số"
                  }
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
                <label className="form-label">Số thẻ BHYT</label>
                <input
                  type="text"
                  className="form-input"
                  value={insuranceNumber}
                  onChange={(e) => setInsuranceNumber(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email liên hệ</label>
                <input
                  type="email"
                  className="form-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={Boolean(editingItem)}
                  readOnly={Boolean(editingItem)}
                />
                {editingItem && (
                  <div
                    style={{
                      fontSize: "0.78rem",
                      color: "var(--color-text-muted)",
                      marginTop: 4,
                    }}
                  >
                    Không thể thay đổi sau khi tạo hồ sơ.
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Địa chỉ *</label>
                <input
                  type="text"
                  className="form-input"
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    setFieldErrors((p) => ({ ...p, address: undefined }));
                  }}
                />
                {fieldErrors.address && (
                  <div className="form-error">{fieldErrors.address}</div>
                )}
              </div>
            </div>

            {under14 && (
              <GuardianFieldsSection
                guardianFullName={guardianFullName}
                guardianRelationship={guardianRelationship}
                guardianPhone={guardianPhone}
                guardianEmail={guardianEmail}
                guardianIdentityNumber={guardianIdentityNumber}
                onChangeField={handleGuardianChange}
                errors={fieldErrors}
              />
            )}

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "0.85rem",
                marginTop: "0.85rem",
              }}
            >
              <div className="form-group">
                <label className="form-label">Tiền sử bệnh</label>
                <input
                  type="text"
                  className="form-input"
                  value={medicalHistory}
                  onChange={(e) => setMedicalHistory(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Dị ứng</label>
                <input
                  type="text"
                  className="form-input"
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                />
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "0.5rem",
                marginTop: "0.75rem",
              }}
            >
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setFormOpen(false)}
                disabled={submitting}
              >
                Hủy
              </button>
              <button
                type="submit"
                className="btn btn-teal"
                disabled={submitting}
              >
                {submitting ? "Đang lưu..." : "Lưu hồ sơ"}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))",
            gap: "1rem",
          }}
        >
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="ui-card">
              <div
                className="skeleton-line"
                style={{ width: "55%", height: 22, marginBottom: 10 }}
              />
              <div className="skeleton-line" style={{ width: "80%" }} />
            </div>
          ))}
        </div>
      ) : relatives.length === 0 ? (
        <div className="ui-card state-box">
          <Users size={36} />
          <h3>Chưa có hồ sơ người thân nào</h3>
          <p>Nhấn "Thêm người thân" để tạo hồ sơ khám cho gia đình.</p>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
            gap: "1rem",
          }}
        >
          {relatives.map((rel) => {
            const needGuardian = needsGuardianSupplement(rel);

            return (
              <div key={rel.id} className="ui-card">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "0.5rem",
                    marginBottom: "0.5rem",
                  }}
                >
                  <div>
                    <h3 style={{ fontSize: "1.05rem", marginBottom: "0.2rem" }}>
                      {rel.fullName}
                    </h3>
                    <span className="ui-badge ui-badge-info">
                      {rel.relationshipLabel || "Người thân"}
                    </span>
                  </div>

                  <div style={{ display: "flex", gap: "0.35rem" }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => openEditForm(rel)}
                      title="Chỉnh sửa"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setDeletingTarget(rel)}
                      title="Xóa"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <div
                  style={{
                    fontSize: "0.86rem",
                    color: "var(--color-text-muted)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.25rem",
                  }}
                >
                  <div>
                    SĐT: <strong>{rel.phone || "—"}</strong>
                  </div>
                  {rel.dateOfBirth && (
                    <div>
                      Ngày sinh: <strong>{rel.dateOfBirth.slice(0, 10)}</strong>
                    </div>
                  )}
                  <div>
                    Giới tính: <strong>{formatGender(rel.gender)}</strong>
                  </div>
                  {rel.address && (
                    <div>
                      Địa chỉ: <strong>{rel.address}</strong>
                    </div>
                  )}
                </div>

                {needGuardian && (
                  <div
                    className="alert-banner alert-warning"
                    style={{
                      marginTop: "0.75rem",
                      marginBottom: 0,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "0.5rem",
                    }}
                  >
                    <span style={{ fontSize: "0.82rem" }}>
                      Cần bổ sung thông tin người giám hộ trước khi đặt lịch
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => openEditForm(rel)}
                    >
                      Bổ sung
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deletingTarget)}
        variant="danger"
        title="Xóa hồ sơ người thân"
        description={`Bạn có chắc muốn xóa hồ sơ của ${deletingTarget?.fullName || ""}?`}
        confirmText="Xóa"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeletingTarget(null)}
      />
    </div>
  );
}
