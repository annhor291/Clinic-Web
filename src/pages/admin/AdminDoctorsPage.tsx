import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Edit3, Plus, Power, PowerOff, X } from "lucide-react";
import { adminService, type AdminUserItem } from "@/api/adminService";
import {
  patientService,
  type DoctorItem,
  type SpecialtyItem,
} from "@/api/patientService";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";

import { formatDoctorName } from "@/utils/doctorName";
export function AdminDoctorsPage() {
  const toast = useToast();
  const [doctors, setDoctors] = useState<DoctorItem[]>([]);
  const [specialties, setSpecialties] = useState<SpecialtyItem[]>([]);
  const [doctorAccounts, setDoctorAccounts] = useState<AdminUserItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<DoctorItem | null>(null);
  const [form, setForm] = useState({
    fullName: "",
    userId: "",
    specialtyId: "",
    degree: "ThS.BS",
    experienceYears: 5,
    consultationFee: 200000,
    bio: "",
  });
  const [saving, setSaving] = useState(false);
  const [statusTarget, setStatusTarget] = useState<{
    doctor: DoctorItem;
    nextActive: boolean;
  } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [docList, specList, usersRaw] = await Promise.all([
        patientService.getDoctors(),
        patientService.getSpecialties(),
        adminService.getUsers({ role: "DOCTOR", size: 100 }).catch(() => []),
      ]);
      setDoctors(docList);
      setSpecialties(specList);
      const uList = Array.isArray(usersRaw)
        ? (usersRaw as AdminUserItem[])
        : Array.isArray((usersRaw as { content?: AdminUserItem[] })?.content)
          ? (usersRaw as { content: AdminUserItem[] }).content
          : [];
      setDoctorAccounts(uList);
    } catch (err) {
      toast.error(extractApiError(err, "Không thể tải danh sách bác sĩ."));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openCreate = () => {
    setEditingDoc(null);
    setForm({
      fullName: "",
      userId: "",
      specialtyId: specialties[0]?.id ? String(specialties[0].id) : "",
      degree: "ThS.BS",
      experienceYears: 5,
      consultationFee: 200000,
      bio: "",
    });
    setModalOpen(true);
  };

  const openEdit = (doc: DoctorItem) => {
    setEditingDoc(doc);
    setForm({
      fullName: doc.fullName,
      userId: "",
      specialtyId: doc.specialtyId ? String(doc.specialtyId) : "",
      degree: doc.degree || "",
      experienceYears: doc.experienceYears ?? 0,
      consultationFee: doc.consultationFee ?? 0,
      bio: doc.bio || "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        fullName: form.fullName,
        userId: form.userId ? Number(form.userId) : undefined,
        specialtyId: form.specialtyId ? Number(form.specialtyId) : undefined,
        degree: form.degree,
        experienceYears: Number(form.experienceYears),
        consultationFee: Number(form.consultationFee),
        bio: form.bio,
      };
      if (editingDoc) {
        await adminService.updateDoctor(editingDoc.id, payload);
        toast.success("Cập nhật thông tin bác sĩ thành công!");
      } else {
        await adminService.createDoctor(payload);
        toast.success("Thêm hồ sơ bác sĩ thành công!");
      }
      setModalOpen(false);
      await loadAll();
    } catch (err) {
      toast.error(extractApiError(err, "Lưu thông tin bác sĩ thất bại."));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleDoctorActive = async () => {
    if (!statusTarget) return;
    setSaving(true);
    try {
      if (statusTarget.nextActive) {
        await adminService.activateDoctor(statusTarget.doctor.id);
        toast.success(`Đã kích hoạt lại ${formatDoctorName(statusTarget.doctor.fullName)}.`);
      } else {
        await adminService.deactivateDoctor(statusTarget.doctor.id);
        toast.success(`Đã vô hiệu hóa ${formatDoctorName(statusTarget.doctor.fullName)}.`);
      }
      setStatusTarget(null);
      await loadAll();
    } catch (err) {
      toast.error(
        extractApiError(err, "Không thể cập nhật trạng thái bác sĩ."),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Nhân sự chuyên môn</div>
          <h1 className="page-title">Quản lý bác sĩ</h1>
        </div>
        <button type="button" className="btn btn-teal" onClick={openCreate}>
          <Plus size={17} /> Thêm bác sĩ
        </button>
      </div>

      <div className="table-card">
        <div className="table-responsive">
          <table className="ui-table">
            <thead>
              <tr>
                <th>Họ tên bác sĩ</th>
                <th>Chuyên khoa</th>
                <th>Kinh nghiệm</th>
                <th>Phí khám</th>
                <th>Trạng thái</th>
                <th style={{ textAlign: "right" }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6}>
                    <div className="skeleton-line" style={{ height: 24 }} />
                  </td>
                </tr>
              ) : doctors.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    style={{ textAlign: "center", padding: "2rem" }}
                  >
                    Chưa có hồ sơ bác sĩ nào.
                  </td>
                </tr>
              ) : (
                doctors.map((d) => {
                  const isActive = d.active !== false;
                  return (
                    <tr key={d.id}>
                      <td style={{ fontWeight: 700 }}>
                        {d.degree ? `${d.degree}. ` : "BS. "}
                        {d.fullName}
                      </td>
                      <td>
                        <span className="ui-badge ui-badge-teal">
                          {d.specialtyName || "—"}
                        </span>
                      </td>
                      <td>{d.experienceYears ?? 0} năm</td>
                      <td>
                        {(d.consultationFee ?? 0).toLocaleString("vi-VN")} đ
                      </td>
                      <td>
                        <span
                          className={`ui-badge ${
                            isActive ? "ui-badge-teal" : "ui-badge-danger"
                          }`}
                        >
                          {isActive ? "Đang hoạt động" : "Vô hiệu hóa"}
                        </span>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: "0.4rem" }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => openEdit(d)}
                          >
                            <Edit3 size={14} /> Sửa
                          </button>
                          {isActive ? (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() =>
                                setStatusTarget({
                                  doctor: d,
                                  nextActive: false,
                                })
                              }
                            >
                              <PowerOff size={14} /> Vô hiệu hóa
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-teal btn-sm"
                              onClick={() =>
                                setStatusTarget({
                                  doctor: d,
                                  nextActive: true,
                                })
                              }
                            >
                              <Power size={14} /> Kích hoạt lại
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div
            className="modal-card"
            style={{ maxWidth: 540 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 className="modal-title">
                {editingDoc
                  ? "Cập nhật thông tin bác sĩ"
                  : "Tạo hồ sơ bác sĩ mới"}
              </h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Họ và tên bác sĩ *</label>
                    <input
                      type="text"
                      required
                      className="form-input"
                      value={form.fullName}
                      onChange={(e) =>
                        setForm({ ...form, fullName: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Chuyên khoa *</label>
                    <select
                      required
                      className="form-select"
                      value={form.specialtyId}
                      onChange={(e) =>
                        setForm({ ...form, specialtyId: e.target.value })
                      }
                    >
                      <option value="">-- Chọn chuyên khoa --</option>
                      {specialties.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {!editingDoc && (
                  <div className="form-group">
                    <label className="form-label">
                      Gắn tài khoản người dùng (Role DOCTOR)
                    </label>
                    <select
                      className="form-select"
                      value={form.userId}
                      onChange={(e) =>
                        setForm({ ...form, userId: e.target.value })
                      }
                    >
                      <option value="">-- Chọn tài khoản DOCTOR --</option>
                      {doctorAccounts.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.username} ({u.email})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid-3">
                  <div className="form-group">
                    <label className="form-label">Học vị</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.degree}
                      onChange={(e) =>
                        setForm({ ...form, degree: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Kinh nghiệm (năm)</label>
                    <input
                      type="number"
                      min={0}
                      className="form-input"
                      value={form.experienceYears}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          experienceYears: Number(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phí khám (VNĐ)</label>
                    <input
                      type="number"
                      min={0}
                      step={10000}
                      className="form-input"
                      value={form.consultationFee}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          consultationFee: Number(e.target.value),
                        })
                      }
                    />
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Mô tả chuyên môn</label>
                  <textarea
                    className="form-textarea"
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setModalOpen(false)}
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className="btn btn-teal"
                  disabled={saving}
                >
                  {saving ? "Đang lưu..." : "Lưu bác sĩ"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(statusTarget)}
        variant={statusTarget?.nextActive ? "primary" : "danger"}
        title={
          statusTarget?.nextActive
            ? `Kích hoạt lại ${formatDoctorName(statusTarget.doctor.fullName)}`
            : `Vô hiệu hóa ${formatDoctorName(statusTarget?.doctor.fullName)}`
        }
        description={
          statusTarget?.nextActive
            ? `Xác nhận kích hoạt lại hồ sơ của ${formatDoctorName(statusTarget.doctor.fullName)}?`
            : "Các lịch hẹn sắp tới của bác sĩ này sẽ bị hủy, bệnh nhân được thông báo và hoàn tiền nếu đã thanh toán."
        }
        confirmText={statusTarget?.nextActive ? "Kích hoạt lại" : "Vô hiệu hóa"}
        loading={saving}
        onConfirm={handleToggleDoctorActive}
        onClose={() => setStatusTarget(null)}
      />
    </div>
  );
}
