import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { useBlocker, type BlockerFunction } from "react-router-dom";
import { ConfirmModal } from "@/components/common/ConfirmModal";

// Còn phiên đăng nhập? Các luồng đăng xuất (chủ động, hết phiên, refresh thất bại ở
// axiosClient) đều xóa accessToken TRƯỚC khi điều hướng → không bị chặn / hỏi lại.
function hasSession(): boolean {
  return Boolean(localStorage.getItem("accessToken"));
}

/**
 * Chặn rời trang khi form còn thay đổi chưa lưu, ở mọi hướng điều hướng trong ứng dụng
 * (sidebar, chuông, thanh trên, liên kết, Back/Forward) bằng useBlocker, và cảnh báo
 * beforeunload khi đóng / tải lại tab.
 *
 * - `allowNavigation()`: gọi ngay trước navigate sau khi lưu thành công (hoặc khi người
 *   dùng chủ động bấm "Hủy" để rời trang) để không bị chặn nhầm.
 * - `dialog`: hộp xác nhận cần render trong trang.
 */
export function useUnsavedChangesGuard(dirty: boolean) {
  // Đọc qua ref để hàm chặn luôn thấy giá trị mới nhất ngay trong cùng lượt sự kiện
  const dirtyRef = useRef(dirty);
  const bypassRef = useRef(false);

  useLayoutEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  const shouldBlock = useCallback<BlockerFunction>(
    ({ currentLocation, nextLocation }) =>
      !bypassRef.current &&
      dirtyRef.current &&
      hasSession() &&
      currentLocation.pathname !== nextLocation.pathname,
    [],
  );
  const blocker = useBlocker(shouldBlock);

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      if (bypassRef.current || !hasSession()) return;
      e.preventDefault();
      // Một số trình duyệt cũ cần gán returnValue để hiện hộp xác nhận
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const allowNavigation = useCallback(() => {
    bypassRef.current = true;
  }, []);

  const dialog = (
    <ConfirmModal
      open={blocker.state === "blocked"}
      variant="danger"
      title="Rời trang?"
      description="Bạn có thay đổi chưa lưu. Rời trang và bỏ thay đổi?"
      confirmText="Rời trang"
      cancelText="Ở lại"
      onConfirm={() => blocker.proceed?.()}
      onClose={() => blocker.reset?.()}
    />
  );

  return { allowNavigation, dialog };
}
