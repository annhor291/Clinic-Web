import type { RefObject } from "react";
import { AlertCircle } from "lucide-react";

/**
 * Phần đầu form hồ sơ:
 * - Lưu ý hồ sơ cũ còn thiếu thông tin bắt buộc (chỉ hiện khi có thiếu).
 * - Khung lỗi nổi bật khi BE từ chối (400/409), được cuộn vào tầm nhìn.
 */
export function FormMessages({
  missing,
  serverError,
  serverErrorRef,
}: {
  missing: string[];
  serverError: string | null;
  serverErrorRef: RefObject<HTMLDivElement | null>;
}) {
  return (
    <>
      {serverError && (
        <div
          ref={serverErrorRef}
          className="alert-banner alert-danger form-server-error"
          role="alert"
          tabIndex={-1}
        >
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Chưa lưu được hồ sơ.</strong> {serverError}
          </div>
        </div>
      )}

      {missing.length > 0 && (
        <div className="alert-banner alert-warning" role="note">
          Hồ sơ này còn thiếu thông tin bắt buộc: {missing.join(", ")}. Vui lòng
          bổ sung để lưu.
        </div>
      )}
    </>
  );
}
