import { Check } from "lucide-react";

interface BookingStepsProps {
  currentStep: 1 | 2 | 3 | 4 | number;
}

const STEPS = [
  { step: 1, title: "Chuyên khoa & Bác sĩ", desc: "Tìm bác sĩ phù hợp" },
  { step: 2, title: "Chọn ngày & Giờ", desc: "Lịch trống thực tế" },
  { step: 3, title: "Xác nhận thông tin", desc: "Người khám & ghi chú" },
  { step: 4, title: "Chờ phòng khám duyệt", desc: "Nhận thông báo xác nhận" },
];

export function BookingSteps({ currentStep }: BookingStepsProps) {
  return (
    <div className="booking-stepper" aria-label="Tiến trình đặt lịch khám">
      {STEPS.map((item, idx) => {
        const isCompleted = item.step < currentStep;
        const isActive = item.step === currentStep;
        const stateClass = isCompleted
          ? "completed"
          : isActive
            ? "active"
            : "upcoming";

        return (
          <div key={item.step} className={`booking-step-item ${stateClass}`}>
            {idx > 0 && (
              <div
                className={`booking-step-line ${
                  item.step <= currentStep ? "filled" : ""
                }`}
              />
            )}

            <div className="booking-step-pill">
              <span className="booking-step-badge">
                {isCompleted ? <Check size={15} strokeWidth={3} /> : item.step}
              </span>
              <div className="booking-step-text">
                <div className="booking-step-title">{item.title}</div>
                <div className="booking-step-desc">{item.desc}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
