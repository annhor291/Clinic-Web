import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ToastProvider } from "@/components/common/ToastProvider";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";
import { AppRoutes } from "@/routes/AppRoutes";
import { recordNavigation } from "@/utils/navHistory";

// Ghi đường dẫn của từng mục lịch sử để nút Quay lại (BackButton) biết trang trước
function NavHistoryTracker() {
  const location = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    recordNavigation(location.pathname, navigationType === "POP");
  }, [location.key, location.pathname, navigationType]);

  return null;
}

// Phần tử của route "*" duy nhất trong data router (main.tsx). Toàn bộ bảng route
// vẫn nằm trong <AppRoutes> (<Routes>/<Route>) như trước.
// ErrorBoundary bọc toàn bộ ứng dụng: lỗi khi vẽ => thông báo + nút tải lại, không trắng trang.
export function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <NavHistoryTracker />
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}

export default App;
