# Spec Delta

## MODIFIED Requirements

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
