interface BookingStepsProps {
  currentStep: 1 | 2 | 3 | 4;
}

const steps = ['Chuyên khoa', 'Bác sĩ', 'Khung giờ', 'Xác nhận'];

export function BookingSteps({ currentStep }: BookingStepsProps) {
  return (
    <div className="step-tracker">
      {steps.map((label, index) => {
        const stepNumber = index + 1;
        const status =
          stepNumber < currentStep ? 'completed' : stepNumber === currentStep ? 'active' : '';
        return (
          <div key={label} className={`step-tracker-item ${status}`}>
            <div className="step-circle">{stepNumber < currentStep ? '✓' : stepNumber}</div>
            <div className="step-label">{label}</div>
          </div>
        );
      })}
    </div>
  );
}
