import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useUnsavedChangesWarning } from "@/components/common/useUnsavedChangesWarning";
import { RelativeForm } from "@/components/patient/RelativeForm";
import {
  ProfileSkeleton,
  RelativeNotFound,
  UnsavedBackLink,
} from "@/components/patient/ProfilePageStates";
import { useRelativeById } from "@/components/patient/useRelativeById";

// /relatives/:id/edit — CẬP NHẬT hồ sơ người thân
export function RelativeEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { relative, loading, errorMsg, notFound } = useRelativeById(id);

  const detailPath = `/relatives/${id}`;
  const [dirty, setDirty] = useState(false);
  useUnsavedChangesWarning(dirty);

  return (
    <div className="page-container page-narrow">
      <UnsavedBackLink
        to={relative ? detailPath : "/relatives"}
        label={relative ? "Quay lại hồ sơ" : "Quay lại quản lý người thân"}
        dirty={dirty}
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
          onSaved={() =>
            // Trang chi tiết tải lại danh sách từ BE khi vào trang → luôn là bản mới
            navigate(detailPath, {
              state: { flash: "Đã cập nhật hồ sơ thành công" },
            })
          }
          onCancel={() => navigate(detailPath)}
          onDirtyChange={setDirty}
        />
      )}
    </div>
  );
}
