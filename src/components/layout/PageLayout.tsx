import type { ReactNode } from "react";
import { BackButton } from "@/components/common/BackButton";

interface PageContainerProps {
  /** default: class page-container; narrow: class page-container page-narrow (như trước). */
  size?: "default" | "narrow";
  className?: string;
  children: ReactNode;
}

// Chỉ trả lại đúng các class cũ, không tự đặt bề rộng hay căn lề mới.
export function PageContainer({
  size = "default",
  className,
  children,
}: PageContainerProps) {
  const classes = ["page-container"];
  if (size === "narrow") classes.push("page-narrow");
  if (className) classes.push(className);
  return <div className={classes.join(" ")}>{children}</div>;
}

interface PageHeaderProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Nút hành động bên phải tiêu đề. */
  actions?: ReactNode;
  /** Có nút Quay lại; giá trị là trang cha dùng khi không có trang trước trong ứng dụng. */
  backTo?: string;
}

// Banner tiêu đề dùng chung: thẻ bo góc nền xanh chủ đạo, chữ trắng, căn trái,
// chiều cao cố định cho mọi trang. Đặt ở đầu PageContainer nên cùng bề rộng thân trang.
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  backTo,
}: PageHeaderProps) {
  return (
    <section className="page-banner">
      {backTo && <BackButton fallback={backTo} />}
      <div className="page-banner-row">
        <div className="page-banner-text">
          {eyebrow && <div className="page-eyebrow">{eyebrow}</div>}
          <h1
            className="page-title"
            title={typeof title === "string" ? title : undefined}
          >
            {title}
          </h1>
          {description && (
            <p
              className="page-subtitle"
              title={typeof description === "string" ? description : undefined}
            >
              {description}
            </p>
          )}
        </div>
        {actions && <div className="page-banner-actions">{actions}</div>}
      </div>
    </section>
  );
}
