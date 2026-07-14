import { Outlet } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

export function MainLayout() {
  const { user, logout } = useAuth();

  return (
    <div>
      <header className="app-header">
        <span className="app-header-brand">Clinic Management</span>
        <div className="app-header-user">
          <span>
            {user?.username} ({user?.role})
          </span>
          <button className="btn btn-ghost" onClick={logout}>
            Đăng xuất
          </button>
        </div>
      </header>

      <main>
        <Outlet />
      </main>
    </div>
  );
}
