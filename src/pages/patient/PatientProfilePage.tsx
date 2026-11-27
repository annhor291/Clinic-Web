import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, FileHeart, Save, UserCheck } from "lucide-react";
import { patientService, type PatientProfile } from "@/api/patientService";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";
import axios from "axios";

const EMPTY_PROFILE: PatientProfile = {
  fullName: "",
  dateOfBirth: "",
  gender: "MALE",
  phone: "",
  email: "",
  address: "",
  identityNumber: "",
  medicalHistory: "",
  allergies: "",
};

export function PatientProfilePage() {
  const { user, updateUser } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState<PatientProfile>({
    ...EMPTY_PROFILE,
    fullName: user?.profileId != null ? user.username || "" : "",
    email: user?.email || "",
  });
  const [isNewProfile, setIsNewProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    patientService
      .getMyProfile()
      .then((data) => {
        if (!active) return;
        if (data && data.id) {
          setForm({
            ...EMPTY_PROFILE,
            ...data,
            dateOfBirth: data.dateOfBirth ? data.dateOfBirth.slice(0, 10) : "",
          });
          setIsNewProfile(false);
        } else {
          setIsNewProfile(true);
        }
      })
      .catch((err) => {
        if (!active) return;
        if (axios.isAxiosError(err) && err.response?.status === 404) {
          setIsNewProfile(true);
        } else {
          setErrorMsg(extractApiError(err, "Không thể tải hồ sơ bệnh nhân."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      const saved = isNewProfile
        ? await patientService.createMyProfile(form)
        : await patientService.updateMyProfile(form);

      setForm((prev) => ({ ...prev, ...saved }));
      setIsNewProfile(false);
      sessionStorage.removeItem("promptPatientProfile");

      // Đồng bộ lại profileId và tên hiển thị (họ tên trong hồ sơ) trên thanh đầu trang
      const resolvedName = saved?.fullName || form.fullName.trim();
      updateUser({
        profileId: saved?.id ?? user?.profileId ?? null,
        username: resolvedName,
      });

      toast.success(
        isNewProfile
          ? "Tạo hồ sơ bệnh nhân thành công!"
          : "Cập nhật hồ sơ thành công!",
      );
    } catch (err) {
      setErrorMsg(
        extractApiError(err, "Lưu hồ sơ thất bại, vui lòng kiểm tra lại."),
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="page-container page-narrow">
        <div className="ui-card">
          <div
            className="skeleton-line"
            style={{ width: "40%", height: 24, marginBottom: 16 }}
          />
          <div
            className="skeleton-line"
            style={{ height: 42, marginBottom: 12 }}
          />
          <div
            className="skeleton-line"
            style={{ height: 42, marginBottom: 12 }}
          />
          <div className="skeleton-line" style={{ height: 90 }} />
        </div>
      </div>
    );
  }

  return (
    <div className="page-container page-narrow">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Hồ sơ y tế cá nhân</div>
          <h1 className="page-title">
            {isNewProfile ? "Tạo hồ sơ bệnh nhân" : "Hồ sơ của tôi"}
          </h1>
          <p className="page-subtitle">
            {isNewProfile
              ? "Bạn cần hoàn tất hồ sơ y tế cơ bản trước khi đặt lịch khám bệnh."
              : "Thông tin này sẽ được sử dụng tự động khi bạn đặt lịch khám."}
          </p>
        </div>
        {!isNewProfile && (
          <span className="ui-badge ui-badge-teal">
            <UserCheck size={14} style={{ marginRight: 4 }} /> Đã kích hoạt hồ
            sơ
          </span>
        )}
      </div>

      {isNewProfile && (
        <div className="alert-banner alert-warning">
          <FileHeart size={19} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            Chào mừng bạn! Vui lòng khai báo thông tin hành chính bên dưới để mở
            khoá tính năng đặt lịch khám.
          </span>
        </div>
      )}

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

      <form className="ui-card" onSubmit={handleSubmit}>
        <h3 style={{ fontSize: "1.05rem", marginBottom: "1rem" }}>
          1. Thông tin hành chính
        </h3>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Họ và tên đầy đủ *</label>
            <input
              type="text"
              required
              className="form-input"
              placeholder="Nguyễn Văn A"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Số điện thoại liên hệ *</label>
            <input
              type="tel"
              required
              className="form-input"
              placeholder="0901234567"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Ngày sinh *</label>
            <input
              type="date"
              required
              className="form-input"
              value={form.dateOfBirth}
              onChange={(e) =>
                setForm({ ...form, dateOfBirth: e.target.value })
              }
            />
          </div>

          <div className="form-group">
            <label className="form-label">Giới tính *</label>
            <select
              className="form-select"
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
            >
              <option value="MALE">Nam</option>
              <option value="FEMALE">Nữ</option>
              <option value="OTHER">Khác</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Số CCCD / CMND</label>
            <input
              type="text"
              className="form-input"
              placeholder="079099001234"
              value={form.identityNumber || ""}
              onChange={(e) =>
                setForm({ ...form, identityNumber: e.target.value })
              }
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email nhận phiếu khám</label>
            <input
              type="email"
              className="form-input"
              placeholder="example@email.com"
              value={form.email || ""}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Địa chỉ thường trú</label>
          <input
            type="text"
            className="form-input"
            placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố"
            value={form.address || ""}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </div>

        <hr
          style={{
            border: 0,
            borderTop: "1px solid var(--color-border)",
            margin: "1.25rem 0",
          }}
        />

        <h3 style={{ fontSize: "1.05rem", marginBottom: "1rem" }}>
          2. Tiền sử y tế (Không bắt buộc)
        </h3>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Tiền sử bệnh lý</label>
            <textarea
              className="form-textarea"
              placeholder="Ví dụ: Cao huyết áp, tiểu đường, hen suyễn..."
              value={form.medicalHistory || ""}
              onChange={(e) =>
                setForm({ ...form, medicalHistory: e.target.value })
              }
            />
          </div>

          <div className="form-group">
            <label className="form-label">Dị ứng thuốc / thức ăn</label>
            <textarea
              className="form-textarea"
              placeholder="Ví dụ: Dị ứng Penicillin, hải sản..."
              value={form.allergies || ""}
              onChange={(e) => setForm({ ...form, allergies: e.target.value })}
            />
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            marginTop: "0.75rem",
          }}
        >
          <button type="submit" className="btn btn-teal" disabled={saving}>
            {saving ? (
              "Đang lưu..."
            ) : isNewProfile ? (
              <>
                <CheckCircle2 size={17} /> Tạo hồ sơ bệnh nhân
              </>
            ) : (
              <>
                <Save size={17} /> Lưu thay đổi
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
