import { Navigate, Outlet } from 'react-router-dom';

import { useAuth } from '../context/authContext.js';
import PageLoader from './PageLoader.jsx';

export default function PublicOnlyRoute() {
  const { isAuthenticated, isInitializing } = useAuth();

  if (isInitializing) {
    return <PageLoader label="Restoring your workspace…" />;
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
