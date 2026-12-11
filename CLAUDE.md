# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Brief del proyecto

El brief es la fuente de verdad del proyecto (reglas de negocio RN-01 a RN-16, alcance, stack, orden de los cambios y pendientes). Se importa acá para tenerlo presente en cada sesión:

@brief.md

Si algo del código o de un pedido contradice el brief, avisar antes de seguir. Lo marcado como **Supuesto** o listado en "Pendientes por definir" se confirma con el usuario antes de implementarlo; cuando se decida, actualizar el brief.

## Comandos

Desde la raíz (corren en los dos paquetes con `pnpm -r`):

- `pnpm test` · `pnpm lint` · `pnpm typecheck` · `pnpm format` / `pnpm format:check`
- `docker compose up -d`: PostgreSQL 18 con las bases `puntajes` (desarrollo) y `puntajes_test` (tests). Requiere `.env`, `backend/.env` y `frontend/.env` copiados de sus `.env.example` (`JWT_SECRET` tiene que ser el mismo en backend y frontend).
- `pnpm --filter backend exec prisma migrate deploy` y después `pnpm --filter backend db:seed`: crea los dos admins (`SEED_ADMIN_*` y `SEED_ADMIN2_*`) y el usuario común con las variables `SEED_*`, los géneros, las plataformas y los juegos de ejemplo (`backend/src/seed/data/`), y los usuarios de ejemplo `jugador2` a `jugador6` (con la contraseña de `SEED_USER_PASSWORD`) con calificaciones publicadas en _Celeste_, _Hollow Knight_ y _Doom_, para que haya promedios y se pueda probar el anti review bombing. Es idempotente.
- `pnpm api:generate`: exporta `backend/openapi.json` y regenera `frontend/src/api/schema.d.ts`. Correrlo después de cambiar cualquier endpoint o DTO; los dos archivos se versionan y la CI falla si quedaron desactualizados.
- `pnpm --filter backend start:dev` (API en el puerto 3001, Swagger en `/api/docs`) · `pnpm --filter frontend dev` (web en el 3000).

Un test puntual:

- Backend, unitario (`src/**/*.spec.ts`): `pnpm --filter backend exec vitest run src/ruta/archivo.spec.ts`
- Backend, e2e (`test/*.e2e-spec.ts`): `pnpm --filter backend exec vitest run --config vitest.config.e2e.ts test/health.e2e-spec.ts`
- Frontend (`src/**/*.test.tsx`): `pnpm --filter frontend exec vitest run src/app/page.test.tsx`
- Filtrar por nombre: agregar `-t "texto del it"`.

Prisma: `pnpm --filter backend exec prisma <comando>` (la config está en `backend/prisma.config.ts`, el cliente se genera en `backend/src/generated/`, que está ignorado). En Prisma 7, `migrate dev` no regenera el cliente: después de cambiar el schema, correr también `prisma generate`. El índice único parcial de los juegos usa la preview feature `partialIndexes`.

## Notas técnicas

