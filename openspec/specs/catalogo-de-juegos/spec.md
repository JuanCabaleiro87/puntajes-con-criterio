# catalogo-de-juegos Specification

## Purpose

Muestra a cualquier visitante, con o sin cuenta, qué juegos hay cargados y los datos de cada uno, sin revelar nunca el banco de preguntas del quiz.

## Requirements

### Requirement: Listado público y paginado de juegos

El sistema SHALL listar sin exigir sesión los juegos que no fueron dados de baja, en el orden por promedio. El listado MUST paginarse con 10, 20, 50 o 100 juegos por página, con 20 por defecto, e informar el total de juegos. Cada juego del listado incluye su nombre, año, imagen, géneros, plataformas, puntaje promedio y cantidad de calificaciones publicadas.

#### Scenario: Primera página por defecto

- **WHEN** alguien sin sesión pide el listado sin indicar página ni tamaño
- **THEN** recibe hasta 20 juegos en el orden del listado, la página 1, el tamaño 20 y el total de juegos

#### Scenario: Tamaño de página elegido

- **WHEN** se pide la página 2 con 10 juegos por página y hay 25 juegos sin calificaciones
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

El sistema SHALL mostrar sin exigir sesión el detalle de un juego que no fue dado de baja: nombre, año, descripción, imagen, géneros, plataformas, puntaje promedio y cantidad de calificaciones publicadas. Un juego inexistente o dado de baja MUST responder 404.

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

### Requirement: Orden del listado por promedio

El listado SHALL ordenar los juegos por su puntaje promedio exacto, de mayor a menor. A igual promedio, se ordenan por nombre sin distinguir mayúsculas. Los juegos sin calificaciones publicadas MUST ir al final, también por nombre.

#### Scenario: Orden por promedio

- **WHEN** hay un juego "Zelda" con promedio 90, un juego "Asteroids" con promedio 70 y un juego "Braid" sin calificaciones
- **THEN** el listado los devuelve en el orden "Zelda", "Asteroids", "Braid"

#### Scenario: Empate de promedio

- **WHEN** dos juegos tienen el mismo promedio exacto
- **THEN** aparecen en orden por nombre

#### Scenario: Promedio exacto, no redondeado

- **WHEN** un juego tiene promedio 80,4 y otro 80,6
- **THEN** el de 80,6 aparece antes, aunque los dos se muestren como 80 y 81

### Requirement: Cómo se muestra el puntaje promedio

La interfaz SHALL mostrar el promedio de un juego redondeado al entero más cercano, junto con la cantidad de calificaciones publicadas, en el listado y en el detalle. Se muestra con cualquier cantidad de calificaciones, aunque sean menos de 5.

#### Scenario: Varias calificaciones

- **WHEN** un juego tiene 3 calificaciones publicadas con promedio 72,33
- **THEN** la interfaz muestra 72 y "3 calificaciones"

#### Scenario: Una sola calificación

- **WHEN** un juego tiene 1 calificación publicada de 64
- **THEN** la interfaz muestra 64 y "1 calificación"
