# Puntajes con criterio

Calificá videojuegos de 1 a 100. Pero primero, demostrá que los jugaste.

Antes de puntuar un juego hay que acertar 3 preguntas sorteadas sobre él. Si fallás una, te toca volver en una semana. Las calificaciones que se alejan demasiado del promedio pasan por la revisión de un administrador, para frenar el _review bombing_.

> Estado: en construcción. El avance por cambio está en los [issues](../../issues) y el tablero del proyecto.

## Cómo está hecho

Este repo es también una muestra de un flujo de trabajo con [Claude Code](https://claude.com/claude-code). El proceso queda a la vista en el historial:

- **Especificación primero, con [OpenSpec](https://github.com/Fission-AI/OpenSpec).** Cada funcionalidad empieza como un cambio en `openspec/changes/` con su propuesta, specs, diseño y tareas, y se archiva al terminar en `openspec/specs/`. El documento de partida es [`brief.md`](brief.md).
- **TDD.** Los commits muestran el ciclo: `test(...)` con el test en rojo, `feat(...)` con el código mínimo que lo pone en verde, y `refactor(...)`.
- **Revisión de cada commit con IA, con [GGA](https://github.com/Gentleman-Programming/gentleman-guardian-angel).** Un hook de pre-commit le pide a Claude que revise los archivos staged según las reglas de [`AGENTS.md`](AGENTS.md). Si encuentra una violación, el commit no se crea.
- **Una rama y un PR por cambio.** `main` está protegida: todo entra por PR con la CI en verde, sin squash, para conservar el ciclo de TDD.

## Stack

| Parte    | Tecnologías                                                                                                                                    |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend  | NestJS 12, Prisma 7 con PostgreSQL, JWT, argon2, class-validator, Swagger, helmet y throttler. Tests con Vitest y supertest.                   |
| Frontend | Next.js 16 (App Router), Tailwind con shadcn/ui, TanStack Query, React Hook Form con zod. Tests con Vitest, Testing Library, MSW y Playwright. |
| Calidad  | ESLint con typescript-eslint y sonarjs, Prettier, husky, lint-staged, GGA y GitHub Actions.                                                    |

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
