/**
 * Unidades de primera clase. Esto es lo que mata el bug ×1000 del viejo:
 * no se puede tocar una cantidad sin su unidad, y convertir entre dimensiones
 * distintas (masa vs volumen) es un error explícito, no un número silencioso.
 *
 * Unidades base por dimensión: g (masa) · ml (volumen) · cm (longitud) · unit (conteo).
 * Las cantidades físicas pueden ser fraccionarias (1,2 kg) — no son dinero.
 */

import { CostingError } from "./errors";

export type Dimension = "mass" | "volume" | "length" | "count";

export type Unit =
  | "mg"
  | "g"
  | "kg"
  | "ml"
  | "l"
  | "mm"
  | "cm"
  | "m"
  | "unit"
  | "dozen";

interface UnitDef {
  dimension: Dimension;
  /** Factor a la unidad base de su dimensión. */
  toBaseFactor: number;
}

const UNITS = {
  mg: { dimension: "mass", toBaseFactor: 0.001 },
  g: { dimension: "mass", toBaseFactor: 1 },
  kg: { dimension: "mass", toBaseFactor: 1000 },
  ml: { dimension: "volume", toBaseFactor: 1 },
  l: { dimension: "volume", toBaseFactor: 1000 },
  mm: { dimension: "length", toBaseFactor: 0.1 },
  cm: { dimension: "length", toBaseFactor: 1 },
  m: { dimension: "length", toBaseFactor: 100 },
  unit: { dimension: "count", toBaseFactor: 1 },
  dozen: { dimension: "count", toBaseFactor: 12 },
} satisfies Record<Unit, UnitDef>;

export interface Quantity {
  value: number;
  unit: Unit;
}

/** Definición de una unidad; lanza si la unidad es desconocida (input externo). */
export function unitDef(unit: Unit): UnitDef {
  // Cast a Record<string,...> para que el lookup contemple unidades inválidas
  // que entren por un `as Unit` o desde JSON sin validar.
  const def = (UNITS as Record<string, UnitDef>)[unit];
  if (!def) {
    throw new CostingError("UNKNOWN_UNIT", `Unidad desconocida: ${unit}`, {
      unit,
    });
  }
  return def;
}

export function dimensionOf(unit: Unit): Dimension {
  return unitDef(unit).dimension;
}

/** Valor de la cantidad expresado en la unidad base de su dimensión. */
export function toBase(qty: Quantity): number {
  return qty.value * unitDef(qty.unit).toBaseFactor;
}

/**
 * Convierte una cantidad a otra unidad de la MISMA dimensión.
 * Mezclar dimensiones (g → ml) lanza INCOMPATIBLE_UNITS.
 */
export function convert(qty: Quantity, to: Unit): Quantity {
  const from = unitDef(qty.unit);
  const target = unitDef(to);
  if (from.dimension !== target.dimension) {
    throw new CostingError(
      "INCOMPATIBLE_UNITS",
      `No se puede convertir ${qty.unit} (${from.dimension}) a ${to} (${target.dimension})`,
      { unit: qty.unit },
    );
  }
  return { value: toBase(qty) / target.toBaseFactor, unit: to };
}
