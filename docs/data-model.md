# ValuBakery v2 — Modelo de datos del MVP

> Artefacto foundational **previo al Sprint 0**. Es el ERD conceptual: entidades, campos clave y relaciones. Se traduce directo al schema Drizzle. El detalle fino (índices, constraints) se ajusta al construir cada módulo.

## Decisiones de modelado transversales

- **Multi-tenant:** `business_id` en **toda** tabla de dominio (con índice). Aislamiento por negocio (scoping en el service layer).
- **Dinero:** enteros en **centavos** (`*_cents`). Nada de floats.
- **Cantidades:** `numeric` + `unit` (enum de unidad base: `g` / `ml` / `unit` / `cm`).
- **Soft-delete:** `deleted_at timestamptz null` + filtro global.
- **Auditoría:** `created_at`, `updated_at` en cada tabla.
- **IDs:** `uuid`. **Casing:** snake_case en DB (Drizzle traduce a camelCase).

---

## 1. Identidad y multi-tenancy (E2)

- **businesses** — `id`, `name`, `created_at`
- **business_settings** — `business_id` (PK/FK), `hourly_rate_cents` (mano de obra), `default_overhead_pct`, `currency='ARS'`, `price_rounding` (ej. 50/100)
- **users** — `id`, `email` (unique), `username` (unique), `password_hash`, `name`, `created_at`
- **business_members** — `business_id`, `user_id`, `role` (`owner`|`employee`), `joined_at` — PK (`business_id`,`user_id`)
- **invitations** — `id`, `business_id`, `email`, `role`, `token`, `expires_at`, `accepted_at`
- **password_reset_tokens** — `id`, `user_id`, `token`, `expires_at`, `used_at`

*(Auth.js con Credentials + JWT: no requiere `sessions`/`accounts`; se evalúa al construir E2.)*

## 2. Insumos y compras (E5)

- **supply_categories** — `id`, `business_id`, `name`, `kind` (`ingredient`|`packaging`)
- **supplies** (insumos) — `id`, `business_id`, `name`, `category_id`, `base_unit`, `current_cost_cents` (por unidad base), `cost_mode` (`last`|`avg`), `default_waste_pct`, `tracks_stock` (bool — true en packaging), `stock_qty`, `low_stock_threshold`, `photo`
- **purchases** — `id`, `business_id`, `date`, `supplier_name` (null), `total_cents`, `note`
- **purchase_items** — `id`, `purchase_id`, `supply_id`, `qty`, `unit` (presentación de compra, ej. bolsa 25 kg), `price_paid_cents` → deriva el costo por unidad base
- **supply_price_history** — `id`, `supply_id`, `cost_cents`, `effective_date`, `source_purchase_id` (null)
- **stock_movements** (packaging) — `id`, `supply_id`, `qty_delta`, `reason` (`purchase`|`order`|`adjustment`), `ref_id`, `created_at`

## 3. Recetario (E6)

- **recipes** — `id`, `business_id`, `name`, `category`, `kind` (`base`|`final`), `yield_qty`, `yield_unit`, `prep_minutes`, `waste_pct`, `instructions` (text, null), `photo` (null)
- **recipe_ingredients** — `id`, `recipe_id`, `supply_id`, `qty`, `unit`, `waste_pct` (null = hereda del insumo)
- **recipe_components** (sub-recetas) — `id`, `parent_recipe_id`, `child_recipe_id`, `qty`, `unit` *(qty en la unidad de rendimiento de la hija)*

## 4. Productos y precios (E7)

- **products** — `id`, `business_id`, `name`, `category`, `description`, `photo`, `published` (bool — catálogo), `pricing_mode` (`markup`|`margin`), `pricing_value`, `event_id` (null = producto normal; set = box de evento)
- **product_presentations** — `id`, `product_id`, `name` (ej. "20 cm"), `labor_minutes`, `overhead_pct` (null = hereda settings), `price_cents` (final, editable), `quota` (null = sin cupo; usado en eventos)
- **presentation_recipes** — `id`, `presentation_id`, `recipe_id`, `qty`, `unit`
- **presentation_supplies** (packaging) — `id`, `presentation_id`, `supply_id`, `qty`, `unit`

## 5. Clientes y pedidos (E8)

- **customers** — `id`, `business_id`, `name`, `whatsapp`, `notes`
- **orders** — `id`, `business_id`, `customer_id` (null = anónimo), `event_id` (null; set = pedido de evento), `delivery_date`, `production_status` (`pending`|`in_progress`|`ready`|`delivered`|`cancelled`), `payment_status` (`unpaid`|`deposit`|`paid`), `deposit_cents`, `total_cents`, `cost_snapshot_cents`, `notes`
- **order_items** — `id`, `order_id`, `product_id`, `presentation_id`, `qty`, `unit_price_cents` (snapshot), `unit_cost_cents` (snapshot)

## 6. Eventos (E9)

- **events** — `id`, `business_id`, `name`, `occasion`, `event_date`, `orders_open_from`, `orders_open_until`, `image`
- *Propuestas/boxes* = `products` con `event_id` set; *cupo* = `product_presentations.quota`; *pedidos del evento* = `orders` con `event_id` set.
- **special_dates** (calendario, seed global AR) — `id`, `name`, `month`, `day` — fechas sugeridas (Madre, Padre, San Valentín, Navidad…). No lleva `business_id` (es catálogo global).

## 7. Gastos y rentabilidad (E10)

- **expense_categories** — `id`, `business_id`, `name`
- **expenses** — `id`, `business_id`, `date`, `description`, `amount_cents`, `category_id`, `source` (`manual`|`purchase`), `source_purchase_id` (null) — *las compras de E5 crean un expense con `source='purchase'`*
- *Rentabilidad* = reportes derivados (queries): ingresos (orders) − gastos (expenses), por producto / evento / mes. Usa los `*_snapshot_cents` de los pedidos. Sin tablas nuevas.

---

## Relaciones clave (resumen)

```
businesses 1─N business_members N─1 users
businesses 1─N {supplies, recipes, products, customers, orders, events, expenses, ...}   (business_id)

purchases 1─N purchase_items N─1 supplies        purchases 1─1 expenses (source='purchase')
supplies 1─N supply_price_history                supplies 1─N stock_movements (packaging)

recipes 1─N recipe_ingredients N─1 supplies
recipes 1─N recipe_components N─1 recipes (parent/child, sub-recetas, anti-ciclo)

products 1─N product_presentations
product_presentations 1─N presentation_recipes N─1 recipes
product_presentations 1─N presentation_supplies N─1 supplies
products N─1 events (event_id, opcional)

customers 1─N orders 1─N order_items N─1 product_presentations
orders N─1 events (event_id, opcional)

expense_categories 1─N expenses
```

## Notas de implementación

- El **motor de costeo** (`packages/shared/costing`) opera sobre tipos propios (no estas tablas); el service layer **mapea** de Drizzle → tipos del motor.
- `cost_snapshot_cents` / `unit_*_snapshot` en pedidos los **produce el motor** al confirmar (congela costo y precio).
- Índices a prever: todo `business_id`; FKs; `supplies(name)`, `orders(delivery_date, production_status)`, `recipe_components(parent_recipe_id)`.
- El detalle final (constraints, enums exactos, índices) se cierra al construir cada módulo en su sprint.
