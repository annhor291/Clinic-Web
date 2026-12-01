import { useCallback, useEffect, useState, type FormEvent } from "react";
import { RotateCcw, Search } from "lucide-react";
import { adminService, type AdminPaymentItem } from "@/api/adminService";
import { patientService } from "@/api/patientService";
import { DataTable, type ColumnDef } from "@/components/common/DataTable";
import { TransactionStatusBadge } from "@/components/common/StatusBadge";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";

export function AdminPaymentsPage() {
  const toast = useToast();
  const [payments, setPayments] = useState<AdminPaymentItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [txSearch, setTxSearch] = useState("");
  const [isLookupMode, setIsLookupMode] = useState(false);

  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<number | null>(null);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    setIsLookupMode(false);
    try {
      const raw = await adminService.getPayments({
        status: statusFilter || undefined,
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
  }, [statusFilter, page]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const handleLookupByCode = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = txSearch.trim();
    if (!trimmed) {
      setPage(0);
      await loadPayments();
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const one = await patientService.getPaymentByTransactionCode(trimmed);
      setIsLookupMode(true);
      setPayments([
        {
          id: one.id || 1,
          transactionCode: one.transactionCode,
          appointmentId: one.appointmentId,
          amount: one.amount ?? 0,
          status: one.status,
          paymentMethod: one.gateway,
          createdAt: one.createdAt,
          paidAt: one.paidAt,
        },
      ]);
      setTotalPages(1);
      setTotalElements(1);
    } catch (err) {
      toast.error(extractApiError(err, "Không tìm thấy giao dịch với mã này."));
    } finally {
      setLoading(false);
    }
  };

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
      render: (p) => (
        <div>
          <div style={{ fontWeight: 700 }}>
            {(p.amount ?? 0).toLocaleString("vi-VN")} đ
          </div>
          {p.refundAmount != null && p.refundAmount > 0 && (
            <div
              style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}
            >
              Hoàn: {p.refundAmount.toLocaleString("vi-VN")} đ
            </div>
          )}
        </div>
      ),
    },
    {
      key: "status",
      header: "Trạng thái",
      render: (p) => <TransactionStatusBadge status={p.status} />,
    },
    {
      key: "time",
      header: "Thời gian",
      render: (p) => (
        <div style={{ fontSize: "0.82rem" }}>
          <div>
            Tạo:{" "}
            {p.createdAt ? new Date(p.createdAt).toLocaleString("vi-VN") : "—"}
          </div>
          {p.paidAt && (
            <div style={{ color: "var(--color-text-muted)" }}>
              TT: {new Date(p.paidAt).toLocaleString("vi-VN")}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "actions",
      header: "Thao tác",
      align: "right",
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
    <div className="page-container">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Đối soát tài chính</div>
          <h1 className="page-title">Thanh toán và hoàn tiền</h1>
          <p className="page-subtitle">
            Tra cứu giao dịch VNPay, lọc theo trạng thái và thử lại hoàn tiền
            (REFUND_FAILED)
          </p>
        </div>
      </div>

      {/* Filter & Lookup */}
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

            {isLookupMode && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setTxSearch("");
                  setPage(0);
                  void loadPayments();
                }}
              >
                Quay lại danh sách
              </button>
            )}
          </div>

          <form
            onSubmit={handleLookupByCode}
            style={{ display: "flex", gap: "0.5rem" }}
          >
            <input
              type="text"
              className="form-input"
              style={{ width: 260 }}
              placeholder="Tra cứu theo mã giao dịch..."
              value={txSearch}
              onChange={(e) => setTxSearch(e.target.value)}
            />
            <button type="submit" className="btn btn-secondary btn-sm">
              <Search size={15} /> Tra cứu
            </button>
          </form>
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
    </div>
  );
}
