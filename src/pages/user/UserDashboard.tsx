import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { getUserReservations, toLocalDateStr } from '@/services/reservations';
import { Link } from 'react-router-dom';
import type { User, Category, PlanType } from '@/types';

// Helper for labels
const getCategoryLabel = (c: Category) => `Categoría ${c}`;
const getPlanLabel = (p: PlanType) => {
  if (!p) return 'Sin Plan';
  switch (p) {
    case 'MONTHLY_8': return 'Mensual (8 clases)';
    case 'MONTHLY_4': return 'Mensual (4 clases)';
    case 'PER_CLASS': return 'Por Clase';
    default: return p;
  }
};

export default function UserDashboard() {
  const { session } = useAuth();
  const [userProfile, setUserProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [reservations, setReservations] = useState<any[]>([]);
  const [classesUsed, setClassesUsed] = useState(0);

  useEffect(() => {
    if (session?.userId) {
      setLoading(true);
      // Fetch Profile
      const pProfile = supabase
        .from('profiles')
        .select('*')
        .eq('id', session.userId)
        .single();

      // Fetch Reservations
      const pReservations = getUserReservations(session.userId);

      Promise.all([pProfile, pReservations])
        .then(([{ data: profile, error: errProfile }, resData]) => {
          if (errProfile) {
            console.error('Error loading profile:', errProfile);
            setErrorMsg(errProfile.message);
          } else {
            setUserProfile(profile);
          }

          if (resData) {
            setReservations(resData);

            // Calculate usage for current month
            const now = new Date();
            const currentMonth = now.getMonth();
            const currentYear = now.getFullYear();

            const used = resData.filter((r: any) => {
              const d = new Date(r.date);
              // Adjust for timezone if date string is UTC? 
              // Our date strings are YYYY-MM-DD local, so new Date(r.date) is UTC midnight of that date.
              // But getMonth() on that might be previous month if timezone shift?
              // Actually new Date('2024-02-01') is UTC. 
              // Let's stick to parsing string.
              const [y, m] = r.date.split('-').map(Number);
              return y === currentYear && m === (currentMonth + 1);
            }).length;
            setClassesUsed(used);
          }
        })
        .finally(() => setLoading(false));
    }
  }, [session?.userId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-[var(--color-neon-yellow)] rounded-full border-t-transparent"></div>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="p-8 text-center">
        <h2 className="text-red-500 text-xl font-bold mb-2">Error al cargar perfil</h2>
        <code className="bg-gray-800 p-2 rounded text-sm block mb-4">{errorMsg}</code>
        <p className="text-gray-400">Por favor, contacta al administrador.</p>
      </div>
    );
  }

  if (!userProfile) {
    return <p className="text-red-500">Error desconocido: perfil no encontrado.</p>;
  }

  const upcomingReservations = reservations.filter(r => r.date >= toLocalDateStr(new Date()));
  const plan = userProfile.plan as PlanType;

  let classesInfo = 'Gestiona tus clases';
  if (plan === 'MONTHLY_8') {
    classesInfo = `${classesUsed} / 8 clases usadas este mes`;
  } else if (plan === 'MONTHLY_4') {
    classesInfo = `${classesUsed} / 4 clases usadas este mes`;
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold text-white mb-2">
          ¡Hola, {userProfile.name?.split(' ')[0] || 'Jugador'}! 👋
        </h2>
        <p className="text-gray-400">Bienvenido a tu portal de tenis</p>
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {/* Category Card */}
        <div className="bg-[var(--color-dark-surface)] rounded-2xl border border-[var(--color-dark-border)] p-6 shadow-lg relative overflow-hidden group hover:border-[var(--color-neon-yellow)] transition-colors">
          <div className="absolute top-0 right-0 w-24 h-24 bg-[var(--color-neon-yellow)] opacity-5 rounded-full blur-xl group-hover:opacity-10 transition-opacity" />

          <div className="text-sm text-gray-400 mb-3 font-medium uppercase tracking-wider">Mi categoría</div>
          <div className="flex items-center gap-4">
            <span
              className={`inline-flex items-center justify-center w-12 h-12 rounded-xl text-xl font-bold text-black shadow-lg ${userProfile.category === 'A'
                ? 'bg-red-500 shadow-red-500/20'
                : userProfile.category === 'B'
                  ? 'bg-yellow-500 shadow-yellow-500/20'
                  : 'bg-[var(--color-neon-yellow)] shadow-[0_0_15px_rgba(204,255,0,0.4)]'
                }`}
            >
              {userProfile.category}
            </span>
            <div>
              <span className="block text-xl font-bold text-white">
                {getCategoryLabel(userProfile.category as Category)}
              </span>
              <span className="text-xs text-gray-500">Nivel de juego</span>
            </div>
          </div>
        </div>

        {/* Plan Card */}
        <div className="bg-[var(--color-dark-surface)] rounded-2xl border border-[var(--color-dark-border)] p-6 shadow-lg relative overflow-hidden hover:border-[var(--color-neon-yellow)] transition-colors">
          <div className="text-sm text-gray-400 mb-3 font-medium uppercase tracking-wider">Mi plan</div>
          {userProfile.credits !== undefined ? (
            <>
              <div className="text-xl font-bold text-white mb-1">Paquete Activo</div>
              <p className="text-3xl font-bold text-[var(--color-neon-yellow)] mt-2">
                {userProfile.credits} <span className="text-sm text-gray-400 font-normal">clases disponibles</span>
              </p>
            </>
          ) : (
            <div className="text-lg font-semibold text-yellow-500">
              Sin créditos
            </div>
          )}
        </div>

        {/* Stats Card */}
        <div className="bg-[var(--color-dark-surface)] rounded-2xl border border-[var(--color-dark-border)] p-6 shadow-lg hover:border-[var(--color-neon-yellow)] transition-colors">
          <div className="text-sm text-gray-400 mb-3 font-medium uppercase tracking-wider">Próximas reservas</div>
          <div className="text-4xl font-bold text-white">{upcomingReservations.length}</div>
          <p className="text-sm text-gray-500 mt-2">clases programadas</p>
        </div>
      </div>

      {/* Upcoming */}
      <h3 className="text-xl font-bold text-white mt-8">Próximas clases</h3>
      {upcomingReservations.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {upcomingReservations.map((r) => (
            <div key={r.id} className="bg-[var(--color-dark-surface)] rounded-xl border border-[var(--color-dark-border)] p-4 hover:border-[var(--color-neon-yellow)] transition-all">
              <div className="flex justify-between items-start mb-2">
                <span className="bg-[var(--color-neon-yellow)] text-black text-xs font-bold px-2 py-1 rounded">
                  {r.date}
                </span>
                {r.classSlot && (
                  <span className="text-gray-400 text-xs">
                    {r.classSlot.startTime?.slice(0, 5)} - {r.classSlot.endTime?.slice(0, 5)}
                  </span>
                )}
              </div>
              {r.classSlot && (
                <>
                  <h4 className="text-white font-bold">{r.classSlot.dayName}</h4>
                  <p className="text-sm text-gray-400">📍 {r.classSlot.venue}</p>
                </>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-[var(--color-dark-surface)] rounded-2xl border border border-dashed border-gray-700 p-8 text-center">
          <p className="text-gray-400 mb-4">No tienes clases reservadas próximamente.</p>
          <Link
            to="/user/reserve"
            className="inline-flex items-center gap-2 bg-[var(--color-neon-yellow)] text-black px-6 py-3 rounded-full font-bold hover:bg-[var(--color-neon-hover)] transition-all shadow-lg shadow-[rgba(204,255,0,0.15)]"
          >
            📅 Reservar ahora
          </Link>
        </div>
      )}

      {/* Note */}
      <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4 text-sm text-yellow-200/80 flex gap-3 items-start">
        <span className="text-xl">📌</span>
        <p>
          Los sábados y domingos no se permiten reservas en la aplicación.
          Las clases solo están disponibles de lunes a viernes.
        </p>
      </div>
    </div>
  );
}
