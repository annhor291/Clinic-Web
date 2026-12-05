import type { ReactNode } from "react";
import { UserCircle } from "lucide-react";
import { GuardianFieldsSection } from "@/components/patient/GuardianFieldsSection";
import {
  fieldErrorId,
  fieldId,
  type PatientFormErrors,
  type PatientFormField,
  type PatientFormValues,
} from "@/components/patient/patientFormModel";
import { isUnder14 } from "@/utils/guardian";

export const RELATIONSHIP_OPTIONS = [
  "Con",
  "Vợ / Chồng",
  "Cha / Mẹ",
  "Anh / Chị / Em",
  "Ông / Bà",
  "Người thân khác",
];

const GRID_STYLE = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
  gap: "0.9rem",
} as const;

const HINT_STYLE = {
  fontSize: "0.78rem",
  color: "var(--color-text-muted)",
  marginTop: 4,
} as const;

/**
 * Các ô nhập của hồ sơ bệnh nhân (variant "profile") hoặc người thân ("relative").
 * Ô bắt buộc, ô bị khóa giữ nguyên như trước:
 * - profile: email đăng nhập chỉ đọc.
 * - relative: mối quan hệ và email liên hệ chỉ nhập khi tạo mới, khóa khi cập nhật.
 */
export function PatientInfoFields({
  variant,
  isEditing,
  values,
  errors,
  onChange,
}: {
  variant: "profile" | "relative";
  isEditing: boolean;
  values: PatientFormValues;
  errors: PatientFormErrors;
  onChange: (
    field: PatientFormField,
    value: string,
    alsoClear?: PatientFormField[],
  ) => void;
}) {
  const under14 = isUnder14(values.dateOfBirth);

  const inputProps = (field: PatientFormField) => ({
    id: fieldId(field),
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? fieldErrorId(field) : undefined,
  });

  const errorLine = (field: PatientFormField) =>
    errors[field] ? (
      <div className="form-error" id={fieldErrorId(field)}>
        {errors[field]}
      </div>
    ) : null;

  const textField = (
    field: PatientFormField,
    label: ReactNode,
    type: "text" | "tel" = "text",
  ) => (
    <div className="form-group">
      <label className="form-label" htmlFor={fieldId(field)}>
        {label}
      </label>
      <input
        type={type}
        className="form-input"
        value={values[field]}
        onChange={(e) => onChange(field, e.target.value)}
        {...inputProps(field)}
      />
      {errorLine(field)}
    </div>
  );

  const emailLocked = variant === "profile" || isEditing;

  return (
    <>
      {variant === "profile" && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            marginBottom: "1rem",
            color: "var(--color-primary-dark)",
            fontWeight: 700,
          }}
        >
          <UserCircle size={20} />
          <span>Thông tin bệnh nhân</span>
        </div>
      )}

      <div style={GRID_STYLE}>
        {textField("fullName", "Họ và tên *")}

        {variant === "relative" && (
          <div className="form-group">
            <label className="form-label" htmlFor={fieldId("relationship")}>
              Mối quan hệ
            </label>
            {isEditing ? (
              <>
                <input
                  type="text"
                  className="form-input"
                  value={values.relationship || "Người thân"}
                  disabled
                  readOnly
                  {...inputProps("relationship")}
                />
                <div style={HINT_STYLE}>Không thể thay đổi sau khi tạo hồ sơ.</div>
              </>
            ) : (
              <select
                className="form-select"
                value={values.relationship}
                onChange={(e) => onChange("relationship", e.target.value)}
                {...inputProps("relationship")}
              >
                {RELATIONSHIP_OPTIONS.map((rel) => (
                  <option key={rel} value={rel}>
                    {rel}
                  </option>
                ))}
              </select>
            )}
            {errorLine("relationship")}
          </div>
        )}

        {textField("phone", "Số điện thoại *", "tel")}

        <div className="form-group">
          <label className="form-label" htmlFor={fieldId("dateOfBirth")}>
            Ngày sinh *
          </label>
          <input
            type="date"
            className="form-input"
            value={values.dateOfBirth}
            onChange={(e) =>
              onChange("dateOfBirth", e.target.value, ["identityNumber"])
            }
            {...inputProps("dateOfBirth")}
          />
          {errorLine("dateOfBirth")}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor={fieldId("gender")}>
            Giới tính
          </label>
          <select
            className="form-select"
            value={values.gender}
            onChange={(e) => onChange("gender", e.target.value)}
            {...inputProps("gender")}
          >
            <option value="MALE">Nam</option>
            <option value="FEMALE">Nữ</option>
            <option value="OTHER">Khác</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor={fieldId("identityNumber")}>
            Số định danh (CCCD/CMND){under14 ? "" : " *"}
          </label>
          <input
            type="text"
            className="form-input"
            value={values.identityNumber}
            onChange={(e) => onChange("identityNumber", e.target.value)}
            placeholder={
              under14 ? "Nếu trẻ đã có số định danh thì nhập" : "9 hoặc 12 chữ số"
            }
            {...inputProps("identityNumber")}
          />
          {under14 && (
            <div style={HINT_STYLE}>Nếu trẻ đã có số định danh thì nhập</div>
          )}
          {errorLine("identityNumber")}
        </div>

        {textField("insuranceNumber", "Số thẻ BHYT")}

        <div className="form-group">
          <label className="form-label" htmlFor={fieldId("email")}>
            {variant === "profile" ? "Email" : "Email liên hệ"}
          </label>
          <input
            type="email"
            className="form-input"
            value={values.email}
            onChange={(e) => onChange("email", e.target.value)}
            disabled={emailLocked}
            readOnly={emailLocked}
            {...inputProps("email")}
          />
          {variant === "profile" ? (
            <div style={HINT_STYLE}>Email đăng nhập, không đổi ở đây</div>
          ) : (
            isEditing && (
              <div style={HINT_STYLE}>Không thể thay đổi sau khi tạo hồ sơ.</div>
            )
          )}
          {errorLine("email")}
        </div>

        {textField("address", "Địa chỉ *")}
      </div>

      {under14 && (
        <GuardianFieldsSection
          guardianFullName={values.guardianFullName}
          guardianRelationship={values.guardianRelationship}
          guardianPhone={values.guardianPhone}
          guardianEmail={values.guardianEmail}
          guardianIdentityNumber={values.guardianIdentityNumber}
          onChangeField={(field, value) => onChange(field, value)}
          errors={errors}
          idFor={fieldId}
        />
      )}

      <div style={{ ...GRID_STYLE, marginTop: "0.9rem" }}>
        {textField("medicalHistory", "Tiền sử bệnh")}
        {textField("allergies", "Dị ứng")}
      </div>
    </>
  );
}
