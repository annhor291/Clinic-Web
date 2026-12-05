import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUnsavedChangesGuard } from "@/components/common/useUnsavedChangesGuard";
import { patientService, type PatientProfile } from "@/api/patientService";
import { useAuth } from "@/contexts/AuthContext";
import { extractApiError, isNotFoundError } from "@/utils/apiError";
import { ProfileForm } from "@/components/patient/ProfileForm";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";

// /profile/edit — CẬP NHẬT hồ sơ bệnh nhân (hoặc TẠO nếu tài khoản chưa có hồ sơ)
export function PatientProfileEditPage() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const guard = useUnsavedChangesGuard(dirty);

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

  const handleSaved = (saved: PatientProfile) => {
    // Cập nhật luôn họ tên trong phiên đăng nhập để header và lời chào ở /app
    // hiện tên mới ngay, không cần đăng nhập lại
    const fullName = saved?.fullName?.trim();
    updateUser({
      ...(saved?.id ? { profileId: saved.id } : {}),
      ...(fullName ? { username: fullName } : {}),
    });
    // Đã lưu: không còn thay đổi chưa lưu → cho phép điều hướng
    guard.allowNavigation();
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
    <PageContainer size="narrow">
      <PageHeader
        backTo="/profile"
        eyebrow="Hồ sơ cá nhân"
        title={isCreating ? "Tạo hồ sơ bệnh nhân" : "Cập nhật hồ sơ"}
        description="Thông tin định danh và sức khỏe cơ bản dùng cho các lượt đặt lịch khám"
      />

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
          onCancel={() => {
            // Chỉ khi TẠO hồ sơ: người dùng chủ động hủy → rời trang không hỏi lại
            guard.allowNavigation();
            navigate("/profile");
          }}
          onDirtyChange={setDirty}
        />
      )}

      {guard.dialog}
    </PageContainer>
  );
}
