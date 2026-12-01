import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  CalendarPlus,
  Clock,
  Eye,
  Stethoscope,
  User,
  Users,
} from "lucide-react";
import {
  patientService,
  type AppointmentItem,
  type PatientProfile,
  type RelativeItem,
} from "@/api/patientService";
import { classifyAppointmentBucket } from "@/utils/appointmentBucket";
import { useAuth } from "@/contexts/AuthContext";
import { extractApiError } from "@/utils/apiError";
import { PaymentStatusBadge } from "@/components/common/StatusBadge";
import { formatDoctorName } from "@/utils/doctorName";
import { formatDateVN } from "@/utils/formatDate";
import { Card, CardBody, CardHeader } from "@/components/common/Card";

type StatusFilterValue =
  | ""
  | "PENDING"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED"
  | "EXPIRED"
  | "NO_SHOW";

const STATUS_FILTER_OPTIONS: { label: string; value: StatusFilterValue }[] = [
  { label: "Tất cả", value: "" },
  { label: "Chờ xác nhận", value: "PENDING" },
  { label: "Đã xác nhận", value: "CONFIRMED" },
  { label: "Hoàn thành", value: "COMPLETED" },
  { label: "Đã hủy", value: "CANCELLED" },
  { label: "Hết hạn", value: "EXPIRED" },
  { label: "Không đến khám", value: "NO_SHOW" },
];

function renderBackendStatusBadge(status?: string) {
  const normalized = (status || "").toUpperCase();
  const map: Record<string, { label: string; className: string }> = {
    PENDING: { label: "Chờ xác nhận", className: "ui-badge ui-badge-warning" },
    CONFIRMED: { label: "Đã xác nhận", className: "ui-badge ui-badge-teal" },
    COMPLETED: { label: "Hoàn thành", className: "ui-badge ui-badge-success" },
    CANCELLED: { label: "Đã hủy", className: "ui-badge ui-badge-danger" },
    EXPIRED: { label: "Hết hạn", className: "ui-badge" },
    NO_SHOW: { label: "Không đến khám", className: "ui-badge ui-badge-danger" },
  };
  const info = map[normalized] || {
    label: status ? "Khác" : "Không xác định",
    className: "ui-badge",
  };
  return <span className={info.className}>{info.label}</span>;
}

function formatDoctorDisplayName(appt: AppointmentItem): string {
  return formatDoctorName(appt.doctorName, undefined, "Bác sĩ chuyên khoa");
}

