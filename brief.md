# Brief del proyecto: Puntajes con criterio

> Documento base para arrancar el proyecto con Claude Code. Resume lo decidido hasta ahora.
> Cualquier cosa marcada como **Supuesto** o listada en "Pendientes" hay que confirmarla antes de implementarla.

## 1. Resumen

Aplicación web para calificar videojuegos con un puntaje de 1 a 100. Para poder calificar un juego, el usuario primero tiene que demostrar que lo jugó, respondiendo correctamente 3 preguntas sorteadas sobre ese juego. Un mecanismo contra el _review bombing_ (positivo o negativo) manda a revisión de un administrador las calificaciones que se alejan demasiado del promedio.

**Objetivo del repo:** proyecto de portfolio que muestre un flujo de trabajo con Claude Code: especificaciones con OpenSpec, TDD y revisión con GGA (Gentleman Guardian Angel). El proceso tiene que quedar visible en el historial del repo.

**Tono:** la interfaz puede tener humor en los mensajes (ejemplo: _"Andá a terminar el juego y volvé en una semana"_).

## 2. Roles

| Rol           | Permisos                                                                                                   |
| ------------- | ---------------------------------------------------------------------------------------------------------- |
| Usuario       | Ver juegos, responder el quiz, calificar, escribir reseña opcional.                                        |
| Administrador | Todo lo del usuario, más: gestionar juegos y preguntas, moderar reseñas, resolver calificaciones atípicas. |

- El primer administrador se crea con el **seed**. No hay pantalla para crear admins.
- Los usuarios se registran solo con **usuario y contraseña**, sin validación de mail (MVP).
- Para calificar, el administrador se comporta como un **usuario común**: responde el quiz igual que todos, y su reseña o su calificación atípica también quedan en revisión. Ningún admin puede revisar **sus propias** reseñas ni calificaciones atípicas: las decide otro admin.

## 3. Reglas de negocio

**Juegos**

- RN-01: Solo los administradores crean y editan juegos.
- RN-02: Un juego tiene los siguientes campos:
  - **Nombre** (string, hasta 100 caracteres). No puede haber dos juegos activos con el mismo nombre y año, sin distinguir mayúsculas (así se permiten remakes).
  - **Año** de lanzamiento: **número entero** entre 1970 y el año actual.
  - **Descripción** breve, de máximo 300 caracteres (string).
  - **Géneros**: uno o más, elegidos de un listado fijo guardado en una **tabla cargada por el seed**: Acción, Aventura, RPG, Estrategia, Simulación, Deportes, Carreras, Lucha, Plataformas, Shooter, Puzle, Terror, Mundo abierto, Roguelike, Ritmo, Party y **Otro**.
  - **Imagen**: URL de la imagen representativa del juego.
  - **Plataformas**: una o más, donde el juego está o estuvo disponible, elegidas de un listado fijo guardado en una **tabla cargada por el seed**. Cada una es una opción propia: PC, Móvil (iOS y Android), Arcade, Atari 2600, NES, SNES, Nintendo 64, GameCube, Wii, Wii U, Nintendo Switch, Nintendo Switch 2, Game Boy, Game Boy Advance, Nintendo DS, Nintendo 3DS, PlayStation (1 a 5), PSP, PS Vita, Xbox, Xbox 360, Xbox One, Xbox Series X|S, Master System, Mega Drive, Saturn, Dreamcast y **Otra**.
  - **Otro** y **Otra** son una opción más, sin texto aclaratorio. Cuando exista el ABM de géneros y plataformas (fase 2) se puede crear el valor que falte y reasignarlo.
  - Cada juego necesita **al menos un género y una plataforma**.
- RN-03: Al crear un juego se cargan **al menos 3 preguntas**, cada una con 4 opciones y exactamente 1 correcta. Desde la edición del juego, el admin agrega, edita y borra preguntas, sin bajar nunca de 3.
- La baja de un juego es **lógica**: deja de verse pero queda en la base, con su historial.
- El listado y el detalle de juegos son **públicos** (no hace falta cuenta para verlos) y el listado es la página inicial, paginado de a 10, 20, 50 o 100 juegos.

**Quiz previo a calificar**

