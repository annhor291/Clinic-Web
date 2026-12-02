import { AuthProvider } from "@/contexts/AuthContext";
import { ToastProvider } from "@/components/common/ToastProvider";
import { AppRoutes } from "@/routes/AppRoutes";

// Phần tử của route "*" duy nhất trong data router (main.tsx). Toàn bộ bảng route
// vẫn nằm trong <AppRoutes> (<Routes>/<Route>) như trước.
export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
