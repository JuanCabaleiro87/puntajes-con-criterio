# Design

## Context

El cambio 3 dejó listos los juegos con baja lógica (`deletedAt`) y el banco de preguntas:

- Cada pregunta tiene 4 `options` y un `correctOption`.
- Las preguntas se borran de verdad, y el borrado bloquea la fila del juego con `FOR UPDATE`.

Lo que ya existe y este cambio reutiliza:

- Los guards globales: toda ruta exige sesión salvo `@Public()`.
- El reloj inyectado (`Clock` / `FixedClock`) y `createTestApp({ now })`.
- `safeNextPath` y el `?next=` del formulario de ingreso.
- `useSession()` en el frontend.

La motivación está en proposal.md y el comportamiento en `specs/quiz-previo/spec.md`.

## Goals / Non-Goals

**Goals:**

- Que el estado del quiz viva solo en el backend, testeable sin esperar ni depender del azar: el reloj y el generador aleatorio se inyectan.
- Que las reglas (sorteo, mezcla, cooldown, cuál es el estado) sean funciones puras con tests unitarios. Los e2e cubren la persistencia y la concurrencia.

**Non-Goals:**

- Calificar: es el cambio 5. Acá `PASSED` solo se informa.
- Que un admin no pueda revisar lo propio: es de los cambios 6 y 7.
- Un historial de intentos visible para el usuario o el admin.
- Un rate limit específico del quiz: alcanza con el throttler global.

## Decisions

### 1. Modelo: un intento con sus preguntas sorteadas en una tabla hija

**`QuizAttempt`** tiene estos campos:

- `id`, `userId` y `gameId`.
- `status`: `IN_PROGRESS`, `PASSED`, `FAILED` o `DISCARDED`.
- `currentPosition`: de 1 a 3.
- `startedAt` y `finishedAt?`.

**`QuizAttemptQuestion`** tiene estos campos:

- `attemptId` y `position`, que juntos forman la clave.
- `questionId?`, con la FK en `onDelete: SetNull`.
- `optionOrder Int[]`: la permutación de las 4 opciones.
- `questionVersion Int`: la versión de la pregunta al momento del sorteo.

**`Question`** suma `version Int @default(1)`. La edición de una pregunta (cambio 3) pasa a incrementarlo (`version: { increment: 1 }`).

Las decisiones del modelo:

- **Por qué la FK con `SetNull`:**
  - Si un admin borra una pregunta, el intento sigue existiendo con un hueco detectable (`questionId` nulo).
  - Los intentos `PASSED` y `FAILED` conservan su resultado (lo pide la spec).
  - El borrado de preguntas del cambio 3 no necesita conocer el quiz.
- **Por qué un número de versión y no `updatedAt`:** el intento se fecha con el `Clock` inyectado y `@updatedAt` usa la hora real. En los tests con `FixedClock` en el pasado, cualquier pregunta parecería editada después de empezar. Comparar `question.version` con la `questionVersion` guardada no depende de ningún reloj.
- **Por qué `DISCARDED` y no borrar el intento:** queda el historial, y el estado se deriva igual ignorando los descartados.
- **Fechas:** `startedAt` y `finishedAt` se escriben con el `Clock`, no con `@default(now())`. Si no, el cooldown no se puede testear con `FixedClock`.
- **Índices:**
  - Un índice único parcial en `(userId, gameId) WHERE status = 'IN_PROGRESS'`: a lo sumo un quiz en curso por usuario y juego.
  - Un índice en `(userId, gameId)` para las consultas.

**Alternativa descartada:** guardar los 3 ids sorteados en un array del intento. No hay FK, y para detectar una pregunta borrada habría que consultar las preguntas aparte.

Una pregunta sorteada **cambió** si fue borrada (`questionId` nulo) o si su `version` actual es distinta de la `questionVersion` guardada.

### 2. Reglas puras en `quiz-rules.ts`

- **Constantes:** `QUIZ_LENGTH = 3` y `QUIZ_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000`.
  - Son 168 horas exactas, contadas en milisegundos UTC: los cambios de horario no las afectan.
