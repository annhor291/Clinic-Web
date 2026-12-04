// Nhận dạng chuỗi tìm kiếm là một NGÀY (dùng cho ô tìm kiếm trên cùng).
// Hỗ trợ: d/m, dd/mm, d-m, dd-mm, d.m, d/m/yyyy, dd/mm/yyyy, dd-mm-yyyy, d.m.yyyy
// (cùng một dấu phân cách) và yyyy-mm-dd. Cho phép khoảng trắng đầu/cuối.
// Ngày/tháng không hợp lệ (vd 32/13, 31/04, 29/02/2025) => null (không phải ngày).

export interface DateQuery {
  day: number;
  month: number;
  year?: number;
}

const DAY_MONTH_RE = /^(\d{1,2})([/.-])(\d{1,2})(?:\2(\d{4}))?$/;
const ISO_RE = /^(\d{4})-(\d{1,2})-(\d{1,2})$/;

function daysInMonth(month: number, year?: number): number {
  if (month === 2) {
    // Không có năm: cho phép 29/02 (khớp năm nhuận)
    if (year == null) return 29;
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return leap ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

function validate(day: number, month: number, year?: number): DateQuery | null {
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > daysInMonth(month, year)) return null;
  return year == null ? { day, month } : { day, month, year };
}

export function parseDateQuery(input?: string | null): DateQuery | null {
  if (!input) return null;
  const text = input.trim();
  if (!text) return null;

  const iso = ISO_RE.exec(text);
  if (iso) return validate(Number(iso[3]), Number(iso[2]), Number(iso[1]));

  const dm = DAY_MONTH_RE.exec(text);
  if (dm) {
    return validate(
      Number(dm[1]),
      Number(dm[3]),
      dm[4] != null ? Number(dm[4]) : undefined,
    );
  }
  return null;
}

/** Ngày dạng "YYYY-MM-DD..." (từ BE) có khớp ngày người dùng nhập không (so sánh số). */
export function matchesDateQuery(
  query: DateQuery,
  isoDate?: string | null,
): boolean {
  if (!isoDate) return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!m) return false;
  if (Number(m[3]) !== query.day || Number(m[2]) !== query.month) return false;
  return query.year == null || Number(m[1]) === query.year;
}

export const DATE_SEARCH_HINT =
  "Chưa hỗ trợ tìm bác sĩ theo ngày. Nhập tên bác sĩ hoặc chuyên khoa, rồi chọn ngày ở trang khung giờ.";
