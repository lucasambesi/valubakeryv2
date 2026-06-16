/**
 * Dinero: SIEMPRE entero en centavos. Nada de floats.
 *
 * `Money` es un `number` con marca nominal para que el compilador impida pasar
 * un peso crudo (o un float) donde se esperan centavos. Las tasas y fracciones
 * físicas (merma, factores de unidad) sí pueden ser fraccionarias; el dinero no.
 * Se redondea UNA sola vez, al producir un total, con `roundCents`.
 */

import { CostingError } from "./errors";

export type Money = number & { readonly __brand: "Money" };

/** Construye Money desde un entero de centavos ya conocido (input/literal). */
export function cents(n: number): Money {
  if (!Number.isInteger(n)) {
    throw new CostingError(
      "INVALID_MONEY",
      `El dinero debe ser un entero de centavos; recibí ${n}`,
    );
  }
  return n as Money;
}

/** Redondea un monto calculado a centavos enteros (medio away-from-zero). */
export function roundCents(x: number): Money {
  if (!Number.isFinite(x)) {
    throw new CostingError("INVALID_MONEY", `Monto no finito: ${x}`);
  }
  const r = x < 0 ? -Math.round(-x) : Math.round(x);
  // `-0 === 0` es true, así que esto también normaliza el -0.
  return (r === 0 ? 0 : r) as Money;
}

/** Suma de centavos (todos enteros → entero). */
export function addCents(...xs: Money[]): Money {
  let sum = 0;
  for (const x of xs) sum += x;
  return cents(sum);
}
