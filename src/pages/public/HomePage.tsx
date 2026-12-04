import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  CalendarCheck,
  Clock,
  HeartPulse,
  HelpCircle,
  MapPin,
  Navigation,
  Phone,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import axiosClient from "@/api/axiosClient";
import { useAuth } from "@/contexts/AuthContext";
import { getHomeRouteByRole } from "@/utils/apiError";
import { APP_NAME, APP_NAME_ACCENT, APP_NAME_LEAD } from "@/config/brand";
import { DemoNoticeModal } from "@/components/common/DemoNoticeModal";

interface ClinicInfo {
  name?: string;
  tagline?: string;
  description?: string;
  address?: string;
  phone?: string;
  email?: string;
  // Giờ làm việc lấy từ BE (GET /clinic -> openingHours); không có giá trị dự phòng
  openingHours?: string;
  latitude?: number;
  longitude?: number;
  mapEmbedUrl?: string;
}

const DEFAULT_CLINIC: ClinicInfo = {
  name: "Phòng Khám Đa Khoa NUNU-Clinic",
  tagline: "Chăm sóc tận tâm — Đặt lịch chủ động, không cần chờ đợi",
  description:
    "Hệ thống phòng khám đa khoa tiêu chuẩn với đội ngũ bác sĩ chuyên khoa giàu kinh nghiệm, quy trình đặt lịch trực tuyến thông minh và thanh toán minh bạch.",
  address: "120 Nguyễn Văn Nghi, Phường 7, Quận Gò Vấp, TP. Hồ Chí Minh",
  phone: "1900 6868",
};

function fixUtf8Mojibake(str?: string): string | undefined {
  if (!str) return str;
  if (!/[ÃÄá»]/.test(str)) return str;
  try {
    const bytes = new Uint8Array([...str].map((ch) => ch.charCodeAt(0) & 0xff));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return str;
  }
}

