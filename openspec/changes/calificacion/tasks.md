# Tasks

## 1. Base de datos

- [x] 1.1 Crear el modelo y su migración:
  - Agregar al schema el enum `RatingStatus` (`PUBLISHED`) y el modelo `Rating` (`score`, `status`, `createdAt`, FK a usuario y juego en `Cascade`, `@@unique([userId, gameId])`).
  - Agregar `averageScore Float?` y `ratingCount Int @default(0)` en `Game`.
  - Crear la migración `calificacion` y sumar `"ratings"` al TRUNCATE de `test/utils/database.ts`.
  - Verificar que se aplica en `puntajes` y `puntajes_test`, que `prisma migrate diff` no muestra diferencias y que los e2e existentes siguen en verde.

## 2. API de calificación (backend)

- [x] 2.1 TDD: e2e en rojo de `GET /api/games/:gameId/rating`, y en verde el módulo `ratings` con su controller, `MyRatingDto` y el servicio. Casos:
  - Sin sesión, 401.
  - Sin calificación, `rated: false`.
  - Con una calificación cargada en la base, el puntaje y la fecha.
  - Juego inexistente, dado de baja o con un id que no es UUID, 404.
- [x] 2.2 TDD: e2e en rojo de `POST /api/games/:gameId/rating`, y en verde el alta, con `hasPassed` exportado desde `QuizModule`. Casos:
  - Con el quiz aprobado, 201 con el puntaje y la fecha del `Clock`; después el `GET` lo refleja. Lo mismo para un admin.
  - Puntajes 1 y 100 válidos; 0, 101, 50.5 y un texto, 400.
  - Sin quiz, con el quiz en curso o en cooldown, 403 sin registrar nada.
  - Juego dado de baja, 404.
- [x] 2.3 TDD: e2e en rojo de la unicidad, y en verde la traducción del P2002 a 409:
  - Un segundo intento responde 409 y deja la primera calificación intacta.
  - Dos pedidos simultáneos del mismo usuario: uno 201, el otro 409, y una sola fila.
- [ ] 2.4 TDD: e2e en rojo del promedio, y en verde el recálculo en la transacción, con la fila del juego bloqueada y `averageScore` y `ratingCount` en `GameSummaryDto.from`:
  - Sin calificaciones, el listado y el detalle dan `averageScore: null` y `ratingCount: 0`.
  - Después de calificar con 80, dan 80 y 1.
  - Dos usuarios que califican a la vez con 60 y 90 dejan 75 y 2.
- [ ] 2.5 TDD: e2e en rojo del orden del listado, y en verde el nuevo `orderBy`. Casos:
  - Por promedio de mayor a menor, con los juegos sin calificaciones al final por nombre.
  - Empate de promedio, por nombre.
  - Un juego con promedio 80,6 va antes que uno con 80,4, aunque los dos redondeen distinto.
  - Revisar que los e2e del catálogo que suponían orden por nombre sigan en verde, porque sus juegos no tienen calificaciones.
- [ ] 2.6 Correr `pnpm api:generate` y commitear `backend/openapi.json` y `frontend/src/api/schema.d.ts` tal como salen. Verificar con `pnpm typecheck`.

## 3. Frontend

- [ ] 3.1 TDD: tests unitarios de `scoreLabel` en rojo, y la función en verde. Cubren los límites de cada tramo: 1, 30, 31, 50, 51, 65, 66, 80, 81, 90, 91, 95, 96 y 100.
- [ ] 3.2 TDD: tests en rojo de `AverageScore` con la cantidad ("72 / 100 · 3 calificaciones", "1 calificación" en singular, "Sin calificaciones todavía"), y el componente en verde. Pasarle `ratingCount` desde la tarjeta del catálogo y desde el detalle, y actualizar sus tests y fixtures.
- [ ] 3.3 Agregar el slider de shadcn/ui con su CLI, para el estilo `base-nova`. Si el CLI pide instalar dependencias, frenar y avisar. Crear los hooks `useMyRating` y `useRateGame` (`src/lib/rating/use-rating.ts`) y el fixture de MSW de la calificación propia. Verificar con `pnpm typecheck` y `lint`.
- [ ] 3.4 TDD: tests en rojo de `RatingForm`, y el componente en verde. Casos:
  - Arranca en 50, con "Jugable" debajo.
  - Mover el slider o escribir el número actualiza el otro control y el texto.
  - Un valor como 120 muestra un error y deshabilita el envío.
  - Al enviar pide confirmación con el puntaje. Cancelar no manda nada; confirmar manda el `POST`.
  - Un 409 muestra un toast.
- [ ] 3.5 TDD: tests en rojo de la sección del detalle, y en verde `RatingSection` (ex `QuizCallToAction`). Casos:
  - Con el quiz aprobado y sin calificación, muestra el formulario.
  - Ya calificado, muestra "le diste 85 · ¡Juegazo!" y "Volver al catálogo", y no pide el estado del quiz.
  - Al confirmar, la sección pasa a mostrar la calificación y el promedio del detalle se actualiza.
  - Se mantienen los casos que ya existían para sin sesión, `AVAILABLE`, `IN_PROGRESS` y `COOLDOWN`.
  - Cambiar `PASSED_MESSAGE` a "Quiz aprobado: ya podés calificar el juego." y actualizar el test de la página del quiz.

## 4. Documentación y cierre

- [ ] 4.1 Revisar que el brief refleja lo implementado y actualizar CLAUDE.md con lo que cruza archivos: el promedio guardado en `Game`, que se recalcula solo desde `RatingsService` bajo el lock de la fila, y que las calificaciones se cuentan por su estado.
- [ ] 4.2 Verificación integral: `pnpm format:check`, `lint`, `typecheck`, `test` y `next build` en verde. Después, una prueba manual en el navegador con el seed:
  - Aprobar un quiz, ver el formulario, mover el slider y escribir, cancelar la confirmación y después confirmar.
  - Ver la calificación propia y el promedio actualizado en el detalle y en el listado.
  - Calificar otro juego con el otro usuario y ver el orden del listado.

## Workflow follow-up

- Archivar el cambio con sus specs sincronizadas.
- Abrir el PR a `main` con `Closes #5`, esperar la CI en verde y mergear sin squash.
