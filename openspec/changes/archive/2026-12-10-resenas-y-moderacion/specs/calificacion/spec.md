# Spec Delta

## MODIFIED Requirements

### Requirement: El detalle después de calificar

Con la calificación propia registrada, la sección para calificar del detalle SHALL mostrar el puntaje que el usuario le dio, con su texto descriptivo, y un botón para volver al catálogo. Debajo MUST mostrar el estado de la reseña propia, o la invitación a escribirla. Al calificar, el promedio y la cantidad de calificaciones del detalle MUST actualizarse sin recargar la página.

#### Scenario: Recién calificado

- **WHEN** el usuario confirma la calificación 85
- **THEN** la sección dice que ya calificó el juego con 85 · "¡Juegazo!", ofrece volver al catálogo, invita a dejar una reseña y el promedio del detalle incluye su puntaje

#### Scenario: Volver otro día

- **WHEN** un usuario que calificó un juego vuelve a abrir su detalle
- **THEN** ve su calificación y el estado de su reseña en lugar del formulario o del estado del quiz

#### Scenario: Calificación rechazada por el servidor

- **WHEN** el usuario confirma y el servidor responde que ya había calificado
- **THEN** se le avisa y la sección muestra la calificación que tiene registrada
