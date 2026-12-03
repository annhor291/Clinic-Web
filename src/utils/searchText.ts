// So khớp tìm kiếm không phân biệt hoa thường và dấu tiếng Việt
// ("noi khoa" khớp "Nội khoa", "duong" khớp "Đường").
export function normalizeSearchText(value?: string | number | null): string {
  if (value == null) return "";
  return String(value)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Có ít nhất một trường chứa từ khóa (đã chuẩn hóa sẵn bằng normalizeSearchText). */
export function matchesSearch(
  normalizedQuery: string,
  ...fields: (string | number | null | undefined)[]
): boolean {
  if (!normalizedQuery) return false;
  return fields.some((f) => normalizeSearchText(f).includes(normalizedQuery));
}
