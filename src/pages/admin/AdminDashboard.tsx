import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { getAllReservations, getClassSlots } from '@/services/reservations';
import { Link } from 'react-router-dom';
import type { Category, PlanType } from '@/types';

function getPlanLabel(plan: PlanType): string {
  if (!plan) return 'Sin plan';
  switch (plan) {
    case 'MONTHLY_8': return 'Mensual - 8 clases';
    case 'MONTHLY_4': return 'Mensual - 4 clases';
    case 'PER_CLASS': return 'Día a día';
    default: return 'Sin plan';
  }
}

interface ProfileRow {
  id: string;
  email: string | null;
  name: string | null;
  phone: string | null;
  category: string;
  role: string;
  plan: string | null;
}

export default function AdminDashboard() {
  const { session } = useAuth();
  const [users, setUsers] = useState<ProfileRow[]>([]);
  const [reservations, setReservations] = useState<unknown[]>([]);
  const [totalClasses, setTotalClasses] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const [profilesRes, reservationsData, classSlots] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      getAllReservations(),
      getClassSlots(),
    ]);
    if (profilesRes.data) setUsers(profilesRes.data as ProfileRow[]);
    setReservations(reservationsData);
    setTotalClasses(classSlots.length);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const usersAsPlayers = users.filter((u) => u.role === 'PLAYER' || u.role === 'USER');
  const usersWithPlan = usersAsPlayers.filter((u) => u.plan != null && u.plan !== '');
  const categoryCount = {
    A: usersAsPlayers.filter((u) => u.category === 'A').length,
    B: usersAsPlayers.filter((u) => u.category === 'B').length,
    C: usersAsPlayers.filter((u) => u.category === 'C').length,
  };
  const planCount = {
    MONTHLY_8: usersAsPlayers.filter((u) => u.plan === 'MONTHLY_8').length,
    MONTHLY_4: usersAsPlayers.filter((u) => u.plan === 'MONTHLY_4').length,
    PER_CLASS: usersAsPlayers.filter((u) => u.plan === 'PER_CLASS').length,
    NONE: usersAsPlayers.filter((u) => !u.plan || u.plan === '').length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin h-10 w-10 border-4 border-[var(--color-neon-yellow)] border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">
          Bienvenido, {session?.fullName}
        </h2>
        <p className="text-gray-400 mt-1">Resumen general del club</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon="👥"
          label="Usuarios registrados"
          value={usersAsPlayers.length}
          color="blue"
        />
        <StatCard
          icon="📋"
          label="Reservas totales"
          value={reservations.length}
          color="emerald"
        />
        <StatCard
          icon="📅"
          label="Clases semanales"
          value={totalClasses}
          color="purple"
        />
        <StatCard
          icon="✅"
          label="Usuarios con plan"
          value={usersWithPlan.length}
          color="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[var(--color-dark-surface)] rounded-xl border border-[var(--color-dark-border)] p-6">
          <h3 className="font-semibold text-white mb-4">Usuarios por categoría</h3>
          <div className="space-y-3">
            {(['A', 'B', 'C'] as const).map((cat) => (
              <div key={cat} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span
                    className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold text-white ${
                      cat === 'A'
                        ? 'bg-red-500'
                        : cat === 'B'
                        ? 'bg-yellow-500'
                        : 'bg-[var(--color-neon-yellow)] text-black'
                    }`}
                  >
                    {cat}
                  </span>
                  <span className="text-gray-300">Categoría {cat}</span>
                </div>
                <span className="text-lg font-semibold text-white">
                  {categoryCount[cat]}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[var(--color-dark-surface)] rounded-xl border border-[var(--color-dark-border)] p-6">
          <h3 className="font-semibold text-white mb-4">Usuarios por plan</h3>
          <div className="space-y-3">
            {[
              { key: 'MONTHLY_8' as const, label: getPlanLabel('MONTHLY_8'), color: 'bg-blue-500/20 text-blue-300' },
              { key: 'MONTHLY_4' as const, label: getPlanLabel('MONTHLY_4'), color: 'bg-indigo-500/20 text-indigo-300' },
              { key: 'PER_CLASS' as const, label: getPlanLabel('PER_CLASS'), color: 'bg-teal-500/20 text-teal-300' },
              { key: 'NONE' as const, label: 'Sin plan', color: 'bg-gray-500/20 text-gray-400' },
            ].map((p) => (
              <div key={p.key} className="flex items-center justify-between">
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${p.color}`}>
                  {p.label}
                </span>
                <span className="text-lg font-semibold text-white">{planCount[p.key]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-[var(--color-dark-surface)] rounded-xl border border-[var(--color-dark-border)] p-6">
        <h3 className="font-semibold text-white mb-4">Acciones rápidas</h3>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/admin/users"
            className="inline-flex items-center gap-2 bg-[var(--color-neon-yellow)] hover:bg-[var(--color-neon-hover)] text-black px-4 py-2 rounded-lg text-sm font-bold transition-colors"
          >
            👥 Gestionar usuarios
          </Link>
          <Link
            to="/admin/calendar"
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            📅 Ver calendario
          </Link>
          <Link
            to="/admin/reservations"
            className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            📋 Ver reservas
          </Link>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: string;
  label: string;
  value: number;
  color: string;
}) {
  const bgMap: Record<string, string> = {
    blue: 'bg-blue-500/10 border-blue-500/30',
    emerald: 'bg-emerald-500/10 border-emerald-500/30',
    purple: 'bg-purple-500/10 border-purple-500/30',
    amber: 'bg-amber-500/10 border-amber-500/30',
  };
  return (
    <div className={`rounded-xl border p-5 ${bgMap[color] || bgMap.blue}`}>
      <div className="text-2xl mb-2">{icon}</div>
      <div className="text-2xl font-bold text-white">{value}</div>
      <div className="text-sm text-gray-400 mt-1">{label}</div>
    </div>
  );
}
