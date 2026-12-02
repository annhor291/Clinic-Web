import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Check,
  User,
  UserCheck,
  Users,
} from "lucide-react";
import type { PatientProfile } from "@/api/patientService";
import { needsGuardianSupplement } from "@/utils/guardian";

interface ProfileSelectorStepProps {
  myProfile: PatientProfile | null;
  relatives: PatientProfile[];
  loadError: string | null;
  isSubmitting: boolean;
  onStart: (patientId: number | null) => void;
}

function calculateAge(dob?: string): number | null {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age >= 0 ? age : null;
}

export function ProfileSelectorStep({
  myProfile,
  relatives,
  loadError,
  isSubmitting,
  onStart,
}: ProfileSelectorStepProps) {
  const isMyProfileBlocked =
    myProfile != null && needsGuardianSupplement(myProfile);
  const firstValidRelative = relatives.find(
    (r) => r.id != null && !needsGuardianSupplement(r),
  );

  const defaultChoice =
    myProfile?.id != null && !isMyProfileBlocked
      ? String(myProfile.id)
      : firstValidRelative?.id != null
        ? String(firstValidRelative.id)
        : "ANONYMOUS";

  const [selectedValue, setSelectedValue] = useState<string>(defaultChoice);

  const handleConfirm = () => {
    if (selectedValue === "ANONYMOUS") {
      onStart(null);
    } else {
      onStart(Number(selectedValue));
    }
  };

  return (
    <div className="ui-card" style={{ padding: "1.75rem" }}>
      <div className="page-eyebrow">Bước chuẩn bị</div>
      <h1 style={{ fontSize: "1.45rem", marginBottom: "0.4rem" }}>
        Bạn đang tìm chuyên khoa cho ai?
      </h1>
      <p style={{ fontSize: "0.98rem", marginBottom: "1.35rem" }}>
        Chọn hồ sơ có sẵn để hệ thống tự động nhận diện độ tuổi, hoặc chọn khám
        ẩn danh.
      </p>

      {loadError && (
        <div
          className="alert-banner alert-warning"
          style={{ marginBottom: "1.25rem" }}
        >
          <AlertCircle size={19} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <div>{loadError}</div>
            <div style={{ fontSize: "0.85rem", marginTop: 2 }}>
              Bạn vẫn có thể tiếp tục bằng chế độ không cần hồ sơ bên dưới.
            </div>
          </div>
        </div>
      )}

      <div
        role="radiogroup"
        aria-label="Chọn người cần gợi ý chuyên khoa"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "0.75rem",
          marginBottom: "1.5rem",
        }}
      >
        {/* 1. Bản thân */}
        {myProfile?.id != null &&
          (() => {
            const val = String(myProfile.id);
            const blocked = needsGuardianSupplement(myProfile);
            const isSelected = !blocked && selectedValue === val;
            const age = calculateAge(myProfile.dateOfBirth);
            return (
              <div key={myProfile.id}>
                <label
                  className={`triage-option-card ${isSelected ? "selected" : ""}`}
                  style={{
                    opacity: blocked ? 0.65 : 1,
                    cursor: blocked ? "not-allowed" : "pointer",
                  }}
                >
                  <input
                    type="radio"
                    name="triage-profile"
                    className="sr-only"
                    value={val}
                    disabled={blocked}
                    checked={isSelected}
                    onChange={() => {
                      if (!blocked) setSelectedValue(val);
                    }}
                  />
                  <span className="triage-indicator radio">
                    {isSelected && <Check size={14} strokeWidth={3} />}
                  </span>
                  <UserCheck size={20} style={{ flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700 }}>
                      {myProfile.fullName} (Bản thân)
                    </div>
                    <div
                      style={{
                        fontSize: "0.86rem",
                        color: "var(--color-text-muted)",
                        fontWeight: 400,
                      }}
                    >
                      {age != null
                        ? `${age} tuổi`
                        : "Chưa có ngày sinh — hệ thống sẽ hỏi nhóm tuổi ở câu đầu"}
                    </div>
                  </div>
                </label>

                {blocked && (
                  <div
                    className="alert-banner alert-warning"
                    style={{
                      marginTop: "0.5rem",
                      marginBottom: 0,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "0.5rem",
                      flexWrap: "wrap",
                    }}
                  >
                    <span style={{ fontSize: "0.84rem" }}>
                      Hồ sơ dưới 14 tuổi chưa có số định danh và chưa đủ thông
                      tin người giám hộ.
                    </span>
                    <Link to="/profile/edit" className="btn btn-outline btn-sm">
                      Bổ sung giám hộ
                    </Link>
                  </div>
                )}
              </div>
            );
          })()}

        {/* 2. Người thân */}
        {relatives.map((rel) => {
          if (rel.id == null) return null;
          const val = String(rel.id);
          const blocked = needsGuardianSupplement(rel);
          const isSelected = !blocked && selectedValue === val;
          const age = calculateAge(rel.dateOfBirth);
          return (
            <div key={rel.id}>
              <label
                className={`triage-option-card ${isSelected ? "selected" : ""}`}
                style={{
                  opacity: blocked ? 0.65 : 1,
                  cursor: blocked ? "not-allowed" : "pointer",
                }}
              >
                <input
                  type="radio"
                  name="triage-profile"
                  className="sr-only"
                  value={val}
                  disabled={blocked}
                  checked={isSelected}
                  onChange={() => {
                    if (!blocked) setSelectedValue(val);
                  }}
                />
                <span className="triage-indicator radio">
                  {isSelected && <Check size={14} strokeWidth={3} />}
                </span>
                <Users size={20} style={{ flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700 }}>
                    {rel.fullName} ({rel.relationshipLabel || "Người thân"})
                  </div>
                  <div
                    style={{
                      fontSize: "0.86rem",
                      color: "var(--color-text-muted)",
                      fontWeight: 400,
                    }}
                  >
                    {age != null
                      ? `${age} tuổi`
                      : "Chưa có ngày sinh — hệ thống sẽ hỏi nhóm tuổi ở câu đầu"}
                  </div>
                </div>
              </label>

              {blocked && (
                <div
                  className="alert-banner alert-warning"
                  style={{
                    marginTop: "0.5rem",
                    marginBottom: 0,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.5rem",
                    flexWrap: "wrap",
                  }}
                >
                  <span style={{ fontSize: "0.84rem" }}>
                    Hồ sơ dưới 14 tuổi chưa có số định danh và chưa đủ thông tin
                    người giám hộ.
                  </span>
                  <Link
                    to={`/relatives/${rel.id}/edit`}
                    className="btn btn-outline btn-sm"
                  >
                    Bổ sung giám hộ
                  </Link>
                </div>
              )}
            </div>
          );
        })}

        {/* 3. Khám ẩn danh */}
        <label
          className={`triage-option-card ${selectedValue === "ANONYMOUS" ? "selected" : ""}`}
        >
          <input
            type="radio"
            name="triage-profile"
            className="sr-only"
            value="ANONYMOUS"
            checked={selectedValue === "ANONYMOUS"}
            onChange={() => setSelectedValue("ANONYMOUS")}
          />
          <span className="triage-indicator radio">
            {selectedValue === "ANONYMOUS" && (
              <Check size={14} strokeWidth={3} />
            )}
          </span>
          <User size={20} style={{ flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700 }}>Người khác / Không dùng hồ sơ</div>
            <div
              style={{
                fontSize: "0.86rem",
                color: "var(--color-text-muted)",
                fontWeight: 400,
              }}
            >
              Hỏi trực tiếp theo triệu chứng mà không gắn vào hồ sơ nào
            </div>
          </div>
        </label>
      </div>

      <button
        type="button"
        className="btn btn-teal btn-block"
        style={{ minHeight: 50, fontSize: "1.02rem" }}
        disabled={isSubmitting}
        onClick={handleConfirm}
      >
        {isSubmitting ? "Đang tải câu hỏi..." : "Bắt đầu kiểm tra triệu chứng"}
        {!isSubmitting && <ArrowRight size={18} />}
      </button>
    </div>
  );
}
