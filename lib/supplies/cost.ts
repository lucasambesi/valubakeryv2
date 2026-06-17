/**
 * Núcleo de derivación de costos de E5 — funciones PURAS (sin DB), testeables.
 * Acá vive la lógica que mató el bug ×1000 del viejo: convertir la presentación
 * de compra a la unidad base con unidades de primera clase, nunca un "0 silencioso".
 */
import type { BaseUnit, PurchaseUnit } from "@valubakery/shared/contracts/supplies";
import { convert, dimensionOf } from "@valubakery/shared/costing/units";

/** Redondeo a entero, medio away-from-zero (igual semántica que costing/money). */
function round(x: number): number {
  return x < 0 ? -Math.round(-x) : Math.round(x);
}

/**
 * Convierte la cantidad de la presentación de compra (ej. 25 kg) a la unidad
 * base del insumo (ej. g). Falla explícito si las dimensiones no coinciden
 * (comprar en ml un insumo medido en g) — no un número silencioso.
 */
export function toBaseQty(
  qty: number,
  unit: PurchaseUnit,
  baseUnit: BaseUnit,
): { ok: true; baseQty: number } | { ok: false; error: "incompatible_unit" } {
  if (dimensionOf(unit) !== dimensionOf(baseUnit)) {
    return { ok: false, error: "incompatible_unit" };
  }
  return { ok: true, baseQty: convert({ value: qty, unit }, baseUnit).value };
}

/**
 * Costo por unidad base (centavos enteros) = lo pagado / cantidad en unidad base.
 * `baseQty` debe ser > 0 (lo garantiza el caller tras `toBaseQty`).
 */
export function costPerBaseUnit(pricePaidCents: number, baseQty: number): number {
  if (!(baseQty > 0)) {
    throw new Error(`baseQty debe ser > 0; recibí ${baseQty}`);
  }
  return round(pricePaidCents / baseQty);
}

/**
 * Promedio ponderado por cantidad sobre TODAS las compras del insumo:
 * Σ pagado / Σ cantidad base, redondeado a centavos. Determinístico y
 * recomputable desde el historial de compras (no necesita stock).
 */
export function weightedAvgCostCents(
  items: ReadonlyArray<{ baseQty: number; pricePaidCents: number }>,
): number {
  let totalQty = 0;
  let totalPaid = 0;
  for (const it of items) {
    totalQty += it.baseQty;
    totalPaid += it.pricePaidCents;
  }
  if (!(totalQty > 0)) return 0;
  return round(totalPaid / totalQty);
}

/** Umbral de alerta de variación de precio (fracción): +15%. */
export const PRICE_ALERT_THRESHOLD = 0.15;

/**
 * Variación del nuevo costo unitario vs el costo vigente anterior, como fracción
 * (0.2 = +20%). `null` si no había costo previo (> 0) con qué comparar.
 */
export function priceVariation(
  previousCostCents: number,
  newUnitCostCents: number,
): number | null {
  if (!(previousCostCents > 0)) return null;
  return (newUnitCostCents - previousCostCents) / previousCostCents;
}

/** ¿La variación dispara alerta (subió ≥ umbral)? */
export function isPriceAlert(variation: number | null): boolean {
  return variation !== null && variation >= PRICE_ALERT_THRESHOLD;
}
