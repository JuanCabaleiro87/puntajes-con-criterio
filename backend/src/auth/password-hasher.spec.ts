import * as argon2 from 'argon2';
import { vi } from 'vitest';
import { PasswordHasher } from './password-hasher.js';

describe('PasswordHasher', () => {
  const hasher = new PasswordHasher();

  it('genera un hash argon2id distinto de la contraseña', async () => {
    const hash = await hasher.hash('una-clave-segura');

    expect(hash).not.toContain('una-clave-segura');
    expect(hash).toMatch(/^\$argon2id\$/);
  });

  it('verifica la contraseña correcta', async () => {
    const hash = await hasher.hash('una-clave-segura');

    await expect(hasher.verify('una-clave-segura', hash)).resolves.toBe(true);
  });

  it('rechaza una contraseña incorrecta', async () => {
    const hash = await hasher.hash('una-clave-segura');

    await expect(hasher.verify('otra-clave', hash)).resolves.toBe(false);
  });

  it('sin hash (usuario inexistente) igual verifica contra un hash de relleno y devuelve false', async () => {
    const verifySpy = vi.spyOn(argon2, 'verify');

    await expect(hasher.verify('una-clave-segura', undefined)).resolves.toBe(false);
    expect(verifySpy).toHaveBeenCalledTimes(1);

    verifySpy.mockRestore();
  });
});
