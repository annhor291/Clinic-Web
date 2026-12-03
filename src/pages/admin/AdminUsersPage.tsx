import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  KeyRound,
  Lock,
  Plus,
  Search,
  Trash2,
  Unlock,
  UserCheck,
  X,
} from "lucide-react";
import { adminService, type AdminUserItem } from "@/api/adminService";
import { DataTable, type ColumnDef } from "@/components/common/DataTable";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { useToast } from "@/components/common/useToast";
import { extractApiError, getRoleLabel } from "@/utils/apiError";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";

export function AdminUsersPage() {
  const toast = useToast();

  const [keyword, setKeyword] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page, setPage] = useState(0);
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Create modal — chỉ gửi { username, email, password, role }
  const [createOpen, setCreateOpen] = useState(false);
  const [newUser, setNewUser] = useState({
    username: "",
    email: "",
    password: "",
    role: "RECEPTIONIST",
  });
  const [saving, setSaving] = useState(false);

  // Reset password modal
  const [resetTarget, setResetTarget] = useState<AdminUserItem | null>(null);
  const [newPwd, setNewPwd] = useState("");

  // Confirm bulk delete modal
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const raw = await adminService.getUsers({
        keyword: keyword.trim() || undefined,
        role: roleFilter || undefined,
        page,
        size: 15,
      });
      if (Array.isArray(raw)) {
        setUsers(raw as AdminUserItem[]);
        setTotalPages(1);
        setTotalElements(raw.length);
      } else if (raw && typeof raw === "object" && "content" in raw) {
        const paged = raw as {
          content: AdminUserItem[];
          totalPages?: number;
          totalElements?: number;
        };
        setUsers(paged.content || []);
        setTotalPages(paged.totalPages || 1);
        setTotalElements(paged.totalElements ?? paged.content.length);
      }
    } catch (err) {
      toast.error(extractApiError(err, "Không thể tải danh sách người dùng."));
    } finally {
      setLoading(false);
    }
  }, [keyword, roleFilter, page, toast]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminService.createUser({
        username: newUser.username.trim(),
        email: newUser.email.trim(),
        password: newUser.password,
        role: newUser.role,
      });
      toast.success("Tạo tài khoản mới thành công!");
      setCreateOpen(false);
      setNewUser({
        username: "",
        email: "",
        password: "",
        role: "RECEPTIONIST",
      });
      await fetchUsers();
    } catch (err) {
      toast.error(extractApiError(err, "Tạo tài khoản thất bại."));
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (
    userItem: AdminUserItem,
    nextRole: string,
  ) => {
    try {
      await adminService.changeUserRole(userItem.id, nextRole);
      toast.success(
        `Đã đổi vai trò của ${userItem.username} thành ${getRoleLabel(nextRole)}`,
      );
      await fetchUsers();
    } catch (err) {
      toast.error(extractApiError(err, "Đổi vai trò thất bại."));
    }
  };

  const handleToggleLock = async (userItem: AdminUserItem) => {
    const isCurrentlyLocked = Boolean(
      userItem.locked || userItem.active === false,
    );
    try {
      await adminService.toggleUserLock(userItem.id, !isCurrentlyLocked);
      toast.success(
        isCurrentlyLocked ? "Đã mở khoá tài khoản." : "Đã khoá tài khoản.",
      );
      await fetchUsers();
    } catch (err) {
      toast.error(extractApiError(err, "Thao tác khoá/mở khoá thất bại."));
    }
  };

  const handleResetPassword = async () => {
    if (!resetTarget || newPwd.length < 6) {
      toast.error("Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }
    setSaving(true);
    try {
      await adminService.resetUserPassword(resetTarget.id, newPwd);
      toast.success(`Đã đặt lại mật khẩu cho ${resetTarget.email}`);
      setResetTarget(null);
      setNewPwd("");
    } catch (err) {
      toast.error(extractApiError(err, "Đặt lại mật khẩu thất bại."));
    } finally {
      setSaving(false);
    }
  };

  const handleBulkLockToggle = async (locked: boolean) => {
    if (selectedIds.length === 0) return;
    setSaving(true);
    try {
      const { succeeded, failed } = await adminService.bulkToggleUserLock(
        selectedIds,
        locked,
      );
      toast.info(
        `${locked ? "Khoá" : "Mở khoá"} hàng loạt: thành công ${succeeded}, thất bại ${failed}.`,
      );
      setSelectedIds([]);
      await fetchUsers();
    } finally {
      setSaving(false);
    }
  };

  const handleBulkActiveToggle = async (active: boolean) => {
    if (selectedIds.length === 0) return;
    setSaving(true);
    try {
      if (active) {
        await adminService.activateUsers(selectedIds);
        toast.success(`Đã kích hoạt ${selectedIds.length} tài khoản.`);
      } else {
        await adminService.deactivateUsers(selectedIds);
        toast.success(`Đã vô hiệu hóa ${selectedIds.length} tài khoản.`);
      }
      setSelectedIds([]);
      await fetchUsers();
    } catch (err) {
      toast.error(extractApiError(err, "Thao tác hàng loạt thất bại."));
    } finally {
      setSaving(false);
    }
  };

  const handleBulkDeleteConfirm = async () => {
    if (selectedIds.length === 0) return;
    setSaving(true);
    try {
      await adminService.deleteUsers(selectedIds);
      toast.success(`Đã xóa ${selectedIds.length} tài khoản đã chọn.`);
      setSelectedIds([]);
      setBulkDeleteOpen(false);
      await fetchUsers();
    } catch (err) {
      toast.error(extractApiError(err, "Xóa hàng loạt thất bại."));
    } finally {
      setSaving(false);
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const columns: ColumnDef<AdminUserItem>[] = [
    {
      key: "select",
      header: "",
      width: "36px",
      render: (r) => (
        <input
          type="checkbox"
          checked={selectedIds.includes(r.id)}
          onChange={() => toggleSelect(r.id)}
        />
      ),
    },
    {
      key: "user",
      header: "Tài khoản",
      render: (r) => (
        <div>
          <div style={{ fontWeight: 700 }}>{r.username}</div>
          <div
            style={{ fontSize: "0.82rem", color: "var(--color-text-muted)" }}
          >
            {r.email}
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Vai trò",
      render: (r) => (
        <select
          className="form-select"
          style={{
            width: "auto",
            padding: "0.35rem 0.65rem",
            fontSize: "0.84rem",
          }}
          value={r.role}
          onChange={(e) => handleRoleChange(r, e.target.value)}
        >
          <option value="PATIENT">Bệnh nhân (PATIENT)</option>
          <option value="DOCTOR">Bác sĩ (DOCTOR)</option>
          <option value="RECEPTIONIST">Lễ tân (RECEPTIONIST)</option>
          <option value="ADMIN">Quản trị (ADMIN)</option>
        </select>
      ),
    },
    {
      key: "status",
      header: "Trạng thái",
      render: (r) => {
        const isLocked = Boolean(r.locked || r.active === false);
        return (
          <span
            className={`ui-badge ${isLocked ? "ui-badge-danger" : "ui-badge-teal"}`}
          >
            {isLocked ? "Đang khoá / Ngưng" : "Hoạt động"}
          </span>
        );
      },
    },
    {
      key: "actions",
      header: "Thao tác",
      align: "right",
      render: (r) => {
        const isLocked = Boolean(r.locked || r.active === false);
        return (
          <div style={{ display: "inline-flex", gap: "0.35rem" }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              title="Đặt lại mật khẩu"
              onClick={() => setResetTarget(r)}
            >
              <KeyRound size={14} /> Đặt lại MK
            </button>
            <button
              type="button"
              className={`btn btn-sm ${isLocked ? "btn-secondary" : "btn-danger"}`}
              onClick={() => handleToggleLock(r)}
            >
              {isLocked ? (
                <>
                  <Unlock size={14} /> Mở khoá
                </>
              ) : (
                <>
                  <Lock size={14} /> Khoá
                </>
              )}
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Phân quyền & Tài khoản"
        title={`Quản lý người dùng (${totalElements})`}
        actions={
          <>
            <button
              type="button"
              className="btn btn-primary-action"
              onClick={() => setCreateOpen(true)}
            >
              <Plus size={17} /> Tạo tài khoản
            </button>
          </>
        }
      />

      {/* Filter & Bulk bar */}
      <div className="ui-card" style={{ marginBottom: "1.25rem" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.75rem",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.65rem",
              flex: 1,
            }}
          >
            <div style={{ position: "relative", minWidth: 240, flex: 1 }}>
              <Search
                size={17}
                style={{
                  position: "absolute",
                  left: 12,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--color-text-muted)",
                }}
              />
              <input
                type="text"
                className="form-input"
                style={{ paddingLeft: 38 }}
                placeholder="Tìm theo tên hoặc email..."
                value={keyword}
                onChange={(e) => {
                  setPage(0);
                  setKeyword(e.target.value);
                }}
              />
            </div>

            <select
              className="form-select"
              style={{ width: 200 }}
              value={roleFilter}
              onChange={(e) => {
                setPage(0);
                setRoleFilter(e.target.value);
              }}
            >
              <option value="">Tất cả vai trò</option>
              <option value="PATIENT">Bệnh nhân</option>
              <option value="DOCTOR">Bác sĩ</option>
              <option value="RECEPTIONIST">Lễ tân</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>

          {selectedIds.length > 0 && (
            <div
              style={{
                display: "flex",
                gap: "0.45rem",
                alignItems: "center",
                flexWrap: "wrap",
              }}
            >
              <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                Đã chọn {selectedIds.length}:
              </span>
              <button
                type="button"
                className="btn btn-teal btn-sm"
                disabled={saving}
                onClick={() => handleBulkActiveToggle(true)}
              >
                Kích hoạt
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={saving}
                onClick={() => handleBulkActiveToggle(false)}
              >
                Vô hiệu hóa
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={saving}
                onClick={() => handleBulkLockToggle(true)}
              >
                Khoá hàng loạt
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={saving}
                onClick={() => handleBulkLockToggle(false)}
              >
                Mở khoá
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={saving}
                onClick={() => setBulkDeleteOpen(true)}
              >
                <Trash2 size={14} /> Xóa hàng loạt
              </button>
            </div>
          )}
        </div>
      </div>

      <DataTable
        columns={columns}
        data={users}
        rowKey={(r) => r.id}
        loading={loading}
        page={page}
        totalPages={totalPages}
        totalElements={totalElements}
        onPageChange={setPage}
      />

      {/* Create Modal */}
      {createOpen && (
        <div className="modal-backdrop" onClick={() => setCreateOpen(false)}>
          <div
            className="modal-card"
            style={{ maxWidth: 480 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 className="modal-title">
                <UserCheck
                  size={18}
                  style={{ verticalAlign: "-3px", marginRight: 6 }}
                />
                Tạo tài khoản nội bộ / bệnh nhân
              </h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setCreateOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Họ tên hiển thị *</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={newUser.username}
                    onChange={(e) =>
                      setNewUser({ ...newUser, username: e.target.value })
                    }
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email đăng nhập *</label>
                  <input
                    type="email"
                    required
                    className="form-input"
                    value={newUser.email}
                    onChange={(e) =>
                      setNewUser({ ...newUser, email: e.target.value })
                    }
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Mật khẩu khởi tạo *</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    className="form-input"
                    value={newUser.password}
                    onChange={(e) =>
                      setNewUser({ ...newUser, password: e.target.value })
                    }
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Vai trò hệ thống *</label>
                  <select
                    className="form-select"
                    value={newUser.role}
                    onChange={(e) =>
                      setNewUser({ ...newUser, role: e.target.value })
                    }
                  >
                    <option value="RECEPTIONIST">Lễ tân (RECEPTIONIST)</option>
                    <option value="DOCTOR">Bác sĩ (DOCTOR)</option>
                    <option value="ADMIN">Quản trị viên (ADMIN)</option>
                    <option value="PATIENT">Bệnh nhân (PATIENT)</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setCreateOpen(false)}
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className="btn btn-primary-action"
                  disabled={saving}
                >
                  {saving ? "Đang tạo..." : "Tạo tài khoản"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      <ConfirmModal
        open={Boolean(resetTarget)}
        variant="primary"
        title="Đặt lại mật khẩu người dùng"
        description={`Nhập mật khẩu mới cho tài khoản ${resetTarget?.email || ""}:`}
        confirmText="Cập nhật mật khẩu"
        loading={saving}
        onConfirm={handleResetPassword}
        onClose={() => {
          setResetTarget(null);
          setNewPwd("");
        }}
      >
        <div
          className="form-group"
          style={{ marginTop: "0.75rem", marginBottom: 0 }}
        >
          <label className="form-label">Mật khẩu mới *</label>
          <input
            type="password"
            minLength={6}
            className="form-input"
            placeholder="Tối thiểu 6 ký tự"
            value={newPwd}
            onChange={(e) => setNewPwd(e.target.value)}
          />
        </div>
      </ConfirmModal>

      {/* Bulk Delete Confirm Modal */}
      <ConfirmModal
        open={bulkDeleteOpen}
        title="Xác nhận xóa tài khoản hàng loạt"
        description={`Bạn có chắc chắn muốn xóa ${selectedIds.length} tài khoản đã chọn? Hành động này không thể hoàn tác.`}
        confirmText="Xóa tài khoản"
        loading={saving}
        onConfirm={handleBulkDeleteConfirm}
        onClose={() => setBulkDeleteOpen(false)}
      />
    </PageContainer>
  );
}
