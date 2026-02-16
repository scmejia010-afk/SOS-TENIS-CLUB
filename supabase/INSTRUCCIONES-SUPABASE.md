# Cómo configurar Supabase desde cero (SOS Tenis Club)

Si te dijeron que ejecutar algo “te rompía todo” o quieres empezar de cero, sigue estos pasos.

---

## Opción A: Usar un proyecto NUEVO de Supabase (recomendado)

### 1. Crear el proyecto

1. Entra en [supabase.com](https://supabase.com) e inicia sesión.
2. **New project** → elige organización, nombre (ej. `sos-tenis-club`), contraseña de base de datos (guárdala).
3. Espera a que termine de crearse el proyecto.

### 2. Ejecutar el script SQL

1. En el proyecto, abre **SQL Editor** (menú izquierdo).
2. **New query**.
3. Abre el archivo `supabase/setup-from-zero.sql` de este repo y **copia todo** el contenido.
4. Pégalo en el editor y pulsa **Run** (o Ctrl+Enter).
5. Debe decir que todo se ejecutó correctamente (sin errores en rojo).

### 3. Configurar la app con las nuevas credenciales

1. En Supabase: **Settings** (engranaje) → **API**.
2. Copia:
   - **Project URL**
   - **anon public** (Project API keys).
3. En tu proyecto, en la carpeta `tenis-sos`, abre el archivo **`.env`** y déjalo así (con tus valores):

```env
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

4. Guarda el archivo y **reinicia** el servidor de la app (`npm run dev` o similar).

### 4. Crear tu primer usuario y hacerlo ADMIN

1. En la app, ve a **Crear cuenta** (Sign up) y regístrate con tu email y contraseña.
2. Vuelve a Supabase → **SQL Editor** → **New query**.
3. Ejecuta (cambia el email por el tuyo):

```sql
UPDATE public.profiles
SET role = 'ADMIN'
WHERE email = 'tu-email@ejemplo.com';
```

4. Cierra sesión en la app y vuelve a **Iniciar sesión** con ese usuario. Deberías entrar como admin.

---

## Opción B: Arreglar el proyecto actual (si no quieres crear uno nuevo)

Solo si quieres seguir con el **mismo** proyecto:

1. En Supabase → **SQL Editor**.
2. Si ya tienes una tabla `profiles` que da problemas, bórrala primero:

```sql
DROP TABLE IF EXISTS public.profiles CASCADE;
```

3. Luego ejecuta **todo** el contenido de `setup-from-zero.sql` (igual que en la Opción A, paso 2).
4. Sigue desde el paso 3 de la Opción A (configurar `.env` con la **misma** URL y anon key, y crear/primer ADMIN si hace falta).

---

## Resumen

| Paso | Dónde | Qué hacer |
|------|--------|-----------|
| 1 | Supabase | Crear proyecto nuevo (o borrar tabla `profiles` si reutilizas). |
| 2 | SQL Editor | Ejecutar `setup-from-zero.sql`. |
| 3 | `.env` en `tenis-sos` | Poner `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`. |
| 4 | App | Registrarte → en SQL poner tu usuario como `ADMIN` → iniciar sesión. |

---

## Reservas y clases (opcional)

Para que funcionen **Reservar** y **Mis reservas**, en Supabase deben existir las tablas `class_slots` y `reservations`:

1. En **SQL Editor** ejecuta el contenido del archivo **`setup-class-slots-and-reservations.sql`** (después de haber ejecutado `setup-from-zero.sql`).
2. Ese script crea las tablas, RLS y rellena las clases semanales.

Si no ejecutas este script, el login y los usuarios funcionan, pero las pantallas de reservas quedarán vacías o darán error al cargar.

---

Si algo falla, revisa que no haya errores en rojo en el SQL Editor y que el `.env` tenga exactamente esos nombres de variables (`VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`).
