import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { appointmentService } from "@/api/appointmentService";
import { useAuth } from "@/contexts/AuthContext";
import type { TimeSlot } from "@/api/timeSlotService";
import { BookingSteps } from "@/components/booking/BookingSteps";

interface BookingState {
  doctorId: number;
  slot: TimeSlot;
}

export function BookingConfirmPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as BookingState | null;

  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [conflictError, setConflictError] = useState(false);

  if (!state) {
    return (
      <div className="page">
        <div className="empty-state">
          <p>Không tìm thấy thông tin đặt lịch. Vui lòng chọn lại.</p>
          <button
            className="btn btn-primary"
            onClick={() => navigate("/patient/specialties")}
          >
            Quay lại chọn chuyên khoa
          </button>
        </div>
      </div>
    );
  }

  const { slot } = state;

  const handleConfirm = async () => {
    if (!user?.profileId) {
      setError("Không tìm thấy hồ sơ bệnh nhân");
      return;
    }

    setIsSubmitting(true);
    setError("");
    setConflictError(false);

    try {
      const appointment = await appointmentService.create({
        patientId: user.profileId,
        timeSlotId: slot.id,
        note,
      });

      navigate("/patient/booking/success", {
        state: { bookingCode: appointment.bookingCode },
      });
    } catch (err: any) {
      const status = err.response?.status;
      const message = err.response?.data?.message || "Đặt lịch thất bại";
      setError(message);

      if (status === 400 || status === 409) {
        setConflictError(true);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="page">
      <button className="btn btn-ghost" onClick={() => navigate(-1)}>
        ← Quay lại
      </button>

      <BookingSteps currentStep={4} />

      <h2>Xác nhận đặt lịch</h2>

      <div className="card-item" style={{ cursor: "default" }}>
        <p>
          <strong>Bác sĩ:</strong> {slot.doctorName}
        </p>
        <p>
          <strong>Ngày:</strong> {slot.slotDate}
        </p>
        <p>
          <strong>Giờ:</strong> {slot.startTime} - {slot.endTime}
        </p>
      </div>

      <div className="form-group" style={{ marginTop: "1.25rem" }}>
        <label className="form-label">Ghi chú (không bắt buộc)</label>
        <textarea
          className="form-textarea"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={500}
        />
      </div>

      {error && (
        <div>
          <p className="error-text">{error}</p>
          {conflictError && (
            <button className="btn btn-secondary" onClick={() => navigate(-1)}>
              Chọn khung giờ khác
            </button>
          )}
        </div>
      )}

      <button
        className="btn btn-primary btn-block"
        onClick={handleConfirm}
        disabled={isSubmitting}
        style={{ marginTop: "1rem" }}
      >
        {isSubmitting ? "Đang xử lý..." : "Xác nhận đặt lịch"}
      </button>
    </div>
  );
}
