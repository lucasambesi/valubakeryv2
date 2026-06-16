/**
 * Precio sugerido (E4): markup o margen objetivo + redondeo a número "lindo".
 *
 * - markup: precio = costo × (1 + value)        value ≥ 0
 * - margen: precio = costo / (1 − value)         value ∈ [0, 1)
 *
 * El precio final lo ajusta a mano la repostera; esto sólo sugiere.
 */

import { CostingError } from "./errors";
import { cents, roundCents, type Money } from "./money";
import type {
  MarginAlert,
  MarginThresholds,
  PriceCost,
  Pricing,
  Rounding,
} from "./types";

/** Redondea un precio al paso "lindo" (ej. múltiplos de $50). */
export function applyRounding(price: Money, rounding?: Rounding): Money {
  if (!rounding || rounding.step <= 0) return price;
  const n = price / rounding.step;
  const mode = rounding.mode ?? "nearest";
  const k =
    mode === "up" ? Math.ceil(n) : mode === "down" ? Math.floor(n) : Math.round(n);
  return cents(k * rounding.step);
}

export function suggestedPrice(
  cost: Money,
  pricing: Pricing,
  rounding?: Rounding,
): PriceCost {
  if (cost < 0) {
    throw new CostingError("NEGATIVE_VALUE", `Costo negativo: ${cost}`);
  }

  let rawPrice: Money;
  if (pricing.mode === "markup") {
    if (!(pricing.value >= 0)) {
      throw new CostingError(
        "INVALID_PRICING",
        `El markup debe ser ≥ 0; recibí ${pricing.value}`,
      );
    }
    rawPrice = roundCents(cost * (1 + pricing.value));
  } else {
    if (!(pricing.value >= 0 && pricing.value < 1)) {
      throw new CostingError(
        "INVALID_PRICING",
        `El margen debe estar en [0, 1); recibí ${pricing.value}`,
      );
    }
    rawPrice = roundCents(cost / (1 - pricing.value));
  }

  const price = applyRounding(rawPrice, rounding);
  const profit = cents(price - cost);
  const markupPct = cost === 0 ? 0 : (price - cost) / cost;
  const marginPct = price === 0 ? 0 : (price - cost) / price;

  return {
    mode: pricing.mode,
    value: pricing.value,
    cost,
    rawPrice,
    price,
    rounding,
    profit,
    markupPct,
    marginPct,
  };
}

/**
 * Clasifica el margen de un precio para alertas: "negative" si no cubre el costo,
 * "low" si está por debajo del margen deseado, "ok" si está en regla. El redondeo
 * "down" puede dejar el precio por debajo del costo, de ahí el chequeo de profit.
 */
export function marginStatus(
  price: PriceCost,
  thresholds: MarginThresholds,
): MarginAlert {
  if (price.profit < 0) return "negative";
  if (price.marginPct < thresholds.lowMarginPct) return "low";
  return "ok";
}
