# quiz-previo Specification

## Purpose

Exige que un usuario demuestre que jugó un juego, respondiendo bien 3 preguntas sorteadas de su banco, antes de poder calificarlo. Un quiz fallado bloquea un nuevo intento en ese juego durante 7 días.

## Requirements

### Requirement: El quiz exige sesión y vale igual para todos los roles

Los endpoints del quiz (`/api/games/:gameId/quiz`) SHALL exigir sesión. Un administrador MUST responder el quiz con las mismas reglas que un usuario común, sin atajos.

#### Scenario: Sin sesión

- **WHEN** un request sin sesión pide el estado del quiz de un juego
- **THEN** la respuesta es 401

#### Scenario: Administrador

- **WHEN** un administrador empieza el quiz de un juego
- **THEN** recibe la primera pregunta sorteada, igual que un usuario común

### Requirement: Estado del quiz de un usuario en un juego

`GET /api/games/:gameId/quiz` SHALL devolver el estado del quiz del usuario en ese juego, sin modificar nada. Los estados son:

- `AVAILABLE`: puede empezar. Si se acaba de descartar un quiz en curso porque cambiaron sus preguntas, incluye la marca `questionsChanged`.
- `IN_PROGRESS`: incluye la pregunta actual.
- `PASSED`: aprobado.
- `COOLDOWN`: incluye la fecha y hora desde la que puede reintentar.

#### Scenario: Nunca lo intentó

- **WHEN** un usuario pide el estado del quiz de un juego que nunca intentó
- **THEN** el estado es `AVAILABLE`

#### Scenario: Quiz en curso

- **WHEN** un usuario con un quiz en curso pide el estado
- **THEN** el estado es `IN_PROGRESS`, con la pregunta en la que se quedó

### Requirement: Sorteo de 3 preguntas con las opciones mezcladas

`POST /api/games/:gameId/quiz` SHALL empezar el quiz cuando el estado es `AVAILABLE`.

- Sortea 3 preguntas distintas entre todas las del banco del juego.
- Mezcla al azar el orden de las 4 opciones de cada pregunta.
- Guarda el sorteo y el orden de las opciones, y devuelve la primera pregunta.

#### Scenario: Empezar el quiz

- **WHEN** un usuario con el estado `AVAILABLE` empieza el quiz de un juego con 5 preguntas
- **THEN** recibe la pregunta 1 de 3, que es una de esas 5, con sus 4 opciones

#### Scenario: Preguntas distintas

- **WHEN** un usuario responde bien las 3 preguntas de un quiz
- **THEN** las 3 preguntas que vio son distintas entre sí

#### Scenario: Opciones mezcladas

- **WHEN** el sorteo invierte el orden de las opciones de una pregunta
- **THEN** el usuario ve esas opciones en el orden invertido, y para acertar elige la posición donde quedó la correcta

### Requirement: Retomar sin un sorteo nuevo

Mientras haya un quiz en curso, `POST /api/games/:gameId/quiz` y `GET /api/games/:gameId/quiz` SHALL devolver la misma pregunta actual, con las opciones en el mismo orden, sin sortear de nuevo. Cuando el estado es `PASSED` o `COOLDOWN`, `POST` MUST devolver ese estado sin crear un intento.

#### Scenario: Recargar la página

- **WHEN** un usuario que respondió bien la pregunta 1 vuelve a pedir el quiz
- **THEN** recibe la pregunta 2 del mismo sorteo, con las opciones en el mismo orden

#### Scenario: Empezar estando aprobado

- **WHEN** un usuario con el quiz aprobado intenta empezarlo de nuevo
- **THEN** recibe el estado `PASSED` y no se crea un intento nuevo

### Requirement: Una pregunta por vez, sin la respuesta correcta

Ninguna respuesta del quiz SHALL incluir cuál es la opción correcta ni datos de las preguntas sorteadas que el usuario todavía no alcanzó. Cada pregunta entregada MUST incluir su posición (1 a 3), su texto y sus 4 opciones en el orden mezclado.

#### Scenario: Pregunta entregada

- **WHEN** un usuario recibe una pregunta del quiz
- **THEN** la respuesta tiene la posición, el texto y las 4 opciones, sin indicar la correcta ni mencionar las otras preguntas sorteadas

### Requirement: Responder la pregunta actual

