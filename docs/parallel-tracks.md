# ValuBakery v2 — Estrategia de desarrollo en paralelo

> Cómo avanzar con **varias sesiones a la vez** sin que las implementaciones colisionen.

## Principio

Paralelizar sin pisarse son dos cosas:

1. Un **cimiento secuencial** (una sola sesión) que fija las **fronteras**: estructura, schema completo, contratos, tokens, registros y navegación. Nadie puede empezar antes.
2. Tracks que viven en **carpetas disjuntas**, cada uno en su **rama / git worktree**, que **consumen** esas fronteras (no las editan).

**Regla de oro:** si dos tracks necesitan tocar el mismo archivo, ese archivo **pertenece al cimiento** (se define en Fase 0).

## Fase 0 — Cimiento (1 sesión, secuencial, NO paralelizable)

Antes de abrir tracks, tiene que existir:

- [ ] Scaffold del monorepo (E1): raíz **Next API** + `packages/shared` + `packages/mobile` (Expo), workspaces, tooling, CI.
- [ ] **Drizzle + Neon** conectado + migración inicial corriendo.
- [ ] **Schema modular y COMPLETO** — un archivo por dominio (`lib/db/schema/{auth,supplies,recipes,products,orders,events,expenses}.ts`) + un `index.ts` que los junta, **con todas las tablas del [data-model](data-model.md)** creadas de una. *(Así los tracks NO generan migraciones — ver regla 3.)*
- [ ] **Contratos por módulo** — `packages/shared/contracts/{…}.ts`, uno por módulo (al menos tipos/stubs). Es la frontera **frontend ↔ backend**.
- [ ] **Auth base** + el patrón de **service layer** + el **cliente HTTP** de la app (`apiFetch` con token/refresh).
- [ ] **Shell de navegación** (`packages/mobile/app/_layout.tsx` + tabs) con **todas las rutas declaradas** (pantallas placeholder).
- [ ] **Tokens** del design system (✅ ya hechos) + arranque del **UI kit**.

Esto es la "autopista". Sin esto, los tracks chocan.

## Tracks paralelos (post-cimiento)

| Track | Carpetas propias (disjuntas) | Depende de |
|---|---|---|
| **T1 · Motor de costeo** | `packages/shared/costing/**` | — (puro) |
| **T2 · UI kit** | `packages/mobile/components/ui/**`, `…/theme/**` | tokens |
| **T3 · Auth & cuentas** | `lib/auth/**`, `app/api/v1/auth/**`, `mobile/app/(auth)/**` | cimiento |
| **T4 · Insumos+compras** | `lib/supplies/**`, `app/api/v1/{supplies,purchases}/**`, `mobile/app/(app)/insumos/**` | schema, contrato |
| **T5 · Recetario** | `lib/recipes/**`, `app/api/v1/recipes/**`, `mobile/app/(app)/recetas/**` | schema, contrato, T1 |
| **T6 · Productos** | `lib/products/**`, `app/api/v1/products/**`, `…/productos/**` | schema, contrato, T1 |
| **T7 · Pedidos** | `lib/orders/**`, `app/api/v1/orders/**`, `…/pedidos/**` | schema, contrato |
| **T8 · Eventos** | `lib/events/**`, `app/api/v1/events/**`, `…/eventos/**` | schema, contrato |
| **T9 · Gastos** | `lib/expenses/**`, `app/api/v1/expenses/**`, `…/gastos/**` | schema, contrato |

Cada track de dominio = **su carpeta de backend + su carpeta de pantallas**. No comparten archivos.

## Reglas anti-colisión

1. **Una rama / worktree por track.** Nunca dos sesiones en la misma rama. *(Git **worktree** = cada sesión su carpeta física + su rama: ideal para correr varias sesiones de Claude sin pisarse.)*
2. **Un track = carpetas disjuntas.** El brief de cada sesión lista exactamente qué puede tocar.
3. **El schema completo se crea en Fase 0 → los tracks NO corren `drizzle-kit generate`.** Las migraciones (archivos numerados + journal) son el peor punto de colisión. Si un track necesita un cambio de schema, lo anota como pendiente y se aplica en una pasada de integración coordinada, **no** en su rama.
4. **Registros compartidos = read-only para los tracks** y completos desde Fase 0: `schema/index.ts`, `_layout`/tabs de navegación, contratos. Si un track quiere cambiarlos → falta algo en el cimiento, se resuelve ahí.
5. **Sin barrel `index.ts` que todos editen.** Imports directos o auto-registro (un `index.ts` compartido es un imán de conflictos).
6. **El contrato desacopla front de back.** El frontend de un módulo programa contra el contrato Zod con **fixtures/mocks** mientras el backend lo implementa; integran al final.
7. **Dependencias nuevas:** evitarlas en los tracks (el lockfile colisiona). Si hace falta una, agregarla en una mini-pasada de integración, no en paralelo.
8. **PRs chicos y frecuentes a main.** Ramas cortas (días, no semanas) → menos divergencia.

## Orden de apertura (respeta dependencias)

- **Ronda A** (apenas hecho el cimiento): **T1 Costeo · T2 UI kit · T3 Auth** → 3 sesiones, **cero colisión** (carpetas totalmente separadas, ninguna depende de la otra).
- **Ronda B** (con T1 + T2 listos): módulos de dominio. La dependencia insumos→recetas→productos es de **dominio**, no de **código**: como el schema y los contratos ya existen, el código de cada módulo se escribe en paralelo. Abrir **T4 · T5 · T6** (backend en paralelo; el frontend de cada uno sigue al UI kit + su contrato).
- **Ronda C**: **T7 · T8 · T9** (pedidos/eventos/gastos), mismo patrón.
- **Cierre** (1 sesión, secuencial): migración de datos + hardening + publicar en stores.

> **Cuántos tracks a la vez:** según cuántas sesiones puedas supervisar de verdad. 2–4 en paralelo es realista para una persona orquestando.

## Operativa: brief por sesión

Cada sesión paralela arranca con un brief acotado, p.ej.:

> **Track T4 · Insumos + compras.** Worktree en rama `track/insumos`.
> **Tocás SOLO:** `lib/supplies/**`, `app/api/v1/{supplies,purchases}/**`, `packages/mobile/app/(app)/insumos/**`.
> **Consumís (read-only):** `lib/db/schema/supplies.ts`, `packages/shared/contracts/supplies.ts`, `packages/shared/costing`, el UI kit.
> **NO toques:** schema/index, navegación, otros módulos, migraciones.
> Implementás el vertical slice de E5 (ver backlog). PR a main al cerrar cada historia.
