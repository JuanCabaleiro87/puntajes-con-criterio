# catalogo-de-juegos Specification

## Purpose

Muestra a cualquier visitante, con o sin cuenta, qué juegos hay cargados y los datos de cada uno, sin revelar nunca el banco de preguntas del quiz.

## Requirements

### Requirement: Listado público y paginado de juegos

El sistema SHALL listar sin exigir sesión los juegos que no fueron dados de baja, ordenados por nombre sin distinguir mayúsculas. El listado MUST paginarse con 10, 20, 50 o 100 juegos por página, con 20 por defecto, e informar el total de juegos. Cada juego del listado incluye su nombre, año, imagen, géneros, plataformas y puntaje promedio.

#### Scenario: Primera página por defecto

- **WHEN** alguien sin sesión pide el listado sin indicar página ni tamaño
- **THEN** recibe hasta 20 juegos ordenados por nombre, la página 1, el tamaño 20 y el total de juegos

#### Scenario: Tamaño de página elegido

- **WHEN** se pide la página 2 con 10 juegos por página y hay 25 juegos
- **THEN** recibe los juegos 11 a 20 en orden por nombre, con el total 25

#### Scenario: Tamaño de página no permitido

- **WHEN** se pide el listado con 15 juegos por página
- **THEN** la respuesta es 400

#### Scenario: Página fuera de rango

- **WHEN** se pide una página posterior a la última
- **THEN** la respuesta es 200 con la lista vacía y el total real

#### Scenario: Juego dado de baja

- **WHEN** un administrador da de baja un juego
- **THEN** ese juego deja de aparecer en el listado y no cuenta en el total

### Requirement: Detalle público de un juego

El sistema SHALL mostrar sin exigir sesión el detalle de un juego que no fue dado de baja: nombre, año, descripción, imagen, géneros, plataformas y puntaje promedio. Un juego inexistente o dado de baja MUST responder 404.

#### Scenario: Juego existente

- **WHEN** alguien sin sesión pide el detalle de un juego activo
- **THEN** recibe todos sus datos públicos

#### Scenario: Juego inexistente o dado de baja

- **WHEN** se pide el detalle de un juego que no existe o que fue dado de baja
- **THEN** la respuesta es 404

### Requirement: Puntaje promedio sin calificaciones

El puntaje promedio de un juego SHALL informarse como ausente mientras el juego no tenga calificaciones publicadas, y la interfaz MUST mostrarlo como "Sin calificaciones todavía".

#### Scenario: Juego recién cargado

- **WHEN** se lista o se consulta un juego sin calificaciones publicadas
- **THEN** su puntaje promedio viene vacío y la interfaz muestra "Sin calificaciones todavía"

### Requirement: Las preguntas nunca son públicas

Ninguna respuesta del listado ni del detalle públicos MUST incluir las preguntas de un juego, sus opciones ni cuál es la correcta.

#### Scenario: Detalle sin preguntas

- **WHEN** se pide el detalle público de un juego que tiene preguntas
- **THEN** la respuesta no contiene ninguna pregunta, opción ni respuesta correcta

### Requirement: Página inicial con el catálogo

La página inicial del frontend SHALL mostrar el listado de juegos con su imagen, nombre, año y puntaje promedio, y controles para cambiar de página y elegir 10, 20, 50 o 100 juegos por página. La página y el tamaño MUST reflejarse en la URL, para que recargar o compartir el enlace muestre la misma página.

#### Scenario: Cambio de tamaño de página

- **WHEN** un visitante elige 50 juegos por página
- **THEN** el listado muestra hasta 50 juegos, vuelve a la página 1 y la URL refleja el tamaño elegido

#### Scenario: Catálogo vacío

- **WHEN** no hay juegos cargados
- **THEN** la página inicial muestra un mensaje que lo indica en lugar del listado

### Requirement: Página de detalle de un juego

El frontend SHALL tener una página por juego, a la que se llega desde el listado, con todos sus datos públicos. Un juego inexistente o dado de baja MUST mostrar una página de "no encontrado".

#### Scenario: Navegar al detalle

- **WHEN** un visitante elige un juego del listado
- **THEN** ve la página de ese juego con su descripción, géneros y plataformas

#### Scenario: Juego que no existe

- **WHEN** alguien abre la página de un juego inexistente
- **THEN** ve la página de "no encontrado"
