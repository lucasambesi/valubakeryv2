/**
 * Errores tipados del motor de costeo (E4).
 *
 * Regla de oro: el motor NUNCA devuelve 0 en silencio ante un dato faltante o
 * inconsistente. Lanza un `CostingError` con un `code` discriminado. El service
 * layer envuelve con `tryCosting(...)` para obtener el `{ ok, error }` del repo.
 */

export type CostingErrorCode =
  | "INCOMPATIBLE_UNITS" // se mezclaron dimensiones (g con ml, etc.)
  | "UNKNOWN_UNIT" // unidad no registrada
  | "CYCLE_DETECTED" // receta que se referencia a sí misma (directa o indirecta)
  | "MISSING_PRICE" // insumo sin costo
  | "ZERO_YIELD" // rendimiento ≤ 0 (división por cero)
  | "NEGATIVE_VALUE" // cantidad, merma, costo o tiempo negativos
  | "INVALID_PRICING" // markup < 0, margen fuera de [0,1)
  | "INVALID_MONEY"; // dinero no entero / no finito (centavos)

export interface CostingErrorDetails {
  /** Camino del ciclo, ej. ["torta", "relleno", "torta"]. */
  cyclePath?: string[];
  supplyId?: string;
  recipeId?: string;
  unit?: string;
  [key: string]: unknown;
}

export class CostingError extends Error {
  readonly code: CostingErrorCode;
  readonly details?: CostingErrorDetails;

  constructor(
    code: CostingErrorCode,
    message: string,
    details?: CostingErrorDetails,
  ) {
    super(message);
    this.name = "CostingError";
    this.code = code;
    this.details = details;
  }
}

/** Estilo `{ ok, error }` del repo (ver contracts/auth.ts). */
export type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: CostingError };

/**
 * Envuelve una operación del motor y captura los `CostingError` como Result.
 * Los errores que NO son de costeo (bugs reales) se propagan.
 */
export function tryCosting<T>(fn: () => T): Result<T> {
  try {
    return { ok: true, value: fn() };
  } catch (e) {
    if (e instanceof CostingError) return { ok: false, error: e };
    throw e;
  }
}
