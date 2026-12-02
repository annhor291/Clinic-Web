import { useEffect, useState, type FormEvent } from "react";
import {
  patientService,
  type RelativeItem,
  type RelativePayload,
} from "@/api/patientService";
import { extractApiError } from "@/utils/apiError";
import { GuardianFieldsSection } from "@/components/patient/GuardianFieldsSection";
import {
  isUnder14,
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

// Form thêm / sửa hồ sơ người thân (chuyển nguyên từ form inline của RelativesPage).
// relative = null → thêm mới; có relative → sửa (mối quan hệ và email liên hệ bị khóa).
export function RelativeForm({
  relative,
  onSaved,
  onCancel,
}: {
  relative: RelativeItem | null;
  onSaved: (saved: RelativeItem) => void;
  onCancel: () => void;
}) {
  const isEditing = Boolean(relative?.id);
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

  const under14 = isUnder14(dateOfBirth);

  // Nạp dữ liệu người thân vào form khi sửa (để trống khi thêm mới)
  useEffect(() => {
    const item = relative;
    setFullName(item?.fullName || "");
    setRelationship(item ? item.relationshipLabel || "" : "Con");
    setPhone(item?.phone || "");
    setDateOfBirth(item?.dateOfBirth?.slice(0, 10) || "");
    setGender(item?.gender || "MALE");
    setIdentityNumber(
      item?.identityNumber || item?.identityCard || item?.cccd || "",
    );
    setInsuranceNumber(item?.insuranceNumber || "");
    setEmail(item?.contactEmail || "");
    setAddress(item?.address || "");
    setMedicalHistory(item?.medicalNotes || "");
    setAllergies(item?.allergies || "");
    setGuardianFullName(item?.guardianFullName || "");
    setGuardianRelationship(item?.guardianRelationship || "");
    setGuardianPhone(item?.guardianPhone || "");
    setGuardianEmail(item?.guardianEmail || "");
    setGuardianIdentityNumber(item?.guardianIdentityNumber || "");
    setFieldErrors({});
    setFormError(null);
  }, [relative]);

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

    // Trường văn bản tùy chọn bị xoá trắng: khi CẬP NHẬT gửi "" (BE coi "" là xoá giá
    // trị cũ, còn null là giữ nguyên); khi TẠO mới vẫn gửi null như trước.
    const clearable = (value: string) =>
      isEditing ? (normalizeNullableString(value) ?? "") : normalizeNullableString(value);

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
      identityNumber: clearable(identityNumber),
      insuranceNumber: clearable(insuranceNumber),
      address: address.trim(),
      medicalNotes: medicalHistory.trim(),
      allergies: allergies.trim(),
      guardianFullName: under14 ? clearable(guardianFullName)
        : null,
      guardianRelationship: under14 ? clearable(guardianRelationship)
        : null,
      guardianPhone: under14 ? clearable(guardianPhone) : null,
      guardianEmail: under14 ? clearable(guardianEmail) : null,
      guardianIdentityNumber: under14 ? clearable(guardianIdentityNumber)
        : null,
    };

    setSubmitting(true);
    try {
      const saved = relative?.id
        ? await patientService.updateRelative(relative.id, payload)
        : await patientService.createRelative(payload);
      onSaved(saved);
    } catch (err) {
      setFormError(extractApiError(err, "Không thể lưu hồ sơ người thân."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="ui-card" noValidate>
      {formError && <div className="alert-banner alert-danger">{formError}</div>}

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
          {isEditing ? (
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
            disabled={isEditing}
            readOnly={isEditing}
          />
          {isEditing && (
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
          onClick={onCancel}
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
  );
}
