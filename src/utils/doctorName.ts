// Tên bác sĩ trong DB đôi khi đã kèm học hàm/học vị ("BS. Nguyễn A", "ThS.BS ...").
// Dùng một chỗ để không lặp tiền tố kiểu "BS. BS. Nguyễn A".
const TITLE_PREFIX = /^(BS|BSCKI{1,2}|BSCK|ThS|TS|PGS|GS|Bác sĩ)\b\.?/i;

/** "Nguyễn A" → "BS. Nguyễn A"; tên đã có tiền tố thì giữ nguyên. */
export function formatDoctorName(
  name?: string | null,
  fallback = "Bác sĩ",
): string {
  const trimmed = (name || "").trim();
  if (!trimmed) return fallback;
  return TITLE_PREFIX.test(trimmed) ? trimmed : `BS. ${trimmed}`;
}
