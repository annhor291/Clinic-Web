import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Mail, Phone, Plus, UserPlus, Users, X } from "lucide-react";
import { patientService, type PatientProfile } from "@/api/patientService";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";

const INITIAL_RELATIVE: PatientProfile = {
  fullName: "",
  dateOfBirth: "",
  gender: "FEMALE",
  phone: "",
  email: "",
  relationship: "Con",
  address: "",
  medicalHistory: "",
  allergies: "",
};

export function RelativesPage() {
  const toast = useToast();
  const [relatives, setRelatives] = useState<PatientProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<PatientProfile>(INITIAL_RELATIVE);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadRelatives = useCallback(async () => {
    setLoading(true);
    try {
      const list = await patientService.getManagedPatients();
      setRelatives(list);
    } catch (err) {
      setErrorMsg(
        extractApiError(err, "Không thể tải danh sách hồ sơ người thân."),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRelatives();
  }, [loadRelatives]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      await patientService.createManagedPatient({
        ...form,
        email: form.email?.trim() || undefined,
      });
      toast.success("Đã thêm hồ sơ người thân thành công!");
      setForm(INITIAL_RELATIVE);
      setShowForm(false);
      await loadRelatives();
    } catch (err) {
      setErrorMsg(extractApiError(err, "Không thể thêm hồ sơ người thân."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Quản lý gia đình</div>
          <h1 className="page-title">Hồ sơ người thân</h1>
          <p className="page-subtitle">
            Tạo hồ sơ cho cha mẹ, con cái hoặc người thân để đặt lịch khám hộ
            nhanh chóng
          </p>
        </div>

        <button
          type="button"
          className="btn btn-teal"
          onClick={() => setShowForm((v) => !v)}
        >
          {showForm ? (
            <>
              <X size={17} /> Đóng biểu mẫu
            </>
          ) : (
            <>
              <Plus size={17} /> Thêm người thân
            </>
          )}
        </button>
      </div>

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

      {/* Form thêm mới người thân */}
      {showForm && (
        <form
          className="ui-card"
          style={{ marginBottom: "1.5rem" }}
          onSubmit={handleCreate}
        >
          <h3 style={{ fontSize: "1.1rem", marginBottom: "1rem" }}>
            <UserPlus
              size={18}
              style={{ verticalAlign: "-3px", marginRight: 6 }}
            />
            Thêm hồ sơ người thân mới
          </h3>

          <div className="grid-3">
            <div className="form-group">
              <label className="form-label">Họ và tên *</label>
              <input
                type="text"
                required
                className="form-input"
                placeholder="Trần Thị B"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Mối quan hệ *</label>
              <select
                className="form-select"
                value={form.relationship || "Con"}
                onChange={(e) =>
                  setForm({ ...form, relationship: e.target.value })
                }
              >
                <option value="Cha">Cha</option>
                <option value="Mẹ">Mẹ</option>
                <option value="Con">Con</option>
                <option value="Vợ/Chồng">Vợ / Chồng</option>
                <option value="Anh/Chị/Em">Anh / Chị / Em</option>
                <option value="Khác">Khác</option>
              </select>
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
              <label className="form-label">Số điện thoại liên hệ *</label>
              <input
                type="tel"
                required
                className="form-input"
                placeholder="0909123456"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Email liên hệ riêng (tuỳ chọn)
              </label>
              <input
                type="email"
                className="form-input"
                placeholder="nguoithan@email.com"
                value={form.email || ""}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Tiền sử bệnh lý</label>
              <input
                type="text"
                className="form-input"
                placeholder="Không có / Ghi rõ nếu có"
                value={form.medicalHistory || ""}
                onChange={(e) =>
                  setForm({ ...form, medicalHistory: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label className="form-label">Dị ứng</label>
              <input
                type="text"
                className="form-input"
                placeholder="Không có / Ghi rõ nếu có"
                value={form.allergies || ""}
                onChange={(e) =>
                  setForm({ ...form, allergies: e.target.value })
                }
              />
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "0.65rem",
            }}
          >
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setShowForm(false)}
              disabled={saving}
            >
              Huỷ
            </button>
            <button type="submit" className="btn btn-teal" disabled={saving}>
              {saving ? "Đang lưu..." : "Lưu hồ sơ người thân"}
            </button>
          </div>
        </form>
      )}

      {/* Danh sách người thân */}
      {loading ? (
        <div className="grid-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="ui-card">
              <div
                className="skeleton-line"
                style={{ width: "55%", height: 20, marginBottom: 10 }}
              />
              <div className="skeleton-line" style={{ width: "80%" }} />
            </div>
          ))}
        </div>
      ) : relatives.length === 0 ? (
        <div className="ui-card state-box">
          <Users size={36} />
          <h3>Chưa có hồ sơ người thân nào</h3>
          <p>
            Thêm thông tin người thân để có thể chọn đặt lịch khám hộ chỉ với 1
            lần chạm.
          </p>
          <button
            type="button"
            className="btn btn-teal"
            onClick={() => setShowForm(true)}
          >
            <Plus size={16} /> Thêm hồ sơ đầu tiên
          </button>
        </div>
      ) : (
        <div className="grid-3">
          {relatives.map((person, idx) => (
            <div key={person.id ?? idx} className="ui-card">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "0.6rem",
                }}
              >
                <span className="ui-badge ui-badge-teal">
                  {person.relationship || "Người thân"}
                </span>
                <span
                  style={{
                    fontSize: "0.8rem",
                    color: "var(--color-text-muted)",
                  }}
                >
                  {person.gender === "MALE"
                    ? "Nam"
                    : person.gender === "FEMALE"
                      ? "Nữ"
                      : "Khác"}
                </span>
              </div>

              <h3 style={{ fontSize: "1.08rem", marginBottom: "0.45rem" }}>
                {person.fullName}
              </h3>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.3rem",
                  fontSize: "0.86rem",
                  color: "var(--color-text-muted)",
                }}
              >
                <div>Ngày sinh: {person.dateOfBirth?.slice(0, 10) || "—"}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <Phone size={14} color="var(--color-primary)" />{" "}
                  {person.phone}
                </div>
                {person.email && (
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 6 }}
                  >
                    <Mail size={14} color="var(--color-primary)" />{" "}
                    {person.email}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
