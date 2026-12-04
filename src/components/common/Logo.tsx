import { APP_LOGO_ALT } from "@/config/brand";

// Ảnh logo ngang (icon + chữ) trong public/. Ảnh gốc rộng ~670px nên sắc nét
// trên màn retina khi hiển thị cao 40–44px.
const LOGO_SRC = {
  light: "nunu-clinic-logo-light.png", // chữ tối, dùng trên NỀN SÁNG
  dark: "nunu-clinic-logo-dark.png", // chữ trắng/bạc hà, dùng trên NỀN TỐI
} as const;

// Tỉ lệ rộng/cao của ảnh gốc, để đặt thuộc tính width/height tránh giật layout.
const LOGO_RATIO = {
  light: 669 / 131,
  dark: 673 / 138,
} as const;

interface LogoProps {
  variant?: "light" | "dark";
  /** Chiều cao hiển thị (px); chiều rộng tự động theo tỉ lệ ảnh. */
  height?: number;
  className?: string;
}

export function Logo({ variant = "light", height = 42, className }: LogoProps) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}${LOGO_SRC[variant]}`}
      alt={APP_LOGO_ALT}
      width={Math.round(height * LOGO_RATIO[variant])}
      height={height}
      className={["app-logo", className].filter(Boolean).join(" ")}
      decoding="async"
    />
  );
}
