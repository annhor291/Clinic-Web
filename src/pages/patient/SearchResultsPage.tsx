import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { specialtyService, type Specialty } from "@/api/specialtyService";
import { doctorService, type Doctor } from "@/api/doctorService";

export function SearchResultsPage() {
  const [searchParams] = useSearchParams();
  const keyword = searchParams.get("keyword") || "";
  const navigate = useNavigate();

  const [specialties, setSpecialties] = useState<Specialty[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!keyword) return;
    setIsLoading(true);
    setError("");

    Promise.all([
      specialtyService.search(keyword),
      doctorService.search(keyword),
    ])
      .then(([specialtyResults, doctorResults]) => {
        setSpecialties(specialtyResults);
        setDoctors(doctorResults);
      })
      .catch(() => setError("Không thể tìm kiếm, vui lòng thử lại"))
      .finally(() => setIsLoading(false));
  }, [keyword]);

  const noResults =
    !isLoading && !error && specialties.length === 0 && doctors.length === 0;

  return (
    <div className="page">
      <button className="btn btn-ghost" onClick={() => navigate(-1)}>
        ← Quay lại
      </button>

      <h2>Kết quả tìm kiếm cho "{keyword}"</h2>

      {isLoading && <p>Đang tìm kiếm...</p>}
      {error && <p className="error-text">{error}</p>}
      {noResults && (
        <div className="empty-state">
          Không tìm thấy chuyên khoa hoặc bác sĩ nào phù hợp.
        </div>
      )}

      {specialties.length > 0 && (
        <section className="dashboard-section">
          <h3 className="dashboard-section-title">
            Chuyên khoa ({specialties.length})
          </h3>
          <ul className="card-list">
            {specialties.map((s) => (
              <li key={s.id}>
                <button
                  className="card-item"
                  onClick={() =>
                    navigate(`/patient/specialties/${s.id}/doctors`)
                  }
                >
                  <div className="card-item-title">{s.name}</div>
                  <div className="card-item-meta">{s.totalDoctors} bác sĩ</div>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {doctors.length > 0 && (
        <section className="dashboard-section">
          <h3 className="dashboard-section-title">Bác sĩ ({doctors.length})</h3>
          <ul className="card-list">
            {doctors.map((d) => (
              <li key={d.id}>
                <button
                  className="card-item"
                  onClick={() => navigate(`/patient/doctors/${d.id}/slots`)}
                >
                  <div className="card-item-title">
                    {d.title} {d.fullName}
                  </div>
                  <div className="card-item-meta">
                    {d.specialtyName} — {d.experienceYears} năm kinh nghiệm
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
