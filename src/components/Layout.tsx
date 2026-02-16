import { useAuth } from '@/context/AuthContext';
import { Link, useLocation, Outlet, Navigate } from 'react-router-dom';
import { Logo } from './Logo';

// ─── Layout para Admin ───
export function AdminLayout() {
  const { session, logout, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-dark-bg)]">
        <div className="animate-spin h-8 w-8 border-4 border-[var(--color-neon-yellow)] border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!session || session.role !== 'ADMIN') {
    return <Navigate to="/login" replace />;
  }

  const links = [
    { to: '/admin', label: 'Dashboard', icon: '📊' },
    { to: '/admin/users', label: 'Usuarios', icon: '👥' },
    { to: '/admin/calendar', label: 'Calendario', icon: '📅' },
    { to: '/admin/reservations', label: 'Reservas', icon: '📋' },
  ];

  return (
    <div className="min-h-screen bg-[var(--color-dark-bg)] text-white">
      {/* Header */}
      <header className="bg-[var(--color-dark-surface)] border-b border-[var(--color-dark-border)]">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-[var(--color-neon-yellow)] p-1 rounded-full text-black">
              <Logo size="md" />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight text-white">S-O-S TENIS CLUB</h1>
              <p className="text-xs text-[var(--color-neon-yellow)] uppercase tracking-wider font-semibold">Admin Panel</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-400 hidden sm:block">
              {session.fullName}
            </span>
            <span className="bg-[var(--color-neon-yellow)] text-black text-xs px-2 py-1 rounded font-bold">ADMIN</span>
            <button
              onClick={logout}
              className="text-sm border border-[var(--color-dark-border)] hover:bg-[var(--color-dark-border)] px-3 py-1.5 rounded transition-colors text-gray-300"
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      {/* Nav */}
      <nav className="bg-[var(--color-dark-surface)]/50 border-b border-[var(--color-dark-border)] backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex gap-1 overflow-x-auto">
            {links.map((link) => {
              const active =
                link.to === '/admin'
                  ? location.pathname === '/admin'
                  : location.pathname.startsWith(link.to);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-all whitespace-nowrap ${active
                    ? 'border-[var(--color-neon-yellow)] text-[var(--color-neon-yellow)] bg-[var(--color-neon-yellow)]/5'
                    : 'border-transparent text-gray-400 hover:text-white hover:border-gray-600'
                    }`}
                >
                  <span>{link.icon}</span>
                  {link.label}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}

// ─── Layout para Usuario ───
export function UserLayout() {
  const { session, logout, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-dark-bg)]">
        <div className="animate-spin h-8 w-8 border-4 border-[var(--color-neon-yellow)] border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!session || session.role !== 'USER') {
    return <Navigate to="/login" replace />;
  }

  const links = [
    { to: '/user', label: 'Mi Panel', icon: '🏠' },
    { to: '/user/reserve', label: 'Reservar', icon: '📅' },
    { to: '/user/reservations', label: 'Mis Reservas', icon: '📋' },
  ];

  return (
    <div className="min-h-screen bg-[var(--color-dark-bg)] text-white">
      {/* Header */}
      <header className="bg-[var(--color-dark-surface)] border-b border-[var(--color-dark-border)] shadow-lg">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="text-[var(--color-neon-yellow)]">
              <Logo size="md" />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight text-white">S-O-S TENIS CLUB</h1>
              <p className="text-xs text-gray-400">Portal del Jugador</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-400 hidden sm:block">
              {session.fullName}
            </span>
            <button
              onClick={logout}
              className="text-sm bg-[var(--color-dark-border)] hover:bg-gray-700 px-3 py-1.5 rounded transition-colors text-gray-200"
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      {/* Nav */}
      <nav className="bg-[var(--color-dark-surface)]/50 border-b border-[var(--color-dark-border)] backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4">
          <div className="flex gap-1 overflow-x-auto">
            {links.map((link) => {
              const active =
                link.to === '/user'
                  ? location.pathname === '/user'
                  : location.pathname.startsWith(link.to);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-all whitespace-nowrap ${active
                    ? 'border-[var(--color-neon-yellow)] text-[var(--color-neon-yellow)] bg-[var(--color-neon-yellow)]/5'
                    : 'border-transparent text-gray-400 hover:text-white hover:border-gray-600'
                    }`}
                >
                  <span>{link.icon}</span>
                  {link.label}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Content */}
      <main className="max-w-5xl mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
