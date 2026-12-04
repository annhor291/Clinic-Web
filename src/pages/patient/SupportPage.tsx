import type { ReactNode } from "react";
import {
  Bug,
  Building2,
  Clock,
  CreditCard,
  Mail,
  MapPin,
  Phone,
  Send,
  ListChecks,
  MessageSquareWarning,
} from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/common/Card";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";
import { useClinicInfo } from "@/api/clinicService";
import { VNPAY_TEST_CARD } from "@/config/demo";

// Số di động 10 số bắt đầu bằng 0 hiển thị dạng "0792 937 031"; số khác giữ nguyên
function formatPhoneDisplay(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (/^0\d{9}$/.test(digits)) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  return phone;
}

function toTelHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

const FEEDBACK_SUBJECT = "[NUNU-Clinic] Góp ý / báo lỗi";
const FEEDBACK_BODY = [
  "Trang đang dùng (đường dẫn hoặc tên trang): ",
  "",
  "Mô tả lỗi / góp ý: ",
  "",
  "Thời điểm xảy ra (ngày, giờ): ",
  "",
].join("\n");

function buildFeedbackMailto(email: string): string {
  return `mailto:${email}?subject=${encodeURIComponent(
    FEEDBACK_SUBJECT,
  )}&body=${encodeURIComponent(FEEDBACK_BODY)}`;
}

function ContactRow({
  icon,
  label,
  children,
  action,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <li className="support-contact-row">
      <span className="support-contact-icon" aria-hidden="true">
        {icon}
      </span>
      <div className="support-contact-text">
        <div className="support-contact-label">{label}</div>
        <div className="support-contact-value">{children}</div>
      </div>
      {action && <div className="support-contact-action">{action}</div>}
    </li>
  );
}

export function SupportPage() {
  // Cùng nguồn và cùng dự phòng với trang chủ công khai (GET /clinic)
  const clinic = useClinicInfo();

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Trợ giúp"
        title="Hỗ trợ & liên hệ"
        description="Bạn gặp khó khăn khi sử dụng hệ thống? Liên hệ trực tiếp với chúng tôi."
      />

      <div className="grid-2 support-grid">
        <Card>
          <CardHeader
            title="Liên hệ trực tiếp"
            leading={<Phone size={17} aria-hidden="true" />}
          />
          <CardBody>
            <ul className="support-contact-list">
              {clinic.name && (
                <ContactRow icon={<Building2 size={18} />} label="Phòng khám">
                  {clinic.name}
                </ContactRow>
              )}
              {clinic.address && (
                <ContactRow icon={<MapPin size={18} />} label="Địa chỉ">
                  {clinic.address}
                </ContactRow>
              )}
              {clinic.openingHours && (
                <ContactRow icon={<Clock size={18} />} label="Giờ làm việc">
                  {clinic.openingHours}
                </ContactRow>
              )}
              {clinic.phone && (
                <ContactRow
                  icon={<Phone size={18} />}
                  label="Số điện thoại"
                  action={
                    <a
                      className="btn btn-accent btn-sm"
                      href={toTelHref(clinic.phone)}
                    >
                      <Phone size={15} aria-hidden="true" /> Gọi ngay
                    </a>
                  }
                >
                  <a className="support-link" href={toTelHref(clinic.phone)}>
                    {formatPhoneDisplay(clinic.phone)}
                  </a>
                </ContactRow>
              )}
              {clinic.email && (
                <ContactRow
                  icon={<Mail size={18} />}
                  label="Email"
                  action={
                    <a
                      className="btn btn-outline btn-sm"
                      href={`mailto:${clinic.email}`}
                    >
                      <Mail size={15} aria-hidden="true" /> Gửi email
                    </a>
                  }
                >
                  <a className="support-link" href={`mailto:${clinic.email}`}>
                    {clinic.email}
                  </a>
                </ContactRow>
              )}
            </ul>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Báo lỗi / góp ý"
            leading={<MessageSquareWarning size={17} aria-hidden="true" />}
          />
          <CardBody>
            <p className="support-text">
              Nếu gặp lỗi hoặc muốn góp ý, hãy gửi email cho phòng khám kèm các
              thông tin sau để chúng tôi xử lý nhanh hơn:
            </p>
            <ul className="support-bullets">
              <li>Trang bạn đang dùng (đường dẫn hoặc tên trang).</li>
              <li>Mô tả lỗi hoặc nội dung góp ý.</li>
              <li>Thời điểm xảy ra (ngày, giờ).</li>
            </ul>
            {clinic.email ? (
              <a
                className="btn btn-accent"
                href={buildFeedbackMailto(clinic.email)}
              >
                <Send size={16} aria-hidden="true" /> Gửi góp ý qua email
              </a>
            ) : (
              <p className="support-text support-muted">
                <Bug size={14} aria-hidden="true" /> Chưa có email liên hệ của
                phòng khám. Vui lòng gọi số điện thoại ở mục Liên hệ trực tiếp.
              </p>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Hướng dẫn nhanh"
            leading={<ListChecks size={17} aria-hidden="true" />}
          />
          <CardBody>
            <ol className="support-steps">
              <li>
                Vào <strong>Tìm bác sĩ &amp; Đặt lịch</strong>, chọn chuyên khoa
                hoặc bác sĩ phù hợp.
              </li>
              <li>
                Chọn ngày và khung giờ còn trống, kiểm tra hồ sơ khám rồi xác
                nhận đặt lịch.
              </li>
              <li>
                Lịch mới ở trạng thái <strong>chờ duyệt</strong>; bạn sẽ nhận
                thông báo khi phòng khám duyệt lịch.
              </li>
              <li>
                Sau khi lịch được duyệt, bạn có thể{" "}
                <strong>thanh toán trước</strong> (không bắt buộc) trước giờ bắt
                đầu khám.
              </li>
              <li>
                Theo dõi trạng thái lịch tại <strong>Lịch hẹn của tôi</strong>.
              </li>
            </ol>
            <p className="support-text">
              <strong>Hủy lịch:</strong> được hủy trước giờ bắt đầu khám; khoản
              đã thanh toán được hoàn 100%.
              <br />
              <strong>Đổi lịch:</strong> lịch chờ duyệt đổi được bất cứ lúc nào;
              lịch đã duyệt phải đổi trước giờ khám ít nhất 2 giờ.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Thông tin thanh toán thử nghiệm"
            leading={<CreditCard size={17} aria-hidden="true" />}
          />
          <CardBody>
            <p className="support-text">
              Không thanh toán bằng tài khoản cá nhân. Hãy dùng thẻ test sau của
              VNPay sandbox:
            </p>
            <dl
              className="demo-notice-card support-test-card"
              aria-label="Thẻ test VNPay sandbox"
            >
              {VNPAY_TEST_CARD.map(([label, value]) => (
                <div key={label} className="demo-notice-card-row">
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </CardBody>
        </Card>
      </div>

      <p className="support-footnote">
        Hệ thống đang ở giai đoạn thuyết trình/thử nghiệm phục vụ đồ án. Xem{" "}
        <a href="/terms.html">Điều khoản sử dụng</a> và{" "}
        <a href="/privacy.html">Chính sách bảo mật</a>.
      </p>
    </PageContainer>
  );
}
