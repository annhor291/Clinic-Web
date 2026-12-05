import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Save, X } from "lucide-react";
import {
  patientService,
  type PatientProfile,
  type PatientProfilePayload,
} from "@/api/patientService";
import { FormActionBar } from "@/components/common/FormActionBar";
import { PatientInfoFields } from "@/components/patient/PatientInfoFields";
import { FormMessages } from "@/components/patient/FormMessages";
import {
  listMissingRequired,
  valuesFromProfile,
} from "@/components/patient/patientFormModel";
import { usePatientInfoForm } from "@/components/patient/usePatientInfoForm";
import { isUnder14, normalizeNullableString } from "@/utils/guardian";

// Form tạo / cập nhật hồ sơ bệnh nhân của chủ tài khoản.
export function ProfileForm({
  profile,
  userEmail,
  onSaved,
  onCancel,
  onDirtyChange,
}: {
  profile: PatientProfile | null;
  userEmail?: string;
  onSaved: (saved: PatientProfile) => void;
  // Chỉ dùng khi TẠO hồ sơ (chưa có hồ sơ): nút "Hủy" rời trang
  onCancel: () => void;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const isEditing = Boolean(profile?.id);
  const initial = useMemo(
    () => valuesFromProfile(profile, userEmail),
    [profile, userEmail],
  );
  const form = usePatientInfoForm(initial);
  const { values, dirty } = form;
  const [submitting, setSubmitting] = useState(false);

  // Báo trang cha để chặn rời trang: cập nhật = khác dữ liệu gốc; tạo mới = có ô khác
  // giá trị ban đầu (rỗng / mặc định)
  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  const missing = useMemo(
    () => (isEditing ? listMissingRequired(initial) : []),
    [initial, isEditing],
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || !form.validate()) return;

    const under14 = isUnder14(values.dateOfBirth);
    // Trường văn bản tùy chọn bị xoá trắng: khi CẬP NHẬT gửi "" (BE coi "" là xoá giá
    // trị cũ, còn null là giữ nguyên); khi TẠO mới vẫn gửi null như trước.
    const clearable = (value: string) =>
      isEditing
        ? (normalizeNullableString(value) ?? "")
        : normalizeNullableString(value);

    const payload: PatientProfilePayload = {
      fullName: values.fullName.trim(),
      phone: values.phone.trim(),
      dateOfBirth: values.dateOfBirth,
      gender: values.gender,
      identityNumber: clearable(values.identityNumber),
      insuranceNumber: clearable(values.insuranceNumber),
      // Email đăng nhập không đổi ở đây: không gửi khi cập nhật
      ...(isEditing ? {} : { email: values.email.trim() }),
      address: values.address.trim(),
      medicalNotes: values.medicalHistory.trim(),
      allergies: values.allergies.trim(),
      guardianFullName: under14 ? clearable(values.guardianFullName) : null,
      guardianRelationship: under14
        ? clearable(values.guardianRelationship)
        : null,
      guardianPhone: under14 ? clearable(values.guardianPhone) : null,
      guardianEmail: under14 ? clearable(values.guardianEmail) : null,
      guardianIdentityNumber: under14
        ? clearable(values.guardianIdentityNumber)
        : null,
    };

    setSubmitting(true);
    try {
      const saved = isEditing
        ? await patientService.updateMyProfile(payload)
        : await patientService.createMyProfile(payload);
      // BE có thể trả thiếu trường: lấy dữ liệu vừa gửi làm nền để nơi nhận luôn có họ tên mới
      onSaved({ ...payload, ...(saved ?? {}) });
    } catch (err) {
      form.applyServerError(err, "Không thể lưu hồ sơ bệnh nhân.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      id="patient-profile-form"
      onSubmit={handleSubmit}
      className="ui-card"
      noValidate
    >
      <FormMessages
        missing={missing}
        serverError={form.serverError}
        serverErrorRef={form.serverErrorRef}
      />

      <fieldset disabled={submitting} className="form-fieldset">
        <PatientInfoFields
          variant="profile"
          isEditing={isEditing}
          values={values}
          errors={form.errors}
          onChange={form.setField}
        />
      </fieldset>

      {isEditing ? (
        <FormActionBar
          visible={dirty}
          submitting={submitting}
          onCancel={form.reset}
        />
      ) : (
        <div className="form-static-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={onCancel}
            disabled={submitting}
          >
            <X size={16} /> Hủy
          </button>
          <button type="submit" className="btn btn-primary-action" disabled={submitting}>
            <Save size={16} />
            {submitting ? "Đang lưu..." : "Tạo hồ sơ"}
          </button>
        </div>
      )}
    </form>
  );
}
