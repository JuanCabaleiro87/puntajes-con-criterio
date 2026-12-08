# Tasks

## 1. Base de datos y reloj

- [x] 1.1 Agregar al schema los modelos `Genre`, `Platform`, `Game` (con `normalizedName` y `deletedAt`) y `Question` (con `options` y `correctOption`), y crear la migración `juegos`. Agregarle a mano el índice único parcial sobre `(normalizedName, year) WHERE deletedAt IS NULL`, salvo que Prisma 7 lo exprese en el schema. Verificar que se aplica en `puntajes` y `puntajes_test` y que `prisma migrate diff` no muestra diferencias.
- [x] 1.2 TDD: tests unitarios de `isValidReleaseYear` (1969 y el año siguiente no valen; 1970, el año actual y los intermedios sí; los no enteros no valen) en rojo, y la función pura en verde.
- [x] 1.3 Crear el `ClockModule` global con `Clock` y `SystemClock`, y sumar al helper de vaciado de la base las tablas nuevas. Verificar que los e2e existentes siguen en verde.

## 2. Géneros, plataformas y alta de juegos (backend)

- [x] 2.1 TDD: tests e2e de `GET /api/admin/genres` y `GET /api/admin/platforms`: 200 ordenados para admin, 403 para `USER` y 401 sin sesión. En rojo, y el módulo `games` con los dos endpoints en verde. Los datos se cargan desde el test.
- [x] 2.2 TDD: tests e2e del alta (201 con 3 preguntas válidas, y 403 para `USER`) en rojo, y `POST /api/admin/games` con sus DTOs en verde.
- [x] 2.3 TDD: tests e2e de validación del alta en rojo, y las validaciones en verde. Casos:
  - Nombre vacío o de más de 100 caracteres.
  - Año no entero, anterior a 1970 o posterior al año del reloj sobreescrito.
  - Descripción de 301 caracteres.
  - URL con esquema `javascript:`.
  - Sin géneros o sin plataformas, ids repetidos o inexistentes.
  - Menos de 3 preguntas.
  - Una pregunta con 3 opciones, con opciones repetidas sin distinguir mayúsculas, o sin `correctOption` válida.
  - En cada caso, verificar que no se creó nada.
- [x] 2.4 TDD: tests e2e de unicidad en rojo, y la traducción de `P2002` a 409 en verde. Casos: "DOOM" de 1993 contra "Doom" de 1993 da 409; un remake con otro año se crea; un nombre de un juego dado de baja se puede reusar (marcando `deletedAt` desde el test).

## 3. Catálogo público (backend)

- [x] 3.1 TDD: tests e2e del listado en rojo, y `GET /api/games` (`@Public()`) en verde. Casos:
  - Sin sesión, la respuesta es 200.
  - Por defecto, página 1 y tamaño 20.
  - Página 2 con tamaño 10 sobre 25 juegos.
  - El orden por nombre no distingue mayúsculas.
  - `pageSize=15` y `page=0` dan 400.
  - Una página fuera de rango da la lista vacía con el total real.
  - Los dados de baja no aparecen.
  - `averageScore` es `null`.
- [x] 3.2 TDD: tests e2e del detalle en rojo, y `GET /api/games/:id` (`@Public()`) en verde. Casos:
  - Sin sesión, 200 con todos los datos públicos.
  - Inexistente, dado de baja o con un id que no es uuid: 404.
  - Ni el detalle ni el listado contienen `questions`, `options` ni `correctOption`.

## 4. Edición, baja y banco de preguntas (backend)

- [x] 4.1 TDD: tests e2e de la edición en rojo, y `PUT /api/admin/games/:id` en verde. Casos:
  - 200, y el detalle público refleja el cambio.
  - Las mismas validaciones del alta.
  - 409 si choca con otro juego.
  - 404 si el juego no existe o fue dado de baja.
  - 403 para `USER`.
- [x] 4.2 TDD: tests e2e de la baja en rojo, y `DELETE /api/admin/games/:id` en verde. Casos:
  - 204, el juego sigue en la base con `deletedAt` y desaparece del catálogo.
  - Una segunda baja da 404.
  - 403 para `USER`.
- [x] 4.3 TDD: tests e2e de ver, agregar y editar preguntas en rojo, y los endpoints `GET`, `POST` y `PUT` de `/api/admin/games/:id/questions` en verde. Casos:
  - Ver devuelve las preguntas con la correcta.
  - Agregar da 201; editar cambia la correcta.
  - Las validaciones de una pregunta.
  - 404 si el juego está dado de baja o si la pregunta es de otro juego.
  - 403 para `USER`.
- [x] 4.4 TDD: tests e2e del borrado de preguntas en rojo, y `DELETE /api/admin/games/:id/questions/:questionId` en verde, con la transacción que bloquea el juego. Casos:
  - Con 4 preguntas, 204 y quedan 3.
  - Con 3 preguntas, 409 y siguen 3.
  - Borrados simultáneos de las 4 preguntas de un juego: solo uno se concreta y quedan 3. Va directo contra el servicio y con el pool de conexiones ya abierto, porque por HTTP los requests no llegaban a superponerse. Se comprobó que sin el `FOR UPDATE` el test falla.
