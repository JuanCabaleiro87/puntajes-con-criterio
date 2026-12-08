# Spec Delta

## MODIFIED Requirements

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

### Requirement: Protección de páginas en el frontend

El frontend SHALL redirigir a la pantalla de inicio de sesión a quien entra sin sesión a una página que la exige, y a la página inicial a quien entra sin rol `ADMIN` a una página de administración. Con la sesión iniciada, MUST redirigir a la página inicial a quien entra a las pantallas de registro o inicio de sesión. La página inicial y el detalle de un juego se ven sin sesión.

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
