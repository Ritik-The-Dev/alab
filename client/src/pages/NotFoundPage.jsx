import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

import Brand from '../components/Brand.jsx';
import { useAuth } from '../context/authContext.js';

export default function NotFoundPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="not-found-page">
      <Brand />
      <div className="not-found-card">
        <span className="not-found-code">404</span>
        <h1>This page wandered off.</h1>
        <p>The link may be broken, or the page may have been moved. Let&apos;s get you back.</p>
        <Link className="btn btn-primary" to={isAuthenticated ? '/dashboard' : '/login'}>
          <ArrowLeft size={17} aria-hidden="true" />
          {isAuthenticated ? 'Back to dashboard' : 'Back to sign in'}
        </Link>
      </div>
    </div>
  );
}