export function HomePage() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [clinic, setClinic] = useState<ClinicInfo>(DEFAULT_CLINIC);

  useEffect(() => {
    let active = true;
    axiosClient
      .get("/clinic")
      .then((res) => {
        if (!active) return;
        const payload = res.data?.data ?? res.data;
        if (payload && typeof payload === "object") {
          setClinic((prev) => ({
            ...prev,
            ...payload,
            name: fixUtf8Mojibake(payload.name) ?? prev.name,
            address: fixUtf8Mojibake(payload.address) ?? prev.address,
            description:
              fixUtf8Mojibake(payload.description) ?? prev.description,
            openingHours: fixUtf8Mojibake(payload.openingHours),
          }));
        }
      })
      .catch(() => {
        // Dùng thông tin mặc định nếu endpoint chưa sẵn sàng
      });
    return () => {
      active = false;
    };
  }, []);

  const handleBookNow = () => {
    if (token && user) {
      navigate(
        user.role === "PATIENT" ? "/doctors" : getHomeRouteByRole(user.role),
      );
    } else {
      navigate("/login", { state: { redirectTo: "/doctors" } });
    }
  };

  const directionsUrl =
    clinic.latitude && clinic.longitude
      ? `https://www.google.com/maps/dir/?api=1&destination=${clinic.latitude},${clinic.longitude}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          clinic.address || DEFAULT_CLINIC.address!,
        )}`;

  const mapQuery =
    clinic.latitude && clinic.longitude
      ? `${clinic.latitude},${clinic.longitude}`
      : clinic.address || DEFAULT_CLINIC.address!;

  const mapSrc = `https://maps.google.com/maps?q=${encodeURIComponent(
    mapQuery,
  )}&t=&z=16&ie=UTF8&iwloc=&output=embed`;

  return (
    <div style={{ minHeight: "100vh", background: "var(--color-bg)" }}>
      {/* Public Navbar */}
      <header
        style={{
          background: "rgba(255,255,255,0.92)",
          backdropFilter: "blur(10px)",
          borderBottom: "1px solid var(--color-border)",
          position: "sticky",
          top: 0,
          zIndex: 30,
        }}
      >
        <div className="public-nav-inner">
          <Link to="/" className="public-nav-brand" aria-label="NUNU-Clinic — trang chủ">
            <span className="brand-icon">
              <Activity size={20} />
            </span>
            <span className="brand-name">
              {APP_NAME_LEAD}<span>{APP_NAME_ACCENT}</span>
            </span>
          </Link>

          <div className="public-nav-actions">
            {token && user ? (
              <button
                type="button"
                className="btn btn-teal"
                onClick={() => navigate(getHomeRouteByRole(user.role))}
              >
                Vào hệ thống <ArrowRight size={16} />
              </button>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost">
                  Đăng nhập
                </Link>
                <Link to="/register" className="btn btn-secondary">
                  Đăng ký
                </Link>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleBookNow}
                >
                  Đặt lịch khám
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section
        style={{
          background:
            "linear-gradient(135deg, #12564e 0%, var(--color-primary) 60%, #34a698 100%)",
          color: "#fff",
          padding: "4.5rem 1.5rem",
        }}
      >
        <div
          style={{
            maxWidth: 1180,
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
            gap: "2.5rem",
            alignItems: "center",
          }}
        >
          <div>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.4rem",
                background: "rgba(255,255,255,0.16)",
                padding: "0.35rem 0.85rem",
                borderRadius: 999,
                fontSize: "0.82rem",
                fontWeight: 600,
                marginBottom: "1rem",
              }}
            >
              <HeartPulse size={15} /> Hệ thống đặt lịch khám trực tuyến 24/7
            </span>
            <h1
              style={{
                color: "#fff",
                fontSize: "clamp(1.9rem, 3.5vw, 2.75rem)",
                lineHeight: 1.2,
                marginBottom: "1rem",
              }}
            >
              {clinic.name}
            </h1>
            <p
              style={{
                color: "rgba(255,255,255,0.9)",
                fontSize: "1.05rem",
                marginBottom: "1.75rem",
              }}
            >
              {clinic.description}
            </p>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "0.85rem",
                alignItems: "center",
              }}
            >
              <button
                type="button"
                className="btn btn-primary"
                style={{ padding: "0.85rem 1.6rem", fontSize: "1rem" }}
                onClick={handleBookNow}
              >
                <CalendarCheck size={18} /> Đặt lịch khám ngay
              </button>

              <Link
                to="/triage"
                className="btn"
                style={{
                  background: "#ffffff",
                  color: "var(--color-primary-dark)",
                  padding: "0.85rem 1.45rem",
                  fontSize: "0.98rem",
                  fontWeight: 700,
                  boxShadow: "0 4px 12px rgba(0,0,0,0.12)",
                }}
              >
                <HelpCircle size={18} /> Chưa biết khám khoa nào?
              </Link>
            </div>
          </div>

          {/* Info Card */}
          <div
            style={{
              background: "var(--color-surface)",
              color: "var(--color-text)",
              borderRadius: "var(--radius-lg)",
              padding: "1.75rem",
              boxShadow: "0 20px 40px rgba(0,0,0,0.18)",
            }}
          >
            <h3 style={{ marginBottom: "1rem", fontSize: "1.15rem" }}>
              Thông tin hoạt động
            </h3>
            <div
              style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
            >
              <div style={{ display: "flex", gap: "0.75rem" }}>
                <MapPin
                  size={20}
                  color="var(--color-primary)"
                  style={{ flexShrink: 0, marginTop: 2 }}
                />
                <div>
                  <div style={{ fontWeight: 700, fontSize: "0.88rem" }}>
                    Địa chỉ phòng khám
                  </div>
                  <div
                    style={{
                      color: "var(--color-text-muted)",
                      fontSize: "0.9rem",
                    }}
                  >
                    {clinic.address}
                  </div>
                </div>
              </div>

              {clinic.openingHours && (
                <div style={{ display: "flex", gap: "0.75rem" }}>
                  <Clock
                    size={20}
                    color="var(--color-primary)"
                    style={{ flexShrink: 0, marginTop: 2 }}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.88rem" }}>
                      Giờ làm việc
                    </div>
                    <div
                      style={{
                        color: "var(--color-text-muted)",
                        fontSize: "0.9rem",
                      }}
                    >
                      {clinic.openingHours}
                    </div>
                  </div>
                </div>
              )}

              <div style={{ display: "flex", gap: "0.75rem" }}>
                <Phone
                  size={20}
                  color="var(--color-primary)"
                  style={{ flexShrink: 0, marginTop: 2 }}
                />
                <div>
                  <div style={{ fontWeight: 700, fontSize: "0.88rem" }}>
                    Tổng đài hỗ trợ
                  </div>
                  <div
                    style={{
                      color: "var(--color-text-muted)",
                      fontSize: "0.9rem",
                    }}
                  >
                    {clinic.phone && <div>{clinic.phone}</div>}
                    {clinic.email && (
                      <div style={{ overflowWrap: "anywhere" }}>
                        {clinic.email}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Highlights + Map */}
      <section
        style={{ maxWidth: 1180, margin: "0 auto", padding: "3.5rem 1.5rem" }}
      >
        <div className="grid-3" style={{ marginBottom: "3rem" }}>
          <div className="ui-card">
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 10,
                background: "var(--color-primary-light)",
                color: "var(--color-primary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "0.85rem",
              }}
            >
              <Stethoscope size={22} />
            </div>
            <h3>Đội ngũ chuyên khoa</h3>
            <p style={{ margin: 0 }}>
              Tra cứu bác sĩ theo từng chuyên khoa, xem lịch làm việc thực tế và
              chọn khung giờ phù hợp.
            </p>
          </div>

          <div className="ui-card">
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 10,
                background: "var(--color-warning-light)",
                color: "var(--color-warning)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "0.85rem",
              }}
            >
              <CalendarCheck size={22} />
            </div>
            <h3>Cấp số thứ tự tự động</h3>
            <p style={{ margin: 0 }}>
              Nhận ngay mã đặt lịch, số thứ tự và giờ khám dự kiến trên phiếu
              khám điện tử, theo dõi trạng thái duyệt lịch trực tuyến.
            </p>
          </div>

          <div className="ui-card">
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 10,
                background: "var(--color-info-light)",
                color: "var(--color-info)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "0.85rem",
              }}
            >
              <ShieldCheck size={22} />
            </div>
            <h3>Đặt lịch cho người thân</h3>
            <p style={{ margin: 0 }}>
              Quản lý hồ sơ sức khoẻ cá nhân và đặt khám hộ cho gia đình chỉ
              trên một tài khoản duy nhất.
            </p>
          </div>
        </div>

        {/* Map Card */}
        <div className="ui-card" style={{ padding: "1.5rem" }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "1rem",
              marginBottom: "1rem",
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: "1.25rem" }}>
                Vị trí phòng khám
              </h2>
              <p style={{ margin: "0.2rem 0 0" }}>{clinic.address}</p>
            </div>
            <a
              href={directionsUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-teal"
            >
              <Navigation size={16} /> Mở chỉ đường Google Maps
            </a>
          </div>
          <div
            style={{
              borderRadius: "var(--radius-md)",
              overflow: "hidden",
              border: "1px solid var(--color-border)",
              height: 320,
            }}
          >
            <iframe
              title="Bản đồ phòng khám"
              src={mapSrc}
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
            />
          </div>
        </div>
      </section>

      <footer className="public-footer">
        <div className="public-footer-inner">
          <div className="public-footer-copy">
            <span>
              © {new Date().getFullYear()} {APP_NAME}. Sản phẩm demo đồ án tốt nghiệp.
            </span>
            <span>Design by AnNHD</span>
          </div>
          <nav className="public-footer-links" aria-label="Chính sách">
            <a href="/privacy.html">Chính sách bảo mật</a>
            <a href="/terms.html">Điều khoản sử dụng</a>
          </nav>
        </div>
      </footer>

      <DemoNoticeModal />
    </div>
  );
}
