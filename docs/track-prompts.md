# Prompts de los tracks paralelos (Ronda A)

> El cimiento (Sprint 0) está completo. Estos son los prompts para abrir cada track en una sesión separada, sin colisiones.

## Cómo abrir cada sesión

Desde el repo principal:
```bash
git worktree add ../valu-costeo -b track/costeo
git worktree add ../valu-ui     -b track/ui-kit
git worktree add ../valu-auth   -b track/auth
```
Abrí Claude Code en cada carpeta y pegá el prompt. La DB local (Docker `valubakery-pg`, puerto 5434) es compartida.

---

## T1 · Motor de costeo

```
Sos un track paralelo del proyecto ValuBakery v2 (monorepo, estás en un worktree propio). Trabajás SOLO en el motor de costeo, que es un package PURO de TypeScript (sin DB, sin UI, sin React) — corre en server y cliente.

SETUP: corré `npm install` en la raíz. No necesitás DB ni .env.local (este track es puro).

CONTEXTO (leé primero): `docs/backlog.md` → épica **E4 "Costeo y precios"** (el detalle de las fórmulas), y `docs/data-model.md` (el dominio). Mirá también `packages/shared/contracts/auth.ts` como ejemplo del estilo del repo.

TU TRABAJO (E4): implementá `packages/shared/costing/**`:
- Unidades de primera clase (dimensiones mass/volume/length/count + factor a unidad base g/ml/cm/unit; `convert()` con validación de dimensión, error si se mezclan).
- Tipos puros: Money (centavos enteros), Quantity, Yield (rendimiento), RecipeLine (con merma), Recipe, Component (sub-receta recursiva), Labor, Overhead, Pricing (markup|margen), CostBreakdown (árbol explicable), CostingError.
- Fórmulas: lineCost (con conversión correcta), recipeCost (Σ ingredientes + Σ sub-recetas, RECURSIVO con detección de ciclos), productCost (capas insumos+packaging+labor+overhead, markup único sobre el total — corrige el bug ×1000 del viejo: el material en el total TAMBIÉN convierte unidad), suggestedPrice (markup o margen objetivo + redondeo psicológico), desglose explicable.
- Errores tipados (NO devolver 0 en silencio): unidad incompatible, ciclo, insumo sin precio, yield 0.
- Dinero SIEMPRE en centavos enteros (nada de float).
- Tests Vitest EXHAUSTIVOS (apuntá al 100%): cada fórmula, conversiones, recursión/ciclos, yield, merma, pricing, redondeo, bordes (0, margen negativo, receta vacía, ciclo receta→receta), y un test que fija el bug ×1000 corregido.

REGLAS (críticas, para no colisionar con otros tracks):
- Tocás SOLO `packages/shared/costing/**`. NADA más (ni lib/, ni app/, ni mobile, ni el schema, ni otros packages).
- NO corras `drizzle-kit generate` ni toques migraciones.
- Commits chicos y frecuentes en la rama de este worktree.

Verificá con `npm test`. Arrancá leyendo E4 y proponé el diseño de tipos/API antes de codear.
```

---

## T2 · UI kit + shell

```
Sos un track paralelo de ValuBakery v2 (monorepo, worktree propio). Trabajás SOLO en el UI kit y el shell de navegación de la app móvil (Expo SDK 56, expo-router, pantallas en `packages/mobile/src/app/`).

SETUP: en la raíz `npm install`; luego `cd packages/mobile && npm install && npm run sync:shared`. Para ver la app: desde `packages/mobile`, `npm run web` (o `npm start`).

CONTEXTO (leé primero): `docs/design-system.md` (la estética "Dulce Material v2": paleta, tipografía, sombras berry, y el catálogo de ~20 componentes) y los tokens en `packages/shared/design/tokens.ts` (ya resueltos en mobile vía la copia). OJO: en RN las sombras son objeto, no CSS — ver la tabla "Sombras web↔RN" del doc.

TU TRABAJO: el UI kit "Dulce v2" + el shell de navegación.
- Componentes en `packages/mobile/src/components/ui/**`: AppBar (gradiente rosa + luz radial), CostCard (hero con "costo en vivo" + dot verde pulsante), CostCompositionBar ⭐, ListRow, SubRecipeCard, BottomNav (5 items + FAB central elevado), FAB, PrimaryButton, Badge/Pill, SearchBar, CategoryChips, BottomSheet con steppers. Mobile-first (320px+), touch ≥44px.
- Theme helper en `packages/mobile/src/theme/**` que exponga tokens + sombras mapeadas a RN.
- Shell de nav en `packages/mobile/src/app/_layout.tsx` + bottom-nav, con las secciones del dominio (Inicio, Insumos, Recetas, Productos, Pedidos, Más) como rutas PLACEHOLDER (las pantallas reales las hacen otros tracks).

REGLAS (críticas):
- Tocás SOLO `packages/mobile/src/components/ui/**`, `packages/mobile/src/theme/**`, y el `_layout`/nav. NO toques pantallas de dominio (otros tracks), ni lib/, ni el backend, ni el schema.
- NO corras `drizzle-kit`. Commits chicos en la rama del worktree.
- Si cambiás algo en `packages/shared`, corré `npm run sync:shared` (la copia no se auto-actualiza).

Empezá por tokens→RN + 2-3 componentes núcleo (AppBar, CostCard, CostCompositionBar), verificando con `npm run web`.
```

---

## T3 · Auth flow (E2)

```
Sos un track paralelo de ValuBakery v2 (monorepo, worktree propio). Trabajás SOLO en el flujo de autenticación y cuentas (MULTI-TENANT).

SETUP: en la raíz `npm install`; copiá el `.env.local` del repo principal (tiene DATABASE_URL al Postgres local 5434 y AUTH_SECRET) — o pedíselo al founder. La DB ya tiene las 26 tablas. Para mobile: `cd packages/mobile && npm install && npm run sync:shared`.

CONTEXTO (leé primero): `docs/backlog.md` → épica **E2 "Identidad y cuentas"** + la sección "Arquitectura transversal: multi-tenancy"; `docs/data-model.md` (tablas businesses/users/business_members/invitations/password_reset_tokens).

EL CIMIENTO YA DEJÓ EL PATRÓN (usalo, NO lo reimplementes): `lib/auth/jwt.ts` (signAccessToken/verifyAccessToken, JWT bearer), `lib/auth/guards.ts` (requireActiveUser→{userId,businessId,role}, requireRole), `lib/http.ts` (jsonOk/jsonError/parseBody), `lib/db/scope.ts` (scoped() multi-tenant), `packages/shared/contracts/auth.ts` (registerInput/loginInput/...), `packages/mobile/src/lib/api.ts` (apiFetch).

TU TRABAJO (E2):
- Backend `app/api/v1/auth/**`: register (crea user + business + business_member(owner) en transacción, hash bcryptjs, emite JWT con signAccessToken), login (valida credencial → JWT), recuperación de contraseña (Resend; en dev logueá el link a consola), invitaciones de employees.
- Lógica en `lib/auth/**` devolviendo uniones discriminadas {ok}|{error}.
- Pantallas mobile `packages/mobile/src/app/(auth)/**`: registro, login, recuperación; guardar el token en expo-secure-store; `apiFetch` manda el bearer en Authorization.
- Roles owner/employee; el employee SOLO accede a ingredientes y recetas (enforced en guards + nav). Registro ABIERTO (cada user crea su negocio).

REGLAS (críticas):
- Tocás SOLO `lib/auth/**`, `app/api/v1/auth/**`, `packages/mobile/src/app/(auth)/**`. Podés EXTENDER `packages/shared/contracts/auth.ts`. NO toques otros módulos, ni el schema, ni `schema/index`. NO corras `drizzle-kit generate` (el schema ya está migrado).
- Commits chicos en la rama del worktree.

Verificá: register/login con curl o desde la app (backend con `npm run dev` en la raíz); `npm test` para los tests de auth. Empezá leyendo E2 + el patrón del cimiento y proponé el flujo antes de codear.
```

---

# Ronda B — dominio (con T1 + T2 + T3 ya en main)

Módulos de dominio, cada uno un *vertical slice* (contrato → backend → pantallas) en carpetas disjuntas. Épicas: **E5 Insumos+compras (T4)**, **E6 Recetario (T5)**, **E7 Productos (T6)**.

```bash
git worktree add ../valu-insumos   -b track/insumos
git worktree add ../valu-recetas   -b track/recetas
git worktree add ../valu-productos -b track/productos
```

> **Aprendizaje de la Ronda A:** las sesiones no usaron las ramas `track/*` (el UI quedó sin mergear). Cada prompt pide **mergear a `main` al terminar** (o avisar el nombre de la rama).

## T4 · Insumos y compras (E5)

```
Sos un track paralelo de ValuBakery v2 (monorepo, worktree propio). Trabajás SOLO en el módulo de Insumos y compras: vertical slice (contrato + backend + pantallas).

SETUP: en la raíz `npm install`; copiá el `.env.local` del repo principal (DATABASE_URL al Postgres local 5434 + AUTH_SECRET) y asegurate de que corra el contenedor (`docker start valubakery-pg`). Para mobile: `cd packages/mobile && npm install --install-links`. Backend con `npm run dev`.

CONTEXTO (leé primero): docs/backlog.md → épica E5 "Insumos y compras"; docs/data-model.md + lib/db/schema/supplies.ts (tablas supply_categories, supplies, purchases, purchase_items, supply_price_history, stock_movements — YA existen, solo las consumís). Patrón del cimiento: lib/auth/guards.ts (requireActiveUser → {userId,businessId,role}), lib/http.ts (jsonOk/jsonError/parseBody), lib/db/scope.ts (scoped() multi-tenant), app/api/v1/me/route.ts (endpoint ejemplo). Front: UI kit en packages/mobile/src/components/ui (AppBar, ListRow, SearchBar, CategoryChips, PrimaryButton, BottomSheet, Stepper, Badge) + apiFetch + useSession.

TU TRABAJO (E5):
- Contrato `packages/shared/contracts/supplies.ts` (Zod in/out). CREALO (no existe aún).
- Backend `lib/supplies/**` (lógica con uniones {ok}|{error}, TODO scopeado por businessId) + endpoints `app/api/v1/supplies/**` y `app/api/v1/purchases/**`: CRUD de insumos, categorías predefinidas editables, registrar compra (actualiza el precio del insumo + historial), stock SOLO para packaging.
- Pantallas `packages/mobile/src/app/(tabs)/insumos/**` (reemplazá el placeholder insumos.tsx): lista con SearchBar + CategoryChips, alta/edición, detalle con historial de precio. Programá contra el contrato.

REGLAS (críticas): tocás SOLO lib/supplies/**, app/api/v1/supplies/**, app/api/v1/purchases/**, packages/mobile/src/app/(tabs)/insumos* y CREÁS packages/shared/contracts/supplies.ts. NO toques el schema, schema/index, (tabs)/_layout.tsx, otros módulos ni el UI kit. NO corras drizzle-kit generate. NO agregues dependencias nuevas.
ENTREGA: commits chicos; al cerrar cada historia MERGEÁ a main (o avisá tu rama). Verificá con curl/app + `npm test` + tsc en mobile. Proponé el contrato y los endpoints antes de codear.
```

## T5 · Recetario (E6)

```
Sos un track paralelo de ValuBakery v2 (monorepo, worktree propio). Trabajás SOLO en el módulo de Recetario: vertical slice (contrato + backend + pantallas).

SETUP: igual que los demás (npm install en raíz; .env.local; docker start valubakery-pg; cd packages/mobile && npm install --install-links; backend con npm run dev).

CONTEXTO (leé primero): docs/backlog.md → épica E6 "Recetario"; docs/data-model.md + lib/db/schema/recipes.ts (recipes [yield, kind base/final], recipe_ingredients, recipe_components recursivo — YA existen). El MOTOR DE COSTEO ya está: `packages/shared/costing` (recipeCost, conversiones, ciclos, desglose) — usalo para el costo en vivo, NO recalcules a mano. Patrón backend (guards/http/scope) + UI kit + apiFetch/useSession como en los otros tracks.

TU TRABAJO (E6):
- Contrato `packages/shared/contracts/recipes.ts` (Zod in/out). CREALO.
- Backend `lib/recipes/**` + endpoints `app/api/v1/recipes/**`: CRUD de recetas, ingredientes (insumos), sub-recetas (componentes recursivos), rendimiento/merma. Todo scopeado por businessId. El costo lo calcula `packages/shared/costing`.
- Pantallas `packages/mobile/src/app/(tabs)/recetas/**` (reemplazá el placeholder recetas.tsx): lista, editor de receta con CostCard "costo en vivo" + CostCompositionBar, agregar ingrediente/sub-receta vía BottomSheet+Stepper.

REGLAS (críticas): tocás SOLO lib/recipes/**, app/api/v1/recipes/**, packages/mobile/src/app/(tabs)/recetas* y CREÁS packages/shared/contracts/recipes.ts. Consumís (read-only) packages/shared/costing + el UI kit. NO toques schema, schema/index, (tabs)/_layout.tsx, otros módulos. NO drizzle-kit generate. NO deps nuevas.
ENTREGA: commits chicos; al cerrar cada historia MERGEÁ a main (o avisá tu rama). Verificá: curl/app + npm test + tsc mobile. Proponé contrato + endpoints antes de codear.
```

## T6 · Productos y precios (E7)

```
Sos un track paralelo de ValuBakery v2 (monorepo, worktree propio). Trabajás SOLO en el módulo de Productos y precios: vertical slice (contrato + backend + pantallas).

SETUP: igual que los demás (npm install; .env.local; docker start valubakery-pg; cd packages/mobile && npm install --install-links; backend npm run dev).

CONTEXTO (leé primero): docs/backlog.md → épica E7 "Productos y precios"; docs/data-model.md + lib/db/schema/products.ts (products [pricing_mode markup/margin], product_presentations [tamaños/quota], presentation_recipes, presentation_supplies — YA existen). El MOTOR DE COSTEO `packages/shared/costing` ya calcula productCost (capas insumos+packaging+labor+overhead) y suggestedPrice (markup/margen + redondeo) — usalo. Patrón backend + UI kit + apiFetch/useSession.

TU TRABAJO (E7):
- Contrato `packages/shared/contracts/products.ts` (Zod in/out). CREALO.
- Backend `lib/products/**` + endpoints `app/api/v1/products/**`: CRUD de productos, presentaciones (tamaños), composición (recetas + insumos/packaging), mano de obra y overhead, modo de precio (markup/margen) y precio sugerido. Scopeado por businessId. Costo y precio vía `packages/shared/costing`.
- Pantallas `packages/mobile/src/app/(tabs)/productos/**` (reemplazá el placeholder productos.tsx): lista, editor con desglose de costo (CostCard + CostCompositionBar), control de precio/margen, presentaciones.

REGLAS (críticas): tocás SOLO lib/products/**, app/api/v1/products/**, packages/mobile/src/app/(tabs)/productos* y CREÁS packages/shared/contracts/products.ts. Consumís (read-only) packages/shared/costing + UI kit. NO toques schema, schema/index, (tabs)/_layout.tsx, otros módulos. NO drizzle-kit generate. NO deps nuevas.
ENTREGA: commits chicos; al cerrar cada historia MERGEÁ a main (o avisá tu rama). Verificá: curl/app + npm test + tsc mobile. Proponé contrato + endpoints antes de codear.
```