- RN-04: Para calificar, el usuario responde **3 preguntas sorteadas** entre las del juego. Si el juego tiene más de 3, el sorteo elige entre todas.
- RN-05: Las preguntas se muestran **de una en una**. No se revela la siguiente hasta responder la actual. El backend entrega una pregunta por vez y nunca envía al cliente las siguientes ni la respuesta correcta antes de validar. El progreso del quiz (las 3 preguntas sorteadas y la pregunta actual) se guarda en el backend: si el usuario recarga la pestaña o vuelve más tarde, **retoma en la misma pregunta**, sin un nuevo sorteo.
- RN-06: Si el usuario acierta las 3, se habilita calificar y escribir una reseña.
- RN-07: Fallar **una sola pregunta** da el quiz por fallado de inmediato. Las preguntas que faltaban no se muestran (así no se filtra el banco de preguntas).
- RN-08: Tras un quiz fallado, el usuario no puede volver a intentar **ese juego** hasta que pasen **7 días exactos** desde el fallo. Se le muestra un mensaje de humor que lo manda a terminar el juego y le dice **desde cuándo** puede volver a intentarlo. Si vuelve antes de que se cumpla el plazo, ve un mensaje parecido con la misma fecha. El cooldown es por usuario y por juego: no le impide calificar otros juegos.
- Al fallar no se muestra la respuesta correcta (se lo manda a jugar el juego).
- Las 4 opciones de cada pregunta se muestran en un **orden mezclado** en cada sorteo.
- Un quiz aprobado **no vence**: si el usuario sale sin calificar, puede volver después y calificar sin responder de nuevo.
- El quiz exige sesión. Sin sesión, el detalle del juego invita a iniciarla, y después de iniciar sesión desde ahí el usuario vuelve a la página de ese juego.
- Si el admin **borra o edita** una pregunta que forma parte de un quiz **en curso** (aunque el usuario ya la haya respondido), ese quiz se descarta sin penalidad: se comprueba al traer la siguiente pregunta, se le avisa al usuario con humor que el juego se editó mientras respondía, y empieza con un sorteo nuevo sin esperar.
- Con el quiz aprobado y sin calificar, el detalle del juego muestra el formulario para calificar.
- Si el juego se da de baja con un quiz en curso, el quiz deja de estar disponible, igual que el juego.

**Calificación y reseñas**

- RN-09: El puntaje es un entero de 1 a 100.
- RN-10: Un usuario califica **una sola vez por juego**, y no puede editar la calificación en el MVP. La única excepción es una calificación atípica rechazada (RN-16): se puede volver a calificar.
- RN-11: La reseña es opcional y se escribe **después de calificar** (se puede ignorar). **Queda pendiente de aprobación** de un administrador. El puntaje se publica igual, aunque la reseña esté pendiente.
- RN-12: El administrador aprueba o rechaza reseñas desde un listado de pendientes.
- Calificar tiene tres pasos: aprobar el quiz habilita el formulario del puntaje, y calificar habilita la reseña.
- El puntaje se elige con un slider o escribiéndolo a mano. Debajo se muestra un texto que describe el valor elegido: 1 a 30 _Injugable_, 31 a 50 _Jugable_, 51 a 65 _Cumple_, 66 a 80 _Bastante bien_, 81 a 90 _¡Juegazo!_, 91 a 95 _Memorable_ y 96 a 100 _Revolucionó la industria_. El slider arranca en 50.
- Como la calificación no se puede editar, antes de enviarla se pide confirmación.
- Después de calificar, el detalle del juego muestra el puntaje propio con su texto (por ejemplo "le diste 85 · ¡Juegazo!") y un botón para volver al listado. Cuando exista la reseña, invita a escribirla.
- El promedio público es un entero redondeado y se muestra con la cantidad de calificaciones publicadas, aunque sean menos de 5. Sin calificaciones dice "Sin calificaciones todavía". El texto descriptivo no se usa para el promedio.
- La reseña es texto plano de **10 a 1000 caracteres** (sin contar los espacios de los extremos) y no se edita. Tiene tres estados: **pendiente**, **aprobada** o **rechazada**.
- El detalle del juego muestra el estado de la última reseña propia. Sin reseña, invita a escribirla: _"Ya calificaste este juego. Si querés, podés dejar una reseña, que quedará pendiente hasta que la apruebe un admin."_
- Al rechazar, el admin escribe un **motivo obligatorio** (de 10 a 500 caracteres). El autor lo ve con un botón **"Ver motivo"**, que abre un modal, y puede escribir otra reseña, con el formulario precargado con el texto rechazado. No hay límite de intentos, pero cada usuario tiene como mucho una reseña pendiente o aprobada por juego. Las rechazadas quedan guardadas.
- Las reseñas aprobadas se listan en el detalle del juego, de la aprobada más recientemente a la más vieja, de a 10 con un botón "Mostrar más". Cada una muestra el usuario, el puntaje de su autor con su texto descriptivo, la fecha y el texto.
- La moderación (`/admin/resenas`) lista las pendientes de la más vieja a la más nueva, con el juego, el autor, el puntaje, la fecha y el texto. Las propias se ven, pero sin poder decidirlas. Las de juegos dados de baja no aparecen. La administración muestra un enlace con la cantidad de pendientes.

