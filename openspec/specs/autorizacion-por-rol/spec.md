# autorizacion-por-rol Specification

## Purpose

Define qué puede hacer cada rol: qué rutas exigen sesión, cuáles exigen ser administrador, y cómo se crea el primer administrador sin una pantalla para hacerlo.

## Requirements

### Requirement: Todo exige sesión salvo lo público

Toda ruta del backend SHALL exigir sesión, salvo las marcadas explícitamente como públicas: salud, documentación de la API, registro, inicio de sesión, y el listado y el detalle de juegos. Una ruta nueva MUST quedar protegida si no se la marca.

#### Scenario: Sin sesión

- **WHEN** un request sin sesión llega a una ruta que no es pública
- **THEN** la respuesta es 401

#### Scenario: Ruta pública

- **WHEN** un request sin sesión llega a `GET /api/health`
- **THEN** la respuesta es 200

#### Scenario: Catálogo sin sesión

- **WHEN** un request sin sesión pide el listado o el detalle de un juego
- **THEN** la respuesta es 200

### Requirement: Rutas de administración

Las rutas de administración SHALL exigir el rol `ADMIN`, leído de la base en cada request y no del token.

#### Scenario: Usuario común

- **WHEN** un usuario con rol `USER` llega a una ruta de administración
- **THEN** la respuesta es 403

#### Scenario: Administrador

- **WHEN** un usuario con rol `ADMIN` llega a una ruta de administración
- **THEN** el request se procesa normalmente

#### Scenario: Rol quitado durante la sesión

- **WHEN** a un administrador se le cambia el rol a `USER` en la base mientras su sesión sigue vigente
- **THEN** su siguiente request a una ruta de administración recibe 403

### Requirement: Primer administrador por seed

El seed SHALL crear dos administradores y un usuario común con las credenciales de las variables de entorno, y MUST poder ejecutarse más de una vez sin duplicarlos. Hay dos administradores para que uno pueda revisar lo que el otro no puede decidir sobre sí mismo. La aplicación MUST NOT ofrecer ninguna forma de crear administradores.

#### Scenario: Seed en una base vacía

- **WHEN** se ejecuta el seed con las variables de entorno definidas
- **THEN** existen los dos administradores y el usuario común, y los tres pueden iniciar sesión

#### Scenario: Seed repetido

- **WHEN** se ejecuta el seed por segunda vez
- **THEN** no se duplican las cuentas ni falla

#### Scenario: Variables faltantes

- **WHEN** se ejecuta el seed sin las credenciales en el entorno
- **THEN** termina con error indicando qué variable falta y no crea ninguna cuenta

### Requirement: Protección de páginas en el frontend

El frontend SHALL redirigir:

- A la pantalla de inicio de sesión, a quien entra sin sesión a una página que la exige: la administración y el quiz de un juego.
- A la página inicial, a quien entra sin rol `ADMIN` a una página de administración.
- A la página inicial, a quien entra con la sesión iniciada a las pantallas de registro o inicio de sesión.

La página inicial y el detalle de un juego se ven sin sesión.

#### Scenario: Página de administración sin sesión

- **WHEN** alguien sin sesión abre `/admin`
- **THEN** se lo redirige a `/ingresar` y, al iniciar sesión, vuelve a `/admin`

#### Scenario: Página de administración con rol USER

- **WHEN** un usuario con rol `USER` abre `/admin`
- **THEN** se lo redirige a la página inicial

#### Scenario: Ingresar con la sesión ya iniciada

- **WHEN** alguien con sesión abre `/ingresar` o `/registro`
- **THEN** se lo redirige a la página inicial

#### Scenario: Catálogo sin sesión

- **WHEN** alguien sin sesión abre la página inicial o el detalle de un juego
- **THEN** ve la página sin ser redirigido

#### Scenario: Quiz sin sesión

- **WHEN** alguien sin sesión abre la página del quiz de un juego
- **THEN** se lo redirige a `/ingresar` y, al iniciar sesión, vuelve a la página del quiz

#### Scenario: Quiz con rol USER

- **WHEN** un usuario con rol `USER` abre la página del quiz de un juego
- **THEN** ve la página sin ser redirigido
