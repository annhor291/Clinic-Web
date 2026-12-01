import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Award, CalendarPlus, Eye, Search, Stethoscope } from "lucide-react";
import {
  patientService,
  type DoctorItem,
  type SpecialtyItem,
} from "@/api/patientService";
import { BookingSteps } from "@/components/booking/BookingSteps";
import { extractApiError } from "@/utils/apiError";
import { formatDoctorName } from "@/utils/doctorName";

export function DoctorListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialSpec = searchParams.get("specialtyId");
  const [selectedSpecId, setSelectedSpecId] = useState<number | null>(
    initialSpec ? Number(initialSpec) : null,
  );
  const [keyword, setKeyword] = useState("");
  const [specialties, setSpecialties] = useState<SpecialtyItem[]>([]);
  const [doctors, setDoctors] = useState<DoctorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg(null);

    Promise.all([
      patientService.getSpecialties({ active: true }),
      patientService.getDoctors({ active: true }),
    ])
      .then(([specList, docList]) => {
        if (!active) return;
        setSpecialties(specList);
        setDoctors(docList);
      })
      .catch((err) => {
        if (active)
          setErrorMsg(extractApiError(err, "Không thể tải danh sách bác sĩ."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSelectSpec = (id: number | null) => {
    setSelectedSpecId(id);
    if (id) {
      setSearchParams({ specialtyId: String(id) });
    } else {
      setSearchParams({});
    }
  };

  const filteredDoctors = useMemo(() => {
    return doctors.filter((doc) => {
      const matchSpec = selectedSpecId
        ? doc.specialtyId === selectedSpecId
        : true;
      const q = keyword.trim().toLowerCase();
      const matchName =
        !q ||
        doc.fullName?.toLowerCase().includes(q) ||
        doc.specialtyName?.toLowerCase().includes(q);
      return matchSpec && matchName;
    });
  }, [doctors, selectedSpecId, keyword]);

  const currentListUrl = selectedSpecId
    ? `/doctors?specialtyId=${selectedSpecId}`
    : "/doctors";

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Đặt lịch khám trực tuyến</div>
          <h1 className="page-title">Chọn chuyên khoa & Bác sĩ</h1>
          <p className="page-subtitle">
            Tìm kiếm bác sĩ theo chuyên khoa hoặc họ tên để xem lịch trống gần
            nhất
          </p>
        </div>
      </div>

      <BookingSteps currentStep={1} />

      {/* Search & Specialty Filter */}
      <div className="ui-card" style={{ marginBottom: "1.5rem" }}>
        <div style={{ position: "relative", marginBottom: "1rem" }}>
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
            placeholder="Nhập tên bác sĩ hoặc chuyên khoa cần tìm..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
          <button
            type="button"
            className={`btn btn-sm ${selectedSpecId === null ? "btn-teal" : "btn-outline"}`}
            onClick={() => handleSelectSpec(null)}
          >
            Tất cả chuyên khoa
          </button>
          {specialties.map((sp) => (
            <button
              key={sp.id}
              type="button"
              className={`btn btn-sm ${selectedSpecId === sp.id ? "btn-teal" : "btn-outline"}`}
              onClick={() => handleSelectSpec(sp.id)}
            >
              {sp.name}
            </button>
          ))}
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
          <p>Thử xoá từ khoá tìm kiếm hoặc chọn chuyên khoa khác.</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setKeyword("");
              handleSelectSpec(null);
            }}
          >
            Đặt lại bộ lọc
          </button>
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
                      {formatDoctorName(doc.fullName, doc.title)}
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
                        backTo: currentListUrl,
                        backLabel: "Quay lại danh sách bác sĩ",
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
                  onClick={() =>
                    navigate(`/doctors/${doc.id}`, {
                      state: {
                        backTo: currentListUrl,
                        backLabel: "Quay lại danh sách bác sĩ",
                      },
                    })
                  }
                >
                  <CalendarPlus size={15} /> Xem lịch & Đặt khám
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
