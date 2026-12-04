import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { Info } from "lucide-react";

// Thông báo demo hiện mỗi lần tải / tải lại trang (F5, mở lại tab).
// Không lưu cờ vào bộ nhớ trình duyệt (không sessionStorage/localStorage/cookie): chỉ dùng biến cấp module
// trong bộ nhớ. Sau khi bấm "Tôi đã hiểu" hoặc nhấn Esc, chuyển trang bằng điều hướng nội bộ
// (ví dụ /login rồi quay lại /) trong cùng lần tải sẽ không hiện lại; tải lại trang thì biến bị xoá và hiện lại.
// Phải tích "Tôi đã đọc và chấp nhận tuân thủ" thì mới đóng được (nút hoặc Esc); mỗi lần hiện, ô tích bắt đầu ở trạng thái chưa tích.
const CONTACT_EMAIL = "annhd29012003@gmail.com";
const CONTACT_PHONE = "0792937031";
// Thẻ test công khai của VNPay sandbox (không phải thẻ thật)
const TEST_CARD: [string, string][] = [
  ["Ngân hàng", "NCB"],
  ["Số thẻ", "9704198526191432198"],
  ["Tên chủ thẻ", "NGUYEN VAN A"],
  ["Ngày phát hành", "07/15"],
  ["Mật khẩu OTP", "123456"],
];
let acknowledgedThisLoad = false;

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function DemoNoticeModal() {
  const [open, setOpen] = useState(() => !acknowledgedThisLoad);
  const [accepted, setAccepted] = useState(false);
  const checkboxRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<Element | null>(null);

  const close = useCallback(() => {
    if (!accepted) return;
    acknowledgedThisLoad = true;
    setOpen(false);
  }, [accepted]);

  // Mở: nhớ phần tử đang focus, đưa focus vào nút, khóa cuộn trang nền.
  // Đóng: trả focus và trả lại cuộn.
  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement;
    // Nút "Tôi đã hiểu" đang bị khóa nên focus vào ô tích trước
    checkboxRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      const prev = previousFocusRef.current;
      if (prev instanceof HTMLElement && prev.isConnected) prev.focus();
    };
  }, [open]);

  // Esc ở bất kỳ đâu trên trang: chỉ đóng khi đã tích chấp nhận
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  // Giữ focus trong hộp thoại khi nhấn Tab / Shift+Tab
  const handleKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab" || !dialogRef.current) return;
    const items = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE),
    );
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || !dialogRef.current.contains(active))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (active === last || !dialogRef.current.contains(active))) {
      e.preventDefault();
      first.focus();
    }
  };

  if (!open) return null;

  return (
    <div className="modal-backdrop demo-notice-backdrop">
      <div
        ref={dialogRef}
        className="demo-notice"
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-notice-title"
        aria-describedby="demo-notice-body"
        onKeyDown={handleKeyDown}
      >
        <div className="demo-notice-header">
          <Info size={20} aria-hidden="true" />
          <h2 id="demo-notice-title" className="demo-notice-title">
            Thông báo trước khi trải nghiệm
          </h2>
        </div>
        {/* Thân cuộn được khi nội dung dài; đầu thẻ và chân (nút) luôn hiển thị */}
        <div id="demo-notice-body" className="demo-notice-body" tabIndex={0}>
          <ul className="demo-notice-list">
            <li>
              Đây là <strong>sản phẩm demo</strong> phục vụ đồ án tốt nghiệp ngành
              Khoa học máy tính, <strong>không phải phòng khám đang hoạt động thật</strong>.
            </li>
            <li>
              Vui lòng nhập <strong>đúng địa chỉ Gmail của bạn</strong> để có thể trải
              nghiệm hệ thống một cách trọn vẹn.
            </li>
            <li>
              <strong>Không nhập thông tin cá nhân nhạy cảm hoặc thông tin y tế thật</strong>{" "}
              (số CCCD thật, tình trạng sức khỏe, thông tin thẻ ngân hàng); hãy dùng
              thông tin thử nghiệm.
            </li>
            <li>
              <strong>Về thanh toán:</strong> Lưu ý{" "}
              <strong>không thực hiện bất kỳ thanh toán nào bằng tài khoản cá nhân</strong>.
              Hãy dùng thẻ test sau của VNPay sandbox để thanh toán:
              <dl className="demo-notice-card" aria-label="Thẻ test VNPay sandbox">
                {TEST_CARD.map(([label, value]) => (
                  <div key={label} className="demo-notice-card-row">
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </li>
            <li>
              Xem{" "}
              <a href="/terms.html">
                <strong>Điều khoản sử dụng</strong>
              </a>{" "}
              và{" "}
              <a href="/privacy.html">
                <strong>Chính sách bảo mật</strong>
              </a>
              .
            </li>
            <li>
              Nếu có bất kỳ yêu cầu nào về việc sửa đổi thông tin trong hệ thống, vui
              lòng liên hệ: email{" "}
              <a className="demo-notice-mail" href={`mailto:${CONTACT_EMAIL}`}>
                {CONTACT_EMAIL}
              </a>{" "}
              và số điện thoại{" "}
              <a className="demo-notice-nowrap" href={`tel:${CONTACT_PHONE}`}>
                {CONTACT_PHONE}
              </a>
              .
            </li>
          </ul>
        </div>
        <div className="demo-notice-footer">
          <label className="demo-notice-accept" htmlFor="demo-notice-accept">
            <input
              ref={checkboxRef}
              id="demo-notice-accept"
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
            />
            <span>Tôi đã đọc và chấp nhận tuân thủ</span>
          </label>
          <button
            ref={buttonRef}
            type="button"
            className="btn btn-accent demo-notice-btn"
            onClick={close}
            disabled={!accepted}
            aria-disabled={!accepted}
            title={accepted ? undefined : "Hãy tích ô xác nhận trước"}
          >
            Tôi đã hiểu
          </button>
        </div>
      </div>
    </div>
  );
}
