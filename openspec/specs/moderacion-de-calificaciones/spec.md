# moderacion-de-calificaciones Specification

## Purpose

Permite que los administradores revisen las calificaciones atípicas y decidan si entran al promedio, con un motivo visible para el autor cuando las rechazan, sin que nadie decida sobre sus propias calificaciones.

## Requirements

### Requirement: Solo para administradores

Los endpoints de `/api/admin/ratings` SHALL exigir sesión de administrador: sin sesión MUST responder 401, y con la sesión de un usuario común, 403.

#### Scenario: Usuario común

- **WHEN** un usuario común pide las calificaciones en revisión
- **THEN** la respuesta es 403

### Requirement: Listado de calificaciones en revisión

`GET /api/admin/ratings/in-review` SHALL listar las calificaciones en revisión de los juegos activos, de la más vieja a la más nueva, de a 20 por página, con el total. Cada una incluye el juego (id y nombre), el autor, el puntaje, el promedio actual de las calificaciones publicadas del juego y su cantidad, la fecha y la justificación, y MUST indicar si el autor es el administrador que pide el listado. Las de juegos dados de baja no aparecen ni cuentan en el total.

#### Scenario: Orden y contenido

- **WHEN** hay dos calificaciones en revisión de distintos días
- **THEN** el listado trae primero la más vieja, cada una con su juego, autor, puntaje, el promedio actual, la fecha y la justificación

#### Scenario: Juego dado de baja

- **WHEN** el juego de una calificación en revisión se da de baja
- **THEN** esa calificación deja de aparecer en el listado y en el total

### Requirement: Aprobar una calificación

`POST /api/admin/ratings/:id/approve` SHALL publicar una calificación en revisión: desde ese momento entra al promedio y a la cantidad de calificaciones del juego, y el autor puede escribir la reseña. Responde 200.

#### Scenario: Aprobación

- **WHEN** un administrador aprueba una calificación de 20 en un juego con 5 publicadas y promedio 80
- **THEN** la respuesta es 200 y el juego pasa a tener 6 calificaciones con promedio 70

### Requirement: Rechazar una calificación con motivo

`POST /api/admin/ratings/:id/reject` SHALL rechazar una calificación en revisión con un motivo de 10 a 500 caracteres, contados después de quitar los espacios de los extremos. Sin motivo o fuera de ese rango, MUST responder 400 sin cambiar nada. La rechazada no entra al promedio, y el autor ve el motivo.

#### Scenario: Rechazo

- **WHEN** un administrador rechaza una calificación con un motivo válido
- **THEN** la respuesta es 200, el promedio del juego no cambia y el autor ve el motivo al consultar su calificación

#### Scenario: Motivo corto

- **WHEN** un administrador intenta rechazar con el motivo "no"
- **THEN** la respuesta es 400 y la calificación sigue en revisión

### Requirement: Nadie decide sobre lo propio

Un administrador MUST NOT aprobar ni rechazar sus propias calificaciones: SHALL responder 403 sin cambiar nada. Otro administrador sí puede decidirlas.

#### Scenario: Calificación propia

- **WHEN** un administrador intenta aprobar su propia calificación en revisión
- **THEN** la respuesta es 403 y sigue en revisión

### Requirement: Una sola decisión por calificación

Solo se decide una calificación en revisión. Si ya fue decidida, SHALL responder 409 sin cambiar nada, también cuando dos administradores la deciden a la vez. Una calificación inexistente, o de un juego dado de baja, MUST responder 404.

#### Scenario: Ya decidida

- **WHEN** un administrador intenta rechazar una calificación ya aprobada
- **THEN** la respuesta es 409 y sigue publicada

#### Scenario: Decisiones simultáneas

- **WHEN** dos administradores deciden la misma calificación a la vez, uno aprueba y el otro rechaza
- **THEN** una decisión responde 200, la otra 409, y la calificación queda con la primera

### Requirement: Página de moderación de calificaciones

El frontend SHALL tener la página `/admin/calificaciones` con las calificaciones en revisión, cada una con el juego (enlazado a su detalle), el autor, el puntaje con su texto descriptivo, el promedio actual del juego, la fecha y la justificación. "Aprobar" MUST pedir confirmación, y "Rechazar" MUST pedir un motivo válido. Al decidir, la calificación desaparece del listado.

#### Scenario: Rechazar sin motivo

- **WHEN** un administrador abre el diálogo de rechazo sin escribir el motivo
- **THEN** no puede confirmar el rechazo

#### Scenario: Aprobar

- **WHEN** un administrador toca "Aprobar" y confirma
- **THEN** la calificación desaparece del listado

#### Scenario: Calificación propia

- **WHEN** un administrador ve una calificación en revisión suya
- **THEN** no tiene los botones para decidirla y ve que la tiene que revisar otro admin

#### Scenario: Sin calificaciones en revisión

- **WHEN** no hay calificaciones en revisión
- **THEN** la página muestra un aviso en lugar del listado

### Requirement: Acceso con la cantidad en revisión

La página de administración SHALL mostrar un enlace a la moderación de calificaciones con la cantidad en revisión, por ejemplo "Calificaciones en revisión (2)".

#### Scenario: Con calificaciones en revisión

- **WHEN** un administrador abre `/admin` y hay 2 calificaciones en revisión
- **THEN** ve el enlace "Calificaciones en revisión (2)" que lleva a `/admin/calificaciones`
