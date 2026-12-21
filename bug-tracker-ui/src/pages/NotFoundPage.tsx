import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export function NotFoundPage() {
  const { isAuthenticated, isInitialized } = useAuth();

  if (!isInitialized) {
    return <div className="page-status">Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <main className="auth-layout">
      <section className="auth-card center-text">
        <h1>404</h1>
        <p className="page-subtitle">Page not found</p>
        <Link to="/dashboard" className="btn btn-primary">
          Back to Dashboard
        </Link>
      </section>
    </main>
  );
}
