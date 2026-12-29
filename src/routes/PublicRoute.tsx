import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';

interface LocationState {
  from?: {
    pathname?: string;
    search?: string;
  };
}

export function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, authReady } = useAuth();
  const location = useLocation();

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <LoadingSpinner label="Loading TaskFlow..." />
      </div>
    );
  }

  if (isAuthenticated) {
    const state = location.state as LocationState | null;
    const destination = state?.from?.pathname
      ? `${state.from.pathname}${state.from.search ?? ''}`
      : '/dashboard';
    return <Navigate to={destination} replace />;
  }

  return <>{children}</>;
}
