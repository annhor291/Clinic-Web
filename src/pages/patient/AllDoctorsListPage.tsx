import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { doctorService, type Doctor } from "@/api/doctorService";

export function AllDoctorsListPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    doctorService
      .getAll()
      .then((data) => setDoctors(data))
      .catch(() => setError("Không thể tải danh sách bác sĩ"))
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="page">
      <button className="btn btn-ghost" onClick={() => navigate(-1)}>
        ← Quay lại
      </button>

      <h2>Danh sách bác sĩ</h2>

      {isLoading && <p>Đang tải...</p>}
      {error && <p className="error-text">{error}</p>}
      {!isLoading && !error && doctors.length === 0 && (
        <div className="empty-state">Chưa có bác sĩ nào.</div>
      )}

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
    </div>
  );
}
