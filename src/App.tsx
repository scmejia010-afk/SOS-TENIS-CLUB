import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { AdminLayout, UserLayout } from '@/components/Layout';
import LoginPage from '@/pages/LoginPage';
import SignUpPage from '@/pages/SignUpPage';
import LandingPage from '@/pages/LandingPage';
import AdminDashboard from '@/pages/admin/AdminDashboard';
import AdminUsers from '@/pages/admin/AdminUsers';
import AdminCalendar from '@/pages/admin/AdminCalendar';
import AdminReservations from '@/pages/admin/AdminReservations';
import UserDashboard from '@/pages/user/UserDashboard';
import UserReserve from '@/pages/user/UserReserve';
import UserReservations from '@/pages/user/UserReservations';

function RootRedirect() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-dark-bg)]">
        <div className="text-center">
          <div className="animate-spin h-10 w-10 border-4 border-[var(--color-neon-yellow)] border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-gray-400">Cargando S-O-S TENIS CLUB...</p>
        </div>
      </div>
    );
  }

  if (!session) return <LandingPage />;
  return <Navigate to={session.role === 'ADMIN' ? '/admin' : '/user'} replace />;
}

export function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Routes>
          {/* Raíz */}
          <Route path="/" element={<RootRedirect />} />

          {/* Public routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignUpPage />} />

          {/* Admin routes */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="calendar" element={<AdminCalendar />} />
            <Route path="reservations" element={<AdminReservations />} />
          </Route>

          {/* User routes */}
          <Route path="/user" element={<UserLayout />}>
            <Route index element={<UserDashboard />} />
            <Route path="reserve" element={<UserReserve />} />
            <Route path="reservations" element={<UserReservations />} />
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </AuthProvider>
  );
}
