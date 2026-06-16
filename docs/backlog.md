# ValuBakery v2 — Backlog (épicas → historias → tareas)

> Documento vivo. Se construye **épica por épica**, validando cada una antes de pasar a la siguiente.

## Contexto

Reescritura de ValuBakery (hoy monolito Blazor Server .NET 6 de costeo de repostería) replicando el **molde del proyecto Ronda**:

- **Monorepo de 3 piezas**: raíz **Next.js 16** (web + backend API) · `packages/shared` (código puro: contratos Zod, design tokens, **motor de costeo**) · `packages/mobile` (app **Expo** nativa).
- **Drizzle + Neon Postgres** · **Auth.js v5** (usuario/contraseña, **multi-tenant**) · **Tailwind v4** · **Vitest + Playwright** · deploy **Vercel** · Node 22.
- **Costo $0** (Vercel + Neon + free tiers). Único costo ineludible: cuentas de tiendas si se publica la app nativa (Apple $99/año, Google $25).
- **Alcance**: suite completa (costeo + ventas + eventos + gastos + catálogo público), por fases.

## Supuestos (validar)

1. **Multi-tenant** ✅ confirmado: cada persona que se registra (registro abierto) crea su propio negocio y es `owner`; suma `employee`s por invitación; cada negocio ve solo sus datos (`business_id` en todo el modelo). Se puede arrancar usando un único negocio.
2. **MVP = Fases 0 y 1** (cimientos + costeo completo). El resto, fases siguientes.
3. **Se rediseña el dominio del viejo donde haga falta** (libertad total del founder para construir un mejor sistema): se conserva la recursividad receta→variante→componente, pero el **motor de costeo se rediseña** (rendimiento/yield, costo en capas, pricing claro, desglose explicable) — ver E4. Se corrige el bug de costeo del viejo (`ProductMaterialDto.GetTotal` no convertía unidades → inflaba ×1000/×100).

## Convención

- **Épica** `EN` → **Funcionalidades** (lo que el sistema hace para el usuario).
- Estado de épica: ✅ desglosada · 🟡 en desglose · ⬜ pendiente.
- **Tipo de épica:** *funcional* (define qué hace el sistema) o *habilitador* técnico (soporte: **E1** Fundaciones, **E3** Diseño/shell, **E14** Calidad/datos — quedan escuetos). El backlog se centra en las **funcionales**.
- **El prototipo .NET es solo referencia** — donde algo no convence, se cambia. Las épicas describen el **qué**; el **cómo** técnico se decide al implementar.

## Principios transversales

### Multi-tenancy

ValuBakery v2 es **multi-tenant**. Reglas que aplican a **todas** las épicas (por eso no se repite `business_id` en cada tarea):

- **`businesses`** (el negocio/tenant) + **`business_members`** (`business_id`, `user_id`, `role`) modelan la pertenencia. Un user puede ser `owner` de su negocio y, por invitación, `employee` de otro.
- **Toda tabla de dominio lleva `business_id`** (ingredients, materials, recipes, products, orders, events, expenses, …) con índice. El aislamiento es por negocio.
- **Scoping en el service layer**: cada query filtra por el `business_id` de la sesión. Un helper (`withBusiness(session)`) inyecta el `business_id` para que ningún query lo olvide (un olvido = fuga de datos entre negocios). Defensa en profundidad opcional: RLS en Postgres.
- **`requireActiveUser()`** devuelve `{ userId, businessId, role }`; los guards (`requireRole("owner")`) se basan en esto.
- **Registro abierto** = crear `user` + `business` + `business_member(owner)` en una transacción. **Employees** entran por **invitación** a un negocio existente.

### Mobile

La app **se diseña para el celular** — es la pantalla primaria (la repostera gestiona desde la cocina). La web (Next.js/PWA) es **mobile-first** y la nativa (Expo) es mobile por naturaleza; el **desktop es secundario** (a lo sumo el catálogo público y algún reporte). El sistema de diseño fino (**E3**) se difiere, pero toda UI que se construya antes asume **layout mobile** sobre un shell mínimo.

## Mapa de épicas

