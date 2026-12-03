import { useEffect, useState, type FormEvent } from "react";
import { Save, Stethoscope } from "lucide-react";
import { doctorPortalService } from "@/api/doctorPortalService";
import type { DoctorItem } from "@/api/patientService";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";
import {
  DOCTOR_TITLE_MAX_LENGTH,
  DOCTOR_TITLE_OPTIONS,
} from "@/utils/doctorName";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";

export function DoctorProfilePage() {
  const toast = useToast();
  const [doctor, setDoctor] = useState<DoctorItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    doctorPortalService
      .getMyDoctorProfile()
      .then((data) => {
        if (active) setDoctor(data);
      })
      .catch((err) => {
        if (active)
          setErrorMsg(extractApiError(err, "Không thể tải hồ sơ bác sĩ."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!doctor?.id) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      // Gửi đúng các trường DoctorUpdateRequest của BE. Không gửi consultationFee:
      // BE chỉ cho admin đổi phí khám (bác sĩ gửi phí khác sẽ bị từ chối).
      const updated = await doctorPortalService.updateDoctorProfile(doctor.id, {
        fullName: doctor.fullName?.trim(),
        title: (doctor.title || "").trim(),
        experienceYears: doctor.experienceYears,
        bio: doctor.bio,
      });
      setDoctor((prev) => ({ ...prev, ...updated }));
      toast.success("Cập nhật hồ sơ chuyên môn thành công!");
    } catch (err) {
      setErrorMsg(extractApiError(err, "Cập nhật hồ sơ thất bại."));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <PageContainer size="narrow">
        <div className="ui-card">
          <div className="skeleton-line" style={{ height: 120 }} />
        </div>
      </PageContainer>
    );
  }

  if (!doctor) {
    return (
      <PageContainer size="narrow">
        <div className="alert-banner alert-danger">
          {errorMsg || "Tài khoản này chưa được liên kết với hồ sơ bác sĩ."}
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer size="narrow">
      <PageHeader
        eyebrow="Thông tin chuyên môn"
        title="Hồ sơ bác sĩ"
        actions={
          <>
            {doctor.specialtyName && (
              <span className="ui-badge ui-badge-teal">
                <Stethoscope size={14} style={{ marginRight: 4 }} />
                {doctor.specialtyName}
              </span>
            )}
          </>
        }
      />

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

      <form className="ui-card" onSubmit={handleSave}>
        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Họ và tên bác sĩ *</label>
            <input
              type="text"
              required
              className="form-input"
              value={doctor.fullName || ""}
              onChange={(e) =>
                setDoctor({ ...doctor, fullName: e.target.value })
              }
            />
          </div>

          <div className="form-group">
            <label className="form-label">Học hàm / Học vị</label>
            {/* BE lưu ở `title` (chuỗi tự do, tối đa 50 ký tự), vd. "BS", "ThS.BS" */}
            <input
              type="text"
              className="form-input"
              list="doctor-profile-title-options"
              maxLength={DOCTOR_TITLE_MAX_LENGTH}
              placeholder="Ví dụ: BS, ThS.BS, PGS.TS"
              value={doctor.title || ""}
              onChange={(e) => setDoctor({ ...doctor, title: e.target.value })}
            />
            <datalist id="doctor-profile-title-options">
              {DOCTOR_TITLE_OPTIONS.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </div>

          <div className="form-group">
            <label className="form-label">Số năm kinh nghiệm</label>
            <input
              type="number"
              min={0}
              max={60}
              className="form-input"
              value={doctor.experienceYears ?? 0}
              onChange={(e) =>
                setDoctor({
                  ...doctor,
                  experienceYears: Number(e.target.value),
                })
              }
            />
          </div>

          <div className="form-group">
            <label className="form-label">Phí khám tham khảo (VNĐ)</label>
            <input
              type="number"
              className="form-input"
              value={doctor.consultationFee ?? 0}
              readOnly
              disabled
            />
            <div
              style={{
                fontSize: "0.8rem",
                color: "var(--color-text-muted)",
                marginTop: 4,
              }}
            >
              Chỉ quản trị viên được thay đổi phí khám.
            </div>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">
            Giới thiệu quá trình công tác & chuyên môn
          </label>
          <textarea
            className="form-textarea"
            rows={4}
            placeholder="Mô tả kinh nghiệm điều trị, thế mạnh chuyên khoa..."
            value={doctor.bio || ""}
            onChange={(e) => setDoctor({ ...doctor, bio: e.target.value })}
          />
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button type="submit" className="btn btn-primary-action" disabled={saving}>
            <Save size={17} />
            {saving ? "Đang lưu..." : "Lưu thay đổi"}
          </button>
        </div>
      </form>
    </PageContainer>
  );
}
