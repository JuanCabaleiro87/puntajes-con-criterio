# Design

## Context

El cambio 4 dejó el quiz como estado del backend (`backend/src/quiz/`). Un intento `PASSED` no vence, y el detalle del juego arma su sección para calificar con `useSession()` y `useQuizState()`.

En el catálogo (cambio 3):

- `GameSummaryDto` y `GameDto` ya tienen `averageScore`, pero siempre en `null`.
- El listado se ordena con Prisma por `normalizedName` y `year`.
- El frontend ya tiene `AverageScore`, que redondea y muestra "Sin calificaciones todavía".

La motivación está en proposal.md y el comportamiento en `specs/calificacion`, `specs/catalogo-de-juegos` y `specs/quiz-previo`.

## Goals / Non-Goals

**Goals:**

- Que el listado se pueda ordenar y paginar por promedio en la base, sin traer todos los juegos.
- Que el promedio quede bien con calificaciones simultáneas.
- Dejar el modelo listo para que la reseña (cambio 6) y la revisión de calificaciones atípicas (cambio 7) se agreguen sin rehacer la tabla.

**Non-Goals:**

- La reseña, en cualquiera de sus partes.
- Un listado de las calificaciones de un juego o de un usuario.
- Cambiar la página del quiz: al aprobar sigue ofreciendo "Volver al juego", y es en el detalle donde aparece el formulario.

## Decisions

### 1. Modelo `Rating`, con estado

`Rating` tiene estos campos:

- `id`, `userId` y `gameId`, con FK en `Cascade`, igual que `QuizAttempt`.
- `score` (`Int`).
- `status`: un enum `RatingStatus` que por ahora solo tiene `PUBLISHED`.
- `createdAt`.

Lleva un `@@unique([userId, gameId])`: es la garantía de RN-10, también ante dos pedidos simultáneos. El P2002 se traduce a 409, con el `isUniqueViolation` que ya existe.

El estado existe desde ahora para que el promedio filtre explícitamente por `PUBLISHED`. El cambio 7 suma `PENDING_REVIEW` y `REJECTED` con una migración que agrega valores al enum, sin tocar los datos.

Alternativa descartada: no tener estado y agregarlo en el cambio 7. Funcionaría igual, pero obligaría a revisar después todas las consultas del promedio, y el filtro es la regla de RN-16.

### 2. Promedio guardado en el juego, recalculado bajo un lock

`Game` suma dos columnas, mantenidas por el backend:

- `averageScore Float?`: promedio exacto de las calificaciones `PUBLISHED`; `null` si no hay.
- `ratingCount Int @default(0)`.

Prisma no sabe ordenar por el promedio de una relación (`_avg` no existe en `orderBy`). Con las columnas, el listado queda así:

```
orderBy: [{ averageScore: { sort: 'desc', nulls: 'last' } }, { normalizedName: 'asc' }, { year: 'asc' }]
```

Así sigue siendo una consulta paginada, sin SQL a mano.

Al calificar, una transacción hace estos pasos:

1. Bloquea la fila del juego con `SELECT … FOR UPDATE`, como ya hace el borrado de preguntas.
2. Comprueba que el juego siga activo.
3. Inserta la calificación.
4. Recalcula `averageScore` y `ratingCount` con un `aggregate` sobre las `PUBLISHED` de ese juego.

Con el lock, dos calificaciones simultáneas del mismo juego se serializan. En READ COMMITTED, cada sentencia de la segunda transacción ve la fila que insertó la primera, así que el recálculo no pierde ninguna. El recálculo desde las filas, en lugar de sumar un delta, se corrige solo y es lo que el cambio 7 va a reutilizar al aprobar o rechazar.

Alternativas descartadas:

- Calcular el promedio en cada lectura con `$queryRaw` y un `ORDER BY` sobre una subconsulta: suma SQL a mano en el listado y en el detalle, y el costo crece con las calificaciones.
- Guardar suma y cantidad con `increment`: es atómico, pero igual hace falta el promedio como columna para ordenar.

### 3. Quién puede calificar: el quiz expone si está aprobado

