# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Brief del proyecto

El brief es la fuente de verdad del proyecto (reglas de negocio RN-01 a RN-16, alcance, stack, orden de los cambios y pendientes). Se importa acá para tenerlo presente en cada sesión:

@brief.md

Si algo del código o de un pedido contradice el brief, avisar antes de seguir. Lo marcado como **Supuesto** o listado en "Pendientes por definir" se confirma con el usuario antes de implementarlo; cuando se decida, actualizar el brief.

## Comandos

Desde la raíz (corren en los dos paquetes con `pnpm -r`):

- `pnpm test` · `pnpm lint` · `pnpm typecheck` · `pnpm format` / `pnpm format:check`
- `docker compose up -d`: PostgreSQL 18 con las bases `puntajes` (desarrollo) y `puntajes_test` (tests). Requiere `.env` y `backend/.env` copiados de sus `.env.example`.
- `pnpm --filter backend start:dev` (API en el puerto 3001, Swagger en `/api/docs`) · `pnpm --filter frontend dev` (web en el 3000).

Un test puntual:

- Backend, unitario (`src/**/*.spec.ts`): `pnpm --filter backend exec vitest run src/ruta/archivo.spec.ts`
- Backend, e2e (`test/*.e2e-spec.ts`): `pnpm --filter backend exec vitest run --config vitest.config.e2e.ts test/health.e2e-spec.ts`
- Frontend (`src/**/*.test.tsx`): `pnpm --filter frontend exec vitest run src/app/page.test.tsx`
- Filtrar por nombre: agregar `-t "texto del it"`.

Prisma: `pnpm --filter backend exec prisma <comando>` (la config está en `backend/prisma.config.ts`, el cliente se genera en `backend/src/generated/`, que está ignorado).

## Notas técnicas

- El backend es **ESM** (NestJS 12): los imports relativos terminan en `.js`, no existe `__dirname` (usar `import.meta.dirname`) y los mocks son `vi.fn()`.
- `backend/src/app.setup.ts` (`configureApp`) concentra el prefijo `/api`, helmet y Swagger; lo usan `main.ts` y los tests e2e, así que toda configuración global va ahí.
- pnpm 12 exige aprobar los scripts de instalación: si una dependencia nueva lo necesita, agregarla a `allowBuilds` en `pnpm-workspace.yaml` (y preguntar antes si no es evidente por qué la necesita).
- El hook de pre-commit corre GGA (reglas en `AGENTS.md`) y después lint-staged. Si GGA rechaza un commit, corregir lo que marca; `SKIP_GGA=1` solo con autorización explícita del usuario.
- Las skills oficiales de NestJS están en `.claude/skills/nestjs*`. Ojo: recomiendan `@nestjs/authentication` en lugar de Passport, que es lo que dice el brief; consultarlo con el usuario antes del cambio 2.

## Forma de trabajo

- **OpenSpec:** un cambio por vez, en el orden de la sección 6 del brief. No empezar a codear un cambio sin su especificación.
- **Ramas:** nunca commitear ni pushear a `main`. Cada cambio de OpenSpec va en `cambio/<nombre-del-cambio>`, creada desde `main` antes de la propuesta, y termina en un PR a `main` (merge sin squash). Cada cambio tiene su issue en GitHub; el PR lo cierra con `Closes #N`.
- **TDD visible en el historial:** test que falla → código mínimo → refactor, en commits chicos que reflejen ese ciclo. El proceso es parte del valor del portfolio.
- **GGA** corre como hook de commit; un cambio se cierra con tests pasando y GGA sin observaciones pendientes.
- Instalación y configuración de OpenSpec y GGA: seguir su documentación oficial, no improvisar.

## Arquitectura prevista (puntos que cruzan varios archivos)

- Monorepo pnpm con `backend/` (NestJS + Prisma/PostgreSQL) y `frontend/` (Next.js App Router). El cliente de la API del frontend se **genera** desde el Swagger del backend: no escribir tipos de la API a mano.
- La lógica de negocio (cooldown de una semana, promedio publicado, umbral de 20 puntos con mínimo de 5 calificaciones) va en funciones/servicios **puros**, con el **reloj inyectado** para testear el cooldown sin esperar.
- El quiz es estado del **backend**: entrega una pregunta por vez, nunca manda las siguientes ni la respuesta correcta al cliente, y persiste el sorteo para retomar en la misma pregunta tras recargar.
- Las calificaciones en revisión (anti review bombing) **no** entran al promedio público hasta que un admin las aprueba.
- JWT en cookie httpOnly; el middleware de Next protege rutas por rol.
- Respetar la lista de cosas "dejadas afuera a propósito" en el stack (axios, lodash, Redux, etc.): no agregarlas.
