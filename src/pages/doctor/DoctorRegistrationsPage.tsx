import { useCallback, useEffect, useState, type FormEvent } from "react";
import { CalendarClock, Send } from "lucide-react";
import { doctorPortalService } from "@/api/doctorPortalService";
import type {
  WorkRegistrationDayItem,
  WorkRegistrationItem,
} from "@/api/staffService";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";

const DAYS_OF_WEEK = [
  { code: "MONDAY", label: "Thứ 2" },
  { code: "TUESDAY", label: "Thứ 3" },
  { code: "WEDNESDAY", label: "Thứ 4" },
  { code: "THURSDAY", label: "Thứ 5" },
  { code: "FRIDAY", label: "Thứ 6" },
  { code: "SATURDAY", label: "Thứ 7" },
  { code: "SUNDAY", label: "Chủ nhật" },
];

const SHIFT_TYPES = [
  { code: "MORNING", label: "Ca Sáng" },
  { code: "AFTERNOON", label: "Ca Chiều" },
  { code: "FULL", label: "Cả ngày" },
];

const DAY_LABELS: Record<string, string> = Object.fromEntries(
  DAYS_OF_WEEK.map((d) => [d.code, d.label]),
);

const SHIFT_LABELS: Record<string, string> = {
  MORNING: "Ca Sáng",
  AFTERNOON: "Ca Chiều",
  FULL: "Cả ngày",
  NONE: "Nghỉ",
  CUSTOM: "Tùy chỉnh",
};

