-- ============================================================
-- SOS TENIS CLUB - Tablas de clases y reservas (opcional)
-- Ejecuta DESPUÉS de setup-from-zero.sql si quieres usar reservas.
-- En Supabase: SQL Editor → New query → pegar y Run.
-- ============================================================

-- Tabla de horarios de clase (semanal)
CREATE TABLE IF NOT EXISTS public.class_slots (
  id TEXT PRIMARY KEY,
  day_of_week INT NOT NULL CHECK (day_of_week >= 1 AND day_of_week <= 5),
  day_name TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  categories TEXT[] NOT NULL DEFAULT '{}',
  venue TEXT NOT NULL DEFAULT '',
  capacity INT NOT NULL DEFAULT 20
);

-- Tabla de reservas (una por usuario/clase/fecha)
CREATE TABLE IF NOT EXISTS public.reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  class_slot_id TEXT NOT NULL REFERENCES public.class_slots(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, class_slot_id, date)
);

ALTER TABLE public.class_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;

-- Todos pueden leer class_slots (son datos públicos)
DROP POLICY IF EXISTS "class_slots lectura pública" ON public.class_slots;
CREATE POLICY "class_slots lectura pública" ON public.class_slots FOR SELECT USING (true);

-- Reservas: cada usuario ve las suyas; admins ven todas
DROP POLICY IF EXISTS "usuarios ven sus reservas" ON public.reservations;
CREATE POLICY "usuarios ven sus reservas" ON public.reservations FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "admins ven todas las reservas" ON public.reservations;
CREATE POLICY "admins ven todas las reservas" ON public.reservations FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'ADMIN')
  );

-- Insertar: solo usuarios autenticados pueden crear su propia reserva
DROP POLICY IF EXISTS "usuarios crean sus reservas" ON public.reservations;
CREATE POLICY "usuarios crean sus reservas" ON public.reservations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Eliminar: el dueño o un admin
DROP POLICY IF EXISTS "usuarios cancelan sus reservas" ON public.reservations;
CREATE POLICY "usuarios cancelan sus reservas" ON public.reservations FOR DELETE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "admins cancelan cualquier reserva" ON public.reservations;
CREATE POLICY "admins cancelan cualquier reserva" ON public.reservations FOR DELETE
  USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'ADMIN')
  );

-- Insertar datos iniciales de clases (mismo contenido que classSchedule.ts)
INSERT INTO public.class_slots (id, day_of_week, day_name, start_time, end_time, categories, venue, capacity) VALUES
  ('cls-lun-1', 1, 'Lunes', '18:00', '19:00', ARRAY['C'], 'Cancha La Estrella', 20),
  ('cls-lun-2', 1, 'Lunes', '19:00', '20:30', ARRAY['B'], 'Cancha La Estrella', 20),
  ('cls-mar-1', 2, 'Martes', '06:00', '07:30', ARRAY['B'], 'Itagüí', 20),
  ('cls-mar-2', 2, 'Martes', '19:00', '21:00', ARRAY['A'], 'Sabaneta', 20),
  ('cls-mie-1', 3, 'Miércoles', '06:00', '07:30', ARRAY['B'], 'Itagüí', 20),
  ('cls-mie-2', 3, 'Miércoles', '19:00', '20:00', ARRAY['C'], 'Sabaneta', 20),
  ('cls-jue-1', 4, 'Jueves', '06:00', '07:30', ARRAY['B'], 'Itagüí', 20),
  ('cls-jue-2', 4, 'Jueves', '19:00', '21:00', ARRAY['A'], 'Sabaneta', 20),
  ('cls-vie-1', 5, 'Viernes', '18:00', '19:00', ARRAY['B','C'], 'Sabaneta', 20)
ON CONFLICT (id) DO NOTHING;
