/**
 * Costeo de una presentación: arma el `Product` del motor (recetas prorrateadas +
 * packaging + mano de obra + overhead), llama `productCost` (que incluye el
 * precio sugerido) y mapea al DTO. Funciones PURAS — NO recalculan a mano.
 *
 *  - Mermas/overhead/pricing en DB (%) → fracción para el motor.
 *  - Precio final 0 ⇒ "sin precio" (no se marca margen).
 *  - Alerta de margen: umbral fijo (< 20% ⇒ "low"; profit < 0 ⇒ "negative").
 */
import type {
  CostErrorCode,
  MarginAlert,
  PresentationCostBreakdown,
  PresentationCostLine,
  PresentationCostResult,
  PricingMode,
  ProductCostLayers,
} from "@valubakery/shared/contracts/products";
import {
  type CostingErrorCode,
  type Product,
  type Unit,
  cents,
  productCost,
  tryCosting,
} from "@valubakery/shared/costing";
import { type RecipeData, buildRecipeTree, buildSupply } from "./recipe-tree";

/** Umbral fijo de margen "bajo" (configurable). */
export const LOW_MARGIN_THRESHOLD = 0.2;

export interface PresentationLineInput {
  /** Id de la fila (presentation_recipes / presentation_supplies). */
  id: string;
  /** recipeId (recetas) o supplyId (packaging). */
  ref: string;
  qty: number;
  unit: string;
}

export interface PresentationCostInput {
  id: string;
  laborMinutes: number;
  /** Overhead ya resuelto (presentación ?? settings), porcentaje 0..100. */
  overheadPctEffective: number;
  priceCents: number;
  recipes: PresentationLineInput[];
  supplies: PresentationLineInput[];
}

export interface PricingInput {
  mode: PricingMode;
  valuePct: number;
}

export interface SettingsInput {
  hourlyRateCents: number;
  roundingStepCents: number;
}

export interface PresentationCostComputed {
  result: PresentationCostResult;
  recipeCostById: Map<string, number>;
  supplyCostById: Map<string, number>;
}

function mapErrorCode(code: CostingErrorCode): CostErrorCode {
  switch (code) {
    case "MISSING_PRICE":
      return "missing_price";
    case "ZERO_YIELD":
      return "zero_yield";
    case "CYCLE_DETECTED":
      return "cycle";
    case "INCOMPATIBLE_UNITS":
      return "incompatible_units";
    case "UNKNOWN_UNIT":
      return "unknown_unit";
    case "NEGATIVE_VALUE":
      return "negative_value";
    case "INVALID_PRICING":
      return "invalid_pricing";
    default:
      return "error";
  }
}

export function computePresentationCost(
  input: PresentationCostInput,
  pricing: PricingInput,
  settings: SettingsInput,
  data: RecipeData,
): PresentationCostComputed {
  const built = tryCosting(() => {
    const product: Product = {
      id: input.id,
      name: input.id,
      recipes: input.recipes.map((r) => ({
        recipe: buildRecipeTree(r.ref, [], data),
        qty: { value: r.qty, unit: r.unit as Unit },
      })),
      packaging: input.supplies.map((s) => ({
        supply: buildSupply(s.ref, data),
        qty: { value: s.qty, unit: s.unit as Unit },
      })),
      labor: {
        minutes: input.laborMinutes,
        hourlyRateCents: cents(settings.hourlyRateCents),
      },
      overhead: { pct: input.overheadPctEffective / 100 },
      pricing: { mode: pricing.mode, value: pricing.valuePct / 100 },
      rounding:
        settings.roundingStepCents > 0
          ? { step: settings.roundingStepCents, mode: "nearest" }
          : undefined,
    };
    return productCost(product);
  });

  if (!built.ok) {
    return {
      result: { ok: false, error: mapErrorCode(built.error.code) },
      recipeCostById: new Map(),
      supplyCostById: new Map(),
    };
  }

  const pc = built.value;
  const layers: ProductCostLayers = {
    ingredientsCents: pc.layers.ingredients,
    packagingCents: pc.layers.packaging,
    laborCents: pc.layers.labor,
    overheadCents: pc.layers.overhead,
  };
  const totalCostCents = pc.totalCost;
  const suggestedPriceCents = pc.price?.price ?? 0;
  const finalPriceCents = input.priceCents;

  let profitCents: number | null = null;
  let marginPct: number | null = null;
  let markupPct: number | null = null;
  let marginAlert: MarginAlert;
  if (finalPriceCents <= 0) {
    marginAlert = "no_price";
  } else {
    profitCents = finalPriceCents - totalCostCents;
    marginPct = (finalPriceCents - totalCostCents) / finalPriceCents;
    markupPct =
      totalCostCents > 0 ? (finalPriceCents - totalCostCents) / totalCostCents : 0;
    marginAlert =
      profitCents < 0 ? "negative" : marginPct < LOW_MARGIN_THRESHOLD ? "low" : "ok";
  }

  const lines: PresentationCostLine[] = [
    ...pc.recipes.map((r) => ({
      name: r.name,
      cents: r.cost as number,
      kind: "recipe" as const,
    })),
    ...pc.packaging.map((p) => ({
      name: p.name,
      cents: p.cost as number,
      kind: "packaging" as const,
    })),
  ];
  if (pc.layers.labor > 0) {
    lines.push({ name: "Mano de obra", cents: pc.layers.labor, kind: "labor" });
  }
  if (pc.layers.overhead > 0) {
    lines.push({ name: "Overhead", cents: pc.layers.overhead, kind: "overhead" });
  }

  const breakdown: PresentationCostBreakdown = {
    totalCostCents,
    layers,
    laborMinutes: input.laborMinutes,
    hourlyRateCents: settings.hourlyRateCents,
    overheadPct: input.overheadPctEffective,
    pricingMode: pricing.mode,
    pricingValue: pricing.valuePct,
    suggestedPriceCents,
    finalPriceCents,
    profitCents,
    marginPct,
    markupPct,
    marginAlert,
    lines,
  };

  const recipeCostById = new Map<string, number>();
  pc.recipes.forEach((rc, i) => {
    const r = input.recipes[i];
    if (r) recipeCostById.set(r.id, rc.cost);
  });
  const supplyCostById = new Map<string, number>();
  pc.packaging.forEach((lc, i) => {
    const s = input.supplies[i];
    if (s) supplyCostById.set(s.id, lc.cost);
  });

  return { result: { ok: true, breakdown }, recipeCostById, supplyCostById };
}
