# Proposal

## Why

Todas las funcionalidades del MVP dependen de saber quién es el usuario y qué rol tiene. Sin cuenta no se puede responder el quiz ni calificar, y sin rol de administrador no hay ABM de juegos ni moderación. Este es el cambio 2 del brief (sección 6) y cubre la sección 2, Roles.

## What Changes

- **Registro** con usuario y contraseña, sin mail. Al registrarse, el usuario queda con la sesión iniciada.
- **Inicio y cierre de sesión.** La sesión es un JWT de 7 días en una cookie httpOnly. El cierre de sesión borra la cookie.
- **Usuario actual:** un endpoint devuelve quién tiene la sesión iniciada y con qué rol.
- **Roles `USER` y `ADMIN`.** Por defecto, toda ruta del backend exige sesión; las públicas se marcan de forma explícita. Las rutas de administración exigen el rol `ADMIN`, que se lee de la base en cada request.
- **Seed** con un administrador y un usuario común, con credenciales tomadas de variables de entorno. No hay forma de crear administradores desde la app.
- **Frontend:**
  - Páginas de registro e inicio de sesión.
  - Un encabezado con el usuario actual y el botón para salir.
  - Una página de administración vacía, protegida por rol, que el cambio 3 completa.
  - El `proxy.ts` de Next redirige según la sesión y el rol.
- **Cliente de la API generado** desde el Swagger del backend (quedó pendiente del cambio 1), con una verificación en la CI de que esté actualizado.
- La CI levanta PostgreSQL para los tests e2e del backend, que a partir de este cambio usan la base de tests.

## Capabilities

### New Capabilities

- `autenticacion`: registro, inicio y cierre de sesión, sesión en cookie y usuario actual.
- `autorizacion-por-rol`: los roles `USER` y `ADMIN`, la regla de que todo exige sesión salvo lo marcado como público, la restricción de rutas de administración y la creación del primer administrador por seed.

### Modified Capabilities

- `entorno-de-desarrollo`: la CI levanta una base de PostgreSQL para los tests y verifica que el cliente de la API generado esté al día con el backend.

## Impact

- **Base de datos:** primera migración de Prisma, con la tabla de usuarios y el enum de roles.
- **Backend:** módulos `prisma`, `users` y `auth`; guards globales de sesión y de rol; script de seed; y configuración validada al arrancar (`JWT_SECRET` y credenciales del seed).
- **Dependencias nuevas:** `cookie-parser` en el backend, para leer la cookie, y `jose` en el frontend, para verificar el JWT en el `proxy.ts`. Ninguna está en la lista de lo excluido a propósito.
- **Frontend:** rutas `/registro`, `/ingresar` y `/admin`, el `proxy.ts` y el cliente de la API en `src/api/`.
- **Variables de entorno nuevas:** `JWT_SECRET`, `SEED_ADMIN_USERNAME`, `SEED_ADMIN_PASSWORD`, `SEED_USER_USERNAME` y `SEED_USER_PASSWORD` en el backend; `JWT_SECRET` y `API_URL` en el frontend.
- **CI:** se agrega el servicio de PostgreSQL y el paso que verifica el cliente generado.
