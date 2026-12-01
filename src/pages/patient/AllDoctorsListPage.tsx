import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Award,
  CalendarPlus,
  Eye,
  Search,
  Stethoscope,
} from "lucide-react";
import { patientService, type DoctorItem } from "@/api/patientService";
import { BookingSteps } from "@/components/booking/BookingSteps";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { extractApiError } from "@/utils/apiError";

function formatDoctorDisplayName(doc: DoctorItem): string {
  const name = doc.fullName?.trim() || "";
  if (/^BS\./i.test(name)) return name;
  return `${doc.degree ? `${doc.degree}. ` : "BS. "}${name}`;
}

export function AllDoctorsListPage() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState<DoctorItem[]>([]);
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedDoctor, setSelectedDoctor] = useState<DoctorItem | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg(null);

    patientService
      .getDoctors({ active: true })
      .then((list) => {
        if (active) setDoctors(list);
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(extractApiError(err, "Không thể tải danh sách bác sĩ."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredDoctors = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return doctors;
    return doctors.filter(
      (doc) =>
        doc.fullName?.toLowerCase().includes(q) ||
        doc.specialtyName?.toLowerCase().includes(q),
    );
  }, [doctors, keyword]);

  return (
    <div className="page-container">
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        style={{ paddingLeft: 0, marginBottom: "0.75rem" }}
        onClick={() => navigate("/app")}
      >
        <ArrowLeft size={16} /> Quay lại trang chủ
      </button>

      <div className="page-header">
        <div>
          <div className="page-eyebrow">Đặt lịch khám trực tuyến</div>
          <h1 className="page-title">Tất cả bác sĩ</h1>
          <p className="page-subtitle">
            Chọn bác sĩ bạn mong muốn để xem lịch trống và đặt lịch khám
          </p>
        </div>
      </div>

      <BookingSteps currentStep={1} />

      <div className="ui-card" style={{ marginBottom: "1.5rem" }}>
        <div style={{ position: "relative" }}>
          <Search
            size={18}
            style={{
              position: "absolute",
              left: 14,
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--color-text-muted)",
            }}
          />
          <input
            type="text"
            className="form-input"
            style={{ paddingLeft: 42 }}
            placeholder="Tìm kiếm theo tên bác sĩ hoặc chuyên khoa..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
        </div>
      </div>

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

      {loading ? (
        <div className="grid-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="ui-card">
              <div
                className="skeleton-line"
                style={{ width: "65%", height: 20, marginBottom: 10 }}
              />
              <div
                className="skeleton-line"
                style={{ width: "45%", marginBottom: 16 }}
              />
              <div className="skeleton-line" style={{ height: 36 }} />
            </div>
          ))}
        </div>
      ) : filteredDoctors.length === 0 ? (
        <div className="ui-card state-box">
          <Stethoscope size={36} />
          <h3>Không tìm thấy bác sĩ phù hợp</h3>
          <p>Thử nhập từ khoá khác hoặc đặt lại bộ lọc tìm kiếm.</p>
          {keyword && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setKeyword("")}
            >
              Xoá từ khoá
            </button>
          )}
        </div>
      ) : (
        <div className="grid-3">
          {filteredDoctors.map((doc) => (
            <div
              key={doc.id}
              className="ui-card ui-card-hover"
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.85rem",
                    marginBottom: "0.85rem",
                  }}
                >
                  <div
                    style={{
                      width: 50,
                      height: 50,
                      borderRadius: "50%",
                      background: "var(--color-primary-light)",
                      color: "var(--color-primary-dark)",
                      fontWeight: 800,
                      fontSize: "1.1rem",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {doc.fullName?.charAt(0) || "B"}
                  </div>
                  <div>
                    <span
                      className="ui-badge ui-badge-teal"
                      style={{ marginBottom: 4 }}
                    >
                      {doc.specialtyName || "Chuyên khoa"}
                    </span>
                    <h3 style={{ margin: 0, fontSize: "1.05rem" }}>
                      {formatDoctorDisplayName(doc)}
                    </h3>
                  </div>
                </div>

                {doc.experienceYears != null && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.4rem",
                      fontSize: "0.85rem",
                      color: "var(--color-text-muted)",
                      marginBottom: "0.5rem",
                    }}
                  >
                    <Award size={15} color="var(--color-primary)" />
                    <span>{doc.experienceYears} năm kinh nghiệm</span>
                  </div>
                )}

                {doc.consultationFee != null && (
                  <div style={{ fontSize: "0.88rem", marginBottom: "1rem" }}>
                    Phí khám:{" "}
                    <strong style={{ color: "var(--color-primary-dark)" }}>
                      {doc.consultationFee.toLocaleString("vi-VN")} đ
                    </strong>
                  </div>
                )}
              </div>

              <div
                style={{
                  display: "flex",
                  gap: "0.5rem",
                  flexWrap: "wrap",
                }}
              >
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ flex: "1 1 auto" }}
                  onClick={() =>
                    navigate(`/doctors/${doc.id}/detail`, {
                      state: {
                        backTo: "/doctors/all",
                        backLabel: "Quay lại tất cả bác sĩ",
                      },
                    })
                  }
                >
                  <Eye size={15} /> Xem chi tiết
                </button>
                <button
                  type="button"
                  className="btn btn-teal btn-sm"
                  style={{ flex: "1 1 auto" }}
                  onClick={() => setSelectedDoctor(doc)}
                >
                  <CalendarPlus size={15} /> Xem lịch & Đặt khám
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(selectedDoctor)}
        variant="primary"
        headerTone="primary"
        title="Xác nhận đặt lịch khám"
        description={
          selectedDoctor
            ? `Bạn muốn đặt lịch khám bệnh với ${formatDoctorDisplayName(selectedDoctor)} thuộc ${selectedDoctor.specialtyName || "Chuyên khoa"} đúng chứ?`
            : ""
        }
        cancelText="Bỏ qua"
        confirmText="Xác nhận"
        onConfirm={() => {
          if (!selectedDoctor) return;
          const targetId = selectedDoctor.id;
          setSelectedDoctor(null);
          navigate(`/doctors/${targetId}`, {
            state: {
              backTo: "/doctors/all",
              backLabel: "Quay lại tất cả bác sĩ",
            },
          });
        }}
        onClose={() => setSelectedDoctor(null)}
      />
    </div>
  );
}
