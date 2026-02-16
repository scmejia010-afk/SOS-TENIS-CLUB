import { CLASS_SCHEDULE } from '@/data/classSchedule';
import type { Category } from '@/types';

export default function AdminCalendar() {
  const days = [
    { dayOfWeek: 1, name: 'Lunes' },
    { dayOfWeek: 2, name: 'Martes' },
    { dayOfWeek: 3, name: 'Miércoles' },
    { dayOfWeek: 4, name: 'Jueves' },
    { dayOfWeek: 5, name: 'Viernes' },
    { dayOfWeek: 6, name: 'Sábado' },
    { dayOfWeek: 0, name: 'Domingo' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Calendario de Clases</h2>
        <p className="text-gray-500 mt-1">
          Horarios fijos semanales del club. Sábados y domingos no tienen clases.
        </p>
      </div>

      {/* Leyenda de categorías */}
      <div className="flex flex-wrap gap-4">
        {(['A', 'B', 'C'] as const).map((cat) => (
          <div key={cat} className="flex items-center gap-2">
            <span
              className={`w-4 h-4 rounded-full ${
                cat === 'A' ? 'bg-red-400' : cat === 'B' ? 'bg-yellow-400' : 'bg-green-400'
              }`}
            />
            <span className="text-sm text-gray-600">Categoría {cat}</span>
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {days.map((day) => {
          const classes = CLASS_SCHEDULE.filter((c) => c.dayOfWeek === day.dayOfWeek);
          const isWeekend = day.dayOfWeek === 0 || day.dayOfWeek === 6;

          return (
            <div
              key={day.dayOfWeek}
              className={`rounded-xl border shadow-sm overflow-hidden ${
                isWeekend
                  ? 'bg-gray-100 border-gray-200 opacity-60'
                  : 'bg-white border-gray-200'
              }`}
            >
              <div
                className={`px-4 py-3 font-semibold text-sm ${
                  isWeekend
                    ? 'bg-gray-200 text-gray-500'
                    : 'bg-emerald-600 text-white'
                }`}
              >
                {day.name}
                {isWeekend && (
                  <span className="ml-2 text-xs font-normal">(Sin reservas)</span>
                )}
              </div>

              <div className="p-3 space-y-3 min-h-[120px]">
                {isWeekend ? (
                  <div className="flex items-center justify-center h-full py-6">
                    <p className="text-gray-400 text-sm text-center">
                      🚫 No se permiten<br />reservas
                    </p>
                  </div>
                ) : classes.length === 0 ? (
                  <p className="text-gray-400 text-sm text-center py-6">Sin clases</p>
                ) : (
                  classes.map((cls) => (
                    <ClassCard key={cls.id} cls={cls} />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Table view */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="font-semibold text-gray-800">Vista detallada de horarios</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-3 font-semibold text-gray-700">Día</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-700">Horario</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-700">Categoría</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-700">Sede / Cancha</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-700">Capacidad</th>
              </tr>
            </thead>
            <tbody>
              {CLASS_SCHEDULE.map((cls) => (
                <tr key={cls.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{cls.dayName}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {cls.startTime} – {cls.endTime}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex justify-center gap-1">
                      {cls.categories.map((cat) => (
                        <CategoryBadge key={cat} category={cat} />
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{cls.venue}</td>
                  <td className="px-4 py-3 text-center text-gray-500">{cls.capacity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ClassCard({ cls }: { cls: typeof CLASS_SCHEDULE[0] }) {
  return (
    <div className="bg-gray-50 rounded-lg p-3 border border-gray-100">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-semibold text-gray-800">
          {cls.startTime} – {cls.endTime}
        </span>
        <div className="flex gap-1">
          {cls.categories.map((cat) => (
            <CategoryBadge key={cat} category={cat} />
          ))}
        </div>
      </div>
      <p className="text-xs text-gray-500">📍 {cls.venue}</p>
    </div>
  );
}

function CategoryBadge({ category }: { category: Category }) {
  const colors: Record<Category, string> = {
    A: 'bg-red-100 text-red-700',
    B: 'bg-yellow-100 text-yellow-700',
    C: 'bg-green-100 text-green-700',
  };
  return (
    <span className={`text-xs px-1.5 py-0.5 rounded font-bold ${colors[category]}`}>
      {category}
    </span>
  );
}