`POST /api/games/:gameId/quiz/answers` SHALL recibir la posición de la pregunta y el índice (0 a 3) de la opción elegida, en el orden en que se mostraron.

- Si es correcta y no era la última, devuelve la siguiente pregunta.
- Si era la tercera correcta, el estado pasa a `PASSED`.

#### Scenario: Respuesta correcta

- **WHEN** un usuario responde bien la pregunta 1
- **THEN** recibe la pregunta 2

#### Scenario: Las 3 correctas

- **WHEN** un usuario responde bien la pregunta 3
- **THEN** el estado pasa a `PASSED`

#### Scenario: Datos inválidos

- **WHEN** se responde con una opción fuera de 0 a 3
- **THEN** la respuesta es 400

### Requirement: Respuestas que no corresponden

Una respuesta SHALL ser rechazada con 409, sin cambiar el estado, en dos casos:

- La posición enviada no es la de la pregunta actual, por ejemplo un doble envío.
- El usuario no tiene un quiz en curso en ese juego.

#### Scenario: Doble envío

- **WHEN** un usuario manda dos veces la respuesta a la pregunta 1
- **THEN** la segunda recibe 409 y no cuenta como respuesta a la pregunta 2

#### Scenario: Sin quiz en curso

- **WHEN** un usuario responde sin haber empezado el quiz
- **THEN** la respuesta es 409

### Requirement: Un error da el quiz por fallado

Una respuesta incorrecta SHALL dar el quiz por fallado en ese momento. El estado pasa a `COOLDOWN`, con la fecha desde la que puede reintentar. La respuesta MUST NOT revelar cuál era la opción correcta ni las preguntas que faltaban.

#### Scenario: Falla la primera pregunta

- **WHEN** un usuario responde mal la pregunta 1
- **THEN** el estado pasa a `COOLDOWN`, sin la opción correcta ni las preguntas 2 y 3

### Requirement: Cooldown de 7 días exactos

Tras fallar, el usuario SHALL NOT poder empezar el quiz de ese juego hasta que pasen 7 días exactos (168 horas) desde el momento del fallo. Durante ese plazo, el estado es `COOLDOWN` con esa fecha. Cumplido el plazo, vuelve a `AVAILABLE` y un nuevo intento hace un sorteo nuevo.

#### Scenario: Vuelve antes de tiempo

- **WHEN** un usuario que falló pide el quiz 6 días y 23 horas después
- **THEN** el estado es `COOLDOWN` con la fecha del fallo más 7 días, y no puede empezar

#### Scenario: Cumplido el plazo

- **WHEN** un usuario que falló pide el quiz exactamente 7 días después
- **THEN** el estado es `AVAILABLE` y puede empezar con un sorteo nuevo

### Requirement: Por usuario y por juego

El estado del quiz SHALL ser independiente para cada combinación de usuario y juego. Fallar o aprobar un juego MUST NOT afectar a otros juegos ni a otros usuarios.

#### Scenario: Otro juego durante el cooldown

- **WHEN** un usuario en cooldown en un juego pide el quiz de otro juego
- **THEN** el estado de ese otro juego es `AVAILABLE`

#### Scenario: Otro usuario

- **WHEN** un usuario falló el quiz de un juego y otro usuario pide el estado de ese mismo juego
- **THEN** para el segundo usuario el estado es `AVAILABLE`

### Requirement: Aprobado sin vencimiento

Un quiz aprobado SHALL quedar registrado sin vencimiento. El usuario MUST poder volver más tarde y seguir habilitado para calificar ese juego sin responder de nuevo.

#### Scenario: Volver un mes después

- **WHEN** un usuario aprobó el quiz y pide el estado 30 días después
- **THEN** el estado sigue siendo `PASSED`

### Requirement: Preguntas cambiadas durante un quiz en curso

Si una pregunta sorteada de un quiz en curso fue borrada o editada después de empezar el quiz, ese quiz SHALL descartarse sin penalidad. Cuenta cualquiera de las 3, también una ya respondida.

- Se comprueba cada vez que se trae el quiz o se responde.
- El estado pasa a `AVAILABLE` con la marca `questionsChanged`.
- La respuesta enviada en ese momento MUST NOT contar.
- El siguiente intento hace un sorteo nuevo.

Los quiz aprobados o fallados MUST conservar su resultado.

#### Scenario: El admin borra una pregunta sorteada

