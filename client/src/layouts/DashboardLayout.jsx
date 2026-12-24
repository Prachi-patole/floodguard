import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
export default function DashboardLayout({ roles }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  return roles.includes(user.role) ? <Outlet /> : <Navigate to="/" />;
}