| ID | Épica | Objetivo | Fase | Depende de | Estado |
|---|---|---|---|---|---|
| **E1** | Fundaciones del monorepo | Topología molde-Ronda, Drizzle+Neon, CI y deploy a Vercel — esqueleto online a $0 | 0 | — | ✅ |
| **E2** | Identidad y cuentas | Registro/login usuario+contraseña, negocios multi-tenant, roles e invitaciones | 0 | E1 | ✅ |
| **E3** | Sistema de diseño y shell | Tokens en `shared`, componentes `ui`, layouts/route groups, navegación, tema (**mobile**) | 0 | E1 | ⏸️ diferida |
| **E4** | Costeo y precios | Costo real de recetas/productos (rendimiento, merma, mano de obra) y precio sugerido con desglose | 1 | E1 | ✅ |
| **E5** | Insumos y compras | Catálogo único (comestibles + packaging) + registro simple de compras que deriva costo/stock y alimenta el control de gastos | 1 | E4 | ✅ |
| **E6** | Recetario | Recetas con ingredientes y sub-recetas, rendimiento, merma, tiempo y costo en vivo | 1 | E4, E5 | ✅ |
| **E7** | Productos y precios | Producto = recetas + packaging + mano de obra + overhead; precio sugerido con desglose y alertas de margen | 1 | E4, E6 | ✅ |
| **E8** | Clientes y pedidos | Clientes + pedidos de punta a punta (ítems, estados, pagos/señas, entrega, margen real) | 2 | E7 | ✅ |
| **E9** | Eventos (fechas especiales) | Propuestas/boxes para fechas clave (Día de la Madre, etc.): armarlas, tomar pedidos y ver el resultado | 2 | E7, E8 | ✅ |
| **E10** | Gastos y rentabilidad | Gastos (compras de E5 + otros) + reportes de rentabilidad (producto/evento/mes) y dashboard | 2 | E5, E8, E9 | ✅ |
| **E11** | Catálogo público | Vitrina del negocio desde la DB (productos + campañas de evento) + pedido/consulta online; pago MP diferido | 3 | E7, E9 | ⏸️ fuera de MVP |
| **E12** | App móvil nativa | **Cliente principal del MVP**: app Expo (iOS + Android) con toda la gestión, vía API `v1` | MVP | E2 | ✅ |
| **E13** | PWA y notificaciones | PWA web (no aplica al MVP nativo; el push nativo está en E12) | 3 | E3, E8 | ⏸️ fuera de MVP |
| **E14** | Calidad, datos y operación | Migración de datos del viejo + testing + seguridad multi-tenant + observabilidad + performance | Transversal | continuo | ✅ |

---

## Fase 0 — Cimientos

### E1 · Fundaciones del monorepo ✅

> **Objetivo:** repo con la topología del molde de Ronda, DB Neon conectada, migraciones y CI en verde, y un esqueleto desplegado en Vercel a costo $0.

**E1.1 — Topología del monorepo**
- [ ] Inicializar repo + **Next.js 16** en la raíz como **backend/API** (App Router, TS strict; el shell web es diferido — el cliente es la app nativa)
- [ ] Crear `packages/shared` con su `package.json` (`@valubakery/shared`, `type: module`, private) y `tsconfig`
- [ ] Crear `packages/mobile` (**Expo + Expo Router**) — el **cliente principal del MVP** — con alias a `@valubakery/shared`
- [ ] Path aliases en `tsconfig` raíz: `@/*` y `@valubakery/shared/*`
- [ ] `.nvmrc` (Node 22) + scripts base (`dev`, `build`, `lint`, `typecheck`, `test`)
- [ ] **Decisión:** npm/pnpm **workspaces** vs path-aliases puros (Ronda usa aliases; se recomienda workspaces — menos fricción que el alias de Babel)

**E1.2 — Base de datos (Drizzle + Neon)**
- [ ] Crear proyecto **Neon** (free) y cargar `DATABASE_URL` en `.env.local`
- [ ] `lib/db/index.ts` con driver dual (`neon-http` en prod / `postgres-js` local), `casing: snake_case`
- [ ] `drizzle.config.ts` + scripts `db:generate` / `db:migrate` / `db:studio`
- [ ] `lib/db/schema.ts` inicial (tabla `users`) + primera migración aplicada
- [ ] `scripts/migrate.ts` (aplicar migraciones con `dotenv`)

**E1.3 — Tooling y calidad**
- [ ] ESLint (`eslint-config-next`) strict en `eslint.config.mjs`
- [ ] **Husky + lint-staged** (pre-commit: `eslint --fix --max-warnings=0`)
- [ ] `tsconfig` strict + script `typecheck` (`tsc --noEmit`)
- [ ] **Vitest** configurado + 1 test smoke; **Playwright** base (E2E mínimo; visual-regression diferido)

**E1.4 — CI/CD y deploy**
- [ ] `.github/workflows/ci.yml`: install → typecheck → lint → test → build
- [ ] `.github/workflows/migrate.yml`: migraciones a Neon en deploy
- [ ] Conectar repo a **Vercel** (free) + env vars + deploy automático en push (backend/API)
- [ ] **EAS Build** (Expo) para los binarios iOS/Android de `packages/mobile`
- [ ] Verificar esqueleto online a $0

