import { LogOut, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import Brand from '../components/Brand.jsx';
import { useAuth } from '../context/authContext.js';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <div className="placeholder-page">
      <header className="placeholder-topbar">
        <Brand />
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
          <LogOut size={16} aria-hidden="true" />
          Sign out
        </button>
      </header>

      <main className="placeholder-main">
        <div className="placeholder-card">
          <span className="placeholder-icon" aria-hidden="true">
            <Sparkles size={24} />
          </span>
          <h1>Welcome, {firstName}!</h1>
          <p>You are signed in as {user?.email}. Your task workspace is ready for you.</p>
        </div>
      </main>
    </div>
  );
}
