import { useState, useCallback, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { getUserReservations, cancelReservation } from '@/services/reservations';
import type { Category, Reservation, ClassSlot } from '@/types';

export default function UserReservations() {
  const { session } = useAuth();
  const [reservations, setReservations] = useState<(Reservation & { classSlot?: ClassSlot })[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const refresh = useCallback(async () => {
    if (!session?.userId) return;
    setLoading(true);
    const data = await getUserReservations(session.userId);
    setReservations(data);
    setLoading(false);
  }, [session?.userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const today = (() => {
    const t = new Date();
    const y = t.getFullYear(), m = t.getMonth() + 1, d = t.getDate();
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  })();

  const upcoming = reservations
    .filter((r) => r.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));

  const past = reservations
    .filter((r) => r.date < today)
    .sort((a, b) => b.date.localeCompare(a.date));

  const handleCancel = async (id: string) => {
    if (!confirm('¿Cancelar esta reserva?')) return;
    setMessage(null);
    const result = await cancelReservation(id);
    if (result.success) {
      setMessage({ type: 'success', text: 'Reserva cancelada correctamente.' });
      refresh();
    } else {
      setMessage({ type: 'error', text: result.error || 'Error al cancelar.' });
    }
  };

  if (loading && reservations.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin h-8 w-8 border-4 border-[var(--color-neon-yellow)] border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Mis Reservas</h2>
        <p className="text-gray-400 mt-1">{reservations.length} reservas en total</p>
      </div>

      {message && (
        <div
          className={`px-4 py-3 rounded-lg text-sm border ${
            message.type === 'success'
              ? 'bg-lime-500/10 border-lime-500/50 text-lime-300'
              : 'bg-red-500/10 border-red-500/50 text-red-300'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Upcoming */}
      <div className="bg-[var(--color-dark-surface)] rounded-xl border border-[var(--color-dark-border)] overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--color-dark-border)]">
          <h3 className="font-semibold text-white">
            📅 Próximas clases ({upcoming.length})
          </h3>
        </div>
        {upcoming.length === 0 ? (
          <div className="px-6 py-8 text-center text-gray-400">
            No tienes reservas próximas.
          </div>
        ) : (
          <div className="divide-y divide-[var(--color-dark-border)]">
            {upcoming.map((r) => (
              <div key={r.id} className="px-6 py-4 flex items-center justify-between">
                <div>
                  <p className="font-medium text-white">
                    {r.classSlot?.dayName} — {r.classSlot?.startTime} a {r.classSlot?.endTime}
                  </p>
                  <p className="text-sm text-gray-400 mt-0.5">
                    📍 {r.classSlot?.venue} • {formatDate(r.date)}
                  </p>
                  {r.classSlot?.categories?.length ? (
                    <div className="flex gap-1 mt-1">
                      {r.classSlot.categories.map((cat) => (
                        <CategoryBadge key={cat} category={cat} />
                      ))}
                    </div>
                  ) : null}
                </div>
                <button
                  onClick={() => handleCancel(r.id)}
                  className="text-red-400 hover:text-red-300 text-sm font-medium px-3 py-1.5 rounded-lg hover:bg-red-500/10 transition-colors"
                >
                  Cancelar
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Past */}
      {past.length > 0 && (
        <div className="bg-[var(--color-dark-surface)] rounded-xl border border-[var(--color-dark-border)] overflow-hidden">
          <div className="px-6 py-4 border-b border-[var(--color-dark-border)]">
            <h3 className="font-semibold text-gray-400">
              📋 Historial ({past.length})
            </h3>
          </div>
          <div className="divide-y divide-[var(--color-dark-border)]">
            {past.map((r) => (
              <div key={r.id} className="px-6 py-3 flex items-center justify-between opacity-70">
                <div>
                  <p className="font-medium text-gray-300">
                    {r.classSlot?.dayName} — {r.classSlot?.startTime} a {r.classSlot?.endTime}
                  </p>
                  <p className="text-sm text-gray-500">
                    📍 {r.classSlot?.venue} • {formatDate(r.date)}
                  </p>
                </div>
                <span className="text-xs bg-gray-600/50 text-gray-400 px-2.5 py-1 rounded-full">
                  Completada
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function formatDate(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length < 3) return dateStr || '—';
  const [year, month, day] = parts;
  return `${day}/${month}/${year}`;
}

function CategoryBadge({ category }: { category: Category }) {
  const colors: Record<Category, string> = {
    A: 'bg-red-500/20 text-red-300',
    B: 'bg-yellow-500/20 text-yellow-300',
    C: 'bg-[var(--color-neon-yellow)]/20 text-[var(--color-neon-yellow)]',
  };
  return (
    <span className={`text-xs px-1.5 py-0.5 rounded font-bold ${colors[category]}`}>
      {category}
    </span>
  );
}
