# ClinicWeb

Giao diện web (React 19 + TypeScript + Vite) của hệ thống đặt lịch khám. BE nằm ở `../ClinicBackend`.

> Thư mục `ClinicWeb` cần đặt **cùng cấp** với thư mục `ClinicBackend` (README này dùng các đường dẫn `../ClinicBackend`).

## Yêu cầu

- Node.js 20.19+, 22.13+ hoặc 24+, kèm npm
- BE chạy ở `http://localhost:8080` khi dev

Các lệnh ví dụ dùng cú pháp bash (Git Bash/WSL/macOS/Linux). Trên PowerShell dùng `Copy-Item .env.example .env.development` thay cho `cp`, và `$env:VITE_DEV_BACKEND='http://192.168.1.10:8080'; npm run dev` để đặt biến shell.

## Chạy dev

```bash
npm ci                              # cài đúng phiên bản trong package-lock.json
cp .env.example .env.development    # tùy chọn: điền VITE_GOOGLE_CLIENT_ID nếu muốn đăng nhập Google
npm run dev                         # http://localhost:5173
```

Nếu gói nộp có sẵn thư mục `node_modules` thì xóa thư mục đó trước khi chạy `npm ci`.

Có hai cách gọi BE khi dev:

- **Qua proxy của Vite** (để `VITE_API_BASE_URL` và `VITE_WS_URL` rỗng): dev server chuyển `/api` và `/ws` sang `http://localhost:8080`. Muốn trỏ BE khác thì đặt biến shell `VITE_DEV_BACKEND`, ví dụ `VITE_DEV_BACKEND=http://192.168.1.10:8080 npm run dev`.
- **Gọi thẳng BE**: đặt `VITE_API_BASE_URL=http://localhost:8080/api/v1`. WebSocket tự suy ra `ws://localhost:8080/ws`. BE phải cho phép origin `http://localhost:5173` trong CORS (mặc định đã có khi chạy BE bằng `mvnw`; nếu BE chạy bằng docker-compose thì thêm vào `APP_CORS_ALLOWEDORIGINS`).

## Biến môi trường

| Biến | Mặc định (rỗng) | Ý nghĩa |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `/api/v1` (cùng origin) | Gốc REST, phải kết thúc bằng `/api/v1`, không có dấu `/` ở cuối (ví dụ `http://localhost:8080/api/v1`) |
| `VITE_WS_URL` | `ws(s)://<host trang>/ws`, hoặc suy ra từ `VITE_API_BASE_URL` nếu đó là URL tuyệt đối | Địa chỉ WebSocket/STOMP |
| `VITE_GOOGLE_CLIENT_ID` | rỗng | **Tùy chọn.** Client id đăng nhập Google, phải giống hệt `GOOGLE_CLIENT_ID` trong `.env` của BE |

`VITE_GOOGLE_CLIENT_ID` để rỗng thì nút Google không hiện (vẫn thấy dòng "HOẶC", console báo thiếu `client_id`); đăng nhập email/mật khẩu vẫn dùng bình thường.

Lấy client id: Google Cloud Console → **APIs & Services** → **Credentials** → tạo OAuth client ID loại **Web application**. Trong **Authorized JavaScript origins** thêm `http://localhost:5173`, `http://localhost:4173` và tên miền thật (ví dụ `https://clinic.example.com`). Giá trị client id phải giống hệt `GOOGLE_CLIENT_ID` trong `.env` của BE.

Biến `VITE_*` được nhúng vào bản build lúc chạy `npm run build`. Bản build đọc `.env.production` (hoặc `.env`), **không** đọc `.env.development`. Các file `.env`, `.env.development`, `.env.production` và `*.local` nằm trong `.gitignore`; chỉ `.env.example` được commit.

## Build

```bash
npm run build     # kiểm tra kiểu + build ra dist/
npm run preview   # http://localhost:4173, xem thử bản build (cũng dùng proxy /api, /ws như dev)
npm run lint
```

Khi triển khai cùng tên miền với BE, để `VITE_API_BASE_URL` và `VITE_WS_URL` rỗng. FE sẽ gọi `/api/v1` và `wss://<tên miền>/ws` (hoặc `ws://` khi trang chạy HTTP).

## Đưa bản build vào BE (Caddy)

Caddy trong `docker-compose.yml` của BE phục vụ thư mục `ClinicBackend/web/` và chuyển `/api/*` và `/ws` (kể cả `/ws/*`) sang BE.

```bash
# trong ClinicWeb
cp .env.example .env.production    # tùy chọn: điền VITE_GOOGLE_CLIENT_ID; để trống hai biến URL
npm run build

# chép nội dung dist/ (không phải chính thư mục dist) vào web/ của BE
rm -rf ../ClinicBackend/web/*
cp -r dist/* ../ClinicBackend/web/

# trong ClinicBackend
cp .env.example .env
# điền MYSQL_ROOT_PASSWORD, DB_PASSWORD, JWT_SECRET, GOOGLE_CLIENT_ID (trùng VITE_GOOGLE_CLIENT_ID của FE)
# đặt DOMAIN=localhost để thử tại máy (http://localhost)
docker compose up -d --build
```

`DOMAIN` quyết định cách Caddy chạy: `DOMAIN=localhost` thì chỉ chạy HTTP tại `http://localhost`; tên miền thật (DNS trỏ về máy chủ, mở cổng 80/443) thì Caddy tự xin chứng chỉ và chạy HTTPS.

Caddy đã có `try_files {path} /index.html` nên các đường dẫn như `/appointments/5` mở thẳng vẫn được. Mỗi lần build lại FE chỉ cần chép lại `dist/`; Caddy đọc file trực tiếp nên không phải khởi động lại.

## Tài khoản demo

Bật `APP_SEED_ENABLED=true` trong `.env` của BE ở lần chạy đầu để nạp dữ liệu mẫu (chạy xong nên đặt lại `false`). Mật khẩu chung của mọi tài khoản mẫu là giá trị `APP_SEED_PASSWORD` (bỏ trống thì mặc định `Demo@12345`).

| Vai trò | Email |
| --- | --- |
| Quản trị | `admin@clinic.local` |
| Lễ tân | `letan@clinic.local` |
| Bệnh nhân | `benhnhan1@clinic.local` |

Danh sách đầy đủ (12 bác sĩ, 3 bệnh nhân) xem trong `ClinicBackend/README.md`, mục "Tài khoản demo".

Thanh toán VNPay sandbox dùng thẻ thử:

| Trường | Giá trị |
| --- | --- |
| Ngân hàng | NCB |
| Số thẻ | `9704198526191432198` |
| Tên chủ thẻ | `NGUYEN VAN A` |
| Ngày phát hành | `07/15` |
| OTP | `123456` |
