import axios from "axios";
import type { PatientProfile, RelativeItem } from "@/api/patientService";
import { extractApiError } from "@/utils/apiError";
import {
  isUnder14,
  needsGuardianSupplement,
  validateProfileWithGuardian,
} from "@/utils/guardian";

// Dữ liệu form hồ sơ bệnh nhân / người thân (mọi ô đều là chuỗi để so sánh dễ)
export interface PatientFormValues {
  fullName: string;
  relationship: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  identityNumber: string;
  insuranceNumber: string;
  email: string;
  address: string;
  medicalHistory: string;
  allergies: string;
  guardianFullName: string;
  guardianRelationship: string;
  guardianPhone: string;
  guardianEmail: string;
  guardianIdentityNumber: string;
}

export type PatientFormField = keyof PatientFormValues;
export type PatientFormErrors = Partial<Record<PatientFormField, string>>;

// Thứ tự ô trên form: dùng để đưa con trỏ về ô lỗi đầu tiên
export const FIELD_ORDER: PatientFormField[] = [
  "fullName",
  "relationship",
  "phone",
  "dateOfBirth",
  "gender",
  "identityNumber",
  "insuranceNumber",
  "email",
  "address",
  "guardianFullName",
  "guardianRelationship",
  "guardianPhone",
  "guardianEmail",
  "guardianIdentityNumber",
  "medicalHistory",
  "allergies",
];

export function fieldId(field: PatientFormField): string {
  return `pf-${field}`;
}

export function fieldErrorId(field: PatientFormField): string {
  return `pf-${field}-error`;
}

export function valuesFromProfile(
  data: PatientProfile | null,
  userEmail?: string,
): PatientFormValues {
  return {
    fullName: data?.fullName || "",
    relationship: "",
    phone: data?.phone || "",
    dateOfBirth: data?.dateOfBirth?.slice(0, 10) || "",
    gender: data?.gender || "MALE",
    identityNumber:
      data?.identityNumber || data?.identityCard || data?.cccd || "",
    insuranceNumber: data?.insuranceNumber || "",
    email: data?.email || userEmail || "",
    address: data?.address || "",
    medicalHistory: data?.medicalNotes || "",
    allergies: data?.allergies || "",
    guardianFullName: data?.guardianFullName || "",
    guardianRelationship: data?.guardianRelationship || "",
    guardianPhone: data?.guardianPhone || "",
    guardianEmail: data?.guardianEmail || "",
    guardianIdentityNumber: data?.guardianIdentityNumber || "",
  };
}

export function valuesFromRelative(item: RelativeItem | null): PatientFormValues {
  return {
    fullName: item?.fullName || "",
    relationship: item ? item.relationshipLabel || "" : "Con",
    phone: item?.phone || "",
    dateOfBirth: item?.dateOfBirth?.slice(0, 10) || "",
    gender: item?.gender || "MALE",
    identityNumber:
      item?.identityNumber || item?.identityCard || item?.cccd || "",
    insuranceNumber: item?.insuranceNumber || "",
    email: item?.contactEmail || "",
    address: item?.address || "",
    medicalHistory: item?.medicalNotes || "",
    allergies: item?.allergies || "",
    guardianFullName: item?.guardianFullName || "",
    guardianRelationship: item?.guardianRelationship || "",
    guardianPhone: item?.guardianPhone || "",
    guardianEmail: item?.guardianEmail || "",
    guardianIdentityNumber: item?.guardianIdentityNumber || "",
  };
}

function normalize(value?: string | null): string {
  return (value ?? "").trim();
}

/** Có thay đổi so với dữ liệu gốc (cắt khoảng trắng đầu cuối, null và "" như nhau). */
export function isFormDirty(
  current: PatientFormValues,
  original: PatientFormValues,
): boolean {
  return FIELD_ORDER.some(
    (key) => normalize(current[key]) !== normalize(original[key]),
  );
}

export const ADULT_IDENTITY_REQUIRED_MESSAGE =
  "Từ 14 tuổi cần có số định danh (9 hoặc 12 chữ số)";

export const PHONE_FORMAT_MESSAGE =
  "Số điện thoại gồm 10–11 chữ số và bắt đầu bằng 0";

/** Kiểm tra SĐT dùng chung cho mọi form hồ sơ; trả về thông báo lỗi hoặc undefined. */
export function validatePhone(phone: string): string | undefined {
  const value = phone.trim();
  if (!value) return "Vui lòng nhập số điện thoại";
  if (!/^0\d{9,10}$/.test(value)) return PHONE_FORMAT_MESSAGE;
  return undefined;
}

