-- ============================================================
-- SOS TENIS CLUB - Configuración Supabase desde cero
-- Ejecuta este archivo en: Supabase Dashboard → SQL Editor → New query
-- ============================================================

-- 1) Habilitar extensión para UUID (por si no está)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2) Tabla profiles (vinculada a auth.users)
-- Si ya tienes una tabla profiles rota, bórrala primero en Table Editor o con:
--   DROP TABLE IF EXISTS public.profiles CASCADE;
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  name TEXT,
  phone TEXT DEFAULT '',
  category TEXT NOT NULL DEFAULT 'C' CHECK (category IN ('A','B','C')),
  role TEXT NOT NULL DEFAULT 'PLAYER' CHECK (role IN ('ADMIN','PLAYER')),
  plan TEXT CHECK (plan IS NULL OR plan IN ('MONTHLY_8','MONTHLY_4','PER_CLASS')),
  plan_classes_used INT NOT NULL DEFAULT 0,
  plan_month INT NOT NULL DEFAULT 0,
  plan_year INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Comentarios para documentar
COMMENT ON TABLE public.profiles IS 'Perfiles de usuarios de SOS Tenis Club (1 fila por auth.users)';

-- 3) Activar RLS (Row Level Security)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 4) Políticas RLS

-- Borrar políticas antiguas si existen (evita errores al re-ejecutar)
DROP POLICY IF EXISTS "Usuarios ven su propio perfil" ON public.profiles;
DROP POLICY IF EXISTS "Admins ven todos los perfiles" ON public.profiles;
DROP POLICY IF EXISTS "Usuarios actualizan su propio perfil" ON public.profiles;
DROP POLICY IF EXISTS "Admins actualizan cualquier perfil" ON public.profiles;
DROP POLICY IF EXISTS "Permitir insert desde trigger (service role)" ON public.profiles;

-- Cualquier usuario autenticado puede leer su propia fila
CREATE POLICY "Usuarios ven su propio perfil"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

-- Solo usuarios con role 'ADMIN' pueden ver todos los perfiles
CREATE POLICY "Admins ven todos los perfiles"
  ON public.profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'ADMIN'
    )
  );

-- Cada usuario puede actualizar solo su propia fila (nombre, teléfono, etc.)
CREATE POLICY "Usuarios actualizan su propio perfil"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Admins pueden actualizar cualquier perfil (planes, categoría, role)
CREATE POLICY "Admins actualizan cualquier perfil"
  ON public.profiles FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'ADMIN'
    )
  );

-- El trigger que crea la fila al registrarse necesita poder insertar.
-- Se hace con una política que permite INSERT solo cuando el id es el del usuario recién creado.
CREATE POLICY "Permitir insert desde trigger (service role)"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- 5) Trigger: al crear un usuario en auth.users, crear su fila en profiles
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name, phone, category, role, plan, plan_classes_used, plan_month, plan_year)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE(NEW.raw_user_meta_data->>'category', 'C'),
    COALESCE(NEW.raw_user_meta_data->>'role', 'PLAYER'),
    NULL,
    0,
    0,
    0
  );
  RETURN NEW;
END;
$$;

-- Quitar trigger anterior si existe (para re-ejecutar el script sin error)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Crear el trigger en auth.users
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 6) (Opcional) Actualizar updated_at al modificar
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_updated_at ON public.profiles;
CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- IMPORTANTE: primer usuario ADMIN
-- Después de registrarte (Sign up) en la app, ven aquí y ejecuta
-- una sola vez (sustituye TU_EMAIL por tu correo):
--
--   UPDATE public.profiles
--   SET role = 'ADMIN'
--   WHERE email = 'TU_EMAIL@ejemplo.com';
--
-- Así podrás entrar al panel de administración.
-- ============================================================