**E1.5 — Entorno y secretos**
- [ ] `.env.local.example` con todas las claves (sin valores)
- [ ] Validación de env al boot (`instrumentation.ts`)
- [ ] `.gitignore` correcto — lección del proyecto viejo (no commitear credenciales)

### E2 · Identidad y cuentas ✅

> **Objetivo:** registro/login con **usuario y contraseña**, **negocios multi-tenant** con roles `owner`/`employee`, invitaciones y recuperación por email. Auth **real** desde el día uno (el viejo tenía `valu`/`bacalao` hardcodeado).
>
> **Decisiones resueltas:** roles `owner`/`employee` · **registro abierto** (crea negocio) · **employee solo accede a ingredientes y recetas** (no productos/pedidos/eventos/gastos, ni precios/márgenes, ni gestión de miembros).

**E2.1 — Auth.js v5**
- [ ] Instalar `next-auth@5` + `@auth/drizzle-adapter`
- [ ] Tablas de auth (`users`, `accounts`, `sessions`, `verificationTokens`) con Drizzle
- [ ] **Credentials provider** (usuario/contraseña) con `session.strategy: "jwt"`
- [ ] Hash de contraseña con **bcrypt/argon2** (`passwordHash` en `users`)
- [ ] `lib/auth.ts` + sesión extendida con `{ userId, businessId, role }`

**E2.2 — Negocios y pertenencia (multi-tenant)**
- [ ] Tablas `businesses` y `business_members` (`business_id`, `user_id`, `role`)
- [ ] `lib/auth-guards.ts`: `requireActiveUser()` → `{ userId, businessId, role }` + helper `withBusiness(session)`
- [ ] **Decisión:** ¿un user puede pertenecer a varios negocios? → si sí, selector de negocio activo

**E2.3 — Registro abierto**
- [ ] Form (usuario, email, contraseña, **nombre del negocio**) con validación Zod (contrato en `shared`)
- [ ] Server action **transaccional**: crea `user` + `business` + `business_member(owner)`
- [ ] Validar unicidad de username/email; errores con uniones discriminadas `{ ok, error }`
- [ ] Onboarding mínimo del negocio (nombre, moneda ARS por defecto)

**E2.4 — Login y sesión**
- [ ] Página `/login` en `(public)` con form usuario+contraseña
- [ ] `signIn` Credentials + manejo de error (credenciales inválidas)
- [ ] Logout · redirect post-login con `?next=` · sesión con `businessId`+`role`

**E2.5 — Recuperación de contraseña por email**
- [ ] Configurar **Resend** (free) + `RESEND_API_KEY`
- [ ] Token de reseteo (`passwordResetTokens`) + email con link
- [ ] Página de reseteo + validación de token (expira, un solo uso); en dev, log a consola

**E2.6 — Invitaciones de employees**
- [ ] El `owner` invita por email/código a su negocio → crea `business_member(employee)`
- [ ] Página de aceptar invitación (token con expiración)
- [ ] Gestión de miembros (listar, revocar acceso)

**E2.7 — Roles, permisos y protección de rutas**
- [ ] Guards `requireActiveUser()` / `requireRole("owner")`
- [ ] `proxy.ts` (middleware): redirect a `/login` en rutas protegidas
- [ ] Route group `(app)` protegido; `admin/` solo `owner`
- [ ] **Matriz de permisos del `employee`: solo ingredientes y recetas.** Enforced en service layer **y** UI (nav oculta lo no permitido)

**E2.8 — Gestión de cuenta**
- [ ] Ver/editar perfil (nombre, email)
- [ ] Cambiar contraseña (pidiendo la actual)

### E3 · Sistema de diseño y shell ⏸️ DIFERIDA

> **Diferida a pedido del founder** — el diseño fino se hace más adelante. El **requisito mobile** queda fijado en *Principios transversales*. Las épicas de UI (E5+) montan sobre un **shell mínimo mobile**; el pulido (esta épica) se retoma luego. El desglose de abajo ya está hecho para cuando se retome.
>
> **Objetivo (al retomar):** tokens compartidos, componentes `ui` base, layouts y navegación **mobile** — una sola UI (el viejo duplicaba Desktop/Mobile).

**E3.1 — Design tokens (en `shared`)**
- [ ] `packages/shared/design/tokens.ts`: colores (paleta rosa pastel del viejo), tipografía (Poppins/Fredoka o similar), radios, sombras, espaciados
- [ ] Exponer a web: CSS vars en `globals.css` + `@theme` de Tailwind v4
- [ ] Script `check-tokens` en CI para sincronizar tokens↔CSS (como Ronda)
- [ ] (Futuro) consumir los mismos tokens desde el theme de `packages/mobile`

