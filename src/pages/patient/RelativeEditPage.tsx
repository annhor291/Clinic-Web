import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useUnsavedChangesGuard } from "@/components/common/useUnsavedChangesGuard";
import { RelativeForm } from "@/components/patient/RelativeForm";
import {
  BackLink,
  ProfileSkeleton,
  RelativeNotFound,
} from "@/components/patient/ProfilePageStates";
import { useRelativeById } from "@/components/patient/useRelativeById";

// /relatives/:id/edit — CẬP NHẬT hồ sơ người thân
export function RelativeEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { relative, loading, errorMsg, notFound } = useRelativeById(id);

  const detailPath = `/relatives/${id}`;
  const [dirty, setDirty] = useState(false);
  const guard = useUnsavedChangesGuard(dirty);

  return (
    <div className="page-container page-narrow">
      <BackLink
        to={relative ? detailPath : "/relatives"}
        label={relative ? "Quay lại hồ sơ" : "Quay lại quản lý người thân"}
      />

      <div className="page-header">
        <div>
          <div className="page-eyebrow">Quản lý người thân</div>
          <h1 className="page-title">
            {relative
              ? `Cập nhật hồ sơ: ${relative.fullName}`
              : "Cập nhật hồ sơ"}
          </h1>
        </div>
      </div>

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

      {loading ? (
        <ProfileSkeleton />
      ) : errorMsg ? null : notFound || !relative ? (
        <RelativeNotFound />
      ) : (
        <RelativeForm
          relative={relative}
          onSaved={() => {
            // Đã lưu → cho phép điều hướng; trang chi tiết tải lại dữ liệu mới từ BE
            guard.allowNavigation();
            navigate(detailPath, {
              state: { flash: "Đã cập nhật hồ sơ thành công" },
            });
          }}
          onCancel={() => navigate(detailPath)}
          onDirtyChange={setDirty}
        />
      )}

      {guard.dialog}
    </div>
  );
}
