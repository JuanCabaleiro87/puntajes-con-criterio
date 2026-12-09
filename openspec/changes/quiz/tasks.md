# Tasks

## 1. Base de datos, azar y reloj de tests

- [x] 1.1 Crear el modelo y su migración:
  - Agregar al schema el enum `QuizStatus` y los modelos `QuizAttempt` y `QuizAttemptQuestion` (`questionId` opcional con `onDelete: SetNull`, `optionOrder Int[]` y `questionVersion Int`), y `version Int @default(1)` en `Question`.
  - Crear la migración `quiz`, con el índice único parcial `(userId, gameId) WHERE status = 'IN_PROGRESS'`. Si `partialIndexes` no acepta el enum, escribirlo en SQL a mano y dejarlo comentado en el schema.
  - Sumar las tablas nuevas al helper de vaciado de la base.
  - Verificar que se aplica en `puntajes` y `puntajes_test`, que `prisma migrate diff` no muestra diferencias y que los e2e existentes siguen en verde.
- [x] 1.2 TDD: un test e2e en rojo para que editar una pregunta desde la administración incremente su `version`, y el `increment` en `QuestionsService.update` en verde.
- [x] 1.3 TDD: tests unitarios de `SequenceRandom` (devuelve la secuencia y falla si un valor no entra en el rango) en rojo. Después, en verde, el `RandomModule` global con `Random`, `CryptoRandom` (sobre `crypto.randomInt`) y `SequenceRandom`.
- [x] 1.4 Extender `createTestApp` con `random` y con `clock`, y agregar `AdjustableClock` (con `set(date)`) al lado de `FixedClock`. Verificar con un test unitario de `AdjustableClock` y con los e2e existentes en verde.

## 2. Reglas puras del quiz

- [x] 2.1 TDD: tests unitarios de `drawQuiz` en rojo, y la función con Fisher-Yates en verde. Casos:
  - Con 5 preguntas y una secuencia fija, devuelve las 3 esperadas, distintas, con sus permutaciones de `[0,1,2,3]`.
  - Con exactamente 3 preguntas, salen las 3.
  - Con menos de 3, tira un error.
- [x] 2.2 TDD: tests unitarios de `isCorrect` (la posición mostrada se traduce con `optionOrder`) y de `cooldownEndsAt` (el fallo más 168 horas exactas) en rojo, y las funciones en verde.
- [x] 2.3 TDD: tests unitarios de `resolveQuizState` en rojo, y la función en verde. Casos:
  - Sin intentos, `AVAILABLE`.
  - Un `PASSED` gana sobre cualquier otro intento, incluso 30 días después.
  - Un `IN_PROGRESS` sin cambios da `IN_PROGRESS`.
  - Con una pregunta borrada (`questionId` nulo) o con otra `version`, da `AVAILABLE` con `questionsChanged`.
  - Un `FAILED` 6 días y 23 horas antes da `COOLDOWN` con su `retryAt`; exactamente 7 días antes da `AVAILABLE`.
  - Los `DISCARDED` se ignoran.

## 3. API del quiz (backend)

- [x] 3.1 TDD: tests e2e de acceso en rojo, y el módulo `quiz` con `GET /api/games/:gameId/quiz` en verde (el `POST` llega con el sorteo, en la 3.2). Casos:
  - 401 sin sesión.
  - 404 si el juego no existe, si el id no es un UUID o si el juego está dado de baja.
  - `AVAILABLE` para quien nunca lo intentó.
  - Un admin recibe lo mismo que un usuario.
- [x] 3.2 TDD: tests e2e de empezar y retomar en rojo, y `POST /api/games/:gameId/quiz` con el sorteo persistido en verde. Casos:
  - El `POST` responde 401 sin sesión y 404 con un juego inexistente o dado de baja.
  - Con `SequenceRandom`, `POST` devuelve la pregunta 1 de 3 esperada, con las opciones en el orden mezclado esperado.
  - Ni la respuesta ni el GET incluyen `correctOption` ni datos de las otras preguntas sorteadas.
  - Un segundo `POST` y el `GET` devuelven la misma pregunta con el mismo orden, sin crear otro intento.
- [x] 3.3 TDD: tests e2e de `POST /api/games/:gameId/quiz/answers` en rojo, y la validación de respuestas en verde. Casos:
  - Las 3 correctas recorren las preguntas 2 y 3 y terminan en `PASSED`.
  - Después de aprobar, un `POST /quiz` devuelve `PASSED` sin crear un intento.
  - 400 con `option` fuera de 0 a 3 o una `position` inválida.
  - 409 sin quiz en curso.
  - 409 por doble envío de la misma posición, sin cambiar el estado.
- [x] 3.4 TDD: tests e2e del fallo y del cooldown en rojo, y la lógica en verde. Casos:
  - Una respuesta incorrecta en la pregunta 1 da `COOLDOWN` con `retryAt` igual al reloj más 7 días, sin la opción correcta.
  - Con `AdjustableClock`, 6 días y 23 horas después sigue `COOLDOWN` y `POST` no empieza un intento.
  - A los 7 días exactos está `AVAILABLE` y `POST` hace un sorteo nuevo.
  - El cooldown no afecta a otro juego ni a otro usuario.
