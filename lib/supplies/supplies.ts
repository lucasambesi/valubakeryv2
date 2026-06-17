import { and, desc, eq, ilike, isNull } from "drizzle-orm";
import type {
  AdjustStockInput,
  CreateSupplyInput,
  SupplyDetail,
  SupplyKind,
  SupplySummary,
  UpdateSupplyInput,
} from "@valubakery/shared/contracts/supplies";
import { db } from "@/lib/db";
import {
  stockMovements,
  supplies,
  supplyCategories,
  supplyPriceHistory,
} from "@/lib/db/schema";
import { txDb } from "./db-tx";
import {
  type SupplyRow,
  toPriceHistoryEntry,
  toSupplySummary,
} from "./map";

const supplyCols = {
  id: supplies.id,
  name: supplies.name,
  categoryId: supplies.categoryId,
  baseUnit: supplies.baseUnit,
  currentCostCents: supplies.currentCostCents,
  costMode: supplies.costMode,
  defaultWastePct: supplies.defaultWastePct,
  tracksStock: supplies.tracksStock,
  stockQty: supplies.stockQty,
  lowStockThreshold: supplies.lowStockThreshold,
  photo: supplies.photo,
  updatedAt: supplies.updatedAt,
  categoryName: supplyCategories.name,
  categoryKind: supplyCategories.kind,
} satisfies Record<keyof SupplyRow, unknown>;

export interface ListFilters {
  q?: string;
  categoryId?: string;
  kind?: SupplyKind;
}

/** Lista los insumos del negocio (no borrados), con filtro por nombre/categoría/tipo. */
export async function listSupplies(
  businessId: string,
  filters: ListFilters = {},
): Promise<SupplySummary[]> {
  const conditions = [
    eq(supplies.businessId, businessId),
    isNull(supplies.deletedAt),
  ];
  const q = filters.q?.trim();
  if (q) conditions.push(ilike(supplies.name, `%${q}%`));
  if (filters.categoryId) {
    conditions.push(eq(supplies.categoryId, filters.categoryId));
  }
  if (filters.kind) conditions.push(eq(supplyCategories.kind, filters.kind));

  const rows = await db
    .select(supplyCols)
    .from(supplies)
    .leftJoin(supplyCategories, eq(supplyCategories.id, supplies.categoryId))
    .where(and(...conditions))
    .orderBy(supplies.name);
  return rows.map(toSupplySummary);
}

/** Detalle de un insumo + su historial de precio (más reciente primero). */
export async function getSupply(
  businessId: string,
  id: string,
): Promise<SupplyDetail | null> {
  const [row] = await db
    .select(supplyCols)
    .from(supplies)
    .leftJoin(supplyCategories, eq(supplyCategories.id, supplies.categoryId))
    .where(
      and(
        eq(supplies.id, id),
        eq(supplies.businessId, businessId),
        isNull(supplies.deletedAt),
      ),
    )
    .limit(1);
  if (!row) return null;

  const history = await db
    .select({
      id: supplyPriceHistory.id,
      costCents: supplyPriceHistory.costCents,
      effectiveDate: supplyPriceHistory.effectiveDate,
      sourcePurchaseId: supplyPriceHistory.sourcePurchaseId,
    })
    .from(supplyPriceHistory)
    .where(eq(supplyPriceHistory.supplyId, id))
    .orderBy(desc(supplyPriceHistory.effectiveDate), desc(supplyPriceHistory.createdAt))
    .limit(100);

  return { ...toSupplySummary(row), priceHistory: history.map(toPriceHistoryEntry) };
}

/** Resuelve el `kind` de una categoría propia del negocio (para derivar `tracksStock`). */
async function resolveCategoryKind(
  businessId: string,
  categoryId: string,
): Promise<
  { ok: true; kind: SupplyKind } | { ok: false; error: "category_not_found" }
> {
  const [c] = await db
    .select({ kind: supplyCategories.kind })
    .from(supplyCategories)
    .where(
      and(
        eq(supplyCategories.id, categoryId),
        eq(supplyCategories.businessId, businessId),
      ),
    )
    .limit(1);
  if (!c) return { ok: false, error: "category_not_found" };
  return { ok: true, kind: c.kind };
}

export async function createSupply(
  businessId: string,
  input: CreateSupplyInput,
): Promise<
  { ok: true; data: SupplyDetail } | { ok: false; error: "category_not_found" }
> {
  let tracksStock = false;
  if (input.categoryId != null) {
    const resolved = await resolveCategoryKind(businessId, input.categoryId);
    if (!resolved.ok) return resolved;
    tracksStock = resolved.kind === "packaging";
  }

  const initialCost = input.initialCostCents ?? 0;

  const id = await txDb.transaction(async (tx) => {
    const [row] = await tx
      .insert(supplies)
      .values({
        businessId,
        name: input.name,
        categoryId: input.categoryId ?? null,
        baseUnit: input.baseUnit,
        currentCostCents: initialCost,
        costMode: input.costMode,
        defaultWastePct: String(input.defaultWastePct),
        tracksStock,
        lowStockThreshold:
          input.lowStockThreshold == null
            ? null
            : String(input.lowStockThreshold),
        photo: input.photo ?? null,
      })
      .returning({ id: supplies.id });
    if (!row) throw new Error("no se pudo crear el insumo");

    if (initialCost > 0) {
      await tx
        .insert(supplyPriceHistory)
        .values({ supplyId: row.id, costCents: initialCost });
    }
    return row.id;
  });

  const detail = await getSupply(businessId, id);
  if (!detail) throw new Error("insumo no encontrado tras crearlo");
  return { ok: true, data: detail };
}