**E3.2 — Componentes `ui` base (`components/ui`)**
- [ ] Button (touch ≥44px, variantes), Input/NumericField, Select, Card, Dialog/Modal, Table, Toast, Skeleton, Spinner/Overlay, Badge, Tabs
- [ ] Accesibilidad (focus visible, labels, roles) + estados loading/empty/error
- [ ] (Opcional) stories en Ladle

**E3.3 — Layouts y route groups**
- [ ] `app/layout.tsx` raíz (fuentes, metadata, theme provider)
- [ ] Route groups `(public)` / `(app)` / `admin`
- [ ] Layout de `(app)` con shell (header + nav + contenido), protegido
- [ ] `loading.tsx` por sección (skeletons tuneados, no flash blanco)

**E3.4 — Navegación y shell de negocio**
- [ ] Nav **responsive** (sidebar en desktop / bottom-nav o drawer en mobile) — una sola UI, sin duplicar
- [ ] Header con **negocio actual** + usuario + logout
- [ ] (Multi-tenant) selector de negocio si el user pertenece a varios
- [ ] Ítems de nav según rol (el `employee` solo ve Ingredientes y Recetas)

**E3.5 — Utilidades de UI**
- [ ] Helpers de formato (moneda ARS, números, fechas) en `shared`
- [ ] Manejo de errores global (error boundary + toasts)
- [ ] Tema claro (modo oscuro diferido)

---

## Fase 1 — Núcleo de costeo (MVP)

### E4 · Costeo y precios ✅

> **Qué hace el sistema:** convierte recetas e insumos en **costos reales** y **precios de venta con criterio**, y muestra dónde se va la plata.

**Funcionalidades**
- [ ] **Costo automático de recetas** — calcula el costo de una receta sumando sus ingredientes; si una receta usa otra (relleno, masa base), suma su parte proporcional.
- [ ] **Rendimiento y costo por porción** — defino cuánto rinde una receta (peso / porciones / unidades) y veo su costo por porción, por unidad o por kilo.
- [ ] **Merma** — contempla el desperdicio: el costo refleja lo que realmente uso, no solo lo que compro.
- [ ] **Costo completo, no solo ingredientes** — puedo sumar mano de obra (mi tiempo) y costos indirectos (gas, luz, amortización) para ver el costo real de producir.
- [ ] **Precio sugerido** — propone un precio según la ganancia que quiero (por markup o por margen) + redondeo a un número "lindo"; el precio final lo ajusto a mano.
- [ ] **Desglose claro** — veo cuánto del precio es ingredientes, packaging, mano de obra y margen ("dónde se va la plata").
- [ ] **Impacto de cambios de precio** — cuando cambia el costo de un insumo, veo cómo afecta mis recetas y productos.
- [ ] **Alertas de margen** — avisa si un producto quedó con margen bajo o negativo.
- [ ] **Costo congelado en la venta** — el costo y precio de un pedido quedan fijos al venderlo (no cambian si después suben los insumos).

> **Cómo** (notas de implementación, no parte del "qué"): motor puro en `packages/shared/costing`, determinístico, corre en server y cliente · dinero en centavos enteros · unidades de primera clase (mata el "/1000" del viejo) · sub-recetas por cantidad física · recursión con detección de ciclos · errores explícitos (no 0 silencioso) · snapshots inmutables. Se corrige el bug ×1000 del prototipo.

**Toca otras épicas:** E5 (costo desde compras/presentación + historial de precios) · E6 (yield + merma + tiempo por receta) · E7 (mano de obra + overhead + pricing) · E8 (snapshot del costeo en la venta).

### E5 · Insumos y compras ✅

> **Qué hace el sistema:** el catálogo único de **todo lo que la repostera compra** —comestibles y packaging— más el **registro simple de compras** que mantiene los costos al día y da control de gastos. **Unifica** los "ingredientes" y "materiales" del viejo: la diferencia es una **categoría**, no dos módulos.

**Funcionalidades**
- [ ] **Catálogo único** — un solo lugar para todo: harina, huevos, chocolate, cajas, cintas, etiquetas. Cada insumo: nombre, unidad y costo.
- [ ] **Categorías** — clasifico los insumos (secos, lácteos, frutas, decoración, **packaging**, etiquetas…) para organizarlos y filtrarlos.
- [ ] **Costo desde la compra / presentación** — cargo cómo lo compro ("bolsa de 25 kg a $X", "rollo de 50 m a $Y") y el sistema calcula solo el **costo por unidad de uso** (g, ml, cm, unidad).
- [ ] **Historial de precios** — cada cambio de costo queda registrado; veo la evolución y puedo costear "a la fecha".
- [ ] **Actualización rápida** — cambio el costo de un insumo y se **recalcula todo** lo que lo usa (recetas y productos).
- [ ] **Búsqueda y filtro** — por nombre o categoría.
- [ ] **Dónde se usa** — veo en qué recetas y productos está un insumo (impacto antes de cambiarlo o darlo de baja).
- [ ] **Stock de packaging** — los insumos de categoría *packaging* llevan stock: ingresa al cargar una compra (o ajuste manual) y se **descuenta automáticamente al completar un pedido** (según el packaging de los productos vendidos), con **alerta de stock bajo**. Los comestibles no llevan stock (se compran al momento).
- [ ] **Alta / edición / baja** — gestiono mis insumos (baja lógica si está en uso).