**Anti review bombing**

- RN-13: La regla se activa solo si el juego tiene **al menos 5 calificaciones publicadas**.
- RN-14: Se compara el puntaje nuevo contra el **promedio de las demás calificaciones publicadas** (sin contar la del propio usuario).
- RN-15: Si la diferencia es **mayor a 20 puntos**, la calificación pasa a revisión: el usuario debe escribir una **justificación** y un administrador decide si la aprueba.
- RN-16: Mientras está pendiente, la calificación **no entra al promedio público**. Si se aprueba, entra; si se rechaza, se descarta.
- La diferencia se mide contra el **promedio exacto**, no el redondeado que se muestra (con un promedio de 70,4, un 91 se aleja 20,6 y va a revisión).
- El formulario avisa antes de enviar: apenas el puntaje elegido es atípico para el promedio público, pide la justificación con un mensaje de humor. Igual decide el backend con el promedio del momento: si entretanto pasó a ser atípica, responde pidiendo la justificación.
- La justificación es texto plano de **10 a 500 caracteres** (sin contar los espacios de los extremos).
- Mientras la calificación está en revisión, el detalle muestra el puntaje propio con la aclaración "en revisión", y la reseña no se habilita hasta que se publique.
- Al rechazar, el admin escribe un **motivo obligatorio** (de 10 a 500 caracteres). El usuario lo ve con un botón **"Ver motivo"** y puede volver a calificar sin repetir el quiz; si el puntaje nuevo también es atípico, vuelve a revisión. Las rechazadas quedan guardadas.
- La moderación (`/admin/calificaciones`) lista las calificaciones en revisión de la más vieja a la más nueva, con el juego, el autor, el puntaje, el promedio actual de las demás, la fecha y la justificación. "Aprobar" pide confirmación y "Rechazar" pide el motivo. Las propias se ven sin poder decidirlas. La administración muestra un enlace con la cantidad en revisión.

## 4. Alcance

**Dentro del MVP**

1. Autenticación y roles (registro, login, rutas protegidas por rol).
2. ABM de juegos con sus preguntas (admin).
3. Listado y detalle de juegos con puntaje promedio.
4. Quiz previo con cooldown de una semana.
5. Calificación de 1 a 100.
6. Reseña opcional y su moderación (admin).
7. Anti review bombing con justificación y revisión.

**Fase 2 (fuera por ahora)**

- Sugerencia de juegos por usuarios y su flujo de revisión por el admin (aceptar, editar o rechazar con comentario).
- ABM de géneros y de plataformas (por ahora son listados fijos).
- Subida real de imágenes.
- Notificaciones por mail.
- Edición de calificaciones ya publicadas.
- Perfiles, filtros y búsqueda avanzada.
- Listado de las reseñas propias con su estado, sin tener que entrar a cada juego.
- Al cargar un juego, avisar si ya hay juegos con un nombre parecido, para evitar duplicados.

## 5. Stack

**Repositorio:** un solo repo con `backend/` y `frontend/`, gestionado con **pnpm** (workspaces).

**Backend**

- NestJS (Express) con TypeScript.
- Prisma con PostgreSQL (adaptador `pg`).
- Autenticación con JWT y Passport (se evaluó `@nestjs/authentication` y se descartó por estar en 0.1.x). Hash de contraseñas con argon2.
- Sesión: un único JWT de 7 días en cookie httpOnly, sin refresh token. El rol se lee de la base en cada request.
- Registro: usuario de 3 a 20 caracteres (letras, números y guión bajo), único sin distinguir mayúsculas; contraseña de 8 a 72 caracteres sin reglas de composición.
- Validación con class-validator y class-transformer. Documentación de la API con Swagger.
- `@nestjs/throttler` y helmet.
- Tests: Vitest, `@nestjs/testing`, supertest y faker. (Originalmente Jest: se cambió porque NestJS 12 es solo ESM y Jest con ESM sigue siendo experimental.)

