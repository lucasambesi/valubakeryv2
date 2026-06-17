import { z } from "zod";

/**
 * Contratos del Recetario (E6) — frontera frontend ↔ backend del track.
 * Import directo (sin barrel), igual que `contracts/auth.ts` / `contracts/supplies.ts`.
 *
 * Convenciones:
 *  - Dinero: enteros en centavos (`*Cents`).
 *  - Cantidades físicas: `number` + unidad de primera clase.
 *  - `wastePct`: porcentaje 0..100 (la merma; el backend la pasa a fracción para
 *    el motor de costeo).
 *  - `yield` (rendimiento) es OPCIONAL: si falta, el costo total se calcula igual
 *    pero el costo por unidad queda en `null` (estado "definí el rendimiento").
 */

// ─── Enums ───────────────────────────────────────────────────────────────────

/** Receta base/intermedia (relleno, masa, cobertura) vs final (de la que salen productos). */
export const recipeKindSchema = z.enum(["base", "final"]);
export type RecipeKind = z.infer<typeof recipeKindSchema>;

/** Unidad de una cantidad (ingrediente, sub-receta o rendimiento). */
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

// ─── Recetas ─────────────────────────────────────────────────────────────────

export const createRecipeInput = z
  .object({
    name: z.string().trim().min(1).max(120),
    category: z.string().trim().max(60).nullable().optional(),
    kind: recipeKindSchema.optional().default("final"),
    /** Rendimiento (opcional): cuánto produce la receta. */
    yieldQty: z.number().positive().nullable().optional(),
    yieldUnit: quantityUnitSchema.nullable().optional(),
    prepMinutes: z.number().int().min(0).optional().default(0),
    /** Merma global de la receta, porcentaje 0..100. */
    wastePct: z.number().min(0).max(100).optional().default(0),
    instructions: z.string().trim().max(5000).nullable().optional(),
    photo: z.string().trim().max(2000).nullable().optional(),
  })
  // yieldQty y yieldUnit van juntos (ambos o ninguno).
  .refine((d) => (d.yieldQty == null) === (d.yieldUnit == null), {
    message: "yieldQty y yieldUnit deben definirse juntos",
    path: ["yieldUnit"],
  });
export type CreateRecipeInput = z.infer<typeof createRecipeInput>;

/** Edición parcial. Cada campo es independiente (yield se completa de a uno). */
export const updateRecipeInput = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  category: z.string().trim().max(60).nullable().optional(),
  kind: recipeKindSchema.optional(),
  yieldQty: z.number().positive().nullable().optional(),
  yieldUnit: quantityUnitSchema.nullable().optional(),
  prepMinutes: z.number().int().min(0).optional(),
  wastePct: z.number().min(0).max(100).optional(),
  instructions: z.string().trim().max(5000).nullable().optional(),
  photo: z.string().trim().max(2000).nullable().optional(),
});
export type UpdateRecipeInput = z.infer<typeof updateRecipeInput>;

export const scaleRecipeInput = z.object({
  /** Multiplica el rendimiento y TODAS las cantidades por este factor. */
  factor: z.number().positive(),
});
export type ScaleRecipeInput = z.infer<typeof scaleRecipeInput>;

// ─── Ingredientes (insumos) ──────────────────────────────────────────────────

export const addIngredientInput = z.object({
  supplyId: z.string().uuid(),
  qty: z.number().positive(),
  unit: quantityUnitSchema,
  /** Override de merma (%); null/omitido = hereda la del insumo. */
  wastePct: z.number().min(0).max(100).nullable().optional(),
});
export type AddIngredientInput = z.infer<typeof addIngredientInput>;

export const updateIngredientInput = z.object({
  qty: z.number().positive().optional(),
  unit: quantityUnitSchema.optional(),
  wastePct: z.number().min(0).max(100).nullable().optional(),
});
export type UpdateIngredientInput = z.infer<typeof updateIngredientInput>;

// ─── Sub-recetas (componentes recursivos) ────────────────────────────────────

export const addComponentInput = z.object({
  childRecipeId: z.string().uuid(),
  /** Cuánto se usa de la sub-receta, en una unidad de su dimensión de rendimiento. */
  qty: z.number().positive(),
  unit: quantityUnitSchema,
});
export type AddComponentInput = z.infer<typeof addComponentInput>;

export const updateComponentInput = z.object({
  qty: z.number().positive().optional(),
  unit: quantityUnitSchema.optional(),
});
export type UpdateComponentInput = z.infer<typeof updateComponentInput>;

// ─── Costo (lo produce el motor `@valubakery/shared/costing`) ────────────────

export type CostErrorCode =
  | "missing_price" // un insumo sin costo cargado
  | "zero_yield" // una sub-receta usada sin rendimiento definido
  | "cycle" // ciclo de recetas (A usa B usa A)
  | "incompatible_units" // se mezclaron dimensiones (g con ml…)
  | "unknown_unit"
  | "negative_value"
  | "error";

export interface RecipeCostLine {
  name: string;
  cents: number;
  kind: "ingredient" | "component";
}

export interface RecipeCostBreakdown {
  totalCents: number;
  subtotalCents: number;
  wasteAmountCents: number;
  /** Merma de la receta (porcentaje 0..100). */
  wastePct: number;
  ingredientsCents: number;
  componentsCents: number;
  /** Costo por unidad de rendimiento; `null` si la receta no tiene yield. */
  costPerYieldUnitCents: number | null;
  yieldQty: number | null;
  yieldUnit: QuantityUnit | null;
  /** Costo de cada línea, para la barra de composición. */
  lines: RecipeCostLine[];
}

export type RecipeCostResult =
  | { ok: true; breakdown: RecipeCostBreakdown }
  | { ok: false; error: CostErrorCode };

// ─── Salidas (DTOs) ──────────────────────────────────────────────────────────

export interface RecipeSummary {
  id: string;
  name: string;
  category: string | null;
  kind: RecipeKind;
  yieldQty: number | null;
  yieldUnit: QuantityUnit | null;
  prepMinutes: number;
  wastePct: number;
  photo: string | null;
  ingredientCount: number;
  componentCount: number;
  /** Costo en vivo (puede fallar con elegancia: sin precio / sin yield). */
  cost: RecipeCostResult;
  updatedAt: string;
}

export interface IngredientDto {
  id: string;
  supplyId: string;
  supplyName: string;
  supplyBaseUnit: string;
  qty: number;
  unit: QuantityUnit;
  /** Override de merma (%); null = hereda la del insumo. */
  wastePct: number | null;
  /** Costo de la línea (centavos); null si no se pudo costear. */
  lineCostCents: number | null;
}

export interface ComponentDto {
  id: string;
  childRecipeId: string;
  childName: string;
  childKind: RecipeKind;
  childYieldQty: number | null;
  childYieldUnit: QuantityUnit | null;
  qty: number;
  unit: QuantityUnit;
  /** Costo prorrateado de la sub-receta (centavos); null si no se pudo costear. */
  costCents: number | null;
}

export interface RecipeDetail extends RecipeSummary {
  instructions: string | null;
  ingredients: IngredientDto[];
  components: ComponentDto[];
  /** En cuántas OTRAS recetas se usa como sub-receta. */
  usedInCount: number;
}
