import type { GuardianFormErrors } from "@/utils/guardian";

const GUARDIAN_RELATION_SUGGESTIONS = [
  "Cha",
  "Mẹ",
  "Ông",
  "Bà",
  "Người giám hộ khác",
];

interface GuardianFieldsSectionProps {
  guardianFullName: string;
  guardianRelationship: string;
  guardianPhone: string;
  guardianEmail: string;
  guardianIdentityNumber: string;
  onChangeField: (field: GuardianField, value: string) => void;
  errors: GuardianFormErrors;
  // Tùy chọn: id cho từng ô (để form đưa con trỏ về ô lỗi, gắn nhãn và thông báo lỗi)
  idFor?: (field: GuardianField) => string;
}

type GuardianField =
  | "guardianFullName"
  | "guardianRelationship"
  | "guardianPhone"
  | "guardianEmail"
  | "guardianIdentityNumber";

export function GuardianFieldsSection({
  guardianFullName,
  guardianRelationship,
  guardianPhone,
  guardianEmail,
  guardianIdentityNumber,
  onChangeField,
  errors,
  idFor,
}: GuardianFieldsSectionProps) {
  // Thuộc tính truy cập cho một ô: id, aria-invalid, aria-describedby tới dòng lỗi
  const a11y = (field: GuardianField) => {
    const id = idFor?.(field);
    return {
      id,
      "aria-invalid": errors[field] ? true : undefined,
      "aria-describedby": id && errors[field] ? `${id}-error` : undefined,
    };
  };
  const errorId = (field: GuardianField) => {
    const id = idFor?.(field);
    return id ? `${id}-error` : undefined;
  };
  return (
    <div
      style={{
        marginTop: "0.75rem",
        padding: "0.9rem",
        borderRadius: "var(--radius-md)",
        border: "1px solid var(--color-border)",
        background: "var(--color-surface-subtle)",
      }}
    >
      <div
        style={{
          fontWeight: 700,
          fontSize: "0.95rem",
          marginBottom: "0.25rem",
        }}
      >
        Người giám hộ
      </div>

      <p
        style={{
          fontSize: "0.82rem",
          color: "var(--color-text-muted)",
          marginBottom: "0.75rem",
        }}
      >
        Phòng khám sẽ liên hệ người giám hộ để xác nhận lịch khám của trẻ.
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
          gap: "0.75rem",
        }}
      >
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label" htmlFor={idFor?.("guardianFullName")}>
            Họ tên người giám hộ
          </label>
          <input
            type="text"
            className="form-input"
            value={guardianFullName}
            {...a11y("guardianFullName")}
            onChange={(e) => onChangeField("guardianFullName", e.target.value)}
            placeholder="Nhập họ tên người giám hộ"
          />
          {errors.guardianFullName && (
            <div className="form-error" id={errorId("guardianFullName")}>
              {errors.guardianFullName}
            </div>
          )}
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label" htmlFor={idFor?.("guardianRelationship")}>
            Quan hệ với người bệnh
          </label>
          <input
            type="text"
            list="guardian-relationship-options"
            className="form-input"
            value={guardianRelationship}
            {...a11y("guardianRelationship")}
            onChange={(e) =>
              onChangeField("guardianRelationship", e.target.value)
            }
            placeholder="Cha / Mẹ / Ông / Bà / Người giám hộ khác"
          />
          <datalist id="guardian-relationship-options">
            {GUARDIAN_RELATION_SUGGESTIONS.map((rel) => (
              <option key={rel} value={rel} />
            ))}
          </datalist>
          {errors.guardianRelationship && (
            <div className="form-error" id={errorId("guardianRelationship")}>
              {errors.guardianRelationship}
            </div>
          )}
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label" htmlFor={idFor?.("guardianPhone")}>
            Số điện thoại người giám hộ
          </label>
          <input
            type="tel"
            className="form-input"
            value={guardianPhone}
            {...a11y("guardianPhone")}
            onChange={(e) => onChangeField("guardianPhone", e.target.value)}
            placeholder="10–11 chữ số"
          />
          {errors.guardianPhone && (
            <div className="form-error" id={errorId("guardianPhone")}>
              {errors.guardianPhone}
            </div>
          )}
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label" htmlFor={idFor?.("guardianEmail")}>
            Email người giám hộ
          </label>
          <input
            type="email"
            className="form-input"
            value={guardianEmail}
            {...a11y("guardianEmail")}
            onChange={(e) => onChangeField("guardianEmail", e.target.value)}
            placeholder="email@example.com"
          />
          {errors.guardianEmail && (
            <div className="form-error" id={errorId("guardianEmail")}>
              {errors.guardianEmail}
            </div>
          )}
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label" htmlFor={idFor?.("guardianIdentityNumber")}>
            Số CCCD/CMND của người giám hộ
          </label>
          <input
            type="text"
            className="form-input"
            value={guardianIdentityNumber}
            {...a11y("guardianIdentityNumber")}
            onChange={(e) =>
              onChangeField("guardianIdentityNumber", e.target.value)
            }
            placeholder="9 hoặc 12 chữ số"
          />
          {errors.guardianIdentityNumber && (
            <div className="form-error" id={errorId("guardianIdentityNumber")}>
              {errors.guardianIdentityNumber}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
