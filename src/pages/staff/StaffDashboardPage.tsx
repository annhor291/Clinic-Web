import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarCheck,
  CalendarClock,
  CalendarPlus,
  ClipboardCheck,
  Clock,
  FileText,
  Users,
} from "lucide-react";
import { staffService } from "@/api/staffService";
import { useAuth } from "@/contexts/AuthContext";
import type { AppointmentItem } from "@/api/patientService";
import {
  AppointmentStatusBadge,
  PaymentStatusBadge,
} from "@/components/common/StatusBadge";
import { formatDoctorName } from "@/utils/doctorName";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";

function getTodayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
}

export function StaffDashboardPage() {
  const today = getTodayISO();
  // Duyệt đăng ký ca / đơn nghỉ chỉ dành cho ADMIN: lễ tân không gọi API và không thấy 2 thẻ này
  const { user } = useAuth();
  const isAdmin = user?.role?.toUpperCase() === "ADMIN";
  const [todayAppts, setTodayAppts] = useState<AppointmentItem[]>([]);
  const [pendingRegCount, setPendingRegCount] = useState(0);
  const [pendingLeaveCount, setPendingLeaveCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      staffService.getAppointments({ date: today, size: 50 }).catch(() => []),
      isAdmin
        ? staffService.getPendingRegistrations().catch(() => [])
        : Promise.resolve([]),
      isAdmin
        ? staffService.getPendingLeaveRequests().catch(() => [])
        : Promise.resolve([]),
    ])
      .then(([apptRaw, regs, leaves]) => {
        if (!active) return;
        const list: AppointmentItem[] = Array.isArray(apptRaw)
          ? apptRaw
          : Array.isArray((apptRaw as { content?: AppointmentItem[] })?.content)
            ? (apptRaw as { content: AppointmentItem[] }).content
            : [];
        setTodayAppts(list);
        setPendingRegCount(regs.length);
        setPendingLeaveCount(leaves.length);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [today, isAdmin]);

  const pendingConfirmCount = todayAppts.filter(
    (a) => a.status?.toUpperCase() === "PENDING",
  ).length;

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Quầy tiếp đón & Điều phối"
        title={`Bảng điều khiển hôm nay (${today})`}
        description={
          isAdmin
            ? "Tổng hợp hàng chờ khám trong ngày và các yêu cầu lịch làm việc cần xử lý"
            : "Tổng hợp hàng chờ khám trong ngày"
        }
        actions={
          <>
            <Link to="/staff/appointments/new" className="btn btn-primary">
              <CalendarPlus size={17} /> Đặt lịch hộ tại quầy
            </Link>
          </>
        }
      />

      {/* KPI Cards */}
      <div
        className={isAdmin ? "grid-4" : "grid-2"}
        style={{ marginBottom: "1.75rem" }}
      >
        <Link
          to="/staff/appointments"
          className="ui-card ui-card-hover"
          style={{ textDecoration: "none", color: "inherit" }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 8,
            }}
          >
            <span
              style={{
                fontSize: "0.84rem",
                color: "var(--color-text-muted)",
                fontWeight: 600,
              }}
            >
              Lịch hẹn hôm nay
            </span>
            <CalendarCheck size={20} color="var(--color-primary)" />
          </div>
          <div style={{ fontSize: "1.75rem", fontWeight: 800 }}>
            {loading ? "..." : todayAppts.length}
          </div>
        </Link>

        <Link
          to="/staff/appointments"
          className="ui-card ui-card-hover"
          style={{ textDecoration: "none", color: "inherit" }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 8,
            }}
          >
            <span
              style={{
                fontSize: "0.84rem",
                color: "var(--color-text-muted)",
                fontWeight: 600,
              }}
            >
              Chờ xác nhận
            </span>
            <Clock size={20} color="var(--color-warning)" />
          </div>
          <div
            style={{
              fontSize: "1.75rem",
              fontWeight: 800,
              color: "var(--color-warning)",
            }}
          >
            {loading ? "..." : pendingConfirmCount}
          </div>
        </Link>

        {isAdmin && (
        <>
        <Link
          to="/staff/registrations"
          className="ui-card ui-card-hover"
          style={{ textDecoration: "none", color: "inherit" }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 8,
            }}
          >
            <span
              style={{
                fontSize: "0.84rem",
                color: "var(--color-text-muted)",
                fontWeight: 600,
              }}
            >
              Đăng ký ca chờ duyệt
            </span>
            <ClipboardCheck size={20} color="var(--color-info)" />
          </div>
          <div
            style={{
              fontSize: "1.75rem",
              fontWeight: 800,
              color: "var(--color-info)",
            }}
          >
            {loading ? "..." : pendingRegCount}
          </div>
        </Link>

        <Link
          to="/staff/leave-requests"
          className="ui-card ui-card-hover"
          style={{ textDecoration: "none", color: "inherit" }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 8,
            }}
          >
            <span
              style={{
                fontSize: "0.84rem",
                color: "var(--color-text-muted)",
                fontWeight: 600,
              }}
            >
              Đơn xin nghỉ chờ duyệt
            </span>
            <FileText size={20} color="var(--color-danger)" />
          </div>
          <div
            style={{
              fontSize: "1.75rem",
              fontWeight: 800,
              color: "var(--color-danger)",
            }}
          >
            {loading ? "..." : pendingLeaveCount}
          </div>
        </Link>
        </>
        )}
      </div>

      {/* Quick Links + Today Queue */}
      <div className="ui-card">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.75rem",
            marginBottom: "1rem",
          }}
        >
          <h3 style={{ margin: 0, fontSize: "1.1rem" }}>
            Danh sách lịch hẹn trong ngày
          </h3>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <Link to="/staff/patients" className="btn btn-outline btn-sm">
              <Users size={15} /> Hồ sơ bệnh nhân
            </Link>
            <Link to="/staff/appointments" className="btn btn-secondary btn-sm">
              <CalendarClock size={15} /> Quản lý toàn bộ lịch hẹn
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="skeleton-line" style={{ height: 110 }} />
        ) : todayAppts.length === 0 ? (
          <div className="state-box" style={{ padding: "2rem 1rem" }}>
            <h4>Chưa có lịch hẹn nào trong ngày hôm nay</h4>
            <p>Các lượt đặt khám mới trong ngày sẽ xuất hiện tại đây.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Mã / STT</th>
                  <th>Bệnh nhân</th>
                  <th>Bác sĩ</th>
                  <th>Khung giờ</th>
                  <th className="col-center">Trạng thái</th>
                  <th className="col-center">Thanh toán</th>
                </tr>
              </thead>
              <tbody>
                {todayAppts.slice(0, 10).map((appt) => (
                  <tr key={appt.id}>
                    <td>
                      <span className="mono-code">
                        {appt.bookingCode || `#${appt.id}`}
                      </span>
                      {appt.queueNumber != null && (
                        <span style={{ marginLeft: 6, fontWeight: 700 }}>
                          (STT {appt.queueNumber})
                        </span>
                      )}
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      {appt.patientName || "—"}
                    </td>
                    <td>{formatDoctorName(appt.doctorName)}</td>
                    <td>
                      {appt.startTime?.slice(0, 5)} –{" "}
                      {appt.endTime?.slice(0, 5)}
                    </td>
                    <td className="col-center">
                      <AppointmentStatusBadge status={appt.status} />
                    </td>
                    <td className="col-center">
                      <PaymentStatusBadge appointment={appt} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PageContainer>
  );
}
