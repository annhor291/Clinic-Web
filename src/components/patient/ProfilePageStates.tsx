import { Link } from "react-router-dom";
import { ArrowLeft, SearchX } from "lucide-react";

export function ProfileSkeleton() {
  return (
    <div className="ui-card">
      <div
        className="skeleton-line"
        style={{ width: "45%", height: 22, marginBottom: 12 }}
      />
      <div className="skeleton-line" style={{ width: "80%", marginBottom: 8 }} />
      <div className="skeleton-line" style={{ width: "65%" }} />
    </div>
  );
}

// Id không tồn tại hoặc không thuộc tài khoản: không hiện bất kỳ dữ liệu nào
export function RelativeNotFound() {
  return (
    <div className="ui-card state-box">
      <SearchX size={38} />
      <h3>Không tìm thấy hồ sơ</h3>
      <p>Hồ sơ người thân này không tồn tại hoặc không thuộc tài khoản của bạn.</p>
      <Link to="/relatives" className="btn btn-teal">
        <ArrowLeft size={16} /> Quay lại quản lý người thân
      </Link>
    </div>
  );
}

export function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      className="btn btn-ghost btn-sm"
      style={{ paddingLeft: 0, marginBottom: "0.75rem" }}
    >
      <ArrowLeft size={16} /> {label}
    </Link>
  );
}

