import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  CalendarCheck,
  CalendarPlus,
  HelpCircle,
  Stethoscope,
  Users,
} from "lucide-react";
import axiosClient from "@/api/axiosClient";
import {
  patientService,
  type AppointmentItem,
  type DoctorItem,
  type SpecialtyItem,
} from "@/api/patientService";
import { useAuth } from "@/contexts/AuthContext";
import { AppointmentCard } from "@/components/booking/AppointmentCard";
import { DoctorCard } from "@/components/booking/DoctorCard";
import { WeekAvailabilityGrid } from "@/components/booking/WeekAvailabilityGrid";
import { Card, CardBody, CardHeader } from "@/components/common/Card";
import { selectUpcomingAppointments } from "@/utils/appointmentBucket";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { formatDoctorName } from "@/utils/doctorName";
import { APP_NAME } from "@/config/brand";
import { PageContainer } from "@/components/layout/PageLayout";

function formatDoctorDisplayName(doc: DoctorItem): string {
  return formatDoctorName(doc.fullName, doc.title);
}

// Số lịch "Sắp tới" hiển thị ở trang chủ (đếm vẫn là toàn bộ nhóm Sắp tới)
const HOME_UPCOMING_LIMIT = 3;

function SectionHead({
  title,
  to,
  linkLabel = "Xem tất cả",
}: {
  title: string;
  to: string;
  linkLabel?: string;
}) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      <Link to={to} className="section-head-link">
        {linkLabel} <ArrowRight size={15} />
      </Link>
    </div>
  );
}

