import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Edit3, Plus, Trash2, X } from "lucide-react";
import { adminService } from "@/api/adminService";
import { patientService, type SpecialtyItem } from "@/api/patientService";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { ListSearch } from "@/components/common/ListSearch";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { matchesSearch, normalizeSearchText } from "@/utils/searchText";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";

export function AdminSpecialtiesPage() {
  const toast = useToast();
  const [items, setItems] = useState<SpecialtyItem[]>([]);
  const [loading, setLoading] = useState(true);
  // Danh sách chuyên khoa tải đủ về FE => lọc phía FE (bỏ dấu)
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const searchQuery = normalizeSearchText(debouncedSearch);
  const visibleItems = searchQuery
    ? items.filter((sp) => matchesSearch(searchQuery, sp.name, sp.description))
    : items;

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SpecialtyItem | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SpecialtyItem | null>(null);

  const loadSpecialties = useCallback(async () => {
    setLoading(true);
    try {
      const list = await patientService.getSpecialties();
      setItems(list);
    } catch (err) {
      toast.error(extractApiError(err, "Không thể tải danh sách chuyên khoa."));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadSpecialties();
  }, [loadSpecialties]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setModalOpen(true);
  };

  const openEdit = (sp: SpecialtyItem) => {
    setEditing(sp);
    setName(sp.name);
    setDescription(sp.description || "");
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await adminService.updateSpecialty(editing.id, {
          name: name.trim(),
          description,
        });
        toast.success("Cập nhật chuyên khoa thành công!");
      } else {
        await adminService.createSpecialty({ name: name.trim(), description });
        toast.success("Thêm chuyên khoa mới thành công!");
      }
      setModalOpen(false);
      await loadSpecialties();
    } catch (err) {
      toast.error(extractApiError(err, "Thao tác thất bại."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminService.deleteSpecialty(deleteTarget.id);
      toast.success("Đã xoá chuyên khoa.");
      setDeleteTarget(null);
      await loadSpecialties();
    } catch (err) {
      toast.error(
        extractApiError(err, "Không thể xoá chuyên khoa đang có bác sĩ."),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Danh mục y tế"
        title="Quản lý chuyên khoa"
        actions={
          <>
            <button type="button" className="btn btn-primary-action" onClick={openCreate}>
              <Plus size={17} /> Thêm chuyên khoa
            </button>
          </>
        }
      />

      <div className="ui-card" style={{ marginBottom: "1.25rem" }}>
        <ListSearch
          value={search}
          onChange={setSearch}
          placeholder="Tìm theo tên hoặc mô tả chuyên khoa..."
          label="Tìm chuyên khoa"
          query={debouncedSearch}
          resultCount={loading ? null : visibleItems.length}
        />
      </div>

      <div className="grid-3">
        {loading ? (
          <div className="ui-card">
            <div className="skeleton-line" style={{ height: 70 }} />
          </div>
        ) : (
          visibleItems.map((sp) => (
            <div
              key={sp.id}
              className="ui-card"
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div>
                <h3 style={{ fontSize: "1.1rem" }}>{sp.name}</h3>
                <p style={{ fontSize: "0.88rem" }}>
                  {sp.description ||
                    "Chưa có mô tả chi tiết cho chuyên khoa này."}
                </p>
              </div>
              <div
                style={{ display: "flex", gap: "0.5rem", marginTop: "0.75rem" }}
              >
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => openEdit(sp)}
                >
                  <Edit3 size={14} /> Sửa
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => setDeleteTarget(sp)}
                >
                  <Trash2 size={14} /> Xoá
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editing ? "Sửa chuyên khoa" : "Thêm chuyên khoa mới"}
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
                <div className="form-group">
                  <label className="form-label">Tên chuyên khoa *</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    placeholder="Ví dụ: Nội tổng quát, Tim mạch..."
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Mô tả</label>
                  <textarea
                    className="form-textarea"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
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
                  {saving ? "Đang lưu..." : "Lưu chuyên khoa"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Xoá chuyên khoa"
        description={`Xác nhận xoá chuyên khoa "${deleteTarget?.name}"?`}
        confirmText="Xoá"
        loading={saving}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </PageContainer>
  );
}