- **`drawQuiz(questionIds, random)`** devuelve 3 ids distintos, cada uno con una permutación de `[0,1,2,3]`. Usa Fisher-Yates para elegir las preguntas y para mezclar las opciones.
- **`cooldownEndsAt(failedAt)`** y **`resolveQuizState(attempts, now)`**:
  - Si hay un `PASSED`, el estado es `PASSED`.
  - Si no, y hay un `IN_PROGRESS` sin preguntas cambiadas, es `IN_PROGRESS`.
  - Si no, y hay un `IN_PROGRESS` con alguna pregunta cambiada, es `AVAILABLE` con `questionsChanged`.
  - Si no, y el último `FAILED` tiene `finishedAt + 7 días > now`, es `COOLDOWN`.
  - En cualquier otro caso es `AVAILABLE`.
- **`isCorrect(optionOrder, chosen, correctOption)`** es `optionOrder[chosen] === correctOption`. El índice que manda el cliente es la posición que vio, y la permutación guardada la traduce a la opción original. Como antes se descartan los quiz con preguntas cambiadas, siempre se compara contra la versión que el usuario vio.

### 3. Generador aleatorio inyectable

- **El provider:** la clase abstracta `Random`, con `int(maxExclusive): number`, en `backend/src/random/`, igual que el `Clock`.
  - La implementación real usa `crypto.randomInt` de `node:crypto`: el sorteo no debería poder predecirse a partir de salidas anteriores, como podría pasar con `Math.random`.
  - Para los tests hay `SequenceRandom`, que devuelve una secuencia fija.
- **En los e2e:** `createTestApp({ random })` lo reemplaza, así se sabe qué preguntas salen y dónde queda la correcta.
- **El reloj en los e2e del cooldown:** el test tiene que fallar el quiz y después "volver" 7 días más tarde dentro de la misma app. `FixedClock` queda detenido, así que se agrega `createTestApp({ clock })`, que acepta un reloj que el test adelanta (por ejemplo `AdjustableClock`, con `set(date)`).
- **Alternativa descartada:** pasar una semilla a un PRNG propio. Es más código y no aporta nada frente a una secuencia fija.

### 4. Descarte perezoso cuando cambian las preguntas

No se agrega nada al borrado ni a la edición de preguntas (salvo incrementar `version`). Cada vez que se lee el intento en curso se comprueba si alguna de sus 3 preguntas cambió:

- **`GET`:** informa `AVAILABLE` con `questionsChanged: true`, sin escribir. La spec pide que el GET no modifique nada.
- **`POST /quiz`:** marca el intento como `DISCARDED` y sortea uno nuevo en la misma transacción. Quien llega acá ya vio el aviso.
- **`POST /quiz/answers`:** marca el intento como `DISCARDED`, ignora la respuesta y devuelve 200 con `AVAILABLE` y `questionsChanged: true`. No es un error: es un estado que el frontend muestra con su mensaje.

**Alternativa descartada:** descartar los intentos dentro de las transacciones de borrado y edición de preguntas. Acopla la administración al quiz, y el usuario igual se entera recién al pedir la siguiente pregunta. La versión perezosa da el mismo resultado observable.

### 5. Concurrencia

- **Al responder:** un update condicional, `updateMany` con `id`, `status = IN_PROGRESS` y `currentPosition = position`.
  - Si no actualizó ninguna fila, alguien se adelantó (doble envío): la respuesta es 409.
  - La lectura de la pregunta y la escritura del resultado van en una transacción.
- **Al empezar:** si dos `POST /quiz` simultáneos crean dos intentos, el índice único parcial rechaza el segundo (P2002). Se relee el estado y se devuelve el intento en curso.
- **Tests:** como el test de concurrencia del cambio 3, se prueba llamando al servicio directamente con el pool ya calentado.

### 6. Contrato de la API

Los endpoints exigen sesión (sin `@Public()`) y no llevan `@Roles`: el admin pasa por las mismas reglas.

| Método y ruta                          | Body                   | Respuesta                                                      |
| -------------------------------------- | ---------------------- | -------------------------------------------------------------- |
| `GET /api/games/:gameId/quiz`          | —                      | `QuizStateDto`                                                 |
| `POST /api/games/:gameId/quiz`         | —                      | `QuizStateDto`, siempre 200 (empezar, retomar o informar)      |
| `POST /api/games/:gameId/quiz/answers` | `{ position, option }` | `QuizStateDto`; 400 por datos inválidos, 409 si no corresponde |