**Decisiones (resueltas)**
- ✅ **Categorías:** set predefinido **editable**.
- ✅ **Stock:** solo para **packaging**, se descuenta al **completar el pedido** (los comestibles no llevan stock).
- ✅ **Uso:** sin restricción dura — cualquier insumo va a receta o packaging; la categoría solo organiza.

**Compras** (sección simple — base del control de gastos)
- [ ] **Registrar una compra** — qué compré (uno o varios insumos), cantidad, precio pagado, fecha y proveedor opcional. Como cargar un ticket.
- [ ] **Deriva todo solo** — actualiza el **costo** del insumo (vigente = **último** o **promedio ponderado**, configurable), suma al **historial de precios** y suma **stock** si es packaging.
- [ ] **Control de gastos** — cada compra cuenta como gasto en insumos; veo **cuánto gasté** por período (se integra con E10).
- [ ] **Alerta de variación de precio** — si un insumo subió fuerte vs la compra anterior (ej. +15%), lo marca y muestra el impacto en los productos que lo usan.
- [ ] **Historial de compras** — todas mis compras, filtrables por fecha / insumo / proveedor.
- [ ] **Qué comprar (reposición)** — sugiere compras: packaging con stock bajo + insumos que faltan para pedidos pendientes.

**Mejoras** — ✅ se suma la **merma por defecto del insumo** (las recetas la heredan sin recargarla). *Opcional/futuro:* proveedores (entidad rica) · importación inicial · foto del insumo.

> **Toca:** E6 (las recetas usan insumos) · E7 (packaging del producto) · E8 (completar un pedido descuenta packaging) · **E10 (las compras alimentan el control de gastos)**.

### E6 · Recetario ✅

> **Qué hace el sistema:** donde la repostera define **cómo hace cada cosa** —sus recetas, lo que llevan y cuánto rinden— y ve el costo al instante.

**Funcionalidades**
- [ ] **Crear recetas** — nombre, categoría (tortas, rellenos, masas, coberturas…).
- [ ] **Ingredientes de la receta** — elijo insumos del catálogo y la cantidad de cada uno, en la unidad que me sirve (g, kg, ml, unidad); costo al instante.
- [ ] **Sub-recetas** — una receta usa otra (la torta usa bizcochuelo + relleno + cobertura); indico cuánto uso (200 g del relleno) y suma su costo proporcional.
- [ ] **Rendimiento** — defino cuánto rinde (1,2 kg / 24 cupcakes / torta de 20 cm) → costo por porción / unidad / kilo.
- [ ] **Merma** — hereda la de sus insumos y puede tener una merma global (evaporación, recortes).
- [ ] **Tiempo de preparación** — alimenta el costo de mano de obra en los productos.
- [ ] **Costo en vivo + desglose** — mientras armo, veo el total, el costo por porción y dónde pesa más.
- [ ] **Escalar receta** — "rinde 24, necesito 60" → recalcula todas las cantidades.
- [ ] **Duplicar receta** · **buscar y categorizar**.

**Decisiones (resueltas)**
- ✅ **Variantes: simplificadas** — cada receta es **independiente**; las versiones (chocolate/vainilla) son recetas separadas que comparten sub-recetas o se duplican. Se elimina el "receta madre → variantes" del viejo.
- ✅ **Procedimiento/pasos** — la receta guarda el procedimiento (texto/pasos), **opcional** por receta.
- ✅ **Foto** de la receta — **opcional**.
- ✅ **Receta base vs final** — cada receta se marca como **base/intermedia** (relleno, masa, cobertura — se usa dentro de otras) o **final** (resultado terminado, del que salen productos). Organiza el recetario y filtra al armar sub-recetas y productos.

> **Toca:** E5 (usa insumos) · E7 (los productos usan recetas) · E4 (motor de costeo).

### E7 · Productos y precios ✅

> **Qué hace el sistema:** define **lo que la repostera vende** y a qué precio —combinando recetas, packaging, su tiempo y los costos indirectos— con precio sugerido y alertas.

