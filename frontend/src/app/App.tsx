import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../features/auth/context/AuthContext';
import { PageLoader } from '../shared/components/PageLoader';
import { AdminRoute, GuestRoute, ProtectedRoute } from './router/ProtectedRoute';

const LoginPage = lazy(() =>
  import('../features/auth/pages/LoginPage').then((m) => ({
    default: m.LoginPage,
  })),
);
const RegisterPage = lazy(() =>
  import('../features/auth/pages/RegisterPage').then((m) => ({
    default: m.RegisterPage,
  })),
);
const EventsPage = lazy(() =>
  import('../features/events/pages/EventsPage').then((m) => ({
    default: m.EventsPage,
  })),
);
const BookingsPage = lazy(() =>
  import('../features/bookings/pages/BookingsPage').then((m) => ({
    default: m.BookingsPage,
  })),
);
const AdminEventsPage = lazy(() =>
  import('../features/events/pages/AdminEventsPage').then((m) => ({
    default: m.AdminEventsPage,
  })),
);

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<PageLoader message="Loading page..." />}>
          <Routes>
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<EventsPage />} />
              <Route path="/bookings" element={<BookingsPage />} />
            </Route>

            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<AdminEventsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