- **WHEN** un admin borra una de las preguntas sorteadas del quiz en curso de un usuario, y el usuario pide el estado
- **THEN** el estado es `AVAILABLE` con `questionsChanged`, sin cooldown, y al empezar recibe un sorteo nuevo

#### Scenario: El admin edita una pregunta ya respondida

- **WHEN** un usuario respondió bien la pregunta 1, un admin edita esa pregunta y el usuario responde la pregunta 2
- **THEN** la respuesta no cuenta, y el estado es `AVAILABLE` con `questionsChanged`, sin cooldown

#### Scenario: Edición anterior al quiz

- **WHEN** un admin edita una pregunta antes de que el usuario empiece el quiz, y esa pregunta sale sorteada
- **THEN** el quiz sigue normalmente

#### Scenario: Aprobado con una pregunta cambiada después

- **WHEN** un admin borra o edita una pregunta de un quiz que el usuario ya aprobó
- **THEN** el estado sigue siendo `PASSED`

### Requirement: Juego inexistente o dado de baja

Todos los endpoints del quiz SHALL responder 404 si el juego no existe o fue dado de baja, aunque el usuario tuviera un quiz en curso.

#### Scenario: Baja durante el quiz

- **WHEN** un admin da de baja un juego mientras un usuario tiene su quiz en curso, y el usuario responde
- **THEN** la respuesta es 404

### Requirement: Estado del quiz en el detalle del juego

La página de detalle de un juego SHALL mostrar una sección para calificar, que varía según la sesión y el estado del quiz:

- Sin sesión, invita a iniciar sesión con un enlace que vuelve a ese juego.
- `AVAILABLE`: ofrece responder el quiz.
- `IN_PROGRESS`: ofrece seguirlo.
- `PASSED`: muestra el formulario para calificar el juego.
- `COOLDOWN`: muestra un mensaje con humor que lo manda a jugar el juego, con la fecha desde la que puede reintentar.

Si el usuario ya calificó el juego, la sección MUST mostrar su calificación en lugar del estado del quiz.

#### Scenario: Sin sesión

- **WHEN** alguien sin sesión abre el detalle de un juego y elige iniciar sesión para calificar
- **THEN** va a `/ingresar` y, al iniciar sesión, vuelve al detalle de ese juego

#### Scenario: Quiz aprobado

- **WHEN** un usuario con el quiz aprobado que todavía no calificó abre el detalle del juego
- **THEN** ve el formulario para calificarlo

#### Scenario: Ya calificado

- **WHEN** un usuario que ya calificó el juego abre su detalle
- **THEN** ve su calificación y no el formulario ni el estado del quiz

#### Scenario: En cooldown

- **WHEN** un usuario en cooldown abre el detalle del juego
- **THEN** ve el mensaje que lo manda a jugar, con la fecha y hora desde la que puede reintentar

### Requirement: Página del quiz

El frontend SHALL tener una página por juego para responder el quiz.

- Antes de empezar, explica las reglas: 3 preguntas, y un error lo bloquea 7 días.
- Muestra una pregunta por vez, con su posición (por ejemplo "Pregunta 2 de 3") y sus 4 opciones para elegir una.
- Al terminar, muestra el resultado: aprobado, o el mensaje con humor y la fecha del cooldown.
- Si el quiz se descartó porque cambiaron sus preguntas, avisa con humor que el juego se editó mientras respondía y ofrece reiniciarlo.

#### Scenario: Recorrer el quiz

- **WHEN** un usuario empieza el quiz y responde bien las 3 preguntas
- **THEN** ve cada pregunta de a una y al final un mensaje de que aprobó y queda en espera de la calificación

#### Scenario: Fallar

- **WHEN** un usuario responde mal una pregunta
- **THEN** ve el mensaje con humor y la fecha desde la que puede reintentar, sin la respuesta correcta

#### Scenario: Preguntas cambiadas a mitad del quiz

- **WHEN** un usuario responde y el estado vuelve como `AVAILABLE` con `questionsChanged`
- **THEN** ve un aviso del estilo de "El juego fue editado mientras respondías el quiz: vas a tener que reiniciarlo, pero como ya lo jugaste no va a ser un problema, ¿no?", con un botón para empezar de nuevo

#### Scenario: Recargar a mitad del quiz

- **WHEN** un usuario recarga la página en la pregunta 2
- **THEN** sigue viendo la pregunta 2, con las opciones en el mismo orden