/** Quy tắc kiểm tra giữ nguyên như trước; chỉ gom về một chỗ cho hai form. */
export function validatePatientForm(v: PatientFormValues): PatientFormErrors {
  const errs: PatientFormErrors = {};
  if (!v.fullName.trim()) {
    errs.fullName = "Vui lòng nhập họ và tên";
  }
  const phoneError = validatePhone(v.phone);
  if (phoneError) {
    errs.phone = phoneError;
  }
  if (!v.dateOfBirth) {
    errs.dateOfBirth = "Vui lòng chọn ngày sinh";
  }
  if (!v.address.trim()) {
    errs.address = "Vui lòng nhập địa chỉ";
  }

  const guardianErrs = validateProfileWithGuardian({
    dateOfBirth: v.dateOfBirth,
    identityNumber: v.identityNumber,
    guardianFullName: v.guardianFullName,
    guardianRelationship: v.guardianRelationship,
    guardianPhone: v.guardianPhone,
    guardianEmail: v.guardianEmail,
    guardianIdentityNumber: v.guardianIdentityNumber,
  });
  Object.assign(errs, guardianErrs);

  // Từ 14 tuổi (hoặc chưa có ngày sinh) mà để trống số định danh
  if (!isUnder14(v.dateOfBirth) && !v.identityNumber.trim()) {
    errs.identityNumber = ADULT_IDENTITY_REQUIRED_MESSAGE;
  }

  for (const key of Object.keys(errs) as PatientFormField[]) {
    if (!errs[key]) delete errs[key];
  }
  return errs;
}

export function firstErrorField(
  errors: PatientFormErrors,
): PatientFormField | null {
  return FIELD_ORDER.find((key) => Boolean(errors[key])) ?? null;
}

/** Danh sách thông tin bắt buộc còn thiếu của hồ sơ cũ (để nhắc ngay khi mở trang). */
export function listMissingRequired(v: PatientFormValues): string[] {
  const missing: string[] = [];
  if (!v.fullName.trim()) missing.push("họ và tên");
  if (!v.phone.trim()) missing.push("số điện thoại");
  if (!v.dateOfBirth) missing.push("ngày sinh");
  if (!v.address.trim()) missing.push("địa chỉ");
  if (v.dateOfBirth && !isUnder14(v.dateOfBirth) && !v.identityNumber.trim()) {
    missing.push("số định danh (CCCD/CMND)");
  }
  if (
    v.dateOfBirth &&
    needsGuardianSupplement({
      dateOfBirth: v.dateOfBirth,
      identityNumber: v.identityNumber,
      guardianFullName: v.guardianFullName,
      guardianRelationship: v.guardianRelationship,
      guardianPhone: v.guardianPhone,
      guardianEmail: v.guardianEmail,
      guardianIdentityNumber: v.guardianIdentityNumber,
    })
  ) {
    missing.push("thông tin người giám hộ");
  }
  return missing;
}

// Tên trường BE (PatientUpdateRequest / ManagedPatientCreateRequest) → ô trên form
const BACKEND_FIELD_MAP: Record<string, PatientFormField> = {
  fullName: "fullName",
  phone: "phone",
  dateOfBirth: "dateOfBirth",
  gender: "gender",
  address: "address",
  identityNumber: "identityNumber",
  insuranceNumber: "insuranceNumber",
  medicalNotes: "medicalHistory",
  allergies: "allergies",
  contactEmail: "email",
  relationshipLabel: "relationship",
  guardianFullName: "guardianFullName",
  guardianRelationship: "guardianRelationship",
  guardianPhone: "guardianPhone",
  guardianEmail: "guardianEmail",
  guardianIdentityNumber: "guardianIdentityNumber",
};

/**
 * Lỗi BE (400/409): message hiển thị ở khung lỗi đầu form; nếu nhận ra được thì gắn
 * thêm vào ô tương ứng (lỗi validation theo trường, số định danh / BHYT trùng...).
 */
export function mapServerError(
  err: unknown,
  fallback: string,
): { message: string; fieldErrors: PatientFormErrors } {
  const message = extractApiError(err, fallback);
  const fieldErrors: PatientFormErrors = {};

  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { data?: unknown } | undefined;
    if (data?.data && typeof data.data === "object" && !Array.isArray(data.data)) {
      for (const [key, msg] of Object.entries(data.data as Record<string, unknown>)) {
        const field = BACKEND_FIELD_MAP[key];
        if (field && typeof msg === "string" && msg.trim()) {
          fieldErrors[field] = msg.trim();
        }
      }
    }
  }

  if (Object.keys(fieldErrors).length === 0) {
    const lower = message.toLowerCase();
    if (lower.includes("bhyt")) {
      fieldErrors.insuranceNumber = message;
    } else if (lower.includes("người giám hộ")) {
      fieldErrors.guardianFullName = message;
    } else if (lower.includes("số định danh") || lower.includes("cccd")) {
      fieldErrors.identityNumber = message;
    } else if (lower.includes("địa chỉ")) {
      fieldErrors.address = message;
    } else if (lower.includes("họ tên")) {
      fieldErrors.fullName = message;
    } else if (lower.includes("số điện thoại")) {
      fieldErrors.phone = message;
    }
  }

  return { message, fieldErrors };
}
