# ClinicWeb

Giao diện web (React 19 + TypeScript + Vite) của hệ thống đặt lịch khám. BE nằm ở `../ClinicBackend`.

## Yêu cầu

- Node.js 20.19+ (hoặc 22.12+) và npm
- BE chạy ở `http://localhost:8080` khi dev

## Chạy dev

```bash
npm install
cp .env.example .env.development   # rồi điền VITE_GOOGLE_CLIENT_ID
npm run dev                        # http://localhost:5173
```

Có hai cách gọi BE khi dev:

- **Qua proxy của Vite** (để `VITE_API_BASE_URL` và `VITE_WS_URL` rỗng): dev server chuyển `/api` và `/ws` sang `http://localhost:8080`. Muốn trỏ BE khác thì đặt biến shell `VITE_DEV_BACKEND`, ví dụ `VITE_DEV_BACKEND=http://192.168.1.10:8080 npm run dev`.
- **Gọi thẳng BE**: đặt `VITE_API_BASE_URL=http://localhost:8080/api/v1`. WebSocket tự suy ra `ws://localhost:8080/ws`. BE phải cho phép origin `http://localhost:5173` trong CORS.

## Biến môi trường

| Biến | Mặc định (rỗng) | Ý nghĩa |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `/api/v1` (cùng origin) | Gốc REST, kèm `/api/v1` |
| `VITE_WS_URL` | `ws(s)://<host trang>/ws`, hoặc suy ra từ `VITE_API_BASE_URL` nếu đó là URL tuyệt đối | Địa chỉ WebSocket/STOMP |
| `VITE_GOOGLE_CLIENT_ID` | rỗng (nút Google không hoạt động) | Client id đăng nhập Google, phải trùng `GOOGLE_CLIENT_ID` của BE |

Biến `VITE_*` được nhúng vào bản build lúc chạy `npm run build`. Bản build đọc `.env.production` (hoặc `.env`), **không** đọc `.env.development`. Các file `.env*` thật nằm trong `.gitignore`, chỉ `.env.example` được commit.

## Build

```bash
npm run build     # kiểm tra kiểu + build ra dist/
npm run preview   # xem thử bản build (cũng dùng proxy /api, /ws như dev)
npm run lint
```

Khi triển khai cùng tên miền với BE, để `VITE_API_BASE_URL` và `VITE_WS_URL` rỗng. FE sẽ gọi `/api/v1` và `wss://<tên miền>/ws` (hoặc `ws://` khi trang chạy HTTP).

## Đưa bản build vào BE (Caddy)

Caddy trong `docker-compose.yml` của BE phục vụ thư mục `ClinicBackend/web/` và chuyển `/api/*`, `/ws` sang BE.

```bash
# trong ClinicWeb
cp .env.example .env.production    # điền VITE_GOOGLE_CLIENT_ID, để trống hai biến URL
npm run build

# chép nội dung dist/ (không phải chính thư mục dist) vào web/ của BE
rm -rf ../ClinicBackend/web/*
cp -r dist/* ../ClinicBackend/web/

# trong ClinicBackend
docker compose up -d --build
```

Caddy đã có `try_files {path} /index.html` nên các đường dẫn như `/appointments/5` mở thẳng vẫn được. Mỗi lần build lại FE chỉ cần chép lại `dist/`; Caddy đọc file trực tiếp nên không phải khởi động lại.
