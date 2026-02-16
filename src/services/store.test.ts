import { describe, it, expect, beforeEach } from 'vitest';
import {
  seedAdminIfNeeded,
  createUser,
  getUsers,
  getUserById,
  login,
  logout,
  getSession,
  getCurrentWeekDates,
  getUpcomingWeekDates,
  createReservation,
  getReservationsByUser,
  cancelReservation,
  getPlanLabel,
  getCategoryLabel,
  getAvailableClassesForUser,
  getClassSchedule,
} from './store';

const validUserDTO = {
  fullName: 'Juan Pérez',
  phone: '3001234567',
  email: 'juan@test.com',
  category: 'B' as const,
  password: 'password123',
};

const STORAGE_KEYS = ['sos_tenis_users', 'sos_tenis_reservations', 'sos_tenis_session'];

function clearStorage(): void {
  STORAGE_KEYS.forEach((key) => {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore
    }
  });
}

describe('store', () => {
  beforeEach(clearStorage);

  describe('seedAdminIfNeeded y auth', () => {
    it('crea admin si no hay usuarios y permite login', async () => {
      await seedAdminIfNeeded();
      const users = getUsers();
      expect(users).toHaveLength(1);
      expect(users[0].email).toBe('admin@sostenis.com');
      expect(users[0].role).toBe('ADMIN');

      const result = await login('admin@sostenis.com', 'admin123');
      expect(result.success).toBe(true);
      expect(result.session).toBeDefined();
      expect(getSession()?.role).toBe('ADMIN');
    });

    it('login falla con contraseña incorrecta', async () => {
      await seedAdminIfNeeded();
      const result = await login('admin@sostenis.com', 'wrong');
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('login falla con email inexistente', async () => {
      await seedAdminIfNeeded();
      const result = await login('nadie@test.com', 'admin123');
      expect(result.success).toBe(false);
    });

    it('logout limpia la sesión', async () => {
      await seedAdminIfNeeded();
      await login('admin@sostenis.com', 'admin123');
      expect(getSession()).not.toBeNull();
      logout();
      expect(getSession()).toBeNull();
    });
  });

  describe('createUser y validación', () => {
    beforeEach(async () => {
      await seedAdminIfNeeded();
    });

    it('crea usuario con datos válidos', async () => {
      const result = await createUser(validUserDTO);
      expect(result.success).toBe(true);
      expect(result.user).toBeDefined();
      expect(result.user?.email).toBe('juan@test.com');
      expect(getUsers()).toHaveLength(2);
    });

    it('rechaza nombre corto', async () => {
      const result = await createUser({ ...validUserDTO, fullName: 'A' });
      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
      expect(result.errors?.some((e) => e.field === 'fullName')).toBe(true);
    });

    it('rechaza email inválido', async () => {
      const result = await createUser({ ...validUserDTO, email: 'no-email' });
      expect(result.success).toBe(false);
      expect(result.errors?.some((e) => e.field === 'email')).toBe(true);
    });

    it('rechaza contraseña corta', async () => {
      const result = await createUser({ ...validUserDTO, password: '123' });
      expect(result.success).toBe(false);
      expect(result.errors?.some((e) => e.field === 'password')).toBe(true);
    });

    it('rechaza categoría inválida', async () => {
      const result = await createUser({ ...validUserDTO, category: 'X' as any });
      expect(result.success).toBe(false);
      expect(result.errors?.some((e) => e.field === 'category')).toBe(true);
    });

    it('rechaza email duplicado', async () => {
      await createUser(validUserDTO);
      const result = await createUser({ ...validUserDTO, fullName: 'Otro' });
      expect(result.success).toBe(false);
      expect(result.errors?.some((e) => e.message.includes('Ya existe'))).toBe(true);
    });
  });

  describe('fechas (getCurrentWeekDates / getUpcomingWeekDates)', () => {
    it('getCurrentWeekDates devuelve 5 fechas', () => {
      const dates = getCurrentWeekDates();
      expect(dates).toHaveLength(5);
      dates.forEach((d) => {
        expect(d.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(d.dayOfWeek).toBeGreaterThanOrEqual(1);
        expect(d.dayOfWeek).toBeLessThanOrEqual(5);
        expect(['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes']).toContain(d.dayName);
      });
    });

    it('getUpcomingWeekDates devuelve 10 fechas', () => {
      const dates = getUpcomingWeekDates();
      expect(dates).toHaveLength(10);
      dates.forEach((d) => {
        expect(d.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(d.dayOfWeek).toBeGreaterThanOrEqual(1);
        expect(d.dayOfWeek).toBeLessThanOrEqual(5);
      });
    });
  });

  describe('createReservation', () => {
    // Lunes = 1. cls-lun-1 es Lunes, categoría C. Necesitamos fecha que sea lunes.
    // 2026-02-09 es lunes.
    const mondayDate = '2026-02-09';
    const tuesdayDate = '2026-02-10';

    beforeEach(async () => {
      await seedAdminIfNeeded();
    });

    it('falla si el usuario no tiene plan', async () => {
      const { user } = (await createUser(validUserDTO)) as { user: { id: string } };
      const result = createReservation(user.id, 'cls-lun-1', mondayDate);
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/plan activo/);
    });

    it('falla si la clase no existe', async () => {
      const { user } = (await createUser({ ...validUserDTO, role: 'USER' })) as { user: { id: string } };
      const users = getUsers();
      const idx = users.findIndex((u) => u.id === user.id);
      if (idx !== -1) {
        users[idx].plan = 'PER_CLASS';
        users[idx].planMonth = 2;
        users[idx].planYear = 2026;
        localStorage.setItem('sos_tenis_users', JSON.stringify(users));
      }
      const result = createReservation(user.id, 'clase-inexistente', mondayDate);
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/no encontrada/);
    });

    it('crea reserva con usuario con plan PER_CLASS y fecha correcta', async () => {
      // Usuario categoría B: puede cls-mar-1 (Martes B). 2026-02-10 es martes.
      const { user } = (await createUser({
        ...validUserDTO,
        email: 'b@test.com',
        category: 'B',
        role: 'USER',
      })) as { user: { id: string } };
      const users = getUsers();
      const idx = users.findIndex((u) => u.id === user.id);
      if (idx !== -1) {
        users[idx].plan = 'PER_CLASS';
        users[idx].planMonth = 2;
        users[idx].planYear = 2026;
        localStorage.setItem('sos_tenis_users', JSON.stringify(users));
      }
      const result = createReservation(user.id, 'cls-mar-1', tuesdayDate);
      expect(result.success).toBe(true);
      const reservations = getReservationsByUser(user.id);
      expect(reservations).toHaveLength(1);
      expect(reservations[0].date).toBe(tuesdayDate);
      expect(reservations[0].classSlotId).toBe('cls-mar-1');
    });

    it('falla si ya existe la misma reserva (clase + fecha)', async () => {
      const { user } = (await createUser({
        ...validUserDTO,
        email: 'c@test.com',
        category: 'C',
        role: 'USER',
      })) as { user: { id: string } };
      const users = getUsers();
      const idx = users.findIndex((u) => u.id === user.id);
      if (idx !== -1) {
        users[idx].plan = 'PER_CLASS';
        localStorage.setItem('sos_tenis_users', JSON.stringify(users));
      }
      createReservation(user.id, 'cls-lun-1', mondayDate);
      const result2 = createReservation(user.id, 'cls-lun-1', mondayDate);
      expect(result2.success).toBe(false);
      expect(result2.error).toMatch(/Ya tiene una reserva/);
    });
  });

  describe('cancelReservation', () => {
    beforeEach(async () => {
      await seedAdminIfNeeded();
    });

    it('falla si la reserva no existe', () => {
      const result = cancelReservation('id-falso', 'admin-001', true);
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/no encontrada/);
    });

    it('solo decrementa planClassesUsed si la reserva es del mes actual del plan', async () => {
      // Usuario con plan MONTHLY_8, 1 clase usada. Reserva de este mes -> al cancelar debe quedar 0.
      const { user } = (await createUser({
        ...validUserDTO,
        email: 'mensual@test.com',
        category: 'B',
        role: 'USER',
      })) as { user: { id: string } };
      const now = new Date();
      const users = getUsers();
      const idx = users.findIndex((u) => u.id === user.id);
      if (idx !== -1) {
        users[idx].plan = 'MONTHLY_8';
        users[idx].planClassesUsed = 1;
        users[idx].planMonth = now.getMonth() + 1;
        users[idx].planYear = now.getFullYear();
        localStorage.setItem('sos_tenis_users', JSON.stringify(users));
      }
      // Fecha que sea martes en el mes actual
      const tuesday = getUpcomingWeekDates().find((d) => d.dayOfWeek === 2);
      if (!tuesday) return;
      const res = createReservation(user.id, 'cls-mar-1', tuesday.date);
      if (!res.success) return;
      const reservations = getReservationsByUser(user.id);
      const resId = reservations[0].id;
      const beforeCancel = getUserById(user.id)!;
      cancelReservation(resId, user.id, false);
      const afterCancel = getUserById(user.id)!;
      expect(afterCancel.planClassesUsed).toBe(beforeCancel.planClassesUsed - 1);
    });
  });

  describe('helpers', () => {
    it('getPlanLabel devuelve etiquetas correctas', () => {
      expect(getPlanLabel('MONTHLY_8')).toMatch(/8 clases/);
      expect(getPlanLabel('MONTHLY_4')).toMatch(/4 clases/);
      expect(getPlanLabel('PER_CLASS')).toMatch(/Día a día/);
      expect(getPlanLabel(null)).toMatch(/Sin plan/);
    });

    it('getCategoryLabel devuelve categoría', () => {
      expect(getCategoryLabel('A')).toMatch(/A/);
      expect(getCategoryLabel('B')).toMatch(/B/);
    });

    it('getClassSchedule devuelve horarios', () => {
      const schedule = getClassSchedule();
      expect(schedule.length).toBeGreaterThan(0);
      expect(schedule[0]).toHaveProperty('id');
      expect(schedule[0]).toHaveProperty('dayOfWeek');
      expect(schedule[0]).toHaveProperty('categories');
    });

    it('getAvailableClassesForUser filtra por categoría del usuario', async () => {
      await seedAdminIfNeeded();
      const { user } = (await createUser({ ...validUserDTO, category: 'A' })) as { user: { id: string } };
      const classes = getAvailableClassesForUser(user.id);
      expect(classes.every((c) => c.categories.includes('A'))).toBe(true);
    });
  });
});