export function AppointmentListPage() {
  const { user } = useAuth();

  const [myProfile, setMyProfile] = useState<PatientProfile | null>(null);
  const [relatives, setRelatives] = useState<RelativeItem[]>([]);

  // "ALL" | "SELF" | "RELATIVE:<id>"
  const [selectedProfileFilter, setSelectedProfileFilter] =
    useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<StatusFilterValue>("");
  const [page, setPage] = useState<number>(0);

  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const requestIdRef = useRef(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      patientService.getMyProfile().catch(() => null),
      patientService.getRelatives().catch(() => []),
    ]).then(([profile, relList]) => {
      if (!active) return;
      setMyProfile(profile);
      setRelatives(relList);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const currentReqId = ++requestIdRef.current;
    setLoading(true);
    setErrorMsg(null);
    setAppointments([]);

    const params: { page: number; size: number; status?: string } = {
      page,
      size: 50,
    };
    if (selectedStatus) {
      params.status = selectedStatus;
    }

    patientService
      .getMyAppointments(params)
      .then((list) => {
        if (requestIdRef.current !== currentReqId) return;
        setNowMs(Date.now());
        setAppointments(list);
      })
      .catch((err) => {
        if (requestIdRef.current !== currentReqId) return;
        setAppointments([]);
        setErrorMsg(extractApiError(err, "Không thể tải danh sách lịch hẹn."));
      })
      .finally(() => {
        if (requestIdRef.current === currentReqId) {
          setLoading(false);
        }
      });
  }, [selectedStatus, selectedProfileFilter, page]);

  const handleSelectProfileFilter = (nextFilter: string) => {
    if (nextFilter === selectedProfileFilter && page === 0) return;
    setAppointments([]);
    setPage(0);
    setSelectedProfileFilter(nextFilter);
  };

  const handleSelectStatusFilter = (nextStatus: StatusFilterValue) => {
    if (nextStatus === selectedStatus && page === 0) return;
    setAppointments([]);
    setPage(0);
    setSelectedStatus(nextStatus);
  };

  const selfPatientId = myProfile?.id ?? user?.profileId ?? null;

  const visibleAppointments = useMemo(() => {
    if (selectedProfileFilter === "ALL") {
      return appointments;
    }
    if (selectedProfileFilter === "SELF") {
      if (selfPatientId == null) return appointments;
      return appointments.filter(
        (item) => Number(item.patientId) === Number(selfPatientId),
      );
    }
    if (selectedProfileFilter.startsWith("RELATIVE:")) {
      const targetId = Number(selectedProfileFilter.replace("RELATIVE:", ""));
      return appointments.filter((item) => Number(item.patientId) === targetId);
    }
    return appointments;
  }, [appointments, selectedProfileFilter, selfPatientId]);

  const { upcomingAppointments, pastAppointments } = useMemo(() => {
    const upcoming: AppointmentItem[] = [];
    const past: AppointmentItem[] = [];

    for (const appt of visibleAppointments) {
      const bucket = classifyAppointmentBucket(appt, nowMs);
      if (bucket === "UPCOMING") {
        upcoming.push(appt);
      } else {
        past.push(appt);
      }
    }

    return { upcomingAppointments: upcoming, pastAppointments: past };
  }, [visibleAppointments, nowMs]);

  const selfDisplayName = myProfile?.fullName || user?.username || "Bản thân";

  const renderAppointmentBody = (
    appt: AppointmentItem,
    action: { label: string; className: string },
  ) => (
    <CardBody>
      <div
        style={{
          fontWeight: 700,
          fontSize: "1rem",
          marginBottom: "0.4rem",
        }}
      >
        <Stethoscope size={15} style={{ verticalAlign: "-2px", marginRight: 5 }} />
        {formatDoctorDisplayName(appt)}
        {appt.specialtyName ? ` — ${appt.specialtyName}` : ""}
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.4rem 1rem",
          fontSize: "0.86rem",
          color: "var(--color-text-muted)",
        }}
      >
        <span>
          <Calendar size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />
          Ngày: <strong>{formatDateVN(appt.appointmentDate)}</strong>
        </span>
        <span>
          <Clock size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />
          Khung giờ:{" "}
          <strong>
            {appt.startTime?.slice(0, 5)} – {appt.endTime?.slice(0, 5)}
          </strong>
        </span>
        {appt.patientName && (
          <span>
            <User size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />
            Bệnh nhân: <strong>{appt.patientName}</strong>
          </span>
        )}
      </div>

      {/* Chỉ nút này dẫn tới chi tiết (tránh bấm nhầm cả thẻ) */}
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          marginTop: "0.85rem",
        }}
      >
        <Link to={`/appointments/${appt.id}`} className={action.className}>
          <Eye size={15} /> {action.label}
        </Link>
      </div>
    </CardBody>
  );

  const renderAppointmentCard = (appt: AppointmentItem) => {
    const bucket = classifyAppointmentBucket(appt, nowMs);
    const code = appt.bookingCode || `#${appt.id}`;

    if (bucket === "PAST_DUE") {
      return (
        <Card key={appt.id}>
          <CardHeader title={code}>
            <span className="ui-badge ui-badge-warning">
              Đã qua giờ hẹn · chờ cập nhật kết quả
            </span>
          </CardHeader>
          {renderAppointmentBody(appt, {
            label: "Chi tiết phiếu khám",
            className: "btn btn-outline btn-sm",
          })}
        </Card>
      );
    }

    if (bucket === "HISTORY") {
      return (
        <Card key={appt.id}>
          <CardHeader title={code}>
            {renderBackendStatusBadge(appt.status)}
            <PaymentStatusBadge appointment={appt} />
          </CardHeader>
          {renderAppointmentBody(appt, {
            label: "Xem chi tiết",
            className: "btn btn-ghost btn-sm",
          })}
        </Card>
      );
    }

    // UPCOMING
    return (
      <Card key={appt.id}>
        <CardHeader title={code}>
          {renderBackendStatusBadge(appt.status)}
          <PaymentStatusBadge appointment={appt} />
          {appt.queueNumber != null && (
            <span className="ui-badge ui-badge-info">
              STT: {appt.queueNumber}
            </span>
          )}
        </CardHeader>
        {renderAppointmentBody(appt, {
          label: "Chi tiết phiếu khám",
          className: "btn btn-outline btn-sm",
        })}
      </Card>
    );
  };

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

      {/* Bộ lọc hồ sơ */}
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
            fontSize: "0.85rem",
            color: "var(--color-text-muted)",
            marginRight: 4,
          }}
        >
          Hồ sơ:
        </span>

        <button
          type="button"
          className={`btn btn-sm ${selectedProfileFilter === "ALL" ? "btn-primary" : "btn-outline"}`}
          onClick={() => handleSelectProfileFilter("ALL")}
        >
          <Users size={14} /> Tất cả
        </button>

        <button
          type="button"
          className={`btn btn-sm ${selectedProfileFilter === "SELF" ? "btn-primary" : "btn-outline"}`}
          onClick={() => handleSelectProfileFilter("SELF")}
        >
          <User size={14} /> Bản thân ({selfDisplayName})
        </button>

        {relatives.map((rel) => {
          const key = `RELATIVE:${rel.id}`;
          return (
            <button
              key={rel.id}
              type="button"
              className={`btn btn-sm ${selectedProfileFilter === key ? "btn-primary" : "btn-outline"}`}
              onClick={() => handleSelectProfileFilter(key)}
            >
              <User size={14} /> {rel.fullName}
            </button>
          );
        })}
      </div>

      {/* Bộ lọc trạng thái */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "0.5rem",
          marginBottom: "1.25rem",
        }}
      >
        {STATUS_FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.value || "ALL"}
            type="button"
            className={`btn btn-sm ${selectedStatus === opt.value ? "btn-teal" : "btn-outline"}`}
            onClick={() => handleSelectStatusFilter(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

      {loading ? (
        <div
          style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}
        >
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="ui-card">
              <div
                className="skeleton-line"
                style={{ width: "35%", height: 20, marginBottom: 10 }}
              />
              <div className="skeleton-line" style={{ width: "65%" }} />
            </div>
          ))}
        </div>
      ) : visibleAppointments.length === 0 ? (
        <div className="ui-card state-box">
          <Calendar size={38} />
          <h3>Không có lịch hẹn nào ở trạng thái này</h3>
          <p>
            Bạn có thể chọn bộ lọc khác hoặc đặt lịch khám mới với bác sĩ phù
            hợp.
          </p>
        </div>
      ) : (
        <div
          style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}
        >
          {upcomingAppointments.length > 0 && (
            <section>
              <h2
                style={{
                  fontSize: "1.05rem",
                  fontWeight: 700,
                  marginBottom: "0.75rem",
                  color: "var(--color-text)",
                }}
              >
                Sắp tới ({upcomingAppointments.length})
              </h2>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.85rem",
                }}
              >
                {upcomingAppointments.map((appt) =>
                  renderAppointmentCard(appt),
                )}
              </div>
            </section>
          )}

          {pastAppointments.length > 0 && (
            <section>
              <h2
                style={{
                  fontSize: "1.05rem",
                  fontWeight: 700,
                  marginBottom: "0.75rem",
                  color: "var(--color-text-muted)",
                }}
              >
                Đã qua ({pastAppointments.length})
              </h2>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.75rem",
                }}
              >
                {pastAppointments.map((appt) => renderAppointmentCard(appt))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