**Frontend**

- Next.js (App Router) con TypeScript.
- Tailwind CSS con shadcn/ui.
- TanStack Query para el estado del servidor.
- React Hook Form con zod para formularios.
- Cliente de la API tipado y generado desde el Swagger del backend (`openapi-typescript` u `orval`).
- JWT en **cookie httpOnly**, con middleware de Next para proteger rutas por rol.
- Tests: Vitest, React Testing Library, MSW y Playwright (uno o dos flujos de punta a punta).

**Calidad e infraestructura**

- ESLint (con `sonarjs`), Prettier, typescript-eslint.
- husky y lint-staged, con **GGA** enganchado como hook de commit.
- Docker Compose con PostgreSQL, base separada para tests y `.env.example`.
- Seed con dos admins (así uno puede revisar las reseñas del otro), un usuario común, y algunos juegos con sus preguntas. Suma usuarios de ejemplo (`jugador2`, `jugador3`, etc., con la misma contraseña que el usuario común) con calificaciones publicadas en algunos juegos, para que haya promedios y se pueda probar el anti review bombing.
- GitHub Actions: lint y tests en cada push.
- Publicación en un hosting gratuito cuando el proyecto esté funcionando.

**Dejado afuera a propósito:** S3, WebSockets, nodemailer, pdfmake, lodash, axios, decimal.js, Redux, internacionalización y modo oscuro.

## 6. Partición sugerida en cambios de OpenSpec

Un cambio por vez, en este orden. Cada uno con su especificación, tests primero y commits chicos.

1. **Base del repo:** estructura, pnpm, Docker Compose, lint, husky, GGA y CI.
2. **Auth y roles:** registro, login, seed del admin, guardas por rol.
3. **Juegos y preguntas:** ABM del admin, listado y detalle.
4. **Quiz:** sorteo de preguntas, validación y cooldown de una semana.
5. **Calificación:** puntaje, promedio publicado y estado del juego después de calificar. El listado de juegos pasa a ordenarse por el promedio exacto, de mayor a menor (empates por nombre; los que no tienen calificaciones, al final y por nombre); hasta entonces se ordena por nombre.
6. **Reseñas y moderación:** escribir la reseña después de calificar, listado de pendientes, decisión del admin y listado de reseñas aprobadas en el detalle del juego.
7. **Anti review bombing:** detección, justificación y revisión.

## 7. Convenciones de trabajo

- **TDD:** primero el test que falla, después el código mínimo, después el refactor. Los commits reflejan ese ciclo.
- La lógica de negocio (cooldown, promedio, umbral de 20 puntos) va en funciones o servicios **puros y fáciles de testear**. El reloj se inyecta para poder probar el cooldown de una semana sin esperar.
- Cada cambio de OpenSpec se cierra con sus tests pasando y GGA sin observaciones pendientes.
- No copiar código ni datos del proyecto del trabajo anterior. Solo se reutilizan las elecciones de herramientas.
- El README explica en pocas líneas cómo se usó el flujo y cómo levantar todo con un comando.
- Seguir la documentación oficial de OpenSpec y GGA para la instalación y configuración.
- **Ramas (GitHub Flow):** `main` siempre estable y protegida, sin push directo. Cada cambio de OpenSpec se trabaja en su rama `cambio/<nombre-del-cambio>` (propuesta, implementación y archivado). Entra a `main` con un PR, con la CI en verde y GGA sin observaciones. El merge es **sin squash**, para conservar los commits del ciclo de TDD. No hay ramas `dev` ni `testing`.
- **Issues y tablero:** un issue de GitHub por cada cambio de OpenSpec (no por tarea: las tareas viven en `tasks.md`), con las reglas RN que cubre y el link a la propuesta. El PR del cambio lo cierra con `Closes #N`. Un GitHub Project con las columnas Por hacer, En curso y Hecho sigue el avance. Lo de la fase 2 va en issues con la etiqueta `fase-2`.
- **Idioma:** el código (identificadores, nombres de archivos) en inglés. Todo lo demás en español: interfaz, README, specs de OpenSpec, comentarios y mensajes de commit.
- **GGA** usa Claude como proveedor (`PROVIDER="claude"`).

## 8. Pendientes por definir

- Versiones exactas de las dependencias (instalar las vigentes al arrancar).
- Hosting para la demo.
