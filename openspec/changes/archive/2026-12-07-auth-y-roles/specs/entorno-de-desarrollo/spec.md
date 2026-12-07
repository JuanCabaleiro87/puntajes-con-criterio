# Spec Delta

## MODIFIED Requirements

### Requirement: Integración continua en cada push

La CI SHALL ejecutar la instalación, el chequeo de formato, el lint, el chequeo de tipos y los tests en cada push y en cada pull request. Los tests que usan base de datos MUST correr contra una base de PostgreSQL propia de la CI, con las migraciones aplicadas.

#### Scenario: Push con errores

- **WHEN** se pushea un commit que rompe el lint, los tipos, el formato o un test
- **THEN** el workflow de CI falla y GitHub muestra el check en rojo

#### Scenario: Push correcto

- **WHEN** se pushea un commit que pasa todas las verificaciones
- **THEN** el workflow de CI termina en verde

#### Scenario: Tests con base de datos en CI

- **WHEN** la CI corre los tests e2e del backend
- **THEN** usan una base de PostgreSQL levantada por el workflow, con las migraciones de Prisma aplicadas

## ADDED Requirements

### Requirement: Cliente de la API generado y al día

El frontend SHALL consumir la API del backend a través de tipos generados a partir de su documentación OpenAPI, versionados en el repo. Un comando MUST regenerarlos, y la CI MUST fallar si no coinciden con la API actual del backend.

#### Scenario: Regenerar el cliente

- **WHEN** un desarrollador cambia un endpoint del backend y ejecuta el comando de generación
- **THEN** se actualizan el documento OpenAPI y los tipos del frontend

#### Scenario: Cliente desactualizado

- **WHEN** se pushea un cambio en la API del backend sin regenerar el cliente
- **THEN** la CI falla e indica que hay que regenerarlo
