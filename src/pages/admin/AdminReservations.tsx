
import { useState, useCallback, useEffect } from 'react';
import { getAllReservations, cancelReservation, getUpcomingWeekDates, toLocalDateStr } from '@/services/reservations';
import { useAuth } from '@/context/AuthContext';
import type { Category, Reservation, ClassSlot } from '@/types';

type WeekIndex = 0 | 1;

export default function AdminReservations() {
  const { session } = useAuth();
  const [reservations, setReservations] = useState<(Reservation & { classSlot?: ClassSlot; userName?: string; userCategory?: string })[]>([]);
  const [filterCategory, setFilterCategory] = useState<Category | 'ALL'>('ALL');
  const [selectedWeek, setSelectedWeek] = useState<WeekIndex>(0);
  const [loading, setLoading] = useState(true);

  const fetchReservations = useCallback(async () => {
    setLoading(true);
    const data = await getAllReservations();
    setReservations(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchReservations();
  }, [fetchReservations]);

  const weekDates = getUpcomingWeekDates();
  const currentWeekDates = weekDates.filter((_, i) => (selectedWeek === 0 ? i < 5 : i >= 5));

  const handleCancel = async (id: string) => {
    if (!confirm('¿Cancelar esta reserva?')) return;
    const result = await cancelReservation(id);
    if (result.success) fetchReservations();
    else alert(result.error);
  };

  const toLocalYMD = (dateStr: string) => {
    // dateStr from DB is YYYY-MM-DD usually.
    return dateStr;
  }

  const getReservationsForDate = (date: string) => {
    return reservations
      .filter((r) => {
        if (r.date !== date) return false;
        if (filterCategory !== 'ALL' && r.userCategory !== filterCategory) return false;
        return true;
      })
      .sort((a, b) => {
        const timeA = a.classSlot?.startTime || '';
        const timeB = b.classSlot?.startTime || '';
        return timeA.localeCompare(timeB);
      });
  };

  const todayLocal = toLocalDateStr(new Date());

  // Helper to format
  const formatDayNumber = (dateStr: string) => {
    const [, , day] = dateStr.split('-');
    return day;
  };

  const formatMonthShort = (dateStr: string) => {
    const [, month] = dateStr.split('-');
    const m = parseInt(month || '1', 10);
    const months = ['', 'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    return months[m] || '';
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h2 className="text-2xl font-bold text-white">Reservas del Club</h2>
        <p className="text-gray-400 mt-1">{reservations.length} reservas en total</p>
      </div>

      {/* Selector de semana + filtro categoría */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex gap-3">
          <button
            onClick={() => setSelectedWeek(0)}
            className={`py-3 px-6 rounded-xl font-semibold transition-all active:scale-[0.98] ${selectedWeek === 0
                ? 'bg-[var(--color-neon-yellow)] text-black shadow-lg shadow-[rgba(204,255,0,0.15)] scale-[1.02]'
                : 'bg-[var(--color-dark-surface)] text-gray-400 hover:bg-[var(--color-dark-border)] border border-[var(--color-dark-border)]'
              }`}
          >
            Esta semana
          </button>
          <button
            onClick={() => setSelectedWeek(1)}
            className={`py-3 px-6 rounded-xl font-semibold transition-all active:scale-[0.98] ${selectedWeek === 1
                ? 'bg-[var(--color-neon-yellow)] text-black shadow-lg shadow-[rgba(204,255,0,0.15)] scale-[1.02]'
                : 'bg-[var(--color-dark-surface)] text-gray-400 hover:bg-[var(--color-dark-border)] border border-[var(--color-dark-border)]'
              }`}
          >
            Próxima semana
          </button>
        </div>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value as Category | 'ALL')}
          className="px-4 py-2 bg-[var(--color-dark-surface)] border border-[var(--color-dark-border)] rounded-lg text-white focus:ring-1 focus:ring-[var(--color-neon-yellow)] outline-none"
        >
          <option value="ALL">Todas las categorías</option>
          <option value="A">Categoría A</option>
          <option value="B">Categoría B</option>
          <option value="C">Categoría C</option>
        </select>
      </div>

      {/* Calendario semanal */}
      <div className="bg-[var(--color-dark-surface)] rounded-2xl border border-[var(--color-dark-border)] shadow-sm overflow-hidden">
        <div className="bg-[var(--color-dark-bg)] px-6 py-4 border-l-4 border-[var(--color-neon-yellow)]">
          <h3 className="text-white font-semibold text-lg">Calendario semanal</h3>
          <p className="text-gray-400 text-sm mt-0.5">
            Reservas por día. Haz clic en "Cancelar" para eliminar una reserva.
          </p>
        </div>
        <div className="p-4 sm:p-6 overflow-x-auto">
          {loading ? (
            <div className="p-8 text-center text-gray-500">Cargando reservas...</div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 min-w-[480px]">
              {currentWeekDates.map((dayData) => {
                const isPast = dayData.date < todayLocal;
                const dayReservations = getReservationsForDate(dayData.date);

                return (
                  <div
                    key={dayData.date}
                    className={`rounded-xl border transition-all ${isPast
                        ? 'bg-[var(--color-dark-bg)] border-[var(--color-dark-border)] opacity-50'
                        : 'bg-[var(--color-dark-bg)] border-[var(--color-dark-border)] hover:border-[var(--color-neon-yellow)]/30'
                      }`}
                  >
                    {/* Cabecera del día */}
                    <div
                      className={`px-4 py-3 rounded-t-xl ${isPast
                          ? 'bg-[var(--color-dark-border)] text-gray-500'
                          : 'bg-[var(--color-dark-surface)] text-white border-b border-[var(--color-dark-border)]'
                        }`}
                    >
                      <div className="text-xs uppercase font-medium opacity-70">
                        {dayData.dayName}
                      </div>
                      <div className="text-xl font-bold mt-0.5">
                        {formatDayNumber(dayData.date)} {formatMonthShort(dayData.date)}
                      </div>
                      <div className="text-xs mt-1 opacity-90 text-[var(--color-neon-yellow)]">
                        {dayReservations.length} reserva{dayReservations.length !== 1 ? 's' : ''}
                      </div>
                    </div>

                    {/* Reservas del día */}
                    <div className="p-3 space-y-3 min-h-[80px]">
                      {dayReservations.length === 0 ? (
                        <p className="text-sm text-gray-600 text-center py-4">Sin reservas</p>
                      ) : (
                        dayReservations.map((r) => (
                          <div
                            key={r.id}
                            className="rounded-lg p-3 bg-[var(--color-dark-surface)] border border-[var(--color-dark-border)] hover:border-[var(--color-neon-yellow)] transition-all group"
                          >
                            <p className="font-semibold text-white text-sm truncate" title={r.userName}>
                              {r.userName || 'N/A'}
                            </p>
                            {r.classSlot && (
                              <p className="text-xs text-gray-400 mt-1 font-medium">
                                {r.classSlot.startTime.slice(0, 5)} – {r.classSlot.endTime.slice(0, 5)}
                              </p>
                            )}
                            <p className="text-xs text-gray-500 mt-1 truncate" title={r.classSlot?.venue}>
                              📍 {r.classSlot?.venue || 'N/A'}
                            </p>
                            <div className="flex items-center justify-between mt-2 gap-1">
                              {r.userCategory && (
                                <CategoryBadge category={r.userCategory as Category} />
                              )}
                              <button
                                onClick={() => handleCancel(r.id)}
                                className="text-red-500 hover:text-red-400 text-xs font-medium px-2 py-1 rounded hover:bg-red-500/10 transition-colors opacity-0 group-hover:opacity-100"
                              >
                                Cancelar
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function CategoryBadge({ category }: { category: Category }) {
  const style = category === 'A' ? 'text-red-400 border-red-400' : category === 'B' ? 'text-yellow-400 border-yellow-400' : 'text-green-400 border-green-400';
  return (
    <span className={`text-xs px-2 py-0.5 rounded border ${style} bg-transparent font-bold`}>
      {category}
    </span>
  );
}
