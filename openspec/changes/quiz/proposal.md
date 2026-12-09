# Proposal

## Why

La idea central de la app es que solo califica quien demuestra que jugó el juego (RN-04 a RN-08). Con el catálogo y el banco de preguntas ya hechos (cambio 3), falta el quiz que habilita a calificar. El cambio 5 (calificación) depende de saber si un usuario aprobó el quiz de un juego.

## What Changes

- **Quiz por usuario y por juego, como estado del backend:**
  - Al empezar, el backend sortea 3 preguntas del banco del juego y mezcla el orden de las 4 opciones de cada una.
  - Entrega una pregunta por vez y nunca manda las siguientes ni la respuesta correcta.
  - El sorteo queda guardado: quien recarga o vuelve más tarde retoma en la misma pregunta.
- **Resultado:**
  - Si acierta las 3, el quiz queda **aprobado sin vencimiento**, y el cambio 5 lo usará para habilitar la calificación.
  - Un error da el quiz por fallado de inmediato, sin mostrar la respuesta correcta ni las preguntas que faltaban.
- **Cooldown:** tras fallar, ese usuario no puede reintentar ese juego hasta que pasen **7 días exactos**.
  - Recibe un mensaje con humor que lo manda a jugar el juego y le dice desde cuándo puede volver a intentarlo.
  - Si vuelve antes, ve el mismo aviso con la misma fecha.
- **Cambios en el banco durante un quiz:**
  - Si el admin borra o edita una pregunta que forma parte de un quiz en curso (aunque ya esté respondida), ese quiz se descarta sin penalidad. Se detecta al traer la siguiente pregunta, se le avisa al usuario con humor y el siguiente intento hace un sorteo nuevo. Las preguntas pasan a tener un número de versión para detectar las ediciones.
- **Juego dado de baja:** el quiz de ese juego deja de estar disponible (404).
- **El admin pasa el quiz igual que cualquier usuario:** no tiene atajos.
- **Frontend:**
  - El detalle del juego muestra el estado del quiz del usuario: disponible, en curso, aprobado, o en cooldown con la fecha.
  - Sin sesión, el detalle invita a iniciarla; después de iniciar sesión (o registrarse) desde ahí, el usuario vuelve a la página del juego.
  - Hay una página nueva para responder el quiz, que exige sesión.

## Capabilities

### New Capabilities

- `quiz-previo`: el quiz de 3 preguntas que un usuario tiene que aprobar para calificar un juego. Cubre:
  - el sorteo y la mezcla de opciones;
  - la entrega de una pregunta por vez y la persistencia del progreso;
  - la validación de las respuestas, la aprobación sin vencimiento y el cooldown de 7 días;
  - qué pasa si cambia el banco de preguntas o si se da de baja el juego;
  - las pantallas del quiz y el acceso desde el detalle del juego.

### Modified Capabilities

- `autorizacion-por-rol`: la página del quiz se suma a las páginas del frontend que exigen sesión. Al entrar sin sesión se redirige a iniciar sesión y después se vuelve al quiz.
- `autenticacion`: las pantallas de inicio de sesión y de registro respetan el destino de vuelta (`?next=`). El registro lo conserva al pasar desde la pantalla de inicio de sesión.

## Impact

- **Backend:**
  - Modelo nuevo de intentos de quiz, con sus preguntas sorteadas y el orden de las opciones, y su migración.
  - Módulo `quiz` con endpoints bajo `/api/games/:gameId/quiz`, que exigen sesión pero no rol de admin.
  - Un generador aleatorio inyectable, como el `Clock`, para testear el sorteo.
- **API:** se regeneran `backend/openapi.json` y `frontend/src/api/schema.d.ts`.
- **Frontend:**
  - Una sección del quiz en el detalle del juego y una página `/juegos/[id]/quiz`.
  - Cambios en el `matcher` del proxy y en `resolveRedirect`.
  - El registro conserva `?next=`.
- **Sin dependencias nuevas.**
- **Brief:** las decisiones ya quedaron volcadas (RN-08 y sus aclaraciones, y el admin como usuario común).
