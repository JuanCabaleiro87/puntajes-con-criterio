# Proposal

## Why

Sin juegos no hay nada que calificar: el quiz (cambio 4) y las calificaciones (cambio 5) necesitan un catálogo de juegos, cada uno con su banco de preguntas. Además, el listado de juegos pasa a ser la cara pública de la aplicación: cualquiera puede ver qué hay cargado sin crear una cuenta.

## What Changes

- Modelo de datos para juegos, géneros, plataformas y preguntas (con sus 4 opciones y exactamente 1 correcta). Los géneros y las plataformas son listados fijos que carga el seed, cada uno con su opción **Otro** / **Otra**, sin texto aclaratorio.
- API de administración (solo `ADMIN`) para crear, editar y dar de baja juegos (baja lógica), y un ABM de preguntas por juego que nunca deja al juego con menos de 3 preguntas (RN-01, RN-02, RN-03).
- API pública, sin sesión, con el listado paginado (10, 20, 50 o 100 juegos por página) y el detalle de un juego. Ninguna de las dos expone las preguntas ni sus respuestas.
- Un juego es único por nombre y año, sin distinguir mayúsculas, para permitir remakes y evitar duplicados accidentales.
- Frontend:
  - La página inicial pasa a ser el listado público de juegos.
  - Una página de detalle por juego.
  - En `/admin`: el listado de juegos, el formulario de alta y edición (con la imagen como URL pegada a mano), la baja y el ABM de preguntas de cada juego.
- El seed suma los géneros, las plataformas y siete juegos con sus preguntas: _The Legend of Zelda: Ocarina of Time_, _Doom_, _Hollow Knight_, _The Witcher 3_, _Celeste_, _Tetris_ y _Chrono Trigger_.
- El brief se actualiza con los listados de géneros y plataformas y con cómo funciona Otro/Otra, que figuraban como pendientes.

## Capabilities

### New Capabilities

- `catalogo-de-juegos`: listado y detalle públicos de los juegos, con sus datos, géneros y plataformas, sin revelar nunca las preguntas.
- `administracion-de-juegos`: alta, edición y baja lógica de juegos y el ABM de sus preguntas, con las validaciones de RN-01 a RN-03, más los listados fijos de géneros y plataformas.

### Modified Capabilities

- `autorizacion-por-rol`: el listado y el detalle de juegos se suman a las rutas públicas del backend, y en el frontend la página inicial y el detalle de un juego se ven sin sesión.

## Impact

- **Backend:**
  - Migración de Prisma con las tablas nuevas.
  - Módulo `games` (controllers público y de admin, servicio y DTOs).
  - Un reloj inyectable para validar el año contra el año actual.
  - Seed ampliado.
- **API:** endpoints nuevos bajo `/api/games` y `/api/admin/games`. Hay que regenerar `backend/openapi.json` y `frontend/src/api/schema.d.ts`.
- **Frontend:**
  - Páginas nuevas: `/`, `/juegos/[id]` y `/admin/juegos/...`.
  - Componentes de shadcn nuevos (select múltiple, textarea, etc.) y formularios con React Hook Form y zod.
  - El `matcher` de `proxy.ts` ya cubre `/admin/:path*`.
- **Dependencias:** solo componentes de shadcn (sin librerías fuera del stack del brief).
- **Pendientes que este cambio deja para después:**
  - Ordenar el listado por promedio: llega en el cambio 5, cuando existan las calificaciones. Hasta entonces el listado se ordena por nombre.
  - Avisar al admin si ya hay juegos con un nombre parecido: va en una fase posterior.
  - Qué pasa con un quiz en curso si se edita una de sus preguntas: se resuelve en el cambio 4.
