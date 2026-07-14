import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { timeSlotService, type TimeSlot } from "@/api/timeSlotService";
import { BookingSteps } from "@/components/booking/BookingSteps";

function getTodayString() {
  return new Date().toISOString().split("T")[0];
}

export function DoctorSlotsPage() {
  const { doctorId } = useParams();
  const [selectedDate, setSelectedDate] = useState(getTodayString());
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (!doctorId) return;

    setIsLoading(true);
    setError("");

    timeSlotService
      .getAvailableByDoctorAndDate(Number(doctorId), selectedDate)
      .then((data) => setSlots(data))
      .catch(() => setError("Không thể tải danh sách slot"))
      .finally(() => setIsLoading(false));
  }, [doctorId, selectedDate]);

  const handleSelectSlot = (slot: TimeSlot) => {
    navigate("/patient/booking/confirm", {
      state: { doctorId: Number(doctorId), slot },
    });
  };

  return (
    <div className="page">
      <button className="btn btn-ghost" onClick={() => navigate(-1)}>
        ← Quay lại
      </button>

      <BookingSteps currentStep={3} />

      <h2>Chọn khung giờ</h2>

      <div className="form-group" style={{ maxWidth: "200px" }}>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
        />
      </div>

      {isLoading && <p>Đang tải...</p>}
      {error && <p className="error-text">{error}</p>}

      {!isLoading && !error && slots.length === 0 && (
        <div className="empty-state">Không có slot trống trong ngày này.</div>
      )}

      <ul className="card-list">
        {slots.map((slot) => (
          <li key={slot.id}>
            <button
              className="card-item"
              onClick={() => handleSelectSlot(slot)}
            >
              <div className="card-item-title">
                {slot.startTime} - {slot.endTime}
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
