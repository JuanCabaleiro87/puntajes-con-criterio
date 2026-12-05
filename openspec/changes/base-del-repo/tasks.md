# Tasks

## 1. Raíz del monorepo

- [ ] 1.1 Crear `package.json` de la raíz (privado, `packageManager` con pnpm, `engines` con Node 26), `pnpm-workspace.yaml` con `backend` y `frontend`, `.nvmrc`, `.gitignore` y `.gitattributes` con `eol=lf`. Verificar con `pnpm install` sin errores y `git ls-files --eol` mostrando LF.

## 2. Backend

- [ ] 2.1 Generar el esqueleto con `@nestjs/cli new backend` (pnpm, sin git), borrar lo que sobra del ejemplo y verificar que `pnpm --filter backend build` compila.
- [ ] 2.2 Instalar las dependencias del stack del backend (Prisma, `@prisma/adapter-pg`, `pg`, Passport/JWT, argon2, class-validator, class-transformer, Swagger, throttler, helmet, `@faker-js/faker`, supertest). Verificar que `pnpm --filter backend build` sigue compilando.
- [ ] 2.3 Inicializar Prisma (`prisma.config.ts` y schema con datasource PostgreSQL y generator, sin modelos) y verificar que `prisma validate` pasa.
- [ ] 2.4 TDD: escribir el test e2e de `GET /api/health` (200, `{ status: "ok" }`, encabezado de helmet) y verificar que falla.
- [ ] 2.5 Implementar el prefijo `/api`, `HealthController`, helmet, `ThrottlerGuard` global y Swagger en `/api/docs`, y verificar que el test de 2.4 pasa.

## 3. Frontend

- [ ] 3.1 Generar el esqueleto con `create-next-app` (TypeScript, App Router, Tailwind, ESLint, `src/`), borrar lo que sobra y verificar que `pnpm --filter frontend build` compila.
- [ ] 3.2 Instalar las dependencias del stack del frontend (TanStack Query, React Hook Form, `@hookform/resolvers`, zod, `openapi-typescript`, `openapi-fetch`, Vitest, React Testing Library, jsdom, MSW y Playwright) e inicializar shadcn/ui. Verificar que `pnpm --filter frontend build` sigue compilando.
- [ ] 3.3 Configurar Vitest con jsdom y Testing Library. TDD: escribir el test de la página inicial (muestra "Puntajes con criterio") y verificar que falla.
- [ ] 3.4 Implementar la página inicial y el provider de TanStack Query en el layout, y verificar que el test de 3.3 pasa.

## 4. Base de datos y entorno

- [ ] 4.1 Crear `docker-compose.yml` con PostgreSQL, el script de init que crea la base de tests y `.env.example` (raíz y backend). Verificar con `docker compose up -d` que existen `puntajes` y `puntajes_test` (`psql -l` dentro del contenedor).
- [ ] 4.2 Verificar que `git status` no muestra los `.env` creados a partir de los ejemplos.

## 5. Lint, formato y tipos

- [ ] 5.1 Configurar Prettier en la raíz (`.prettierrc`, `.prettierignore`) y borrar las configs de Prettier de los paquetes. Verificar con `pnpm format:check`.
- [ ] 5.2 Configurar ESLint flat en cada paquete con typescript-eslint, `eslint-plugin-sonarjs` y `eslint-config-prettier`. Verificar con `pnpm lint` en verde.
- [ ] 5.3 Agregar los scripts de la raíz `lint`, `typecheck`, `test`, `format` y `format:check` con `pnpm -r`. Verificar que todos terminan en 0 y que un error de tipos introducido a propósito hace fallar `pnpm typecheck`.

## 6. Hooks de commit con GGA

- [ ] 6.1 Escribir `AGENTS.md` con las reglas de GGA acordadas en la revisión de esta propuesta y `.gga` con proveedor Claude. Verificar con `gga config`.
- [ ] 6.2 Instalar husky y lint-staged, y escribir `.husky/pre-commit` (GGA primero, lint-staged después, con mensaje y `SKIP_GGA=1` si falta `gga`). Verificar con un commit real que GGA corre y devuelve `STATUS: PASSED`.
- [ ] 6.3 Verificar que un archivo con una violación evidente (por ejemplo un `any` explícito) hace que GGA rechace el commit, y descartar ese cambio.

## 7. CI

- [ ] 7.1 Crear `.github/workflows/ci.yml` (push a `main` y PR hacia `main`; install congelado, format:check, lint, typecheck y test). Verificar con el PR de este cambio, que debe terminar en verde.
- [ ] 7.2 Pushear `main` (solo los commits de documentación previos a este cambio) y configurar con `gh api` la protección de `main`: PR obligatorio, check de CI obligatorio, sin push directo ni force push, y squash deshabilitado en el repo. Verificar que un `git push` directo a `main` es rechazado.
- [ ] 7.3 Crear un issue por cada cambio del brief (el #1 es este) con las reglas RN que cubre, un issue `fase-2` con lo que quedó afuera, y un GitHub Project con columnas Por hacer, En curso y Hecho que los contenga. Verificar con `gh issue list` y `gh project item-list`.

## 8. Documentación e integración

- [ ] 8.1 Escribir el `README.md` en español (qué es, cómo se trabajó con OpenSpec, TDD y GGA, requisitos y cómo levantar todo) y actualizar `CLAUDE.md` con los comandos reales. Verificar siguiendo el README desde un clon limpio: `pnpm install`, `docker compose up -d`, `pnpm test`.
- [ ] 8.2 Correr `openspec validate base-del-repo --strict` y todos los comandos de calidad de la raíz, y confirmar que pasan.

## Workflow follow-up

- Archivar el cambio con `/openspec-archive-change` en esta misma rama.
- Pushear `cambio/base-del-repo` y abrir el PR hacia `main` con el resumen, el link a la propuesta y `Closes #1`.
- Mergear sin squash cuando la CI esté en verde y GGA sin observaciones.
