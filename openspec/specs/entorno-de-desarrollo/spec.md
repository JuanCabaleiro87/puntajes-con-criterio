# entorno-de-desarrollo Specification

## Purpose

Define lo que un desarrollador o la integración continua pueden esperar del repositorio: levantar el entorno local, verificar la calidad del código desde la raíz y tener cada commit y cada push revisados automáticamente.

## Requirements

### Requirement: Instalación única desde la raíz

El repositorio SHALL instalar las dependencias de todos sus paquetes con un único comando de instalación ejecutado en la raíz, usando un lockfile versionado.

#### Scenario: Instalación en un clon limpio

- **WHEN** un desarrollador clona el repo y ejecuta `pnpm install` en la raíz
- **THEN** quedan instaladas las dependencias del backend y del frontend sin pasos manuales adicionales

#### Scenario: Lockfile desactualizado en CI

- **WHEN** la CI instala con el lockfile congelado y `package.json` no coincide con el lockfile
- **THEN** la instalación falla y la CI se marca como fallida

### Requirement: Base de datos local con base separada para tests

El repositorio SHALL proveer un entorno de PostgreSQL que se levanta con un solo comando y que expone dos bases distintas: una para desarrollo y otra para tests.

#### Scenario: Levantar la base de datos

- **WHEN** un desarrollador copia `.env.example` a `.env` y ejecuta `docker compose up -d`
- **THEN** PostgreSQL queda disponible con la base de desarrollo y la base de tests creadas

#### Scenario: Aislamiento de los tests

- **WHEN** se ejecutan los tests que usan base de datos
- **THEN** se conectan a la base de tests y nunca a la de desarrollo

### Requirement: Variables de entorno documentadas

Toda variable de entorno que el proyecto lea SHALL figurar en un archivo `.env.example` versionado, con un valor de ejemplo válido para desarrollo local. Los archivos `.env` reales MUST NOT versionarse.

#### Scenario: Variable nueva sin documentar

- **WHEN** un cambio agrega una variable de entorno
- **THEN** el mismo cambio la agrega al `.env.example` correspondiente

#### Scenario: Archivo .env ignorado

- **WHEN** un desarrollador crea un `.env` y ejecuta `git status`
- **THEN** el archivo no aparece como cambio a versionar

### Requirement: Verificación de calidad desde la raíz

El repositorio SHALL exponer en la raíz comandos que ejecuten, sobre todos los paquetes, el chequeo de formato, el lint, el chequeo de tipos y los tests. Cada comando MUST terminar con error si algún paquete falla.

#### Scenario: Todo en orden

- **WHEN** un desarrollador ejecuta `pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm format:check` sobre el repo sin errores
- **THEN** cada comando termina con código de salida 0

#### Scenario: Falla en un paquete

- **WHEN** un paquete tiene un error de lint, de tipos o un test fallido
- **THEN** el comando de la raíz correspondiente termina con código de salida distinto de 0 e indica el paquete que falló

### Requirement: Revisión de cada commit

Cada commit SHALL pasar, antes de crearse, por la revisión de GGA según las reglas versionadas del proyecto y por el formateo y lint de los archivos staged. Si alguna de las dos revisiones falla, el commit MUST NOT crearse.

#### Scenario: Commit que respeta las reglas

- **WHEN** un desarrollador commitea archivos que cumplen las reglas de GGA y el lint
- **THEN** el commit se crea con los archivos ya formateados

#### Scenario: Commit que viola una regla

- **WHEN** GGA responde `STATUS: FAILED` para los archivos staged
- **THEN** el commit no se crea y se muestra qué regla se violó y en qué archivo

#### Scenario: GGA no instalado

- **WHEN** un desarrollador intenta commitear sin tener GGA instalado
- **THEN** el commit no se crea y se indica cómo instalar GGA o cómo omitir la revisión de forma explícita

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

### Requirement: Servicios mínimos verificables

El backend SHALL exponer un endpoint de salud y la documentación de su API. El frontend SHALL servir una página inicial. Ambos MUST tener tests automatizados que lo verifiquen.

#### Scenario: Salud del backend

- **WHEN** se hace `GET /api/health`
- **THEN** responde 200 con `{ "status": "ok" }` e incluye los encabezados de seguridad HTTP

#### Scenario: Documentación de la API

- **WHEN** se abre `/api/docs` en el backend
- **THEN** se muestra la documentación de la API generada a partir del código

#### Scenario: Página inicial

- **WHEN** se abre la raíz del frontend
- **THEN** se muestra el nombre del proyecto

### Requirement: Cliente de la API generado y al día

El frontend SHALL consumir la API del backend a través de tipos generados a partir de su documentación OpenAPI, versionados en el repo. Un comando MUST regenerarlos, y la CI MUST fallar si no coinciden con la API actual del backend.

#### Scenario: Regenerar el cliente

- **WHEN** un desarrollador cambia un endpoint del backend y ejecuta el comando de generación
- **THEN** se actualizan el documento OpenAPI y los tipos del frontend

#### Scenario: Cliente desactualizado

- **WHEN** se pushea un cambio en la API del backend sin regenerar el cliente
- **THEN** la CI falla e indica que hay que regenerarlo
