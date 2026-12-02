import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  fieldId,
  firstErrorField,
  isFormDirty,
  mapServerError,
  validatePatientForm,
  type PatientFormErrors,
  type PatientFormField,
  type PatientFormValues,
} from "@/components/patient/patientFormModel";

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
  );
}

/** Cuộn ô vào giữa tầm nhìn rồi đặt con trỏ vào đó. */
export function focusFormField(field: PatientFormField) {
  window.requestAnimationFrame(() => {
    const el = document.getElementById(fieldId(field));
    if (!el) return;
    el.scrollIntoView({
      block: "center",
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
    (el as HTMLElement).focus({ preventScroll: true });
  });
}

/**
 * Trạng thái dùng chung của form hồ sơ: giá trị, dữ liệu gốc, lỗi từng ô, lỗi BE,
 * cờ "có thay đổi". `initial` phải ổn định (useMemo) — đổi `initial` = nạp lại form.
 */
export function usePatientInfoForm(initial: PatientFormValues) {
  const [values, setValues] = useState<PatientFormValues>(initial);
  const [errors, setErrors] = useState<PatientFormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const serverErrorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setValues(initial);
    setErrors({});
    setServerError(null);
  }, [initial]);

  // Lỗi BE hiện ở khung đầu form: cuộn khung đó vào tầm nhìn
  useEffect(() => {
    if (!serverError) return;
    const el = serverErrorRef.current;
    if (!el) return;
    el.scrollIntoView({
      block: "start",
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
    el.focus({ preventScroll: true });
  }, [serverError]);

  const dirty = useMemo(() => isFormDirty(values, initial), [values, initial]);

  const setField = useCallback(
    (field: PatientFormField, value: string, alsoClear: PatientFormField[] = []) => {
      setValues((prev) => ({ ...prev, [field]: value }));
      setErrors((prev) => {
        if (!prev[field] && alsoClear.every((k) => !prev[k])) return prev;
        const next = { ...prev };
        delete next[field];
        for (const k of alsoClear) delete next[k];
        return next;
      });
      setServerError(null);
    },
    [],
  );

  /** Kiểm tra trước khi gửi; còn lỗi thì đưa con trỏ về ô lỗi đầu tiên. */
  const validate = useCallback((): boolean => {
    const errs = validatePatientForm(values);
    setErrors(errs);
    const first = firstErrorField(errs);
    if (first) {
      focusFormField(first);
      return false;
    }
    return true;
  }, [values]);

  const applyServerError = useCallback((err: unknown, fallback: string) => {
    const { message, fieldErrors } = mapServerError(err, fallback);
    setErrors((prev) => ({ ...prev, ...fieldErrors }));
    setServerError(message);
  }, []);

  /** Trả form về dữ liệu gốc và xóa mọi lỗi. */
  const reset = useCallback(() => {
    setValues(initial);
    setErrors({});
    setServerError(null);
  }, [initial]);

  return {
    values,
    errors,
    serverError,
    serverErrorRef,
    dirty,
    setField,
    validate,
    applyServerError,
    reset,
  };
}
