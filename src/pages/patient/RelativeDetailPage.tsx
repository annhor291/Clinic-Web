import { Link, useParams } from "react-router-dom";
import { Pencil } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/common/Card";
import { ProfileDetailView } from "@/components/patient/ProfileDetailView";
import {
  BackLink,
  ProfileSkeleton,
  RelativeNotFound,
} from "@/components/patient/ProfilePageStates";
import { useRelativeById } from "@/components/patient/useRelativeById";
import { needsGuardianSupplement } from "@/utils/guardian";
import { FlashBanner, useFlashMessage } from "@/components/common/FlashBanner";

// /relatives/:id — XEM chi tiết hồ sơ người thân (chỉ đọc)
export function RelativeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { relative, loading, errorMsg, notFound } = useRelativeById(id);
  const flash = useFlashMessage();

  const needGuardian = relative != null && needsGuardianSupplement(relative);

  return (
    <div className="page-container page-narrow">
      <BackLink to="/relatives" label="Quay lại quản lý người thân" />

      <div className="page-header">
        <div>
          <div className="page-eyebrow">Quản lý người thân</div>
          <h1 className="page-title">
            {relative
              ? `Chi tiết hồ sơ: ${relative.fullName}`
              : "Chi tiết hồ sơ"}
          </h1>
        </div>
      </div>

      <FlashBanner message={flash.message} onDismiss={flash.dismiss} />

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

      {loading ? (
        <ProfileSkeleton />
      ) : errorMsg ? null : notFound || !relative ? (
        <RelativeNotFound />
      ) : (
        <>
          {needGuardian && (
            <div
              className="alert-banner alert-warning"
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "0.75rem",
                flexWrap: "wrap",
              }}
            >
              <span>Cần bổ sung thông tin người giám hộ trước khi đặt lịch</span>
              <Link
                to={`/relatives/${relative.id}/edit`}
                className="btn btn-outline btn-sm"
              >
                Bổ sung
              </Link>
            </div>
          )}

          <Card>
            <CardHeader
              title={relative.fullName}
              actions={
                <Link
                  to={`/relatives/${relative.id}/edit`}
                  className="btn btn-outline btn-sm"
                  aria-label={`Chỉnh sửa hồ sơ ${relative.fullName}`}
                >
                  <Pencil size={15} /> Chỉnh sửa
                </Link>
              }
            >
              <span className="ui-badge ui-badge-info">
                {relative.relationshipLabel || "Người thân"}
              </span>
            </CardHeader>
            <CardBody>
              <ProfileDetailView
                data={relative}
                email={relative.contactEmail || ""}
                emailLabel="Email liên hệ"
                showRelationship
              />
            </CardBody>
          </Card>
        </>
      )}
    </div>
  );
}
