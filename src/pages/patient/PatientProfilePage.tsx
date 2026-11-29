import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Save, UserCircle } from "lucide-react";
import {
  patientService,
  type PatientProfile,
  type PatientProfilePayload,
} from "@/api/patientService";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";
import { GuardianFieldsSection } from "@/components/patient/GuardianFieldsSection";
import {
  isUnder14,
  needsGuardianSupplement,
  normalizeNullableString,
  validateProfileWithGuardian,
  type GuardianFormErrors,
} from "@/utils/guardian";

export function PatientProfilePage() {
  const { user, updateUser } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string | undefined> & GuardianFormErrors
  >({});

  const [fullName, setFullName] = useState("");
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

  const applyProfileToForm = useCallback(
    (data: PatientProfile | null) => {
      setProfile(data);
      setFullName(data?.fullName || "");
      setPhone(data?.phone || "");
      setDateOfBirth(data?.dateOfBirth?.slice(0, 10) || "");
      setGender(data?.gender || "MALE");
      setIdentityNumber(
        data?.identityNumber || data?.identityCard || data?.cccd || "",
      );
      setInsuranceNumber(data?.insuranceNumber || "");
      setEmail(data?.email || user?.email || "");
      setAddress(data?.address || "");
      setMedicalHistory(data?.medicalHistory || "");
      setAllergies(data?.allergies || "");

      setGuardianFullName(data?.guardianFullName || "");
      setGuardianRelationship(data?.guardianRelationship || "");
      setGuardianPhone(data?.guardianPhone || "");
      setGuardianEmail(data?.guardianEmail || "");
      setGuardianIdentityNumber(data?.guardianIdentityNumber || "");
    },
    [user?.email],
  );

  useEffect(() => {
    let active = true;

    async function fetchProfile() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const data = await patientService.getMyProfile();
        if (!active) return;
        applyProfileToForm(data);
        if (data?.id && user?.profileId !== data.id) {
          updateUser({ profileId: data.id });
        }
      } catch (err) {
        if (!active) return;
        setErrorMsg(extractApiError(err, "Không thể tải hồ sơ bệnh nhân."));
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchProfile();

    return () => {
      active = false;
    };
  }, [applyProfileToForm, updateUser, user?.profileId]);

  const under14 = isUnder14(dateOfBirth);
  const showGuardianWarning =
    profile != null && needsGuardianSupplement(profile);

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
    setErrorMsg(null);
  };

  const focusGuardianInput = () => {
    const el = document.getElementById("patient-profile-form");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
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
    setErrorMsg(null);
    if (!validate()) return;

    const payload: PatientProfilePayload = {
      fullName: fullName.trim(),
      phone: phone.trim(),
      dateOfBirth,
      gender,
      identityNumber: normalizeNullableString(identityNumber),
      insuranceNumber: normalizeNullableString(insuranceNumber),
      email: email.trim(),
      address: address.trim(),
      medicalHistory: medicalHistory.trim(),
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
      const saved = profile?.id
        ? await patientService.updateMyProfile(payload)
        : await patientService.createMyProfile(payload);
      applyProfileToForm(saved);
      if (saved?.id) {
        updateUser({ profileId: saved.id });
      }
      toast.success("Đã lưu hồ sơ bệnh nhân thành công.");
    } catch (err) {
      setErrorMsg(extractApiError(err, "Không thể lưu hồ sơ bệnh nhân."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container page-narrow" id="patient-profile-form">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Hồ sơ cá nhân</div>
          <h1 className="page-title">Hồ sơ bệnh nhân</h1>
          <p className="page-subtitle">
            Thông tin định danh và sức khỏe cơ bản dùng cho các lượt đặt lịch
            khám
          </p>
        </div>

        <span
          className={`ui-badge ${
            profile?.id ? "ui-badge-success" : "ui-badge-warning"
          }`}
        >
          {profile?.id ? (
            <>
              <CheckCircle2 size={13} style={{ marginRight: 4 }} /> Đã có hồ sơ
            </>
          ) : (
            <>
              <AlertCircle size={13} style={{ marginRight: 4 }} /> Chưa tạo hồ
              sơ
            </>
          )}
        </span>
      </div>

      {showGuardianWarning && (
        <div
          className="alert-banner alert-warning"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.75rem",
            flexWrap: "wrap",
          }}
        >
          <span>Cần bổ sung thông tin người giám hộ trước khi đặt lịch</span>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={focusGuardianInput}
          >
            Bổ sung
          </button>
        </div>
      )}

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

      {loading ? (
        <div className="ui-card">
          <div
            className="skeleton-line"
            style={{ width: "45%", height: 22, marginBottom: 12 }}
          />
          <div
            className="skeleton-line"
            style={{ width: "80%", marginBottom: 8 }}
          />
          <div className="skeleton-line" style={{ width: "65%" }} />
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="ui-card" noValidate>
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

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "0.9rem",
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
                  setFieldErrors((p) => ({ ...p, identityNumber: undefined }));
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
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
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
              gap: "0.9rem",
              marginTop: "0.9rem",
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
              marginTop: "0.75rem",
            }}
          >
            <button
              type="submit"
              className="btn btn-teal"
              disabled={submitting}
            >
              <Save size={16} />
              {submitting ? "Đang lưu..." : "Lưu hồ sơ"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
