# Design

## Context

Este cambio se apoya en lo que dejaron los cambios 5 y 6:

- `Rating` tiene un índice único `(userId, gameId)` y un enum `RatingStatus` con un solo valor, `PUBLISHED`.
- `RatingsService.rate` bloquea la fila del juego (`FOR UPDATE`), crea la calificación y recalcula `Game.averageScore` y `Game.ratingCount` desde las filas publicadas.
- La moderación de reseñas ya resolvió el patrón que se repite acá:
  - el `updateMany` condicional, que da 409 en una decisión repetida;
  - el 403 sobre lo propio;
  - el 404 para juegos dados de baja;
  - el diálogo de rechazo con motivo y el enlace con la cantidad en `/admin`.
- `GameDto` ya expone el promedio exacto (`averageScore`, sin redondear) y `ratingCount`.
- El seed corre con un `PrismaClient` directo, sin Nest (`src/seed/main.ts`).

La motivación está en proposal.md y el comportamiento en las specs del cambio.

## Goals / Non-Goals

**Goals:**

- Que la base garantice una sola calificación vigente (publicada o en revisión) por usuario y juego, también ante envíos simultáneos, y que deje calificar de nuevo después de un rechazo.
- Que la detección use exactamente las calificaciones publicadas del momento: la misma transacción que bloquea el juego para recalcular el promedio.
- Que la regla viva en una función pura, testeada sin base, y compartida en su forma por backend y frontend.

**Non-Goals:**

- Notificar al autor cuando se decide su calificación: se entera al abrir el detalle.
- Revisar calificaciones viejas que se volvieron atípicas porque cambió el promedio: la regla se aplica solo al registrar.
- Deshacer una decisión, o editar la justificación.

## Decisions

### 1. Estados y campos nuevos de `Rating`

- `RatingStatus` suma `IN_REVIEW` y `REJECTED`.
- `Rating` suma:
  - `justification?`, `VarChar(500)`;
  - `rejectionReason?`, `VarChar(500)`;
  - `decidedAt?`;
  - `decidedById?`, con FK a `User` en `SetNull` y la relación `decidedRatings`, como en `Review`.
- El índice único `(userId, gameId)` pasa a ser **parcial**, con `status IN ('PUBLISHED', 'IN_REVIEW')`.
  - Se escribe con `raw(...)` y el texto normalizado de Postgres, igual que el de las reseñas, para que `migrate diff` no marque diferencias.
  - Las rechazadas quedan fuera, así que se puede calificar de nuevo y el historial queda guardado.
  - El 409 ante dos envíos simultáneos sigue saliendo del índice.
- `findUnique({ userId_gameId })` deja de existir. Se reemplaza por `findFirst` según el caso:
  - **la calificación propia**: la última por `createdAt desc, id desc`;
  - **la reseña**: la publicada.

### 2. La regla, en una función pura

En `rating-rules.ts`, con las constantes `MIN_RATINGS_FOR_REVIEW = 5` y `MAX_SCORE_DEVIATION = 20`:

```ts
isAtypical(score: number, others: { average: number | null; count: number }): boolean
// count >= 5 && average !== null && Math.abs(score - average) > 20
```

- Se testea con unitarios, en los límites: 4 y 5 publicadas, exactamente 20, y 20,6 con un promedio de 70,4.
- El frontend tiene su copia en `src/lib/rating/atypical.ts`, con los mismos casos de test. El backend es la fuente de verdad. La copia solo sirve para pedir la justificación antes de enviar, y si se desincroniza, el 422 la corrige.

### 3. Calificar: detectar dentro de la transacción

`RatingsService.rate(userId, gameId, { score, justification? })`:

1. Comprueba que el juego exista y que el quiz esté aprobado, como hoy.
2. En la transacción, bloquea el juego (`FOR UPDATE`) y calcula el promedio y la cantidad de las publicadas (`aggregate`).
   - Como el usuario no tiene una calificación publicada (si la tuviera, el índice daría 409), esas son exactamente "las demás".
3. Si es atípica:
   - Sin `justification`, lanza `UnprocessableEntityException` (422) con un mensaje para el usuario, y no registra nada.
   - Con `justification`, crea la calificación `IN_REVIEW` y no toca el promedio.
4. Si no es atípica, crea la calificación `PUBLISHED`, sin la justificación, y recalcula el promedio.

**Alternativa descartada:** un endpoint aparte para preguntar si un puntaje es atípico. Duplicaría la lectura del promedio y no evitaría la carrera entre la pregunta y el envío.

**Por qué 422 y no 400:** el body es válido; lo que falta depende del estado del juego. El frontend lo distingue de un error de validación sin parsear mensajes.

### 4. Recálculo compartido

`refreshAverage` y el bloqueo del juego pasan de métodos privados a funciones exportadas en `ratings/game-average.ts`:

- `lockActiveGame(tx, gameId)`, que lanza 404 si el juego no existe o está dado de baja;
- `refreshGameAverage(tx, gameId)`.

Las usan `RatingsService`, la moderación y el seed. La regla de CLAUDE.md pasa a ser: el promedio solo se escribe con `refreshGameAverage`, dentro de una transacción con el juego bloqueado.

### 5. Moderación de calificaciones

Va en `RatingModerationService` y `AdminRatingsController` (`admin/ratings`, `@Roles(Role.ADMIN)`), dentro de `RatingsModule`:

- **`inReview(adminId, page)`:**
  - las `IN_REVIEW` de juegos activos, por `createdAt asc, id asc`, de a 20;
  - con el juego (id, nombre, `averageScore` y `ratingCount`), el autor, el puntaje, la fecha, la justificación y `mine`.
  - El promedio del juego es justo "el de las demás", porque la que está en revisión no cuenta.
