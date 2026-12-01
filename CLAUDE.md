# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

ClinicWeb is the React web frontend of a clinic appointment-booking system. Sibling projects live in `../` (`ClinicBackend` — the Spring-style REST/WebSocket API this app calls, `ClinicMobile`, `RecommendationService`). UI text, comments and error messages are in Vietnamese; keep new user-facing strings in Vietnamese.

Stack: React 19 + TypeScript + Vite 8, react-router-dom v7, axios, `@stomp/stompjs` (realtime notifications), `@react-oauth/google`, `lucide-react` icons. No CSS framework and no test framework.

## Commands

```bash
npm run dev       # Vite dev server
npm run build     # tsc -b (type check) + vite build -> dist/
npm run lint      # eslint .
npm run preview   # serve the built dist/
```

There are no tests. Use `npm run build` (strict: `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax` → use `import type` for types) and `npm run lint` to verify changes.

## Environment

`.env.development` / `.env.example`:
- `VITE_API_BASE_URL` — backend base including `/api/v1` (defaults to `http://localhost:8080/api/v1`). The WebSocket URL is derived from it by stripping `/api/v1` and switching to `ws(s)://…/ws`.
- `VITE_GOOGLE_CLIENT_ID` — Google login.

## Architecture

**Path alias**: `@/` → `src/` (configured in both `vite.config.ts` and `tsconfig.app.json`).

**Provider tree** (`main.tsx` → `App.tsx`): `GoogleOAuthProvider` → `BrowserRouter` → `ToastProvider` → `AuthProvider` → `AppRoutes`.

**Auth** (`contexts/AuthContext.tsx`, `api/axiosClient.ts`):
- Tokens and user are stored in `localStorage` keys `accessToken`, `refreshToken`, `user`. `AuthContext` restores the session on load (refreshing if the access JWT is expired); `login`/`updateUser`/`logout` keep localStorage and state in sync.
- `axiosClient` attaches the bearer token (except for public `/auth/*` paths), and on 401 does a queued single-flight refresh via `/auth/refresh`, then retries; on failure it clears storage and hard-redirects to `/login`.
- Always call the backend through `axiosClient`, not raw `axios` (raw axios is only used deliberately for refresh and the anonymous triage fallback).

**Roles & routing** (`routes/AppRoutes.tsx`, `routes/ProtectedRoute.tsx`): roles are `PATIENT | RECEPTIONIST | DOCTOR | ADMIN` (`types/common.ts`). Routes are grouped by `ProtectedRoute allowedRoles=[…]` wrapping `MainLayout`:
- Patient: top-level paths (`/app`, `/doctors`, `/appointments`, `/booking/confirm`, …)
- Receptionist (ADMIN also allowed): `/staff/*`
- Doctor: `/doctor/*`
- Admin: `/admin/*`
- Public: `/`, `/triage`, `/login`, `/register`, etc.; `/notifications` is shared by all logged-in roles.
`getHomeRouteByRole` in `utils/apiError.ts` maps a role to its landing page. Sidebar navigation per role is defined in `layouts/MainLayout.tsx` — update it when adding a page. Route comments reference feature codes (PAT-xx, REC-xx, DOC-xx, ADM-xx).

**API layer** (`src/api/*Service.ts`): one module per backend domain, each exporting typed interfaces plus service functions. Backend responses may or may not be wrapped in `{ data: … }` and lists may be arrays or pages (`content`/`items`) — use `unwrapData` / `unwrapList` from `api/patientService.ts` rather than reading `res.data` directly. Turn errors into messages with `extractApiError` (`utils/apiError.ts`) and show them via `useToast`.

**Realtime notifications** (`service/notificationRealtime.ts`): a STOMP client manager subscribing to `/user/queue/notifications`, with helpers to subscribe to incoming notifications and unread-count sync; it also holds the notification-type → label/badge/icon map. Used by `components/common/NotificationBell.tsx`.

**Domain helpers**: `components/booking/*` (booking stepper, slot seat grid, conflict check), `components/triage/*` (symptom triage wizard backed by `api/triageService.ts`), `utils/guardian.ts` + `components/patient/GuardianFieldsSection.tsx` (guardian info for minor/relative profiles), `utils/appointmentBucket.ts` (grouping appointments by status/time).

**Styling**: a single global stylesheet `src/index.css` with CSS variables (`--color-*`, `--radius-*`, `--shadow-*`) and shared class families (`ui-card`, `ui-badge ui-badge-{info,success,warning,danger}`, `btn btn-{primary,outline,…}`, `form-input`/`form-label`, `app-shell`/`app-sidebar`, `auth-*`, `booking-step-*`). Reuse these classes and variables instead of adding new ad-hoc colors; many pages also use inline `style={{}}` for layout tweaks.

## Notes

- ESLint disables `react-hooks/set-state-in-effect` and `react-refresh/only-export-components`.
- The README is the stock Vite template; it mentions the React Compiler, but `vite.config.ts` does not currently enable it.

## Quy tắc làm việc (nộp đồ án ngày 8/12/2026)
- Đã đóng băng tính năng: chỉ sửa lỗi, sửa UI/UX và đóng gói. Không thêm tính năng mới.
- BE (Spring Boot) là nguồn sự thật về nghiệp vụ. FE phải gọi đúng đường dẫn, tên trường, điều kiện của BE.
- Quyết định đã chốt (chính sách 2/12/2026, BE và FE đã khớp), không được tự đổi:
  - Thanh toán trước là tùy chọn và chỉ mở sau khi lịch được duyệt (CONFIRMED), trước giờ bắt đầu khám. Thanh toán không bao giờ tự duyệt lịch.
  - Mọi khoản hoàn là 100% (bệnh nhân hủy hoặc phòng khám hủy). Không có hoàn một phần.
  - Bệnh nhân chỉ hủy được trước giờ bắt đầu khám. FE không kiểm tra hủy theo 2 giờ.
  - Đổi lịch giữ nguyên trạng thái lịch hẹn. Lịch CONFIRMED phải đổi trước giờ khám ít nhất 2 giờ; lịch PENDING không giới hạn.
- Sau mỗi nhóm sửa: chạy `npm run build` và báo kết quả.
- Không commit secret hay file .env, không commit file .zip.
- Giao diện, thông báo và nhãn bằng tiếng Việt. Giữ design system hiện có (teal/coral, Be Vietnam Pro).
- Trong repo này chỉ sửa file FE; thư mục BE chỉ để đọc đối chiếu.
