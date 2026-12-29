import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { OfflineIndicator } from './components/common/OfflineIndicator';
import { ToastNotification } from './components/common/ToastNotification';
import { ActiveReminderBanner } from './components/upcoming/ActiveReminderBanner';
import { ReminderSettingsModal } from './components/upcoming/ReminderSettingsModal';
import { AuthProvider } from './contexts/AuthContext';
import { ReminderAlertProvider } from './contexts/ReminderAlertContext';
import { ToastProvider } from './contexts/ToastContext';
import { LandingPage } from './pages/LandingPage';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { PublicRoute } from './routes/PublicRoute';

// Lazy-load secondary routes so the landing page opens quickly and each feature loads on demand
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const UpcomingPage = lazy(() =>
  import('./pages/UpcomingPage').then((m) => ({ default: m.UpcomingPage }))
);
const ListDetailPage = lazy(() =>
  import('./pages/ListDetailPage').then((m) => ({ default: m.ListDetailPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

function RouteLoader() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen flex items-center justify-center bg-stone-50"
    >
      <div className="h-6 w-6 rounded-full border-2 border-stone-200 border-t-blue-700 animate-spin" />
      <span className="sr-only">Loading page...</span>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <ReminderAlertProvider>
            <BrowserRouter>
              <Suspense fallback={<RouteLoader />}>
                <Routes>
                  <Route
                    path="/"
                    element={
                      <PublicRoute>
                        <LandingPage />
                      </PublicRoute>
                    }
                  />
                  <Route
                    path="/login"
                    element={
                      <PublicRoute>
                        <LoginPage />
                      </PublicRoute>
                    }
                  />
                  <Route
                    path="/register"
                    element={
                      <PublicRoute>
                        <RegisterPage />
                      </PublicRoute>
                    }
                  />
                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute>
                        <DashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/upcoming"
                    element={
                      <ProtectedRoute>
                        <UpcomingPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/lists/:listId"
                    element={
                      <ProtectedRoute>
                        <ListDetailPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
              <ActiveReminderBanner />
              <ReminderSettingsModal />
              <OfflineIndicator />
              <ToastNotification />
            </BrowserRouter>
          </ReminderAlertProvider>
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
