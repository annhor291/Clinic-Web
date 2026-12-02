import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BackLink } from "@/components/patient/ProfilePageStates";
import { patientService, type PatientProfile } from "@/api/patientService";
import { useAuth } from "@/contexts/AuthContext";
import { extractApiError, isNotFoundError } from "@/utils/apiError";
import { needsGuardianSupplement } from "@/utils/guardian";
import { ProfileForm } from "@/components/patient/ProfileForm";

// /profile/edit — SỬA hồ sơ bệnh nhân (hoặc TẠO nếu tài khoản chưa có hồ sơ)
export function PatientProfileEditPage() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    patientService
      .getMyProfile()
      .then((data) => {
        if (active) setProfile(data);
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
  }, []);

  const isCreating = !loading && !profile?.id;
  const showGuardianWarning =
    profile != null && needsGuardianSupplement(profile);

  const handleSaved = (saved: PatientProfile) => {
    if (saved?.id) {
      updateUser({ profileId: saved.id });
    }
    // Thông báo hiển thị ở trang đích /profile (trang này tải lại hồ sơ mới từ BE)
    navigate("/profile", {
      state: {
        flash: isCreating
          ? "Đã tạo hồ sơ thành công"
          : "Đã cập nhật hồ sơ thành công",
      },
    });
  };

  return (
    <div className="page-container page-narrow">
      <BackLink to="/profile" label="Quay lại hồ sơ" />

      <div className="page-header">
        <div>
          <div className="page-eyebrow">Hồ sơ cá nhân</div>
          <h1 className="page-title">
            {isCreating ? "Tạo hồ sơ bệnh nhân" : "Chỉnh sửa hồ sơ"}
          </h1>
          <p className="page-subtitle">
            Thông tin định danh và sức khỏe cơ bản dùng cho các lượt đặt lịch
            khám
          </p>
        </div>
      </div>

      {showGuardianWarning && (
        <div className="alert-banner alert-warning">
          Cần bổ sung thông tin người giám hộ trước khi đặt lịch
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
      ) : errorMsg ? null : (
        <ProfileForm
          profile={profile}
          userEmail={user?.email}
          onSaved={handleSaved}
          onCancel={() => navigate("/profile")}
        />
      )}
    </div>
  );
}
