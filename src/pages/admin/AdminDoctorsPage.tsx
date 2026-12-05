import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Edit3, Plus, Power, PowerOff, X } from "lucide-react";
import axios from "axios";
import {
  adminService,
  type AdminUserItem,
  type DoctorFormPayload,
} from "@/api/adminService";
import {
  patientService,
  type DoctorItem,
  type SpecialtyItem,
} from "@/api/patientService";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { ListSearch } from "@/components/common/ListSearch";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { matchesSearch, normalizeSearchText } from "@/utils/searchText";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";
import {
  DOCTOR_TITLE_MAX_LENGTH,
  DOCTOR_TITLE_OPTIONS,
  formatDoctorName,
} from "@/utils/doctorName";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";
import { formatCurrency } from "@/utils/formatCurrency";

export function AdminDoctorsPage() {
  const toast = useToast();
  const [doctors, setDoctors] = useState<DoctorItem[]>([]);
  const [specialties, setSpecialties] = useState<SpecialtyItem[]>([]);
  const [doctorAccounts, setDoctorAccounts] = useState<AdminUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  // Tìm trong trang: danh sách đã tải ĐỦ mọi trang về FE nên lọc phía FE (bỏ dấu)
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<DoctorItem | null>(null);
  const [form, setForm] = useState({
    fullName: "",
    userId: "",
    specialtyId: "",
    title: "ThS.BS",
    experienceYears: 5,
    consultationFee: 200000,
    bio: "",
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusTarget, setStatusTarget] = useState<{
    doctor: DoctorItem;
    nextActive: boolean;
  } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      // Lấy đủ mọi trang để danh sách đầy đủ và so được tài khoản đã có hồ sơ bác sĩ
      const [docList, specList, uList] = await Promise.all([
        adminService.getAllDoctors(),
        patientService.getSpecialties(),
        adminService
          .getAllDoctorAccounts()
          .catch(() => [] as AdminUserItem[]),
      ]);
      setDoctors(docList);
      setSpecialties(specList);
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

  // Chỉ cho chọn tài khoản DOCTOR chưa gắn hồ sơ bác sĩ (BE từ chối gắn trùng)
  const linkedUserIds = new Set(
    doctors.map((d) => d.userId).filter((id): id is number => id != null),
  );
  const availableDoctorAccounts = doctorAccounts.filter(
    (u) => !linkedUserIds.has(u.id),
  );

  const searchQuery = normalizeSearchText(debouncedSearch);
  const visibleDoctors = useMemo(
    () =>
      searchQuery
        ? doctors.filter((d) =>
            matchesSearch(
              searchQuery,
              d.fullName,
              formatDoctorName(d.fullName, d.title),
              d.title,
              d.specialtyName,
            ),
          )
        : doctors,
    [doctors, searchQuery],
  );

  const openCreate = () => {
    setEditingDoc(null);
    setForm({
      fullName: "",
      userId: "",
      specialtyId: specialties[0]?.id ? String(specialties[0].id) : "",
      title: "ThS.BS",
      experienceYears: 5,
      consultationFee: 200000,
      bio: "",
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (doc: DoctorItem) => {
    setEditingDoc(doc);
    setForm({
      fullName: doc.fullName,
      userId: "",
      specialtyId: doc.specialtyId ? String(doc.specialtyId) : "",
      title: doc.title || "",
      experienceYears: doc.experienceYears ?? 0,
      consultationFee: doc.consultationFee ?? 0,
      bio: doc.bio || "",
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!editingDoc && !form.userId) {
      setFormError("Vui lòng chọn tài khoản bác sĩ để gắn với hồ sơ.");
      return;
    }
    if (!form.specialtyId) {
      setFormError("Vui lòng chọn chuyên khoa.");
      return;
    }
    setSaving(true);
    try {
      // Chỉ các trường của DoctorCreateRequest / DoctorUpdateRequest; userId không nằm trong body
      const payload: DoctorFormPayload = {
        fullName: form.fullName.trim(),
        specialtyId: Number(form.specialtyId),
        title: form.title.trim(),
        experienceYears: Number(form.experienceYears),
        consultationFee: Number(form.consultationFee),
        bio: form.bio,
      };
      if (editingDoc) {
        await adminService.updateDoctor(editingDoc.id, payload);
        toast.success("Cập nhật thông tin bác sĩ thành công!");
      } else {
        await adminService.createDoctor(Number(form.userId), payload);
        toast.success("Thêm hồ sơ bác sĩ thành công!");
      }
      setModalOpen(false);
      await loadAll();
    } catch (err) {
      const status = axios.isAxiosError(err) ? err.response?.status : undefined;
      setFormError(
        status === 409
          ? "Tài khoản này đã được gắn với một hồ sơ bác sĩ khác. Vui lòng chọn tài khoản khác."
          : extractApiError(err, "Lưu thông tin bác sĩ thất bại."),
      );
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
    <PageContainer>
      <PageHeader
        eyebrow="Nhân sự chuyên môn"
        title="Quản lý bác sĩ"
        actions={
          <>
            <button type="button" className="btn btn-primary-action" onClick={openCreate}>
              <Plus size={17} /> Thêm bác sĩ
            </button>
          </>
        }
      />

      <div className="ui-card" style={{ marginBottom: "1.25rem" }}>
        <ListSearch
          value={search}
          onChange={setSearch}
          placeholder="Tìm theo tên bác sĩ, học hàm/học vị hoặc chuyên khoa..."
          label="Tìm bác sĩ"
          query={debouncedSearch}
          resultCount={loading ? null : visibleDoctors.length}
        />
      </div>

      <div className="table-card">
        <div className="table-responsive">
          <table className="ui-table">
            <thead>
              <tr>
                <th>Họ tên bác sĩ</th>
                <th>Chuyên khoa</th>
                <th className="col-num">Kinh nghiệm</th>
                <th className="col-num">Phí khám</th>
                <th className="col-center">Trạng thái</th>
                <th className="col-center">Thao tác</th>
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
              ) : visibleDoctors.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    style={{ textAlign: "center", padding: "2rem" }}
                  >
                    Không có bác sĩ nào phù hợp với “{debouncedSearch.trim()}”.
                  </td>
                </tr>
              ) : (
                visibleDoctors.map((d) => {
                  const isActive = d.active !== false;
                  return (
                    <tr key={d.id}>
                      <td style={{ fontWeight: 700 }}>
                        {formatDoctorName(d.fullName, d.title)}
                      </td>
                      <td>
                        <span className="ui-badge ui-badge-teal">
                          {d.specialtyName || "—"}
                        </span>
                      </td>
                      <td className="col-num">{d.experienceYears ?? 0} năm</td>
                      <td className="col-num">
                        {formatCurrency(d.consultationFee)}
                      </td>
                      <td className="col-center">
                        <span
                          className={`ui-badge ${
                            isActive ? "ui-badge-teal" : "ui-badge-danger"
                          }`}
                        >
                          {isActive ? "Đang hoạt động" : "Vô hiệu hóa"}
                        </span>
                      </td>
                      <td className="col-center">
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
                      Gắn tài khoản bác sĩ *
                    </label>
                    <select
                      className="form-select"
                      value={form.userId}
                      onChange={(e) =>
                        setForm({ ...form, userId: e.target.value })
                      }
                    >
                      <option value="">-- Chọn tài khoản bác sĩ --</option>
                      {availableDoctorAccounts.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.username} ({u.email})
                        </option>
                      ))}
                    </select>
                    {availableDoctorAccounts.length === 0 && (
                      <div
                        style={{
                          fontSize: "0.8rem",
                          color: "var(--color-text-muted)",
                          marginTop: 4,
                        }}
                      >
                        Không còn tài khoản bác sĩ nào chưa có hồ sơ. Hãy tạo
                        tài khoản vai trò Bác sĩ ở trang Quản lý người dùng
                        trước.
                      </div>
                    )}
                  </div>
                )}

                {formError && (
                  <div className="alert-banner alert-danger">{formError}</div>
                )}

                <div className="grid-3">
                  <div className="form-group">
                    <label className="form-label">Học hàm / Học vị</label>
                    {/* BE lưu `title` dạng chuỗi tự do (tối đa 50 ký tự), quy ước như dữ liệu mẫu: "BS", "ThS.BS"... */}
                    <input
                      type="text"
                      className="form-input"
                      list="doctor-title-options"
                      maxLength={DOCTOR_TITLE_MAX_LENGTH}
                      placeholder="Ví dụ: BS, ThS.BS, PGS.TS"
                      value={form.title}
                      onChange={(e) =>
                        setForm({ ...form, title: e.target.value })
                      }
                    />
                    <datalist id="doctor-title-options">
                      {DOCTOR_TITLE_OPTIONS.map((t) => (
                        <option key={t} value={t} />
                      ))}
                    </datalist>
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
                  className="btn btn-primary-action"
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
    </PageContainer>
  );
}
