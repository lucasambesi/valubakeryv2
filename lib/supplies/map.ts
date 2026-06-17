/**
 * Mapeo DB (Drizzle) → DTOs del contrato. Concentra las conversiones del borde:
 * `numeric` viene como string (lo paso a number), fechas a ISO, y los derivados
 * (`kind`, `lowStock`, `unitCostCents`) se calculan acá una sola vez.
 */
import type {
  BaseUnit,
  CostMode,
  PriceHistoryEntry,
  PurchaseItemDto,
  SupplyKind,
  SupplySummary,
} from "@valubakery/shared/contracts/supplies";
import { costPerBaseUnit, toBaseQty } from "./cost";

export interface SupplyRow {
  id: string;
  name: string;
  categoryId: string | null;
  baseUnit: BaseUnit;
  currentCostCents: number;
  costMode: CostMode;
  defaultWastePct: string;
  tracksStock: boolean;
  stockQty: string;
  lowStockThreshold: string | null;
  photo: string | null;
  updatedAt: Date;
  categoryName: string | null;
  categoryKind: SupplyKind | null;
}

export function toSupplySummary(row: SupplyRow): SupplySummary {
  const stockQty = Number(row.stockQty);
  const lowStockThreshold =
    row.lowStockThreshold == null ? null : Number(row.lowStockThreshold);
  return {
    id: row.id,
    name: row.name,
    categoryId: row.categoryId,
    categoryName: row.categoryName,
    kind: row.categoryKind ?? "ingredient",
    baseUnit: row.baseUnit,
    currentCostCents: row.currentCostCents,
    costMode: row.costMode,
    defaultWastePct: Number(row.defaultWastePct),
    tracksStock: row.tracksStock,
    stockQty,
    lowStockThreshold,
    lowStock:
      row.tracksStock &&
      lowStockThreshold != null &&
      stockQty <= lowStockThreshold,
    photo: row.photo,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export interface PriceHistoryRow {
  id: string;
  costCents: number;
  effectiveDate: Date;
  sourcePurchaseId: string | null;
}

export function toPriceHistoryEntry(r: PriceHistoryRow): PriceHistoryEntry {
  return {
    id: r.id,
    costCents: r.costCents,
    effectiveDate: r.effectiveDate.toISOString(),
    sourcePurchaseId: r.sourcePurchaseId,
  };
}

export interface PurchaseItemRow {
  id: string;
  supplyId: string;
  supplyName: string;
  baseUnit: BaseUnit;
  qty: string;
  unit: string;
  pricePaidCents: number;
}

export function toPurchaseItemDto(r: PurchaseItemRow): PurchaseItemDto {
  const qty = Number(r.qty);
  const unit = r.unit as PurchaseItemDto["unit"];
  const base = toBaseQty(qty, unit, r.baseUnit);
  const unitCostCents =
    base.ok && base.baseQty > 0
      ? costPerBaseUnit(r.pricePaidCents, base.baseQty)
      : 0;
  return {
    id: r.id,
    supplyId: r.supplyId,
    supplyName: r.supplyName,
    qty,
    unit,
    pricePaidCents: r.pricePaidCents,
    unitCostCents,
  };
}
