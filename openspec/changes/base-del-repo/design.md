# Design

## Context

Repo vacío salvo `brief.md`, `CLAUDE.md` y OpenSpec. El stack ya está elegido en el brief (sección 5); este diseño solo resuelve cómo se arma la base y las elecciones que el brief dejó abiertas. Entorno de trabajo: Windows con Git Bash, Node 26 y pnpm 12; la CI corre en Linux.

## Goals / Non-Goals

**Goals:**

- Que los cambios 2 a 7 solo tengan que agregar código de negocio, sin tocar tooling.
- Que el mismo comando dé el mismo resultado local y en CI.
- Dejar instaladas todas las dependencias del stack, en sus versiones vigentes.

**Non-Goals:**

- Modelos de Prisma, migraciones y seed (cambio 2).
- Generación del cliente de API desde Swagger: la dependencia se instala, pero el script se arma cuando haya endpoints reales (cambio 2).
- Correr GGA en la CI: requiere una API key de Anthropic como secreto. Se evalúa cuando el repo sea público.
- Tests E2E con Playwright: se instala ahora y los flujos se escriben con las features.
- Deploy.

## Decisions

**Estructura del monorepo.** `pnpm-workspace.yaml` con `backend` y `frontend`. Los scripts de la raíz delegan con `pnpm -r --if-present <script>`, que falla si falla cualquier paquete. Se descarta Turborepo/Nx: con dos paquetes no compensa la complejidad.

**Scaffolding con los CLIs oficiales.** `@nestjs/cli new` y `create-next-app`, para no escribir a mano lo que los frameworks ya generan bien. Después se borra lo que sobra (`.git` anidado, `.prettierrc` propio, ejemplos) y se unifica la configuración.

**Versiones.** Lo vigente al instalar, fijado por `pnpm-lock.yaml`. Node fijado con `.nvmrc` (26) y `engines`; pnpm fijado con `packageManager` en el `package.json` de la raíz.

**ESLint: config flat por paquete, Prettier en la raíz.** Cada framework necesita plugins distintos (Next trae `eslint-config-next`; Nest usa typescript-eslint con type-checking). Las dos configs suman `eslint-plugin-sonarjs` y `eslint-config-prettier`. Prettier tiene una sola config en la raíz para que el formato sea idéntico en todo el repo. Se descarta un paquete `eslint-config` compartido porque sería un tercer workspace para pocas líneas. NestJS 12 genera el proyecto con oxlint: se reemplaza por ESLint porque oxlint no tiene las reglas de `sonarjs` que pide el brief.

**Tests del backend con Vitest, no Jest (decidido al aplicar).** NestJS 12 es solo ESM y su CLI ya genera Vitest; Jest con ESM requiere flags experimentales de Node y algunos mocks no funcionan. Además unifica el runner con el frontend. Se actualizó el brief.

**Lo que se sacó del scaffolding de Nest 12 (decidido al aplicar).** `@nestjs/observe` (telemetría hacia un servicio externo que no está en el brief), `@nestjs/mau` y el script `deploy`, y el `AGENTS.md`/`CLAUDE.md` propios de `backend/`. Las skills oficiales de Nest se movieron al `.claude/skills/` de la raíz para que Claude Code las use en todo el repo.

**Hash de contraseñas: argon2.** Es el recomendado por OWASP y el paquete `argon2` trae binarios precompilados para Windows y Linux. Se descarta bcrypt por tener un algoritmo más viejo y un límite de 72 bytes. (El brief lo dejaba a elegir.)

**Cliente de API: `openapi-typescript` + `openapi-fetch`.** Genera solo tipos y usa `fetch` nativo, coherente con dejar afuera axios. Se integra con TanStack Query llamando al cliente desde las query functions. Se descarta orval porque por defecto genera clientes con axios y mucho código. (El brief dejaba elegir entre los dos.)

**Prisma con adaptador `pg`.** `prisma.config.ts` lee `DATABASE_URL`. Los tests usan `DATABASE_URL_TEST`, que apunta a la base `puntajes_test`. En este cambio solo se instala y se crea el schema con el datasource; no hay modelos.

**Docker Compose.** Un único servicio `postgres` (imagen oficial `postgres:18-alpine`: la 19 ya existe, pero la 18 es la que Prisma 7 tiene probada) con volumen nombrado. Un script en `docker/postgres/init/` crea la base de tests además de la de desarrollo. El puerto del host se toma de `.env` (por defecto 5432) por si ya hay un Postgres local. Se descartan dos contenedores: duplican recursos sin aportar aislamiento real para este caso.

**Backend mínimo.** El prefijo global es `/api`. Hay un `HealthController` (`GET /api/health`), Swagger en `/api/docs`, `helmet()` y `ThrottlerGuard` global. El endpoint se escribe con TDD: primero el test e2e con supertest, que verifica el 200, el cuerpo y un encabezado de helmet, y después el código.

**Frontend mínimo.** La página inicial muestra el nombre del proyecto, con un test en Vitest + React Testing Library escrito antes. shadcn/ui se inicializa (`components.json`, `cn`) sin agregar componentes todavía. TanStack Query queda montado en un provider en el layout. MSW y Playwright se instalan sin uso.

