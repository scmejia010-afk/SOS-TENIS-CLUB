/**
 * Store persistente con localStorage.
 * Simula la base de datos (PostgreSQL/Prisma) del MVP.
 * Todas las operaciones incluyen validaciones de negocio.
 */

import type {
  User,
  Reservation,
  CreateUserDTO,
  UpdateUserDTO,
  Session,
  PlanType,
  Category,
} from '@/types';
import { CLASS_SCHEDULE } from '@/data/classSchedule';
import { hashPassword, verifyPassword } from './crypto';

const USERS_KEY = 'sos_tenis_users';
const RESERVATIONS_KEY = 'sos_tenis_reservations';
const SESSION_KEY = 'sos_tenis_session';

// ─── Helpers ───

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

/** Fecha en zona local YYYY-MM-DD (evita errores de UTC en otras zonas horarias). */
function toLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const day = d.getDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function loadUsers(): User[] {
  try {
    const data = localStorage.getItem(USERS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function saveUsers(users: User[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function loadReservations(): Reservation[] {
  try {
    const data = localStorage.getItem(RESERVATIONS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function saveReservations(reservations: Reservation[]): void {
  localStorage.setItem(RESERVATIONS_KEY, JSON.stringify(reservations));
}

// ─── Validaciones (simulan server-side) ───

export interface ValidationError {
  field: string;
  message: string;
}

function validateCreateUser(dto: CreateUserDTO): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!dto.fullName || dto.fullName.trim().length < 2) {
    errors.push({ field: 'fullName', message: 'El nombre completo es obligatorio (mínimo 2 caracteres).' });
  }
  if (!dto.phone || dto.phone.trim().length < 7) {
    errors.push({ field: 'phone', message: 'El teléfono es obligatorio (mínimo 7 dígitos).' });
  }
  if (!dto.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dto.email)) {
    errors.push({ field: 'email', message: 'El correo electrónico no es válido.' });
  }
  if (!dto.category || !['A', 'B', 'C'].includes(dto.category)) {
    errors.push({ field: 'category', message: 'La categoría debe ser A, B o C.' });
  }
  if (!dto.password || dto.password.length < 8) {
    errors.push({ field: 'password', message: 'La contraseña debe tener mínimo 8 caracteres.' });
  }

  // Verificar email único
  const users = loadUsers();
  if (users.some((u) => u.email.toLowerCase() === dto.email.toLowerCase())) {
    errors.push({ field: 'email', message: 'Ya existe un usuario con ese correo.' });
  }

  return errors;
}

// ─── Seed inicial ───

export async function seedAdminIfNeeded(): Promise<void> {
  const users = loadUsers();
  if (users.length === 0) {
    const hash = await hashPassword('admin123');
    const admin: User = {
      id: 'admin-001',
      fullName: 'Administrador S-O-S TENIS CLUB',
      phone: '3001234567',
      email: 'admin@sostenis.com',
      category: 'A',
      role: 'ADMIN',
      passwordHash: hash,
      plan: null,
      planClassesUsed: 0,
      planMonth: 0,
      planYear: 0,
      createdAt: new Date().toISOString(),
    };
    saveUsers([admin]);
  }
}

// ─── Auth Service ───

export async function login(
  email: string,
  password: string
): Promise<{ success: boolean; session?: Session; error?: string }> {
  if (!email || !password) {
    return { success: false, error: 'Email y contraseña son obligatorios.' };
  }

  const users = loadUsers();
  const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());

  if (!user) {
    return { success: false, error: 'Credenciales inválidas.' };
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    return { success: false, error: 'Credenciales inválidas.' };
  }

  const session: Session = {
    userId: user.id,
    role: user.role,
    email: user.email,
    fullName: user.fullName,
  };

  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return { success: true, session };
}

export function logout(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function getSession(): Session | null {
  try {
    const data = localStorage.getItem(SESSION_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

// ─── User CRUD ───

export async function createUser(
  dto: CreateUserDTO
): Promise<{ success: boolean; user?: User; errors?: ValidationError[] }> {
  const errors = validateCreateUser(dto);
  if (errors.length > 0) {
    return { success: false, errors };
  }

  const hash = await hashPassword(dto.password);
  const user: User = {
    id: generateId(),
    fullName: dto.fullName.trim(),
    phone: dto.phone.trim(),
    email: dto.email.trim().toLowerCase(),
    category: dto.category,
    role: dto.role || 'USER',
    passwordHash: hash,
    plan: null,
    planClassesUsed: 0,
    planMonth: 0,
    planYear: 0,
    createdAt: new Date().toISOString(),
  };

  const users = loadUsers();
  users.push(user);
  saveUsers(users);

  return { success: true, user };
}

export function getUsers(): User[] {
  return loadUsers();
}

export function getUserById(id: string): User | undefined {
  return loadUsers().find((u) => u.id === id);
}

export function updateUser(
  id: string,
  dto: UpdateUserDTO
): { success: boolean; errors?: ValidationError[] } {
  const users = loadUsers();
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) {
    return { success: false, errors: [{ field: 'id', message: 'Usuario no encontrado.' }] };
  }

  const errors: ValidationError[] = [];

  if (dto.fullName !== undefined && dto.fullName.trim().length < 2) {
    errors.push({ field: 'fullName', message: 'Nombre mínimo 2 caracteres.' });
  }
  if (dto.email !== undefined) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dto.email)) {
      errors.push({ field: 'email', message: 'Email no válido.' });
    }
    const existing = users.find(
      (u) => u.email.toLowerCase() === dto.email!.toLowerCase() && u.id !== id
    );
    if (existing) {
      errors.push({ field: 'email', message: 'Email ya en uso.' });
    }
  }
  if (dto.category !== undefined && !['A', 'B', 'C'].includes(dto.category)) {
    errors.push({ field: 'category', message: 'Categoría debe ser A, B o C.' });
  }
  if (dto.plan !== undefined && dto.plan !== null && !['MONTHLY_8', 'MONTHLY_4', 'PER_CLASS'].includes(dto.plan)) {
    errors.push({ field: 'plan', message: 'Plan no válido.' });
  }

  if (errors.length > 0) {
    return { success: false, errors };
  }

  if (dto.fullName !== undefined) users[idx].fullName = dto.fullName.trim();
  if (dto.phone !== undefined) users[idx].phone = dto.phone.trim();
  if (dto.email !== undefined) users[idx].email = dto.email.trim().toLowerCase();
  if (dto.category !== undefined) users[idx].category = dto.category;
  if (dto.role !== undefined) users[idx].role = dto.role;

  // Al cambiar plan: eliminar reservas del mes actual y auto-agendar si aplica
  if (dto.plan !== undefined) {
    removeUserReservationsForCurrentMonth(id);
    users[idx].plan = dto.plan;
    const now = new Date();
    users[idx].planMonth = now.getMonth() + 1;
    users[idx].planYear = now.getFullYear();

    if (dto.plan === 'MONTHLY_8' || dto.plan === 'MONTHLY_4') {
      const result = autoScheduleClassesForUser(id, dto.plan);
      users[idx].planClassesUsed = result.count;
    } else {
      users[idx].planClassesUsed = 0;
    }
  }

  saveUsers(users);

  // Actualizar sesión si es el usuario actual
  const session = getSession();
  if (session && session.userId === id) {
    session.fullName = users[idx].fullName;
    session.email = users[idx].email;
    session.role = users[idx].role;
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }

  return { success: true };
}

export function deleteUser(id: string): { success: boolean; error?: string } {
  const users = loadUsers();
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) {
    return { success: false, error: 'Usuario no encontrado.' };
  }
  // No permitir eliminar al admin principal
  if (users[idx].id === 'admin-001') {
    return { success: false, error: 'No se puede eliminar al administrador principal.' };
  }

  users.splice(idx, 1);
  saveUsers(users);

  // Eliminar reservas del usuario
  const reservations = loadReservations().filter((r) => r.userId !== id);
  saveReservations(reservations);

  return { success: true };
}

// ─── Reservations ───

export function getClassSchedule() {
  return CLASS_SCHEDULE;
}

/**
 * Obtiene las clases disponibles para un usuario según su categoría.
 * Solo devuelve clases de lunes a viernes que coincidan con la categoría del usuario.
 */
export function getAvailableClassesForUser(userId: string): typeof CLASS_SCHEDULE {
  const user = getUserById(userId);
  if (!user) return [];
  return CLASS_SCHEDULE.filter((cls) => cls.categories.includes(user.category));
}

/**
 * Obtiene las fechas de la semana actual (lunes a viernes) para reservas.
 */
export function getCurrentWeekDates(): { date: string; dayOfWeek: number; dayName: string }[] {
  const today = new Date();
  const currentDay = today.getDay(); // 0=Dom, 1=Lun...
  const monday = new Date(today);
  // Ajustar al lunes de esta semana
  const diff = currentDay === 0 ? -6 : 1 - currentDay;
  monday.setDate(today.getDate() + diff);

  const dates: { date: string; dayOfWeek: number; dayName: string }[] = [];
  const dayNames = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

  for (let i = 0; i < 5; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    dates.push({
      date: toLocalDateStr(d),
      dayOfWeek: i + 1,
      dayName: dayNames[i + 1],
    });
  }

  return dates;
}

/**
 * Obtiene las próximas 2 semanas de fechas disponibles (lun-vie).
 */
export function getUpcomingWeekDates(): { date: string; dayOfWeek: number; dayName: string }[] {
  const today = new Date();
  const currentDay = today.getDay();
  const monday = new Date(today);
  const diff = currentDay === 0 ? -6 : 1 - currentDay;
  monday.setDate(today.getDate() + diff);

  const dates: { date: string; dayOfWeek: number; dayName: string }[] = [];
  const dayNames = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

  for (let week = 0; week < 2; week++) {
    for (let i = 0; i < 5; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + (week * 7) + i);
      dates.push({
        date: toLocalDateStr(d),
        dayOfWeek: i + 1,
        dayName: dayNames[i + 1],
      });
    }
  }

  return dates;
}

/**
 * Obtiene todas las fechas laborales (lun-vie) del mes actual desde hoy en adelante.
 */
function getMonthWeekdayDatesFromToday(
  month: number,
  year: number
): { date: string; dayOfWeek: number; dayName: string }[] {
  const today = new Date();
  const todayStr = toLocalDateStr(today);
  const dayNames = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
  const dates: { date: string; dayOfWeek: number; dayName: string }[] = [];

  const lastDay = new Date(year, month, 0);
  for (let d = 1; d <= lastDay.getDate(); d++) {
    const date = new Date(year, month - 1, d);
    const dayOfWeek = date.getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) continue;
    const dateStr = toLocalDateStr(date);
    if (dateStr < todayStr) continue;
    dates.push({
      date: dateStr,
      dayOfWeek: dayOfWeek === 0 ? 7 : dayOfWeek,
      dayName: dayNames[dayOfWeek === 0 ? 7 : dayOfWeek],
    });
  }
  return dates.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Asigna automáticamente las clases del mes según el plan (8 o 4).
 * Solo para planes MONTHLY_8 y MONTHLY_4.
 */
function autoScheduleClassesForUser(
  userId: string,
  plan: 'MONTHLY_8' | 'MONTHLY_4'
): { success: boolean; count: number; error?: string } {
  const user = getUserById(userId);
  if (!user) return { success: false, count: 0, error: 'Usuario no encontrado.' };

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const availableClasses = CLASS_SCHEDULE.filter((c) => c.categories.includes(user.category));
  const monthDates = getMonthWeekdayDatesFromToday(currentMonth, currentYear);
  const maxSlots = plan === 'MONTHLY_8' ? 8 : 4;

  const slotsToCreate: { classSlotId: string; date: string }[] = [];

  for (const dayData of monthDates) {
    if (slotsToCreate.length >= maxSlots) break;

    const dayClasses = availableClasses.filter((c) => c.dayOfWeek === dayData.dayOfWeek);
    for (const cls of dayClasses) {
      if (slotsToCreate.length >= maxSlots) break;

      const reservations = loadReservations();
      const alreadyExists = reservations.some(
        (r) =>
          r.userId === userId &&
          r.classSlotId === cls.id &&
          r.date === dayData.date
      );
      if (alreadyExists) continue;

      slotsToCreate.push({ classSlotId: cls.id, date: dayData.date });
      break;
    }
  }

  const reservations = loadReservations();
  for (const slot of slotsToCreate) {
    reservations.push({
      id: generateId(),
      userId,
      classSlotId: slot.classSlotId,
      date: slot.date,
      createdAt: new Date().toISOString(),
    });
  }
  saveReservations(reservations);

  return { success: true, count: slotsToCreate.length };
}

/**
 * Elimina las reservas del usuario para el mes actual.
 */
function removeUserReservationsForCurrentMonth(userId: string): void {
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const reservations = loadReservations().filter((r) => {
    if (r.userId !== userId) return true;
    const [y, m] = r.date.split('-').map(Number);
    return !(y === currentYear && m === currentMonth);
  });
  saveReservations(reservations);
}

export function createReservation(
  userId: string,
  classSlotId: string,
  date: string
): { success: boolean; error?: string } {
  const user = getUserById(userId);
  if (!user) return { success: false, error: 'Usuario no encontrado.' };

  // Validar que tenga plan activo
  if (!user.plan) {
    return { success: false, error: 'No tiene un plan activo. Contacte al administrador.' };
  }

  // Validar límite del plan mensual
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  if (user.plan === 'MONTHLY_8' || user.plan === 'MONTHLY_4') {
    // Verificar si el plan es del mes actual
    if (user.planMonth !== currentMonth || user.planYear !== currentYear) {
      // Resetear para nuevo mes
      const users = loadUsers();
      const idx = users.findIndex((u) => u.id === userId);
      if (idx !== -1) {
        users[idx].planClassesUsed = 0;
        users[idx].planMonth = currentMonth;
        users[idx].planYear = currentYear;
        saveUsers(users);
      }
    }

    const maxClasses = user.plan === 'MONTHLY_8' ? 8 : 4;
    const usedInMonth = user.planMonth === currentMonth && user.planYear === currentYear
      ? user.planClassesUsed
      : 0;

    if (usedInMonth >= maxClasses) {
      return {
        success: false,
        error: `Ha alcanzado el límite de ${maxClasses} clases para este mes.`,
      };
    }
  }

  // Validar la clase existe
  const classSlot = CLASS_SCHEDULE.find((c) => c.id === classSlotId);
  if (!classSlot) return { success: false, error: 'Clase no encontrada.' };

  // Validar que la fecha no sea sábado ni domingo
  const reserveDate = new Date(date + 'T12:00:00');
  const dayOfWeek = reserveDate.getDay(); // 0=Dom, 6=Sáb
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    return { success: false, error: 'No se permiten reservas los sábados ni domingos.' };
  }

  // Validar que el día de la fecha coincida con el día de la clase
  const dateDay = dayOfWeek === 0 ? 7 : dayOfWeek; // convertir a 1=Lun...7=Dom
  if (dateDay !== classSlot.dayOfWeek) {
    return { success: false, error: 'La fecha seleccionada no corresponde al día de esta clase.' };
  }

  // Validar categoría del usuario
  if (!classSlot.categories.includes(user.category)) {
    return {
      success: false,
      error: `Esta clase es para categoría ${classSlot.categories.join('/')}. Su categoría es ${user.category}.`,
    };
  }

  // Validar que no tenga ya una reserva para esta clase en esta fecha
  const reservations = loadReservations();
  const alreadyReserved = reservations.some(
    (r) => r.userId === userId && r.classSlotId === classSlotId && r.date === date
  );
  if (alreadyReserved) {
    return { success: false, error: 'Ya tiene una reserva para esta clase en esta fecha.' };
  }

  // Crear reserva
  const reservation: Reservation = {
    id: generateId(),
    userId,
    classSlotId,
    date,
    createdAt: new Date().toISOString(),
  };

  reservations.push(reservation);
  saveReservations(reservations);

  // Incrementar contador de clases usadas
  if (user.plan === 'MONTHLY_8' || user.plan === 'MONTHLY_4') {
    const users = loadUsers();
    const idx = users.findIndex((u) => u.id === userId);
    if (idx !== -1) {
      users[idx].planClassesUsed += 1;
      users[idx].planMonth = currentMonth;
      users[idx].planYear = currentYear;
      saveUsers(users);
    }
  }

  return { success: true };
}

export function getReservationsByUser(userId: string): (Reservation & { classSlot?: typeof CLASS_SCHEDULE[0] })[] {
  const reservations = loadReservations().filter((r) => r.userId === userId);
  return reservations.map((r) => ({
    ...r,
    classSlot: CLASS_SCHEDULE.find((c) => c.id === r.classSlotId),
  }));
}

export function getAllReservations(): (Reservation & {
  classSlot?: typeof CLASS_SCHEDULE[0];
  userName?: string;
  userCategory?: Category;
})[] {
  const reservations = loadReservations();
  const users = loadUsers();

  return reservations.map((r) => {
    const user = users.find((u) => u.id === r.userId);
    return {
      ...r,
      classSlot: CLASS_SCHEDULE.find((c) => c.id === r.classSlotId),
      userName: user?.fullName,
      userCategory: user?.category,
    };
  });
}

export function cancelReservation(
  reservationId: string,
  userId: string,
  isAdmin: boolean
): { success: boolean; error?: string } {
  const reservations = loadReservations();
  const idx = reservations.findIndex((r) => r.id === reservationId);
  if (idx === -1) return { success: false, error: 'Reserva no encontrada.' };

  // Solo el dueño o un admin puede cancelar
  if (!isAdmin && reservations[idx].userId !== userId) {
    return { success: false, error: 'No tiene permiso para cancelar esta reserva.' };
  }

  const reservation = reservations[idx];
  reservations.splice(idx, 1);
  saveReservations(reservations);

  // Decrementar contador solo si la reserva es del mes actual del plan (no de meses pasados)
  const user = getUserById(reservation.userId);
  if (user && (user.plan === 'MONTHLY_8' || user.plan === 'MONTHLY_4')) {
    const [resYear, resMonth] = reservation.date.split('-').map(Number);
    const isSameMonth =
      resYear === user.planYear && resMonth === user.planMonth;
    if (isSameMonth) {
      const users = loadUsers();
      const uIdx = users.findIndex((u) => u.id === reservation.userId);
      if (uIdx !== -1 && users[uIdx].planClassesUsed > 0) {
        users[uIdx].planClassesUsed -= 1;
        saveUsers(users);
      }
    }
  }

  return { success: true };
}

// ─── Plan helpers ───

export function getPlanLabel(plan: PlanType): string {
  switch (plan) {
    case 'MONTHLY_8':
      return 'Mensual - 8 clases';
    case 'MONTHLY_4':
      return 'Mensual - 4 clases';
    case 'PER_CLASS':
      return 'Día a día';
    default:
      return 'Sin plan';
  }
}

export function getCategoryLabel(cat: Category): string {
  return `Categoría ${cat}`;
}
