# Spec Delta

## MODIFIED Requirements

### Requirement: Una sola calificación por juego, sin edición

Cada usuario SHALL tener como mucho una calificación vigente (publicada o en revisión) por juego. Mientras tenga una, otro intento MUST responder 409 y dejarla intacta, también si los dos pedidos llegan al mismo tiempo. No existe forma de editar ni borrar una calificación propia. La única excepción es una calificación rechazada por un administrador: después del rechazo, el usuario puede calificar de nuevo.

#### Scenario: Segundo intento

- **WHEN** un usuario que ya calificó un juego con 85 intenta calificarlo con 40
- **THEN** la respuesta es 409 y su calificación sigue siendo 85

#### Scenario: Doble envío simultáneo

- **WHEN** llegan a la vez dos pedidos del mismo usuario para calificar el mismo juego
- **THEN** uno responde 201, el otro 409, y el juego suma una sola calificación

### Requirement: Las calificaciones se publican al registrarse

Toda calificación que no sea atípica SHALL quedar publicada en el momento: entra al promedio del juego y a su cantidad de calificaciones. Una calificación atípica queda en revisión y no cuenta hasta que un administrador la aprueba.

#### Scenario: Primera calificación

- **WHEN** el primer usuario califica un juego con 80
- **THEN** el promedio del juego pasa a ser 80, con 1 calificación

#### Scenario: Calificaciones simultáneas de distintos usuarios

- **WHEN** dos usuarios califican el mismo juego a la vez con 60 y con 90
- **THEN** el promedio del juego es 75, con 2 calificaciones

### Requirement: Consultar la calificación propia

`GET /api/games/:gameId/rating` SHALL informar el estado de la última calificación del usuario en ese juego: sin calificación, publicada, en revisión o rechazada. Si existe, incluye el puntaje y la fecha; si fue rechazada, también el motivo que escribió el administrador. No modifica nada.

#### Scenario: Todavía no calificó

- **WHEN** un usuario que no calificó un juego consulta su calificación
- **THEN** la respuesta indica que no calificó

#### Scenario: Ya calificó

- **WHEN** un usuario que calificó un juego con 85 consulta su calificación
- **THEN** la respuesta indica el estado publicada, el puntaje 85 y la fecha

#### Scenario: Rechazada

- **WHEN** un usuario cuya última calificación fue rechazada la consulta
- **THEN** la respuesta indica el estado rechazada, el puntaje y el motivo del rechazo

### Requirement: El detalle después de calificar

Con la calificación propia publicada, la sección para calificar del detalle SHALL mostrar el puntaje que el usuario le dio, con su texto descriptivo, y un botón para volver al catálogo. Debajo MUST mostrar el estado de la reseña propia, o la invitación a escribirla. Con la calificación en revisión o rechazada, la sección muestra lo que corresponde a una calificación atípica. Al calificar, el promedio y la cantidad de calificaciones del detalle MUST actualizarse sin recargar la página.

#### Scenario: Recién calificado

- **WHEN** el usuario confirma la calificación 85
- **THEN** la sección dice que ya calificó el juego con 85 · "¡Juegazo!", ofrece volver al catálogo, invita a dejar una reseña y el promedio del detalle incluye su puntaje

#### Scenario: Volver otro día

- **WHEN** un usuario que calificó un juego vuelve a abrir su detalle
- **THEN** ve su calificación y el estado de su reseña en lugar del formulario o del estado del quiz

#### Scenario: Calificación rechazada por el servidor

- **WHEN** el usuario confirma y el servidor responde que ya había calificado
- **THEN** se le avisa y la sección muestra la calificación que tiene registrada

## ADDED Requirements

### Requirement: Calificaciones de ejemplo en el seed

El seed SHALL crear los usuarios de ejemplo `jugador2` a `jugador6`, con la misma contraseña que el usuario común, y calificaciones publicadas suyas en algunos juegos de ejemplo, de modo que al menos un juego tenga 5 calificaciones publicadas. El promedio y la cantidad de esos juegos MUST quedar actualizados. El seed MUST poder ejecutarse más de una vez sin duplicar usuarios ni calificaciones.

#### Scenario: Seed en una base vacía

- **WHEN** se ejecuta el seed
- **THEN** existen `jugador2` a `jugador6`, pueden iniciar sesión con la contraseña del usuario común, y al menos un juego tiene 5 calificaciones publicadas con su promedio

#### Scenario: Seed repetido

- **WHEN** se ejecuta el seed por segunda vez
- **THEN** no se duplican los usuarios ni las calificaciones, y los promedios no cambian
