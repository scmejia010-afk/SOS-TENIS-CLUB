import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from '@/components/Logo';

export default function SignUpPage() {
    const navigate = useNavigate();
    const [form, setForm] = useState({
        email: '',
        password: '',
        fullName: '',
        phone: '',
        category: 'C', // Default category
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        // 1. Sign Up with Supabase Auth
        const { data: authData, error: authError } = await supabase.auth.signUp({
            email: form.email,
            password: form.password,
            options: {
                data: {
                    name: form.fullName, // Used by Trigger
                    role: 'PLAYER',      // User is always PLAYER by default
                    category: form.category, // Used by Trigger
                },
            },
        });

        if (authError) {
            setError(authError.message);
            setLoading(false);
            return;
        }

        if (authData.user) {
            // 2. We rely on Postgres Triggers to create the 'profiles' row.
            // But if triggers are not set up, we might need to insert manually here.
            // For robustness in this demo, let's try to insert profile if trigger failed or didn't run?
            // Actually, if we use Supabase client here, we can only insert if RLS allows.
            // The trigger is the best way. If trigger fails, the user is created but profile missing.

            // Let's assume trigger works.
            // Check if session is established (Auto Confirm enabled? or Email Confirm?)
            if (!authData.session) {
                // Email confirmation required?
                alert('Registro exitoso. Por favor revisa tu correo para confirmar tu cuenta (si está habilitado) o inicia sesión.');
                navigate('/login');
            } else {
                // Auto signed in
                navigate('/user');
            }
        }
        setLoading(false);
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--color-dark-bg)] p-4 relative overflow-hidden">
            {/* Background Accent */}
            <div className="absolute top-[-10%] left-[-5%] w-96 h-96 bg-[var(--color-neon-yellow)] opacity-5 rounded-full blur-3xl pointer-events-none" />

            <div className="w-full max-w-md relative z-10">
                <div className="text-center mb-8">
                    <Link to="/" className="inline-flex items-center justify-center mb-4 p-4 rounded-full bg-[var(--color-dark-surface)] shadow-2xl border border-[var(--color-dark-border)]">
                        <Logo size="lg" className="text-[var(--color-neon-yellow)]" />
                    </Link>
                    <h1 className="text-3xl font-bold text-white tracking-tight">Crear Cuenta</h1>
                    <p className="text-gray-400 mt-2">Únete a S-O-S TENIS CLUB</p>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="bg-[var(--color-dark-surface)] rounded-2xl shadow-2xl border border-[var(--color-dark-border)] p-8 space-y-5"
                >
                    {error && (
                        <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-3 rounded-lg text-sm">
                            {error}
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1.5">Nombre Completo</label>
                        <input
                            type="text"
                            required
                            value={form.fullName}
                            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                            className="w-full px-4 py-3 bg-[var(--color-dark-bg)] border border-[var(--color-dark-border)] rounded-xl text-white outline-none focus:ring-1 focus:ring-[var(--color-neon-yellow)]"
                            placeholder="Tu nombre"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1.5">Teléfono</label>
                        <input
                            type="tel"
                            required
                            value={form.phone}
                            onChange={(e) => setForm({ ...form, phone: e.target.value })}
                            className="w-full px-4 py-3 bg-[var(--color-dark-bg)] border border-[var(--color-dark-border)] rounded-xl text-white outline-none focus:ring-1 focus:ring-[var(--color-neon-yellow)]"
                            placeholder="+57 300..."
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1.5">Email</label>
                        <input
                            type="email"
                            required
                            value={form.email}
                            onChange={(e) => setForm({ ...form, email: e.target.value })}
                            className="w-full px-4 py-3 bg-[var(--color-dark-bg)] border border-[var(--color-dark-border)] rounded-xl text-white outline-none focus:ring-1 focus:ring-[var(--color-neon-yellow)]"
                            placeholder="correo@ejemplo.com"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1.5">Contraseña</label>
                            <input
                                type="password"
                                required
                                minLength={6}
                                value={form.password}
                                onChange={(e) => setForm({ ...form, password: e.target.value })}
                                className="w-full px-4 py-3 bg-[var(--color-dark-bg)] border border-[var(--color-dark-border)] rounded-xl text-white outline-none focus:ring-1 focus:ring-[var(--color-neon-yellow)]"
                                placeholder="••••••"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1.5">Categoría</label>
                            <select
                                value={form.category}
                                onChange={(e) => setForm({ ...form, category: e.target.value })}
                                className="w-full px-4 py-3 bg-[var(--color-dark-bg)] border border-[var(--color-dark-border)] rounded-xl text-white outline-none focus:ring-1 focus:ring-[var(--color-neon-yellow)]"
                            >
                                <option value="A">Categoría A</option>
                                <option value="B">Categoría B</option>
                                <option value="C">Categoría C</option>
                            </select>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-[var(--color-neon-yellow)] hover:bg-[var(--color-neon-hover)] text-black font-bold py-3.5 rounded-xl transition-all shadow-[0_0_15px_rgba(204,255,0,0.3)] hover:shadow-[0_0_25px_rgba(204,255,0,0.5)] disabled:opacity-50"
                    >
                        {loading ? 'Creando cuenta...' : 'Registrarse'}
                    </button>

                    <p className="text-center text-sm text-gray-400 mt-4">
                        ¿Ya tienes cuenta?{' '}
                        <Link to="/login" className="text-[var(--color-neon-yellow)] hover:underline">
                            Inicia sesión
                        </Link>
                    </p>
                </form>
            </div>
        </div>
    );
}