export async function updateSupply(
  businessId: string,
  id: string,
  input: UpdateSupplyInput,
): Promise<
  | { ok: true; data: SupplyDetail }
  | { ok: false; error: "not_found" | "category_not_found" }
> {
  const [existing] = await db
    .select({
      currentCostCents: supplies.currentCostCents,
      tracksStock: supplies.tracksStock,
    })
    .from(supplies)
    .where(
      and(
        eq(supplies.id, id),
        eq(supplies.businessId, businessId),
        isNull(supplies.deletedAt),
      ),
    )
    .limit(1);
  if (!existing) return { ok: false, error: "not_found" };

  let tracksStock = existing.tracksStock;
  if (input.categoryId !== undefined) {
    if (input.categoryId === null) {
      tracksStock = false;
    } else {
      const resolved = await resolveCategoryKind(businessId, input.categoryId);
      if (!resolved.ok) return resolved;
      tracksStock = resolved.kind === "packaging";
    }
  }

  // null = el costo no cambia; number = nuevo costo (dispara entrada de historial).
  const newCost =
    input.currentCostCents !== undefined &&
    input.currentCostCents !== existing.currentCostCents
      ? input.currentCostCents
      : null;

  await txDb.transaction(async (tx) => {
    await tx
      .update(supplies)
      .set({
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.categoryId !== undefined
          ? { categoryId: input.categoryId, tracksStock }
          : {}),
        ...(input.costMode !== undefined ? { costMode: input.costMode } : {}),
        ...(input.defaultWastePct !== undefined
          ? { defaultWastePct: String(input.defaultWastePct) }
          : {}),
        ...(input.lowStockThreshold !== undefined
          ? {
              lowStockThreshold:
                input.lowStockThreshold == null
                  ? null
                  : String(input.lowStockThreshold),
            }
          : {}),
        ...(input.photo !== undefined ? { photo: input.photo } : {}),
        ...(newCost !== null ? { currentCostCents: newCost } : {}),
        updatedAt: new Date(),
      })
      .where(eq(supplies.id, id));

    if (newCost !== null) {
      await tx
        .insert(supplyPriceHistory)
        .values({ supplyId: id, costCents: newCost });
    }
  });

  const detail = await getSupply(businessId, id);
  if (!detail) throw new Error("insumo no encontrado tras actualizarlo");
  return { ok: true, data: detail };
}

/** Baja lógica (soft-delete). El insumo deja de listarse pero su historia persiste. */
export async function softDeleteSupply(
  businessId: string,
  id: string,
): Promise<{ ok: true } | { ok: false; error: "not_found" }> {
  // `txDb` (driver único) para poder usar `.returning()` en un statement suelto.
  const [row] = await txDb
    .update(supplies)
    .set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(
      and(
        eq(supplies.id, id),
        eq(supplies.businessId, businessId),
        isNull(supplies.deletedAt),
      ),
    )
    .returning({ id: supplies.id });
  if (!row) return { ok: false, error: "not_found" };
  return { ok: true };
}

/** Ajuste manual de stock (solo packaging). Registra el movimiento y actualiza el saldo. */
export async function adjustStock(
  businessId: string,
  id: string,
  input: AdjustStockInput,
): Promise<
  | { ok: true; data: SupplyDetail }
  | { ok: false; error: "not_found" | "not_tracked" | "insufficient_stock" }
> {
  const [existing] = await db
    .select({ tracksStock: supplies.tracksStock, stockQty: supplies.stockQty })
    .from(supplies)
    .where(
      and(
        eq(supplies.id, id),
        eq(supplies.businessId, businessId),
        isNull(supplies.deletedAt),
      ),
    )
    .limit(1);
  if (!existing) return { ok: false, error: "not_found" };
  if (!existing.tracksStock) return { ok: false, error: "not_tracked" };

  const newQty = Number(existing.stockQty) + input.qtyDelta;
  if (newQty < 0) return { ok: false, error: "insufficient_stock" };

  await txDb.transaction(async (tx) => {
    await tx.insert(stockMovements).values({
      supplyId: id,
      qtyDelta: String(input.qtyDelta),
      reason: "adjustment",
    });
    await tx
      .update(supplies)
      .set({ stockQty: String(newQty), updatedAt: new Date() })
      .where(eq(supplies.id, id));
  });

  const detail = await getSupply(businessId, id);
  if (!detail) throw new Error("insumo no encontrado tras el ajuste de stock");
  return { ok: true, data: detail };
}