- [x] 4.5 Documentar en Swagger las respuestas de error de los endpoints nuevos y correr `pnpm api:generate`. Verificar que el test e2e del OpenAPI pasa y que los archivos generados quedan commiteados.

## 5. Seed del catálogo

- [x] 5.1 Escribir en `backend/src/seed/data/` los géneros, las plataformas y los 7 juegos de ejemplo, cada uno con al menos 4 preguntas e imagen. Verificar a mano que las URLs de las imágenes cargan.
- [x] 5.2 TDD: tests e2e de `seedCatalog` en rojo, y la implementación en verde, llamada desde el entry point del seed. Casos:
  - Crea todos los géneros, todas las plataformas (incluidas Otro y Otra) y los 7 juegos con sus preguntas.
  - Un segundo seed no duplica nada.
  - No pisa las preguntas de un juego de ejemplo editado.
  - Verificar además con `pnpm --filter backend db:seed` dos veces seguidas.

## 6. Catálogo público (frontend)

- [x] 6.1 Agregar los componentes de shadcn `checkbox`, `radio-group`, `textarea`, `select`, `alert-dialog` y `badge`. Verificar con `pnpm --filter frontend typecheck` y `lint`.
- [x] 6.2 TDD: tests del componente del catálogo con MSW en rojo, y la página inicial con el componente en verde. Casos:
  - Muestra imagen, nombre, año y "Sin calificaciones todavía".
  - Cambiar de página y elegir 50 por página actualiza la URL y vuelve a la página 1.
  - Muestra un mensaje si el catálogo está vacío.
  - Muestra el reemplazo si la imagen no carga.
- [x] 6.3 TDD: tests del detalle en rojo, y `/juegos/[id]` en verde. Casos: muestra descripción, géneros y plataformas, y "no encontrado" ante un 404.
- [x] 6.4 Verificar que `/` y `/juegos/[id]` se ven sin sesión y que `proxy.ts` no las intercepta (con un test de `resolveRedirect` si cambia).

## 7. Administración de juegos (frontend)

- [x] 7.1 TDD: tests de los esquemas zod de juego y pregunta en rojo, y `src/lib/games/` en verde. Casos: los mismos límites que el backend, el año máximo según la fecha actual, y opciones repetidas sin distinguir mayúsculas.
- [x] 7.2 TDD: tests del formulario de alta en rojo, y `/admin/juegos/nuevo` en verde. Casos:
  - Arranca con 3 preguntas.
  - Marca el error si no hay plataformas y no envía nada.
  - Con datos válidos, envía y vuelve a `/admin/juegos`.
  - Ante un 409, muestra el mensaje de duplicado.
- [x] 7.3 TDD: tests del listado de administración en rojo, y `/admin/juegos` en verde, con el enlace desde `/admin`. Casos: muestra los juegos con editar y dar de baja, y la baja pide confirmación y saca el juego del listado.
- [x] 7.4 TDD: tests de la edición en rojo, y `/admin/juegos/[id]` en verde. Casos: carga los datos actuales, guarda los cambios y muestra el error del servidor.
- [x] 7.5 TDD: tests del banco de preguntas en rojo, y la sección en la página de edición en verde. Casos:
  - Lista las preguntas con la correcta.
  - Agregar y editar una pregunta.
  - Borrar pide confirmación.
  - Un 409 al borrar muestra que el juego necesita al menos 3 preguntas.

## 8. Ajustes de la prueba manual

- [x] 8.1 Agregar un proveedor de avisos (toasts) con el `Toast` de base-ui, sin dependencias nuevas, en el layout y en `renderWithProviders`. Verificar con `typecheck` y `lint`.
- [x] 8.2 TDD: tests del alta en rojo, y el arreglo en verde. Casos: al crear, se muestra el aviso de éxito; después, el formulario queda vacío con 3 preguntas. Next 16 conserva el estado de las rutas visitadas, así que sin vaciarlo el formulario mostraba el juego anterior.
- [x] 8.3 Agregar a la página de alta el enlace para volver al listado de juegos, compartido con la edición. Verificar con `next build`.

## 9. Documentación y cierre

- [x] 9.1 Actualizar el brief: sacar de "Pendientes" los listados de géneros y plataformas y la opción Otro/Otra, dejarlos decididos en RN-02, y anotar el orden por promedio para el cambio 5. Actualizar README y CLAUDE.md si cambió algún comando o convención.
- [ ] 9.2 Verificación integral: `pnpm format:check`, `lint`, `typecheck`, `test` y `next build` en verde. Después, una prueba manual en el navegador con el seed:
  - Catálogo sin sesión.
  - Alta, edición y baja como admin.
  - ABM de preguntas.
  - El 403 de la API para un usuario común.

## Workflow follow-up

- Archivar el cambio con sus specs sincronizadas.
- Abrir el PR a `main` con `Closes #3`, esperar la CI en verde y mergear sin squash.
