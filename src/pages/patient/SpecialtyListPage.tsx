import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { specialtyService, type Specialty } from "@/api/specialtyService";
import { BookingSteps } from "@/components/booking/BookingSteps";

export function SpecialtyListPage() {
  const [specialties, setSpecialties] = useState<Specialty[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    specialtyService
      .getAllActive()
      .then((data) => setSpecialties(data))
      .catch(() => setError("Không thể tải danh sách chuyên khoa"))
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="page">
      <button className="btn btn-ghost" onClick={() => navigate(-1)}>
        ← Quay lại
      </button>

      <BookingSteps currentStep={1} />

      <h2>Chọn chuyên khoa</h2>

      {isLoading && <p>Đang tải...</p>}
      {error && <p className="error-text">{error}</p>}
      {!isLoading && !error && specialties.length === 0 && (
        <div className="empty-state">Hiện chưa có chuyên khoa nào.</div>
      )}

      <ul className="card-list">
        {specialties.map((s) => (
          <li key={s.id}>
            <button
              className="card-item"
              onClick={() => navigate(`/patient/specialties/${s.id}/doctors`)}
            >
              <div className="card-item-title">{s.name}</div>
              <div className="card-item-meta">{s.totalDoctors} bác sĩ</div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
