# Proposal

## Why

Con el quiz terminado (cambio 4), un usuario ya puede demostrar que jugó un juego, pero todavía no puede calificarlo: el detalle se queda en "en espera de calificación" y el promedio de todos los juegos sigue vacío. Este cambio agrega el segundo de los tres pasos (quiz, puntaje y reseña) y le da sentido al catálogo, que pasa a ordenarse por promedio.

## What Changes

- **Calificar un juego (RN-09, RN-10):**
  - Un usuario con el quiz aprobado califica el juego con un entero de 1 a 100, una sola vez y sin poder editarlo.
  - Sin el quiz aprobado, el backend lo rechaza. El admin califica con las mismas reglas que cualquier usuario.
  - Mientras no exista el anti review bombing (cambio 7), toda calificación se publica al momento.
- **Promedio publicado:**
  - Cada juego informa el promedio de sus calificaciones publicadas y cuántas son, aunque sean menos de 5.
  - La interfaz lo muestra como un entero redondeado, junto con la cantidad.
- **Orden del listado:** pasa a ser por promedio exacto, de mayor a menor. Los empates se ordenan por nombre, y los juegos sin calificaciones van al final, también por nombre.
- **Formulario para calificar,** en el detalle del juego cuando el quiz está aprobado:
  - Un slider que arranca en 50 y un campo para escribir el número, sincronizados.
  - Debajo, un texto que describe el valor elegido, de "Injugable" a "Revolucionó la industria".
  - Una confirmación antes de enviar, porque no hay vuelta atrás.
- **Después de calificar:** el detalle muestra el puntaje propio con su texto (por ejemplo "le diste 85 · ¡Juegazo!") y un botón para volver al listado.
- **Fuera de este cambio:** la reseña. Se escribe después de calificar y llega en el cambio 6, junto con su moderación.

## Capabilities

### New Capabilities

- `calificacion`: el puntaje de 1 a 100 que un usuario con el quiz aprobado le da a un juego. Cubre:
  - quién puede calificar y cuántas veces;
  - la consulta de la calificación propia;
  - el promedio publicado;
  - el formulario con el slider, el texto descriptivo y la confirmación;
  - lo que muestra el detalle después de calificar.

### Modified Capabilities

- `catalogo-de-juegos`:
  - El listado se ordena por promedio.
  - El listado y el detalle informan la cantidad de calificaciones publicadas además del promedio, y la interfaz las muestra.
- `quiz-previo`: en el detalle del juego, el estado `PASSED` deja de mostrarse como "en espera de calificación" y pasa a mostrar el formulario para calificar. Si el usuario ya calificó, la sección muestra su calificación en lugar del estado del quiz.

## Impact

- **Backend:**
  - Modelo nuevo de calificaciones, con un estado (por ahora siempre publicada) para que los cambios 6 y 7 se enganchen sin rehacer la tabla.
  - El juego guarda su promedio y su cantidad de calificaciones publicadas, para ordenar y paginar en la base. Se agrega la migración.
  - Endpoints nuevos bajo `/api/games/:gameId/rating`, que exigen sesión.
  - `GameSummaryDto` y `GameDto` suman la cantidad de calificaciones y dejan de devolver siempre `null` en el promedio.
- **API:** se regeneran `backend/openapi.json` y `frontend/src/api/schema.d.ts`.
- **Frontend:**
  - Formulario para calificar en el detalle del juego.
  - Componente slider de shadcn/ui, sobre Base UI, que ya es dependencia.
  - El promedio se muestra con la cantidad de calificaciones.
- **Sin dependencias nuevas.**
- **Brief:** las decisiones ya están volcadas: la calificación en tres pasos, los textos del puntaje, la confirmación, el promedio y la partición de los cambios 5 y 6.
