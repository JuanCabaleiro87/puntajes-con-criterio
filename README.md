# Puntajes con criterio

Calificá videojuegos de 1 a 100. Pero primero, demostrá que los jugaste.

Antes de puntuar un juego hay que acertar 3 preguntas sorteadas sobre él. Si fallás una, te toca volver en una semana. Las calificaciones que se alejan demasiado del promedio pasan por la revisión de un administrador, para frenar el _review bombing_.

El MVP está terminado: las siete partes planificadas en el [brief](brief.md) están especificadas, implementadas y testeadas. Lo que sigue está en los [issues con la etiqueta `fase-2`](../../issues?q=label%3Afase-2).

## Capturas

| Catálogo, ordenado por promedio                                                                                          | Quiz: una pregunta por vez                                                                      |
| ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| ![Listado de juegos con su promedio](docs/screenshots/01-catalogo.png)                                                   | ![Primera pregunta del quiz de Hollow Knight](docs/screenshots/02-quiz.png)                     |
| **Calificación atípica: pide una justificación**                                                                         | **Moderación de las calificaciones en revisión**                                                |
| ![Formulario de calificación con un 20 en Celeste, que pide justificación](docs/screenshots/03-calificacion-atipica.png) | ![Panel del admin con una calificación de Doom en revisión](docs/screenshots/04-moderacion.png) |

## Funcionalidades

- **Cuentas y roles.** Registro con usuario y contraseña (hash con argon2) y sesión en una cookie httpOnly. Hay dos roles: usuario y administrador. Los administradores se crean solo con el seed, y el backend controla el rol en cada request.
- **Catálogo público.** Listado paginado y detalle de cada juego, sin necesidad de cuenta. El listado se ordena por el promedio exacto, de mayor a menor.
- **Administración de juegos.** Alta, edición y baja lógica de juegos, con géneros y plataformas de un listado fijo. Cada juego tiene un banco de al menos 3 preguntas, de 4 opciones con una correcta.
- **Quiz antes de calificar.** Para calificar hay que acertar 3 preguntas sorteadas del banco, de a una por vez y con las opciones mezcladas. El estado vive en el backend: el cliente nunca recibe la respuesta correcta ni las preguntas siguientes, y al recargar se retoma en la misma pregunta. Un error da el quiz por fallado y bloquea ese juego durante 7 días exactos.
- **Calificación de 1 a 100.** Con un slider o escribiendo el número, un texto que describe el puntaje (de _Injugable_ a _Revolucionó la industria_) y una confirmación antes de enviar, porque no se puede editar. Se califica una sola vez por juego.
- **Reseñas con moderación.** Después de calificar se puede escribir una reseña opcional. Queda pendiente hasta que la aprueba un administrador; si la rechaza, escribe un motivo que el autor ve antes de reintentar. Las aprobadas se listan en el detalle del juego.
- **Anti review bombing.** Con al menos 5 calificaciones publicadas, un puntaje que se aleja más de 20 puntos del promedio de las demás exige una justificación y no cuenta hasta que un administrador lo aprueba. Si lo rechaza, el autor ve el motivo y puede volver a calificar.
- **Moderación sin conflicto de intereses.** Ningún administrador decide sobre sus propias reseñas o calificaciones, y si dos administradores deciden la misma a la vez, solo vale la primera.

## Cómo se construyó

El repo es también una muestra de un flujo de trabajo con [Claude Code](https://claude.com/claude-code), y el proceso queda a la vista en el historial:

1. **Especificación primero, con [OpenSpec](https://github.com/Fission-AI/OpenSpec).** Cada funcionalidad empezó como un cambio con su propuesta, sus specs (requisitos con escenarios), su diseño y sus tareas. Al terminar, el cambio se archiva y sus specs pasan a [`openspec/specs/`](openspec/specs/). El punto de partida fue el [`brief.md`](brief.md), con las reglas de negocio.
2. **TDD.** Cada tarea se hizo en commits chicos: `test(...)` con el test en rojo, `feat(...)` con el código mínimo que lo pone en verde y, cuando hizo falta, `refactor(...)`.
3. **Revisión de cada commit con IA, con [GGA](https://github.com/Gentleman-Programming/gentleman-guardian-angel).** Un hook de pre-commit le pide a Claude que revise los archivos staged según las reglas de [`AGENTS.md`](AGENTS.md). Si encuentra una violación, el commit no se crea.
4. **Una rama y un PR por cambio.** `main` está protegida: todo entra por PR con la CI en verde y sin squash, para conservar el ciclo de TDD.

Un ejemplo completo es el cambio del anti review bombing: [su propuesta, specs, diseño y tareas](openspec/changes/archive/2026-12-11-anti-review-bombing/), y [el PR con sus commits](../../pull/15).

## Stack

| Parte    | Tecnologías                                                                                                                                                      |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend  | NestJS 12, Prisma 7 con PostgreSQL, JWT, argon2, class-validator, Swagger, helmet y throttler. Tests con Vitest y supertest.                                     |
| Frontend | Next.js 16 (App Router), Tailwind con shadcn/ui, TanStack Query, React Hook Form con zod. Tests con Vitest, Testing Library y MSW. Playwright saca las capturas. |
| Calidad  | ESLint con typescript-eslint y sonarjs, Prettier, husky, lint-staged, GGA y GitHub Actions.                                                                      |

## Levantarlo en local

Requisitos: Node 26, pnpm y Docker. Para commitear, además, [GGA](https://github.com/Gentleman-Programming/gentleman-guardian-angel#installation) y el CLI de Claude.

```bash
pnpm install
cp .env.example .env && cp backend/.env.example backend/.env && cp frontend/.env.example frontend/.env
docker compose up -d
pnpm --filter backend exec prisma migrate deploy
pnpm --filter backend db:seed
```

Antes del seed, completá en `backend/.env` un `JWT_SECRET` (el mismo en `frontend/.env`) y las credenciales `SEED_*`: el seed crea con ellas dos administradores (uno modera las reseñas del otro, porque nadie decide sobre las propias) y un usuario común. No hay otra forma de crear administradores. También carga los géneros, las plataformas y siete juegos de ejemplo con sus preguntas. Además crea los usuarios de ejemplo `jugador2` a `jugador6`, con la misma contraseña que el usuario común, que califican _Celeste_, _Hollow Knight_ y _Doom_: así hay promedios y se puede probar el anti review bombing (por ejemplo, un 20 en _Celeste_ va a revisión). Se puede correr las veces que haga falta: no duplica nada ni pisa lo que se haya editado.

Después, cada parte en su terminal:

```bash
pnpm --filter backend start:dev   # API en http://localhost:3001/api (docs en /api/docs)
pnpm --filter frontend dev        # Web en http://localhost:3000
```

## Comandos

| Comando             | Qué hace                                           |
| ------------------- | -------------------------------------------------- |
| `pnpm test`         | Tests del backend (unitarios y e2e) y del frontend |
| `pnpm lint`         | ESLint en los dos paquetes                         |
| `pnpm typecheck`    | Chequeo de tipos en los dos paquetes               |
| `pnpm format:check` | Verifica el formato con Prettier                   |
| `pnpm api:generate` | Regenera el cliente tipado de la API del frontend  |

Las capturas de este README salen de [`frontend/scripts/capture-screenshots.mts`](frontend/scripts/capture-screenshots.mts), que se corre con la app levantada sobre una base recién migrada y con el seed (las instrucciones están en el propio script).
