# resenas Specification

## Purpose

Permite que quien ya calificó un juego escriba una reseña opcional, que se publica en el detalle del juego solo después de que un administrador la aprueba.

## Requirements

### Requirement: Solo reseña quien calificó

`POST /api/games/:gameId/review` SHALL exigir sesión y registrar la reseña solo si el usuario tiene una calificación publicada de ese juego. Sin calificación, o con la calificación en revisión o rechazada, MUST responder 403 sin registrar nada. Un administrador reseña con las mismas reglas que un usuario común.

#### Scenario: Con calificación

- **WHEN** un usuario que calificó el juego envía una reseña válida
- **THEN** la respuesta es 201 y la reseña queda pendiente

#### Scenario: Sin calificación

- **WHEN** un usuario que no calificó el juego envía una reseña
- **THEN** la respuesta es 403

#### Scenario: Calificación en revisión

- **WHEN** un usuario con su calificación en revisión envía una reseña
- **THEN** la respuesta es 403

#### Scenario: Sin sesión

- **WHEN** un request sin sesión envía una reseña
- **THEN** la respuesta es 401

### Requirement: Texto plano de 10 a 1000 caracteres

La reseña SHALL ser texto de 10 a 1000 caracteres, contados después de quitar los espacios de los extremos, que se guardan quitados. Fuera de ese rango, MUST responder 400 sin registrar nada. El texto se muestra tal cual, respetando los saltos de línea, sin interpretar HTML ni markdown.

#### Scenario: Demasiado corta

- **WHEN** se envía la reseña " ok "
- **THEN** la respuesta es 400

#### Scenario: Límites válidos

- **WHEN** se envía una reseña de 10 caracteres, o una de 1000
- **THEN** la reseña queda registrada

#### Scenario: HTML en el texto

- **WHEN** una reseña aprobada contiene `<b>genial</b>`
- **THEN** el detalle muestra esos caracteres como texto, sin negrita

### Requirement: Una reseña vigente por juego

Cada usuario SHALL tener como mucho una reseña pendiente o aprobada por juego. Mientras tenga una, otra reseña MUST responder 409, también si llegan dos a la vez. Una reseña no se edita ni se borra.

#### Scenario: Ya tiene una pendiente

- **WHEN** un usuario con una reseña pendiente envía otra para el mismo juego
- **THEN** la respuesta es 409 y sigue teniendo solo la primera

#### Scenario: Ya tiene una aprobada

- **WHEN** un usuario con una reseña aprobada envía otra para el mismo juego
- **THEN** la respuesta es 409

#### Scenario: Envío doble simultáneo

- **WHEN** llegan a la vez dos reseñas del mismo usuario para el mismo juego
- **THEN** una responde 201, la otra 409, y queda una sola pendiente

### Requirement: Volver a escribir después de un rechazo

Si la última reseña del usuario en un juego fue rechazada, el usuario SHALL poder enviar otra, sin límite de intentos. Las reseñas rechazadas MUST quedar guardadas con su motivo.

#### Scenario: Reintento

- **WHEN** un usuario cuya reseña fue rechazada envía una nueva
- **THEN** la respuesta es 201, la nueva queda pendiente y la rechazada sigue guardada

### Requirement: Consultar la reseña propia

`GET /api/games/:gameId/review` SHALL informar el estado de la última reseña del usuario en ese juego: sin reseña, pendiente, aprobada o rechazada. Incluye el texto y, si fue rechazada, el motivo que escribió el administrador. No modifica nada. Responde 401 sin sesión y 404 si el juego no existe o fue dado de baja.

#### Scenario: Sin reseña

- **WHEN** un usuario que nunca reseñó el juego consulta su reseña
- **THEN** la respuesta indica que no tiene reseña

#### Scenario: Rechazada

- **WHEN** un usuario cuya última reseña fue rechazada consulta su reseña
- **THEN** la respuesta indica el estado rechazada, el texto y el motivo del rechazo

### Requirement: Reseñas de un juego inexistente o dado de baja

Los endpoints de reseñas de un juego SHALL responder 404 si el juego no existe o fue dado de baja.

#### Scenario: Juego dado de baja

- **WHEN** un usuario intenta reseñar un juego que calificó y que después fue dado de baja
- **THEN** la respuesta es 404

### Requirement: Listado público de reseñas aprobadas

`GET /api/games/:gameId/reviews` SHALL listar sin exigir sesión las reseñas aprobadas del juego, de la aprobada más recientemente a la más vieja, de a 10 por página, con el total. Cada una incluye el nombre del autor, su puntaje, la fecha de aprobación y el texto. Las pendientes y las rechazadas MUST NOT aparecer.

#### Scenario: Orden y estados

- **WHEN** un juego tiene dos reseñas aprobadas, una pendiente y una rechazada
- **THEN** el listado trae solo las dos aprobadas, la aprobada más recientemente primero, con el total 2

#### Scenario: Segunda página

- **WHEN** un juego tiene 12 reseñas aprobadas y se pide la página 2
- **THEN** el listado trae las 2 más viejas, con el total 12

### Requirement: La reseña propia en el detalle

Después de calificar, la sección para calificar del detalle SHALL mostrar el estado de la reseña propia:

- Sin reseña: invita a escribirla, avisando que queda pendiente hasta que la apruebe un admin, con el formulario.
- Pendiente: avisa que está esperando que un admin la lea.
- Aprobada: avisa que está publicada.
- Rechazada: avisa que fue rechazada, con un botón "Ver motivo" que abre un modal con el motivo, y el formulario precargado con el texto rechazado.

#### Scenario: Invitación

- **WHEN** un usuario que calificó y no reseñó abre el detalle
- **THEN** ve la invitación a dejar una reseña y el formulario

#### Scenario: Ver motivo

- **WHEN** un usuario con la reseña rechazada toca "Ver motivo"
- **THEN** se abre un modal con el motivo que escribió el admin

#### Scenario: Reescribir

- **WHEN** un usuario con la reseña rechazada corrige el texto precargado y lo envía
- **THEN** la sección pasa a mostrar la reseña como pendiente

### Requirement: Formulario de la reseña

El formulario SHALL validar el largo antes de enviar, mostrar cuántos caracteres lleva sobre el máximo de 1000, y no permitir enviar un texto de menos de 10 o más de 1000 caracteres.

#### Scenario: Texto corto

- **WHEN** el usuario escribe "Muy bueno"
- **THEN** se muestra un error y no puede enviar la reseña

#### Scenario: Envío

- **WHEN** el usuario escribe una reseña válida y la envía
- **THEN** la sección pasa a mostrarla como pendiente, sin recargar la página

### Requirement: Reseñas publicadas en el detalle

El detalle del juego SHALL listar sus reseñas aprobadas, con o sin sesión. Cada una muestra el usuario, el puntaje con su texto descriptivo, la fecha de aprobación y el texto. Se muestran de a 10, con un botón "Mostrar más" mientras queden más. Sin reseñas aprobadas, MUST mostrar un aviso en lugar del listado.

#### Scenario: Reseñas con puntaje

- **WHEN** un visitante abre el detalle de un juego con una reseña aprobada de "jugador", que le dio 85
- **THEN** ve la reseña con "jugador", "85 · ¡Juegazo!", la fecha y el texto

#### Scenario: Mostrar más

- **WHEN** un juego tiene 12 reseñas aprobadas y el visitante toca "Mostrar más"
- **THEN** ve las 12, y el botón deja de aparecer

#### Scenario: Sin reseñas

- **WHEN** un juego no tiene reseñas aprobadas
- **THEN** el detalle muestra un aviso de que todavía no hay reseñas
