import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight, Inbox, AlertCircle, RotateCw } from "lucide-react";

export interface ColumnDef<T> {
  key: string;
  header: string;
  width?: string;
  align?: "left" | "center" | "right";
  render: (row: T, index: number) => ReactNode;
}

interface DataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  // Phân trang theo PageResponse
  page?: number;
  totalPages?: number;
  totalElements?: number;
  onPageChange?: (newPage: number) => void;
  onRowClick?: (row: T) => void;
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  loading = false,
  error = null,
  onRetry,
  emptyTitle = "Chưa có dữ liệu",
  emptyDescription = "Không tìm thấy bản ghi nào phù hợp với điều kiện hiện tại.",
  page = 0,
  totalPages = 1,
  totalElements,
  onPageChange,
  onRowClick,
}: DataTableProps<T>) {
  if (error) {
    return (
      <div className="state-box state-error">
        <AlertCircle size={28} />
        <h4>Không thể tải dữ liệu</h4>
        <p>{error}</p>
        {onRetry && (
          <button type="button" className="btn btn-secondary" onClick={onRetry}>
            <RotateCw size={15} /> Thử lại
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="table-card">
      <div className="table-responsive">
        <table className="ui-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  style={{ width: col.width, textAlign: col.align ?? "left" }}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, rIdx) => (
                <tr key={`skeleton-${rIdx}`}>
                  {columns.map((col) => (
                    <td key={col.key}>
                      <div className="skeleton-line" />
                    </td>
                  ))}
                </tr>
              ))
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>
                  <div className="state-box">
                    <Inbox size={30} />
                    <h4>{emptyTitle}</h4>
                    <p>{emptyDescription}</p>
                  </div>
                </td>
              </tr>
            ) : (
              data.map((row, idx) => (
                <tr
                  key={rowKey(row)}
                  className={onRowClick ? "clickable-row" : undefined}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                >
                  {columns.map((col) => (
                    <td key={col.key} style={{ textAlign: col.align ?? "left" }}>
                      {col.render(row, idx)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {!loading && totalPages > 1 && onPageChange && (
        <div className="table-pagination">
          <span className="pagination-info">
            Trang <strong>{page + 1}</strong> / {totalPages}
            {typeof totalElements === "number" && ` (${totalElements} bản ghi)`}
          </span>
          <div className="pagination-controls">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={page <= 0}
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeft size={16} /> Trước
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={page + 1 >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              Sau <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
