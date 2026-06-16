# ValuBakery v2

App de **gestión y costeo para repostería**. Reescritura del prototipo .NET (Blazor Server) como **app universal**, con el cliente principal en **nativo**.

## Stack

- **Monorepo**: raíz **Next.js** (backend/API) · `packages/shared` (motor de costeo, contratos, tipos) · `packages/mobile` (**Expo** — el cliente).
- **Drizzle + Neon Postgres** · **Auth.js** (usuario/contraseña, multi-tenant) · **Vitest + Playwright**.
- **Costo $0** (Vercel + Neon + free tiers; las cuentas de tiendas son el único costo si se publica la nativa).

## Estado

Planificación **completa**. Listo para el **Sprint 0 — Cimientos** (ver el roadmap). Todavía sin código.

## Documentación

| Doc | Qué es |
|---|---|
| [docs/backlog.md](docs/backlog.md) | **El qué** — todas las funcionalidades del sistema (épicas → decisiones) |
| [docs/roadmap.md](docs/roadmap.md) | **El orden** — el MVP en 10 sprints, respetando dependencias |
| [docs/data-model.md](docs/data-model.md) | **El modelo de datos** del MVP (~25 tablas en 7 zonas, listo para Drizzle) |
| [docs/design-system.md](docs/design-system.md) | **El sistema de diseño** "Dulce Material v2" — paleta, tipografía, sombras, componentes |

Tokens en código: [`packages/shared/design/tokens.ts`](packages/shared/design/tokens.ts).
