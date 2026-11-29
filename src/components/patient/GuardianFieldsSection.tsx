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
  onChangeField: (
    field:
      | "guardianFullName"
      | "guardianRelationship"
      | "guardianPhone"
      | "guardianEmail"
      | "guardianIdentityNumber",
    value: string,
  ) => void;
  errors: GuardianFormErrors;
}

export function GuardianFieldsSection({
  guardianFullName,
  guardianRelationship,
  guardianPhone,
  guardianEmail,
  guardianIdentityNumber,
  onChangeField,
  errors,
}: GuardianFieldsSectionProps) {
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
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "0.75rem",
        }}
      >
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Họ tên người giám hộ</label>
          <input
            type="text"
            className="form-input"
            value={guardianFullName}
            onChange={(e) => onChangeField("guardianFullName", e.target.value)}
            placeholder="Nhập họ tên người giám hộ"
          />
          {errors.guardianFullName && (
            <div className="form-error">{errors.guardianFullName}</div>
          )}
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Quan hệ với người bệnh</label>
          <input
            type="text"
            list="guardian-relationship-options"
            className="form-input"
            value={guardianRelationship}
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
            <div className="form-error">{errors.guardianRelationship}</div>
          )}
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Số điện thoại người giám hộ</label>
          <input
            type="tel"
            className="form-input"
            value={guardianPhone}
            onChange={(e) => onChangeField("guardianPhone", e.target.value)}
            placeholder="10–11 chữ số"
          />
          {errors.guardianPhone && (
            <div className="form-error">{errors.guardianPhone}</div>
          )}
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Email người giám hộ</label>
          <input
            type="email"
            className="form-input"
            value={guardianEmail}
            onChange={(e) => onChangeField("guardianEmail", e.target.value)}
            placeholder="email@example.com"
          />
          {errors.guardianEmail && (
            <div className="form-error">{errors.guardianEmail}</div>
          )}
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Số CCCD/CMND của người giám hộ</label>
          <input
            type="text"
            className="form-input"
            value={guardianIdentityNumber}
            onChange={(e) =>
              onChangeField("guardianIdentityNumber", e.target.value)
            }
            placeholder="9 hoặc 12 chữ số"
          />
          {errors.guardianIdentityNumber && (
            <div className="form-error">{errors.guardianIdentityNumber}</div>
          )}
        </div>
      </div>
    </div>
  );
}
