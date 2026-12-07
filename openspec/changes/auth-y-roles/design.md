# Design

## Context

El backend tiene solo el endpoint de salud, con Prisma inicializado y sin modelos. El frontend tiene la página inicial. Passport, `@nestjs/jwt`, argon2, class-validator y throttler ya están instalados desde el cambio 1. Decisiones tomadas con el usuario antes de este diseño: **Passport + `@nestjs/jwt`** (no `@nestjs/authentication`, que va por la 0.1.x); **un único JWT de 7 días** en una cookie httpOnly, sin refresh token; reglas de usuario y contraseña como dice el spec `autenticacion`.

## Goals / Non-Goals

**Goals:**

- Que los cambios 3 a 7 solo tengan que marcar sus rutas (`@Public()`, `@Roles(Role.ADMIN)`) y leer el usuario actual, sin tocar la infraestructura de auth.
- Tests e2e contra una base real (`puntajes_test`), localmente y en CI.

**Non-Goals:**

- Refresh tokens, revocación de sesiones, cambio o recuperación de contraseña, borrado de cuenta desde la app.
- Promover usuarios a administrador desde la app (el brief lo descarta).
- Tests E2E con Playwright: el brief pide uno o dos flujos, que se dejan para cuando exista el flujo del quiz.
- Tokens CSRF: ver Riesgos.

## Decisions

**Modelo de datos.** Tabla `User` con `id` (uuid), `username` (único, guardado en minúsculas), `passwordHash`, `role` (enum `Role { USER, ADMIN }`, default `USER`) y `createdAt`. La unicidad sin mayúsculas se garantiza normalizando a minúsculas antes de guardar y buscar, en vez de usar `citext` o un índice por expresión: es más simple y funciona igual con Prisma.

**PrismaService.** Extiende `PrismaClient` con `PrismaPg` y toma `DATABASE_URL` de la config. No llama a `$connect()` al iniciar: Prisma conecta en la primera consulta. Así la app puede arrancar sin base, por ejemplo para exportar el OpenAPI.

**Configuración validada al arrancar.** `ConfigModule.forRoot({ validate })` con una clase de class-validator. Exige `DATABASE_URL` y `JWT_SECRET` de al menos 32 caracteres. Si falta algo, la app no arranca y dice qué variable falta.

**Hash con argon2 y comparación en tiempo constante.** Un `PasswordHasher` envuelve a `argon2` (argon2id con los parámetros por defecto). En el login, si el usuario no existe se verifica igual contra un hash fijo precalculado, para que la respuesta tarde lo mismo y no revele qué usuarios existen. Solo después se decide.

**JWT en cookie.** Al registrarse o iniciar sesión se firma un JWT HS256 con `sub` (id) y `role`, y vence a los 7 días. Viaja en la cookie `session` (`HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age` de 7 días y `Secure` cuando `NODE_ENV=production`). `cookie-parser` se registra en `configureApp`. La estrategia `passport-jwt` extrae el token de la cookie y, en `validate()`, **carga el usuario desde la base**: si no existe, responde 401, y el rol que se usa es el de la base, no el del token. El `role` del token existe solo para que el `proxy.ts` del frontend pueda redirigir sin llamar a la API.

**Guards globales en este orden: throttler, sesión y rol.**

- `JwtAuthGuard` (`APP_GUARD`) exige sesión salvo en lo marcado con `@Public()`, así que una ruta nueva nace protegida.
- `RolesGuard` (`APP_GUARD`) mira `@Roles(...)` y responde 403 si el rol de la base no está incluido.
- `@CurrentUser()` da el usuario cargado.

Se descarta poner guards ruta por ruta: es fácil olvidarse uno.

**Throttling del login.** `@Throttle` permite 5 intentos por minuto en `POST /auth/login`, más estricto que el límite global de 100.

**Endpoints** (`/api/auth`):

| Endpoint         | Respuesta | Notas                             |
| ---------------- | --------- | --------------------------------- |
| `POST /register` | 201       | Público. Setea la cookie.         |
| `POST /login`    | 200       | Público. Setea la cookie.         |
| `POST /logout`   | 204       | Borra la cookie.                  |
| `GET /me`        | 200       | Usuario actual, leído de la base. |

Las respuestas devuelven un `UserDto` (`id`, `username`, `role`), nunca la entidad de Prisma. Un `ValidationPipe` global con `whitelist` y `forbidNonWhitelisted` hace que mandar `role` en el registro dé 400. Los mensajes de error van en español.

