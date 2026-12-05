import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import {
  CalendarPlus,
  CheckCircle,
  Eye,
  RotateCw,
  Search,
  UserX,
  X,
  XCircle,
} from "lucide-react";
import { staffService } from "@/api/staffService";
import {
  patientService,
  type AppointmentItem,
  type DoctorItem,
} from "@/api/patientService";
import { DataTable, type ColumnDef } from "@/components/common/DataTable";
import { ListSearch } from "@/components/common/ListSearch";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import {
  AppointmentStatusBadge,
  PaymentStatusBadge,
} from "@/components/common/StatusBadge";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";
import { isUnder14 } from "@/utils/guardian";
import { formatDoctorName } from "@/utils/doctorName";
import { formatDateVN } from "@/utils/formatDate";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";

const MAX_CANCEL_REASON_LEN = 500;

function isBeforeAppointmentStart(
  appointmentDate?: string,
  startTime?: string,
): boolean {
  if (!appointmentDate || !startTime) return false;
  const normalizedTime =
    startTime.length === 5 ? `${startTime}:00` : startTime.slice(0, 8);
  const startAt = new Date(`${appointmentDate}T${normalizedTime}`);
  if (Number.isNaN(startAt.getTime())) return false;
  return new Date() < startAt;
}

export function StaffAppointmentsPage() {
  const toast = useToast();

  // Tra cứu nhanh theo mã đặt lịch
  const [bookingCodeQuery, setBookingCodeQuery] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState<AppointmentItem | null>(
    null,
  );
  const [lookupError, setLookupError] = useState<string | null>(null);

  const [dateFilter, setDateFilter] = useState("");
  const [doctorIdFilter, setDoctorIdFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  // Tìm phía server: GET /appointments/search?keyword= (mã đặt lịch, tên/SĐT bệnh nhân,
  // tên bác sĩ, chuyên khoa). Ô "Tra cứu theo mã đặt lịch" phía trên vẫn giữ (tra chính xác).
  const [keyword, setKeyword] = useState("");
  const debouncedKeyword = useDebouncedValue(keyword, 300);
  const [page, setPage] = useState(0);

  const [doctors, setDoctors] = useState<DoctorItem[]>([]);
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [detailAppt, setDetailAppt] = useState<AppointmentItem | null>(null);

  const [modalAction, setModalAction] = useState<{
    type: "CANCEL" | "NO_SHOW";
    appt: AppointmentItem;
  } | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelTouched, setCancelTouched] = useState(false);
  const [onBehalfOfPatient, setOnBehalfOfPatient] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    patientService
      .getDoctors()
      .then(setDoctors)
      .catch(() => {});
  }, []);

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const raw = await staffService.getAppointments({
        fromDate: dateFilter ? `${dateFilter}T00:00:00` : undefined,
        toDate: dateFilter ? `${dateFilter}T23:59:59` : undefined,
        doctorId: doctorIdFilter || undefined,
        status: statusFilter || undefined,
        keyword: debouncedKeyword.trim() || undefined,
        page,
        size: 15,
        // Lịch mới tạo lên đầu (sắp xếp phía BE, đúng trên mọi trang)
        sort: "createdAt,desc",
      });

      if (Array.isArray(raw)) {
        setAppointments(raw as AppointmentItem[]);
        setTotalPages(1);
        setTotalElements(raw.length);
      } else if (raw && typeof raw === "object" && "content" in raw) {
        const paged = raw as {
          content: AppointmentItem[];
          totalPages?: number;
          totalElements?: number;
        };
        setAppointments(paged.content || []);
        setTotalPages(paged.totalPages || 1);
        setTotalElements(paged.totalElements ?? paged.content.length);
      }
    } catch (err) {
      setErrorMsg(extractApiError(err, "Không thể tải danh sách lịch hẹn."));
    } finally {
      setLoading(false);
    }
  }, [dateFilter, doctorIdFilter, statusFilter, debouncedKeyword, page]);

  useEffect(() => {
    void fetchAppointments();
  }, [fetchAppointments]);

  const handleLookupByCode = async (e?: FormEvent) => {
    e?.preventDefault();
    const code = bookingCodeQuery.trim();
    if (!code) return;

    setLookupLoading(true);
    setLookupError(null);
    setLookupResult(null);
    try {
      const found = await staffService.getAppointmentByCode(code);
      setLookupResult(found);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 404) {
        setLookupError("Không tìm thấy lịch hẹn với mã này");
      } else {
        setLookupError(
          extractApiError(err, "Không tìm thấy lịch hẹn với mã này"),
        );
      }
    } finally {
      setLookupLoading(false);
    }
  };

  const handleClearLookup = () => {
    setBookingCodeQuery("");
    setLookupResult(null);
    setLookupError(null);
  };

  const refreshAfterMutation = async () => {
    await fetchAppointments();
    if (lookupResult?.bookingCode) {
      try {
        const refreshed = await staffService.getAppointmentByCode(
          lookupResult.bookingCode,
        );
        setLookupResult(refreshed);
      } catch {
        // Giữ nguyên nếu không tải lại được thẻ tra cứu
      }
    }
  };

  const handleConfirm = async (appt: AppointmentItem) => {
    try {
      await staffService.confirmAppointment(appt.id);
      toast.success(
        `Đã xác nhận lịch hẹn ${appt.bookingCode || `#${appt.id}`}`,
      );
      await refreshAfterMutation();
    } catch (err) {
      toast.error(extractApiError(err, "Không thể xác nhận lịch hẹn."));
    }
  };

  const trimmedCancelReason = cancelReason.trim();
  const isCancelInvalid =
    modalAction?.type === "CANCEL" &&
    (trimmedCancelReason.length === 0 ||
      trimmedCancelReason.length > MAX_CANCEL_REASON_LEN);

  const handleModalSubmit = async () => {
    if (!modalAction) return;
    if (modalAction.type === "CANCEL") {
      setCancelTouched(true);
      if (isCancelInvalid) return;
    }

    setActionLoading(true);
    try {
      if (modalAction.type === "CANCEL") {
        await staffService.cancelAppointment(
          modalAction.appt.id,
          trimmedCancelReason,
          onBehalfOfPatient,
        );
        toast.success("Đã hủy lịch hẹn.");
      } else {
        await staffService.markNoShow(modalAction.appt.id);
        toast.success("Đã đánh dấu bệnh nhân không đến.");
      }
      setModalAction(null);
      setCancelReason("");
      setCancelTouched(false);
      setOnBehalfOfPatient(true);
      await refreshAfterMutation();
    } catch (err) {
      toast.error(extractApiError(err, "Thao tác thất bại."));
    } finally {
      setActionLoading(false);
    }
  };

  const renderRowActions = (row: AppointmentItem) => {
    const st = row.status?.toUpperCase();
    const notStartedYet = isBeforeAppointmentStart(
      row.appointmentDate,
      row.startTime,
    );

    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          gap: "0.35rem",
          flexWrap: "wrap",
        }}
      >
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => setDetailAppt(row)}
        >
          <Eye size={14} /> Chi tiết
        </button>
        {st === "PENDING" && (
          <button
            type="button"
            className="btn btn-teal btn-sm"
            onClick={() => handleConfirm(row)}
          >
            <CheckCircle size={14} /> Xác nhận
          </button>
        )}
        {st === "CONFIRMED" && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={notStartedYet}
            title={notStartedYet ? "Chưa đến giờ khám" : undefined}
            onClick={() => setModalAction({ type: "NO_SHOW", appt: row })}
          >
            <UserX size={14} /> Không đến
          </button>
        )}
        {(st === "PENDING" || st === "CONFIRMED") && (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => {
              setCancelReason("");
              setCancelTouched(false);
              setOnBehalfOfPatient(true);
              setModalAction({ type: "CANCEL", appt: row });
            }}
          >
            <XCircle size={14} /> Hủy
          </button>
        )}
      </div>
    );
  };

  const renderGuardianInfo = (appt: AppointmentItem) => {
    const gName = (appt.guardianName || "").trim();
    const gRel = (appt.guardianRelationship || "").trim();
    const gPhone = (appt.guardianPhone || "").trim();
    if (!gName && !gRel && !gPhone) return null;

    if (appt.patientDateOfBirth && !isUnder14(appt.patientDateOfBirth)) {
      return null;
    }

    return (
      <div
        style={{
          marginTop: "0.85rem",
          padding: "0.85rem 1rem",
          borderRadius: "var(--radius-md)",
          border: "1px solid var(--color-border)",
          background: "var(--color-surface-subtle)",
        }}
      >
        <div style={{ fontWeight: 700, marginBottom: "0.3rem" }}>
          Người giám hộ
        </div>
        {gName && (
          <div style={{ fontSize: "0.88rem" }}>
            Họ tên: <strong>{gName}</strong>
          </div>
        )}
        {gRel && (
          <div style={{ fontSize: "0.88rem" }}>
            Quan hệ: <strong>{gRel}</strong>
          </div>
        )}
        {gPhone && (
          <div style={{ fontSize: "0.88rem" }}>
            Số điện thoại: <strong>{gPhone}</strong>
          </div>
        )}
        <div
          style={{
            marginTop: "0.4rem",
            fontSize: "0.82rem",
            color: "var(--color-text-muted)",
            fontWeight: 600,
          }}
        >
          Gọi người giám hộ để xác nhận lịch
        </div>
      </div>
    );
  };

  const columns: ColumnDef<AppointmentItem>[] = [
    {
      key: "code",
      header: "Mã / STT",
      render: (row) => (
        <div>
          <span className="mono-code">{row.bookingCode || `#${row.id}`}</span>
          {row.queueNumber != null && (
            <div style={{ fontSize: "0.78rem", fontWeight: 700, marginTop: 3 }}>
              STT: {row.queueNumber}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "patient",
      header: "Bệnh nhân",
      render: (row) => (
        <div>
          <div style={{ fontWeight: 700 }}>{row.patientName || "—"}</div>
          {row.note && (
            <div
              style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}
            >
              Ghi chú: {row.note}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "doctor",
      header: "Bác sĩ / Chuyên khoa",
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{formatDoctorName(row.doctorName)}</div>
          <div
            style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}
          >
            {row.specialtyName}
          </div>
        </div>
      ),
    },
    {
      key: "time",
      header: "Ngày & Giờ",
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{formatDateVN(row.appointmentDate)}</div>
          <div
            style={{ fontSize: "0.82rem", color: "var(--color-text-muted)" }}
          >
            {row.startTime?.slice(0, 5)} – {row.endTime?.slice(0, 5)}
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Trạng thái",
      align: "center",
      render: (row) => (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 4,
            alignItems: "center",
          }}
        >
          <AppointmentStatusBadge status={row.status} />
          <PaymentStatusBadge appointment={row} />
        </div>
      ),
    },
    {
      key: "actions",
      header: "Thao tác",
      align: "center",
      render: renderRowActions,
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Quản lý hàng chờ"
        title="Danh sách lịch hẹn"
        actions={
          <>
            <Link to="/staff/appointments/new" className="btn btn-primary">
              <CalendarPlus size={17} /> Đặt lịch hộ
            </Link>
          </>
        }
      />

      {/* Tra cứu nhanh theo mã đặt lịch */}
      <div className="ui-card" style={{ marginBottom: "1rem" }}>
        <form
          onSubmit={handleLookupByCode}
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.65rem",
            alignItems: "center",
          }}
        >
          <div style={{ position: "relative", flex: 1, minWidth: 240 }}>
            <Search
              size={16}
              style={{
                position: "absolute",
                left: 12,
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--color-text-muted)",
              }}
            />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: 36 }}
              placeholder="Tra cứu theo mã đặt lịch (VD: APT-2026...)"
              value={bookingCodeQuery}
              onChange={(e) => setBookingCodeQuery(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="btn btn-teal"
            disabled={lookupLoading || !bookingCodeQuery.trim()}
          >
            <Search size={15} />
            {lookupLoading ? "Đang tìm..." : "Tra cứu"}
          </button>

          {(lookupResult || lookupError || bookingCodeQuery) && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={handleClearLookup}
            >
              <X size={15} /> Xóa tra cứu
            </button>
          )}
        </form>

        {lookupError && (
          <div
            className="alert-banner alert-danger"
            style={{ marginTop: "0.85rem", marginBottom: 0 }}
          >
            {lookupError}
          </div>
        )}

        {lookupResult && (
          <div
            style={{
              marginTop: "0.95rem",
              padding: "1rem 1.15rem",
              borderRadius: "var(--radius-md)",
              border: "1.5px solid var(--color-primary)",
              background: "var(--color-surface-subtle)",
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "1rem",
            }}
          >
            <div>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: "0.55rem",
                  marginBottom: "0.4rem",
                }}
              >
                <span className="mono-code">
                  {lookupResult.bookingCode || `#${lookupResult.id}`}
                </span>
                {lookupResult.queueNumber != null && (
                  <span className="ui-badge ui-badge-info">
                    STT: {lookupResult.queueNumber}
                  </span>
                )}
                <AppointmentStatusBadge status={lookupResult.status} />
                <PaymentStatusBadge appointment={lookupResult} />
              </div>

              <div style={{ fontWeight: 700, fontSize: "1rem" }}>
                Bệnh nhân: {lookupResult.patientName || "—"} •{" "}
                {formatDoctorName(lookupResult.doctorName, undefined, "—")}
                {lookupResult.specialtyName
                  ? ` (${lookupResult.specialtyName})`
                  : ""}
              </div>

              <div
                style={{
                  fontSize: "0.85rem",
                  color: "var(--color-text-muted)",
                  marginTop: 3,
                }}
              >
                Ngày: <strong>{formatDateVN(lookupResult.appointmentDate)}</strong> • Khung
                giờ:{" "}
                <strong>
                  {lookupResult.startTime?.slice(0, 5)} –{" "}
                  {lookupResult.endTime?.slice(0, 5)}
                </strong>
                {lookupResult.note ? ` • Ghi chú: ${lookupResult.note}` : ""}
              </div>

              {renderGuardianInfo(lookupResult)}
            </div>

            {renderRowActions(lookupResult)}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="ui-card" style={{ marginBottom: "1.25rem" }}>
        <ListSearch
          value={keyword}
          onChange={(v) => {
            setPage(0);
            setKeyword(v);
          }}
          placeholder="Tìm theo mã đặt lịch, tên hoặc SĐT bệnh nhân, tên bác sĩ, chuyên khoa..."
          label="Tìm lịch hẹn"
          query={debouncedKeyword}
          resultCount={loading || errorMsg ? null : totalElements}
        />
        <div
          className="grid-4"
          style={{ alignItems: "end", marginTop: "0.85rem" }}
        >
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Ngày khám</label>
            <input
              type="date"
              className="form-input"
              value={dateFilter}
              onChange={(e) => {
                setPage(0);
                setDateFilter(e.target.value);
              }}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Bác sĩ</label>
            <select
              className="form-select"
              value={doctorIdFilter}
              onChange={(e) => {
                setPage(0);
                setDoctorIdFilter(e.target.value);
              }}
            >
              <option value="">Tất cả bác sĩ</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {formatDoctorName(d.fullName)}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Trạng thái</label>
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => {
                setPage(0);
                setStatusFilter(e.target.value);
              }}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="PENDING">Chờ xác nhận (PENDING)</option>
              <option value="CONFIRMED">Đã xác nhận (CONFIRMED)</option>
              <option value="COMPLETED">Hoàn thành (COMPLETED)</option>
              <option value="NO_SHOW">Không đến (NO_SHOW)</option>
              <option value="CANCELLED">Đã hủy (CANCELLED)</option>
              <option value="EXPIRED">Hết hạn (EXPIRED)</option>
            </select>
          </div>

          <button
            type="button"
            className="btn btn-outline"
            onClick={() => {
              setDateFilter("");
              setDoctorIdFilter("");
              setStatusFilter("");
              setKeyword("");
              setPage(0);
            }}
          >
            <RotateCw size={15} /> Đặt lại bộ lọc
          </button>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={appointments}
        rowKey={(r) => r.id}
        loading={loading}
        error={errorMsg}
        onRetry={fetchAppointments}
        page={page}
        totalPages={totalPages}
        totalElements={totalElements}
        onPageChange={setPage}
      />

      {detailAppt && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 28, 26, 0.55)",
            zIndex: 60,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
          }}
        >
          <div
            className="ui-card"
            style={{ width: "100%", maxWidth: 520, padding: "1.5rem" }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "0.85rem",
              }}
            >
              <h3 style={{ margin: 0 }}>
                Chi tiết lịch hẹn{" "}
                {detailAppt.bookingCode || `#${detailAppt.id}`}
              </h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setDetailAppt(null)}
                aria-label="Đóng"
              >
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.35rem",
                fontSize: "0.9rem",
              }}
            >
              <div>
                Bệnh nhân: <strong>{detailAppt.patientName || "—"}</strong>
              </div>
              <div>
                Số điện thoại: <strong>{detailAppt.patientPhone || "—"}</strong>
              </div>
              <div>
                Bác sĩ: <strong>{detailAppt.doctorName || "—"}</strong>
              </div>
              <div>
                Ngày & giờ:{" "}
                <strong>
                  {formatDateVN(detailAppt.appointmentDate)} (
                  {detailAppt.startTime?.slice(0, 5)} –{" "}
                  {detailAppt.endTime?.slice(0, 5)})
                </strong>
              </div>
              <div>
                Trạng thái:{" "}
                <AppointmentStatusBadge status={detailAppt.status} />
              </div>
              {(detailAppt.symptoms || detailAppt.note) && (
                <div>
                  Triệu chứng / Ghi chú:{" "}
                  <strong>{detailAppt.symptoms || detailAppt.note}</strong>
                </div>
              )}
            </div>

            {renderGuardianInfo(detailAppt)}

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                marginTop: "1rem",
              }}
            >
              <button
                type="button"
                className="btn btn-teal"
                onClick={() => setDetailAppt(null)}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(modalAction)}
        title={
          modalAction?.type === "CANCEL"
            ? "Xác nhận hủy lịch hẹn"
            : "Đánh dấu bệnh nhân không đến"
        }
        description={
          modalAction?.type === "CANCEL"
            ? `Hủy lịch hẹn của bệnh nhân ${modalAction?.appt.patientName || ""}?`
            : `Xác nhận bệnh nhân ${modalAction?.appt.patientName || ""} vắng mặt (NO_SHOW)?`
        }
        confirmText={
          modalAction?.type === "CANCEL" ? "Hủy lịch" : "Xác nhận NO_SHOW"
        }
        confirmDisabled={isCancelInvalid}
        loading={actionLoading}
        onConfirm={handleModalSubmit}
        onClose={() => {
          setModalAction(null);
          setCancelReason("");
          setCancelTouched(false);
          setOnBehalfOfPatient(true);
        }}
      >
        {modalAction?.type === "CANCEL" && (
          <div style={{ marginTop: "0.75rem" }}>
            <div className="form-group">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <label className="form-label">Lý do hủy *</label>
                <span
                  style={{
                    fontSize: "0.78rem",
                    color: "var(--color-text-muted)",
                  }}
                >
                  {cancelReason.length}/{MAX_CANCEL_REASON_LEN}
                </span>
              </div>
              <textarea
                required
                maxLength={MAX_CANCEL_REASON_LEN}
                className="form-textarea"
                rows={3}
                placeholder="Nhập lý do hủy lịch hẹn (bắt buộc)..."
                value={cancelReason}
                onBlur={() => setCancelTouched(true)}
                onChange={(e) => setCancelReason(e.target.value)}
              />
              {cancelTouched && trimmedCancelReason.length === 0 && (
                <div
                  style={{
                    color: "var(--color-danger)",
                    fontSize: "0.82rem",
                    marginTop: 4,
                  }}
                >
                  Vui lòng nhập lý do hủy
                </div>
              )}
              {trimmedCancelReason.length > MAX_CANCEL_REASON_LEN && (
                <div
                  style={{
                    color: "var(--color-danger)",
                    fontSize: "0.82rem",
                    marginTop: 4,
                  }}
                >
                  Lý do hủy không được vượt quá {MAX_CANCEL_REASON_LEN} ký tự
                </div>
              )}
            </div>

            <div
              style={{
                padding: "0.75rem 0.9rem",
                borderRadius: "var(--radius-sm)",
                background: "var(--color-surface-subtle)",
                border: "1px solid var(--color-border)",
              }}
            >
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  marginBottom: "0.4rem",
                }}
              >
                <input
                  type="checkbox"
                  checked={onBehalfOfPatient}
                  onChange={(e) => setOnBehalfOfPatient(e.target.checked)}
                />
                <span>Hủy theo yêu cầu của bệnh nhân</span>
              </label>
              <ul
                style={{
                  margin: 0,
                  paddingLeft: "1.2rem",
                  fontSize: "0.8rem",
                  color: "var(--color-text-muted)",
                  lineHeight: 1.5,
                }}
              >
                <li>
                  <strong>Tích:</strong> bệnh nhân yêu cầu hủy, slot được mở
                  lại, áp dụng quy định hủy trước giờ hẹn.
                </li>
                <li>
                  <strong>Bỏ tích:</strong> phòng khám chủ động hủy, slot bị
                  khóa.
                </li>
              </ul>
            </div>
          </div>
        )}
      </ConfirmModal>
    </PageContainer>
  );
}
