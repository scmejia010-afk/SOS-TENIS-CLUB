import type { ClassSlot } from '@/types';

/**
 * Horarios oficiales fijos de SOS Tenis Club.
 * dayOfWeek: 1=Lunes, 2=Martes, 3=Miércoles, 4=Jueves, 5=Viernes
 * Sábados (6) y Domingos (0) NO tienen clases.
 */
export const CLASS_SCHEDULE: ClassSlot[] = [
  // ── Lunes ──
  {
    id: 'cls-lun-1',
    dayOfWeek: 1,
    dayName: 'Lunes',
    startTime: '18:00',
    endTime: '19:00',
    categories: ['C'],
    venue: 'Cancha La Estrella',
    capacity: 20,
  },
  {
    id: 'cls-lun-2',
    dayOfWeek: 1,
    dayName: 'Lunes',
    startTime: '19:00',
    endTime: '20:30',
    categories: ['B'],
    venue: 'Cancha La Estrella',
    capacity: 20,
  },
  // ── Martes ──
  {
    id: 'cls-mar-1',
    dayOfWeek: 2,
    dayName: 'Martes',
    startTime: '06:00',
    endTime: '07:30',
    categories: ['B'],
    venue: 'Itagüí',
    capacity: 20,
  },
  {
    id: 'cls-mar-2',
    dayOfWeek: 2,
    dayName: 'Martes',
    startTime: '19:00',
    endTime: '21:00',
    categories: ['A'],
    venue: 'Sabaneta',
    capacity: 20,
  },
  // ── Miércoles ──
  {
    id: 'cls-mie-1',
    dayOfWeek: 3,
    dayName: 'Miércoles',
    startTime: '06:00',
    endTime: '07:30',
    categories: ['B'],
    venue: 'Itagüí',
    capacity: 20,
  },
  {
    id: 'cls-mie-2',
    dayOfWeek: 3,
    dayName: 'Miércoles',
    startTime: '19:00',
    endTime: '20:00',
    categories: ['C'],
    venue: 'Sabaneta',
    capacity: 20,
  },
  // ── Jueves ──
  {
    id: 'cls-jue-1',
    dayOfWeek: 4,
    dayName: 'Jueves',
    startTime: '06:00',
    endTime: '07:30',
    categories: ['B'],
    venue: 'Itagüí',
    capacity: 20,
  },
  {
    id: 'cls-jue-2',
    dayOfWeek: 4,
    dayName: 'Jueves',
    startTime: '19:00',
    endTime: '21:00',
    categories: ['A'],
    venue: 'Sabaneta',
    capacity: 20,
  },
  // ── Viernes ──
  {
    id: 'cls-vie-1',
    dayOfWeek: 5,
    dayName: 'Viernes',
    startTime: '18:00',
    endTime: '19:00',
    categories: ['B', 'C'],
    venue: 'Sabaneta',
    capacity: 20,
  },
];
