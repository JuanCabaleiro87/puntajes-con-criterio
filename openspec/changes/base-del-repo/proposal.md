# Proposal

## Why

El repo solo tiene el brief. Antes de implementar cualquier regla de negocio hace falta la base sobre la que se apoyan los cambios 2 a 7. Esa base incluye el monorepo, las dependencias del stack, una base de datos local con una base separada para tests, lint y formato, revisión de cada commit con GGA y CI. Además, el objetivo del portfolio es que el flujo de trabajo quede visible en el historial, y eso requiere que las herramientas que lo hacen cumplir estén configuradas desde el primer commit de código.

## What Changes

- Monorepo con **pnpm workspaces**: `backend/` y `frontend/`, con scripts en la raíz que corren lint, typecheck, tests y formato en ambos paquetes.
- `backend/`: esqueleto de NestJS con TypeScript, con **todas las dependencias del stack instaladas** (Prisma con el adaptador `pg`, Passport/JWT, argon2, class-validator, class-transformer, Swagger, throttler, helmet, Vitest, supertest y faker). Expone un endpoint de salud y la documentación de Swagger, con helmet y throttler aplicados.
- `frontend/`: esqueleto de Next.js (App Router) con TypeScript, Tailwind y shadcn/ui, con **todas las dependencias del stack instaladas** (TanStack Query, React Hook Form, zod, openapi-typescript, Vitest, React Testing Library, MSW y Playwright). Incluye una página inicial con su test.
- **Docker Compose** con PostgreSQL, una base para desarrollo y otra separada para tests, y `.env.example` en la raíz y en cada paquete.
- **Calidad:** ESLint con typescript-eslint y `sonarjs`, Prettier compartido, y husky con lint-staged. El hook de pre-commit corre **GGA** (proveedor Claude) con reglas propias en `AGENTS.md`.
- **CI** en GitHub Actions: instala con lockfile congelado y corre formato, lint, typecheck y tests en cada push y PR.
- `.gitattributes` para normalizar finales de línea a LF.
- README en español: qué es el proyecto, cómo se usó el flujo (OpenSpec, TDD, GGA) y cómo levantar todo.

Fuera de este cambio: modelos de Prisma, migraciones, seed y cliente de API generado. Llegan con el cambio 2, cuando exista algo que modelar y documentar.

## Capabilities

### New Capabilities

- `entorno-de-desarrollo`: lo que un desarrollador o la CI pueden esperar del repo: levantar el entorno con pocos comandos, verificar calidad desde la raíz, que cada commit pase por la revisión de GGA y que la CI valide cada push.

### Modified Capabilities

Ninguna (no hay specs previas).

## Impact

- Archivos nuevos en la raíz: `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `docker-compose.yml`, `.env.example`, `.gitattributes`, `.gitignore`, `.prettierrc`, `.nvmrc`, `.husky/`, `.gga`, `AGENTS.md`, `.github/workflows/ci.yml` y `README.md`.
- Paquetes nuevos: `backend/` y `frontend/`.
- Requisitos locales: Node 26, pnpm, Docker, GGA y el CLI de Claude (este último solo para commitear).
- `CLAUDE.md` se actualiza con los comandos reales.