- [x] 3.5 TDD: tests e2e de cambios en el banco de preguntas en rojo, y el descarte perezoso en verde. Casos:
  - El admin borra una pregunta sorteada: el `GET` da `AVAILABLE` con `questionsChanged` sin escribir, y el `POST` descarta el intento y sortea de nuevo.
  - El admin edita la pregunta 1 ya respondida: la respuesta a la pregunta 2 no cuenta, devuelve 200 con `AVAILABLE` y `questionsChanged`, sin cooldown.
  - Una edición anterior al sorteo no afecta al quiz.
  - Borrar o editar una pregunta de un quiz ya aprobado no cambia el `PASSED`.
  - Dar de baja el juego con un quiz en curso hace que responder dé 404.
- [ ] 3.6 TDD: tests de concurrencia en rojo, y en verde el manejo de P2002 al empezar y el update condicional al responder. Se llama al servicio directamente con el pool ya calentado, como en el cambio 3. Casos:
  - Dos `start` simultáneos dejan un solo intento en curso y devuelven la misma pregunta.
  - Dos respuestas simultáneas a la misma posición: una avanza y la otra recibe 409.
- [ ] 3.7 Documentar los endpoints en Swagger (respuestas 200, 400, 401, 404 y 409) y correr `pnpm api:generate`, sin formatear el `schema.d.ts` a mano. Verificar que `git diff` muestra solo los endpoints nuevos.

## 4. Destino de vuelta y protección de la página del quiz (frontend)

- [ ] 4.1 TDD: tests de `resolveRedirect` en rojo, y la regla en verde. Sumar `/juegos/:id/quiz` al `matcher` del proxy. Casos:
  - `/juegos/<id>/quiz` sin sesión redirige a `/ingresar?next=/juegos/<id>/quiz`.
  - Con rol `USER` o `ADMIN` pasa.
  - `/juegos/<id>` sigue pasando sin sesión.
- [ ] 4.2 TDD: tests del formulario de registro con MSW en rojo, y en verde que redirija con `safeNextPath`. Casos: con `?next=/juegos/<id>` vuelve ahí; con `?next=//ejemplo.com` va a la página inicial.
- [ ] 4.3 TDD: test del enlace de `/ingresar` a `/registro` (y del de vuelta), que conserva `next`, en rojo, y el componente cliente en verde. Verificar con `next build`.

## 5. Quiz en el frontend

- [ ] 5.1 Crear los hooks `useQuizState`, `useStartQuiz` y `useAnswerQuiz` (las mutaciones escriben la cache de la query) y `formatRetryAt`, con fixtures de MSW para los 4 estados. Verificar con un test unitario de `formatRetryAt` y con `typecheck`.
- [ ] 5.2 TDD: tests de `QuizCallToAction` en el detalle del juego en rojo, y la sección en verde. Casos:
  - Sin sesión: enlace a `/ingresar?next=/juegos/<id>`.
  - `AVAILABLE`: enlace para responder el quiz.
  - `IN_PROGRESS`: enlace para seguirlo.
  - `PASSED`: "Quiz aprobado: en espera de calificación".
  - `COOLDOWN`: mensaje con humor y la fecha.
- [ ] 5.3 TDD: tests de la página del quiz en rojo, y la página `/juegos/[id]/quiz` en verde. Casos:
  - `AVAILABLE` muestra las reglas y el botón para empezar.
  - Responder bien las 3 preguntas muestra "Pregunta 1 de 3" a "3 de 3" y el aviso de aprobado, en espera de calificación.
  - Si la respuesta vuelve con `questionsChanged`, aparece el aviso de que el juego se editó y el botón para empezar de nuevo.
  - Una respuesta incorrecta muestra el mensaje con humor y la fecha, sin la respuesta correcta.
  - Al recargar en `IN_PROGRESS` aparece la pregunta actual.
  - Un 404 muestra "no encontrado".
  - Un 409 (doble envío) recarga el estado con un aviso.
  - Verificar con `next build`.

## 6. Documentación y cierre

- [ ] 6.1 Revisar que el brief refleja lo implementado. Actualizar CLAUDE.md con lo nuevo que cruza archivos: el `Random` inyectado, `createTestApp({ random, clock })` y la regla de no devolver nunca `correctOption` desde el quiz. Actualizar el README si cambió algún comando.
- [ ] 6.2 Verificación integral: `pnpm format:check`, `lint`, `typecheck`, `test` y `next build` en verde. Después, una prueba manual en el navegador con el seed:
  - Sin sesión, invita a iniciar sesión y después vuelve al juego.
  - Aprobar un quiz.
  - Fallar otro y ver el cooldown.
  - Recargar a mitad del quiz.
  - Como admin, editar una pregunta durante un quiz en curso.

## Workflow follow-up

- Archivar el cambio con sus specs sincronizadas.
- Abrir el PR a `main` con `Closes #4`, esperar la CI en verde y mergear sin squash.
