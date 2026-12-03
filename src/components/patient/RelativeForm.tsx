import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import {
  patientService,
  type RelativeItem,
  type RelativePayload,
} from "@/api/patientService";
import { FormActionBar } from "@/components/common/FormActionBar";
import { PatientInfoFields } from "@/components/patient/PatientInfoFields";
import { FormMessages } from "@/components/patient/FormMessages";
import {
  listMissingRequired,
  valuesFromRelative,
} from "@/components/patient/patientFormModel";
import { usePatientInfoForm } from "@/components/patient/usePatientInfoForm";
import { isUnder14, normalizeNullableString } from "@/utils/guardian";

// Form thêm / cập nhật hồ sơ người thân.
// relative = null → thêm mới (hai nút luôn hiện); có relative → cập nhật (thanh hành
// động chỉ hiện khi có thay đổi; mối quan hệ và email liên hệ bị khóa).
export function RelativeForm({
  relative,
  onSaved,
  onCancel,
  onDirtyChange,
}: {
  relative: RelativeItem | null;
  onSaved: (saved: RelativeItem) => void;
  // Chỉ dùng khi THÊM mới: nút "Hủy" rời trang
  onCancel: () => void;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const isEditing = Boolean(relative?.id);
  const initial = useMemo(() => valuesFromRelative(relative), [relative]);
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

    const payload: RelativePayload = {
      fullName: values.fullName.trim(),
      // BE chỉ nhận mối quan hệ và email liên hệ khi tạo mới
      ...(isEditing
        ? {}
        : {
            relationshipLabel: values.relationship.trim() || "Người thân",
            contactEmail: values.email.trim() || undefined,
          }),
      phone: values.phone.trim(),
      dateOfBirth: values.dateOfBirth,
      gender: values.gender,
      identityNumber: clearable(values.identityNumber),
      insuranceNumber: clearable(values.insuranceNumber),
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
      const saved = relative?.id
        ? await patientService.updateRelative(relative.id, payload)
        : await patientService.createRelative(payload);
      onSaved(saved);
    } catch (err) {
      form.applyServerError(err, "Không thể lưu hồ sơ người thân.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="ui-card" noValidate>
      <FormMessages
        missing={missing}
        serverError={form.serverError}
        serverErrorRef={form.serverErrorRef}
      />

      <fieldset disabled={submitting} className="form-fieldset">
        <PatientInfoFields
          variant="relative"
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
            <Plus size={16} />
            {submitting ? "Đang lưu..." : "Thêm người thân"}
          </button>
        </div>
      )}
    </form>
  );
}
