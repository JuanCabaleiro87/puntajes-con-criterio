# administracion-de-juegos Specification

## Purpose

Permite a los administradores mantener el catálogo: cargar, editar y dar de baja juegos, y mantener el banco de preguntas de cada uno con el que después se arma el quiz.

## Requirements

### Requirement: Géneros y plataformas fijos

El sistema SHALL ofrecer a los administradores un listado fijo de géneros y otro de plataformas, cargados por el seed. Los géneros son: Acción, Aventura, RPG, Estrategia, Simulación, Deportes, Carreras, Lucha, Plataformas, Shooter, Puzle, Terror, Mundo abierto, Roguelike, Ritmo, Party y Otro. Cada plataforma es una opción propia: el listado completo figura en el diseño e incluye Otra. Otro y Otra MUST ser opciones más, sin texto aclaratorio.

#### Scenario: Seed en una base vacía

- **WHEN** se ejecuta el seed
- **THEN** existen todos los géneros y todas las plataformas del listado, incluidas Otro y Otra

#### Scenario: Seed repetido

- **WHEN** se ejecuta el seed por segunda vez
- **THEN** no se duplica ningún género ni ninguna plataforma

### Requirement: Alta de un juego con sus preguntas

Un administrador SHALL poder crear un juego con nombre, año, descripción, URL de imagen, géneros, plataformas y al menos 3 preguntas. Si algún dato no es válido, MUST responder 400 sin crear nada.

#### Scenario: Alta válida

- **WHEN** un administrador envía un juego con todos sus datos válidos y 3 preguntas válidas
- **THEN** la respuesta es 201 y el juego aparece en el catálogo público

#### Scenario: Menos de 3 preguntas

- **WHEN** un administrador envía un juego con 2 preguntas
- **THEN** la respuesta es 400 y el juego no se crea

#### Scenario: Usuario común

- **WHEN** un usuario con rol `USER` intenta crear un juego
- **THEN** la respuesta es 403

### Requirement: Datos válidos de un juego

El nombre SHALL tener de 1 a 100 caracteres sin contar espacios en los extremos. El año MUST ser un entero entre 1970 y el año actual. La descripción tiene de 1 a 300 caracteres. La imagen es una URL `http` o `https`. El juego tiene al menos un género y al menos una plataforma, todos existentes y sin repetir.

#### Scenario: Año futuro

- **WHEN** se envía un juego con el año siguiente al actual
- **THEN** la respuesta es 400

#### Scenario: Año no entero

- **WHEN** se envía un juego con el año 1998.5
- **THEN** la respuesta es 400

#### Scenario: Descripción demasiado larga

- **WHEN** se envía un juego con una descripción de 301 caracteres
- **THEN** la respuesta es 400

#### Scenario: Imagen con un esquema no permitido

- **WHEN** se envía un juego con la imagen `javascript:alert(1)`
- **THEN** la respuesta es 400

#### Scenario: Sin plataformas

- **WHEN** se envía un juego sin ninguna plataforma
- **THEN** la respuesta es 400

#### Scenario: Género inexistente

- **WHEN** se envía un juego con un género que no está en el listado
- **THEN** la respuesta es 400

### Requirement: Juegos únicos por nombre y año

No SHALL haber dos juegos activos con el mismo nombre y el mismo año, sin distinguir mayúsculas. Crear o editar un juego que choque con otro MUST responder 409. Un juego dado de baja no bloquea el nombre.

#### Scenario: Duplicado

- **WHEN** existe "Doom" de 1993 y se crea "DOOM" de 1993
- **THEN** la respuesta es 409

#### Scenario: Remake

- **WHEN** existe "Resident Evil" de 1996 y se crea "Resident Evil" de 2002
- **THEN** el juego se crea

#### Scenario: Nombre de un juego dado de baja

- **WHEN** se dio de baja "Doom" de 1993 y se vuelve a crear "Doom" de 1993
- **THEN** el juego se crea

### Requirement: Preguntas con 4 opciones y una correcta

Cada pregunta SHALL tener un texto de 1 a 300 caracteres y exactamente 4 opciones de 1 a 150 caracteres, distintas entre sí sin distinguir mayúsculas, de las que exactamente una MUST ser la correcta.

#### Scenario: Tres opciones

- **WHEN** se envía una pregunta con 3 opciones
- **THEN** la respuesta es 400

#### Scenario: Opciones repetidas

- **WHEN** se envía una pregunta con dos opciones iguales salvo por mayúsculas
- **THEN** la respuesta es 400

#### Scenario: Sin respuesta correcta válida

- **WHEN** se envía una pregunta que no indica cuál de sus 4 opciones es la correcta
- **THEN** la respuesta es 400

### Requirement: Edición de un juego

