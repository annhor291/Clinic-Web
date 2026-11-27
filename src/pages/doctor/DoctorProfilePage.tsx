import { useEffect, useState, type FormEvent } from "react";
import { Save, Stethoscope } from "lucide-react";
import { doctorPortalService } from "@/api/doctorPortalService";
import type { DoctorItem } from "@/api/patientService";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";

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
      const updated = await doctorPortalService.updateDoctorProfile(doctor.id, {
        fullName: doctor.fullName,
        degree: doctor.degree,
        title: doctor.title,
        experienceYears: doctor.experienceYears,
        consultationFee: doctor.consultationFee,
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
      <div className="page-container page-narrow">
        <div className="ui-card">
          <div className="skeleton-line" style={{ height: 120 }} />
        </div>
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="page-container page-narrow">
        <div className="alert-banner alert-danger">
          {errorMsg || "Tài khoản này chưa được liên kết với hồ sơ bác sĩ."}
        </div>
      </div>
    );
  }

  return (
    <div className="page-container page-narrow">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Thông tin chuyên môn</div>
          <h1 className="page-title">Hồ sơ bác sĩ</h1>
        </div>
        {doctor.specialtyName && (
          <span className="ui-badge ui-badge-teal">
            <Stethoscope size={14} style={{ marginRight: 4 }} />
            {doctor.specialtyName}
          </span>
        )}
      </div>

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
            <input
              type="text"
              className="form-input"
              placeholder="Ví dụ: ThS.BS, BS.CKI, PGS.TS"
              value={doctor.degree || ""}
              onChange={(e) => setDoctor({ ...doctor, degree: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Số năm kinh nghiệm</label>
            <input
              type="number"
              min={0}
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
              min={0}
              step={10000}
              className="form-input"
              value={doctor.consultationFee ?? 0}
              onChange={(e) =>
                setDoctor({
                  ...doctor,
                  consultationFee: Number(e.target.value),
                })
              }
            />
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
          <button type="submit" className="btn btn-teal" disabled={saving}>
            <Save size={17} />
            {saving ? "Đang lưu..." : "Lưu thay đổi"}
          </button>
        </div>
      </form>
    </div>
  );
}
