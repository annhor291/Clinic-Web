import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  Clock,
  Stethoscope,
  Users,
} from "lucide-react";
import { doctorPortalService } from "@/api/doctorPortalService";
import type { AppointmentItem, DoctorItem } from "@/api/patientService";
import type { DoctorScheduleItem } from "@/api/staffService";
import { useAuth } from "@/contexts/AuthContext";
import { AppointmentStatusBadge } from "@/components/common/StatusBadge";
import { formatDoctorName } from "@/utils/doctorName";
import { formatDateVN } from "@/utils/formatDate";
import { PageContainer } from "@/components/layout/PageLayout";

function getTodayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
}

export function DoctorDashboardPage() {
  const { user } = useAuth();
  const today = getTodayISO();

  const [doctorProfile, setDoctorProfile] = useState<DoctorItem | null>(null);
  const [todayAppts, setTodayAppts] = useState<AppointmentItem[]>([]);
  const [schedules, setSchedules] = useState<DoctorScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      doctorPortalService.getMyDoctorProfile().catch(() => null),
      doctorPortalService
        .getMyAppointments({ date: today, size: 100 })
        .catch(() => []),
      doctorPortalService
        .getMySchedules({ doctorId: user?.profileId ?? undefined })
        .catch(() => []),
    ])
      .then(([doc, apptList, schedList]) => {
        if (!active) return;
        setDoctorProfile(doc);
        setTodayAppts(Array.isArray(apptList) ? apptList : []);
        setSchedules(schedList.slice(0, 7));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [today, user?.profileId]);

  const waitingCount = todayAppts.filter((a) =>
    ["CONFIRMED", "PENDING"].includes(a.status?.toUpperCase()),
  ).length;

  const completedCount = todayAppts.filter(
    (a) => a.status?.toUpperCase() === "COMPLETED",
  ).length;

  return (
    <PageContainer>
      {/* Banner */}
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
          justifyContent: "space-between",
          alignItems: "center",
          gap: "1rem",
        }}
      >
        <div>
          <div style={{ fontSize: "0.82rem", opacity: 0.85, marginBottom: 4 }}>
            Bàn làm việc Bác sĩ • Ngày {today}
          </div>
          <h1
            style={{
              color: "#fff",
              fontSize: "1.55rem",
              marginBottom: "0.25rem",
            }}
          >
            Xin chào, {formatDoctorName(doctorProfile?.fullName || user?.username)}
          </h1>
          <p style={{ color: "rgba(255,255,255,0.88)", margin: 0 }}>
            {doctorProfile?.specialtyName
              ? `Chuyên khoa: ${doctorProfile.specialtyName}`
              : "Theo dõi danh sách bệnh nhân khám hôm nay và quản lý lịch trực tuần"}
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
          <Link to="/doctor/appointments" className="btn btn-primary">
            <Stethoscope size={17} /> Vào phòng khám hôm nay
          </Link>
          <Link
            to="/doctor/registrations"
            className="btn"
            style={{
              background: "rgba(255,255,255,0.16)",
              color: "#fff",
              border: "1px solid rgba(255,255,255,0.3)",
            }}
          >
            <CalendarClock size={17} /> Đăng ký ca tuần
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid-3" style={{ marginBottom: "1.75rem" }}>
        <div className="ui-card">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 8,
            }}
          >
            <span
              style={{
                fontSize: "0.85rem",
                fontWeight: 600,
                color: "var(--color-text-muted)",
              }}
            >
              Tổng lượt khám hôm nay
            </span>
            <CalendarCheck size={20} color="var(--color-primary)" />
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 800 }}>
            {loading ? "..." : todayAppts.length}
          </div>
        </div>

        <div className="ui-card">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 8,
            }}
          >
            <span
              style={{
                fontSize: "0.85rem",
                fontWeight: 600,
                color: "var(--color-text-muted)",
              }}
            >
              Lượt đang chờ khám
            </span>
            <Clock size={20} color="var(--color-warning)" />
          </div>
          <div
            style={{
              fontSize: "1.8rem",
              fontWeight: 800,
              color: "var(--color-warning)",
            }}
          >
            {loading ? "..." : waitingCount}
          </div>
        </div>

        <div className="ui-card">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 8,
            }}
          >
            <span
              style={{
                fontSize: "0.85rem",
                fontWeight: 600,
                color: "var(--color-text-muted)",
              }}
            >
              Đã hoàn thành
            </span>
            <Users size={20} color="var(--color-info)" />
          </div>
          <div
            style={{
              fontSize: "1.8rem",
              fontWeight: 800,
              color: "var(--color-primary-dark)",
            }}
          >
            {loading ? "..." : completedCount}
          </div>
        </div>
      </div>

      {/* Two Column: Today Queue + Weekly Schedule */}
      <div className="grid-2">
        <div className="ui-card">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "1rem",
            }}
          >
            <h3 style={{ margin: 0, fontSize: "1.08rem" }}>
              Danh sách bệnh nhân hôm nay
            </h3>
            <Link
              to="/doctor/appointments"
              style={{
                fontSize: "0.85rem",
                fontWeight: 600,
                color: "var(--color-primary)",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              Xử lý khám <ArrowRight size={14} />
            </Link>
          </div>

          {loading ? (
            <div className="skeleton-line" style={{ height: 100 }} />
          ) : todayAppts.length === 0 ? (
            <p style={{ margin: 0 }}>Hôm nay chưa có lịch hẹn bệnh nhân nào.</p>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.65rem",
              }}
            >
              {todayAppts.slice(0, 6).map((a) => (
                <div
                  key={a.id}
                  style={{
                    padding: "0.75rem",
                    borderRadius: "var(--radius-sm)",
                    border: "1px solid var(--color-border)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>
                      {a.queueNumber != null ? `#${a.queueNumber} — ` : ""}
                      {a.patientName || "Bệnh nhân"}
                    </div>
                    <div
                      style={{
                        fontSize: "0.82rem",
                        color: "var(--color-text-muted)",
                      }}
                    >
                      {a.startTime?.slice(0, 5)} – {a.endTime?.slice(0, 5)}
                      {a.patientPhone ? ` • SĐT: ${a.patientPhone}` : ""}
                    </div>
                  </div>
                  <AppointmentStatusBadge status={a.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="ui-card">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "1rem",
            }}
          >
            <h3 style={{ margin: 0, fontSize: "1.08rem" }}>
              Lịch làm việc đã duyệt
            </h3>
            <Link
              to="/doctor/schedule"
              style={{
                fontSize: "0.85rem",
                fontWeight: 600,
                color: "var(--color-primary)",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              Xem chi tiết <ArrowRight size={14} />
            </Link>
          </div>

          {loading ? (
            <div className="skeleton-line" style={{ height: 100 }} />
          ) : schedules.length === 0 ? (
            <div className="state-box" style={{ padding: "1.5rem 0.5rem" }}>
              <CalendarDays size={28} />
              <p style={{ margin: 0 }}>
                Chưa có lịch làm việc được duyệt trong tuần.
              </p>
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.65rem",
              }}
            >
              {schedules.map((s) => (
                <div
                  key={s.id}
                  style={{
                    padding: "0.75rem",
                    borderRadius: "var(--radius-sm)",
                    background: "var(--color-surface-subtle)",
                    border: "1px solid var(--color-border)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span style={{ fontWeight: 700 }}>{formatDateVN(s.workDate)}</span>
                  <span className="ui-badge ui-badge-teal">
                    {s.startTime?.slice(0, 5)} – {s.endTime?.slice(0, 5)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
