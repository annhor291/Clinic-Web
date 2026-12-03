import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Edit3, Eye, Plus, Search, Trash2, X } from "lucide-react";
import { staffService } from "@/api/staffService";
import type { PatientProfile } from "@/api/patientService";
import { DataTable, type ColumnDef } from "@/components/common/DataTable";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";

const EMPTY_FORM: PatientProfile = {
  fullName: "",
  dateOfBirth: "",
  gender: "MALE",
  phone: "",
  email: "",
  address: "",
  identityNumber: "",
};

export function StaffPatientsPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(0);
  const [patients, setPatients] = useState<PatientProfile[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Create / Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<PatientProfile>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Delete Modal
  const [deleteTarget, setDeleteTarget] = useState<PatientProfile | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchPatients = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const raw = await staffService.getPatients({
        keyword: keyword.trim() || undefined,
        search: keyword.trim() || undefined,
        page,
        size: 15,
      });
      if (Array.isArray(raw)) {
        setPatients(raw as PatientProfile[]);
        setTotalPages(1);
        setTotalElements(raw.length);
      } else if (raw && typeof raw === "object" && "content" in raw) {
        const paged = raw as {
          content: PatientProfile[];
          totalPages?: number;
          totalElements?: number;
        };
        setPatients(paged.content || []);
        setTotalPages(paged.totalPages || 1);
        setTotalElements(paged.totalElements ?? paged.content.length);
      }
    } catch (err) {
      setErrorMsg(extractApiError(err, "Không thể tải danh sách bệnh nhân."));
    } finally {
      setLoading(false);
    }
  }, [keyword, page]);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (p: PatientProfile) => {
    setEditingId(p.id ?? null);
    setForm({
      ...EMPTY_FORM,
      ...p,
      dateOfBirth: p.dateOfBirth ? p.dateOfBirth.slice(0, 10) : "",
    });
    setFormOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await staffService.updatePatient(editingId, form);
        toast.success("Cập nhật hồ sơ bệnh nhân thành công!");
      } else {
        await staffService.createPatient(form);
        toast.success("Tạo hồ sơ bệnh nhân mới thành công!");
      }
      setFormOpen(false);
      await fetchPatients();
    } catch (err) {
      toast.error(extractApiError(err, "Không thể lưu hồ sơ bệnh nhân."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget?.id) return;
    setDeleting(true);
    try {
      await staffService.deletePatient(deleteTarget.id);
      toast.success("Đã xoá hồ sơ bệnh nhân.");
      setDeleteTarget(null);
      await fetchPatients();
    } catch (err) {
      // Backend chặn xoá nếu bệnh nhân đã có lịch hẹn -> hiển thị nguyên văn lý do
      toast.error(
        extractApiError(
          err,
          "Không thể xoá bệnh nhân này (có thể bệnh nhân đã phát sinh lịch hẹn).",
        ),
      );
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const columns: ColumnDef<PatientProfile>[] = [
    {
      key: "id",
      header: "Mã BN",
      render: (r) => <span className="mono-code">#{r.id}</span>,
    },
    {
      key: "fullName",
      header: "Họ và tên",
      render: (r) => <span style={{ fontWeight: 700 }}>{r.fullName}</span>,
    },
    {
      key: "phone",
      header: "Số điện thoại",
      render: (r) => r.phone || "—",
    },
    {
      key: "dob",
      header: "Ngày sinh / Giới tính",
      render: (r) =>
        `${r.dateOfBirth?.slice(0, 10) || "—"} • ${
          r.gender === "MALE" ? "Nam" : r.gender === "FEMALE" ? "Nữ" : "Khác"
        }`,
    },
    {
      key: "actions",
      header: "Thao tác",
      align: "right",
      render: (r) => (
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "0.35rem",
          }}
        >
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => navigate(`/staff/patients/${r.id}`)}
          >
            <Eye size={14} /> Chi tiết
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => openEdit(r)}
          >
            <Edit3 size={14} /> Sửa
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => setDeleteTarget(r)}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Quản lý hồ sơ"
        title="Danh sách bệnh nhân"
        actions={
          <>
            <button type="button" className="btn btn-primary-action" onClick={openCreate}>
              <Plus size={17} /> Thêm bệnh nhân mới
            </button>
          </>
        }
      />

      {/* Search */}
      <div className="ui-card" style={{ marginBottom: "1.25rem" }}>
        <div style={{ position: "relative" }}>
          <Search
            size={18}
            style={{
              position: "absolute",
              left: 14,
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--color-text-muted)",
            }}
          />
          <input
            type="text"
            className="form-input"
            style={{ paddingLeft: 42 }}
            placeholder="Tìm theo tên bệnh nhân, số điện thoại hoặc CCCD..."
            value={keyword}
            onChange={(e) => {
              setPage(0);
              setKeyword(e.target.value);
            }}
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={patients}
        rowKey={(r) => r.id ?? r.phone}
        loading={loading}
        error={errorMsg}
        onRetry={fetchPatients}
        page={page}
        totalPages={totalPages}
        totalElements={totalElements}
        onPageChange={setPage}
      />

      {/* Modal Create / Edit */}
      {formOpen && (
        <div className="modal-backdrop" onClick={() => setFormOpen(false)}>
          <div
            className="modal-card"
            style={{ maxWidth: 560 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 className="modal-title">
                {editingId
                  ? "Cập nhật thông tin bệnh nhân"
                  : "Tạo hồ sơ bệnh nhân mới"}
              </h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setFormOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Họ và tên *</label>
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
                    <label className="form-label">Số điện thoại *</label>
                    <input
                      type="tel"
                      required
                      className="form-input"
                      value={form.phone}
                      onChange={(e) =>
                        setForm({ ...form, phone: e.target.value })
                      }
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
                      onChange={(e) =>
                        setForm({ ...form, gender: e.target.value })
                      }
                    >
                      <option value="MALE">Nam</option>
                      <option value="FEMALE">Nữ</option>
                      <option value="OTHER">Khác</option>
                    </select>
                  </div>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Địa chỉ</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.address || ""}
                    onChange={(e) =>
                      setForm({ ...form, address: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setFormOpen(false)}
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className="btn btn-primary-action"
                  disabled={saving}
                >
                  {saving ? "Đang lưu..." : "Lưu hồ sơ"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Delete */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Xoá hồ sơ bệnh nhân"
        description={`Bạn chắc chắn muốn xoá bệnh nhân ${deleteTarget?.fullName}? Lưu ý: Hệ thống sẽ chặn xoá nếu bệnh nhân đã có lịch hẹn.`}
        confirmText="Xoá bệnh nhân"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </PageContainer>
  );
}
