# calificaciones-atipicas Specification

## Purpose

Frena el _review bombing_: una calificación que se aleja demasiado del promedio de un juego exige una justificación y no cuenta en el promedio hasta que un administrador la aprueba.

## Requirements

### Requirement: Detección de una calificación atípica

Una calificación SHALL ser atípica solo si el juego tiene al menos 5 calificaciones publicadas y su puntaje se aleja más de 20 puntos del promedio exacto (sin redondear) de las calificaciones publicadas de los demás. Con menos de 5 publicadas, ninguna calificación es atípica. La decisión MUST tomarse con las calificaciones publicadas en el momento de registrarla.

#### Scenario: Menos de 5 publicadas

- **WHEN** un juego tiene 4 calificaciones publicadas con promedio 90 y un usuario lo califica con 10
- **THEN** la calificación se publica y entra al promedio

#### Scenario: Justo en el límite

- **WHEN** un juego tiene 5 calificaciones publicadas con promedio 80 y un usuario lo califica con 60, o con 100
- **THEN** la calificación se publica, porque se aleja exactamente 20 puntos

#### Scenario: Promedio con decimales

- **WHEN** un juego tiene 5 calificaciones publicadas con promedio 70,4 y un usuario lo califica con 91
- **THEN** la calificación es atípica, porque se aleja 20,6 puntos

### Requirement: Justificación obligatoria

`POST /api/games/:gameId/rating` SHALL aceptar una justificación opcional. Si la calificación es atípica y no trae justificación, MUST responder 422 sin registrar nada, indicando que hace falta justificarla. La justificación es texto de 10 a 500 caracteres, contados después de quitar los espacios de los extremos, que se guardan quitados; fuera de ese rango, MUST responder 400. Si la calificación no es atípica, la justificación se ignora.

#### Scenario: Atípica sin justificación

- **WHEN** un usuario califica con 15 un juego con 5 publicadas y promedio 82, sin justificación
- **THEN** la respuesta es 422 y no se registra ninguna calificación

#### Scenario: Atípica con justificación

- **WHEN** el mismo usuario envía el 15 con una justificación válida
- **THEN** la respuesta es 201 con la calificación en revisión

#### Scenario: Justificación corta

- **WHEN** se envía una calificación con la justificación " malo "
- **THEN** la respuesta es 400

### Requirement: Una calificación en revisión no cuenta

Una calificación atípica SHALL quedar en revisión y MUST NOT entrar al promedio ni a la cantidad de calificaciones del juego hasta que un administrador la apruebe. Mientras está en revisión, el usuario no puede calificar de nuevo ese juego (409) ni escribir la reseña.

#### Scenario: El promedio no cambia

- **WHEN** una calificación queda en revisión en un juego con 5 publicadas y promedio 82
- **THEN** el juego sigue con promedio 82 y 5 calificaciones

#### Scenario: Calificar otra vez mientras está en revisión

- **WHEN** un usuario con una calificación en revisión intenta calificar el mismo juego
- **THEN** la respuesta es 409

### Requirement: Volver a calificar después de un rechazo

Si la última calificación del usuario en un juego fue rechazada, el usuario SHALL poder calificarlo de nuevo sin repetir el quiz, con las mismas reglas: si el puntaje nuevo también es atípico, vuelve a revisión. Las calificaciones rechazadas MUST quedar guardadas con su motivo y MUST NOT contar en el promedio.

#### Scenario: Nueva calificación publicada

- **WHEN** un usuario cuya calificación de 15 fue rechazada califica el juego con 80
- **THEN** la respuesta es 201, la nueva calificación se publica y la rechazada sigue guardada

#### Scenario: Nueva calificación atípica

- **WHEN** un usuario cuya calificación fue rechazada vuelve a calificar con otro puntaje atípico y una justificación
- **THEN** la nueva calificación queda en revisión

### Requirement: El formulario pide la justificación

El formulario para calificar SHALL calcular con el promedio público y la cantidad de calificaciones del juego si el puntaje elegido es atípico. Si lo es, MUST mostrar un mensaje con humor que menciona el promedio y un campo para la justificación, y no permitir enviar sin una justificación válida. La confirmación MUST avisar que la calificación va a revisión. Si el servidor responde que hace falta justificarla, el formulario MUST mostrar el campo de la justificación.

#### Scenario: Puntaje atípico

- **WHEN** el juego tiene 5 calificaciones con promedio 82 y el usuario elige 15
- **THEN** aparece el campo de la justificación y no puede calificar sin completarla

#### Scenario: Puntaje cercano al promedio

- **WHEN** el juego tiene 5 calificaciones con promedio 82 y el usuario elige 75
- **THEN** no aparece el campo de la justificación

#### Scenario: El promedio cambió mientras elegía

- **WHEN** el usuario envía un puntaje sin justificación y el servidor responde que hace falta justificarlo
- **THEN** el formulario muestra el campo de la justificación y avisa por qué

### Requirement: Lo que ve el autor de una calificación atípica

La sección para calificar del detalle SHALL mostrar, según la última calificación propia:

- **En revisión:** el puntaje con su texto descriptivo y la aclaración "en revisión", con un aviso de que un admin tiene que aprobarla antes de que cuente. No muestra la reseña.
- **Rechazada:** que un admin la rechazó, con un botón "Ver motivo" que abre un modal con el motivo, y el formulario para calificar de nuevo.

#### Scenario: En revisión

- **WHEN** un usuario con su calificación de 15 en revisión abre el detalle
- **THEN** ve "le diste 15 · Injugable (en revisión)" y no ve el formulario de la reseña

#### Scenario: Ver motivo

- **WHEN** un usuario con la calificación rechazada toca "Ver motivo"
- **THEN** se abre un modal con el motivo que escribió el admin

#### Scenario: Calificar de nuevo

- **WHEN** un usuario con la calificación rechazada abre el detalle
- **THEN** ve el formulario para calificar, con el slider en 50
