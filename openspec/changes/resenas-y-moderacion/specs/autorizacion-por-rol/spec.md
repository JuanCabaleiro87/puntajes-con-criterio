# Spec Delta

## MODIFIED Requirements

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
