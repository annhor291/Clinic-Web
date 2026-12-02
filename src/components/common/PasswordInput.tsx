import { useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";

/** Ô mật khẩu có nút hiện / ẩn (bấm được bằng bàn phím: là <button>). */
export function PasswordInput({
  className = "form-input",
  disabled,
  style,
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [visible, setVisible] = useState(false);
  const label = visible ? "Ẩn mật khẩu" : "Hiện mật khẩu";
  return (
    <div style={{ position: "relative" }}>
      <input
        {...rest}
        type={visible ? "text" : "password"}
        className={className}
        disabled={disabled}
        style={{ paddingRight: 42, ...style }}
      />
      <button
        type="button"
        className="password-toggle"
        onClick={() => setVisible((v) => !v)}
        disabled={disabled}
        aria-label={label}
        aria-pressed={visible}
        title={label}
      >
        {visible ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  );
}
