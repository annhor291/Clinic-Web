import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Award,
  CalendarPlus,
  DollarSign,
  FileText,
  Stethoscope,
} from "lucide-react";
import { patientService, type DoctorItem } from "@/api/patientService";
import { extractApiError } from "@/utils/apiError";
import { formatDoctorName } from "@/utils/doctorName";
import { APP_NAME } from "@/config/brand";

interface DoctorNavLocationState {
  backTo?: string;
  backLabel?: string;
}

function formatDoctorDisplayName(doc: DoctorItem): string {
  return formatDoctorName(doc.fullName, doc.title);
}

export function DoctorDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const navState = (location.state as DoctorNavLocationState | null) || {};

  const [doctor, setDoctor] = useState<DoctorItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setErrorMsg(null);

    patientService
      .getDoctorById(id)
      .then((data) => {
        if (active) setDoctor(data);
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(
            extractApiError(err, "Không thể tải thông tin chi tiết bác sĩ."),
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  // Tránh tuyệt đối backTo trỏ ngược lại chính trang slots của bác sĩ này
  const selfSlotsPath = id ? `/doctors/${id}` : "";
  const safeBackTo =
    navState.backTo && navState.backTo !== selfSlotsPath
      ? navState.backTo
      : "/doctors";
  const safeBackLabel =
    navState.backTo && navState.backTo !== selfSlotsPath && navState.backLabel
      ? navState.backLabel
      : "Quay lại danh sách bác sĩ";

  const handleBack = () => {
    navigate(safeBackTo);
  };

  const handleGoToSlots = () => {
    if (!doctor) return;
    navigate(`/doctors/${doctor.id}`, {
      state: {
        backTo: `/doctors/${doctor.id}/detail`,
        backLabel: "Quay lại hồ sơ bác sĩ",
        parentBackTo: safeBackTo,
        parentBackLabel: safeBackLabel,
      },
    });
  };

  if (loading) {
    return (
      <div className="page-container page-narrow">
        <div className="ui-card">
          <div
            className="skeleton-line"
            style={{ width: "45%", height: 26, marginBottom: 14 }}
          />
          <div className="skeleton-line" style={{ height: 140 }} />
        </div>
      </div>
    );
  }

  if (errorMsg || !doctor) {
    return (
      <div className="page-container page-narrow">
        <div className="alert-banner alert-danger">
          {errorMsg || "Không tìm thấy thông tin bác sĩ."}
        </div>
        <Link to={safeBackTo} className="btn btn-secondary">
          {safeBackLabel}
        </Link>
      </div>
    );
  }

  return (
    <div className="page-container page-narrow">
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        style={{ paddingLeft: 0, marginBottom: "0.75rem" }}
        onClick={handleBack}
      >
        <ArrowLeft size={16} /> {safeBackLabel}
      </button>

      <div className="ui-card" style={{ padding: 0, overflow: "hidden" }}>
        {/* Header Profile */}
        <div
          style={{
            background:
              "linear-gradient(135deg, var(--color-primary-dark) 0%, var(--color-primary) 100%)",
            color: "#fff",
            padding: "1.75rem 2rem",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "1.25rem",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "1.15rem",
              flex: 1,
              minWidth: 250,
            }}
          >
            {doctor.avatarUrl ? (
              <img
                src={doctor.avatarUrl}
                alt={doctor.fullName}
                style={{
                  width: 74,
                  height: 74,
                  borderRadius: "50%",
                  objectFit: "cover",
                  border: "2px solid rgba(255,255,255,0.45)",
                  flexShrink: 0,
                }}
              />
            ) : (
              <div
                style={{
                  width: 74,
                  height: 74,
                  borderRadius: "50%",
                  background: "rgba(255,255,255,0.2)",
                  border: "2px solid rgba(255,255,255,0.4)",
                  color: "#fff",
                  fontWeight: 800,
                  fontSize: "1.65rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                {doctor.fullName?.charAt(0) || "B"}
              </div>
            )}

            <div>
              <div
                style={{
                  fontSize: "0.78rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                  opacity: 0.88,
                  marginBottom: 4,
                }}
              >
                Hồ sơ chuyên môn bác sĩ
              </div>
              <h1
                style={{
                  color: "#fff",
                  fontSize: "1.55rem",
                  margin: "0 0 0.35rem",
                }}
              >
                {formatDoctorDisplayName(doctor)}
              </h1>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: "0.55rem",
                  fontSize: "0.9rem",
                  color: "rgba(255,255,255,0.92)",
                }}
              >
                {doctor.specialtyName && (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      background: "rgba(255,255,255,0.18)",
                      padding: "0.2rem 0.65rem",
                      borderRadius: 999,
                      fontWeight: 600,
                    }}
                  >
                    <Stethoscope size={14} /> {doctor.specialtyName}
                  </span>
                )}
                {doctor.title && <span>• {doctor.title}</span>}
              </div>
            </div>
          </div>
        </div>

        {/* Body Details */}
        <div style={{ padding: "1.75rem 2rem" }}>
          <div
            className="grid-2"
            style={{ gap: "1rem", marginBottom: "1.5rem" }}
          >
            <div
              style={{
                padding: "1rem 1.15rem",
                borderRadius: "var(--radius-md)",
                background: "var(--color-surface-subtle)",
                border: "1px solid var(--color-border)",
                display: "flex",
                alignItems: "center",
                gap: "0.85rem",
              }}
            >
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
                  flexShrink: 0,
                }}
              >
                <Award size={20} />
              </div>
              <div>
                <div
                  style={{
                    fontSize: "0.8rem",
                    color: "var(--color-text-muted)",
                  }}
                >
                  Kinh nghiệm lâm sàng
                </div>
                <div style={{ fontWeight: 700, fontSize: "1.02rem" }}>
                  {doctor.experienceYears != null
                    ? `${doctor.experienceYears} năm kinh nghiệm`
                    : "Đang cập nhật"}
                </div>
              </div>
            </div>

            <div
              style={{
                padding: "1rem 1.15rem",
                borderRadius: "var(--radius-md)",
                background: "var(--color-surface-subtle)",
                border: "1px solid var(--color-border)",
                display: "flex",
                alignItems: "center",
                gap: "0.85rem",
              }}
            >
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
                  flexShrink: 0,
                }}
              >
                <DollarSign size={20} />
              </div>
              <div>
                <div
                  style={{
                    fontSize: "0.8rem",
                    color: "var(--color-text-muted)",
                  }}
                >
                  Chi phí khám tham khảo
                </div>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: "1.02rem",
                    color: "var(--color-primary-dark)",
                  }}
                >
                  {doctor.consultationFee != null
                    ? `${doctor.consultationFee.toLocaleString("vi-VN")} đ`
                    : "Liên hệ phòng khám"}
                </div>
              </div>
            </div>
          </div>

          <div style={{ marginBottom: "1.75rem" }}>
            <h3
              style={{
                fontSize: "1.05rem",
                marginBottom: "0.65rem",
                display: "flex",
                alignItems: "center",
                gap: "0.45rem",
              }}
            >
              <FileText size={18} color="var(--color-primary)" />
              Giới thiệu & Quá trình công tác
            </h3>
            <div
              style={{
                padding: "1.1rem 1.25rem",
                borderRadius: "var(--radius-md)",
                background: "var(--color-surface-subtle)",
                border: "1px solid var(--color-border)",
                fontSize: "0.93rem",
                lineHeight: 1.65,
                color: "var(--color-text)",
                whiteSpace: "pre-line",
              }}
            >
              {doctor.bio?.trim()
                ? doctor.bio
                : `Bác sĩ có nhiều năm kinh nghiệm thăm khám, chẩn đoán và điều trị chuyên sâu trong lĩnh vực chuyên khoa phụ trách tại ${APP_NAME}.`}
            </div>
          </div>

          {/* Bottom CTA */}
          <div
            style={{
              paddingTop: "1.25rem",
              borderTop: "1px solid var(--color-border)",
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "0.75rem",
            }}
          >
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => navigate("/doctors")}
            >
              Xem danh sách bác sĩ khác
            </button>

            <button
              type="button"
              className="btn btn-primary"
              style={{ padding: "0.75rem 1.5rem" }}
              onClick={handleGoToSlots}
            >
              <CalendarPlus size={17} /> Chọn ngày & Đặt lịch khám
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
