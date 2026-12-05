import { useCallback, useEffect, useMemo, useState } from "react";
import {
  adminService,
  AUDIT_ACTION_TYPES,
  type SystemAuditLogItem,
} from "@/api/adminService";
import { DataTable, type ColumnDef } from "@/components/common/DataTable";
import { ListSearch } from "@/components/common/ListSearch";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { extractApiError } from "@/utils/apiError";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";
import { formatDateTimeVN } from "@/utils/formatDate";

export function AdminAuditLogsPage() {
  const [targetEntityType, setTargetEntityType] = useState("");
  const [actionType, setActionType] = useState("");
  const [clientDateFilter, setClientDateFilter] = useState("");
  // Tìm phía server: GET /audit-logs/search?keyword= (người thực hiện, hành động, đối tượng, mô tả)
  const [keyword, setKeyword] = useState("");
  const debouncedKeyword = useDebouncedValue(keyword, 300);
  const [page, setPage] = useState(0);

  const [logs, setLogs] = useState<SystemAuditLogItem[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const raw = await adminService.getAuditLogs({
        actionType: actionType || undefined,
        targetEntityType: targetEntityType || undefined,
        keyword: debouncedKeyword.trim() || undefined,
        page,
        size: 20,
      });
      if (Array.isArray(raw)) {
        setLogs(raw as SystemAuditLogItem[]);
        setTotalPages(1);
        setTotalElements(raw.length);
      } else if (raw && typeof raw === "object" && "content" in raw) {
        const paged = raw as {
          content: SystemAuditLogItem[];
          totalPages?: number;
          totalElements?: number;
        };
        setLogs(paged.content || []);
        setTotalPages(paged.totalPages || 1);
        setTotalElements(paged.totalElements ?? paged.content.length);
      }
    } catch (err) {
      setErrorMsg(extractApiError(err, "Không thể tải nhật ký hệ thống."));
    } finally {
      setLoading(false);
    }
  }, [actionType, targetEntityType, debouncedKeyword, page]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const visibleLogs = useMemo(() => {
    if (!clientDateFilter) return logs;
    return logs.filter((r) => r.createdAt?.startsWith(clientDateFilter));
  }, [logs, clientDateFilter]);

  const columns: ColumnDef<SystemAuditLogItem>[] = [
    {
      key: "time",
      header: "Thời gian",
      render: (r) =>
        formatDateTimeVN(r.createdAt),
    },
    {
      key: "entity",
      header: "Đối tượng",
      render: (r) => (
        <span className="mono-code">
          {r.entityType || "SYSTEM"}
          {r.entityId != null ? ` #${r.entityId}` : ""}
        </span>
      ),
    },
    {
      key: "action",
      header: "Hành động",
      render: (r) => <span className="ui-badge ui-badge-info">{r.action}</span>,
    },
    {
      key: "actor",
      header: "Người thực hiện",
      render: (r) =>
        r.username
          ? `${r.username}${r.userId != null ? ` (#${r.userId})` : ""}`
          : r.userId != null
            ? `User #${r.userId}`
            : "Hệ thống",
    },
    {
      key: "description",
      header: "Mô tả & Giá trị thay đổi",
      render: (r) => (
        <div>
          <div>{r.description || "—"}</div>
          {(r.oldValue || r.newValue) && (
            <div
              style={{
                fontSize: "0.78rem",
                color: "var(--color-text-muted)",
                marginTop: 2,
              }}
            >
              {r.oldValue ?? "—"} → {r.newValue ?? "—"}
            </div>
          )}
        </div>
      ),
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Bảo mật & Giám sát"
        title="Nhật ký hệ thống"
      />

      <div className="ui-card" style={{ marginBottom: "1.25rem" }}>
        <div className="grid-4" style={{ alignItems: "start" }}>
          <ListSearch
            value={keyword}
            onChange={(v) => {
              setPage(0);
              setKeyword(v);
            }}
            showLabel
            label="Tìm kiếm"
            placeholder="Người thực hiện, hành động, đối tượng, mô tả..."
            query={debouncedKeyword}
            resultCount={loading || errorMsg ? null : totalElements}
          />

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Đối tượng</label>
            <select
              className="form-select"
              value={targetEntityType}
              onChange={(e) => {
                setPage(0);
                setTargetEntityType(e.target.value);
              }}
            >
              <option value="">Tất cả đối tượng</option>
              <option value="USER">USER (Người dùng)</option>
              <option value="PAYMENT">PAYMENT (Thanh toán)</option>
              <option value="DOCTOR_SCHEDULE">
                DOCTOR_SCHEDULE (Lịch làm việc)
              </option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Hành động</label>
            <select
              className="form-select"
              value={actionType}
              onChange={(e) => {
                setPage(0);
                setActionType(e.target.value);
              }}
            >
              <option value="">Tất cả hành động</option>
              {AUDIT_ACTION_TYPES.map((act) => (
                <option key={act} value={act}>
                  {act}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Lọc ngày (trên trang hiện tại)</label>
            <input
              type="date"
              className="form-input"
              value={clientDateFilter}
              onChange={(e) => setClientDateFilter(e.target.value)}
            />
          </div>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={visibleLogs}
        rowKey={(r) => r.id}
        loading={loading}
        error={errorMsg}
        onRetry={fetchLogs}
        page={page}
        totalPages={totalPages}
        totalElements={totalElements}
        onPageChange={setPage}
      />
    </PageContainer>
  );
}
