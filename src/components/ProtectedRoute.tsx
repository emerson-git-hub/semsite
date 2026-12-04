import type { ReactNode } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface ProtectedRouteProps {
  children?: ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-[50vh] items-center justify-center bg-app-bg px-4"
      >
        <div className="flex flex-col items-center gap-3 rounded-xl border border-app-border bg-app-surface px-8 py-6 text-center shadow-xs">
          <span
            aria-hidden="true"
            className="h-7 w-7 animate-spin rounded-full border-2 border-app-border border-t-app-accent"
          />
          <p className="text-sm font-medium text-app-text">
            Verificando sua sessão...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}