**Funcionalidades**
- [ ] **Crear productos** — nombre, categoría, descripción, foto (opcional). Es lo que vendo.
- [ ] **Presentaciones/tamaños** — un producto puede tener varias presentaciones (torta 15/20/25 cm), cada una con su composición, costo y precio.
- [ ] **Composición (por presentación)** — armo cada presentación con **recetas** (cuánto de cada una: 1 bizcochuelo + 300 g de relleno + 200 g de cobertura) y **packaging** (caja, cinta, etiqueta del catálogo de insumos).
- [ ] **Mano de obra** — el tiempo de las recetas + el armado/decorado × tarifa horaria → costo de mi trabajo.
- [ ] **Costos indirectos (overhead)** — sumo un % o monto por gastos generales (gas, luz, amortización).
- [ ] **Costo total + desglose** — recetas + packaging + mano de obra + overhead, mostrando dónde se va la plata.
- [ ] **Precio sugerido** — por markup o margen, con redondeo a número "lindo"; el precio final lo ajusto a mano.
- [ ] **Alertas de margen** — si sube un insumo y el margen queda bajo/negativo, me avisa.
- [ ] **Lista de precios** — panorama de todos mis productos con costo, precio y margen.
- [ ] **Publicar al catálogo** — marco qué productos van a la vitrina pública (E11) y su precio público.
- [ ] **Buscar / categorizar / duplicar**.

**Decisiones (resueltas)**
- ✅ **Tamaños/presentaciones: sí** — cada producto puede tener varias presentaciones (15/20/25 cm), cada una con su composición, costo y precio.
- ✅ **Mano de obra** — tarifa horaria **global del negocio** (configurable), aplicada al tiempo de recetas + armado.
- ✅ **Overhead** — **% sobre el costo** (configurable, con override por producto).

> **Toca:** E6 (usa recetas) · E5 (usa packaging) · E4 (motor de costeo) · E8 (los pedidos venden productos/presentaciones) · E11 (catálogo público).

---

## Fase 2 — Operación comercial

### E8 · Clientes y pedidos ✅

> **Qué hace el sistema:** gestiona los clientes y los pedidos de punta a punta —del encargo a la entrega— sabiendo siempre cuánto se ganó.

**Clientes**
- [ ] **Gestión de clientes** — nombre, contacto/WhatsApp, notas + búsqueda.
- [ ] **Ficha del cliente** — sus pedidos, total comprado, frecuencia.

**Pedidos**
- [ ] **Crear pedido** — cliente + ítems (producto + **presentación** + cantidad) + fecha de entrega + notas (decoración, dedicatoria).
- [ ] **Precio y costo congelados** — al confirmar se guarda el snapshot (precio cobrado + costo del momento) → **margen real** del pedido.
- [ ] **Estados de producción** — pendiente → en preparación → listo → entregado / cancelado.
- [ ] **Pagos** — seña/anticipo + saldo; estado de pago (sin pagar / señado / pagado), **separado** del estado de producción (mejora vs el viejo, que los mezclaba).
- [ ] **Agenda de entregas** — calendario de qué entregar y cuándo + recordatorios.
- [ ] **Descuenta stock de packaging** al completar el pedido (de E5).
- [ ] **Resumen del pedido** — total, seña, saldo, margen; comprobante compartible por WhatsApp.
- [ ] **Buscar/filtrar** pedidos (estado, fecha, cliente).

**Mejora incluida**
- [ ] **Lista de producción** ✅ — junta los pedidos de un día/semana y muestra cuánto hacer de cada producto/receta **+ los insumos a comprar** (se conecta con la lista de compras de E5).

**Decisiones (resueltas)**
- ✅ **Estados separados** producción vs pago.
- ✅ **Señas/anticipos** + saldo.
- ✅ **Lista de producción** — incluida.
- ⬜ **Comprobante por WhatsApp** — opcional/futuro (a confirmar).

> **Toca:** E7 (vende productos/presentaciones) · E5 (descuenta packaging, alimenta lista de compras) · E4 (snapshot de costo) · E10 (rentabilidad) · E13 (recordatorios).

### E9 · Eventos (fechas especiales) ✅

> **Qué hace el sistema:** armás **propuestas especiales (boxes/combos)** para fechas clave —Día de la Madre, del Padre, San Valentín, Navidad, Pascuas…—, las ofrecés y tomás los pedidos para esa fecha. **No es una feria/stand.**

**Armar el evento**
- [ ] **Crear evento** — la ocasión ("Día de la Madre 2026"), su **fecha**, el **período de pedidos** (desde/hasta) y una imagen/tema.
- [ ] **Propuestas / boxes** — los productos especiales del evento. Un "box" es un **producto-combo** (composición de productos/recetas + packaging especial + precio) → **reusa Productos (E7)**: costo, precio, desglose.
- [ ] **Cupo** (opcional) — cuántas unidades puedo hacer, para no sobrevender.

