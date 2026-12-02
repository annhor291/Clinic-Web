import type { KeyboardEvent, ReactNode } from "react";

// Thẻ thông tin dùng chung: header xanh đậm (tiêu đề + nhãn + thao tác bên phải, một hàng)
// và body nền trắng. Style nằm ở index.css (.info-card*).
export type CardTone = "default" | "unread";

export function Card({
  children,
  tone = "default",
  className,
  onClick,
  ariaLabel,
  hoverable = false,
}: {
  children: ReactNode;
  tone?: CardTone;
  className?: string;
  // Có onClick thì cả thẻ bấm được và truy cập được bằng bàn phím (Enter / Space)
  onClick?: () => void;
  ariaLabel?: string;
  // Thẻ trong DANH SÁCH thao tác qua nút bên trong (không có onClick) vẫn nổi + viền cam
  // khi rê chuột. Thẻ có onClick luôn có hiệu ứng; thẻ đơn lẻ (trang xem, chi tiết) tĩnh.
  hoverable?: boolean;
}) {
  const classes = [
    "info-card",
    tone !== "default" ? `info-card-tone-${tone}` : "",
    onClick || hoverable ? "info-card-hoverable" : "",
    onClick ? "info-card-clickable" : "",
    className || "",
  ]
    .filter(Boolean)
    .join(" ");

  if (!onClick) {
    return <article className={classes}>{children}</article>;
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <div
      className={classes}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      onClick={onClick}
      onKeyDown={handleKeyDown}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  tooltip,
  children,
  actions,
  leading,
}: {
  // Tiêu đề đậm, một dòng, quá dài thì cắt bằng "…"
  title?: ReactNode;
  // Nội dung tooltip để xem đủ tiêu đề (mặc định lấy title nếu là chuỗi)
  tooltip?: string;
  // Các nhãn (badge) cạnh tiêu đề
  children?: ReactNode;
  // Nút / icon / thời gian ở bên phải, không bao giờ rớt dòng
  actions?: ReactNode;
  // Phần tử nhỏ trước tiêu đề (vd. chấm chưa đọc, avatar chữ cái)
  leading?: ReactNode;
}) {
  const titleTooltip =
    tooltip ?? (typeof title === "string" ? title : undefined);
  return (
    <div className="info-card-header">
      <div className="info-card-heading">
        {leading}
        {title != null && (
          <h3 className="info-card-title" title={titleTooltip}>
            {title}
          </h3>
        )}
        {children && <div className="info-card-badges">{children}</div>}
      </div>
      {actions && <div className="info-card-actions">{actions}</div>}
    </div>
  );
}

export function CardBody({ children }: { children: ReactNode }) {
  return <div className="info-card-body">{children}</div>;
}
