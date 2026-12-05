import { useCallback, useEffect, useState, type FormEvent } from "react";
import { FilePlus2 } from "lucide-react";
import { doctorPortalService } from "@/api/doctorPortalService";
import type { LeaveRequestItem } from "@/api/staffService";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";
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

export function DoctorLeavePage() {
  const toast = useToast();

  const [type, setType] = useState("PLANNED");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [requests, setRequests] = useState<LeaveRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadLeaves = useCallback(async () => {
    setLoading(true);
    try {
      const list = await doctorPortalService.getMyLeaveRequests();
      setRequests(list);
    } catch (err) {
      toast.error(
        extractApiError(err, "Không thể tải danh sách đơn xin nghỉ."),
      );
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadLeaves();
  }, [loadLeaves]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (endDate < startDate) {
      toast.error("Ngày kết thúc không được nhỏ hơn ngày bắt đầu.");
      return;
    }
    setSubmitting(true);
    try {
      await doctorPortalService.createLeaveRequest({
        type,
        startDate,
        endDate,
        reason: reason.trim(),
      });
      toast.success("Đã gửi đơn xin nghỉ phép!");
      setType("PLANNED");
      setStartDate("");
      setEndDate("");
      setReason("");
      await loadLeaves();
    } catch (err) {
      toast.error(extractApiError(err, "Không thể gửi đơn xin nghỉ."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Quản lý nghỉ phép"
        title="Đơn xin nghỉ"
      />

      {/* Form tạo đơn */}
      <form
        className="ui-card"
        style={{ marginBottom: "1.5rem" }}
        onSubmit={handleSubmit}
      >
        <h3 style={{ fontSize: "1.05rem", marginBottom: "1rem" }}>
          <FilePlus2
            size={18}
            style={{ verticalAlign: "-3px", marginRight: 6 }}
          />
          Tạo đơn xin nghỉ mới
        </h3>

        <div className="grid-3">
          <div className="form-group">
            <label className="form-label">Loại nghỉ phép *</label>
            <select
              className="form-select"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="PLANNED">Nghỉ có kế hoạch</option>
              <option value="EMERGENCY">Nghỉ đột xuất</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Từ ngày *</label>
            <input
              type="date"
              required
              className="form-input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Đến ngày *</label>
            <input
              type="date"
              required
              className="form-input"
              min={startDate}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Lý do xin nghỉ *</label>
          <textarea
            required
            className="form-textarea"
            placeholder="Nêu rõ lý do xin nghỉ phép..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-primary-action" disabled={submitting}>
          {submitting ? "Đang gửi đơn..." : "Gửi đơn xin nghỉ"}
        </button>
      </form>

      {/* Danh sách đơn */}
      <div className="table-card">
        <div className="table-responsive">
          <table className="ui-table">
            <thead>
              <tr>
                <th>Loại đơn</th>
                <th>Thời gian nghỉ</th>
                <th>Lý do</th>
                <th>Ngày gửi</th>
                <th className="col-center">Trạng thái</th>
                <th>Lý do từ chối</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6}>
                    <div className="skeleton-line" style={{ height: 24 }} />
                  </td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    style={{ textAlign: "center", padding: "2rem" }}
                  >
                    Chưa có đơn xin nghỉ nào.
                  </td>
                </tr>
              ) : (
                requests.map((item) => {
                  const st = item.status?.toUpperCase();
                  return (
                    <tr key={item.id}>
                      <td>
                        {item.type ? (
                          <span className="ui-badge ui-badge-info">
                            {formatLeaveType(item.type)}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td style={{ fontWeight: 700 }}>
                        {formatDateVN(item.startDate)} → {formatDateVN(item.endDate)}
                      </td>
                      <td>{item.reason}</td>
                      <td style={{ fontSize: "0.84rem" }}>
                        {item.submittedAt
                          ? formatDateTimeVN(item.submittedAt)
                          : "—"}
                      </td>
                      <td className="col-center">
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
                      </td>
                      <td
                        style={{
                          color:
                            st === "REJECTED"
                              ? "var(--color-danger)"
                              : undefined,
                        }}
                      >
                        {item.rejectionReason || "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </PageContainer>
  );
}
