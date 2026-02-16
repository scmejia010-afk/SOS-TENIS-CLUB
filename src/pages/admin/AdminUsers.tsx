import { useState, useEffect, useCallback } from 'react';
import type { User, Category, PlanType, Role, ClassSlot } from '@/types';
import { supabase } from '@/lib/supabase';
import { assignClassPackage, getClassSlots } from '@/services/reservations';

// Helper to get labels
const getCategoryLabel = (c: Category) => `Categoría ${c}`;

export default function AdminUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching users:', error);
    } else {
      // Map Supabase profiles to User type
      const mappedUsers: User[] = (data || []).map((p) => ({
        id: p.id,
        email: p.email,
        fullName: p.name || 'Sin nombre',
        phone: p.phone || '',
        category: p.category as Category,
        role: p.role as Role,
        plan: p.plan as PlanType,
        credits: p.credits || 0, // Map credits
        createdAt: p.created_at,
        passwordHash: '',
        planClassesUsed: 0,
        planMonth: new Date().getMonth() + 1,
        planYear: new Date().getFullYear(),
      }));
      setUsers(mappedUsers);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const filteredUsers = users.filter((u) => {
    if (filterCategory !== 'ALL' && u.category !== filterCategory) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Gestión de Usuarios</h2>
          <p className="text-gray-400 mt-1">{users.length} usuarios registrados</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 bg-[var(--color-neon-yellow)] hover:bg-[var(--color-neon-hover)] text-black px-4 py-2.5 rounded-lg font-bold transition-colors shadow-lg shadow-[rgba(204,255,0,0.15)]"
        >
          ➕ Crear usuario
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          placeholder="Buscar por nombre, email o teléfono..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-1 px-4 py-3 bg-[var(--color-dark-surface)] border border-[var(--color-dark-border)] rounded-xl text-white focus:ring-2 focus:ring-[var(--color-neon-yellow)] outline-none placeholder-gray-600"
        />
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="px-4 py-3 bg-[var(--color-dark-surface)] border border-[var(--color-dark-border)] rounded-xl text-white focus:ring-2 focus:ring-[var(--color-neon-yellow)] outline-none"
        >
          <option value="ALL">Todas las categorías</option>
          <option value="A">Categoría A</option>
          <option value="B">Categoría B</option>
          <option value="C">Categoría C</option>
        </select>
      </div>

      {/* Users Table */}
      <div className="bg-[var(--color-dark-surface)] rounded-xl border border-[var(--color-dark-border)] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[var(--color-dark-bg)] border-b border-[var(--color-dark-border)]">
              <tr>
                <th className="px-4 py-4 font-semibold text-gray-300">Nombre</th>
                <th className="px-4 py-4 font-semibold text-gray-300">Email</th>
                <th className="px-4 py-4 font-semibold text-gray-300">Teléfono</th>
                <th className="px-4 py-4 font-semibold text-gray-300 text-center">Créditos</th>
                <th className="px-4 py-4 font-semibold text-gray-300 text-center">Categoría</th>
                <th className="px-4 py-4 font-semibold text-gray-300 text-center">Rol</th>
                <th className="px-4 py-4 font-semibold text-gray-300 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-dark-border)]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-gray-400">
                    Cargando usuarios...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-gray-500">
                    No se encontraron usuarios.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-[var(--color-dark-bg)]/50 transition-colors">
                    <td className="px-4 py-4 font-medium text-white">{user.fullName}</td>
                    <td className="px-4 py-4 text-gray-400">{user.email}</td>
                    <td className="px-4 py-4 text-gray-400">{user.phone || '-'}</td>
                    <td className="px-4 py-4 text-center">
                      <span className={`text-xs px-2 py-1 rounded font-bold ${user.credits > 0 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                        {user.credits} Disponibles
                      </span>
                    </td>
                    <td className="px-4 py-4 text-center">
                      <CategoryBadge category={user.category} />
                    </td>
                    <td className="px-4 py-4 text-center">
                      <span
                        className={`text-xs px-2 py-1 rounded font-bold uppercase ${user.role === 'ADMIN'
                          ? 'bg-[var(--color-neon-yellow)] text-black'
                          : 'bg-gray-700 text-gray-300'
                          }`}
                      >
                        {user.role === 'ADMIN' ? 'Admin' : 'Jugador'}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-center">
                      <button
                        onClick={() => setEditingUser(user)}
                        className="text-[var(--color-neon-yellow)] hover:text-white text-xs font-bold uppercase tracking-wide px-2 py-1 border border-[var(--color-neon-yellow)] rounded hover:bg-[var(--color-neon-yellow)] hover:text-black transition-all"
                      >
                        Gestionar
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <CreateUserModal
          onClose={() => setShowCreateModal(false)}
          onCreated={() => {
            fetchUsers();
            setShowCreateModal(false);
          }}
        />
      )}

      {/* Edit Modal / Assign Package */}
      {editingUser && (
        <EditUserModal
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onUpdated={() => {
            fetchUsers();
            setEditingUser(null);
          }}
        />
      )}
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

// ─── Create Modal ───
// (Kept as is, mostly)
function CreateUserModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    password: '',
    category: 'C',
    role: 'USER',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { data, error: rpcError } = await supabase.rpc('create_new_user', {
      email: form.email,
      password: form.password,
      full_name: form.fullName,
      phone: form.phone,
      category: form.category,
      role: form.role,
    });

    if (rpcError) {
      console.error('Error creating user:', rpcError);
      setError(rpcError.message || 'Error al crear usuario. Verifica que seas Admin.');
    } else {
      onCreated();
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[var(--color-dark-surface)] border border-[var(--color-dark-border)] rounded-xl shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
        <h3 className="text-xl font-bold text-white mb-6">Crear Nuevo Usuario</h3>

        {error && (
          <div className="mb-4 bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-2 rounded-lg text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">Nombre Completo</label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-3 py-2 bg-[var(--color-dark-bg)] border border-[var(--color-dark-border)] rounded-lg text-white focus:ring-1 focus:ring-[var(--color-neon-yellow)] outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">Teléfono</label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 bg-[var(--color-dark-bg)] border border-[var(--color-dark-border)] rounded-lg text-white focus:ring-1 focus:ring-[var(--color-neon-yellow)] outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 bg-[var(--color-dark-bg)] border border-[var(--color-dark-border)] rounded-lg text-white focus:ring-1 focus:ring-[var(--color-neon-yellow)] outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">Contraseña</label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full px-3 py-2 bg-[var(--color-dark-bg)] border border-[var(--color-dark-border)] rounded-lg text-white focus:ring-1 focus:ring-[var(--color-neon-yellow)] outline-none"
              placeholder="Mínimo 6 caracteres"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Categoría</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 bg-[var(--color-dark-bg)] border border-[var(--color-dark-border)] rounded-lg text-white focus:ring-1 focus:ring-[var(--color-neon-yellow)] outline-none"
              >
                <option value="A">Categoría A</option>
                <option value="B">Categoría B</option>
                <option value="C">Categoría C</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Rol</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full px-3 py-2 bg-[var(--color-dark-bg)] border border-[var(--color-dark-border)] rounded-lg text-white focus:ring-1 focus:ring-[var(--color-neon-yellow)] outline-none"
              >
                <option value="USER">Jugador</option>
                <option value="ADMIN">Administrador</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-[var(--color-neon-yellow)] text-black font-bold px-6 py-2 rounded-lg hover:bg-[var(--color-neon-hover)] transition-colors disabled:opacity-50"
            >
              {loading ? 'Creando...' : 'Crear Usuario'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Edit Modal / Assign Package ───

function EditUserModal({
  user,
  onClose,
  onUpdated,
}: {
  user: User;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const [tab, setTab] = useState<'info' | 'package'>('info'); // Tabs

  // Edit Profile Form
  const [form, setForm] = useState({
    fullName: user.fullName,
    phone: user.phone,
    category: user.category,
    role: user.role,
  });
  const [saving, setSaving] = useState(false);

  // Package Form
  const [creditsToAdd, setCreditsToAdd] = useState(8);
  const [selectedSlotIds, setSelectedSlotIds] = useState<string[]>([]);
  const [slots, setSlots] = useState<ClassSlot[]>([]);
  const [assigning, setAssigning] = useState(false);
  const [assignResult, setAssignResult] = useState<any>(null);

  useEffect(() => {
    // Load slots for auto-assignment if package tab is active
    if (tab === 'package' && slots.length === 0) {
      getClassSlots().then(setSlots);
    }
  }, [tab]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const updates = {
      name: form.fullName,
      phone: form.phone,
      category: form.category,
      role: form.role,
    };

    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id);

    if (error) {
      alert('Error updating user: ' + error.message);
    } else {
      onUpdated();
    }
    setSaving(false);
  };

  const toggleSlotObj = (slotId: string) => {
    setSelectedSlotIds(prev =>
      prev.includes(slotId) ? prev.filter(id => id !== slotId) : [...prev, slotId]
    );
  };

  const handleAssignPackage = async () => {
    setAssigning(true);
    const res = await assignClassPackage(user.id, creditsToAdd, selectedSlotIds);
    setAssignResult(res);
    setAssigning(false);
    if (res.success) {
      setTimeout(() => {
        onUpdated(); // Refresh parent
      }, 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[var(--color-dark-surface)] border border-[var(--color-dark-border)] rounded-xl shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">

        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-white">Gestionar: {user.fullName}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white">✕</button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[var(--color-dark-border)] mb-6">
          <button
            onClick={() => setTab('info')}
            className={`flex-1 py-2 font-medium text-sm border-b-2 transition-colors ${tab === 'info' ? 'border-[var(--color-neon-yellow)] text-[var(--color-neon-yellow)]' : 'border-transparent text-gray-400'}`}
          >
            Datos Personales
          </button>
          <button
            onClick={() => setTab('package')}
            className={`flex-1 py-2 font-medium text-sm border-b-2 transition-colors ${tab === 'package' ? 'border-[var(--color-neon-yellow)] text-[var(--color-neon-yellow)]' : 'border-transparent text-gray-400'}`}
          >
            Asignar Paquete/Clases
          </button>
        </div>

        {tab === 'info' ? (
          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Nombre</label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-3 py-2 bg-[var(--color-dark-bg)] border border-[var(--color-dark-border)] rounded-lg text-white focus:ring-1 focus:ring-[var(--color-neon-yellow)] outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Teléfono</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 bg-[var(--color-dark-bg)] border border-[var(--color-dark-border)] rounded-lg text-white focus:ring-1 focus:ring-[var(--color-neon-yellow)] outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Categoría</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value as Category })}
                  className="w-full px-3 py-2 bg-[var(--color-dark-bg)] border border-[var(--color-dark-border)] rounded-lg text-white focus:ring-1 focus:ring-[var(--color-neon-yellow)] outline-none"
                >
                  <option value="A">Categoría A</option>
                  <option value="B">Categoría B</option>
                  <option value="C">Categoría C</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Rol</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
                  className="w-full px-3 py-2 bg-[var(--color-dark-bg)] border border-[var(--color-dark-border)] rounded-lg text-white focus:ring-1 focus:ring-[var(--color-neon-yellow)] outline-none"
                >
                  <option value="USER">Jugador</option>
                  <option value="ADMIN">Administrador</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <button
                type="submit"
                disabled={saving}
                className="bg-gray-700 text-white font-bold px-6 py-2 rounded-lg hover:bg-gray-600 transition-colors"
              >
                {saving ? 'Guardando...' : 'Guardar Cambios'}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-6">
            <div className="bg-[var(--color-dark-bg)] p-4 rounded-xl border border-[var(--color-dark-border)]">
              <p className="text-sm text-gray-400 mb-1">Créditos actuales:</p>
              <p className="text-2xl font-bold text-white">{user.credits} clases</p>
            </div>

            <div className="space-y-4">
              <h4 className="font-bold text-white">Nuevo Paquete</h4>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Cantidad de Clases (Créditos)</label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={creditsToAdd}
                  onChange={(e) => setCreditsToAdd(parseInt(e.target.value))}
                  className="w-full px-3 py-2 bg-[var(--color-dark-bg)] border border-[var(--color-dark-border)] rounded-lg text-white focus:ring-1 focus:ring-[var(--color-neon-yellow)] outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">
                  Auto-agendar Clases Fijas (Opcional)
                </label>
                <p className="text-xs text-gray-500 mb-3">
                  Selecciona los horarios que deseas reservar automáticamente para usar los {creditsToAdd} créditos disponibles (ej. Lunes 7am y Jueves 7am).
                </p>

                <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto border border-[var(--color-dark-border)] rounded-lg p-2 bg-[var(--color-dark-bg)]">
                  {slots
                    .filter(s => s.categories.includes(user.category)) // Filter by user category
                    .sort((a, b) => {
                      // Sort by day then time
                      if (a.dayOfWeek !== b.dayOfWeek) return a.dayOfWeek - b.dayOfWeek;
                      return a.startTime.localeCompare(b.startTime);
                    })
                    .map(slot => {
                      const isSelected = selectedSlotIds.includes(slot.id);
                      return (
                        <div
                          key={slot.id}
                          onClick={() => toggleSlotObj(slot.id)}
                          className={`flex items-center gap-3 p-2 rounded cursor-pointer transition-colors ${isSelected ? 'bg-[var(--color-neon-yellow)]/20 border border-[var(--color-neon-yellow)]' : 'hover:bg-gray-800 border border-transparent'}`}
                        >
                          <div className={`w-4 h-4 rounded border flex items-center justify-center ${isSelected ? 'bg-[var(--color-neon-yellow)] border-[var(--color-neon-yellow)]' : 'border-gray-500'}`}>
                            {isSelected && <span className="text-black text-xs font-bold">✓</span>}
                          </div>
                          <div className="text-sm">
                            <span className="text-white font-medium">{slot.dayName}</span>
                            <span className="text-gray-400 ml-2">{slot.startTime.slice(0, 5)} - {slot.venue}</span>
                          </div>
                        </div>
                      );
                    })}
                  {slots.filter(s => s.categories.includes(user.category)).length === 0 && (
                    <p className="text-gray-500 text-sm p-2 text-center">No hay clases disponibles para {user.category}</p>
                  )}
                </div>
                <div className="mt-2 text-xs text-gray-400 text-right">
                  {selectedSlotIds.length} horario(s) seleccionado(s)
                </div>
              </div>

              <div className="pt-4">
                <button
                  type="button"
                  onClick={handleAssignPackage}
                  disabled={assigning}
                  className="w-full bg-[var(--color-neon-yellow)] text-black font-bold px-6 py-3 rounded-lg hover:bg-[var(--color-neon-hover)] transition-colors disabled:opacity-50"
                >
                  {assigning ? 'Asignando...' : `Asignar ${creditsToAdd} créditos ${selectedSlotIds.length > 0 ? '+ Reservar' : ''}`}
                </button>
              </div>

              {assignResult && (
                <div className={`p-4 rounded-xl text-sm border ${assignResult.success ? 'bg-lime-500/10 border-lime-500/50 text-lime-400' : 'bg-red-500/10 border-red-500/50 text-red-400'}`}>
                  {assignResult.success ? (
                    <>
                      <p className="font-bold">¡Paquete asignado!</p>
                      <p>Créditos restantes: {assignResult.creditsRemaining}</p>
                      {assignResult.booked > 0 && <p>Reservas automáticas creadas: {assignResult.booked}</p>}
                    </>
                  ) : (
                    <p>Error: {assignResult.error}</p>
                  )}
                </div>
              )}

            </div>
          </div>
        )}

      </div>
    </div>
  );
}
