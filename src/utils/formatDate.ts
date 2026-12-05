// Định dạng ngày hiển thị cho người dùng: "2026-12-08" (hoặc "2026-12-08T09:00:00") → "08/12/2026".
// Chỉ dùng để hiển thị; dữ liệu gửi lên BE vẫn giữ ISO yyyy-MM-dd.
export function formatDateVN(value?: string | null, fallback = "—"): string {
  if (!value) return fallback;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!m) return value;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

// Ngày giờ hiển thị "dd/MM/yyyy HH:mm" (theo giờ của máy, như toLocaleString trước đây).
// withYear = false => "dd/MM HH:mm" (dùng cho danh sách ngắn như chuông thông báo).
export function formatDateTimeVN(
  value?: string | null,
  fallback = "—",
  withYear = true,
): string {
  if (!value) return fallback;
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return value;
  const date = `${pad2(dt.getDate())}/${pad2(dt.getMonth() + 1)}`;
  const time = `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
  return withYear ? `${date}/${dt.getFullYear()} ${time}` : `${date} ${time}`;
}
