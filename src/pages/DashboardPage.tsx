import { useAuth } from "@/contexts/AuthContext";

export function DashboardPage() {
  const { user } = useAuth();

  return (
    <div>
      <p>Dashboard Page (protected)</p>
      <p>Xin chào, {user?.username}</p>
    </div>
  );
}
