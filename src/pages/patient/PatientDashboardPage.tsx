import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { specialtyService, type Specialty } from "@/api/specialtyService";
import { doctorService, type Doctor } from "@/api/doctorService";

const processSteps = [
  {
    title: "Chọn chuyên khoa",
    desc: "Chọn lĩnh vực khám phù hợp với tình trạng của bạn",
  },
  { title: "Chọn bác sĩ", desc: "Xem thông tin và chọn bác sĩ bạn tin tưởng" },
  {
    title: "Chọn khung giờ",
    desc: "Chọn ngày giờ khám còn trống, thuận tiện nhất",
  },
  {
    title: "Xác nhận đặt lịch",
    desc: "Kiểm tra thông tin và hoàn tất đặt lịch",
  },
];

export function PatientDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [specialties, setSpecialties] = useState<Specialty[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);

  useEffect(() => {
    specialtyService
      .getAllActive()
      .then((data) => setSpecialties(data.slice(0, 4)))
      .catch(() => setSpecialties([]));

    doctorService
      .getAll()
      .then((data) => setDoctors(data.slice(0, 4)))
      .catch(() => setDoctors([]));
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    navigate(
      `/patient/search?keyword=${encodeURIComponent(searchTerm.trim())}`,
    );
  };

  const initial = user?.username?.charAt(0).toUpperCase() || "?";

  return (
    <div className="dashboard-body">
      <aside className="dashboard-sidebar">
        <button className="sidebar-profile" type="button">
          <span className="sidebar-profile-avatar">{initial}</span>
          <span className="sidebar-profile-info">
            <span className="sidebar-profile-name">{user?.username}</span>
            <br />
            <span className="sidebar-profile-role">Bệnh nhân</span>
          </span>
        </button>

        <div className="sidebar-divider" />

        <button
          className="btn btn-primary"
          onClick={() => navigate("/patient/specialties")}
        >
          Đặt lịch nhanh
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => navigate("/patient/specialties")}
        >
          Xem danh sách chuyên khoa
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => navigate("/patient/doctors")}
        >
          Xem danh sách bác sĩ
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => navigate("/patient/appointments")}
        >
          Lịch hẹn của tôi
        </button>
      </aside>

      <main className="dashboard-main">
        <h2>Trang bệnh nhân</h2>

        <form className="search-bar-wrapper" onSubmit={handleSearch}>
          <div className="search-bar">
            <input
              type="text"
              className="form-input"
              placeholder="Tìm bác sĩ, chuyên khoa..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">
              Tìm kiếm
            </button>
          </div>
        </form>

        {specialties.length > 0 && (
          <section className="dashboard-section">
            <h3 className="dashboard-section-title">Chuyên khoa nổi bật</h3>
            <ul className="specialty-grid">
              {specialties.map((s) => (
                <li key={s.id}>
                  <button
                    className="card-item"
                    style={{ width: "100%", height: "100%" }}
                    onClick={() =>
                      navigate(`/patient/specialties/${s.id}/doctors`)
                    }
                  >
                    <div className="card-item-title">{s.name}</div>
                    <div className="card-item-meta">
                      {s.totalDoctors} bác sĩ
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {doctors.length > 0 && (
          <section className="dashboard-section">
            <h3 className="dashboard-section-title">Bác sĩ nổi bật</h3>
            <ul className="specialty-grid">
              {doctors.map((d) => (
                <li key={d.id}>
                  <button
                    className="card-item"
                    style={{ width: "100%", height: "100%" }}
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

        <section className="dashboard-section">
          <h3 className="dashboard-section-title">Quy trình đặt lịch</h3>
          <div className="process-steps">
            {processSteps.map((step, index) => (
              <div key={step.title} className="process-step-card">
                <div className="process-step-number">{index + 1}</div>
                <div className="process-step-title">{step.title}</div>
                <p className="process-step-desc">{step.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