`QuizModule` exporta un método `hasPassed(userId, gameId)` de `QuizService`, que busca un intento `PASSED`. `RatingsService` lo usa y responde 403 si no hay.

La lectura del quiz aprobado va antes de la transacción y no necesita lock: un `PASSED` no cambia nunca de estado.

### 4. API

| Método y ruta                    | Respuesta                                                                  |
| -------------------------------- | -------------------------------------------------------------------------- |
| `GET /api/games/:gameId/rating`  | 200 con `MyRatingDto`                                                      |
| `POST /api/games/:gameId/rating` | Body `{ score }`, de 1 a 100 con `@IsInt @Min @Max`. 201 con `MyRatingDto` |

- **`MyRatingDto`:** `{ rated: boolean, score?: number, ratedAt?: string }`.
- **Errores del `POST`:** 400 (puntaje inválido), 401, 403 (sin quiz aprobado), 404 (juego inexistente o dado de baja) y 409 (ya calificó).
- **Sin calificación, 200 con `rated: false`:** mejor que un 404, para que openapi-fetch no lo trate como error y el 404 quede para el juego.
- **Ruta:** `rating`, en singular, porque es la calificación del usuario de la sesión en ese juego.

El controller va en un módulo nuevo, `backend/src/ratings/`. `GameSummaryDto.from` pasa a copiar `averageScore` y `ratingCount` del juego.

### 5. Frontend

- **`scoreLabel(score)`:** función pura en `src/lib/rating/score-label.ts`, con los 7 tramos y tests de cada límite.
- **Hooks en `src/lib/rating/use-rating.ts`:**
  - `useMyRating(gameId, enabled)`.
  - `useRateGame(gameId)`: al terminar, guarda la respuesta en la query de la calificación propia e invalida el detalle y el listado de juegos, para que el promedio se actualice sin recargar.
- **`RatingForm`:**
  - El slider es el componente de shadcn/ui para el estilo `base-nova` (Base UI ya es dependencia), sincronizado con un `Input` numérico. Se valida con React Hook Form y zod: entero de 1 a 100.
  - La confirmación usa el `AlertDialog` que ya existe, con un texto con humor que repite el puntaje.
  - Un 409 o un 403 muestran un toast e invalidan la calificación propia y el quiz, para que la sección muestre lo que corresponda.
- **La sección del detalle:** `QuizCallToAction` pasa a llamarse `RatingSection`. Con sesión, primero mira la calificación propia: si ya calificó, muestra "Ya calificaste este juego: le diste 85 · ¡Juegazo!" y un enlace "Volver al catálogo". Si no, sigue según el estado del quiz, y en `PASSED` muestra el `RatingForm`.
- **Textos que dejan de usarse:** `PASSED_MESSAGE` sale del detalle, pero sigue en la página del quiz. Su texto pasa a ser "Quiz aprobado: ya podés calificar el juego.", porque la calificación ya existe.
- **`AverageScore`:** recibe también `ratingCount` y muestra "72 / 100 · 3 calificaciones", con "1 calificación" en singular.

## Risks / Trade-offs

- **[El promedio guardado se desincroniza si alguien toca `ratings` fuera del servicio]** → Toda escritura pasa por `RatingsService`, que recalcula desde las filas. El cambio 7 reutiliza el mismo recálculo.
- **[Lock de la fila del juego al calificar]** → Serializa solo las calificaciones del mismo juego, y la transacción es corta. Es el mismo patrón que el borrado de preguntas.
- **[Dos requests en el detalle: calificación propia y quiz]** → Se piden en paralelo, y el del quiz se habilita solo si no calificó, para no mostrar un estado que no corresponde. Es el costo de no mezclar la calificación en el estado del quiz.
- **[Juego dado de baja con calificaciones]** → Quedan en la base y en las columnas del juego, pero el juego no aparece en ningún lado.

## Migration Plan

- **Migración:** crea `ratings` y el enum `RatingStatus`, y agrega `average_score` (nullable) y `rating_count` (default 0) a `games`. No hay datos previos que migrar.
- **Tests:** `test/utils/database.ts` suma `"ratings"` al TRUNCATE.
- **Rollback:** revertir la migración. Nada más depende de estas tablas.