**Vender**
- [ ] **Tomar pedidos del evento** — los clientes encargan los boxes para la fecha (pedido vinculado al evento, entrega en la fecha) → **reusa Pedidos (E8)**.
- [ ] **Ventas anónimas** — registro una venta sin cliente formal.
- [ ] **Publicar la campaña en el catálogo** — las propuestas se muestran en la vitrina pública (E11).

**Resultado**
- [ ] **Planificación** — cuántos boxes hay que hacer para la fecha + insumos a comprar (reusa la lista de producción de E8).
- [ ] **Resultado del evento** — vendidos, ingresos, costos, **ganancia neta** de la campaña; ¿convino?

**Decisiones (resueltas)**
- ✅ **Modo feria / venta rápida** — **fuera de MVP**.
- ✅ **Ventas anónimas** — sí.
- ✅ **El box es un producto de E7** marcado "de evento" (reusa composición/costo/precio).
- ✅ **Cupo de producción** por propuesta — sí.

**Mejoras incluidas** ✅
- [ ] **Calendario de fechas especiales** — fechas AR predefinidas (Madre, Padre, San Valentín, Navidad, Pascuas, Niño, Amigo…) que el sistema **recuerda con anticipación**.
- [ ] **Duplicar evento del año pasado** — clono la campaña con sus boxes para no rehacerla cada año.
- [ ] **Fecha límite de pedidos + cierre automático** — hasta cuándo tomo pedidos; después se cierra la toma.
- [ ] **Cupo en vivo + "últimos disponibles"** — cuántos quedan (a mí y en el catálogo, genera urgencia).

*Descartadas por ahora:* avisar a clientes del año pasado · opciones/personalización del box · comparar eventos.

> **Toca:** E7 (los boxes son productos) · E8 (los pedidos del evento) · E11 (campaña en el catálogo) · E10 (rentabilidad del evento).

### E10 · Gastos y rentabilidad ✅

> **Qué hace el sistema:** registra todos los gastos y te muestra cuánto estás ganando **de verdad**.

**Gastos**
- [ ] **Registrar gastos** — fecha, descripción, monto, categoría (servicios, herramientas, alquiler, marketing…).
- [ ] **Compras de insumos automáticas** — las compras de E5 entran solas como gasto (no las cargás dos veces).
- [ ] **Categorías editables** — insumos, packaging, servicios, equipos, marketing, alquiler, otros.

**Rentabilidad**
- [ ] **Resultado del período** — ingresos (pedidos + eventos) vs gastos → **ganancia neta** del mes.
- [ ] **Rentabilidad por producto** — qué productos dejan más margen (usa los snapshots de E8).
- [ ] **Rentabilidad por evento** — ganancia neta de cada campaña (de E9).
- [ ] **Dashboard** — panorama: ventas, gastos, ganancia, productos top del mes.
- [ ] **Evolución** — ingresos/gastos/ganancia mes a mes.

**Decisiones (resueltas)**
- ❌ **Gastos fijos/recurrentes** — no (se cargan manualmente cada vez).
- ❌ **Punto de equilibrio** — no.
- ✅ **Margen real vs teórico** — sí (lo estimado vs lo real, con gastos y mermas reales).
- ❌ **Exportar** — no por ahora.

> **Toca:** E5 (compras = gastos) · E8 (rentabilidad por pedido) · E9 (rentabilidad por evento) · E4 (snapshots de costo).

---

## Fase 3 — Cara pública y app nativa

### E11 · Catálogo público ⏸️ FUERA DE MVP

> **Fuera del MVP** (decisión del founder) — se retoma post-MVP. El desglose de abajo queda listo para cuando se reanude.
>
> **Qué hace el sistema:** la vitrina pública del negocio —desde la base, no hardcodeada como el viejo— donde los clientes ven los productos y las propuestas de evento, y consultan o piden.

**Vitrina**
- [ ] **Productos publicados** — los que marco "al catálogo" (E7) se muestran con foto, presentaciones y precio público.
- [ ] **Campañas de evento** — las propuestas/boxes del evento activo (E9) destacadas, con la fecha y "últimos disponibles".
- [ ] **Categorías y búsqueda** — el cliente filtra por tipo.
- [ ] **Página del negocio** — logo, descripción, contacto/WhatsApp, zona de entrega y condiciones (anticipación, retiro).

