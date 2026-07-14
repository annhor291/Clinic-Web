import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

export function ProtectedRoute() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div>Loading...</div>; // tránh đá nhầm user về login lúc đang check localStorage
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
