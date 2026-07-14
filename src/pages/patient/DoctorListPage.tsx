import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { doctorService, type Doctor } from "@/api/doctorService";
import { BookingSteps } from "@/components/booking/BookingSteps";

export function DoctorListPage() {
  const { specialtyId } = useParams();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (!specialtyId) return;

    doctorService
      .getBySpecialty(Number(specialtyId))
      .then((data) => setDoctors(data))
      .catch(() => setError("Không thể tải danh sách bác sĩ"))
      .finally(() => setIsLoading(false));
  }, [specialtyId]);

  return (
    <div className="page">
      <button className="btn btn-ghost" onClick={() => navigate(-1)}>
        ← Quay lại
      </button>

      <BookingSteps currentStep={2} />

      <h2>Chọn bác sĩ</h2>

      {isLoading && <p>Đang tải...</p>}
      {error && <p className="error-text">{error}</p>}
      {!isLoading && !error && doctors.length === 0 && (
        <div className="empty-state">Chuyên khoa này chưa có bác sĩ.</div>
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
                {d.experienceYears} năm kinh nghiệm
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
