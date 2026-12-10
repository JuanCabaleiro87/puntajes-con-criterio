# moderacion-de-resenas Specification

## Purpose

Permite que los administradores revisen las reseñas pendientes y decidan si se publican, con un motivo visible para el autor cuando la rechazan, sin que nadie decida sobre sus propias reseñas.

## Requirements

### Requirement: La moderación es solo para administradores

Los endpoints de moderación (`/api/admin/reviews`) SHALL exigir el rol `ADMIN`: sin sesión MUST responder 401 y con rol `USER`, 403.

#### Scenario: Usuario común

- **WHEN** un usuario con rol `USER` pide las reseñas pendientes
- **THEN** la respuesta es 403

### Requirement: Listado de reseñas pendientes

`GET /api/admin/reviews/pending` SHALL listar las reseñas pendientes de los juegos activos, de la más vieja a la más nueva, con el total. Cada una incluye el juego (id y nombre), el autor, su puntaje, la fecha y el texto, y MUST indicar si el autor es el administrador que pide el listado. Las de juegos dados de baja no aparecen ni cuentan en el total.

#### Scenario: Orden

- **WHEN** hay dos reseñas pendientes, enviadas en días distintos
- **THEN** el listado trae primero la más vieja

#### Scenario: Juego dado de baja

- **WHEN** el juego de una reseña pendiente se da de baja
- **THEN** esa reseña no aparece en el listado ni cuenta en el total

#### Scenario: Reseña propia

- **WHEN** un administrador pide el listado y una de las pendientes es suya
- **THEN** esa reseña aparece marcada como propia

### Requirement: Aprobar una reseña

`POST /api/admin/reviews/:id/approve` SHALL aprobar una reseña pendiente, guardando quién la aprobó y cuándo. Desde ese momento aparece en el listado público del juego.

#### Scenario: Aprobación

- **WHEN** un administrador aprueba la reseña pendiente de otro usuario
- **THEN** la respuesta es 200 y la reseña aparece en el listado público del juego

### Requirement: Rechazar una reseña con un motivo

`POST /api/admin/reviews/:id/reject` SHALL rechazar una reseña pendiente con un motivo obligatorio de 10 a 500 caracteres, contados sin los espacios de los extremos, y guardar quién la rechazó y cuándo. Un motivo fuera de ese rango MUST responder 400 sin cambiar nada. El autor ve el motivo al consultar su reseña.

#### Scenario: Rechazo

- **WHEN** un administrador rechaza una reseña con el motivo "Contiene spoilers del final."
- **THEN** la respuesta es 200 y el autor ve su reseña rechazada con ese motivo

#### Scenario: Sin motivo

- **WHEN** un administrador intenta rechazar una reseña con el motivo "no"
- **THEN** la respuesta es 400 y la reseña sigue pendiente

### Requirement: Nadie decide sobre lo propio

Un administrador SHALL NOT poder aprobar ni rechazar sus propias reseñas: el intento MUST responder 403 sin cambiar nada. Las decide otro administrador.

#### Scenario: Aprobar la propia

- **WHEN** un administrador intenta aprobar una reseña que escribió él
- **THEN** la respuesta es 403 y la reseña sigue pendiente

#### Scenario: Otro administrador

- **WHEN** un segundo administrador aprueba esa reseña
- **THEN** la reseña queda aprobada

### Requirement: Solo se decide una reseña pendiente

Aprobar o rechazar SHALL aplicarse solo a una reseña pendiente de un juego activo. Una reseña ya decidida MUST responder 409, también si dos administradores la deciden a la vez. Una reseña que no existe, o de un juego dado de baja, responde 404.

#### Scenario: Ya decidida

- **WHEN** un administrador intenta rechazar una reseña que otro ya aprobó
- **THEN** la respuesta es 409 y la reseña sigue aprobada

#### Scenario: Decisiones simultáneas

- **WHEN** dos administradores deciden la misma reseña a la vez, uno aprueba y el otro rechaza
- **THEN** una decisión responde 200, la otra 409, y la reseña queda con la primera

### Requirement: Página de moderación

El frontend SHALL tener la página `/admin/resenas` con las reseñas pendientes, cada una con el juego (enlazado a su detalle), el autor, el puntaje con su texto descriptivo, la fecha y el texto.

- "Aprobar" pide confirmación.
- "Rechazar" abre un diálogo con un campo para el motivo, que no deja confirmar sin un motivo válido.
- Las reseñas propias se muestran sin esos botones, con la aclaración de que las tiene que revisar otro admin.
- Al decidir, la reseña desaparece del listado.

#### Scenario: Rechazar con motivo

- **WHEN** un administrador toca "Rechazar", escribe el motivo y confirma
- **THEN** la reseña desaparece del listado

#### Scenario: Motivo vacío

- **WHEN** un administrador abre el diálogo de rechazo sin escribir el motivo
- **THEN** no puede confirmar el rechazo

#### Scenario: Reseña propia

- **WHEN** un administrador ve una reseña pendiente suya
- **THEN** no tiene los botones para decidirla y ve que la tiene que revisar otro admin

#### Scenario: Sin pendientes

- **WHEN** no hay reseñas pendientes
- **THEN** la página muestra un aviso en lugar del listado

### Requirement: Acceso a la moderación con la cantidad de pendientes

La página de administración SHALL mostrar un enlace a la moderación con la cantidad de reseñas pendientes, por ejemplo "Reseñas pendientes (3)".

#### Scenario: Con pendientes

- **WHEN** un administrador abre `/admin` y hay 3 reseñas pendientes
- **THEN** ve el enlace "Reseñas pendientes (3)" que lleva a `/admin/resenas`
