import { useEffect } from "react";

/** Cảnh báo của trình duyệt khi đóng / tải lại tab lúc còn thay đổi chưa lưu. */
export function useUnsavedChangesWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      // Một số trình duyệt cũ cần gán returnValue để hiện hộp xác nhận
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);
}