**Pre-commit: GGA y después lint-staged.** `.husky/pre-commit` corre primero `gga run` y después `pnpm exec lint-staged` (eslint --fix y prettier --write sobre lo staged). Si `gga` no está en el PATH, el hook falla con un mensaje que explica cómo instalarlo o cómo omitirlo con `SKIP_GGA=1 git commit ...`. El escape es explícito para que, si alguien lo usa, quede a la vista. Se descarta que el hook pase en silencio sin GGA, porque la revisión es parte de lo que el portfolio muestra.

**Configuración de GGA.** `.gga` con `PROVIDER="claude"`, `FILE_PATTERNS="*.ts,*.tsx"`, `EXCLUDE_PATTERNS="*.d.ts,*.config.ts,*.config.mts"` y `RULES_FILE="AGENTS.md"`. Los tests sí se revisan, porque en TDD su calidad importa tanto como la del código. Reglas para `AGENTS.md` (confirmadas con el usuario al revisar esta propuesta):

- REJECT if: la lógica de negocio (cooldown, promedio, umbral) usa `Date.now()` o `new Date()` directo en vez del reloj inyectado.
- REJECT if: un endpoint del quiz devuelve la respuesta correcta o preguntas todavía no alcanzadas.
- REJECT if: hay `any` explícito, `console.log` o código comentado.
- REJECT if: un controller contiene lógica de negocio en vez de delegarla a un servicio.
- REJECT if: se agrega una librería de la lista "dejado afuera a propósito" del brief.
- REJECT if: hay contraseñas, tokens, claves o cadenas de conexión con credenciales escritas en el código (el repo es público; van en variables de entorno).
- REQUIRE: un test para todo servicio o función de negocio nueva o modificada.
- REQUIRE: los umbrales de negocio (mínimo de 5 calificaciones, diferencia de 20 puntos, cooldown de 7 días, rango de 1 a 100, 3 preguntas por quiz) se usan como constantes con nombre, nunca como números sueltos.
- REQUIRE: validación con DTO y class-validator en todo body o query del backend, y zod en todo formulario del frontend.
- REJECT if: identificadores del código (variables, funciones, clases, archivos) en español. Los textos que ve el usuario, los comentarios y los mensajes de commit van en español.
- PREFER: funciones puras y chicas.

**CI.** `.github/workflows/ci.yml` corre en `push` a `main` y en `pull_request` hacia `main` (GitHub Flow, ver brief), en ubuntu, con `pnpm/action-setup` y `actions/setup-node` (`node-version-file: .nvmrc`, cache de pnpm). Pasos: `pnpm install --frozen-lockfile`, `format:check`, `lint`, `typecheck`, `test`. No levanta Postgres porque todavía no hay tests que lo usen; se agrega en el cambio 2.

**Protección de `main`.** Se configura con `gh api` (branch protection): PR obligatorio, check de CI obligatorio, sin force push. En el repo se deshabilita squash merge para conservar los commits de TDD. No se exigen aprobaciones de revisores, porque con un solo desarrollador bloquearía todos los merges.

**Finales de línea.** `.gitattributes` con `* text=auto eol=lf`, para que Windows y la CI vean lo mismo y Prettier no marque diferencias de CRLF.

## Risks / Trade-offs

- [GGA corre en Git Bash y necesita `gga` y `claude` en el PATH del proceso que hace el commit; VS Code puede no tener el PATH actualizado] → Reiniciar VS Code después de instalar. El hook da un mensaje claro si no encuentra `gga`.
- [Cada commit consume una llamada a Claude y tarda unos segundos] → La caché de GGA saltea los archivos ya aprobados. El ciclo de TDD hace commits chicos, así que cada revisión es corta.
- [argon2 tiene binario nativo y podría fallar en alguna plataforma] → Tiene binarios precompilados para las plataformas usadas. Alternativa en reserva: `@node-rs/argon2`.
- [Versiones muy nuevas pueden tener incompatibilidades entre sí (por ejemplo ESLint con plugins)] → Se verifica con `pnpm lint` y `pnpm test` antes de cerrar el cambio. Si algo no es compatible, se baja a la última versión que funcione y se anota en este diseño. Lo que pasó al aplicar:
  - El tag `latest` del CLI de Prisma apunta a una RC de Prisma 8, mientras que `@prisma/client` y `@prisma/adapter-pg` siguen en 7.10.1. El CLI quedó fijado en `7.10.1`.
  - Vitest pasó a la 5 en los dos paquetes porque `@testing-library/jest-dom` 8 la pide.
  - TypeScript quedó en la 6 (la 7 es la versión nativa y typescript-eslint soporta hasta la 6.0).
  - Avisos de dependencias pares que se aceptan: los plugins de `eslint-config-next` declaran hasta ESLint 9 pero funcionan con la 10, y `openapi-typescript` declara TS 5. Esto último se prueba al generar el cliente en el cambio 2.
- [pnpm 12 bloquea los scripts de instalación de las dependencias] → Se aprueban explícitamente en `pnpm-workspace.yaml` (`allowBuilds`): argon2, esbuild y Prisma sí; `@scarf/scarf` (telemetría), sharp y unrs-resolver no.
- [Las reglas de GGA son un borrador] → Quedan en `AGENTS.md`, versionadas; ajustarlas invalida la caché de GGA, lo cual es lo deseado.