Un administrador SHALL poder editar el nombre, el año, la descripción, la imagen, los géneros y las plataformas de un juego activo, con las mismas validaciones que en el alta. Editar un juego inexistente o dado de baja MUST responder 404.

#### Scenario: Edición válida

- **WHEN** un administrador cambia la descripción de un juego
- **THEN** el catálogo público muestra la descripción nueva

#### Scenario: Juego dado de baja

- **WHEN** un administrador intenta editar un juego dado de baja
- **THEN** la respuesta es 404

### Requirement: Baja lógica de un juego

Un administrador SHALL poder dar de baja un juego activo. El juego MUST conservarse en la base, marcado como dado de baja, y dejar de aparecer en el catálogo y en la administración. Dar de baja un juego inexistente o ya dado de baja responde 404.

#### Scenario: Baja

- **WHEN** un administrador da de baja un juego
- **THEN** la respuesta es 204, el juego sigue en la base y ya no aparece en el catálogo

#### Scenario: Baja repetida

- **WHEN** un administrador da de baja un juego que ya estaba dado de baja
- **THEN** la respuesta es 404

### Requirement: Banco de preguntas de un juego

Un administrador SHALL poder ver las preguntas de un juego activo, con la opción correcta de cada una, y agregar, editar y borrar preguntas con las mismas validaciones que en el alta. Borrar una pregunta que dejaría al juego con menos de 3 MUST responder 409 sin borrarla.

#### Scenario: Ver las preguntas

- **WHEN** un administrador pide las preguntas de un juego
- **THEN** recibe todas, cada una con sus 4 opciones y cuál es la correcta

#### Scenario: Agregar una pregunta

- **WHEN** un administrador agrega una pregunta válida a un juego
- **THEN** la respuesta es 201 y el juego tiene una pregunta más

#### Scenario: Editar una pregunta

- **WHEN** un administrador cambia la opción correcta de una pregunta
- **THEN** la pregunta queda guardada con la nueva opción correcta

#### Scenario: Borrar con más de 3 preguntas

- **WHEN** un administrador borra una pregunta de un juego que tiene 4
- **THEN** la respuesta es 204 y el juego queda con 3

#### Scenario: Borrar con 3 preguntas

- **WHEN** un administrador intenta borrar una pregunta de un juego que tiene exactamente 3
- **THEN** la respuesta es 409 y el juego conserva sus 3 preguntas

#### Scenario: Usuario común

- **WHEN** un usuario con rol `USER` pide las preguntas de un juego
- **THEN** la respuesta es 403

### Requirement: Juegos de ejemplo por seed

El seed SHALL cargar _The Legend of Zelda: Ocarina of Time_, _Doom_, _Hollow Knight_, _The Witcher 3_, _Celeste_, _Tetris_ y _Chrono Trigger_, cada uno con al menos 4 preguntas válidas. Ejecutarlo más de una vez MUST NOT duplicar juegos ni preguntas.

#### Scenario: Seed en una base vacía

- **WHEN** se ejecuta el seed
- **THEN** el catálogo público muestra los 7 juegos de ejemplo

#### Scenario: Seed repetido

- **WHEN** se ejecuta el seed por segunda vez
- **THEN** siguen existiendo 7 juegos de ejemplo, con las mismas preguntas

### Requirement: Pantallas de administración de juegos

El frontend SHALL ofrecer a los administradores, dentro de `/admin`, el listado de juegos con acciones para editar y dar de baja, y un formulario de alta y edición con selección múltiple de géneros y plataformas, la URL de la imagen y la carga de preguntas. Cada pantalla MUST validar los datos antes de enviarlos, mostrar los errores del servidor y pedir confirmación antes de dar de baja un juego o borrar una pregunta. El alta y la edición MUST tener un enlace para volver al listado.

#### Scenario: Alta desde el formulario

- **WHEN** un administrador completa el formulario de alta con datos válidos y 3 preguntas
- **THEN** el juego se crea, se muestra un aviso de que se creó con éxito y vuelve al listado de administración, donde aparece

#### Scenario: Una nueva alta arranca vacía

- **WHEN** un administrador crea un juego y vuelve a entrar al formulario de alta
- **THEN** el formulario está vacío, con 3 preguntas sin completar

#### Scenario: Error de validación

- **WHEN** un administrador intenta guardar un juego sin plataformas
- **THEN** el formulario marca el error y no envía nada

#### Scenario: Duplicado informado por el servidor

- **WHEN** el servidor responde 409 al guardar un juego
- **THEN** el formulario muestra que ya existe un juego con ese nombre y año

#### Scenario: Baja con confirmación

- **WHEN** un administrador elige dar de baja un juego y confirma
- **THEN** el juego desaparece del listado de administración
