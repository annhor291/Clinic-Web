import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { RotateCcw } from "lucide-react";
import { patientService, type AppointmentItem } from "@/api/patientService";
import { evaluateDaySlots } from "@/components/booking/TimeSlotSeatGrid";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";

export const REBOOK_SLOT_TAKEN_MESSAGE = "Khung giờ này không còn trống";

// "Đặt lại" một lịch đã hủy / hết hạn: kiểm tra đúng khung giờ cũ còn trống không.
// - Còn trống → sang bước "Xác nhận thông tin" đã điền sẵn (người dùng vẫn tự bấm xác nhận).
// - Hết chỗ → sang bước chọn ngày & giờ của đúng bác sĩ đó, kèm thông báo.
// Các điều kiện đặt lịch khác do BE kiểm tra khi gửi.
export function RebookButton({
  appointment,
  className = "btn btn-outline btn-sm",
}: {
  appointment: AppointmentItem;
  className?: string;
}) {
  const navigate = useNavigate();
  const toast = useToast();
  const [checking, setChecking] = useState(false);
  const busyRef = useRef(false);

  const handleRebook = async () => {
    const doctorId = appointment.doctorId;
    const date = appointment.appointmentDate;
    if (busyRef.current || doctorId == null || !date) return;
    busyRef.current = true;
    setChecking(true);

    const goToSlots = () =>
      navigate(`/doctors/${doctorId}?date=${encodeURIComponent(date)}`, {
        state: {
          appointmentDate: date,
          slotConflictMessage: REBOOK_SLOT_TAKEN_MESSAGE,
        },
      });

    try {
      const [doctor, slots] = await Promise.all([
        patientService.getDoctorById(doctorId),
        patientService.getTimeSlots(doctorId, date),
      ]);

      const oldStart = (appointment.startTime || "").slice(0, 5);
      const matched = evaluateDaySlots(slots, date).find((item) =>
        appointment.timeSlotId != null
          ? item.slot.id === appointment.timeSlotId
          : Boolean(oldStart) && item.slot.startTime?.slice(0, 5) === oldStart,
      );

      if (!matched || !matched.selectable) {
        toast.error(REBOOK_SLOT_TAKEN_MESSAGE);
        goToSlots();
        return;
      }

      navigate("/booking/confirm", {
        state: {
          doctor,
          slot: matched.slot,
          appointmentDate: date,
          patientId: appointment.patientId,
          symptoms: appointment.note ?? appointment.symptoms ?? "",
        },
      });
    } catch (err) {
      toast.error(
        extractApiError(err, "Không thể kiểm tra khung giờ. Vui lòng thử lại."),
      );
    } finally {
      busyRef.current = false;
      setChecking(false);
    }
  };

  const timeLabel = appointment.startTime?.slice(0, 5);
  return (
    <button
      type="button"
      className={className}
      onClick={handleRebook}
      disabled={checking}
      aria-busy={checking}
      aria-label={`Đặt lại lịch khám ${appointment.bookingCode || `#${appointment.id}`}${
        timeLabel ? ` lúc ${timeLabel}` : ""
      } ngày ${appointment.appointmentDate}`}
    >
      <RotateCcw size={15} />
      {checking ? "Đang kiểm tra khung giờ..." : "Đặt lại"}
    </button>
  );
}
