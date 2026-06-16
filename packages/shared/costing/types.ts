/**
 * Tipos puros del dominio de costeo (E4). El motor opera sobre estos tipos, no
 * sobre las tablas Drizzle: el service layer mapea DB → estos tipos.
 *
 * Dinero en centavos enteros (`Money`). Cantidades con unidad de primera clase.
 */

import type { Money } from "./money";
import type { Quantity } from "./units";

// ─── Insumos y costo unitario ────────────────────────────────────────────────

/**
 * Costo de un insumo como "tantos centavos por tanta cantidad". Exacto y sin
 * float: modela "bolsa de 25 kg a $X" o el `current_cost_cents`/unidad base de
 * la DB ({ cents, per: { value: 1, unit: base_unit } }).
 */
export interface UnitCost {
  cents: Money;
  per: Quantity;
}

export interface Supply {
  id: string;
  name: string;
  /** Sin costo → MISSING_PRICE al costear (nunca 0 silencioso). */
  unitCost?: UnitCost;
  /** Merma por defecto del insumo (0..1); las recetas la heredan. */
  defaultWastePct?: number;
}

// ─── Recetas (recursivo) ─────────────────────────────────────────────────────

export interface RecipeLine {
  supply: Supply;
  qty: Quantity;
  /** Override de merma; undefined → hereda supply.defaultWastePct ?? 0. */
  wastePct?: number;
}

export interface RecipeComponent {
  recipe: Recipe;
  /** Cuánto se usa de la sub-receta, en una unidad de su dimensión de rendimiento. */
  qty: Quantity;
}

/** Rendimiento de una receta: cuánto produce (peso, volumen o unidades). */
export type Yield = Quantity;

export interface Recipe {
  id: string;
  name: string;
  /** Rendimiento (peso/volumen/unidades). value > 0, si no → ZERO_YIELD. */
  yield: Yield;
  /** Tiempo de preparación del batch. Dato del dominio; el motor no lo prorratea a labor. */
  prepMinutes?: number;
  /** Merma global de la receta (evaporación, recortes) como recargo. */
  wastePct?: number;
  lines: RecipeLine[];
  components: RecipeComponent[];
}

// ─── Productos y precios ─────────────────────────────────────────────────────

export interface ProductRecipeLine {
  recipe: Recipe;
  /** Cuánto de la receta entra al producto (en unidad de su rendimiento). */
  qty: Quantity;
}

export interface PackagingLine {
  supply: Supply;
  qty: Quantity;
}

export interface Labor {
  /** Minutos de armado/decorado de la presentación. */
  minutes: number;
  hourlyRateCents: Money;
}

export interface Overhead {
  /** % sobre (insumos + packaging + mano de obra). 0.15 = 15%. */
  pct: number;
}

export type Pricing =
  | { mode: "markup"; value: number } // value ≥ 0 ; precio = costo × (1 + value)
  | { mode: "margin"; value: number }; // value ∈ [0,1) ; precio = costo / (1 − value)

export interface Rounding {
  /** Paso de redondeo en centavos (ej. 5000 = redondear a $50). */
  step: number;
  mode?: "nearest" | "up" | "down"; // default "nearest"
}

/** Estado del margen de un producto, para alertas (E4 "alertas de margen"). */
export type MarginAlert = "ok" | "low" | "negative";

export interface MarginThresholds {
  /** Margen mínimo deseado (fracción, ej. 0.3 = 30%). Por debajo → "low". */
  lowMarginPct: number;
}

export interface Product {
  id: string;
  name: string;
  recipes: ProductRecipeLine[];
  packaging: PackagingLine[];
  labor: Labor;
  overhead: Overhead;
  pricing: Pricing;
  rounding?: Rounding;
}

// ─── Desglose explicable (árbol) ─────────────────────────────────────────────

export interface LineCost {
  supplyId: string;
  name: string;
  qty: Quantity;
  /** Cantidad con merma aplicada (lo que realmente se paga). */
  effectiveQty: Quantity;
  wastePct: number;
  cost: Money;
}

export interface ComponentCost {
  recipeId: string;
  name: string;
  /** Cantidad usada (tal cual vino). */
  qty: Quantity;
  /** Fracción del batch de la hija (qty / yield). */
  fraction: number;
  /** Costo del batch completo de la hija. */
  childTotal: Money;
  /** childTotal × fraction. */
  cost: Money;
  breakdown: RecipeCost;
}

export interface RecipeCost {
  recipeId: string;
  name: string;
  yield: Yield;
  ingredients: LineCost[];
  components: ComponentCost[];
  /** Ingredientes + sub-recetas, antes de merma de receta. */
  subtotal: Money;
  wastePct: number;
  /** Recargo por merma de receta. */
  wasteAmount: Money;
  /** subtotal + wasteAmount. */
  total: Money;
  /** Costo por unidad de rendimiento (yield.unit). Informativo. */
  costPerYieldUnit: Money;
}

export interface ProductCost {
  productId: string;
  name: string;
  /** Cada receta del producto, prorrateada, con su árbol. */
  recipes: ComponentCost[];
  packaging: LineCost[];
  labor: { minutes: number; hourlyRateCents: Money; cost: Money };
  overhead: { pct: number; base: Money; cost: Money };
  layers: {
    ingredients: Money;
    packaging: Money;
    labor: Money;
    overhead: Money;
  };
  totalCost: Money;
  price?: PriceCost;
}

export interface PriceCost {
  mode: "markup" | "margin";
  value: number;
  cost: Money;
  /** Precio antes de redondeo. */
  rawPrice: Money;
  /** Precio final (redondeado). */
  price: Money;
  rounding?: Rounding;
  /** price − cost. */
  profit: Money;
  /** (price − cost) / cost. Fracción (0.5 = 50%). */
  markupPct: number;
  /** (price − cost) / price. Fracción (0.4 = 40%). */
  marginPct: number;
}
