import { useCallback, useEffect, useState, type MouseEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, Pencil, Plus, Trash2, Users } from "lucide-react";
import { patientService, type RelativeItem } from "@/api/patientService";
import { useToast } from "@/components/common/useToast";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { extractApiError } from "@/utils/apiError";
import { Card, CardBody, CardHeader } from "@/components/common/Card";
import { formatDateVN } from "@/utils/formatDate";
import { needsGuardianSupplement } from "@/utils/guardian";
import { formatGender } from "@/components/patient/ProfileDetailView";
import { FlashBanner, useFlashMessage } from "@/components/common/FlashBanner";

export function RelativesPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const flash = useFlashMessage();

  const [relatives, setRelatives] = useState<RelativeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [deletingTarget, setDeletingTarget] = useState<RelativeItem | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);
  // Lỗi xóa (vd. 404 không thuộc tài khoản, 409 còn lịch hẹn chưa hoàn tất) hiện
  // ngay trong hộp xác nhận, đúng message BE trả về
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const openDeleteConfirm = (rel: RelativeItem) => {
    setDeleteError(null);
    setDeletingTarget(rel);
  };

  const closeDeleteConfirm = () => {
    if (deleting) return;
    setDeletingTarget(null);
    setDeleteError(null);
  };

  const loadRelatives = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await patientService.getRelatives();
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
    void loadRelatives();
  }, [loadRelatives]);

  // Nút bên trong thẻ: không kích hoạt hành động bấm cả thẻ
  const stopAnd = (fn: () => void) => (e: MouseEvent) => {
    e.stopPropagation();
    fn();
  };

  const handleConfirmDelete = async () => {
    if (!deletingTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await patientService.deleteRelative(deletingTarget.id);
      toast.success("Đã xóa hồ sơ người thân.");
      setDeletingTarget(null);
      await loadRelatives();
    } catch (err) {
      setDeleteError(extractApiError(err, "Không thể xóa người thân."));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Quản lý hồ sơ liên kết</div>
          <h1 className="page-title">Quản lý người thân</h1>
          <p className="page-subtitle">
            Tạo và quản lý hồ sơ cho người thân để đặt lịch khám nhanh chóng
          </p>
        </div>

        <Link to="/relatives/new" className="btn btn-accent">
          <Plus size={16} /> Thêm người thân
        </Link>
      </div>

      <FlashBanner message={flash.message} onDismiss={flash.dismiss} />

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

      {loading ? (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))",
            gap: "1rem",
          }}
        >
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="ui-card">
              <div
                className="skeleton-line"
                style={{ width: "55%", height: 22, marginBottom: 10 }}
              />
              <div className="skeleton-line" style={{ width: "80%" }} />
            </div>
          ))}
        </div>
      ) : relatives.length === 0 ? (
        <div className="ui-card state-box">
          <Users size={36} />
          <h3>Chưa có người thân nào</h3>
          <p>Nhấn "Thêm người thân" để tạo hồ sơ khám cho gia đình.</p>
        </div>
      ) : (
        <div className="info-card-grid">
          {relatives.map((rel) => {
            const needGuardian = needsGuardianSupplement(rel);

            return (
              <Card
                key={rel.id}
                onClick={() => navigate(`/relatives/${rel.id}`)}
                ariaLabel={`Xem chi tiết hồ sơ ${rel.fullName}`}
              >
                <CardHeader
                  title={rel.fullName}
                  actions={
                    <>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={stopAnd(() =>
                          navigate(`/relatives/${rel.id}/edit`),
                        )}
                        title="Chỉnh sửa"
                        aria-label={`Chỉnh sửa hồ sơ ${rel.fullName}`}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={stopAnd(() => openDeleteConfirm(rel))}
                        title="Xóa"
                        aria-label={`Xóa hồ sơ ${rel.fullName}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </>
                  }
                >
                  <span className="ui-badge ui-badge-info">
                    {rel.relationshipLabel || "Người thân"}
                  </span>
                </CardHeader>

                <CardBody>
                  <div
                    style={{
                      fontSize: "0.86rem",
                      color: "var(--color-text-muted)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.25rem",
                    }}
                  >
                    <div>
                      SĐT: <strong>{rel.phone || "—"}</strong>
                    </div>
                    {rel.dateOfBirth && (
                      <div>
                        Ngày sinh: <strong>{formatDateVN(rel.dateOfBirth)}</strong>
                      </div>
                    )}
                    <div>
                      Giới tính:{" "}
                      <strong>{formatGender(rel.gender) || "Khác"}</strong>
                    </div>
                    {rel.address && (
                      <div>
                        Địa chỉ: <strong>{rel.address}</strong>
                      </div>
                    )}
                  </div>

                  {needGuardian && (
                    <div
                      className="alert-banner alert-warning"
                      style={{
                        marginTop: "0.75rem",
                        marginBottom: 0,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "0.5rem",
                      }}
                    >
                      <span style={{ fontSize: "0.82rem" }}>
                        Cần bổ sung thông tin người giám hộ trước khi đặt lịch
                      </span>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={stopAnd(() =>
                          navigate(`/relatives/${rel.id}/edit`),
                        )}
                      >
                        Bổ sung
                      </button>
                    </div>
                  )}

                  {/* Dấu hiệu thẻ bấm được; bấm dòng này hay cả thẻ đều mở chi tiết */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "flex-end",
                      marginTop: "0.85rem",
                    }}
                  >
                    <Link
                      to={`/relatives/${rel.id}`}
                      className="btn btn-ghost btn-sm"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Eye size={15} /> Xem chi tiết
                    </Link>
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deletingTarget)}
        variant="danger"
        title="Xóa người thân"
        description={`Bạn có chắc muốn xóa hồ sơ của ${deletingTarget?.fullName || ""}?`}
        confirmText="Xóa"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={closeDeleteConfirm}
      >
        {deleteError && (
          <div
            className="alert-banner alert-danger"
            role="alert"
            style={{ marginBottom: 0 }}
          >
            {deleteError}
          </div>
        )}
      </ConfirmModal>
    </div>
  );
}
