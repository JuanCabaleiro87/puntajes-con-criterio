# Proposal

## Why

Hoy toda calificación entra al promedio en el momento. Un grupo que quiera hundir (o inflar) un juego puede hacerlo calificando en masa con puntajes extremos: el _review bombing_. Este cambio cierra el MVP con el control de RN-13 a RN-16: las calificaciones que se alejan demasiado del promedio pasan por un admin antes de contar.

## What Changes

- **Detección (RN-13 a RN-15):**
  - Con al menos 5 calificaciones publicadas, un puntaje que se aleja más de 20 puntos del promedio exacto de las demás es atípico.
  - Una calificación atípica exige una justificación de 10 a 500 caracteres y queda **en revisión**. La decide el backend con el promedio del momento, con el juego bloqueado.
  - Sin justificación, el backend responde pidiéndola y no registra nada.
- **En revisión (RN-16):**
  - No entra al promedio ni a la cantidad de calificaciones.
  - El detalle muestra el puntaje propio con la aclaración "en revisión". La reseña recién se habilita cuando la calificación se publica.
- **Formulario:** apenas el puntaje elegido es atípico para el promedio público, aparece el campo de la justificación con un mensaje de humor. La confirmación avisa que la calificación va a revisión.
- **Rechazo:**
  - El admin escribe un motivo de 10 a 500 caracteres.
  - El usuario lo ve con **"Ver motivo"** y puede volver a calificar sin repetir el quiz. Si el puntaje nuevo también es atípico, vuelve a revisión.
  - Las rechazadas quedan guardadas.
  - **BREAKING (API):** `RN-10` pasa a tener una excepción. `GET /api/games/:gameId/rating` reemplaza `rated` por un `status` (`NONE`, `PUBLISHED`, `IN_REVIEW` o `REJECTED`).
- **Moderación**, en una página nueva `/admin/calificaciones`:
  - Lista las calificaciones en revisión de la más vieja a la más nueva, con el juego, el autor, el puntaje, el promedio actual de las demás, la fecha y la justificación.
  - "Aprobar" pide confirmación y publica la calificación, que entra al promedio.
  - "Rechazar" pide el motivo.
  - Nadie decide sobre lo propio, y las de juegos dados de baja no aparecen.
  - `/admin` muestra un enlace con la cantidad en revisión.
- **Seed:** suma los usuarios de ejemplo `jugador2` a `jugador6`, con la misma contraseña que el usuario común, y calificaciones publicadas en algunos juegos. Así hay promedios para la demo y para probar la regla.

## Capabilities

### New Capabilities

- `calificaciones-atipicas`: la detección del puntaje atípico, la justificación, el estado en revisión y lo que ve el autor, incluido el rechazo y la nueva calificación.
- `moderacion-de-calificaciones`: la revisión por un admin de las calificaciones atípicas. Cubre:
  - el listado y la cantidad;
  - aprobar, y rechazar con motivo;
  - que nadie decida sobre lo propio;
  - las decisiones simultáneas y los juegos dados de baja.

### Modified Capabilities

- `calificacion`:
  - una sola calificación vigente por juego, con la excepción de la atípica rechazada;
  - la calificación se publica al registrarse, salvo que sea atípica;
  - la consulta de la calificación propia informa su estado;
  - el detalle después de calificar contempla la calificación en revisión;
  - el seed carga calificaciones de ejemplo.
- `resenas`: solo reseña quien tiene la calificación publicada.

## Impact

- **Backend:**
  - `Rating` suma los estados `IN_REVIEW` y `REJECTED`, la justificación, el motivo, quién la decidió y cuándo.
  - El índice único `(userId, gameId)` pasa a ser parcial: uno solo sobre las publicadas y las en revisión. Se agrega su migración.
  - `POST /api/games/:gameId/rating` acepta `justification` y responde 422 cuando la exige.
  - Endpoints nuevos en `/api/admin/ratings`, solo para `ADMIN`.
  - El recálculo del promedio pasa a una función compartida por `RatingsService`, la moderación y el seed.
  - Las reseñas buscan la calificación publicada.
- **API:** se regeneran `backend/openapi.json` y `frontend/src/api/schema.d.ts`.
- **Frontend:**
  - El formulario para calificar suma la justificación.
  - La sección del detalle contempla los estados en revisión y rechazada.
  - La página `/admin/calificaciones` y su enlace en `/admin`.
  - El diálogo de rechazo con motivo se reutiliza entre reseñas y calificaciones.
- **Sin dependencias nuevas.**
- **Brief:** las decisiones ya están volcadas.
