import { useCallback, useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { adminService, type AdminPaymentItem } from "@/api/adminService";
import { DataTable, type ColumnDef } from "@/components/common/DataTable";
import { ListSearch } from "@/components/common/ListSearch";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { TransactionStatusBadge } from "@/components/common/StatusBadge";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";
import { formatCurrency } from "@/utils/formatCurrency";
import { formatDateTimeVN } from "@/utils/formatDate";

export function AdminPaymentsPage() {
  const toast = useToast();
  const [payments, setPayments] = useState<AdminPaymentItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  // Tìm phía server: GET /payments?keyword= (mã giao dịch, mã đặt lịch, tên bệnh nhân).
  // Gộp ô "Tra cứu theo mã giao dịch" cũ vào đây (keyword đã bao gồm mã giao dịch).
  const [keyword, setKeyword] = useState("");
  const debouncedKeyword = useDebouncedValue(keyword, 300);

  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<number | null>(null);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const raw = await adminService.getPayments({
        status: statusFilter || undefined,
        keyword: debouncedKeyword.trim() || undefined,
        page,
        size: 15,
      });
      if (Array.isArray(raw)) {
        setPayments(raw as AdminPaymentItem[]);
        setTotalPages(1);
        setTotalElements(raw.length);
      } else if (raw && typeof raw === "object" && "content" in raw) {
        const paged = raw as {
          content: AdminPaymentItem[];
          totalPages?: number;
          totalElements?: number;
        };
        setPayments(paged.content || []);
        setTotalPages(paged.totalPages || 1);
        setTotalElements(paged.totalElements ?? paged.content.length);
      }
    } catch (err) {
      setErrorMsg(extractApiError(err, "Không thể tải danh sách giao dịch."));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedKeyword, page]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const handleRetryRefund = async (payment: AdminPaymentItem) => {
    setRetryingId(payment.id);
    try {
      await adminService.retryRefund(payment.id);
      toast.success(
        `Đã gửi yêu cầu thử lại hoàn tiền cho giao dịch ${payment.transactionCode}`,
      );
      await loadPayments();
    } catch (err) {
      toast.error(extractApiError(err, "Thử lại hoàn tiền thất bại."));
    } finally {
      setRetryingId(null);
    }
  };

  const columns: ColumnDef<AdminPaymentItem>[] = [
    {
      key: "tx",
      header: "Mã giao dịch",
      render: (p) => (
        <div>
          <span className="mono-code">{p.transactionCode}</span>
          {p.paymentMethod && (
            <div
              style={{
                fontSize: "0.75rem",
                color: "var(--color-text-muted)",
                marginTop: 2,
              }}
            >
              {p.paymentMethod}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "appointment",
      header: "Lịch hẹn / Bệnh nhân",
      render: (p) => (
        <div>
          <div style={{ fontWeight: 600 }}>
            {p.appointmentId ? `#${p.appointmentId}` : "—"}
          </div>
          {p.patientName && (
            <div
              style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}
            >
              {p.patientName}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "amount",
      header: "Số tiền / Hoàn tiền",
      align: "right",
      render: (p) => (
        <div>
          <div style={{ fontWeight: 700 }}>
            {formatCurrency(p.amount)}
          </div>
          {p.refundAmount != null && p.refundAmount > 0 && (
            <div
              style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}
            >
              Hoàn: {formatCurrency(p.refundAmount)}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "status",
      header: "Trạng thái",
      align: "center",
      render: (p) => <TransactionStatusBadge status={p.status} />,
    },
    {
      key: "time",
      header: "Thời gian",
      render: (p) => (
        <div style={{ fontSize: "0.82rem" }}>
          <div>
            Tạo:{" "}
            {formatDateTimeVN(p.createdAt)}
          </div>
          {p.paidAt && (
            <div style={{ color: "var(--color-text-muted)" }}>
              TT: {formatDateTimeVN(p.paidAt)}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "actions",
      header: "Thao tác",
      align: "center",
      render: (p) =>
        p.status?.toUpperCase() === "REFUND_FAILED" ? (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={retryingId === p.id}
            onClick={() => handleRetryRefund(p)}
          >
            <RotateCcw size={14} />
            {retryingId === p.id ? "Đang hoàn..." : "Thử lại hoàn tiền"}
          </button>
        ) : null,
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Đối soát tài chính"
        title="Thanh toán và hoàn tiền"
        description="Tra cứu giao dịch VNPay, lọc theo trạng thái và thử lại hoàn tiền (REFUND_FAILED)"
      />

      {/* Filter & Lookup */}
      <div className="ui-card" style={{ marginBottom: "1.25rem" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.75rem",
            alignItems: "flex-start",
          }}
        >
          <ListSearch
            value={keyword}
            onChange={(v) => {
              setPage(0);
              setKeyword(v);
            }}
            placeholder="Tìm theo mã giao dịch, mã đặt lịch hoặc tên bệnh nhân..."
            label="Tìm giao dịch"
            className="list-search-grow"
            query={debouncedKeyword}
            resultCount={loading || errorMsg ? null : totalElements}
          />
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <select
              className="form-select"
              style={{ width: 230 }}
              value={statusFilter}
              onChange={(e) => {
                setPage(0);
                setStatusFilter(e.target.value);
              }}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="PENDING">Đang chờ (PENDING)</option>
              <option value="SUCCESS">Thành công (SUCCESS)</option>
              <option value="FAILED">Thất bại (FAILED)</option>
              <option value="CANCELLED">Đã hủy (CANCELLED)</option>
              <option value="REFUNDED">Đã hoàn tiền (REFUNDED)</option>
              <option value="REFUND_FAILED">
                Lỗi hoàn tiền (REFUND_FAILED)
              </option>
            </select>
          </div>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={payments}
        rowKey={(r) => r.id}
        loading={loading}
        error={errorMsg}
        onRetry={loadPayments}
        page={page}
        totalPages={totalPages}
        totalElements={totalElements}
        onPageChange={setPage}
      />
    </PageContainer>
  );
}
