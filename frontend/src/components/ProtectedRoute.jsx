import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../lib/constants';

// Logged-out users go to the landing page with the login popup open for this role;
// logged-in users of another role are sent to their own portal.
export default function ProtectedRoute({ role, children }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) return <Navigate to={`/?login=${role}`} replace state={{ from: location.pathname }} />;
  if (user.role !== role) return <Navigate to={ROLES[user.role].home} replace />;
  return children;
}
