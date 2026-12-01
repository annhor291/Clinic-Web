// Định dạng ngày hiển thị cho người dùng: "2026-12-08" (hoặc "2026-12-08T09:00:00") → "08/12/2026".
// Chỉ dùng để hiển thị; dữ liệu gửi lên BE vẫn giữ ISO yyyy-MM-dd.
export function formatDateVN(value?: string | null, fallback = "—"): string {
  if (!value) return fallback;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!m) return value;
  return `${m[3]}/${m[2]}/${m[1]}`;
}
