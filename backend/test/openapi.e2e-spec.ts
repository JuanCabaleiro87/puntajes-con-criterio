import request from 'supertest';
import { createTestApp, type TestApp } from './utils/app.js';

interface OpenApiOperation {
  responses: Record<string, unknown>;
  security?: Record<string, string[]>[];
}

interface OpenApiDocument {
  paths: Record<string, Record<string, OpenApiOperation>>;
  components: { securitySchemes?: Record<string, { type: string; in: string; name: string }> };
}

describe('Documento OpenAPI (e2e)', () => {
  let testApp: TestApp;
  let document: OpenApiDocument;

  beforeAll(async () => {
    testApp = await createTestApp();
    const response = await request(testApp.server).get('/api/docs-json').expect(200);
    document = response.body as OpenApiDocument;
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  const operation = (path: string, method: string) => {
    const found = document.paths[path]?.[method];
    if (!found) throw new Error(`Falta ${method.toUpperCase()} ${path} en el documento.`);
    return found;
  };

  it('declara la cookie de sesión como esquema de seguridad', () => {
    expect(document.components.securitySchemes?.cookie).toEqual(
      expect.objectContaining({ type: 'apiKey', in: 'cookie', name: 'session' }),
    );
  });

  it.each([
    ['/api/auth/me', 'get'],
    ['/api/auth/logout', 'post'],
  ])('%s exige la cookie y documenta el 401', (path, method) => {
    const op = operation(path, method);

    expect(op.security).toContainEqual({ cookie: [] });
    expect(op.responses).toHaveProperty('401');
  });

  it.each([
    ['/api/auth/register', 'post', ['201', '400', '409', '429']],
    ['/api/auth/login', 'post', ['200', '400', '401', '429']],
  ])('%s documenta sus respuestas', (path, method, statuses) => {
    const op = operation(path, method);

    for (const status of statuses) expect(op.responses).toHaveProperty(status);
  });
});
