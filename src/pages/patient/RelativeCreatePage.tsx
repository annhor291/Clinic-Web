import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUnsavedChangesGuard } from "@/components/common/useUnsavedChangesGuard";
import { RelativeForm } from "@/components/patient/RelativeForm";
import { BackLink } from "@/components/patient/ProfilePageStates";

// /relatives/new — THÊM hồ sơ người thân
export function RelativeCreatePage() {
  const navigate = useNavigate();
  const [dirty, setDirty] = useState(false);
  const guard = useUnsavedChangesGuard(dirty);

  return (
    <div className="page-container page-narrow">
      <BackLink to="/relatives" label="Quay lại quản lý người thân" />

      <div className="page-header">
        <div>
          <div className="page-eyebrow">Quản lý người thân</div>
          <h1 className="page-title">Thêm người thân</h1>
          <p className="page-subtitle">
            Tạo hồ sơ khám cho người thân để đặt lịch nhanh chóng
          </p>
        </div>
      </div>

      <RelativeForm
        relative={null}
        onSaved={() => {
          // Đã lưu → cho phép điều hướng; danh sách tải lại từ BE nên thấy ngay người vừa thêm
          guard.allowNavigation();
          navigate("/relatives", { state: { flash: "Đã thêm người thân" } });
        }}
        onCancel={() => {
          // Người dùng chủ động bấm "Hủy" → về danh sách, không hỏi lại
          guard.allowNavigation();
          navigate("/relatives");
        }}
        onDirtyChange={setDirty}
      />

      {guard.dialog}
    </div>
  );
}
