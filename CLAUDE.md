# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Brief del proyecto

El brief es la fuente de verdad del proyecto (reglas de negocio RN-01 a RN-16, alcance, stack, orden de los cambios y pendientes). Se importa acá para tenerlo presente en cada sesión:

@brief.md

Si algo del código o de un pedido contradice el brief, avisar antes de seguir. Lo marcado como **Supuesto** o listado en "Pendientes por definir" se confirma con el usuario antes de implementarlo; cuando se decida, actualizar el brief.

## Estado actual

El repo todavía no tiene código: solo el brief. No hay comandos de build, lint ni tests todavía. Cuando se implemente el cambio 1 ("Base del repo"), completar esta sección con los comandos reales (pnpm, Docker Compose, cómo correr un test puntual en backend y frontend).

## Forma de trabajo

- **OpenSpec:** un cambio por vez, en el orden de la sección 6 del brief. No empezar a codear un cambio sin su especificación.
- **Ramas:** nunca commitear ni pushear a `main`. Cada cambio de OpenSpec va en `cambio/<nombre-del-cambio>`, creada desde `main` antes de la propuesta, y termina en un PR a `main` (merge sin squash). Cada cambio tiene su issue en GitHub; el PR lo cierra con `Closes #N`.
- **TDD visible en el historial:** test que falla → código mínimo → refactor, en commits chicos que reflejen ese ciclo. El proceso es parte del valor del portfolio.
- **GGA** corre como hook de commit; un cambio se cierra con tests pasando y GGA sin observaciones pendientes.
- Instalación y configuración de OpenSpec y GGA: seguir su documentación oficial, no improvisar.

## Arquitectura prevista (puntos que cruzan varios archivos)

- Monorepo pnpm con `backend/` (NestJS + Prisma/PostgreSQL) y `frontend/` (Next.js App Router). El cliente de la API del frontend se **genera** desde el Swagger del backend: no escribir tipos de la API a mano.
- La lógica de negocio (cooldown de una semana, promedio publicado, umbral de 20 puntos con mínimo de 5 calificaciones) va en funciones/servicios **puros**, con el **reloj inyectado** para testear el cooldown sin esperar.
- El quiz es estado del **backend**: entrega una pregunta por vez, nunca manda las siguientes ni la respuesta correcta al cliente, y persiste el sorteo para retomar en la misma pregunta tras recargar.
- Las calificaciones en revisión (anti review bombing) **no** entran al promedio público hasta que un admin las aprueba.
- JWT en cookie httpOnly; el middleware de Next protege rutas por rol.
- Respetar la lista de cosas "dejadas afuera a propósito" en el stack (axios, lodash, Redux, etc.): no agregarlas.
