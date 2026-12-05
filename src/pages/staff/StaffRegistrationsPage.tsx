import { useCallback, useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import {
  staffService,
  type WorkRegistrationDayItem,
  type WorkRegistrationItem,
} from "@/api/staffService";
import { DataTable, type ColumnDef } from "@/components/common/DataTable";
import { ListSearch } from "@/components/common/ListSearch";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";
import { formatDoctorName } from "@/utils/doctorName";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";
import { formatDateTimeVN } from "@/utils/formatDate";

const DAY_LABELS: Record<string, string> = {
  MONDAY: "Thứ 2",
  TUESDAY: "Thứ 3",
  WEDNESDAY: "Thứ 4",
  THURSDAY: "Thứ 5",
  FRIDAY: "Thứ 6",
  SATURDAY: "Thứ 7",
  SUNDAY: "Chủ nhật",
};

const SHIFT_LABELS: Record<string, string> = {
  MORNING: "Sáng",
  AFTERNOON: "Chiều",
  FULL: "Cả ngày",
  NONE: "Nghỉ",
  CUSTOM: "Tùy chỉnh",
};

function formatDays(days?: WorkRegistrationDayItem[]) {
  if (!days || days.length === 0) return "—";
  return days
    .map(
      (d) =>
        `${DAY_LABELS[d.dayOfWeek?.toUpperCase()] || d.dayOfWeek} (${
          SHIFT_LABELS[d.shiftType?.toUpperCase()] || "Khác"
        })`,
    )
    .join(", ");
}

export function StaffRegistrationsPage() {
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  const [items, setItems] = useState<WorkRegistrationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<WorkRegistrationItem | null>(
    null,
  );
  const [rejectReason, setRejectReason] = useState("");
  const [processing, setProcessing] = useState(false);

  // Tìm phía server theo tên bác sĩ (keyword), kết hợp lọc trạng thái
  const [keyword, setKeyword] = useState("");
  const debouncedKeyword = useDebouncedValue(keyword, 300);

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const raw = await staffService.getAllRegistrations({
        status: statusFilter || undefined,
        keyword: debouncedKeyword.trim() || undefined,
        page,
        size: 15,
      });
      if (Array.isArray(raw)) {
        setItems(raw as WorkRegistrationItem[]);
        setTotalPages(1);
        setTotalElements(raw.length);
      } else if (raw && typeof raw === "object" && "content" in raw) {
        const paged = raw as {
          content: WorkRegistrationItem[];
          totalPages?: number;
          totalElements?: number;
        };
        setItems(paged.content || []);
        setTotalPages(paged.totalPages || 1);
        setTotalElements(paged.totalElements ?? paged.content.length);
      }
    } catch (err) {
      setErrorMsg(
        extractApiError(err, "Không thể tải danh sách đăng ký lịch làm việc."),
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedKeyword, page]);

  useEffect(() => {
    loadRegistrations();
  }, [loadRegistrations]);

  const handleApprove = async (item: WorkRegistrationItem) => {
    try {
      await staffService.approveRegistration(item.id);
      toast.success(
        `Đã duyệt đăng ký lịch của ${formatDoctorName(item.doctorName, undefined, `BS. #${item.doctorId}`)}`,
      );
      await loadRegistrations();
    } catch (err) {
      toast.error(extractApiError(err, "Duyệt lịch thất bại."));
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
      await staffService.rejectRegistration(
        rejectTarget.id,
        rejectReason.trim(),
      );
      toast.success("Đã từ chối đăng ký lịch làm việc.");
      setRejectTarget(null);
      setRejectReason("");
      await loadRegistrations();
    } catch (err) {
      toast.error(extractApiError(err, "Từ chối thất bại."));
    } finally {
      setProcessing(false);
    }
  };

  const columns: ColumnDef<WorkRegistrationItem>[] = [
    {
      key: "doctor",
      header: "Bác sĩ",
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
      key: "weekStartDate",
      header: "Tuần bắt đầu",
      render: (item) => (
        <span style={{ fontWeight: 600 }}>{item.weekStartDate || "—"}</span>
      ),
    },
    {
      key: "days",
      header: "Các ngày & ca đăng ký",
      render: (item) => (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.35rem",
            maxWidth: 340,
          }}
        >
          {item.days && item.days.length > 0 ? (
            item.days.map((d, idx) => (
              <span key={idx} className="ui-badge ui-badge-info">
                {DAY_LABELS[d.dayOfWeek?.toUpperCase()] || d.dayOfWeek}:{" "}
                {SHIFT_LABELS[d.shiftType?.toUpperCase()] || "Khác"}
              </span>
            ))
          ) : (
            <span>{formatDays(item.days)}</span>
          )}
        </div>
      ),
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
        eyebrow="Điều phối lịch khám"
        title="Duyệt đăng ký lịch làm việc"
        description="Danh sách đăng ký lịch làm việc tuần của bác sĩ"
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
          placeholder="Tìm đăng ký ca theo tên bác sĩ..."
          label="Tìm đăng ký ca theo tên bác sĩ"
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
        onRetry={loadRegistrations}
        page={page}
        totalPages={totalPages}
        totalElements={totalElements}
        onPageChange={setPage}
      />

      <ConfirmModal
        open={Boolean(rejectTarget)}
        title="Từ chối đăng ký lịch làm việc"
        description={`Nhập lý do từ chối yêu cầu của ${formatDoctorName(rejectTarget?.doctorName, undefined, "")}:`}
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
            placeholder="Ví dụ: Phòng khám đã đủ bác sĩ trực ca này..."
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
        </div>
      </ConfirmModal>
    </PageContainer>
  );
}
