import { and, desc, eq, gte, inArray, isNull, lte } from "drizzle-orm";
import type {
  BaseUnit,
  CostMode,
  PriceAlert,
  PurchaseDto,
  PurchaseItemDto,
  PurchaseItemInput,
  RegisterPurchaseInput,
  RegisterPurchaseResult,
} from "@valubakery/shared/contracts/supplies";
import { db } from "@/lib/db";
import {
  expenses,
  purchaseItems,
  purchases,
  stockMovements,
  supplies,
  supplyPriceHistory,
} from "@/lib/db/schema";
import {
  costPerBaseUnit,
  isPriceAlert,
  priceVariation,
  toBaseQty,
  weightedAvgCostCents,
} from "./cost";
import { txDb } from "./db-tx";
import { type PurchaseItemRow, toPurchaseItemDto } from "./map";

interface SupplyLite {
  id: string;
  name: string;
  baseUnit: BaseUnit;
  currentCostCents: number;
  costMode: CostMode;
  tracksStock: boolean;
  stockQty: string;
}

interface SupplyGroup {
  supply: SupplyLite;
  totalBaseQty: number;
  /** Costo por unidad de la última línea del insumo (lo recién pagado). */
  lastUnitCost: number;
  /** Líneas para el promedio ponderado (avg). */
  avgLines: Array<{ baseQty: number; pricePaidCents: number }>;
}

type RegisterError = "supply_not_found" | "incompatible_unit";

/**
 * Registra una compra (un "ticket") de forma atómica:
 *  - guarda la compra y sus líneas,
 *  - deriva el costo por unidad base de cada línea (convirtiendo la presentación),
 *  - actualiza el costo vigente de cada insumo (`last` | `avg`) + historial de precio,
 *  - suma stock a los insumos de packaging (movimiento + saldo),
 *  - crea el gasto en E10 (`source='purchase'`),
 *  - y devuelve alertas de variación fuerte de precio (≥ +15%).
 */
export async function registerPurchase(
  businessId: string,
  input: RegisterPurchaseInput,
): Promise<
  { ok: true; data: RegisterPurchaseResult } | { ok: false; error: RegisterError }