export function DoctorRegistrationsPage() {
  const toast = useToast();

  const [weekStartDate, setWeekStartDate] = useState("");
  const [selectedDays, setSelectedDays] = useState<Record<string, string>>({
    MONDAY: "MORNING",
    WEDNESDAY: "MORNING",
    FRIDAY: "MORNING",
  });
  const [registrations, setRegistrations] = useState<WorkRegistrationItem[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    try {
      const list = await doctorPortalService.getMyRegistrations();
      setRegistrations(list);
    } catch (err) {
      toast.error(
        extractApiError(err, "Không thể tải danh sách đăng ký lịch làm việc."),
      );
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadRegistrations();
  }, [loadRegistrations]);

  const toggleDay = (dayCode: string) => {
    setSelectedDays((prev) => {
      const next = { ...prev };
      if (next[dayCode]) {
        delete next[dayCode];
      } else {
        next[dayCode] = "MORNING";
      }
      return next;
    });
  };

  const changeShiftForDay = (dayCode: string, shiftType: string) => {
    setSelectedDays((prev) => ({ ...prev, [dayCode]: shiftType }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!weekStartDate) return;

    const days: WorkRegistrationDayItem[] = DAYS_OF_WEEK.filter(
      (d) => selectedDays[d.code],
    ).map((d) => ({
      dayOfWeek: d.code,
      shiftType: selectedDays[d.code],
    }));

    if (days.length === 0) {
      toast.error("Vui lòng chọn ít nhất một ngày làm việc trong tuần.");
      return;
    }

    setSubmitting(true);
    try {
      await doctorPortalService.createRegistration({
        weekStartDate,
        days,
      });
      toast.success(
        "Đã gửi đăng ký lịch làm việc tuần! Chờ lễ tân/quản lý phê duyệt.",
      );
      setWeekStartDate("");
      await loadRegistrations();
    } catch (err) {
      toast.error(extractApiError(err, "Gửi đăng ký ca làm việc thất bại."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Chủ động lịch khám</div>
          <h1 className="page-title">Đăng ký lịch làm việc tuần</h1>
          <p className="page-subtitle">
            Chọn ngày bắt đầu tuần và các ca làm việc trong tuần để gửi phê
            duyệt
          </p>
        </div>
      </div>

      {/* Form đăng ký tuần */}
      <form
        className="ui-card"
        style={{ marginBottom: "1.5rem" }}
        onSubmit={handleSubmit}
      >
        <h3 style={{ fontSize: "1.05rem", marginBottom: "1rem" }}>
          <CalendarClock
            size={18}
            style={{ verticalAlign: "-3px", marginRight: 6 }}
          />
          Tạo yêu cầu đăng ký lịch tuần mới
        </h3>

        <div className="form-group" style={{ maxWidth: 280 }}>
          <label className="form-label">Ngày bắt đầu tuần (Thứ 2) *</label>
          <input
            type="date"
            required
            className="form-input"
            value={weekStartDate}
            onChange={(e) => setWeekStartDate(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Chọn ngày & ca đăng ký *</label>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
              gap: "0.65rem",
            }}
          >
            {DAYS_OF_WEEK.map((day) => {
              const checked = Boolean(selectedDays[day.code]);
              return (
                <div
                  key={day.code}
                  style={{
                    padding: "0.65rem 0.85rem",
                    borderRadius: "var(--radius-sm)",
                    border: checked
                      ? "1.5px solid var(--color-primary)"
                      : "1px solid var(--color-border)",
                    background: checked
                      ? "var(--color-primary-light)"
                      : "var(--color-surface)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "0.5rem",
                  }}
                >
                  <label
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.45rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleDay(day.code)}
                    />
                    <span>{day.label}</span>
                  </label>

                  {checked && (
                    <select
                      className="form-select"
                      style={{
                        width: "auto",
                        padding: "0.25rem 0.5rem",
                        fontSize: "0.82rem",
                      }}
                      value={selectedDays[day.code]}
                      onChange={(e) =>
                        changeShiftForDay(day.code, e.target.value)
                      }
                    >
                      {SHIFT_TYPES.map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <button type="submit" className="btn btn-teal" disabled={submitting}>
          <Send size={16} />
          {submitting ? "Đang gửi..." : "Gửi đăng ký tuần"}
        </button>
      </form>

      {/* Danh sách đã đăng ký */}
      <div className="table-card">
        <div className="table-responsive">
          <table className="ui-table">
            <thead>
              <tr>
                <th>Tuần bắt đầu</th>
                <th>Các ngày & ca đăng ký</th>
                <th>Thời gian gửi</th>
                <th>Trạng thái duyệt</th>
                <th>Lý do từ chối</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5}>
                    <div className="skeleton-line" style={{ height: 24 }} />
                  </td>
                </tr>
              ) : registrations.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    style={{ textAlign: "center", padding: "2rem" }}
                  >
                    Bạn chưa gửi đăng ký lịch làm việc nào.
                  </td>
                </tr>
              ) : (
                registrations.map((reg) => {
                  const st = reg.status?.toUpperCase();
                  return (
                    <tr key={reg.id}>
                      <td style={{ fontWeight: 700 }}>{reg.weekStartDate}</td>
                      <td>
                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: "0.35rem",
                          }}
                        >
                          {reg.days && reg.days.length > 0
                            ? reg.days.map((d, idx) => (
                                <span
                                  key={idx}
                                  className="ui-badge ui-badge-info"
                                >
                                  {DAY_LABELS[d.dayOfWeek?.toUpperCase()] ||
                                    d.dayOfWeek}
                                  :{" "}
                                  {SHIFT_LABELS[d.shiftType?.toUpperCase()] ||
                                    d.shiftType}
                                </span>
                              ))
                            : "—"}
                        </div>
                      </td>
                      <td style={{ fontSize: "0.84rem" }}>
                        {reg.submittedAt
                          ? new Date(reg.submittedAt).toLocaleString("vi-VN")
                          : "—"}
                      </td>
                      <td>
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
                                ? "Bị từ chối"
                                : "Chờ duyệt"}
                          </span>
                          {reg.decidedByName && (
                            <div
                              style={{
                                fontSize: "0.75rem",
                                color: "var(--color-text-muted)",
                                marginTop: 3,
                              }}
                            >
                              Bởi: {reg.decidedByName}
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
                        {reg.rejectionReason || "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
