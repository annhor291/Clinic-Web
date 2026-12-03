/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Gốc REST kèm /api/v1. Rỗng = cùng origin ("/api/v1"). */
  readonly VITE_API_BASE_URL?: string;
  /** Địa chỉ WebSocket/STOMP. Rỗng = suy ra từ trang (ws(s)://<host>/ws). */
  readonly VITE_WS_URL?: string;
  /** Google OAuth client id cho đăng nhập Google. */
  readonly VITE_GOOGLE_CLIENT_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
