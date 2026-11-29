import type { PatientProfile, RelativeItem } from "@/api/patientService";

export interface GuardianFields {
  guardianFullName?: string | null;
  guardianRelationship?: string | null;
  guardianPhone?: string | null;
  guardianEmail?: string | null;
  guardianIdentityNumber?: string | null;
}

export interface GuardianFormErrors {
  identityNumber?: string;
  guardianFullName?: string;
  guardianRelationship?: string;
  guardianPhone?: string;
  guardianEmail?: string;
  guardianIdentityNumber?: string;
}

export function calculateAgeFromBirthDate(
  dateOfBirth?: string | null,
): number | null {
  if (!dateOfBirth) return null;
  const parts = dateOfBirth.slice(0, 10).split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;

  const [year, month, day] = parts;
  const today = new Date();
  let age = today.getFullYear() - year;
  const monthDiff = today.getMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < day)) {
    age -= 1;
  }
  return age;
}

export function isUnder14(dateOfBirth?: string | null): boolean {
  const age = calculateAgeFromBirthDate(dateOfBirth);
  return age !== null && age < 14;
}

export function normalizeNullableString(value?: string | null): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function hasCompleteGuardianInfo(profile: GuardianFields): boolean {
  return Boolean(
    normalizeNullableString(profile.guardianFullName) &&
    normalizeNullableString(profile.guardianRelationship) &&
    normalizeNullableString(profile.guardianPhone) &&
    normalizeNullableString(profile.guardianEmail) &&
    normalizeNullableString(profile.guardianIdentityNumber),
  );
}

/**
 * Hồ sơ dưới 14 tuổi thiếu thông tin khi:
 * - Chưa có số định danh (identityNumber trống)
 * - Và chưa điền đủ cả 5 ô người giám hộ
 */
export function needsGuardianSupplement(
  profile: Pick<
    PatientProfile & RelativeItem,
    | "dateOfBirth"
    | "identityNumber"
    | "identityCard"
    | "cccd"
    | "guardianFullName"
    | "guardianRelationship"
    | "guardianPhone"
    | "guardianEmail"
    | "guardianIdentityNumber"
  >,
): boolean {
  if (!isUnder14(profile.dateOfBirth)) return false;
  const childId = normalizeNullableString(
    profile.identityNumber ?? profile.identityCard ?? profile.cccd,
  );
  if (childId) return false;
  return !hasCompleteGuardianInfo(profile);
}

export function validateProfileWithGuardian(input: {
  dateOfBirth?: string;
  identityNumber?: string;
  guardianFullName?: string;
  guardianRelationship?: string;
  guardianPhone?: string;
  guardianEmail?: string;
  guardianIdentityNumber?: string;
}): GuardianFormErrors {
  const errors: GuardianFormErrors = {};
  const under14 = isUnder14(input.dateOfBirth);
  const childId = (input.identityNumber || "").trim();

  const gName = (input.guardianFullName || "").trim();
  const gRel = (input.guardianRelationship || "").trim();
  const gPhone = (input.guardianPhone || "").trim();
  const gEmail = (input.guardianEmail || "").trim();
  const gId = (input.guardianIdentityNumber || "").trim();

  if (!under14) {
    if (!childId) {
      errors.identityNumber = "Vui lòng nhập số CCCD/CMND.";
    } else if (!/^\d{9}(\d{3})?$/.test(childId)) {
      errors.identityNumber = "Số CCCD/CMND phải gồm 9 hoặc 12 chữ số.";
    }
    return errors;
  }

  // Trường hợp dưới 14 tuổi
  if (childId && !/^\d{9}(\d{3})?$/.test(childId)) {
    errors.identityNumber = "Số định danh phải gồm 9 hoặc 12 chữ số.";
  }

  const requireAllGuardian = !childId;

  if (requireAllGuardian && !gName) {
    errors.guardianFullName = "Vui lòng nhập họ tên người giám hộ.";
  }

  if (requireAllGuardian && !gRel) {
    errors.guardianRelationship =
      "Vui lòng nhập hoặc chọn quan hệ với người bệnh.";
  }

  if (requireAllGuardian && !gPhone) {
    errors.guardianPhone = "Vui lòng nhập số điện thoại người giám hộ.";
  } else if (gPhone && !/^0\d{9,10}$/.test(gPhone)) {
    errors.guardianPhone = "Số điện thoại người giám hộ phải gồm 10–11 chữ số.";
  }

  if (requireAllGuardian && !gEmail) {
    errors.guardianEmail = "Vui lòng nhập email người giám hộ.";
  } else if (gEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(gEmail)) {
    errors.guardianEmail = "Email người giám hộ không hợp lệ.";
  }

  if (requireAllGuardian && !gId) {
    errors.guardianIdentityNumber =
      "Vui lòng nhập số CCCD/CMND của người giám hộ.";
  } else if (gId && !/^\d{9}(\d{3})?$/.test(gId)) {
    errors.guardianIdentityNumber =
      "Số CCCD/CMND người giám hộ phải gồm 9 hoặc 12 số.";
  }

  return errors;
}
