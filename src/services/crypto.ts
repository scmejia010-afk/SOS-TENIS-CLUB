/**
 * Funciones de hash para contraseñas.
 * En un entorno real se usaría bcrypt en el backend.
 * Aquí usamos SHA-256 + salt como simulación segura en el browser.
 */

async function sha256(message: string): Promise<string> {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

const SALT = 'sos-tenis-club-2024-salt';

export async function hashPassword(password: string): Promise<string> {
  return sha256(SALT + password);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  const computed = await sha256(SALT + password);
  return computed === hash;
}
