import { Link } from 'react-router-dom';
import { Logo } from '@/components/Logo';

export default function LandingPage() {
    return (
        <div className="min-h-screen bg-[var(--color-dark-bg)] text-white overflow-hidden relative">
            {/* Background Blobs */}
            <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[var(--color-neon-yellow)] rounded-full blur-[150px] opacity-5 pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-[var(--color-neon-yellow)] rounded-full blur-[150px] opacity-5 pointer-events-none" />

            {/* Header */}
            <header className="relative z-10 max-w-7xl mx-auto px-6 py-6 flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <div className="text-[var(--color-neon-yellow)]">
                        <Logo size="md" />
                    </div>
                    <span className="font-bold text-xl tracking-tight">S-O-S TENIS CLUB</span>
                </div>
                <Link
                    to="/login"
                    className="px-6 py-2 rounded-full border border-[var(--color-dark-border)] hover:border-[var(--color-neon-yellow)] hover:text-[var(--color-neon-yellow)] transition-all font-medium text-sm backdrop-blur-sm"
                >
                    Iniciar Sesión
                </Link>
            </header>

            {/* Hero Section */}
            <main className="relative z-10 max-w-7xl mx-auto px-6 pt-20 pb-16 lg:pt-32 flex flex-col items-center text-center">
                <div className="inline-block mb-6 px-4 py-1.5 rounded-full bg-[var(--color-dark-surface)] border border-[var(--color-dark-border)] text-[var(--color-neon-yellow)] text-sm font-semibold tracking-wide uppercase">
                    Tu Club de Tenis Digital
                </div>

                <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-8 leading-tight">
                    Eleva tu juego al <br />
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-neon-yellow)] to-white">
                        Siguiente Nivel
                    </span>
                </h1>

                <p className="max-w-2xl text-lg md:text-xl text-gray-400 mb-10 leading-relaxed">
                    Gestiona tus reservas, consulta tus estadísticas y conecta con otros jugadores en un entorno moderno y profesional diseñado para los amantes del tenis.
                </p>

                <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
                    <Link
                        to="/login"
                        className="px-8 py-4 bg-[var(--color-neon-yellow)] text-black font-bold rounded-full hover:bg-[var(--color-neon-hover)] transition-all shadow-[0_0_20px_rgba(204,255,0,0.3)] hover:shadow-[0_0_30px_rgba(204,255,0,0.5)]"
                    >
                        Reservar Cancha
                    </Link>
                    <button className="px-8 py-4 bg-[var(--color-dark-surface)] text-white border border-[var(--color-dark-border)] rounded-full hover:bg-[var(--color-dark-border)] transition-all font-semibold">
                        Conocer más
                    </button>
                </div>

                {/* Feature Grid (Optional for visual weight) */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-24 text-left w-full">
                    <div className="p-6 rounded-2xl bg-[var(--color-dark-surface)] border border-[var(--color-dark-border)]">
                        <div className="w-12 h-12 rounded-lg bg-[var(--color-dark-bg)] flex items-center justify-center text-2xl mb-4 border border-[var(--color-dark-border)]">
                            📅
                        </div>
                        <h3 className="text-lg font-bold mb-2 text-white">Reservas Fáciles</h3>
                        <p className="text-sm text-gray-400">Reserva tu cancha favorita en segundos desde cualquier dispositivo.</p>
                    </div>
                    <div className="p-6 rounded-2xl bg-[var(--color-dark-surface)] border border-[var(--color-dark-border)]">
                        <div className="w-12 h-12 rounded-lg bg-[var(--color-dark-bg)] flex items-center justify-center text-2xl mb-4 border border-[var(--color-dark-border)]">
                            🏆
                        </div>
                        <h3 className="text-lg font-bold mb-2 text-white">Torneos y Ligas</h3>
                        <p className="text-sm text-gray-400">Participa en torneos y sigue tu progreso en tiempo real.</p>
                    </div>
                    <div className="p-6 rounded-2xl bg-[var(--color-dark-surface)] border border-[var(--color-dark-border)]">
                        <div className="w-12 h-12 rounded-lg bg-[var(--color-dark-bg)] flex items-center justify-center text-2xl mb-4 border border-[var(--color-dark-border)]">
                            👥
                        </div>
                        <h3 className="text-lg font-bold mb-2 text-white">Comunidad Activa</h3>
                        <p className="text-sm text-gray-400">Encuentra compañeros de juego de tu mismo nivel (A, B, C).</p>
                    </div>
                </div>
            </main>
        </div>
    );
}
