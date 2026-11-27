import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Calendar,
  CalendarPlus,
  Clock,
  Eye,
  FileHeart,
  Hash,
  Stethoscope,
  User,
  Users,
} from "lucide-react";
import {
  patientService,
  type AppointmentItem,
  type PatientProfile,
} from "@/api/patientService";
import {
  AppointmentStatusBadge,
  PaymentStatusBadge,
} from "@/components/common/StatusBadge";
import { extractApiError } from "@/utils/apiError";

const STATUS_TABS = [
  { value: "", label: "Tất cả" },
  { value: "PENDING", label: "Chờ xác nhận" },
  { value: "CONFIRMED", label: "Đã xác nhận" },
  { value: "COMPLETED", label: "Hoàn thành" },
  { value: "CANCELLED", label: "Đã huỷ" },
];

export function AppointmentListPage() {
  const navigate = useNavigate();

  // Bộ chọn hồ sơ: "ALL" | "SELF" | "<patientId người thân>"
  const [profileFilter, setProfileFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState("");

  const [myProfile, setMyProfile] = useState<PatientProfile | null>(null);
  const [relatives, setRelatives] = useState<PatientProfile[]>([]);
  const [profilesLoaded, setProfilesLoaded] = useState(false);

  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Tải hồ sơ bản thân (GET /patients/me) & người thân (GET /patients/managed)
  useEffect(() => {
    let active = true;
    Promise.all([
      patientService.getMyProfile().catch(() => null),
      patientService.getManagedPatients().catch(() => []),
    ])
      .then(([me, managed]) => {
        if (!active) return;
        setMyProfile(me && me.id ? me : null);
        setRelatives(Array.isArray(managed) ? managed.filter((r) => r.id) : []);
      })
      .finally(() => {
        if (active) setProfilesLoaded(true);
      });

    return () => {
      active = false;
    };
  }, []);

  // Tải danh sách lịch hẹn theo hồ sơ & trạng thái đang chọn
  useEffect(() => {
    if (!profilesLoaded) return;

    const selfId = myProfile?.id;
    const hasAnyProfile = Boolean(selfId) || relatives.length > 0;
    if (!hasAnyProfile) {
      setAppointments([]);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setErrorMsg(null);

    const fetchAppointments = async () => {
      try {
        let list: AppointmentItem[] = [];

        if (profileFilter === "ALL") {
          // "Tất cả" -> gọi GET /appointments/me
          list = await patientService.getMyAppointments({
            status: statusFilter || undefined,
            size: 50,
          });
        } else if (profileFilter === "SELF") {
          // "Bản thân" -> gọi GET /appointments/patient/{id hồ sơ của mình}
          if (selfId) {
            list = await patientService.getAppointmentsByPatientId(selfId, {
              status: statusFilter || undefined,
              size: 50,
            });
          }
        } else {
          // Từng người thân -> gọi GET /appointments/patient/{id}
          const relativeId = Number(profileFilter);
          if (relativeId) {
            list = await patientService.getAppointmentsByPatientId(relativeId, {
              status: statusFilter || undefined,
              size: 50,
            });
          }
        }

        if (active) {
          setAppointments(Array.isArray(list) ? list : []);
        }
      } catch (err) {
        if (active) {
          setErrorMsg(
            extractApiError(err, "Không thể tải danh sách lịch hẹn."),
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void fetchAppointments();

    return () => {
      active = false;
    };
  }, [profilesLoaded, myProfile, relatives, profileFilter, statusFilter]);

  const hasNoProfiles =
    profilesLoaded && !myProfile?.id && relatives.length === 0;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Quản lý khám bệnh</div>
          <h1 className="page-title">Lịch hẹn của tôi</h1>
          <p className="page-subtitle">
            Theo dõi trạng thái xác nhận, thanh toán và phiếu khám điện tử
          </p>
        </div>

        <Link to="/doctors" className="btn btn-primary">
          <CalendarPlus size={17} /> Đặt lịch khám mới
        </Link>
      </div>

      {/* Bộ chọn hồ sơ: Tất cả | Bản thân | Từng người thân */}
      {!hasNoProfiles && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "0.5rem",
            marginBottom: "0.85rem",
          }}
        >
          <span
            style={{
              fontSize: "0.84rem",
              fontWeight: 600,
              color: "var(--color-text-muted)",
              marginRight: 4,
            }}
          >
            Hồ sơ:
          </span>

          <button
            type="button"
            className={`btn btn-sm ${profileFilter === "ALL" ? "btn-primary" : "btn-outline"}`}
            onClick={() => setProfileFilter("ALL")}
          >
            <Users size={14} /> Tất cả
          </button>

          {myProfile?.id && (
            <button
              type="button"
              className={`btn btn-sm ${profileFilter === "SELF" ? "btn-primary" : "btn-outline"}`}
              onClick={() => setProfileFilter("SELF")}
            >
              <User size={14} /> Bản thân ({myProfile.fullName})
            </button>
          )}

          {relatives.map((rel) => (
            <button
              key={rel.id}
              type="button"
              className={`btn btn-sm ${profileFilter === String(rel.id) ? "btn-primary" : "btn-outline"}`}
              onClick={() => setProfileFilter(String(rel.id))}
            >
              <User size={14} /> {rel.fullName}
              {rel.relationship ? ` (${rel.relationship})` : ""}
            </button>
          ))}
        </div>
      )}

      {/* Filter Tabs theo trạng thái */}
      {!hasNoProfiles && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.5rem",
            marginBottom: "1.25rem",
          }}
        >
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              className={`btn btn-sm ${statusFilter === tab.value ? "btn-teal" : "btn-outline"}`}
              onClick={() => setStatusFilter(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

      {loading || !profilesLoaded ? (
        <div
          style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}
        >
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="ui-card">
              <div
                className="skeleton-line"
                style={{ width: "35%", height: 20, marginBottom: 10 }}
              />
              <div className="skeleton-line" style={{ width: "70%" }} />
            </div>
          ))}
        </div>
      ) : hasNoProfiles ? (
        <div className="ui-card state-box">
          <FileHeart size={38} />
          <h3>Bạn chưa có hồ sơ bệnh nhân nào</h3>
          <p>
            Hãy hoàn thiện hồ sơ cá nhân hoặc thêm hồ sơ người thân để bắt đầu
            đặt lịch khám và theo dõi lịch hẹn.
          </p>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              gap: "0.75rem",
            }}
          >
            <Link to="/profile" className="btn btn-teal">
              Hoàn thiện hồ sơ cá nhân
            </Link>
            <Link to="/relatives" className="btn btn-outline">
              Thêm hồ sơ người thân
            </Link>
          </div>
        </div>
      ) : appointments.length === 0 ? (
        <div className="ui-card state-box">
          <Calendar size={36} />
          <h3>Chưa có lịch hẹn nào</h3>
          <p>
            Không tìm thấy lịch khám phù hợp với bộ lọc hiện tại. Hãy đặt lịch
            ngay để được phục vụ tốt nhất.
          </p>
          <Link to="/doctors" className="btn btn-teal">
            Tìm bác sĩ & Đặt lịch
          </Link>
        </div>
      ) : (
        <div
          style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}
        >
          {appointments.map((item) => (
            <div
              key={item.id}
              className="ui-card ui-card-hover"
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
                cursor: "pointer",
              }}
              onClick={() => navigate(`/appointments/${item.id}`)}
            >
              <div style={{ flex: 1, minWidth: 240 }}>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: "0.55rem",
                    marginBottom: "0.45rem",
                  }}
                >
                  <span className="mono-code">
                    {item.bookingCode || `#${item.id}`}
                  </span>
                  <AppointmentStatusBadge status={item.status} />
                  {item.paymentStatus && (
                    <PaymentStatusBadge status={item.paymentStatus} />
                  )}
                  {item.queueNumber != null && (
                    <span className="ui-badge ui-badge-info">
                      <Hash size={12} style={{ marginRight: 2 }} /> STT:{" "}
                      {item.queueNumber}
                    </span>
                  )}
                  {item.delayed && (
                    <span className="ui-badge ui-badge-warning">
                      <AlertTriangle size={12} style={{ marginRight: 3 }} />
                      Trễ giờ dự kiến
                    </span>
                  )}
                </div>

                <h3 style={{ fontSize: "1.05rem", marginBottom: "0.25rem" }}>
                  <Stethoscope
                    size={16}
                    style={{
                      verticalAlign: "-2px",
                      marginRight: 6,
                      color: "var(--color-primary)",
                    }}
                  />
                  {item.doctorName
                    ? `BS. ${item.doctorName}`
                    : "Bác sĩ phụ trách"}{" "}
                  {item.specialtyName && (
                    <span
                      style={{
                        fontWeight: 500,
                        color: "var(--color-text-muted)",
                      }}
                    >
                      — {item.specialtyName}
                    </span>
                  )}
                </h3>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "1rem",
                    fontSize: "0.86rem",
                    color: "var(--color-text-muted)",
                  }}
                >
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Calendar size={14} /> Ngày:{" "}
                    <strong>{item.appointmentDate}</strong>
                  </span>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Clock size={14} /> Khung giờ:{" "}
                    <strong>
                      {item.startTime?.slice(0, 5)} –{" "}
                      {item.endTime?.slice(0, 5)}
                    </strong>
                  </span>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      color: "var(--color-primary-dark)",
                      fontWeight: 600,
                    }}
                  >
                    <User size={14} /> Bệnh nhân:{" "}
                    {item.patientName || "Bản thân"}
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/appointments/${item.id}`);
                }}
              >
                <Eye size={15} /> Chi tiết phiếu khám
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
