# Design

## Context

Después del cambio 2, el backend tiene auth con tres guards globales: throttler, sesión y rol. Una ruta pública se marca con `@Public()` y una de administración con `@Roles(Role.ADMIN)`. Prisma solo tiene el modelo `User`, y el seed crea las dos cuentas.

En el frontend:

- La página inicial es una portada estática y `/admin` es un placeholder.
- El cliente de la API se genera desde el OpenAPI del backend.
- Los formularios usan React Hook Form con zod, y los datos del servidor van por TanStack Query.
- `proxy.ts` ya protege `/admin/:path*`.

Las decisiones de alcance están tomadas con el usuario (ver proposal.md).

## Goals / Non-Goals

**Goals:**

- Que el cambio 4 pueda sortear preguntas y validar respuestas sin tocar el modelo: cada pregunta tiene sus opciones en un orden fijo y el índice de la correcta.
- Que el cambio 5 pueda sumar el promedio y el orden por promedio sin cambiar la forma de las respuestas: `averageScore` ya existe, siempre `null` por ahora.

**Non-Goals:**

- Búsqueda, filtros y aviso de nombres parecidos al cargar un juego.
- Restaurar un juego dado de baja (no hay pantalla para eso).
- Subida de imágenes, y optimización de imágenes con `next/image`.
- Resolver qué pasa con un quiz en curso si cambia una pregunta (cambio 4).
- Tests de Playwright: siguen reservados para el flujo del quiz.

## Decisions

### Modelo de datos

**`Genre` y `Platform`.** Dos tablas con `id` (entero autoincremental) y `name` único. No se unifican en una tabla de "etiquetas" con un tipo: son listados distintos con su propio ABM en la fase 2.

**`Game`** tiene estas columnas:

- `id`: uuid.
- `name`: hasta 100 caracteres, tal como se cargó.
- `normalizedName`: el nombre sin espacios en los extremos y en minúsculas.
- `year`: entero.
- `description`: hasta 300 caracteres.
- `imageUrl`: hasta 2048 caracteres.
- `deletedAt`: nulo mientras el juego está activo.
- `createdAt` y `updatedAt`.

Las relaciones con géneros y plataformas son muchos a muchos implícitas de Prisma.

`normalizedName` sigue el mismo criterio que `username` en el cambio 2 (normalizar al guardar). Además sirve para ordenar sin depender de la collation de la base: la imagen alpine de PostgreSQL ordena como `C`, así que "doom" quedaría después de "Zelda".

**Unicidad.** Un índice único **parcial** sobre `(normalizedName, year) WHERE deletedAt IS NULL`, para que un juego dado de baja no bloquee su nombre. Si el schema de Prisma 7 no lo puede expresar, se escribe a mano en el SQL de la migración (ver Riesgos). La violación llega como `P2002` y se traduce a 409. Se descarta verificar antes de insertar: dos requests simultáneos podrían pasar los dos.

**`Question`.** Tiene estas columnas:

- `id`: uuid.
- `gameId`.
- `text`: hasta 300 caracteres.
- `options`: `text[]` con exactamente 4 elementos.
- `correctOption`: entero de 0 a 3.
- `createdAt`.

Guardar el índice de la correcta hace que "exactamente una correcta" se cumpla por la forma del dato, sin chequeos aparte. Se descarta una tabla `Option` con una marca `isCorrect`: obliga a validar que haya justo una marcada y suma un join sin beneficio. Las preguntas se borran físicamente: todavía nadie las referencia. El cambio 4 decidirá si necesitan algo más.

### Reloj inyectado

Un provider global `Clock` (clase abstracta con `now(): Date`) en un `ClockModule`, implementado con `SystemClock`. En los tests e2e se sobreescribe con `overrideProvider`.

La regla del año vive en una función pura, `isValidReleaseYear(year, now)`, que acepta enteros entre `MIN_RELEASE_YEAR = 1970` y el año de `now`.

El DTO solo valida que el año sea un entero y al menos 1970. El tope lo chequea el servicio con el reloj y responde 400, con la misma forma de error que class-validator. Se descarta un validador de class-validator con inyección de dependencias (`useContainer`): agrega maquinaria global para un único caso.

### API

| Método y ruta                                        | Acceso  | Qué hace                                                 |
| ---------------------------------------------------- | ------- | -------------------------------------------------------- |
| `GET /api/games?page&pageSize`                       | público | Listado paginado: `{ items, total, page, pageSize }`     |
| `GET /api/games/:id`                                 | público | Detalle                                                  |
| `GET /api/admin/genres` · `GET /api/admin/platforms` | admin   | Listados fijos, ordenados por nombre                     |
| `POST /api/admin/games`                              | admin   | Alta con sus preguntas (201)                             |
| `PUT /api/admin/games/:id`                           | admin   | Edición de los datos, sin las preguntas                  |
| `DELETE /api/admin/games/:id`                        | admin   | Baja lógica (204)                                        |
| `GET /api/admin/games/:id/questions`                 | admin   | Preguntas con la correcta                                |
| `POST /api/admin/games/:id/questions`                | admin   | Agregar una pregunta (201)                               |
| `PUT /api/admin/games/:id/questions/:questionId`     | admin   | Editar una pregunta                                      |
| `DELETE /api/admin/games/:id/questions/:questionId`  | admin   | Borrar una pregunta (204, o 409 si quedarían menos de 3) |

Detalles de la API:

- La administración no tiene un listado propio: usa el público, que muestra los mismos juegos activos.
- `PUT` en vez de `PATCH`, porque el formulario siempre manda todos los datos.
- Un id que no es un uuid responde 404, igual que uno inexistente: para quien pregunta, ese juego no existe.
- El controller público y el de admin van en un módulo `games`, con un servicio para los juegos y otro para las preguntas.
- Los DTOs de respuesta públicos se arman con una función que elige campo por campo qué sale. Así es imposible que un `include` de más filtre las preguntas, y lo cubre un test e2e.

**Validación con class-validator:**

- Los strings llevan `@Transform(trim)`.
- Géneros y plataformas son arrays de ids con `ArrayMinSize(1)` y `ArrayUnique`. El servicio verifica que existan todos y, si falta alguno, responde 400.
- Las opciones usan `ArrayMinSize(4)`, `ArrayMaxSize(4)`, `Length(1, 150)` en cada una y `ArrayUnique` comparando en minúsculas y sin espacios en los extremos.
- `correctOption` es `@IsInt() @Min(0) @Max(3)`.
- La paginación usa `@Type(() => Number)`: `page` es un entero mayor o igual a 1 y `pageSize` usa `@IsIn([10, 20, 50, 100])`.

**Mínimo de 3 preguntas al borrar.** Una transacción interactiva bloquea la fila del juego (`SELECT ... FOR UPDATE`), cuenta sus preguntas y recién después borra. Así dos borrados simultáneos sobre un juego con 4 preguntas no lo dejan con 2.

### Géneros y plataformas del seed

Géneros: los de la spec `administracion-de-juegos`.

Plataformas, cada una una opción propia:

- PC, Móvil (iOS y Android) y Arcade.
- Atari 2600.
- NES, SNES, Nintendo 64, GameCube, Wii, Wii U, Nintendo Switch y Nintendo Switch 2.
- Game Boy, Game Boy Advance, Nintendo DS y Nintendo 3DS.
- PlayStation, PlayStation 2, PlayStation 3, PlayStation 4, PlayStation 5, PSP y PS Vita.
- Xbox, Xbox 360, Xbox One y Xbox Series X|S.
- Master System, Mega Drive, Saturn y Dreamcast.
- Otra.

**Cómo es el seed:**

- Se hace `upsert` por nombre.
- Los datos viven en `backend/src/seed/data/`.
- Los juegos de ejemplo se buscan por `(normalizedName, year)` entre los activos. Si no existen, se crean con sus preguntas. Si existen, no se tocan: un seed repetido no duplica nada ni pisa lo que haya editado un admin.

La lógica va en una función `seedCatalog(prisma)` con un test e2e, igual que `seedUsers`.

### Frontend

**Páginas:**

- `/`: el catálogo.
- `/juegos/[id]`: el detalle.
- `/admin`: deja de ser placeholder y enlaza a `/admin/juegos`.
- `/admin/juegos`: el listado de administración, con editar y dar de baja.
- `/admin/juegos/nuevo`: el alta, con las preguntas en el mismo formulario.
- `/admin/juegos/[id]`: los datos del juego más la sección del banco de preguntas.

**Componentes cliente con TanStack Query, como en el cambio 2.** La página solo monta el componente. Se testean con RTL y MSW.

El catálogo lee `pagina` y `porPagina` con `useSearchParams` (dentro de `Suspense`, por `cacheComponents`) y los cambia con `router.push`.

Se descarta renderizar el detalle en el servidor para devolver un 404 HTTP real. Mezclaría dos formas de pedir datos y complica los tests. El "no encontrado" se muestra en el cliente, y se puede revisar cuando importe el SEO.

**Componentes de shadcn nuevos:**

- `checkbox`: grillas de géneros y plataformas. Son 32 plataformas, más legible que un select múltiple, y shadcn no tiene uno.
- `radio-group`: la opción correcta de cada pregunta.
- `textarea`.
- `select`: tamaño de página.
- `alert-dialog`: confirmar bajas y borrados.
- `badge`: géneros y plataformas en el detalle.

Las preguntas del alta van con `useFieldArray` y arrancan con 3 vacías.

**Esquemas zod en `src/lib/games/`.** Repiten los límites del backend como constantes, igual que `credentials.ts`. El año máximo se calcula con `new Date()` al validar.

**Imágenes.**

- Se muestran con `<img>`, con el comentario que desactiva `@next/next/no-img-element` y el motivo: las URLs pueden venir de cualquier dominio.
- Tienen `alt` con el nombre del juego.
- Si la imagen no carga, se muestra un reemplazo con el nombre del juego.

## Risks / Trade-offs

- [Prisma no expresa el índice parcial en el schema y una migración futura propone borrarlo] → Escribirlo a mano en el SQL de la migración. Después de crearlo, verificar con `prisma migrate diff` que el schema y la base no quedan con diferencias. Si Prisma 7 soporta índices parciales, se declaran en el schema.
- [Las URLs de imagen del seed pueden dejar de funcionar] → El reemplazo con el nombre cubre la imagen rota. El admin la puede corregir desde la edición.
- [El detalle renderizado en el cliente devuelve HTTP 200 aunque el juego no exista] → Aceptado para el MVP: no hay requisito de SEO.
- [Editar una pregunta mientras alguien tiene un quiz en curso] → Se decide en el cambio 4. Este cambio no agrega nada que lo impida.
- [Hasta el cambio 5, el orden por nombre no es el que se quiere a largo plazo] → `averageScore` ya está en el contrato. El cambio 5 solo cambia el orden.

## Migration Plan

Una migración nueva de Prisma con las tablas y el índice parcial. Se aplica con `prisma migrate deploy` y después se corre `db:seed`. No toca la tabla `users`.
