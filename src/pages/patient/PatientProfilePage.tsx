import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, CheckCircle2, Pencil, UserCircle, UserPlus } from "lucide-react";
import { patientService, type PatientProfile } from "@/api/patientService";
import { useAuth } from "@/contexts/AuthContext";
import { extractApiError, isNotFoundError } from "@/utils/apiError";
import { needsGuardianSupplement } from "@/utils/guardian";
import { Card, CardBody, CardHeader } from "@/components/common/Card";
import { ProfileDetailView } from "@/components/patient/ProfileDetailView";
import { FlashBanner, useFlashMessage } from "@/components/common/FlashBanner";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";

// /profile — XEM hồ sơ bệnh nhân của chủ tài khoản (chỉ đọc)
export function PatientProfilePage() {
  const { user, updateUser } = useAuth();
  const flash = useFlashMessage();

  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg(null);
    patientService
      .getMyProfile()
      .then((data) => {
        if (!active) return;
        setProfile(data);
        const fullName = data?.fullName?.trim();
        if (
          data?.id &&
          (user?.profileId !== data.id ||
            (fullName && user?.username !== fullName))
        ) {
          updateUser({
            profileId: data.id,
            ...(fullName ? { username: fullName } : {}),
          });
        }
      })
      .catch((err) => {
        if (!active) return;
        // BE trả 404 khi tài khoản chưa có hồ sơ → coi là chưa có hồ sơ, không phải lỗi
        if (isNotFoundError(err)) {
          setProfile(null);
          return;
        }
        setErrorMsg(extractApiError(err, "Không thể tải hồ sơ bệnh nhân."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [updateUser, user?.profileId, user?.username]);

  const hasProfile = Boolean(profile?.id);
  const showGuardianWarning =
    profile != null && needsGuardianSupplement(profile);

  return (
    <PageContainer size="narrow">
      <PageHeader
        eyebrow="Hồ sơ cá nhân"
        title="Hồ sơ bệnh nhân"
        description="Thông tin định danh và sức khỏe cơ bản dùng cho các lượt đặt lịch khám"
        actions={
          <>
            {!loading && !errorMsg && (
              <span
                className={`ui-badge ${
                  hasProfile ? "ui-badge-success" : "ui-badge-warning"
                }`}
              >
                {hasProfile ? (
                  <>
                    <CheckCircle2 size={13} style={{ marginRight: 4 }} /> Đã có hồ
                    sơ
                  </>
                ) : (
                  <>
                    <AlertCircle size={13} style={{ marginRight: 4 }} /> Chưa tạo
                    hồ sơ
                  </>
                )}
              </span>
            )}
          </>
        }
      />

      <FlashBanner message={flash.message} onDismiss={flash.dismiss} />

      {showGuardianWarning && (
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
          <Link to="/profile/edit" className="btn btn-outline btn-sm">
            Bổ sung
          </Link>
        </div>
      )}

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

      {loading ? (
        <div className="ui-card">
          <div
            className="skeleton-line"
            style={{ width: "45%", height: 22, marginBottom: 12 }}
          />
          <div
            className="skeleton-line"
            style={{ width: "80%", marginBottom: 8 }}
          />
          <div className="skeleton-line" style={{ width: "65%" }} />
        </div>
      ) : errorMsg ? null : !hasProfile || !profile ? (
        <div className="ui-card state-box">
          <UserCircle size={38} />
          <h3>Bạn chưa có hồ sơ bệnh nhân</h3>
          <p>Tạo hồ sơ để đặt lịch khám cho bản thân.</p>
          <Link to="/profile/edit" className="btn btn-primary-action">
            <UserPlus size={16} /> Tạo hồ sơ
          </Link>
        </div>
      ) : (
        <Card>
          <CardHeader
            title="Thông tin bệnh nhân"
            actions={
              <Link
                to="/profile/edit"
                className="btn btn-primary-action btn-sm"
                aria-label="Cập nhật hồ sơ bệnh nhân"
              >
                <Pencil size={15} /> Cập nhật hồ sơ
              </Link>
            }
          />
          <CardBody>
            <ProfileDetailView
              data={profile}
              email={profile.email || user?.email || ""}
            />
          </CardBody>
        </Card>
      )}
    </PageContainer>
  );
}
