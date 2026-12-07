// @vitest-environment node
// El proxy corre en Node; en jsdom, jose rechaza los Uint8Array de otro realm.
import { SignJWT } from 'jose';
import { readSession } from './session';

const SECRET = 'una-clave-de-prueba-de-al-menos-32-caracteres';

const sign = (payload: Record<string, unknown>, secret = SECRET, expiresIn = '1h') =>
  new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime(expiresIn)
    .sign(new TextEncoder().encode(secret));

describe('readSession', () => {
  it.each(['USER', 'ADMIN'] as const)('devuelve el rol %s de un token válido', async (role) => {
    const token = await sign({ sub: 'id', role });

    await expect(readSession(token, SECRET)).resolves.toEqual({ role });
  });

  it('sin cookie no hay sesión', async () => {
    await expect(readSession(undefined, SECRET)).resolves.toBeNull();
  });

  it('un token firmado con otro secreto no es sesión', async () => {
    const token = await sign(
      { sub: 'id', role: 'ADMIN' },
      'otra-clave-de-prueba-de-al-menos-32-caracteres',
    );

    await expect(readSession(token, SECRET)).resolves.toBeNull();
  });

  it('un token vencido no es sesión', async () => {
    const token = await sign({ sub: 'id', role: 'ADMIN' }, SECRET, '-1m');

    await expect(readSession(token, SECRET)).resolves.toBeNull();
  });

  it('un token con un rol desconocido no es sesión', async () => {
    const token = await sign({ sub: 'id', role: 'ROOT' });

    await expect(readSession(token, SECRET)).resolves.toBeNull();
  });

  it('sin secreto configurado nadie tiene sesión', async () => {
    const token = await sign({ sub: 'id', role: 'ADMIN' });

    await expect(readSession(token, undefined)).resolves.toBeNull();
  });
});
