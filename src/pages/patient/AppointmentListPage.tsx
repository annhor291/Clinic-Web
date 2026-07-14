import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { appointmentService, type Appointment } from "@/api/appointmentService";

const statusLabel: Record<string, string> = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  CANCELLED: "Đã hủy",
  COMPLETED: "Đã hoàn thành",
  RESCHEDULED: "Đã đổi lịch",
};

const statusBadgeClass: Record<string, string> = {
  PENDING: "badge-pending",
  CONFIRMED: "badge-confirmed",
  CANCELLED: "badge-cancelled",
  COMPLETED: "badge-completed",
  RESCHEDULED: "badge-rescheduled",
};

export function AppointmentListPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const loadAppointments = () => {
    if (!user?.profileId) return;
    setIsLoading(true);
    appointmentService
      .getByPatient(user.profileId)
      .then((data) => setAppointments(data.content))
      .catch(() => setError("Không thể tải danh sách lịch hẹn"))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    loadAppointments();
  }, [user?.profileId]);

  const handleCancel = async (id: number) => {
    const reason = window.prompt("Lý do hủy lịch:");
    if (reason === null) return;

    setCancellingId(id);
    try {
      await appointmentService.cancel(id, reason);
      loadAppointments();
    } catch (err: any) {
      alert(err.response?.data?.message || "Hủy lịch hẹn thất bại");
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="page">
      <button className="btn btn-ghost" onClick={() => navigate(-1)}>
        ← Quay lại
      </button>
      <h2>Lịch hẹn của tôi</h2>

      {isLoading && <p>Đang tải...</p>}
      {error && <p className="error-text">{error}</p>}
      {!isLoading && !error && appointments.length === 0 && (
        <div className="empty-state">Bạn chưa có lịch hẹn nào.</div>
      )}

      <ul className="card-list">
        {appointments.map((a) => (
          <li key={a.id} className="card-item" style={{ cursor: "default" }}>
            <div className="card-item-title">
              {a.doctorName} — {a.specialtyName}
            </div>
            <p className="card-item-meta" style={{ margin: "0.4rem 0" }}>
              Mã: <span className="booking-code">{a.bookingCode}</span>
            </p>
            <p className="card-item-meta" style={{ margin: "0 0 0.5rem" }}>
              {a.appointmentDate} — {a.startTime} đến {a.endTime}
            </p>
            <span className={`badge ${statusBadgeClass[a.status] || ""}`}>
              {statusLabel[a.status] || a.status}
            </span>

            {(a.status === "PENDING" || a.status === "CONFIRMED") && (
              <div style={{ marginTop: "0.75rem" }}>
                <button
                  className="btn btn-danger"
                  onClick={() => handleCancel(a.id)}
                  disabled={cancellingId === a.id}
                >
                  {cancellingId === a.id ? "Đang hủy..." : "Hủy lịch hẹn"}
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
