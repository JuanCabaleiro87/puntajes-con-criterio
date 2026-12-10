# Tasks

## 1. Base de datos y seed

- [x] 1.1 Crear el modelo y su migración:
  - Agregar al schema el enum `ReviewStatus` (`PENDING`, `APPROVED`, `REJECTED`) y el modelo `Review`: `ratingId` con FK en `Cascade`, `text`, `status`, `rejectionReason?`, `createdAt`, `decidedAt?` y `decidedById?` con FK a `User` en `SetNull`.
  - El índice único parcial sobre `ratingId` para `PENDING` y `APPROVED`. Si `partialIndexes` no acepta el `IN`, escribirlo en SQL a mano en la migración y comentarlo en el schema.
  - Crear la migración `resenas` y sumar `"reviews"` al TRUNCATE de los tests.
  - Verificar que `prisma migrate diff` no muestra diferencias y que los e2e existentes siguen en verde.
- [ ] 1.2 TDD: e2e del seed en rojo, con las variables `SEED_ADMIN2_*`: crea los dos admins y el usuario, y falla si falta `SEED_ADMIN2_PASSWORD`. Después, en verde, la cuenta nueva en `SEED_ACCOUNTS`. Actualizar `backend/.env.example` y el README.

## 2. Reseña propia (backend)

- [ ] 2.1 TDD: e2e en rojo de `GET /api/games/:gameId/review`, y en verde el módulo `reviews`, `MyReviewDto`, las constantes de `review-rules.ts` y la lectura. Casos:
  - Sin sesión, 401.
  - Juego inexistente o dado de baja, 404.
  - Sin reseña, `NONE`.
  - Con reseñas cargadas en la base, la última por fecha, con su texto y, si fue rechazada, su motivo.
- [ ] 2.2 TDD: e2e en rojo de `POST /api/games/:gameId/review`, y en verde el alta. Casos:
  - Con calificación, 201 `PENDING` con la fecha del `Clock`; lo mismo para un admin.
  - Sin calificación, 403.
  - Texto de 10 y de 1000 caracteres, válido; " ok " y uno de 1001, 400. El texto se guarda sin los espacios de los extremos.
  - Juego dado de baja, 404.
- [ ] 2.3 TDD: e2e en rojo de la unicidad, y en verde la traducción del P2002 a 409:
  - Con una pendiente o una aprobada, 409.
  - Con la última rechazada, 201, y la rechazada sigue guardada.
  - Dos envíos simultáneos: uno 201, el otro 409.

## 3. Listado público y moderación (backend)

- [ ] 3.1 TDD: e2e en rojo de `GET /api/games/:gameId/reviews`, y en verde el listado. Casos:
  - Sin sesión.
  - Solo las aprobadas, de la aprobada más recientemente a la más vieja, con usuario, puntaje, texto y `approvedAt`.
  - De a 10, con el total; la página 2 con 12 aprobadas trae 2.
  - Juego dado de baja, 404.
- [ ] 3.2 TDD: e2e en rojo de `GET /api/admin/reviews/pending`, y en verde el listado. Casos:
  - 401 sin sesión y 403 con rol `USER`.
  - De la más vieja a la más nueva, con el juego, el autor, el puntaje, el texto y el total.
  - Sin las de juegos dados de baja.
  - `mine` en las propias.
  - De a 20.
- [ ] 3.3 TDD: e2e en rojo de aprobar y rechazar, y en verde los endpoints con el `updateMany` condicional. Casos:
  - Aprobar deja la reseña en el listado público y guarda quién la decidió y cuándo.
  - Rechazar con un motivo de 10 a 500 caracteres; el autor lo ve en su reseña. Un motivo inválido da 400 y la reseña sigue pendiente.
  - La propia da 403, y otro admin sí puede decidirla.
  - Una ya decidida da 409. Una inexistente o de un juego dado de baja, 404.
  - Dos decisiones simultáneas: una 200 y la otra 409, contra el servicio.
- [ ] 3.4 Correr `pnpm api:generate` y commitear los dos archivos tal como salen, sin formatearlos. Verificar con `pnpm typecheck` y con un segundo `pnpm api:generate` que no deja cambios.

## 4. Frontend del autor y del visitante

- [ ] 4.1 Crear los hooks de `src/lib/reviews/` (`useMyReview`, `useWriteReview` y `useGameReviews` con `useInfiniteQuery`) y los fixtures de MSW de reseñas. Verificar con `typecheck` y `lint`.
- [ ] 4.2 TDD: tests en rojo de `ReviewForm`, y el componente en verde. Casos:
  - El contador "N / 1000".
  - Un texto de menos de 10 caracteres muestra un error y deshabilita el envío.
  - Precargado con un texto inicial.
  - Al enviar manda el texto, y un 409 muestra un toast.
- [ ] 4.3 TDD: tests en rojo del estado de la reseña en la sección del detalle, y `MyReviewStatus` en verde dentro de `RatedMessage`. Casos:
  - La invitación con el formulario.
  - Pendiente y aprobada.
  - Rechazada, con "Ver motivo" que abre el modal con el motivo, y el formulario precargado.
  - Al enviar, pasa a pendiente sin recargar.
  - Actualizar los tests de la sección que ya existían.
- [ ] 4.4 TDD: tests en rojo de `GameReviews`, y el componente en verde. Casos:
  - Usuario, "85 · ¡Juegazo!", fecha y texto.
  - Un texto con HTML se muestra literal, y los saltos de línea se respetan.
  - "Mostrar más" con 12 reseñas trae las que faltan y desaparece.
  - Sin reseñas, el aviso.
  - Sumarlo al detalle del juego.

## 5. Frontend de la moderación

- [ ] 5.1 TDD: tests en rojo de `PendingReviewList`, y el componente en verde, con los hooks `usePendingReviews` y `useDecideReview`. Casos:
  - Cada reseña con el juego enlazado, el autor, el puntaje con su texto, la fecha y el texto.
  - Aprobar con confirmación.
  - Rechazar abre el diálogo, que no deja confirmar sin un motivo válido y después manda el motivo.
  - La decidida desaparece.
  - Las propias sin botones y con la aclaración.
  - Un 409 muestra un toast y recarga.
  - Sin pendientes, el aviso.
- [ ] 5.2 TDD: tests en rojo del enlace "Reseñas pendientes (N)" en `/admin`, y en verde. Crear la página `/admin/resenas` y sacar el texto "Las reseñas llegan en un próximo cambio". Verificar con `next build`.

## 6. Documentación y cierre

- [ ] 6.1 Revisar que el brief refleja lo implementado. En CLAUDE.md, anotar:
  - que las reseñas viven en `backend/src/reviews/`, ligadas a la calificación;
  - el índice único de la reseña vigente;
  - la decisión con `updateMany` condicional;
  - que nadie decide sobre lo propio;
  - que el seed necesita `SEED_ADMIN2_*`.
- [ ] 6.2 Verificación integral: `pnpm format:check`, `lint`, `typecheck`, `test` y `next build` en verde. Después, una prueba manual en el navegador con el seed:
  - Calificar y escribir una reseña.
  - Moderarla con el otro admin: rechazarla con un motivo y verlo con "Ver motivo".
  - Corregirla y que la aprueben.
  - Verla publicada en el detalle.
  - Comprobar que un admin no puede decidir sus propias reseñas.

## Workflow follow-up

- Archivar el cambio con sus specs sincronizadas.
- Abrir el PR a `main` con `Closes #6`, esperar la CI en verde y mergear sin squash.
