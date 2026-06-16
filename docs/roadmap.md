# ValuBakery v2 — Roadmap de construcción (MVP)

> El **qué** está en [`backlog.md`](backlog.md). Esto es el **orden de ataque**: qué se construye primero, respetando dependencias.

## Cómo se construye

- **Cimientos primero**, luego el **motor de costeo** (puro), luego **auth/multi-tenant**, y de ahí los **módulos** en orden de dependencia.
- Cada módulo (E5–E10) es un **vertical slice**: `schema (Drizzle) → service layer → API v1 → pantallas de la app (Expo) → tests`. Se entrega funcionando de punta a punta antes de pasar al siguiente.
- **E14 (testing + seguridad multi-tenant) es transversal**: corre en cada sprint, no es un sprint aparte. La **migración de datos** y la **publicación en stores** son el sprint final.
- **Cliente = app nativa** (Expo); **backend = Next.js API**. No hay UI web en el MVP (diferida).

## Sprints

| # | Épica | Qué se construye | Entregable |
|---|---|---|---|
| **0** | E1 | Monorepo (Next API + `shared` + Expo), Neon/Drizzle, Auth base, CI, EAS, shell de la app + login | App abre, se conecta al backend, desplegada a $0 |
| **1** | E4 | Motor de costeo en `packages/shared/costing` (unidades, fórmulas, pricing, desglose) + **tests 100%** | El corazón, puro y testeado (incluye el test del bug ×1000) |
| **2** | E2 | Auth Credentials + multi-tenant (negocios, owner/employee, invitaciones, recuperación) + pantallas | Registro/login; negocio aislado por `business_id` |
| **3** | E5 | Insumos + compras (schema → service → API → pantallas) | Carga insumos y compras; costo derivado de la compra |
| **4** | E6 | Recetario (recetas, sub-recetas, rendimiento, merma, costo en vivo) | Arma recetas y ve el costo al instante |
| **5** | E7 | Productos (presentaciones, composición, mano de obra, overhead, pricing, alertas) | Define lo que vende y a qué precio |
| **6** | E8 | Pedidos (clientes, estados producción/pago, señas, agenda, lista de producción) | Gestiona pedidos de punta a punta |
| **7** | E9 | Eventos (fechas especiales, boxes, cupo, calendario, duplicar) | Campañas temáticas (Día de la Madre, etc.) |
| **8** | E10 | Gastos y rentabilidad (dashboard, reportes, margen real vs teórico) | Ve cuánto gana de verdad |
| **9** | E14.1 + cierre | Migración híbrida de datos del viejo + hardening (seguridad, observabilidad, performance) + **publicar en stores** | MVP en producción con los datos reales de Valu |

## Notas

- **Camino crítico:** E1 → (E4 ∥ E2) → E5 → E6 → E7 → E8 → E9 → E10 → migración/cierre.
  - **E4 y E2 son independientes** entre sí (ambos solo dependen de E1): con dos manos, van en paralelo.
  - E4 va temprano a propósito: es puro, no depende de DB ni UI, y **todo lo demás lo usa** — fijar las fórmulas correctas antes evita retrabajo.
- **Cada sprint de módulo** repite el mismo patrón (vertical slice), así que la velocidad sube a medida que se asienta el molde.
- **Transversal (E14):** unit del motor (sprint 1), tests de scoping multi-tenant en cada módulo, E2E de los flujos clave; migración + publicación en el sprint 9.
- **Diferidas post-MVP:** E3 (diseño fino), E11 (catálogo público), E13 (PWA). Se retoman después del lanzamiento.
- Los sprints son **hitos ordenados, no plazos fijos**.
