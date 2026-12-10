# Design

## Context

Este cambio se apoya en lo que dejó el cambio 5:

- `Rating` tiene una fila por usuario y juego, con estado.
- `RatingsService` y `assertActiveGame` ya existen.
- El detalle arma su sección para calificar en `RatingSection`, y ya calificado muestra `RatedMessage`.

Las rutas de administración usan `@Roles(Role.ADMIN)` a nivel de controller, y `/admin/:path*` ya está en el `matcher` del proxy. El seed crea las cuentas desde `SEED_ACCOUNTS` en `seed-users.ts`.

La motivación está en proposal.md y el comportamiento en `specs/resenas`, `specs/moderacion-de-resenas`, `specs/calificacion` y `specs/autorizacion-por-rol`.

## Goals / Non-Goals

**Goals:**

- Que la regla "una reseña vigente por usuario y juego" la garantice la base, también ante envíos simultáneos.
- Que una decisión de moderación no pise a otra: la segunda recibe 409.
- Guardar el historial de rechazos, que va a usar el listado de reseñas propias de la fase 2.

**Non-Goals:**

- El listado de reseñas propias (fase 2).
- Notificar al autor cuando se decide su reseña: se entera al abrir el detalle.
- Editar o borrar reseñas, o deshacer una decisión.
- Las calificaciones atípicas: son el cambio 7.

## Decisions

### 1. Modelo `Review`, ligado a la calificación

`Review` tiene estos campos:

- `id` y `ratingId`, con FK a `Rating` en `Cascade`.
- `text` (`VarChar(1000)`).
- `status`: un enum `ReviewStatus`, con `PENDING`, `APPROVED` y `REJECTED`.
- `rejectionReason?` (`VarChar(500)`).
- `createdAt`, `decidedAt?` y `decidedById?`, este último con FK a `User` y `SetNull`.

Ligarla a `Rating` y no a usuario y juego por separado tiene dos ventajas:

- Expresa la regla "reseña quien calificó": sin calificación no hay `ratingId`.
- Trae el puntaje del autor con un join, que es justo lo que muestran el listado público y la moderación.

El autor y el juego salen de la calificación.

Lleva un índice único parcial sobre `ratingId` para `PENDING` y `APPROVED`: así como mucho una está vigente, las rechazadas se acumulan y un P2002 se traduce a 409. Si `partialIndexes` no acepta un `IN` sobre el enum, el índice se escribe en SQL a mano en la migración y se deja comentado en el schema.

Alternativa descartada: guardar la reseña en columnas de `Rating`. No deja guardar el historial de rechazos.

### 2. Decidir con un `updateMany` condicional

Aprobar y rechazar hacen un `updateMany` con `where: { id, status: PENDING }`:

- Si actualiza 0 filas, se vuelve a leer la reseña. Si no existe o su juego fue dado de baja, responde 404; si existe, ya fue decidida y responde 409.
- Dos admins simultáneos no pueden decidir los dos, porque el segundo `UPDATE` ya no matchea `PENDING`.

Es el mismo patrón que las respuestas del quiz, y no hace falta un lock.

La regla de no decidir lo propio se comprueba antes, leyendo el autor de la reseña: si es el admin del request, responde 403.

La aprobación no toca el promedio: el puntaje ya estaba publicado desde el cambio 5.

### 3. API

Para el autor y los visitantes:

| Ruta                                   | Qué hace                                                                                                                                                                                                               |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/games/:gameId/review`        | La reseña propia, con sesión. Devuelve `MyReviewDto { status: NONE \| PENDING \| APPROVED \| REJECTED, text?, rejectionReason?, createdAt? }`, armado desde la última reseña del usuario en el juego, por `createdAt`. |
| `POST /api/games/:gameId/review`       | Body `{ text }`, con `@Transform` para quitar los espacios de los extremos y `@Length(10, 1000)`. Responde 201 con `MyReviewDto`. Errores: 400, 401, 403 sin calificación, 404 y 409.                                  |
| `GET /api/games/:gameId/reviews?page=` | `@Public()`, de a 10 (`REVIEWS_PAGE_SIZE`). Devuelve `{ items: PublicReviewDto[], total, page, pageSize }`, con `PublicReviewDto { id, username, score, text, approvedAt }`.                                           |

Para la moderación, en `@Roles(Role.ADMIN)`:

| Ruta                                   | Qué hace                                                                                                                                                                                            |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/admin/reviews/pending?page=` | De a 20, de la más vieja a la más nueva, solo de juegos activos. Cada item es `PendingReviewDto { id, game: { id, name }, username, score, text, createdAt, mine }`, y la respuesta lleva el total. |
| `POST /api/admin/reviews/:id/approve`  | Responde 200 con `{ status }`.                                                                                                                                                                      |
| `POST /api/admin/reviews/:id/reject`   | Body `{ reason }`, con el trim y `@Length(10, 500)`. Responde 200 con `{ status }`.                                                                                                                 |

