/**
 * Hiển thị số tiền theo định dạng thống nhất của ứng dụng: "150.000 VNĐ".
 * - Làm tròn về số nguyên, không hiển thị phần thập phân.
 * - Dấu chấm phân cách hàng nghìn (không phụ thuộc locale của trình duyệt).
 * - Giá trị null/undefined/không hợp lệ trả về `emptyText` (mặc định "0 VNĐ").
 * Chỉ dùng để HIỂN THỊ; không dùng kết quả cho phép tính hay gửi lên BE.
 */
export function formatCurrency(
  amount: number | string | null | undefined,
  emptyText = "0 VNĐ",
): string {
  if (amount == null || amount === "") return emptyText;
  const value = Number(amount);
  if (!Number.isFinite(value)) return emptyText;
  const rounded = Math.round(value);
  const grouped = String(Math.abs(rounded)).replace(
    /\B(?=(\d{3})+(?!\d))/g,
    ".",
  );
  return `${rounded < 0 ? "-" : ""}${grouped} VNĐ`;
}
