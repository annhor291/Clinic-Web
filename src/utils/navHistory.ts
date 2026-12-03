// Ghi lại đường dẫn của từng mục trong lịch sử trình duyệt (theo history.state.idx
// mà React Router gắn vào), để nút Quay lại biết trang trước có phải trang trong
// ứng dụng hay không, và bỏ qua các trang form đã gửi xong.
// Lưu trong sessionStorage nên vẫn còn sau khi tải lại trang (mỗi tab riêng).

const STORAGE_KEY = "navHistory";

type HistoryMap = Record<number, string>;

function readMap(): HistoryMap {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "{}") as HistoryMap;
  } catch {
    return {};
  }
}

function writeMap(map: HistoryMap) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // sessionStorage không dùng được: nút Quay lại sẽ dùng trang cha (fallback)
  }
}

export function getHistoryIndex(): number | null {
  const idx = (window.history.state as { idx?: unknown } | null)?.idx;
  return typeof idx === "number" ? idx : null;
}

/** Gọi mỗi khi URL đổi. `isPop` = người dùng đi lùi/tiến bằng trình duyệt. */
export function recordNavigation(pathname: string, isPop: boolean) {
  const idx = getHistoryIndex();
  if (idx == null) return;
  const map = readMap();
  map[idx] = pathname;
  // PUSH/REPLACE: các mục phía sau đã bị trình duyệt bỏ đi
  if (!isPop) {
    for (const key of Object.keys(map)) {
      if (Number(key) > idx) delete map[Number(key)];
    }
  }
  writeMap(map);
}

// Trang form/bước trung gian: không quay về (tránh vòng lặp sau khi gửi form xong)
const SKIP_ON_BACK = [
  /\/new$/,
  /\/edit$/,
  /\/reschedule$/,
  /^\/booking\/confirm$/,
  /^\/payment\/result$/,
];

/**
 * Số bước cần lùi (số âm) để về trang trong ứng dụng gần nhất, khác trang hiện tại
 * và không phải trang form. null nếu không có (mở thẳng từ link, tab mới...).
 */
export function findBackDelta(currentPath: string): number | null {
  const idx = getHistoryIndex();
  if (idx == null || idx <= 0) return null;
  const map = readMap();
  for (let i = idx - 1; i >= 0; i--) {
    const path = map[i];
    if (path === undefined) return null; // mục không do ứng dụng ghi -> không chắc chắn
    if (path === currentPath) continue;
    if (SKIP_ON_BACK.some((re) => re.test(path))) continue;
    return i - idx;
  }
  return null;
}