**Pedir**
- [ ] **Pedido/consulta online** — el cliente arma lo que quiere (producto + presentación + cantidad + para cuándo + sus datos) → cae como **pedido pendiente** en E8.
- [ ] **Contacto directo por WhatsApp** — botón para consultar al instante.
- [ ] **Pago/seña con MercadoPago** — *(diferido, post-MVP)* señar/pagar online para reservar.

**Plataforma**
- [ ] **URL propia por negocio** (multi-tenant) — cada negocio su catálogo, compartible por link/WhatsApp.
- [ ] **Mobile-first** — pensado para el celular del cliente.

**Decisiones (resueltas + a definir)**
- [ ] **Pedido/consulta online** que cae como lead en E8 — propuesta: sí.
- ✅ **Pago MercadoPago** — diferido (post-MVP).
- [ ] **URL del catálogo** — subdominio vs path. Propuesta: **path** (`/mi-negocio`) para empezar.

> **Toca:** E7 (productos publicados) · E9 (campañas de evento) · E8 (los pedidos online caen acá).

### E12 · App móvil nativa ✅

> **Qué hace:** lleva toda la gestión (insumos, recetas, productos, pedidos, eventos, gastos) a una app instalable — el **cliente principal del MVP**. No agrega funcionalidades: entrega las de E2–E10 en nativo. La web (Next.js) queda como **backend/API**.

**Capacidades**
- [ ] **App instalable** (iOS + Android) con Expo (`packages/mobile`).
- [ ] **Login y sesión** — auth de E2 con token + refresh (como Ronda).
- [ ] **Todas las pantallas de gestión** — insumos+compras, recetario, productos, pedidos, eventos, gastos — vía **API `v1`**.
- [ ] **Shell nativo** — navegación (Expo Router) + componentes base mobile (diseño mínimo; el fino es E3, diferido).
- [ ] **Cámara/fotos** — fotos de productos y recetas desde la app.
- [ ] **Notificaciones push** — recordatorios de entregas/pedidos (absorbe el push de E13).

**Decisiones (resueltas)**
- ✅ **App nativa = cliente principal del MVP** (web = backend/API).
- ✅ **Plataformas: iOS + Android** (ambas).
- ✅ **Distribución inicial: APK / TestFlight** mientras se desarrolla; stores al madurar.
- ✅ **Offline: no al inicio** (requiere conexión); post-MVP.

> **Toca:** E2 (auth) · E4–E10 (todas las funcionalidades) · la API `v1` del backend.

### E13 · PWA y notificaciones ⏸️ FUERA DE MVP

> **Fuera del MVP.** Con la app nativa como cliente principal (E12), la **PWA web no aplica** y el **push nativo ya vive en E12**. Se retoma si/cuando la web sea un canal de uso (junto al catálogo público).

---

## Transversal

### E14 · Calidad, datos y operación ✅ *(habilitador)*

> **Transversal:** lo que hace que el sistema sea confiable y seguro, y que la repostera pueda **traer sus datos del sistema actual**.

**E14.1 — Migración de datos del sistema viejo** ⭐ — enfoque **HÍBRIDO** (cientos de registros)
- [ ] **Script de extracción + transformación** del .NET/SQL Server: insumos (unifica ingredientes + materiales con categoría), recetas (**aplana** Recipe→Variant en recetas independientes, ej. "Bizcochuelo Chocolate"), sub-recetas, productos con composición, costos. Todo al negocio de Valu (primer tenant).
- [ ] **Completar a mano lo nuevo** (no existe en el viejo): rendimiento/yield, presentaciones (migra 1 por producto), mano de obra/overhead/merma (default 0), categorías de insumos.
- [ ] **Validar** que los costos migrados coincidan con el viejo (salvo el bug ×1000, corregido).

**E14.2 — Testing**
- [ ] **Unit (Vitest)** — el motor de costeo (`packages/shared/costing`) al 100%
- [ ] **Integración** — service layer + DB, con scoping multi-tenant
- [ ] **E2E** — flujos clave en la app (login, cargar insumo, armar receta, costear, tomar pedido)

**E14.3 — Seguridad**
- [ ] **Aislamiento multi-tenant** — scoping por `business_id` en cada query + tests que prueban que un negocio no ve datos de otro
- [ ] Validación Zod en cada endpoint · rate limiting · secretos fuera del repo · hash de contraseñas

**E14.4 — Observabilidad y operación**
- [ ] Errores (Sentry) en backend y app · logs estructurados · **backups** point-in-time de Neon · monitoreo de uptime

**E14.5 — Performance**
- [ ] Índices en la DB (FKs, búsquedas, `business_id`) · evitar N+1 en el árbol de recetas · app fluida (TanStack Query + lazy loading)

> **Toca:** todo (transversal). Crítico: **E14.1 (migración)** condiciona el lanzamiento.
