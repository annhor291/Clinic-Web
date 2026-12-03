import { ArrowLeft } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { findBackDelta } from "@/utils/navHistory";

interface BackButtonProps {
  /** Trang cha dùng khi không có trang trước trong ứng dụng (mở thẳng link, tải ở tab mới). */
  fallback: string;
  label?: string;
}

// Nút "Quay lại" dùng chung (hiện trong banner tiêu đề): về trang trước trong
// ứng dụng nếu có, ngược lại đi tới trang cha (fallback).
export function BackButton({ fallback, label = "Quay lại" }: BackButtonProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const handleClick = () => {
    const delta = findBackDelta(location.pathname);
    if (delta != null) {
      navigate(delta);
    } else {
      navigate(fallback);
    }
  };

  return (
    <button
      type="button"
      className="btn btn-ghost btn-sm back-button"
      onClick={handleClick}
    >
      <ArrowLeft size={16} /> {label}
    </button>
  );
}
