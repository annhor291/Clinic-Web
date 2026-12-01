import { useCallback, useEffect, useState } from "react";
import { staffService, type WorkAuditLogItem } from "@/api/staffService";
import { DataTable, type ColumnDef } from "@/components/common/DataTable";
import { extractApiError } from "@/utils/apiError";
import { formatDoctorName } from "@/utils/doctorName";

const WORK_AUDIT_ACTION_LABELS: Record<string, string> = {
  REGISTRATION_APPROVED: "Duyệt đăng ký tuần",
  REGISTRATION_REJECTED: "Từ chối đăng ký tuần",
  LEAVE_APPROVED: "Duyệt đơn nghỉ",
  LEAVE_REJECTED: "Từ chối đơn nghỉ",
  SCHEDULE_MANUALLY_EDITED: "Sửa ca thủ công",
  SCHEDULE_MANUALLY_CANCELLED: "Hủy ca thủ công",
};

function formatWorkAuditAction(actionType?: string) {
  if (!actionType) return "—";
  return WORK_AUDIT_ACTION_LABELS[actionType.toUpperCase()] || actionType;
}

export function StaffWorkAuditPage() {
  const [logs, setLogs] = useState<WorkAuditLogItem[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const raw = await staffService.getWorkAuditLogs({ page, size: 20 });
      if (Array.isArray(raw)) {
        setLogs(raw as WorkAuditLogItem[]);
        setTotalPages(1);
        setTotalElements(raw.length);
      } else if (raw && typeof raw === "object" && "content" in raw) {
        const paged = raw as {
          content: WorkAuditLogItem[];
          totalPages?: number;
          totalElements?: number;
        };
        setLogs(paged.content || []);
        setTotalPages(paged.totalPages || 1);
        setTotalElements(paged.totalElements ?? paged.content.length);
      }
    } catch (err) {
      setErrorMsg(extractApiError(err, "Không thể tải nhật ký lịch làm việc."));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const columns: ColumnDef<WorkAuditLogItem>[] = [
    {
      key: "time",
      header: "Thời gian",
      render: (r) =>
        r.performedAt ? new Date(r.performedAt).toLocaleString("vi-VN") : "—",
    },
    {
      key: "doctor",
      header: "Bác sĩ",
      render: (r) =>
        r.doctorName
          ? `${formatDoctorName(r.doctorName)}`
          : r.doctorId != null
            ? `BS. #${r.doctorId}`
            : "—",
    },
    {
      key: "action",
      header: "Hành động",
      render: (r) => (
        <span className="ui-badge ui-badge-info">
          {formatWorkAuditAction(r.actionType)}
        </span>
      ),
    },
    {
      key: "performer",
      header: "Người thực hiện",
      render: (r) => <strong>{r.performedByName || "Hệ thống"}</strong>,
    },
    {
      key: "details",
      header: "Chi tiết",
      render: (r) => r.details || "—",
    },
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Truy vết điều phối</div>
          <h1 className="page-title">Nhật ký lịch làm việc</h1>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={logs}
        rowKey={(r) => r.id}
        loading={loading}
        error={errorMsg}
        onRetry={loadLogs}
        page={page}
        totalPages={totalPages}
        totalElements={totalElements}
        onPageChange={setPage}
      />
    </div>
  );
}