`QuizStateDto` tiene estos campos:

- `status`: `AVAILABLE`, `IN_PROGRESS`, `PASSED` o `COOLDOWN`.
- `question?`: `{ position, total, text, options }`, solo en `IN_PROGRESS`.
- `retryAt?`: una fecha ISO, solo en `COOLDOWN`.
- `questionsChanged?`: `true` solo en `AVAILABLE`, cuando se descartó un quiz en curso porque cambiaron sus preguntas.

Las decisiones del contrato:

- **Construcción del DTO:** se arma campo por campo (como `GameDto.from`), así nunca se filtra `correctOption` ni las preguntas que siguen.
- **El juego:** si no existe o fue dado de baja, 404 en los tres endpoints, verificado antes que cualquier otra cosa.
- **Por qué `POST /quiz` no devuelve un error en `PASSED` o `COOLDOWN`:** son estados normales del negocio, no errores. El frontend muestra lo mismo venga del GET o del POST.

### 7. Frontend

- **Hooks en `src/lib/quiz/`:**
  - `useQuizState(gameId)`, una query que se habilita solo con sesión.
  - `useStartQuiz` y `useAnswerQuiz`, mutaciones que escriben la respuesta en la cache de esa query.
- **En el detalle (`GameDetail`):** una sección `QuizCallToAction` según `useSession()` y el estado del quiz. Sin sesión, enlaza a `/ingresar?next=/juegos/<id>`.
- **Página `/juegos/[id]/quiz`:**
  - Componente cliente con `useParams` dentro de Suspense, como el detalle.
  - Muestra las reglas y el botón para empezar si el estado es `AVAILABLE`.
  - Las opciones van en un `RadioGroup` con el botón "Responder".
  - El resultado se muestra en la misma página.
- **Fechas:** un helper `formatRetryAt` con `Intl.DateTimeFormat('es-AR', { dateStyle: 'full', timeStyle: 'short' })`, en la zona horaria del navegador. En los tests se compara contra el mismo helper o se fija `TZ`.
- **Protección:**
  - `resolveRedirect` reconoce `/juegos/<id>/quiz` y manda a quien no tiene sesión a `/ingresar?next=<ruta>`.
  - El `matcher` del proxy suma `/juegos/:id/quiz`. Los admins pasan igual que los usuarios.
- **`?next=` en el registro:**
  - El enlace de `/ingresar` a `/registro` (y el de vuelta) pasa a ser un pequeño componente cliente que conserva `next` con `useSearchParams`.
  - `RegisterForm` redirige con `safeNextPath`, igual que el ingreso.
- **Mensajes con humor:**
  - Cooldown: por ejemplo, "Andá a terminar el juego y volvé el {fecha}".
  - Preguntas cambiadas: "El juego fue editado mientras respondías el quiz: vas a tener que reiniciarlo, pero como ya lo jugaste no va a ser un problema, ¿no?".
  - Aprobado: "Quiz aprobado: en espera de calificación", hasta que el cambio 5 agregue la calificación.

## Risks / Trade-offs

- **[Índice único parcial sobre un enum]** Puede que la preview feature `partialIndexes` no acepte un filtro por enum. → Si no lo acepta, se escribe el índice en SQL dentro de la migración y se documenta en el schema.
- **[Ediciones sin cambios reales]** Guardar una pregunta sin cambiar nada también sube la versión y descarta los quiz en curso que la incluyen. → Es inofensivo (no hay penalidad) y evita comparar contenidos.
- **[Zona horaria en los tests del frontend]** La fecha formateada depende de la zona del entorno. → Los tests usan el mismo helper para el texto esperado, o fijan `TZ` en la config de Vitest.
- **[Banco de exactamente 3 preguntas]** El "sorteo" siempre elige las mismas 3; solo cambia el orden. → Es coherente con RN-03 y RN-04; no requiere nada extra.

## Migration Plan

- **La migración:** una migración Prisma nueva que solo crea las tablas, el enum y los índices del quiz. No toca datos existentes. Rollback: revertir la migración, que borra las tablas nuevas.
- **Seed:** no cambia.