- El backend es **ESM** (NestJS 12): los imports relativos terminan en `.js`, no existe `__dirname` (usar `import.meta.dirname`) y los mocks son `vi.fn()`.
- `backend/src/app.setup.ts` (`configureApp`) concentra el prefijo `/api`, helmet y Swagger; lo usan `main.ts` y los tests e2e, así que toda configuración global va ahí.
- pnpm 12 exige aprobar los scripts de instalación: si una dependencia nueva lo necesita, agregarla a `allowBuilds` en `pnpm-workspace.yaml` (y preguntar antes si no es evidente por qué la necesita).
- El hook de pre-commit corre GGA (reglas en `AGENTS.md`) y después lint-staged. Si GGA rechaza un commit, corregir lo que marca; `SKIP_GGA=1` solo con autorización explícita del usuario.
- Las skills oficiales de NestJS están en `.claude/skills/nestjs*`. Recomiendan `@nestjs/authentication`, pero se decidió Passport (ver brief): no migrar.
- **Autorización en el backend:** tres guards globales en `app.module.ts`, en este orden: throttler, `JwtAuthGuard` y `RolesGuard`. Toda ruta exige sesión salvo las marcadas con `@Public()`; las de administración llevan `@Roles(Role.ADMIN)`. El usuario (y su rol) se lee de la base en cada request; en el controller se obtiene con `@CurrentUser()`.
- **Frontend:** el navegador habla siempre con Next, que reescribe `/api/*` al backend (`API_URL`), así la cookie es de primera parte. Usar el cliente `api` de `frontend/src/api/client.ts` (openapi-fetch), nunca `fetch` a mano. `src/proxy.ts` (el middleware de Next 16) redirige según `resolveRedirect`; para proteger una página nueva, sumarla al `matcher` y a esa función. La sesión en componentes cliente se lee con `useSession()`.
- **Reloj y azar:** la hora sale del provider `Clock` (`backend/src/clock/`) y el azar del provider `Random` (`backend/src/random/`, sobre `crypto.randomInt`), nunca de `new Date()` ni de `Math.random()` en la lógica. En los e2e, `createTestApp({ now })` fija la hora con `FixedClock`, `createTestApp({ clock })` acepta un `AdjustableClock` que el test adelanta con `set`, y `createTestApp({ random })` un `ScriptedRandom` (`test/utils/random.ts`) que cada test programa con `script`.
- **Juegos:** las respuestas públicas se arman campo por campo (`GameSummaryDto.from`, `GameDto.from`) y nunca incluyen preguntas; las preguntas con su respuesta correcta solo salen por `/api/admin/...`. Un juego dado de baja tiene `deletedAt` y no aparece en ningún listado. Editar una pregunta sube su `version`.
- **Quiz:** su estado vive solo en el backend (`backend/src/quiz/`). Las reglas son funciones puras (`quiz-rules.ts`, `quiz-state.ts`) y `QuizStateDto` se arma campo por campo: ninguna respuesta del quiz incluye nunca `correctOption` ni las preguntas que siguen. Un quiz en curso cuya pregunta se borró o cambió de `version` se descarta sin penalidad al leerlo.
- **Calificaciones:** viven en `backend/src/ratings/`. Solo califica quien tiene el quiz `PASSED` (`QuizService.hasPassed`). Un índice único parcial permite una sola calificación `PUBLISHED` o `IN_REVIEW` por usuario y juego (→ 409); las `REJECTED` quedan como historial y habilitan volver a calificar. Agregar un valor a un enum y usarlo en un índice exige dos migraciones, porque Postgres no deja usar el valor nuevo en la misma transacción. El promedio y la cantidad de calificaciones `PUBLISHED` se guardan en `Game` (`averageScore`, `ratingCount`) para ordenar y paginar en la base: solo se escriben con `refreshGameAverage` (`game-average.ts`), que los recalcula desde las filas dentro de una transacción, después de `lockActiveGame` (`FOR UPDATE`). Todo lo que publique una calificación (calificar, aprobar una atípica, el seed) pasa por ahí.
- **Anti review bombing:** la regla está en `isAtypical` (`rating-rules.ts`: al menos 5 publicadas y más de 20 puntos contra el promedio exacto de las demás). El frontend tiene una copia en `src/lib/rating/atypical.ts` solo para pedir la justificación antes de enviar; decide el backend, que responde 422 si falta la justificación y el formulario la pide. Las atípicas quedan `IN_REVIEW` y no cuentan hasta que otro admin las aprueba (`RatingModerationService`, con el mismo `updateMany` condicionado y 409 que las reseñas). Solo reseña quien tiene la calificación `PUBLISHED`. El rango 1 a 100 está en `MIN_SCORE`/`MAX_SCORE` (backend y frontend), y el texto descriptivo del puntaje en `scoreLabel`.
- **Reseñas:** viven en `backend/src/reviews/` y se ligan a la calificación (`Review.ratingId`): solo reseña quien calificó, y el puntaje sale de ahí. Un índice único parcial (`raw(...)` en el schema, con el texto normalizado de Postgres para que `migrate diff` no marque diferencias) permite una sola reseña `PENDING` o `APPROVED` por calificación; las `REJECTED` quedan como historial. Aprobar o rechazar es un `updateMany` condicionado a `status: PENDING`: si no actualizó nada, otro admin la decidió antes y responde 409. Nadie decide sobre lo propio (403), y las de juegos dados de baja no se listan ni se deciden (404).
- **Tests del frontend:** MSW intercepta la red (`src/test/server.ts`, con `onUnhandledFrame: 'error'`) y `renderWithProviders` da un QueryClient nuevo por test. Lo que corre en Node (como `readSession`) va con `// @vitest-environment node`. El thumb del `Slider` de Base UI queda oculto en jsdom (no hay layout): se busca con `getByRole('slider', { hidden: true })`, sin nombre.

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
- JWT en cookie httpOnly; `proxy.ts` redirige por rol, pero la seguridad la pone el backend.
- Respetar la lista de cosas "dejadas afuera a propósito" en el stack (axios, lodash, Redux, etc.): no agregarlas.
