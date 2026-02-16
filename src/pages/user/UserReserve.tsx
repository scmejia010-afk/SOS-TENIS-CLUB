
import { useState, useCallback, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  getClassSlots,
  createReservation,
  cancelReservation,
  getUserReservations,
  getUpcomingWeekDates,
  toLocalDateStr,
} from '@/services/reservations';
import type { ClassSlot, Reservation, PlanType } from '@/types';

type WeekIndex = 0 | 1;

export default function UserReserve() {
  const { session } = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [selectedWeek, setSelectedWeek] = useState<WeekIndex>(0);

  // State for data
  const [availableClasses, setAvailableClasses] = useState<ClassSlot[]>([]);
  const [existingReservations, setExistingReservations] = useState<Reservation[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Derived state for plan limit visualization could be added here if we fetch usage
  // For now, we rely on the service to return error if limit reached.

  const refresh = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    if (!session?.userId) return;

    const loadData = async () => {
      setLoadingData(true);
      try {
        const [slots, userRes] = await Promise.all([
          getClassSlots(),
          getUserReservations(session.userId)
        ]);

        // Filter slots based on user category
        const userCat = session.role === 'ADMIN' ? 'A' : (session as any).category || 'C'; // Fallback
        // Actually session should have category if we mapped it correctly in AuthContext.
        // Let's assume AuthContext session has extra fields or we fetch user profile? 
        // AuthContext session currently has: userId, email, fullName, role.
        // We need 'category' and 'plan' in session or fetch them. 
        // The previous AuthContext fetchProfile included them but maybe type definition didn't?
        // Let's double check session type.

        // For filtering simplicity, we will show all matching slots.
        // If session doesn't have category, we might need to fetch profile.
        // But let's assume valid user has category.

        // We will fetch profile inside hook to be sure about plan and category?
        // Or better, update AuthContext to include them. 
        // For now, let's just filter by what we know or show all and let service validate.

        // Filtering by category locally for better UX:
        // We need to fetch the user profile to know the plan and category if not in session.
        // But for speed, let's just use what we have. 
        // If we don't know category, show all? No, that's bad.
        // Let's rely on the service validation for now, BUT for UI we need to know.

        setAvailableClasses(slots);
        setExistingReservations(userRes);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingData(false);
      }
    };

    loadData();
  }, [session, refreshKey]);

  // We need to know user category to filter classes!
  // And user plan to show limits.
  // The session object in AuthContext needs to be rich enough.
  // Let's inspect session object in AuthContext.

  // ... Assuming session has it or we can't filter UI properly.
  // If not, we should fetch profile here.

  // Let's fetch profile just in case to be safe and accurate
  const [userProfile, setUserProfile] = useState<any>(null);

  useEffect(() => {
    if (!session?.userId) return;
    import('@/lib/supabase').then(({ supabase }) => {
      supabase.from('profiles').select('*').eq('id', session.userId).single().then(({ data }) => {
        if (data) setUserProfile(data);
      });
    });
  }, [session]);

  if (!userProfile) {
    return <div className="p-8 text-center text-gray-400">Cargando perfil...</div>;
  }

  const category = userProfile?.category;
  const plan = userProfile?.plan;
  const credits = userProfile?.credits || 0;

  // Filter slots for UI
  const filteredClasses = availableClasses.filter(c => {
    // If Admin, show all. If user, filter by category
    if (session?.role === 'ADMIN') return true;
    return c.categories.includes(category);
  });

  const handleCancel = async (reservationId: string) => {
    // Strict policy warning
    if (!confirm('POLÍTICA DE CANCELACIÓN:\n\n• Más de 1h 15m antes: Se devuelve el crédito.\n• Menos de 1h 15m: PIERDES el crédito.\n\n¿Estás seguro de cancelar?')) return;

    setMessage(null);
    const result = await cancelReservation(reservationId);
    if (result.success) {
      setMessage({ type: 'success', text: 'Reserva procesada. Verifica tus créditos.' });
      refresh();
      // Reload profile to update credits
      if (session?.userId) {
        import('@/lib/supabase').then(({ supabase }) => {
          supabase.from('profiles').select('*').eq('id', session.userId).single().then(({ data }) => {
            if (data) setUserProfile(data);
          });
        });
      }
    } else {
      setMessage({ type: 'error', text: result.error || 'Error al cancelar.' });
    }
  };

  const handleReserve = async (classSlotId: string, date: string) => {
    setMessage(null);
    const result = await createReservation(session!.userId, classSlotId, date, plan);
    if (result.success) {
      setMessage({ type: 'success', text: '✅ ¡Reserva realizada con éxito!' });
      refresh();
      // Reload profile to update credits
      if (session?.userId) {
        import('@/lib/supabase').then(({ supabase }) => {
          supabase.from('profiles').select('*').eq('id', session.userId).single().then(({ data }) => {
            if (data) setUserProfile(data);
          });
        });
      }
    } else {
      setMessage({ type: 'error', text: result.error || 'Error al reservar.' });
    }
  };

  const weekDates = getUpcomingWeekDates();


  if (!plan && session?.role !== 'ADMIN') {
    return (
      <div className="space-y-4">
        <h2 className="text-2xl font-bold text-white">Reservar Clase</h2>
        <div className="bg-amber-500/10 border border-amber-500/50 rounded-xl p-6 text-center">
          <span className="text-4xl mb-3 block">⚠️</span>
          <p className="text-amber-400 font-medium">No tiene un plan activo</p>
          <p className="text-amber-200/70 text-sm mt-2">
            Contacte al administrador para comprar un paquete de clases.
          </p>
        </div>
      </div>
    );
  }

  // ... (keep helper functions)

  const currentWeekDates = weekDates.filter((_, i) => (selectedWeek === 0 ? i < 5 : i >= 5));
  const todayLocal = toLocalDateStr(new Date());

  // Helpers...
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
  const getClassesForDate = (date: { date: string; dayOfWeek: number }) => {
    return filteredClasses.filter((c) => c.dayOfWeek === date.dayOfWeek);
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Reservar Clase</h2>
          <p className="text-gray-400 mt-1">
            Categoría {category}
          </p>
        </div>
        <div className="bg-[var(--color-dark-surface)] px-5 py-3 rounded-xl border border-[var(--color-dark-border)] flex items-center gap-3">
          <div className="text-right">
            <p className="text-xs text-gray-400 uppercase tracking-wider font-bold">Créditos</p>
            <p className={`text-2xl font-bold ${credits > 0 ? 'text-[var(--color-neon-yellow)]' : 'text-red-500'}`}>
              {credits}
            </p>
          </div>
          <div className={`w-3 h-3 rounded-full ${credits > 0 ? 'bg-[var(--color-neon-yellow)] shadow-[0_0_10px_var(--color-neon-yellow)]' : 'bg-red-500'}`} />
        </div>
      </div>

      {message && (
        <div
          className={`px-4 py-3 rounded-xl text-sm border ${message.type === 'success'
            ? 'bg-lime-500/10 border-lime-500/50 text-lime-400'
            : 'bg-red-500/10 border-red-500/50 text-red-400'
            }`}
        >
          {message.text}
        </div>
      )}

      {/* Selector de semana */}
      <div className="flex gap-3">
        {/* ... (keep buttons) */}
        <button
          onClick={() => setSelectedWeek(0)}
          className={`flex-1 sm:flex-none py-3 px-6 rounded-xl font-semibold transition-all active:scale-[0.98] ${selectedWeek === 0
            ? 'bg-[var(--color-neon-yellow)] text-black shadow-lg shadow-[rgba(204,255,0,0.15)] scale-[1.02]'
            : 'bg-[var(--color-dark-surface)] text-gray-400 hover:bg-[var(--color-dark-border)] border border-[var(--color-dark-border)]'
            }`}
        >
          Esta semana
        </button>
        <button
          onClick={() => setSelectedWeek(1)}
          className={`flex-1 sm:flex-none py-3 px-6 rounded-xl font-semibold transition-all active:scale-[0.98] ${selectedWeek === 1
            ? 'bg-[var(--color-neon-yellow)] text-black shadow-lg shadow-[rgba(204,255,0,0.15)] scale-[1.02]'
            : 'bg-[var(--color-dark-surface)] text-gray-400 hover:bg-[var(--color-dark-border)] border border-[var(--color-dark-border)]'
            }`}
        >
          Próxima semana
        </button>
      </div>

      {/* Calendario semanal */}
      <div className="bg-[var(--color-dark-surface)] rounded-2xl border border-[var(--color-dark-border)] shadow-sm overflow-hidden">
        <div className="bg-[var(--color-dark-bg)] px-6 py-4 border-l-4 border-[var(--color-neon-yellow)]">
          <h3 className="text-white font-semibold text-lg">Calendario semanal</h3>
          <p className="text-gray-400 text-sm mt-0.5">
            Clases disponibles (Lunes a Viernes).
          </p>
        </div>
        <div className="p-4 sm:p-6 overflow-x-auto">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 min-w-[480px]">
            {currentWeekDates.map((dayData) => {
              const isPast = dayData.date < todayLocal;
              const dayClasses = getClassesForDate(dayData);
              const hasClasses = dayClasses.length > 0;

              return (
                <div
                  key={dayData.date}
                  className={`rounded-xl border transition-all ${isPast
                    ? 'bg-[var(--color-dark-bg)] border-[var(--color-dark-border)] opacity-50'
                    : 'bg-[var(--color-dark-bg)] border-[var(--color-dark-border)] hover:border-[var(--color-neon-yellow)]/50'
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
                  </div>

                  {/* Clases del día */}
                  <div className="p-3 space-y-3 min-h-[80px]">
                    {!hasClasses ? (
                      <p className="text-sm text-gray-600 text-center py-4">
                        Sin clases
                      </p>
                    ) : (
                      dayClasses.map((cls) => {
                        const reservation = existingReservations.find(
                          (r) => r.classSlotId === cls.id && r.date === dayData.date
                        );
                        const reserved = !!reservation;

                        return (
                          <div
                            key={`${cls.id}-${dayData.date}`}
                            className={`rounded-lg p-3 transition-all border ${reserved
                              ? 'bg-[var(--color-neon-yellow)]/10 border-[var(--color-neon-yellow)]'
                              : isPast
                                ? 'bg-[var(--color-dark-surface)] border-[var(--color-dark-border)]'
                                : 'bg-[var(--color-dark-surface)] border-[var(--color-dark-border)] hover:border-[var(--color-neon-yellow)]'
                              }`}
                          >
                            <div className="text-sm font-bold text-white">
                              {cls.startTime.slice(0, 5)} – {cls.endTime.slice(0, 5)}
                            </div>
                            <p className="text-xs text-gray-400 mt-1 truncate" title={cls.venue}>
                              📍 {cls.venue}
                            </p>
                            <div className="mt-3">
                              {reserved ? (
                                <div className="flex flex-col gap-2">
                                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[var(--color-neon-yellow)] text-black text-xs font-bold justify-center">
                                    ✓ Reservado
                                  </span>
                                  {!isPast && (
                                    <button
                                      onClick={() => reservation && handleCancel(reservation.id)}
                                      className="text-red-400 hover:text-red-300 text-xs font-medium py-1 transition-colors"
                                    >
                                      Cancelar
                                    </button>
                                  )}
                                </div>
                              ) : isPast ? (
                                <span className="text-xs text-gray-600 block text-center">No disponible</span>
                              ) : (
                                <button
                                  onClick={() => handleReserve(cls.id, dayData.date)}
                                  disabled={credits < 1}
                                  className={`w-full py-2 px-3 rounded-lg text-black text-sm font-bold transition-all active:scale-95 ${credits > 0
                                      ? 'bg-[var(--color-neon-yellow)] hover:bg-[var(--color-neon-hover)]'
                                      : 'bg-gray-600 cursor-not-allowed opacity-50'
                                    }`}
                                  title={credits < 1 ? 'Sin créditos disponibles' : 'Reservar clase'}
                                >
                                  {credits > 0 ? 'Reservar' : 'Sin créditos'}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>


    </div>
  );
}
