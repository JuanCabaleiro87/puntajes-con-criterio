# Tasks

## 1. Regla y base de datos

- [x] 1.1 TDD: unitarios en rojo de `isAtypical`, y en verde la función con `MIN_RATINGS_FOR_REVIEW` y `MAX_SCORE_DEVIATION` en `rating-rules.ts`. Casos:
  - 4 publicadas nunca es atípica.
  - Con 5: alejarse exactamente 20 no es atípica; 21 sí, para arriba y para abajo.
  - Con un promedio de 70,4, un 91 es atípica.
  - Sin promedio no es atípica.
- [x] 1.2 Migrar el modelo:
  - `RatingStatus` suma `IN_REVIEW` y `REJECTED`.
  - `Rating` suma `justification?`, `rejectionReason?`, `decidedAt?` y `decidedById?`, con FK a `User` en `SetNull`.
  - El índice único `(userId, gameId)` pasa a ser parcial con `raw(...)`, con el texto normalizado de Postgres.
  - Reemplazar los `findUnique({ userId_gameId })` por `findFirst`.
  - Verificar que `migrate diff` no muestre diferencias y que todos los e2e sigan en verde.
- [x] 1.3 Refactor: mover el bloqueo del juego y el recálculo a `ratings/game-average.ts` (`lockActiveGame`, `refreshGameAverage`), con los e2e en verde.

## 2. Calificar (backend)

- [x] 2.1 TDD: e2e en rojo de `GET /api/games/:gameId/rating` con `status`, y en verde `MyRatingDto` con `MyRatingStatus`. Casos:
  - `NONE`.
  - `PUBLISHED` con puntaje y fecha.
  - `IN_REVIEW`.
  - `REJECTED` con el motivo.
  - Con una rechazada y una publicada después, la publicada.
  - Actualizar los e2e existentes que usaban `rated`.
- [x] 2.2 TDD: e2e en rojo de calificar con la regla, y en verde la detección dentro de la transacción. Casos:
  - 4 publicadas y un puntaje extremo: se publica.
  - Con 5, atípica sin justificación: 422, sin registrar.
  - Con justificación: 201 `IN_REVIEW`, y el promedio y la cantidad no cambian.
  - Justificación de 10 y de 500, válida; " malo " o una de 501, 400. Se guarda sin los espacios de los extremos.
  - No atípica con justificación: se publica y no la guarda.
  - En revisión, calificar de nuevo da 409.
  - Rechazada, calificar de nuevo: 201, y la rechazada sigue guardada.
- [x] 2.3 TDD: e2e en rojo de la reseña con la calificación en revisión o rechazada (403), y en verde `ReviewsService.write` buscando la publicada.

## 3. Moderación de calificaciones (backend)

- [x] 3.1 TDD: e2e en rojo de `GET /api/admin/ratings/in-review`, y en verde el listado. Casos:
  - 401 sin sesión y 403 con rol `USER`.
  - De la más vieja a la más nueva, con el juego (promedio y cantidad actuales), el autor, el puntaje, la justificación, la fecha y el total.
  - Sin las de juegos dados de baja.
  - `mine` en las propias.
  - De a 20.
- [x] 3.2 TDD: e2e en rojo de aprobar y rechazar, y en verde los endpoints. Casos:
  - Aprobar publica la calificación, recalcula el promedio (5 con promedio 80 más un 20 da 70, con 6) y guarda quién la decidió y cuándo; después, el autor puede reseñar.
  - Rechazar con un motivo de 10 a 500 caracteres; el autor lo ve, y el promedio no cambia. Un motivo inválido da 400.
  - La propia da 403, y otro admin sí puede decidirla.
  - Una ya decidida da 409. Una inexistente o de un juego dado de baja, 404.
  - Dos decisiones simultáneas, contra el servicio: una sale bien y la otra da 409.
  - Una aprobación simultánea con una calificación nueva del mismo juego: el promedio final incluye las dos.
