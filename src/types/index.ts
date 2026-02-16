// ─── Tipos base del sistema SOS Tenis Club ───

export type Category = 'A' | 'B' | 'C';
export type Role = 'ADMIN' | 'USER';
export type PlanType = 'MONTHLY_8' | 'MONTHLY_4' | 'PER_CLASS' | null;

export interface User {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  category: Category;
  role: Role;
  passwordHash: string;
  plan: PlanType;
  credits: number; // Créditos de clases disponibles
  planClassesUsed: number; // clases usadas en el mes actual
  planMonth: number; // mes del plan activo (1-12)
  planYear: number; // año del plan activo
  createdAt: string;
}

export interface ClassSlot {
  id: string;
  dayOfWeek: number; // 1=Lunes ... 5=Viernes
  dayName: string;
  startTime: string; // "06:00"
  endTime: string; // "07:00"
  categories: Category[]; // categorías permitidas
  venue: string; // sede/cancha
  capacity: number; // campo preparado para cupos (no usado aún)
}

export interface Reservation {
  id: string;
  userId: string;
  classSlotId: string;
  date: string; // YYYY-MM-DD (fecha específica de la reserva)
  createdAt: string;
}

// Para formularios de creación de usuario
export interface CreateUserDTO {
  fullName: string;
  phone: string;
  email: string;
  category: Category;
  password: string;
  role?: Role;
}

export interface UpdateUserDTO {
  fullName?: string;
  phone?: string;
  email?: string;
  category?: Category;
  plan?: PlanType;
  role?: Role;
}

export interface LoginDTO {
  email: string;
  password: string;
}

// Sesión actual
export interface Session {
  userId: string;
  role: Role;
  email: string;
  fullName: string;
}
