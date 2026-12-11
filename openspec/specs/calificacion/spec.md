# calificacion Specification

## Purpose

Permite que un usuario que aprobó el quiz de un juego lo califique con un puntaje de 1 a 100, una sola vez, y que ese puntaje entre al promedio público del juego.

## Requirements

### Requirement: Calificar exige sesión y vale igual para todos los roles

Los endpoints de calificación (`/api/games/:gameId/rating`) SHALL exigir sesión. Un administrador MUST calificar con las mismas reglas que un usuario común.

#### Scenario: Sin sesión

- **WHEN** un request sin sesión intenta calificar un juego
- **THEN** la respuesta es 401

#### Scenario: Administrador con el quiz aprobado

- **WHEN** un administrador que aprobó el quiz de un juego lo califica con 70
- **THEN** la calificación queda registrada, igual que la de un usuario común

### Requirement: Solo califica quien aprobó el quiz

`POST /api/games/:gameId/rating` SHALL registrar la calificación solo si el usuario tiene aprobado el quiz de ese juego. Sin el quiz aprobado (nunca lo intentó, lo tiene en curso o está en cooldown), MUST responder 403 sin registrar nada.

#### Scenario: Quiz aprobado

- **WHEN** un usuario con el quiz aprobado califica el juego con 85
- **THEN** la respuesta es 201 con el puntaje 85 y la fecha de la calificación

#### Scenario: Quiz no aprobado

- **WHEN** un usuario con el quiz en cooldown intenta calificar el juego
- **THEN** la respuesta es 403 y el juego no suma calificaciones

### Requirement: Puntaje entero de 1 a 100

El puntaje SHALL ser un número entero entre 1 y 100, ambos incluidos. Cualquier otro valor MUST responder 400 sin registrar nada.

#### Scenario: Límites válidos

- **WHEN** un usuario con el quiz aprobado califica con 1, o con 100
- **THEN** la calificación queda registrada

#### Scenario: Fuera de rango o no entero

- **WHEN** se envía el puntaje 0, 101 o 50.5
- **THEN** la respuesta es 400

### Requirement: Una sola calificación por juego, sin edición

Cada usuario SHALL tener como mucho una calificación vigente (publicada o en revisión) por juego. Mientras tenga una, otro intento MUST responder 409 y dejarla intacta, también si los dos pedidos llegan al mismo tiempo. No existe forma de editar ni borrar una calificación propia. La única excepción es una calificación rechazada por un administrador: después del rechazo, el usuario puede calificar de nuevo.

#### Scenario: Segundo intento

- **WHEN** un usuario que ya calificó un juego con 85 intenta calificarlo con 40
- **THEN** la respuesta es 409 y su calificación sigue siendo 85

#### Scenario: Doble envío simultáneo

- **WHEN** llegan a la vez dos pedidos del mismo usuario para calificar el mismo juego
- **THEN** uno responde 201, el otro 409, y el juego suma una sola calificación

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

### Requirement: Calificaciones de un juego inexistente o dado de baja

Los endpoints de calificación SHALL responder 404 si el juego no existe o fue dado de baja. Las calificaciones de un juego dado de baja MUST quedar guardadas.

#### Scenario: Juego dado de baja

- **WHEN** un usuario con el quiz aprobado intenta calificar un juego que fue dado de baja
- **THEN** la respuesta es 404

### Requirement: Las calificaciones se publican al registrarse

Toda calificación que no sea atípica SHALL quedar publicada en el momento: entra al promedio del juego y a su cantidad de calificaciones. Una calificación atípica queda en revisión y no cuenta hasta que un administrador la aprueba.

#### Scenario: Primera calificación

- **WHEN** el primer usuario califica un juego con 80
- **THEN** el promedio del juego pasa a ser 80, con 1 calificación

#### Scenario: Calificaciones simultáneas de distintos usuarios

- **WHEN** dos usuarios califican el mismo juego a la vez con 60 y con 90
- **THEN** el promedio del juego es 75, con 2 calificaciones

### Requirement: Texto descriptivo del puntaje

La interfaz SHALL acompañar el puntaje propio con un texto que lo describe:

- 1 a 30: "Injugable"
- 31 a 50: "Jugable"
- 51 a 65: "Cumple"
- 66 a 80: "Bastante bien"
- 81 a 90: "¡Juegazo!"
- 91 a 95: "Memorable"
- 96 a 100: "Revolucionó la industria"

El promedio de un juego MUST NOT llevar ese texto.

#### Scenario: Límites entre tramos

- **WHEN** el puntaje es 65, 66, 90 o 96
- **THEN** el texto es "Cumple", "Bastante bien", "¡Juegazo!" y "Revolucionó la industria", respectivamente

### Requirement: Formulario para calificar

Con el quiz aprobado y sin calificación propia, el detalle del juego SHALL mostrar un formulario para calificar:

- un slider de 1 a 100 que arranca en 50;
- un campo para escribir el número, sincronizado con el slider;
- debajo, el texto descriptivo del valor elegido, que se actualiza al moverlo o escribirlo.

Un valor escrito fuera de 1 a 100 o no entero MUST mostrar un error y no permitir enviar.

#### Scenario: Mover el slider

- **WHEN** el usuario lleva el slider a 85
- **THEN** el campo muestra 85 y debajo dice "¡Juegazo!"

#### Scenario: Escribir el número

- **WHEN** el usuario escribe 20 en el campo
- **THEN** el slider se mueve a 20 y debajo dice "Injugable"

#### Scenario: Valor inválido

- **WHEN** el usuario escribe 120 en el campo
- **THEN** se muestra un error y no puede enviar la calificación

### Requirement: Confirmación antes de calificar

Como la calificación no se puede cambiar, al enviarla el frontend SHALL pedir confirmación, mostrando el puntaje elegido. Solo al confirmar se registra; al cancelar, el formulario queda como estaba.

#### Scenario: Confirmar

- **WHEN** el usuario elige 85, envía y confirma
- **THEN** la calificación se registra con 85

#### Scenario: Cancelar

- **WHEN** el usuario elige 85, envía y cancela la confirmación
- **THEN** no se registra nada y el formulario sigue mostrando 85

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

### Requirement: Calificaciones de ejemplo en el seed

El seed SHALL crear los usuarios de ejemplo `jugador2` a `jugador6`, con la misma contraseña que el usuario común, y calificaciones publicadas suyas en algunos juegos de ejemplo, de modo que al menos un juego tenga 5 calificaciones publicadas. El promedio y la cantidad de esos juegos MUST quedar actualizados. El seed MUST poder ejecutarse más de una vez sin duplicar usuarios ni calificaciones.

#### Scenario: Seed en una base vacía

- **WHEN** se ejecuta el seed
- **THEN** existen `jugador2` a `jugador6`, pueden iniciar sesión con la contraseña del usuario común, y al menos un juego tiene 5 calificaciones publicadas con su promedio

#### Scenario: Seed repetido

- **WHEN** se ejecuta el seed por segunda vez
- **THEN** no se duplican los usuarios ni las calificaciones, y los promedios no cambian