- **`approve(adminId, id)`:**
  1. Busca la calificación de un juego activo (404) y comprueba que no sea propia (403).
  2. En una transacción, bloquea el juego y hace `updateMany({ where: { id, status: IN_REVIEW }, data: { status: PUBLISHED, decidedAt, decidedById } })`.
  3. Con `count === 0` responde 409. Si no, llama a `refreshGameAverage`.
- **`reject(adminId, id, { reason })`:**
  - las mismas comprobaciones, y el `updateMany` a `REJECTED` con el motivo;
  - no toca el promedio, porque la calificación nunca contó.
- `RejectRatingDto` repite las validaciones de `RejectReviewDto`: trim y de 10 a 500 caracteres. Ningún DTO ni constante sale del módulo de reseñas.

### 6. La calificación propia y la reseña

- **`MyRatingDto`:** pasa a tener `status`, con el enum `MyRatingStatus`: `NONE`, `PUBLISHED`, `IN_REVIEW` o `REJECTED`. Suma `score?`, `ratedAt?` y `rejectionReason?`, y desaparece `rated` (es el **BREAKING** de la propuesta).
- **`ReviewsService.write`:** busca la calificación `PUBLISHED`. Si no la encuentra, responde 403, también con la calificación en revisión o rechazada.

### 7. Frontend

- **`RatingForm`:** recibe `average` y `count` del juego, que lee `RatingSection` con `useGame(gameId)` (ya está en caché por el detalle).
  - Si `isAtypical(score, …)`, muestra el mensaje con humor y un `Textarea` "Justificación", con zod: trim y de 10 a 500 caracteres.
  - El envío se habilita solo con la justificación válida.
  - Si el servidor responde 422, pasa a modo atípico aunque el cálculo local diga otra cosa, y muestra el mensaje del servidor en un toast.
  - La confirmación agrega: "Va a revisión: un admin tiene que aprobarla antes de que cuente".
- **`RatingSection`:** decide por `rating.status`.
  - **`NONE`:** el estado del quiz, como hoy.
  - **`PUBLISHED`:** `RatedMessage`, con la reseña.
  - **`IN_REVIEW`:** "Ya calificaste este juego: le diste 15 · Injugable (en revisión)", con el aviso y "Volver al catálogo", y sin reseña.
  - **`REJECTED`:** el aviso, "Ver motivo" y `RatingForm`, sin pedir el estado del quiz.
- **`RejectReasonDialog`:** el modal "Ver motivo" de la reseña se generaliza, con el título como prop, para reusarlo con la calificación.
- **`RejectDialog`:** el diálogo "Rechazar" con motivo, hoy `RejectReviewDialog`, se generaliza (título y descripción como props) y lo usan las dos moderaciones. Es un refactor con sus tests en verde.
- **Moderación:**
  - `app/admin/calificaciones/page.tsx` con `RatingsInReviewList`;
  - los hooks `useRatingsInReview` (infinita) y `useDecideRating`, que al decidir invalidan el listado y los juegos, porque aprobar cambia el promedio;
  - en `/admin`, `RatingsInReviewLink`: "Calificaciones en revisión (N)".

### 8. Seed: usuarios y calificaciones de ejemplo

Va en `seed-ratings.ts`, después de `seedCatalog`:

- **Usuarios:** `jugador2` a `jugador6`, con rol `USER` y el hash de `SEED_USER_PASSWORD`. Se crean con `upsert`, igual que las cuentas: si ya existen, no se toca la contraseña.
- **Calificaciones:** publicadas en tres juegos del catálogo de ejemplo, con 5 cada uno, y fecha fija (una constante del seed, no la hora actual):

  | Juego           | Puntajes            | Promedio |
  | --------------- | ------------------- | -------- |
  | _Celeste_       | 88, 92, 85, 90 y 87 | 88,4     |
  | _Hollow Knight_ | 95, 90, 93, 88 y 91 | 91,4     |
  | _Doom_          | 80, 75, 85, 78 y 82 | 80       |

- **Idempotencia:** si el usuario ya tiene una calificación vigente en ese juego (por ejemplo, porque calificó desde la app), no se crea otra.
- **Promedio:** después, en una transacción por juego, `lockActiveGame` y `refreshGameAverage`.
- **Sin quiz:** no se crean intentos de quiz. Una calificación no referencia al quiz, y esos usuarios no necesitan volver a calificar.

`jugador`, `admin` y `admin2` quedan sin calificar, para probar el anti review bombing. Por ejemplo, un 20 en _Celeste_ va a revisión.

## Risks / Trade-offs

- **[La regla duplicada en el frontend]** → Constantes con nombre en los dos lados, mismos casos de test, y el 422 como red: si difieren, el formulario se corrige con la respuesta del servidor.
- **[BREAKING en `MyRatingDto`]** → El cliente se regenera y el frontend se adapta en este mismo cambio. No hay otros consumidores.
- **[Cambiar el índice único]** → La migración borra el índice viejo y crea el parcial. Las filas existentes son todas `PUBLISHED`, sin duplicados, así que la migración no puede fallar por datos.
- **[El promedio que ve el admin cambia mientras decide]** → Muestra el actual, que es el que importa para decidir. La justificación y el puntaje no cambian.

## Migration Plan

Una migración de Prisma: el enum con los valores nuevos, las columnas nuevas, la FK de `decidedById`, y el reemplazo del índice único por el parcial. No hace falta transformar datos.
