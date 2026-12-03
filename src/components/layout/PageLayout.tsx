import { useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { BackButton } from "@/components/common/BackButton";
import { PageBannerSlotContext } from "@/components/layout/pageBannerSlot";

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

// Banner tiêu đề dùng chung (nền xanh chủ đạo, chữ trắng, căn trái).
// Nằm ở cấp layout, tách khỏi thân trang nên không bị bó theo bề rộng của thân.
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  backTo,
}: PageHeaderProps) {
  const slot = useContext(PageBannerSlotContext);

  const banner = (
    <section className="page-banner">
      <div className="page-banner-inner">
        {backTo && <BackButton fallback={backTo} />}
        <div className="page-banner-row">
          <div className="page-banner-text">
            {eyebrow && <div className="page-eyebrow">{eyebrow}</div>}
            <h1 className="page-title">{title}</h1>
            {description && <p className="page-subtitle">{description}</p>}
          </div>
          {actions && <div className="page-banner-actions">{actions}</div>}
        </div>
      </div>
    </section>
  );

  // Ngoài MainLayout (không có vị trí banner) thì hiện ngay tại chỗ
  return slot ? createPortal(banner, slot) : banner;
}
