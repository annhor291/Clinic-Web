import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  CalendarCheck,
  CalendarPlus,
  Clock,
  HelpCircle,
  Hash,
  Stethoscope,
  User,
  Users,
} from "lucide-react";
import axiosClient from "@/api/axiosClient";
import {
  patientService,
  type AppointmentItem,
  type SpecialtyItem,
} from "@/api/patientService";
import { useAuth } from "@/contexts/AuthContext";
import {
  AppointmentStatusBadge,
  PaymentStatusBadge,
} from "@/components/common/StatusBadge";

export function PatientDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [upcoming, setUpcoming] = useState<AppointmentItem[]>([]);
  const [specialties, setSpecialties] = useState<SpecialtyItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const greetingName =
    user?.profileId == null
      ? user?.email || "Quý khách"
      : user?.username || user?.email || "Quý khách";

  useEffect(() => {
    let active = true;
    Promise.all([
      patientService.getMyAppointments({ size: 20 }).catch(() => []),
      patientService.getSpecialties().catch(() => []),
      axiosClient
        .get("/notifications/unread-count")
        .then((res) =>
          typeof res.data === "number" ? res.data : (res.data?.data ?? 0),
        )
        .catch(() => 0),
    ])
      .then(([apptRaw, specList, unread]) => {
        if (!active) return;
        const list: AppointmentItem[] = Array.isArray(apptRaw)
          ? apptRaw
          : Array.isArray((apptRaw as { content?: AppointmentItem[] })?.content)
            ? (apptRaw as { content: AppointmentItem[] }).content
            : [];

        const activeAppts = list.filter((a) =>
          ["PENDING", "CONFIRMED"].includes(a.status?.toUpperCase()),
        );
        setUpcoming(activeAppts.slice(0, 3));
        setSpecialties(specList.slice(0, 6));
        setUnreadCount(Number(unread) || 0);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="page-container">
      {/* Greeting Banner */}
      <div
        className="ui-card"
        style={{
          background:
            "linear-gradient(135deg, var(--color-primary-dark) 0%, var(--color-primary) 100%)",
          color: "#fff",
          marginBottom: "1.5rem",
          padding: "1.75rem 2rem",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1.25rem",
        }}
      >
        <div>
          <div style={{ fontSize: "0.82rem", opacity: 0.85, marginBottom: 4 }}>
            Cổng thông tin bệnh nhân ClinicCare
          </div>
          <h1
            style={{
              color: "#fff",
              fontSize: "1.6rem",
              marginBottom: "0.35rem",
            }}
          >
            Xin chào, {greetingName}!
          </h1>
          <p
            style={{
              color: "rgba(255,255,255,0.88)",
              margin: 0,
              maxWidth: 520,
            }}
          >
            Đặt lịch khám trực tuyến nhanh chóng, theo dõi số thứ tự theo thời
            gian thực và quản lý hồ sơ sức khoẻ gia đình.
          </p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
          <Link
            to="/triage"
            className="btn"
            style={{
              background: "rgba(255,255,255,0.18)",
              color: "#fff",
              border: "1px solid rgba(255,255,255,0.35)",
              padding: "0.8rem 1.25rem",
              fontSize: "0.95rem",
            }}
          >
            <HelpCircle size={18} /> Chưa biết khám khoa nào?
          </Link>

          <Link
            to="/doctors"
            className="btn btn-primary"
            style={{ padding: "0.8rem 1.45rem", fontSize: "0.95rem" }}
          >
            <CalendarPlus size={18} /> Đặt lịch khám ngay
          </Link>
        </div>
      </div>

      {/* Quick Action Cards */}
      <div className="grid-4" style={{ marginBottom: "1.75rem" }}>
        <Link
          to="/doctors"
          className="ui-card ui-card-hover"
          style={{ textDecoration: "none", color: "inherit" }}
        >
          <Stethoscope
            size={22}
            color="var(--color-primary)"
            style={{ marginBottom: 8 }}
          />
          <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>Tìm bác sĩ</div>
          <div style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>
            Chọn chuyên khoa & khung giờ
          </div>
        </Link>

        <Link
          to="/appointments"
          className="ui-card ui-card-hover"
          style={{ textDecoration: "none", color: "inherit" }}
        >
          <CalendarCheck
            size={22}
            color="var(--color-accent)"
            style={{ marginBottom: 8 }}
          />
          <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>
            Lịch hẹn ({upcoming.length} sắp tới)
          </div>
          <div style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>
            Xem phiếu khám & số thứ tự
          </div>
        </Link>

        <Link
          to="/relatives"
          className="ui-card ui-card-hover"
          style={{ textDecoration: "none", color: "inherit" }}
        >
          <Users
            size={22}
            color="var(--color-info)"
            style={{ marginBottom: 8 }}
          />
          <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>
            Hồ sơ người thân
          </div>
          <div style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>
            Đặt khám hộ cho gia đình
          </div>
        </Link>

        <Link
          to="/notifications"
          className="ui-card ui-card-hover"
          style={{ textDecoration: "none", color: "inherit" }}
        >
          <Bell
            size={22}
            color="var(--color-warning)"
            style={{ marginBottom: 8 }}
          />
          <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>
            Thông báo {unreadCount > 0 ? `(${unreadCount} mới)` : ""}
          </div>
          <div style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>
            Nhắc lịch & cập nhật trạng thái
          </div>
        </Link>
      </div>

      {/* Upcoming Appointments */}
      <div style={{ marginBottom: "2rem" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "0.85rem",
          }}
        >
          <h2 style={{ fontSize: "1.2rem", margin: 0 }}>Lịch hẹn sắp tới</h2>
          <Link
            to="/appointments"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              fontSize: "0.88rem",
              fontWeight: 600,
              color: "var(--color-primary)",
              textDecoration: "none",
            }}
          >
            Xem tất cả <ArrowRight size={15} />
          </Link>
        </div>

        {loading ? (
          <div className="ui-card">
            <div
              className="skeleton-line"
              style={{ width: "45%", height: 20, marginBottom: 10 }}
            />
            <div className="skeleton-line" style={{ width: "75%" }} />
          </div>
        ) : upcoming.length === 0 ? (
          <div className="ui-card state-box" style={{ padding: "2rem 1rem" }}>
            <CalendarCheck size={32} />
            <h4>Bạn chưa có lịch hẹn sắp tới</h4>
            <p>
              Hãy chọn chuyên khoa hoặc bác sĩ phù hợp để đặt lịch khám ngay hôm
              nay.
            </p>
            <Link to="/doctors" className="btn btn-teal btn-sm">
              Đặt lịch ngay
            </Link>
          </div>
        ) : (
          <div
            style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}
          >
            {upcoming.map((appt) => (
              <div
                key={appt.id}
                className="ui-card ui-card-hover"
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "1rem",
                  cursor: "pointer",
                }}
                onClick={() => navigate(`/appointments/${appt.id}`)}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      gap: "0.5rem",
                      marginBottom: 6,
                    }}
                  >
                    <span className="mono-code">
                      {appt.bookingCode || `#${appt.id}`}
                    </span>
                    <AppointmentStatusBadge status={appt.status} />
                    {appt.paymentStatus && (
                      <PaymentStatusBadge status={appt.paymentStatus} />
                    )}
                    {appt.queueNumber != null && (
                      <span className="ui-badge ui-badge-info">
                        <Hash size={12} /> STT: {appt.queueNumber}
                      </span>
                    )}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: "1rem" }}>
                    BS. {appt.doctorName}{" "}
                    {appt.specialtyName ? `• ${appt.specialtyName}` : ""}
                  </div>
                  <div
                    style={{
                      fontSize: "0.85rem",
                      color: "var(--color-text-muted)",
                      marginTop: 4,
                      display: "flex",
                      gap: "1rem",
                    }}
                  >
                    <span>Ngày: {appt.appointmentDate}</span>
                    <span>
                      <Clock size={13} style={{ verticalAlign: "-2px" }} />{" "}
                      {appt.startTime?.slice(0, 5)} –{" "}
                      {appt.endTime?.slice(0, 5)}
                    </span>
                    {appt.patientName && (
                      <span>
                        <User size={13} style={{ verticalAlign: "-2px" }} />{" "}
                        {appt.patientName}
                      </span>
                    )}
                  </div>
                </div>

                <span className="btn btn-secondary btn-sm">Xem phiếu khám</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Specialties Quick Browse */}
      {specialties.length > 0 && (
        <div>
          <h2 style={{ fontSize: "1.2rem", marginBottom: "0.85rem" }}>
            Chuyên khoa nổi bật
          </h2>
          <div className="grid-3">
            {specialties.map((sp) => (
              <div
                key={sp.id}
                className="ui-card ui-card-hover"
                style={{ cursor: "pointer" }}
                onClick={() => navigate(`/doctors?specialtyId=${sp.id}`)}
              >
                <div
                  style={{ fontWeight: 700, fontSize: "1rem", marginBottom: 4 }}
                >
                  {sp.name}
                </div>
                <p style={{ margin: 0, fontSize: "0.84rem" }}>
                  {sp.description ||
                    "Đặt lịch khám với đội ngũ bác sĩ chuyên khoa giàu kinh nghiệm."}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
