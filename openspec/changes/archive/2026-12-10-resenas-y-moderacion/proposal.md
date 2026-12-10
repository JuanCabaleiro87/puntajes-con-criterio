# Proposal

## Why

Con el puntaje ya publicado (cambio 5), falta el tercer paso de calificar: la reseña. Además de un número, el usuario puede contar qué le pareció el juego. Para que el detalle no se llene de spam o de textos ofensivos, cada reseña pasa por un admin antes de publicarse (RN-11, RN-12).

## What Changes

- **Escribir la reseña (RN-11):**
  - Después de calificar, el detalle invita a escribir una reseña opcional: texto plano de 10 a 1000 caracteres.
  - Queda **pendiente** hasta que un admin la decide. El puntaje ya cuenta igual.
- **Estado de la reseña propia en el detalle:**
  - Puede estar pendiente, aprobada o rechazada.
  - Si fue rechazada, un botón **"Ver motivo"** abre un modal con lo que escribió el admin.
  - Debajo aparece el formulario precargado con el texto rechazado, para corregirlo y enviarlo de nuevo. No hay límite de intentos.
  - Cada usuario tiene como mucho una reseña pendiente o aprobada por juego, y las rechazadas quedan guardadas.
- **Moderación (RN-12)**, en una página nueva `/admin/resenas`:
  - Lista las pendientes de la más vieja a la más nueva, con el juego, el autor, el puntaje, la fecha y el texto.
  - Aprobar pide confirmación.
  - Rechazar exige un motivo de 10 a 500 caracteres.
  - Un admin ve sus propias reseñas, pero no puede decidirlas.
  - Las reseñas de juegos dados de baja no aparecen.
  - La página de administración muestra un enlace con la cantidad de pendientes.
- **Reseñas publicadas:**
  - El detalle del juego lista las aprobadas, de la aprobada más recientemente a la más vieja, de a 10 con "Mostrar más".
  - Cada una muestra el usuario, el puntaje de su autor con su texto descriptivo, la fecha y el texto.
- **Seed con dos admins:** se suma un segundo admin (`SEED_ADMIN2_*`), para que uno pueda moderar las reseñas del otro.

## Capabilities

### New Capabilities

- `resenas`: la reseña que escribe quien ya calificó un juego. Cubre:
  - el largo y la validación;
  - los estados y los reintentos;
  - lo que el autor ve en el detalle, incluido el motivo de un rechazo;
  - el listado público de las aprobadas.
- `moderacion-de-resenas`: la revisión de las reseñas pendientes por un admin. Cubre:
  - el listado de pendientes y la cantidad;
  - aprobar, y rechazar con un motivo;
  - que nadie decida sobre lo propio;
  - qué pasa con dos decisiones simultáneas y con los juegos dados de baja.

### Modified Capabilities

- `calificacion`: después de calificar, la sección del detalle muestra además el estado de la reseña propia, o la invitación a escribirla.
- `autorizacion-por-rol`: el seed crea dos administradores en lugar de uno.

## Impact

- **Backend:**
  - Modelo nuevo de reseñas, ligado a la calificación del autor, con el estado, el motivo, quién la decidió y cuándo. Se agrega su migración.
  - Endpoints nuevos:
    - la reseña propia (`/api/games/:gameId/review`), que exige sesión;
    - el listado público (`/api/games/:gameId/reviews`);
    - la moderación (`/api/admin/reviews`), solo para `ADMIN`.
  - El seed lee `SEED_ADMIN2_USERNAME` y `SEED_ADMIN2_PASSWORD`.
- **API:** se regeneran `backend/openapi.json` y `frontend/src/api/schema.d.ts`.
- **Frontend:**
  - En el detalle del juego, la sección de la reseña propia y el listado de reseñas.
  - La página `/admin/resenas`, que ya queda protegida por el `matcher` de `/admin`.
  - El enlace con la cantidad de pendientes en `/admin`.
- **Configuración:** `backend/.env.example` y el README suman las variables del segundo admin.
- **Sin dependencias nuevas.**
- **Brief:** las decisiones ya están volcadas (estados, motivo, reintentos, orden de los listados, segundo admin y el listado de reseñas propias en la fase 2).
