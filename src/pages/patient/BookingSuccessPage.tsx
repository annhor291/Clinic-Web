import { useLocation, useNavigate } from "react-router-dom";

interface SuccessState {
  bookingCode?: string;
}

export function BookingSuccessPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as SuccessState | null;

  return (
    <div className="page" style={{ textAlign: "center" }}>
      <h2>Đặt lịch thành công! 🎉</h2>
      <p>Lịch hẹn của bạn đã được ghi nhận.</p>

      {state?.bookingCode && (
        <p>
          Mã lịch hẹn: <span className="booking-code">{state.bookingCode}</span>
        </p>
      )}

      <button
        className="btn btn-primary"
        onClick={() => navigate("/patient/dashboard")}
        style={{ marginTop: "1rem" }}
      >
        Về trang chủ
      </button>
    </div>
  );
}
