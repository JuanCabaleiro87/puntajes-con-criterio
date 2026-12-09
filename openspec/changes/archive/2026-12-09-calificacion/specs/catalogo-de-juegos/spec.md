# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
