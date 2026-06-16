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
