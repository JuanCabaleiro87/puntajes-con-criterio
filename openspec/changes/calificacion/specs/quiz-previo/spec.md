# Spec Delta

## MODIFIED Requirements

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