export function PatientDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Toàn bộ nhóm "Sắp tới" (cùng quy tắc trang "Lịch hẹn của tôi")
  const [upcoming, setUpcoming] = useState<AppointmentItem[]>([]);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [specialties, setSpecialties] = useState<SpecialtyItem[]>([]);
  const [featuredDoctors, setFeaturedDoctors] = useState<DoctorItem[]>([]);
  // Dùng cho khung "Lịch trống 7 ngày tới": toàn bộ chuyên khoa (bộ lọc) và
  // danh hiệu bác sĩ theo id (API tổng hợp có thể không trả danh hiệu)
  const [allSpecialties, setAllSpecialties] = useState<SpecialtyItem[]>([]);
  const [doctorTitles, setDoctorTitles] = useState<
    Record<number, string | undefined>
  >({});
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [confirmDoctor, setConfirmDoctor] = useState<DoctorItem | null>(null);

  const greetingName =
    user?.profileId == null
      ? user?.email || "Quý khách"
      : user?.username || user?.email || "Quý khách";

  useEffect(() => {
    let active = true;
    Promise.all([
      // Cùng tham số mặc định với trang "Lịch hẹn của tôi" (trang 0, 50 mục)
      patientService.getMyAppointments().catch(() => []),
      patientService.getSpecialties({ active: true }).catch(() => []),
      patientService.getDoctors({ active: true }).catch(() => []),
      axiosClient
        .get("/notifications/unread-count")
        .then((res) =>
          typeof res.data === "number" ? res.data : (res.data?.data ?? 0),
        )
        .catch(() => 0),
    ])
      .then(([apptRaw, specList, docList, unread]) => {
        if (!active) return;
        const now = Date.now();
        setNowMs(now);
        setUpcoming(selectUpcomingAppointments(apptRaw, now));
        setSpecialties(specList.slice(0, 6));
        setFeaturedDoctors(docList.slice(0, 6));
        setAllSpecialties(specList);
        setDoctorTitles(
          Object.fromEntries(docList.map((d) => [d.id, d.title])),
        );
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
    <PageContainer>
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
            Cổng thông tin bệnh nhân {APP_NAME}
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

      {/* Lối tắt: nhãn trùng menu bên trái / trang đích */}
      <div className="grid-4 home-section">
        <Link to="/doctors" className="ui-card ui-card-hover home-quick-card">
          <Stethoscope size={22} color="var(--color-primary)" />
          <div className="home-quick-card-title">Tìm bác sĩ & Đặt lịch</div>
          <div className="home-quick-card-sub">Chọn chuyên khoa & khung giờ</div>
        </Link>

        <Link to="/appointments" className="ui-card ui-card-hover home-quick-card">
          <CalendarCheck size={22} color="var(--color-accent)" />
          <div className="home-quick-card-title">Lịch hẹn của tôi</div>
          <div className="home-quick-card-sub">
            {loading
              ? "Đang tải…"
              : upcoming.length > 0
                ? `Sắp tới: ${upcoming.length} lịch hẹn`
                : "Chưa có lịch hẹn sắp tới"}
          </div>
        </Link>

        <Link to="/relatives" className="ui-card ui-card-hover home-quick-card">
          <Users size={22} color="var(--color-info)" />
          <div className="home-quick-card-title">Quản lý người thân</div>
          <div className="home-quick-card-sub">Đặt khám hộ cho gia đình</div>
        </Link>

        <Link to="/notifications" className="ui-card ui-card-hover home-quick-card">
          <Bell size={22} color="var(--color-warning)" />
          <div className="home-quick-card-title">Hộp thông báo</div>
          <div className="home-quick-card-sub">
            {unreadCount > 0
              ? `${unreadCount} thông báo chưa đọc`
              : "Nhắc lịch & cập nhật trạng thái"}
          </div>
        </Link>
      </div>

      {/* Lịch hẹn sắp tới: đúng nhóm "Sắp tới" của trang Lịch hẹn của tôi */}
      <section className="home-section">
        <SectionHead
          title={loading ? "Lịch hẹn sắp tới" : `Lịch hẹn sắp tới (${upcoming.length})`}
          to="/appointments"
        />

        {loading ? (
          <div className="ui-card">
            <div
              className="skeleton-line"
              style={{ width: "45%", height: 20, marginBottom: 10 }}
            />
            <div className="skeleton-line" style={{ width: "75%" }} />
          </div>
        ) : upcoming.length === 0 ? (
          <WeekAvailabilityGrid
            specialties={allSpecialties}
            doctorTitles={doctorTitles}
            renderError={(retry) => (
              // Lỗi / 400: quay về trạng thái rỗng cũ, kèm nút Thử lại
              <div className="ui-card state-box" style={{ padding: "2rem 1rem" }}>
                <CalendarCheck size={32} />
                <h4>Bạn chưa có lịch hẹn sắp tới</h4>
                <p>
                  Hãy chọn chuyên khoa hoặc bác sĩ phù hợp để đặt lịch khám ngay
                  hôm nay.
                </p>
                <div
                  style={{
                    display: "flex",
                    gap: "0.5rem",
                    flexWrap: "wrap",
                    justifyContent: "center",
                  }}
                >
                  <Link to="/doctors" className="btn btn-primary btn-sm">
                    Đặt lịch ngay
                  </Link>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={retry}
                  >
                    Thử lại
                  </button>
                </div>
              </div>
            )}
          />
        ) : (
          <>
            <div className="info-card-list">
              {upcoming.slice(0, HOME_UPCOMING_LIMIT).map((appt) => (
                <AppointmentCard key={appt.id} appt={appt} nowMs={nowMs} />
              ))}
            </div>
            {upcoming.length > HOME_UPCOMING_LIMIT && (
              <div style={{ textAlign: "center", marginTop: "0.75rem" }}>
                <Link to="/appointments" className="btn btn-outline btn-sm">
                  Xem thêm {upcoming.length - HOME_UPCOMING_LIMIT} lịch hẹn sắp tới
                </Link>
              </div>
            )}
          </>
        )}
      </section>

      {/* Chuyên khoa nổi bật: đầu thẻ xanh + mô tả 2 dòng, thẻ cao bằng nhau */}
      {specialties.length > 0 && (
        <section className="home-section">
          <SectionHead title="Chuyên khoa nổi bật" to="/specialties" />
          <div className="info-card-grid-3 info-card-grid-equal">
            {specialties.map((sp) => {
              const desc =
                sp.description ||
                "Đặt lịch khám với đội ngũ bác sĩ chuyên khoa giàu kinh nghiệm.";
              return (
                <Card
                  key={sp.id}
                  className="specialty-card"
                  onClick={() => navigate(`/doctors?specialtyId=${sp.id}`)}
                  ariaLabel={`Xem bác sĩ chuyên khoa ${sp.name}`}
                >
                  <CardHeader
                    title={sp.name}
                    leading={<Stethoscope size={17} aria-hidden="true" />}
                  />
                  <CardBody>
                    <p className="specialty-card-desc" title={desc}>
                      {desc}
                    </p>
                  </CardBody>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {/* Bác sĩ nổi bật: đúng thẻ bác sĩ của trang danh sách bác sĩ */}
      {featuredDoctors.length > 0 && (
        <section className="home-section">
          <SectionHead title="Bác sĩ nổi bật" to="/doctors/all" />
          <div className="info-card-grid-3 info-card-grid-equal">
            {featuredDoctors.map((doc) => (
              <DoctorCard
                key={doc.id}
                doctor={doc}
                displayName={formatDoctorDisplayName(doc)}
                onViewDetail={() =>
                  navigate(`/doctors/${doc.id}/detail`, {
                    state: {
                      backTo: "/app",
                      backLabel: "Quay lại trang chủ",
                    },
                  })
                }
                onBook={() => setConfirmDoctor(doc)}
              />
            ))}
          </div>
        </section>
      )}

      <ConfirmModal
        open={Boolean(confirmDoctor)}
        variant="primary"
        headerTone="primary"
        title="Xác nhận đặt lịch khám"
        description={
          confirmDoctor
            ? `Bạn muốn đặt lịch khám bệnh với ${formatDoctorDisplayName(confirmDoctor)} thuộc ${confirmDoctor.specialtyName || "Chuyên khoa"} đúng chứ?`
            : ""
        }
        cancelText="Bỏ qua"
        confirmText="Xác nhận"
        onConfirm={() => {
          if (!confirmDoctor) return;
          const targetId = confirmDoctor.id;
          setConfirmDoctor(null);
          navigate(`/doctors/${targetId}`, {
            state: {
              backTo: "/app",
              backLabel: "Quay lại trang chủ",
            },
          });
        }}
        onClose={() => setConfirmDoctor(null)}
      />
    </PageContainer>
  );
}
