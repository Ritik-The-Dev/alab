import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { useAuth } from '../context/authContext.js';
import PageLoader from './PageLoader.jsx';

export default function ProtectedRoute() {
  const { isAuthenticated, isInitializing } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return <PageLoader label="Restoring your workspace…" />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