- [x] 3.3 Correr `pnpm api:generate` y commitear los dos archivos tal como salen, sin formatearlos. Verificar con `pnpm typecheck` y con un segundo `pnpm api:generate` que no deja cambios. Adaptar a `status` lo mínimo del frontend que deje de compilar, con sus tests en verde.

## 4. Seed

- [x] 4.1 TDD: e2e del seed en rojo, y en verde `seed-ratings.ts`. Casos:
  - Crea `jugador2` a `jugador6`, que inician sesión con la contraseña del usuario común.
  - Crea 5 calificaciones publicadas en _Celeste_, _Hollow Knight_ y _Doom_, con sus promedios.
  - Correrlo dos veces no duplica usuarios ni calificaciones, ni cambia los promedios.
  - Si un usuario de ejemplo ya calificó uno de esos juegos, no le crea otra.
  - Actualizar el log del seed para que nombre también a los usuarios de ejemplo y sus calificaciones.

## 5. Frontend del autor

- [ ] 5.1 TDD: tests en rojo de `isAtypical` del frontend, con los mismos casos que el backend, y en verde `src/lib/rating/atypical.ts`.
- [ ] 5.2 TDD: tests en rojo de la justificación en `RatingForm`, y en verde. Casos:
  - Con 5 calificaciones y promedio 82, elegir 15 muestra el mensaje con el promedio y el campo, y no deja enviar sin una justificación válida.
  - Elegir 75 no lo muestra.
  - Con menos de 5 calificaciones, nunca.
  - La confirmación avisa que va a revisión, y el envío manda la justificación.
  - Un 422 del servidor muestra el campo y un toast.
- [ ] 5.3 TDD: tests en rojo de `RatingSection` por estado, y en verde. Casos:
  - `IN_REVIEW`: "le diste 15 · Injugable (en revisión)", con el aviso y sin reseña.
  - `REJECTED`: el aviso, "Ver motivo" con el modal, y el formulario con el slider en 50, sin pedir el quiz.
  - Al calificar con una atípica, pasa a "en revisión" sin recargar.
  - Actualizar los fixtures y los tests existentes a `status`.
  - Generalizar el modal "Ver motivo" para reusarlo.

## 6. Frontend de la moderación

- [ ] 6.1 Refactor: generalizar `RejectReviewDialog` en `RejectDialog`, con el título y la descripción como props, con los tests de la moderación de reseñas en verde.
- [ ] 6.2 TDD: tests en rojo de `RatingsInReviewList`, y en verde el componente, con los hooks `useRatingsInReview` y `useDecideRating`. Casos:
  - Cada calificación con el juego enlazado, el autor, el puntaje con su texto, el promedio actual, la fecha y la justificación.
  - Aprobar con confirmación.
  - Rechazar con un motivo válido.
  - La decidida desaparece.
  - Las propias sin botones y con la aclaración.
  - Un 409 muestra un toast y recarga.
  - Sin calificaciones en revisión, el aviso.
- [ ] 6.3 TDD: tests en rojo del enlace "Calificaciones en revisión (N)", y en verde. Sumarlo a `/admin` y crear la página `/admin/calificaciones`. Verificar con `next build`.

## 7. Documentación y cierre

- [ ] 7.1 Revisar que el brief refleja lo implementado. En CLAUDE.md, anotar:
  - la regla en `isAtypical`, duplicada en el frontend;
  - el índice único parcial de las calificaciones;
  - que el promedio solo se escribe con `refreshGameAverage`, con el juego bloqueado;
  - los usuarios de ejemplo del seed.
- [ ] 7.2 Verificación integral: `pnpm format:check`, `lint`, `typecheck`, `test` y `next build` en verde. Después, una prueba manual en el navegador con el seed:
  - Calificar _Celeste_ con un 20 y ver el pedido de justificación.
  - Verla en revisión, sin reseña.
  - Rechazarla con el otro admin, ver el motivo y calificar de nuevo con un 85.
  - Aprobar una atípica y ver el promedio actualizado.
  - Comprobar que un admin no puede decidir sus propias calificaciones.

## Workflow follow-up

- Archivar el cambio con sus specs sincronizadas.
