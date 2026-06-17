import { z } from "zod";

/**
 * Contratos de Productos y precios (E7) — frontera frontend ↔ backend del track.
 * Import directo (sin barrel), igual que los otros contracts.
 *
 * La entidad costeada es la PRESENTACIÓN (cada tamaño: composición, costo, precio).
 * El producto agrupa presentaciones y define el modo de precio.
 *
 * Convenciones: dinero en centavos; `*Pct` en porcentaje 0..100 (el backend pasa
 * a fracción para el motor); precio final editable (0 = sin definir).
 */

// ─── Enums ───────────────────────────────────────────────────────────────────

export const pricingModeSchema = z.enum(["markup", "margin"]);
export type PricingMode = z.infer<typeof pricingModeSchema>;

export const quantityUnitSchema = z.enum([
  "mg",
  "g",
  "kg",
  "ml",
  "l",
  "mm",
  "cm",
  "m",
  "unit",
  "dozen",
]);
export type QuantityUnit = z.infer<typeof quantityUnitSchema>;

// ─── Productos ───────────────────────────────────────────────────────────────

export const createProductInput = z
  .object({
    name: z.string().trim().min(1).max(120),
    category: z.string().trim().max(60).nullable().optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    photo: z.string().trim().max(2000).nullable().optional(),
    pricingMode: pricingModeSchema.optional().default("markup"),
    /** % objetivo: markup ≥ 0 ; margen 0..<100. */
    pricingValue: z.number().min(0).optional().default(0),
    published: z.boolean().optional().default(false),
  })
  .refine((d) => d.pricingMode !== "margin" || d.pricingValue < 100, {
    message: "El margen debe ser menor a 100%",
    path: ["pricingValue"],
  });
export type CreateProductInput = z.infer<typeof createProductInput>;

export const updateProductInput = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  category: z.string().trim().max(60).nullable().optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  photo: z.string().trim().max(2000).nullable().optional(),
  pricingMode: pricingModeSchema.optional(),
  pricingValue: z.number().min(0).optional(),
  published: z.boolean().optional(),
});
export type UpdateProductInput = z.infer<typeof updateProductInput>;

// ─── Presentaciones (tamaños) ────────────────────────────────────────────────

export const createPresentationInput = z.object({
  name: z.string().trim().min(1).max(80),
  laborMinutes: z.number().int().min(0).optional().default(0),
  /** Override de overhead (%); null/omitido = hereda settings. */
  overheadPct: z.number().min(0).max(100).nullable().optional(),
  /** Precio final editable (centavos). 0 = sin definir. */
  priceCents: z.number().int().min(0).optional().default(0),
  quota: z.number().int().min(0).nullable().optional(),
});
export type CreatePresentationInput = z.infer<typeof createPresentationInput>;

export const updatePresentationInput = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  laborMinutes: z.number().int().min(0).optional(),
  overheadPct: z.number().min(0).max(100).nullable().optional(),
  priceCents: z.number().int().min(0).optional(),
  quota: z.number().int().min(0).nullable().optional(),
});
export type UpdatePresentationInput = z.infer<typeof updatePresentationInput>;

// ─── Composición (recetas + packaging) ───────────────────────────────────────

export const addPresentationRecipeInput = z.object({
  recipeId: z.string().uuid(),
  qty: z.number().positive(),
  unit: quantityUnitSchema,
});
export type AddPresentationRecipeInput = z.infer<
  typeof addPresentationRecipeInput
>;

export const addPresentationSupplyInput = z.object({
  supplyId: z.string().uuid(),
  qty: z.number().positive(),
  unit: quantityUnitSchema,
});
export type AddPresentationSupplyInput = z.infer<
  typeof addPresentationSupplyInput
>;

export const updateCompositionLineInput = z.object({
  qty: z.number().positive().optional(),
  unit: quantityUnitSchema.optional(),
});
export type UpdateCompositionLineInput = z.infer<
  typeof updateCompositionLineInput
>;

// ─── Costo / precio (lo produce el motor `@valubakery/shared/costing`) ───────

export type CostErrorCode =
  | "missing_price"
  | "zero_yield"
  | "cycle"
  | "incompatible_units"
  | "unknown_unit"
  | "negative_value"
  | "invalid_pricing"
  | "error";

/** "no_price": el precio final todavía no se cargó. */
export type MarginAlert = "ok" | "low" | "negative" | "no_price";

export interface ProductCostLayers {
  ingredientsCents: number;
  packagingCents: number;
  laborCents: number;
  overheadCents: number;
}

export interface PresentationCostLine {
  name: string;
  cents: number;
  kind: "recipe" | "packaging" | "labor" | "overhead";
}

export interface PresentationCostBreakdown {
  totalCostCents: number;
  layers: ProductCostLayers;
  laborMinutes: number;
  hourlyRateCents: number;
  /** Overhead efectivo (de la presentación o de settings), porcentaje 0..100. */
  overheadPct: number;
  pricingMode: PricingMode;
  /** % objetivo del modo de precio. */
  pricingValue: number;
  /** Precio que sugiere el modo de precio (centavos). */
  suggestedPriceCents: number;
  /** Precio final cargado (centavos); 0 = sin definir. */
  finalPriceCents: number;
  /** finalPrice − costo (sólo si hay precio final). */
  profitCents: number | null;
  /** Margen sobre el precio final (fracción 0..1); null si no hay precio. */
  marginPct: number | null;
  markupPct: number | null;
  marginAlert: MarginAlert;
  /** Costo por ítem, para el desglose / la barra de composición. */
  lines: PresentationCostLine[];
}

export type PresentationCostResult =
  | { ok: true; breakdown: PresentationCostBreakdown }
  | { ok: false; error: CostErrorCode };

// ─── Salidas (DTOs) ──────────────────────────────────────────────────────────

export interface PresentationRecipeDto {
  id: string;
  recipeId: string;
  recipeName: string;
  recipeKind: "base" | "final";
  qty: number;
  unit: QuantityUnit;
  costCents: number | null;
}

export interface PresentationSupplyDto {
  id: string;
  supplyId: string;
  supplyName: string;
  supplyBaseUnit: string;
  qty: number;
  unit: QuantityUnit;
  costCents: number | null;
}

export interface PresentationDto {
  id: string;
  name: string;
  laborMinutes: number;
  overheadPct: number | null;
  priceCents: number;
  quota: number | null;
  recipes: PresentationRecipeDto[];
  supplies: PresentationSupplyDto[];
  cost: PresentationCostResult;
}

export interface ProductSummary {
  id: string;
  name: string;
  category: string | null;
  description: string | null;
  photo: string | null;
  published: boolean;
  pricingMode: PricingMode;
  pricingValue: number;
  presentationCount: number;
  /** Rango de precios finales (presentaciones con precio cargado); null si ninguna. */
  priceRangeCents: { min: number; max: number } | null;
  /** Peor alerta de margen entre las presentaciones; null si no hay presentaciones. */
  marginAlert: MarginAlert | null;
  updatedAt: string;
}

export interface ProductDetail extends ProductSummary {
  presentations: PresentationDto[];
}
