/**
 * Motor de costeo de ValuBakery v2 (E4). Package puro de TypeScript: sin DB, sin
 * Ui, determinístico, corre en server y cliente. El service layer mapea
 * Drizzle → estos tipos y usa estas funciones; congela los resultados como
 * snapshots al confirmar una venta.
 *
 * Superficie pública del módulo (los consumidores importan de
 * "@valubakery/shared/costing").
 */

export {
  type Dimension,
  type Quantity,
  type Unit,
  convert,
  dimensionOf,
  toBase,
  unitDef,
} from "./units";

export { type Money, addCents, cents, roundCents } from "./money";

export {
  type CostingErrorCode,
  type CostingErrorDetails,
  type Result,
  CostingError,
  tryCosting,
} from "./errors";

export type {
  ComponentCost,
  Labor,
  LineCost,
  MarginAlert,
  MarginThresholds,
  Overhead,
  PackagingLine,
  PriceCost,
  Pricing,
  Product,
  ProductCost,
  ProductRecipeLine,
  Recipe,
  RecipeComponent,
  RecipeCost,
  RecipeLine,
  Rounding,
  Supply,
  UnitCost,
  Yield,
} from "./types";

export {
  componentCost,
  costOf,
  costRecipe,
  lineCost,
  recipeCost,
} from "./recipe";
export { productCost } from "./product";
export { applyRounding, marginStatus, suggestedPrice } from "./pricing";