Las constantes de los largos van en `reviews/review-rules.ts`: `MIN_REVIEW_LENGTH`, `MAX_REVIEW_LENGTH`, `MIN_REASON_LENGTH`, `MAX_REASON_LENGTH`, `REVIEWS_PAGE_SIZE` y `PENDING_PAGE_SIZE`.

Va un módulo nuevo, `backend/src/reviews/`, con dos controllers (`ReviewsController` y `AdminReviewsController`) y un servicio.

Para comprobar que el usuario calificó se consulta `Rating` directo, por `userId` y `gameId`. No hace falta exponer nada de `RatingsService`.

### 4. Frontend

- **Hooks en `src/lib/reviews/`:**
  - `useMyReview(gameId, enabled)` y `useWriteReview(gameId)`.
  - `useGameReviews(gameId)`, con `useInfiniteQuery` por página: así funciona "Mostrar más".
  - Para la moderación, `usePendingReviews()` (también infinita) y `useDecideReview()`. Al decidir, invalida las pendientes.
- **Detalle:** `RatedMessage` pasa a incluir `MyReviewStatus`, que usa `useMyReview` y muestra según el estado:
  - la invitación con `ReviewForm`;
  - "pendiente";
  - "publicada";
  - "rechazada", con el botón "Ver motivo", que abre un `AlertDialog` con un solo botón "Cerrar", y `ReviewForm` precargado.
- **`ReviewForm`:** un `Textarea` con React Hook Form y zod: trim y 10 a 1000 caracteres, con un contador "N / 1000". Al enviar, guarda la respuesta en la caché de la reseña propia.
- **`GameReviews`:** lista las aprobadas debajo de la sección para calificar.
  - Usa `scoreLabel` y la fecha con `Intl` `es-AR`, `dateStyle: 'long'`.
  - Muestra el texto con `whitespace-pre-line`. React escapa el HTML, así que no hace falta sanitizar nada.
- **Moderación:**
  - `app/admin/resenas/page.tsx` con `PendingReviewList`.
  - "Aprobar" reutiliza `ConfirmDialog`.
  - "Rechazar" usa un `RejectReviewDialog` con un `Textarea` y validación zod de 10 a 500 caracteres.
  - Una reseña propia (`mine`) muestra el texto "La tiene que revisar otro admin" en lugar de los botones.
  - Un 409 muestra un toast ("Otro admin la decidió primero") y recarga el listado.
- **`/admin`:** pasa a ser un componente cliente chico que usa `usePendingReviews()` para mostrar "Reseñas pendientes (N)" con el `total`. Mientras carga, se ve "Reseñas pendientes".

### 5. Seed con dos admins

`SEED_ACCOUNTS` suma `{ role: ADMIN, usernameVar: 'SEED_ADMIN2_USERNAME', passwordVar: 'SEED_ADMIN2_PASSWORD' }`.

Las variables van también en:

- `backend/.env.example`, con el usuario `admin2`;
- el e2e del seed;
- la CI, si corre el seed;
- el README.

Si falta alguna variable, el seed sigue fallando antes de escribir, como ya hace.

## Risks / Trade-offs

- **[Variables nuevas del seed: un `backend/.env` existente sin `SEED_ADMIN2_*` hace fallar el seed]** → El error ya dice qué variable falta. Además se avisa en el README y en el resumen del PR.
- **[`partialIndexes` con `IN` sobre un enum]** → Si Prisma no lo acepta, va SQL a mano en la migración, comentado en el schema, y `migrate diff` se verifica igual.
- **[Listado de pendientes paginado de a 20]** → En el MVP alcanza. "Mostrar más" usa el mismo patrón que el listado público.
- **[La moderación no avisa al autor]** → Ve el estado al volver al juego. Las notificaciones están en la fase 2.

## Migration Plan

- **Migración:** crea el enum `ReviewStatus`, la tabla `reviews` con sus FKs y el índice único parcial.
- **Tests:** `test/utils/database.ts` suma `"reviews"` al TRUNCATE.
- **Entornos existentes:** hay que agregar `SEED_ADMIN2_USERNAME` y `SEED_ADMIN2_PASSWORD` al `backend/.env` antes de volver a correr el seed.
- **Rollback:** revertir la migración y sacar la cuenta del `SEED_ACCOUNTS`.
