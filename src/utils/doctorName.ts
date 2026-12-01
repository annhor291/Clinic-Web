// Tên bác sĩ hiển thị = học hàm/học vị (title của BE: "BS", "ThS.BS", "PGS.TS"...) + họ tên.
// Không có title thì mặc định "BS.". Tên trong DB đôi khi đã kèm tiền tố ("BS. Nguyễn A")
// thì giữ nguyên để không lặp kiểu "BS. BS. Nguyễn A".
const TITLE_PREFIX = /^(BS|BSCKI{1,2}|BSCK|ThS|TS|PGS|GS|Bác sĩ)\b\.?/i;

export function formatDoctorName(
  name?: string | null,
  title?: string | null,
  fallback = "Bác sĩ",
): string {
  const trimmed = (name || "").trim();
  if (!trimmed) return fallback;
  if (TITLE_PREFIX.test(trimmed)) return trimmed;
  const t = (title || "").trim().replace(/\.+$/, "");
  return `${t || "BS"}. ${trimmed}`;
}

// Gợi ý học hàm/học vị theo đúng định dạng BE lưu ở Doctor.title (chuỗi tự do,
// tối đa 50 ký tự; dữ liệu mẫu dùng "BS", "ThS.BS"). Dùng chung cho form admin và hồ sơ bác sĩ.
export const DOCTOR_TITLE_MAX_LENGTH = 50;
export const DOCTOR_TITLE_OPTIONS = [
  "BS",
  "BSCKI",
  "BSCKII",
  "ThS.BS",
  "TS.BS",
  "PGS.TS",
  "GS.TS",
];
