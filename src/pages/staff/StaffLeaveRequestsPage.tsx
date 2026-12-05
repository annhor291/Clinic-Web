import { useCallback, useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { staffService, type LeaveRequestItem } from "@/api/staffService";
import { DataTable, type ColumnDef } from "@/components/common/DataTable";
import { ListSearch } from "@/components/common/ListSearch";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";
import { formatDoctorName } from "@/utils/doctorName";
import { formatDateVN, formatDateTimeVN } from "@/utils/formatDate";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";

const LEAVE_TYPE_LABELS: Record<string, string> = {
  PLANNED: "Nghỉ có kế hoạch",
  EMERGENCY: "Nghỉ đột xuất",
};

function formatLeaveType(type?: string) {
  if (!type) return "—";
  return LEAVE_TYPE_LABELS[type.toUpperCase()] || "Khác";
}

export function StaffLeaveRequestsPage() {
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  const [items, setItems] = useState<LeaveRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<LeaveRequestItem | null>(
    null,
  );
  const [rejectReason, setRejectReason] = useState("");
  const [processing, setProcessing] = useState(false);

  // Tìm phía server theo tên bác sĩ (keyword), kết hợp lọc trạng thái
  const [keyword, setKeyword] = useState("");
  const debouncedKeyword = useDebouncedValue(keyword, 300);

  const loadLeaveRequests = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const raw = await staffService.getAllLeaveRequests({
        status: statusFilter || undefined,
        keyword: debouncedKeyword.trim() || undefined,
        page,
        size: 15,
      });
      if (Array.isArray(raw)) {
        setItems(raw as LeaveRequestItem[]);
        setTotalPages(1);
        setTotalElements(raw.length);
      } else if (raw && typeof raw === "object" && "content" in raw) {
        const paged = raw as {
          content: LeaveRequestItem[];
          totalPages?: number;
          totalElements?: number;
        };
        setItems(paged.content || []);
        setTotalPages(paged.totalPages || 1);
        setTotalElements(paged.totalElements ?? paged.content.length);
      }
    } catch (err) {
      setErrorMsg(
        extractApiError(err, "Không thể tải danh sách đơn xin nghỉ."),
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedKeyword, page]);

  useEffect(() => {
    loadLeaveRequests();
  }, [loadLeaveRequests]);

  const handleApprove = async (item: LeaveRequestItem) => {
    try {
      await staffService.approveLeaveRequest(item.id);
      toast.success(
        `Đã duyệt đơn nghỉ của ${formatDoctorName(item.doctorName, undefined, `BS. #${item.doctorId}`)}`,
      );
      await loadLeaveRequests();
    } catch (err) {
      toast.error(extractApiError(err, "Không thể duyệt đơn xin nghỉ."));
    }
  };

  const handleReject = async () => {
    if (!rejectTarget) return;
    if (!rejectReason.trim()) {
      toast.error("Vui lòng nhập lý do từ chối.");
      return;
    }
    setProcessing(true);
    try {
      await staffService.rejectLeaveRequest(
        rejectTarget.id,
        rejectReason.trim(),
      );
      toast.success("Đã từ chối đơn xin nghỉ.");
      setRejectTarget(null);
      setRejectReason("");
      await loadLeaveRequests();
    } catch (err) {
      toast.error(extractApiError(err, "Thao tác thất bại."));
    } finally {
      setProcessing(false);
    }
  };

  const columns: ColumnDef<LeaveRequestItem>[] = [
    {
      key: "doctor",
      header: "Bác sĩ & Thời gian gửi",
      render: (item) => (
        <div>
          <div style={{ fontWeight: 700 }}>
            {formatDoctorName(item.doctorName, undefined, `BS. #${item.doctorId}`)}
          </div>
          {item.submittedAt && (
            <div
              style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}
            >
              Gửi lúc: {formatDateTimeVN(item.submittedAt)}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "type",
      header: "Loại đơn",
      render: (item) =>
        item.type ? (
          <span className="ui-badge ui-badge-info">
            {formatLeaveType(item.type)}
          </span>
        ) : (
          "—"
        ),
    },
    {
      key: "dates",
      header: "Thời gian nghỉ",
      render: (item) => `${formatDateVN(item.startDate)} → ${formatDateVN(item.endDate)}`,
    },
    {
      key: "reason",
      header: "Lý do xin nghỉ",
      render: (item) => item.reason,
    },
    {
      key: "status",
      header: "Trạng thái",
      align: "center",
      render: (item) => {
        const st = item.status?.toUpperCase();
        return (
          <div>
            <span
              className={`ui-badge ${
                st === "APPROVED"
                  ? "ui-badge-teal"
                  : st === "REJECTED"
                    ? "ui-badge-danger"
                    : "ui-badge-warning"
              }`}
            >
              {st === "APPROVED"
                ? "Đã duyệt"
                : st === "REJECTED"
                  ? "Từ chối"
                  : "Chờ duyệt"}
            </span>
            {item.decidedByName && (
              <div
                style={{
                  fontSize: "0.75rem",
                  color: "var(--color-text-muted)",
                  marginTop: 3,
                }}
              >
                Bởi: {item.decidedByName}
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: "actions",
      header: "Phê duyệt / Lý do từ chối",
      align: "center",
      render: (item) =>
        item.status?.toUpperCase() === "PENDING" ? (
          <div style={{ display: "inline-flex", gap: "0.45rem" }}>
            <button
              type="button"
              className="btn btn-teal btn-sm"
              onClick={() => handleApprove(item)}
            >
              <Check size={15} /> Duyệt
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => setRejectTarget(item)}
            >
              <X size={15} /> Từ chối
            </button>
          </div>
        ) : (
          <span
            style={{
              fontSize: "0.82rem",
              color:
                item.status?.toUpperCase() === "REJECTED"
                  ? "var(--color-danger)"
                  : "var(--color-text-muted)",
            }}
          >
            {item.rejectionReason || "Đã xử lý"}
          </span>
        ),
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Quản lý nghỉ phép"
        title="Duyệt đơn xin nghỉ"
        description="Xem xét và phê duyệt đơn xin nghỉ phép của bác sĩ"
        actions={
          <>
            <select
              className="form-select"
              style={{ width: 210 }}
              value={statusFilter}
              onChange={(e) => {
                setPage(0);
                setStatusFilter(e.target.value);
              }}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="PENDING">Chờ duyệt (PENDING)</option>
              <option value="APPROVED">Đã duyệt (APPROVED)</option>
              <option value="REJECTED">Từ chối (REJECTED)</option>
            </select>
          </>
        }
      />

      <div className="ui-card" style={{ marginBottom: "1.25rem" }}>
        <ListSearch
          value={keyword}
          onChange={(v) => {
            setPage(0);
            setKeyword(v);
          }}
          placeholder="Tìm đơn nghỉ theo tên bác sĩ..."
          label="Tìm đơn nghỉ theo tên bác sĩ"
          query={debouncedKeyword}
          resultCount={loading || errorMsg ? null : totalElements}
        />
      </div>

      <DataTable
        columns={columns}
        data={items}
        rowKey={(r) => r.id}
        loading={loading}
        error={errorMsg}
        onRetry={loadLeaveRequests}
        page={page}
        totalPages={totalPages}
        totalElements={totalElements}
        onPageChange={setPage}
      />

      <ConfirmModal
        open={Boolean(rejectTarget)}
        title="Từ chối đơn xin nghỉ"
        description={`Nhập lý do từ chối đơn xin nghỉ của ${formatDoctorName(rejectTarget?.doctorName, undefined, "")}:`}
        confirmText="Xác nhận từ chối"
        loading={processing}
        onConfirm={handleReject}
        onClose={() => {
          setRejectTarget(null);
          setRejectReason("");
        }}
      >
        <div
          className="form-group"
          style={{ marginTop: "0.75rem", marginBottom: 0 }}
        >
          <label className="form-label">Lý do từ chối *</label>
          <textarea
            required
            className="form-textarea"
            placeholder="Ví dụ: Đã có lịch hẹn bệnh nhân đặt trước trong ngày này..."
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
        </div>
      </ConfirmModal>
    </PageContainer>
  );
}
