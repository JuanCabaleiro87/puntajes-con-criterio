import { faker } from '@faker-js/faker';
import request from 'supertest';
import { Role } from '../../src/generated/prisma/client.js';
import { sessionCookie, type TestApp } from './app.js';

/** Registra un usuario nuevo con el rol pedido y devuelve su cookie de sesión lista para `.set('Cookie', ...)`. */
export async function signInAs(testApp: TestApp, role: Role): Promise<string> {
  const response = await request(testApp.server)
    .post('/api/auth/register')
    .send({
      username: faker.string.alphanumeric({ length: 12 }),
      password: faker.internet.password({ length: 12 }),
    })
    .expect(201);
  const cookie = sessionCookie(response.headers);
  if (!cookie) throw new Error('El registro no devolvió la cookie de sesión.');
  const { id } = response.body as { id: string };
  if (role !== Role.USER) await testApp.prisma.user.update({ where: { id }, data: { role } });
  return cookie.split(';')[0];
}
