import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Search, Stethoscope } from "lucide-react";
import { patientService, type SpecialtyItem } from "@/api/patientService";
import { BookingSteps } from "@/components/booking/BookingSteps";
import { extractApiError } from "@/utils/apiError";

export function SpecialtyListPage() {
  const navigate = useNavigate();
  const [specialties, setSpecialties] = useState<SpecialtyItem[]>([]);
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg(null);

    patientService
      .getSpecialties({ active: true })
      .then((list) => {
        if (active) setSpecialties(list);
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(
            extractApiError(err, "Không thể tải danh sách chuyên khoa."),
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredSpecialties = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return specialties;
    return specialties.filter(
      (sp) =>
        sp.name?.toLowerCase().includes(q) ||
        sp.description?.toLowerCase().includes(q),
    );
  }, [specialties, keyword]);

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
          <h1 className="page-title">Tất cả chuyên khoa</h1>
          <p className="page-subtitle">
            Chọn chuyên khoa phù hợp để xem danh sách bác sĩ và đặt lịch khám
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
            placeholder="Tìm kiếm theo tên chuyên khoa hoặc triệu chứng..."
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
                style={{ width: "55%", height: 20, marginBottom: 10 }}
              />
              <div className="skeleton-line" style={{ width: "85%" }} />
            </div>
          ))}
        </div>
      ) : filteredSpecialties.length === 0 ? (
        <div className="ui-card state-box">
          <Stethoscope size={36} />
          <h3>Không tìm thấy chuyên khoa phù hợp</h3>
          <p>Thử nhập từ khoá khác hoặc xem tất cả chuyên khoa hiện có.</p>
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
          {filteredSpecialties.map((sp) => (
            <div
              key={sp.id}
              className="ui-card ui-card-hover"
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                cursor: "pointer",
              }}
              onClick={() => navigate(`/doctors?specialtyId=${sp.id}`)}
            >
              <div>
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
                    marginBottom: "0.75rem",
                  }}
                >
                  <Stethoscope size={20} />
                </div>
                <h3 style={{ fontSize: "1.05rem", marginBottom: "0.4rem" }}>
                  {sp.name}
                </h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.86rem",
                    color: "var(--color-text-muted)",
                    marginBottom: "1rem",
                  }}
                >
                  {sp.description ||
                    "Đặt lịch khám với đội ngũ bác sĩ chuyên khoa giàu kinh nghiệm."}
                </p>
              </div>

              <button
                type="button"
                className="btn btn-teal btn-sm btn-block"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/doctors?specialtyId=${sp.id}`);
                }}
              >
                Chọn chuyên khoa này
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
