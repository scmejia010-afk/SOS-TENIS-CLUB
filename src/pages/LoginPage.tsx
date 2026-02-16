import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Navigate, Link } from 'react-router-dom';
import { Logo } from '@/components/Logo';

export default function LoginPage() {
  const { session, login, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-dark-bg)]">
        <div className="animate-spin h-8 w-8 border-4 border-[var(--color-neon-yellow)] border-t-transparent rounded-full" />
      </div>
    );
  }

  // Redirigir si ya hay sesión
  if (session) {
    return <Navigate to={session.role === 'ADMIN' ? '/admin' : '/user'} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const result = await login(email, password);
    if (!result.success) {
      setError(result.error || 'Error al iniciar sesión.');
    }
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-dark-bg)] p-4 relative overflow-hidden">
      {/* Background Accent */}
      <div className="absolute top-[-10%] right-[-5%] w-96 h-96 bg-[var(--color-neon-yellow)] opacity-5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-5%] w-96 h-96 bg-[var(--color-neon-yellow)] opacity-5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        {/* Logo / Branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center mb-4 p-4 rounded-full bg-[var(--color-dark-surface)] shadow-2xl border border-[var(--color-dark-border)]">
            <Logo size="lg" className="text-[var(--color-neon-yellow)]" />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">S-O-S TENIS CLUB</h1>
          <p className="text-gray-400 mt-2">Bienvenido de nuevo</p>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-[var(--color-dark-surface)] rounded-2xl shadow-2xl border border-[var(--color-dark-border)] p-8 space-y-6"
        >
          {error && (
            <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              Correo electrónico
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-3 bg-[var(--color-dark-bg)] border border-[var(--color-dark-border)] rounded-xl text-white placeholder-gray-600 focus:ring-2 focus:ring-[var(--color-neon-yellow)] focus:border-transparent outline-none transition"
              placeholder="correo@ejemplo.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              Contraseña
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="w-full px-4 py-3 bg-[var(--color-dark-bg)] border border-[var(--color-dark-border)] rounded-xl text-white placeholder-gray-600 focus:ring-2 focus:ring-[var(--color-neon-yellow)] focus:border-transparent outline-none transition"
              placeholder="••••••"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[var(--color-neon-yellow)] hover:bg-[var(--color-neon-hover)] text-black font-bold py-3.5 rounded-xl transition-all shadow-[0_0_15px_rgba(204,255,0,0.3)] hover:shadow-[0_0_25px_rgba(204,255,0,0.5)] disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
          >
            {submitting ? 'Iniciando sesión...' : 'Iniciar Sesión'}
          </button>

          <p className="text-center text-sm text-gray-400 mt-4">
            ¿No tienes cuenta?{' '}
            <Link to="/signup" className="text-[var(--color-neon-yellow)] hover:underline">
              Crear cuenta
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
