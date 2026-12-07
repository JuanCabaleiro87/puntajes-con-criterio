# Tasks

## 1. Base de datos y configuración

- [x] 1.1 Agregar el modelo `User` y el enum `Role` al schema y crear la primera migración (`prisma migrate dev --name usuarios`). Verificar que la migración se aplica en `puntajes` y `puntajes_test`.
- [x] 1.2 Crear `PrismaModule`/`PrismaService` con el adaptador `pg`, sin conectar al iniciar. Verificar que `pnpm --filter backend test` sigue en verde sin la base levantada.
- [x] 1.3 TDD: tests de la validación de entorno (falta `JWT_SECRET`, secreto de menos de 32 caracteres, config válida) en rojo; implementar `validateEnv` y conectarlo a `ConfigModule` en verde. Agregar las variables nuevas a `backend/.env.example`.
- [x] 1.4 Configurar el `globalSetup` de los e2e (usar `DATABASE_URL_TEST` y correr `prisma migrate deploy`) y un helper para vaciar tablas. Verificar que el e2e de salud sigue pasando.

## 2. Registro e inicio de sesión (backend)

- [x] 2.1 TDD: tests unitarios de `PasswordHasher` (hash distinto de la contraseña, `verify` correcto/incorrecto, `verify` con usuario inexistente usa el hash de relleno) en rojo, y la implementación en verde.
- [x] 2.2 TDD: tests e2e del registro (201 con cookie y sin hash en la respuesta, 400 por campo inválido, 400 si llega `role`, 409 por usuario tomado sin distinguir mayúsculas) en rojo. Implementar `UsersService`, `RegisterDto`, `ValidationPipe` global, `cookie-parser` y `POST /api/auth/register` en verde.
- [x] 2.3 TDD: tests e2e del login (200 con cookie sin distinguir mayúsculas, 401 con el mismo mensaje para usuario inexistente y contraseña incorrecta) en rojo, y `POST /api/auth/login` en verde.
- [x] 2.4 TDD: test e2e del throttling del login (el sexto intento en un minuto recibe 429) en rojo, y `@Throttle` en verde.

## 3. Sesión y roles (backend)

- [x] 3.1 TDD: tests e2e de la sesión (`GET /api/auth/me` 200 con cookie válida, 401 sin cookie, con cookie alterada o vencida y con usuario borrado; `/api/health` sigue público) en rojo. Implementar la estrategia `passport-jwt` desde la cookie, `JwtAuthGuard` global, `@Public()` y `@CurrentUser()` en verde.
- [x] 3.2 TDD: test e2e del logout (204, borra la cookie y el request siguiente da 401) en rojo, y `POST /api/auth/logout` en verde.
- [x] 3.3 TDD: tests e2e de roles con un controller de prueba (`USER` recibe 403, `ADMIN` pasa, rol cambiado en la base durante la sesión recibe 403) en rojo, y `RolesGuard` global con `@Roles()` en verde.
- [x] 3.4 Documentar en Swagger la cookie de sesión y las respuestas de error de los endpoints de auth. Verificar en `/api/docs-json`.

## 4. Seed

- [x] 4.1 TDD: tests e2e de `seedUsers` contra la base de tests (crea admin y usuario, es idempotente, falla sin tocar la base si falta una variable) en rojo, y la implementación en verde.
- [x] 4.2 Crear el entry point del seed y el script `db:seed`, y agregar `SEED_*` a `backend/.env.example`. Verificar con `pnpm --filter backend db:seed` dos veces seguidas y un login real con cada cuenta.

## 5. Cliente de la API

- [x] 5.1 Crear el export del OpenAPI en el backend, `api:generate` en el frontend y en la raíz, y versionar `backend/openapi.json` y `frontend/src/api/schema.d.ts`. Verificar que correrlo dos veces no deja diferencias.
- [ ] 5.2 Crear el cliente con `openapi-fetch` y el rewrite de `/api` en `next.config.ts`, con `API_URL` en `frontend/.env.example`. Verificar con el backend levantado que `GET /api/health` responde a través del puerto del frontend.

## 6. Frontend

- [ ] 6.1 TDD: tests de `resolveRedirect` (sin sesión a `/admin` → `/ingresar?next=/admin`, `USER` a `/admin` → `/`, con sesión a `/ingresar` o `/registro` → `/`, el resto pasa) en rojo, y la implementación en verde. Después, `proxy.ts` con `jose` y `JWT_SECRET` en `frontend/.env.example`.
- [ ] 6.2 TDD: tests del formulario de registro con MSW (error de validación sin enviar, 409 mostrado en el campo usuario, éxito redirige) en rojo, y la página `/registro` en verde.
- [ ] 6.3 TDD: tests del formulario de ingreso con MSW (401 mostrado en el formulario, 429 con mensaje propio, éxito redirige a `next`) en rojo, y la página `/ingresar` en verde.
- [ ] 6.4 TDD: tests del encabezado (sin sesión muestra los links de ingresar y registrarse; con sesión muestra el usuario y "Salir", que cierra la sesión) en rojo, y el encabezado en el layout en verde. Agregar la página `/admin`.

## 7. CI e integración

- [ ] 7.1 Agregar al workflow el servicio de PostgreSQL, las variables de test y el paso que verifica el cliente generado. Verificar en el PR que la CI corre los e2e contra la base y termina en verde.
- [ ] 7.2 Probar a mano el flujo completo con los dos servidores y la base: registro, salir, ingresar con el admin del seed, entrar a `/admin`, y entrar a `/admin` con el usuario común (redirige).
- [ ] 7.3 Actualizar `CLAUDE.md` (seed, `api:generate`, `proxy.ts`, cómo marcar rutas públicas y de admin) y el README. Correr `openspec validate auth-y-roles --strict` y todos los comandos de calidad.

## Workflow follow-up

- Archivar el cambio con `/openspec-archive-change` en esta rama.
- Abrir el PR hacia `main` con `Closes #2` y mergear sin squash con la CI en verde.