> {
  const purchaseDate = input.date ? new Date(input.date) : new Date();
  const supplyIds = [...new Set(input.items.map((i) => i.supplyId))];

  // 1. Traer e validar los insumos referenciados (propios, no borrados).
  const supplyRows = (await db
    .select({
      id: supplies.id,
      name: supplies.name,
      baseUnit: supplies.baseUnit,
      currentCostCents: supplies.currentCostCents,
      costMode: supplies.costMode,
      tracksStock: supplies.tracksStock,
      stockQty: supplies.stockQty,
    })
    .from(supplies)
    .where(
      and(
        eq(supplies.businessId, businessId),
        isNull(supplies.deletedAt),
        inArray(supplies.id, supplyIds),
      ),
    )) satisfies SupplyLite[];
  const byId = new Map(supplyRows.map((s) => [s.id, s]));
  if (byId.size !== supplyIds.length) {
    return { ok: false, error: "supply_not_found" };
  }

  // 2. Derivar cada línea (cantidad base + costo unitario), validando unidades,
  //    y agrupar por insumo (una compra puede traer 2 líneas del mismo insumo).
  const groups = new Map<string, SupplyGroup>();
  for (const item of input.items) {
    const supply = byId.get(item.supplyId)!;
    const base = toBaseQty(item.qty, item.unit, supply.baseUnit);
    if (!base.ok) return { ok: false, error: "incompatible_unit" };
    const unitCost = costPerBaseUnit(item.pricePaidCents, base.baseQty);

    const g = groups.get(supply.id) ?? {
      supply,
      totalBaseQty: 0,
      lastUnitCost: unitCost,
      avgLines: [],
    };
    g.totalBaseQty += base.baseQty;
    g.lastUnitCost = unitCost;
    g.avgLines.push({ baseQty: base.baseQty, pricePaidCents: item.pricePaidCents });
    groups.set(supply.id, g);
  }

  // 3. Para los insumos en modo `avg`, traer el histórico de compras previas
  //    (sólo lectura del estado anterior; las nuevas líneas se suman aparte).
  const avgIds = [...groups.values()]
    .filter((g) => g.supply.costMode === "avg")
    .map((g) => g.supply.id);
  const historyBySupply = new Map<
    string,
    Array<{ baseQty: number; pricePaidCents: number }>
  >();
  if (avgIds.length > 0) {
    const prior = await db
      .select({
        supplyId: purchaseItems.supplyId,
        qty: purchaseItems.qty,
        unit: purchaseItems.unit,
        pricePaidCents: purchaseItems.pricePaidCents,
      })
      .from(purchaseItems)
      .innerJoin(purchases, eq(purchases.id, purchaseItems.purchaseId))
      .where(
        and(
          eq(purchases.businessId, businessId),
          inArray(purchaseItems.supplyId, avgIds),
        ),
      );
    for (const r of prior) {
      const supply = byId.get(r.supplyId)!;
      const base = toBaseQty(
        Number(r.qty),
        r.unit as PurchaseItemInput["unit"],
        supply.baseUnit,
      );
      if (!base.ok) continue; // se validó al cargarse; defensivo
      const list = historyBySupply.get(r.supplyId) ?? [];
      list.push({ baseQty: base.baseQty, pricePaidCents: r.pricePaidCents });
      historyBySupply.set(r.supplyId, list);
    }
  }

  const totalCents = input.items.reduce((s, i) => s + i.pricePaidCents, 0);

  // 4. Escribir todo en una transacción.
  const { purchaseId, alerts } = await txDb.transaction(async (tx) => {
    const [purchase] = await tx
      .insert(purchases)
      .values({
        businessId,
        date: purchaseDate,
        supplierName: input.supplierName ?? null,
        totalCents,
        note: input.note ?? null,
      })
      .returning({ id: purchases.id });
    if (!purchase) throw new Error("no se pudo crear la compra");

    await tx.insert(purchaseItems).values(
      input.items.map((i) => ({
        purchaseId: purchase.id,
        supplyId: i.supplyId,
        qty: String(i.qty),
        unit: i.unit,
        pricePaidCents: i.pricePaidCents,
      })),
    );

    const alertsAcc: PriceAlert[] = [];
    for (const g of groups.values()) {
      const previousCost = g.supply.currentCostCents;
      const newCost =
        g.supply.costMode === "avg"
          ? weightedAvgCostCents([
              ...(historyBySupply.get(g.supply.id) ?? []),
              ...g.avgLines,
            ])
          : g.lastUnitCost;

      await tx
        .update(supplies)
        .set({
          currentCostCents: newCost,
          ...(g.supply.tracksStock
            ? { stockQty: String(Number(g.supply.stockQty) + g.totalBaseQty) }
            : {}),
          updatedAt: new Date(),
        })
        .where(eq(supplies.id, g.supply.id));

      await tx.insert(supplyPriceHistory).values({
        supplyId: g.supply.id,
        costCents: newCost,
        effectiveDate: purchaseDate,
        sourcePurchaseId: purchase.id,
      });

      if (g.supply.tracksStock) {
        await tx.insert(stockMovements).values({
          supplyId: g.supply.id,
          qtyDelta: String(g.totalBaseQty),
          reason: "purchase",
          refId: purchase.id,
        });
      }

      const variation = priceVariation(previousCost, g.lastUnitCost);
      if (variation !== null && isPriceAlert(variation)) {
        alertsAcc.push({
          supplyId: g.supply.id,
          supplyName: g.supply.name,
          previousCostCents: previousCost,
          newUnitCostCents: g.lastUnitCost,
          pctChange: variation,
        });
      }
    }

    // Gasto en E10: la compra cuenta como gasto en insumos (decisión del founder).
    await tx.insert(expenses).values({
      businessId,
      date: purchaseDate,
      description: input.supplierName
        ? `Compra de insumos — ${input.supplierName}`
        : "Compra de insumos",
      amountCents: totalCents,
      source: "purchase",
      sourcePurchaseId: purchase.id,
    });

    return { purchaseId: purchase.id, alerts: alertsAcc };
  });

  const purchase = await getPurchase(businessId, purchaseId);
  if (!purchase) throw new Error("compra no encontrada tras registrarla");
  return { ok: true, data: { purchase, alerts } };
}

