import { describe, it, expect } from 'vitest';
import { hashPassword, verifyPassword } from './crypto';

describe('crypto', () => {
  describe('hashPassword', () => {
    it('devuelve un hash distinto al texto plano', async () => {
      const hash = await hashPassword('miPassword123');
      expect(hash).not.toBe('miPassword123');
      expect(hash).toMatch(/^[a-f0-9]+$/);
      expect(hash.length).toBe(64); // SHA-256 hex
    });

    it('devuelve el mismo hash para la misma contraseña', async () => {
      const h1 = await hashPassword('igual');
      const h2 = await hashPassword('igual');
      expect(h1).toBe(h2);
    });

    it('devuelve hashes distintos para contraseñas distintas', async () => {
      const h1 = await hashPassword('una');
      const h2 = await hashPassword('otra');
      expect(h1).not.toBe(h2);
    });
  });

  describe('verifyPassword', () => {
    it('devuelve true cuando la contraseña coincide con el hash', async () => {
      const hash = await hashPassword('secreta123');
      const ok = await verifyPassword('secreta123', hash);
      expect(ok).toBe(true);
    });

    it('devuelve false cuando la contraseña no coincide', async () => {
      const hash = await hashPassword('correcta');
      const ok = await verifyPassword('incorrecta', hash);
      expect(ok).toBe(false);
    });
  });
});
