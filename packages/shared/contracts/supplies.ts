import { z } from "zod";

/**
 * Contratos de Insumos y compras (E5) — la frontera frontend ↔ backend del track.
 * Import directo (sin barrel), igual que `contracts/auth.ts`.
 *
 * Convenciones del dominio (ver docs/data-model.md):
 *  - Dinero: enteros en centavos (`*Cents`). Nunca floats.
 *  - Cantidades físicas: `number` + unidad de primera clase.
 *  - `baseUnit` = unidad de USO del insumo (lo que consume la receta): g/ml/unit/cm.
 *  - La compra se carga en su PRESENTACIÓN (bolsa 25 kg, rollo 50 m) y el backend
 *    deriva el costo por unidad base.
 *  - `defaultWastePct`: porcentaje 0..100 (merma por defecto del insumo).
 */

// ─── Enums compartidos ───────────────────────────────────────────────────────

/** Unidad de uso del insumo (la que ve la receta). Espeja `base_unit` en DB. */
export const baseUnitSchema = z.enum(["g", "ml", "unit", "cm"]);
export type BaseUnit = z.infer<typeof baseUnitSchema>;

/** Naturaleza del insumo: comestible vs packaging (packaging ⇒ lleva stock). */
export const supplyKindSchema = z.enum(["ingredient", "packaging"]);
export type SupplyKind = z.infer<typeof supplyKindSchema>;

/** Costo vigente del insumo: último pagado o promedio ponderado por cantidad. */
export const costModeSchema = z.enum(["last", "avg"]);
export type CostMode = z.infer<typeof costModeSchema>;

/**
 * Unidad de la presentación de compra. Superset de `baseUnit`: admite múltiplos
 * (kg, l, m, dozen) que el backend convierte a la unidad base del insumo. Debe
 * ser de la MISMA dimensión que el `baseUnit` (mezclar masa/volumen → error).
 */
export const purchaseUnitSchema = z.enum([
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
export type PurchaseUnit = z.infer<typeof purchaseUnitSchema>;

// ─── Categorías (set predefinido, editable) ──────────────────────────────────

export const createCategoryInput = z.object({
  name: z.string().trim().min(1).max(60),
  kind: supplyKindSchema.optional().default("ingredient"),
});
export type CreateCategoryInput = z.infer<typeof createCategoryInput>;

export const updateCategoryInput = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  kind: supplyKindSchema.optional(),
});
export type UpdateCategoryInput = z.infer<typeof updateCategoryInput>;

// ─── Insumos ─────────────────────────────────────────────────────────────────

export const createSupplyInput = z.object({
  name: z.string().trim().min(1).max(120),
  categoryId: z.string().uuid().nullable().optional(),
  baseUnit: baseUnitSchema,
  costMode: costModeSchema.optional().default("last"),
  /** Merma por defecto, porcentaje 0..100. La receta la hereda. */
  defaultWastePct: z.number().min(0).max(100).optional().default(0),
  /** Costo inicial por unidad base (centavos). Siembra la 1ª entrada de historial. */
  initialCostCents: z.number().int().min(0).optional(),
  /** Umbral de stock bajo (en unidad base). Sólo aplica a packaging. */
  lowStockThreshold: z.number().min(0).nullable().optional(),
  photo: z.string().trim().max(2000).nullable().optional(),
});
export type CreateSupplyInput = z.infer<typeof createSupplyInput>;

/**
 * Edición. `baseUnit` es inmutable (cambiarla corrompería el costo derivado).
 * `currentCostCents` permite la "actualización rápida" de costo a mano → historial.
 */
export const updateSupplyInput = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  categoryId: z.string().uuid().nullable().optional(),
  costMode: costModeSchema.optional(),
  defaultWastePct: z.number().min(0).max(100).optional(),
  currentCostCents: z.number().int().min(0).optional(),
  lowStockThreshold: z.number().min(0).nullable().optional(),
  photo: z.string().trim().max(2000).nullable().optional(),
});
export type UpdateSupplyInput = z.infer<typeof updateSupplyInput>;

// ─── Compras ─────────────────────────────────────────────────────────────────

export const purchaseItemInput = z.object({
  supplyId: z.string().uuid(),
  /** Cantidad en la presentación de compra (ej. 25 para "bolsa de 25 kg"). */
  qty: z.number().positive(),
  unit: purchaseUnitSchema,
  /** Lo pagado por esta línea, en centavos. */
  pricePaidCents: z.number().int().min(0),
});
export type PurchaseItemInput = z.infer<typeof purchaseItemInput>;

export const registerPurchaseInput = z.object({
  /** ISO date-time. Default: ahora (server-side). */
  date: z.string().datetime().optional(),
  supplierName: z.string().trim().max(120).nullable().optional(),
  note: z.string().trim().max(500).nullable().optional(),
  items: z.array(purchaseItemInput).min(1),
});
export type RegisterPurchaseInput = z.infer<typeof registerPurchaseInput>;

// ─── Ajuste manual de stock (solo packaging) ─────────────────────────────────

export const adjustStockInput = z
  .object({
    /** Delta en unidad base (+ ingreso, − salida). No puede ser 0. */
    qtyDelta: z.number(),
    note: z.string().trim().max(500).optional(),
  })
  .refine((d) => d.qtyDelta !== 0, {
    message: "qtyDelta no puede ser 0",
    path: ["qtyDelta"],
  });
export type AdjustStockInput = z.infer<typeof adjustStockInput>;

// ─── Salidas (DTOs) ──────────────────────────────────────────────────────────

export interface SupplyCategoryDto {
  id: string;
  name: string;
  kind: SupplyKind;
}

export interface SupplySummary {
  id: string;
  name: string;
  categoryId: string | null;
  categoryName: string | null;
  /** Naturaleza efectiva (de la categoría; `ingredient` si no tiene). */
  kind: SupplyKind;
  baseUnit: BaseUnit;
  currentCostCents: number;
  costMode: CostMode;
  defaultWastePct: number;
  tracksStock: boolean;
  stockQty: number;
  lowStockThreshold: number | null;
  /** `true` si lleva stock y `stockQty ≤ lowStockThreshold`. */
  lowStock: boolean;
  photo: string | null;
  updatedAt: string;
}

export interface PriceHistoryEntry {
  id: string;
  /** Costo vigente por unidad base a esa fecha (centavos). */
  costCents: number;
  effectiveDate: string;
  /** Compra que originó el cambio; null = edición manual / costo inicial. */
  sourcePurchaseId: string | null;
}

export interface SupplyDetail extends SupplySummary {
  priceHistory: PriceHistoryEntry[];
}

export interface PurchaseItemDto {
  id: string;
  supplyId: string;
  supplyName: string;
  qty: number;
  unit: PurchaseUnit;
  pricePaidCents: number;
  /** Costo por unidad base derivado de esta línea (centavos). */
  unitCostCents: number;
}

export interface PurchaseDto {
  id: string;
  date: string;
  supplierName: string | null;
  totalCents: number;
  note: string | null;
  items: PurchaseItemDto[];
}

/** Insumo que subió fuerte vs su costo vigente anterior (≥ +15%). */
export interface PriceAlert {
  supplyId: string;
  supplyName: string;
  previousCostCents: number;
  newUnitCostCents: number;
  /** Variación como fracción (0.2 = +20%). */
  pctChange: number;
}

export interface RegisterPurchaseResult {
  purchase: PurchaseDto;
  alerts: PriceAlert[];
}
