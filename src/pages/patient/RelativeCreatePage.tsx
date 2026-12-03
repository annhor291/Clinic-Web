import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUnsavedChangesGuard } from "@/components/common/useUnsavedChangesGuard";
import { RelativeForm } from "@/components/patient/RelativeForm";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";

// /relatives/new — THÊM hồ sơ người thân
export function RelativeCreatePage() {
  const navigate = useNavigate();
  const [dirty, setDirty] = useState(false);
  const guard = useUnsavedChangesGuard(dirty);

  return (
    <PageContainer size="narrow">
      <PageHeader
        backTo="/relatives"
        eyebrow="Quản lý người thân"
        title="Thêm người thân"
        description="Tạo hồ sơ khám cho người thân để đặt lịch nhanh chóng"
      />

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
    </PageContainer>
  );
}