**Rutas de administración en los tests.** Todavía no hay ninguna (llegan con el cambio 3). El comportamiento de `@Roles` se prueba en el e2e con un controller de prueba registrado solo en el módulo del test, en vez de agregar a la app un endpoint que no hace nada.

**Seed.** La lógica vive en `seedUsers(prisma, hasher, credentials)`: un upsert por `username`, con tests e2e contra la base de tests (así se verifica la idempotencia y el login real de cada cuenta). Un entry point la llama, compilado con el build de Nest, y se ejecuta con `pnpm --filter backend db:seed`. Lee `SEED_ADMIN_*` y `SEED_USER_*`, y falla indicando la variable faltante antes de escribir nada. Se compila en vez de correr TypeScript directo porque el cliente generado de Prisma y los imports `.js` de ESM hacen frágil la ejecución sin build.

**Tests e2e con base real.** El `globalSetup` de `vitest.config.e2e.ts` apunta `DATABASE_URL` a `DATABASE_URL_TEST` y corre `prisma migrate deploy`. Cada archivo de tests vacía las tablas en `beforeEach`. Los tests de throttling usan su propio módulo, para no frenar al resto.

**Cliente de la API generado.**

- `pnpm api:generate` (en la raíz) hace dos cosas. Primero el backend exporta `backend/openapi.json`: construye la app con `configureApp`, sin escuchar y sin base. Después el frontend corre `openapi-typescript` y genera `frontend/src/api/schema.d.ts`.
- Los dos archivos se versionan.
- La CI corre `api:generate` y falla si `git diff` muestra diferencias.
- El frontend usa `openapi-fetch` con esos tipos.

**Frontend y API en el mismo origen.** `next.config.ts` reescribe `/api/:path*` a `${API_URL}/api/:path*`. El navegador habla siempre con el origen de Next, la cookie es de primera parte y no hace falta configurar CORS.

**`proxy.ts` (el middleware de Next 16).** Verifica el JWT de la cookie con `jose` y el mismo `JWT_SECRET`. La decisión de redirigir vive en una función pura (`resolveRedirect(path, session)`) con tests unitarios, y el `proxy.ts` solo la llama. `matcher`: `/admin/:path*`, `/ingresar` y `/registro`. Se descarta llamar a `/api/auth/me` desde el proxy: sumaría un request al backend en cada navegación.

**Pantallas.**

- `/registro` e `/ingresar`: formularios con React Hook Form y zod. Los schemas de zod replican las reglas del DTO del backend.
- Mutaciones con TanStack Query. Al terminar invalidan la query `me` y redirigen a `?next=` o a `/`.
- Los errores del servidor (409, 401, 429) se muestran en el campo o en el formulario. Los textos van en español y con algo de humor donde corresponde.
- El encabezado del layout usa la query `me` para mostrar el usuario y el botón "Salir".
- `/admin` es una página con un título y un "próximamente".
- Los tests de componentes usan MSW para simular la API.

**CI.** El workflow suma un servicio `postgres:18-alpine` con la base `puntajes_test`, define `DATABASE_URL_TEST` y `JWT_SECRET` (un valor fijo solo para CI), y agrega el paso que verifica el cliente generado.

## Risks / Trade-offs

- [Un JWT de 7 días no se puede revocar antes de vencer] → El backend carga el usuario en cada request: un usuario borrado o sin rol de admin pierde acceso al instante. Lo único que sobrevive es la redirección del `proxy.ts`, que usa el rol del token, pero las APIs de admin responden 403 igual. Aceptable para el MVP, y los refresh tokens quedan como mejora.
- [CSRF con cookies] → `SameSite=Lax` impide que otro sitio mande la cookie en un POST. Además, la API solo acepta `application/json`, que un formulario de otro sitio no puede enviar sin preflight. No se agregan tokens CSRF.
- [`JWT_SECRET` compartido entre backend y frontend] → Los dos lo leen de su `.env`. El `.env.example` documenta que tienen que coincidir. Si no coinciden, el proxy trata a todos como sin sesión, pero la seguridad la garantiza el backend.
- [El throttling en memoria se reinicia al reiniciar el backend y no se comparte entre instancias] → Alcanza para una sola instancia de demo.
- [`openapi-typescript` declara soporte hasta TS 5 y el repo usa TS 6] → Lo usamos solo para generar tipos. Si falla, se fija el `typescript` que usa en una versión 5 dentro del frontend y se anota acá.