/** Trae y agrupa por compra las líneas (con nombre de insumo + costo unitario derivado). */
async function itemsByPurchase(
  purchaseIds: string[],
): Promise<Map<string, PurchaseItemDto[]>> {
  const map = new Map<string, PurchaseItemDto[]>();
  if (purchaseIds.length === 0) return map;

  const rows = await db
    .select({
      id: purchaseItems.id,
      purchaseId: purchaseItems.purchaseId,
      supplyId: purchaseItems.supplyId,
      supplyName: supplies.name,
      baseUnit: supplies.baseUnit,
      qty: purchaseItems.qty,
      unit: purchaseItems.unit,
      pricePaidCents: purchaseItems.pricePaidCents,
    })
    .from(purchaseItems)
    .innerJoin(supplies, eq(supplies.id, purchaseItems.supplyId))
    .where(inArray(purchaseItems.purchaseId, purchaseIds));

  for (const r of rows) {
    const { purchaseId, ...rest } = r;
    const list = map.get(purchaseId) ?? [];
    list.push(toPurchaseItemDto(rest satisfies PurchaseItemRow));
    map.set(purchaseId, list);
  }
  return map;
}

export interface PurchaseFilters {
  from?: Date;
  to?: Date;
  supplyId?: string;
}

/** Historial de compras del negocio (más reciente primero), con filtros opcionales. */
export async function listPurchases(
  businessId: string,
  filters: PurchaseFilters = {},
): Promise<PurchaseDto[]> {
  const conditions = [eq(purchases.businessId, businessId)];
  if (filters.from) conditions.push(gte(purchases.date, filters.from));
  if (filters.to) conditions.push(lte(purchases.date, filters.to));

  const rows = await db
    .select({
      id: purchases.id,
      date: purchases.date,
      supplierName: purchases.supplierName,
      totalCents: purchases.totalCents,
      note: purchases.note,
    })
    .from(purchases)
    .where(and(...conditions))
    .orderBy(desc(purchases.date), desc(purchases.createdAt));
  if (rows.length === 0) return [];

  const items = await itemsByPurchase(rows.map((p) => p.id));
  let dtos = rows.map((p) => ({
    id: p.id,
    date: p.date.toISOString(),
    supplierName: p.supplierName,
    totalCents: p.totalCents,
    note: p.note,
    items: items.get(p.id) ?? [],
  }));
  if (filters.supplyId) {
    dtos = dtos.filter((p) =>
      p.items.some((it) => it.supplyId === filters.supplyId),
    );
  }
  return dtos;
}

/** Detalle de una compra. */
export async function getPurchase(
  businessId: string,
  id: string,
): Promise<PurchaseDto | null> {
  const [p] = await db
    .select({
      id: purchases.id,
      date: purchases.date,
      supplierName: purchases.supplierName,
      totalCents: purchases.totalCents,
      note: purchases.note,
    })
    .from(purchases)
    .where(and(eq(purchases.id, id), eq(purchases.businessId, businessId)))
    .limit(1);
  if (!p) return null;

  const items = await itemsByPurchase([p.id]);
  return {
    id: p.id,
    date: p.date.toISOString(),
    supplierName: p.supplierName,
    totalCents: p.totalCents,
    note: p.note,
    items: items.get(p.id) ?? [],
  };
}
