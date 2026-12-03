// Cấu hình địa chỉ BE cho FE.
// - Mặc định (biến rỗng): gọi cùng origin với trang -> REST "/api/v1", WebSocket ws(s)://<host>/ws.
//   Dùng khi FE được Caddy phục vụ cùng tên miền với BE, hoặc khi chạy dev qua proxy của Vite.
// - Có thể ghi đè bằng VITE_API_BASE_URL (vd: http://localhost:8080/api/v1) và VITE_WS_URL.

const DEFAULT_API_BASE_URL = "/api/v1";

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

export const API_BASE_URL: string =
  trimTrailingSlash((import.meta.env.VITE_API_BASE_URL || "").trim()) ||
  DEFAULT_API_BASE_URL;

/** Địa chỉ WebSocket/STOMP, tính lúc gọi để luôn theo giao thức của trang hiện tại. */
export function resolveWsUrl(): string {
  const explicit = (import.meta.env.VITE_WS_URL || "").trim();
  if (explicit) return explicit;

  // API trỏ tới máy khác (URL tuyệt đối) -> WebSocket đi cùng máy đó
  if (/^https?:\/\//i.test(API_BASE_URL)) {
    const origin = API_BASE_URL.replace(/\/api\/v1$/, "");
    return `${origin.replace(/^http/i, "ws")}/ws`;
  }

  // Cùng origin: https -> wss, http -> ws
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws`;
}
