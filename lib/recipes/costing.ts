/**
 * Puente Recetario → motor de costeo (E4). Funciones PURAS (sin DB): arman el
 * árbol `Recipe` del motor desde filas planas y mapean el resultado al DTO del
 * contrato. NO recalculan costo a mano — eso es `@valubakery/shared/costing`.
 *
 * Detalles que importan:
 *  - Detección de ciclos AL ARMAR el árbol (si no, loopea antes de llegar al
 *    motor); usa el mismo `CostingError("CYCLE_DETECTED")`.
 *  - Mermas en DB = porcentaje (0..100) → fracción (/100) para el motor.
 *  - `currentCostCents ≤ 0` ⇒ insumo SIN precio ⇒ MISSING_PRICE (nunca 0 silencioso).
 *  - `yield` opcional: el root sin yield usa un yield ficticio sólo para obtener el
 *    TOTAL; el costo por unidad se anula. Una SUB-receta sin yield sí es ZERO_YIELD
 *    (no se puede prorratear lo que no define cuánto rinde).
 */
import type {
  CostErrorCode,
  QuantityUnit,
  RecipeCostBreakdown,
  RecipeCostLine,
  RecipeCostResult,
} from "@valubakery/shared/contracts/recipes";
import {
  CostingError,
  type CostingErrorCode,
  type Quantity,
  type Recipe,
  type RecipeComponent,
  type RecipeLine,
  type Supply,
  type Unit,
  cents,
  recipeCost,
  tryCosting,
} from "@valubakery/shared/costing";

// ─── Filas planas que arma el service desde Drizzle (numeric ya a number) ─────

export interface RecipeRow {
  id: string;
  name: string;
  kind: "base" | "final";
  yieldQty: number | null;
  yieldUnit: string | null;
  prepMinutes: number;
  /** Merma de la receta, porcentaje 0..100. */
  wastePct: number;
}

export interface IngredientRow {
  id: string;
  recipeId: string;
  supplyId: string;
  qty: number;
  unit: string;
  /** Override de merma, porcentaje 0..100; null = hereda la del insumo. */
  wastePct: number | null;
}

export interface ComponentRow {
  id: string;
  parentRecipeId: string;
  childRecipeId: string;
  qty: number;
  unit: string;
}

export interface SupplyCostRow {
  id: string;
  name: string;
  baseUnit: string;
  currentCostCents: number;
  /** Merma por defecto del insumo, porcentaje 0..100. */
  defaultWastePct: number;
}

// `ReadonlyMap` (covariante en el valor): deja que el service pase filas "ricas"
// (FullRecipeRow ⊇ RecipeRow) sin chocar con la invariancia de `Map`. El costeo
// sólo lee estos mapas.
export interface RecipeData {
  recipesById: ReadonlyMap<string, RecipeRow>;
  ingredientsByRecipe: ReadonlyMap<string, IngredientRow[]>;
  componentsByRecipe: ReadonlyMap<string, ComponentRow[]>;
  suppliesById: ReadonlyMap<string, SupplyCostRow>;
}

// ─── Armado del árbol del motor (recursivo, con detección de ciclos) ─────────

/**
 * Construye el `Recipe` del motor para `targetId`. `path` es la pila de ids en
 * curso (ciclos). `isRoot` decide el manejo del yield faltante.
 */
function buildRecipeTree(
  targetId: string,
  path: string[],
  data: RecipeData,
  isRoot: boolean,
): Recipe {
  if (path.includes(targetId)) {
    const cyclePath = [...path, targetId];
    throw new CostingError(
      "CYCLE_DETECTED",
      `Ciclo de recetas: ${cyclePath.join(" → ")}`,
      { cyclePath, recipeId: targetId },
    );
  }

  const row = data.recipesById.get(targetId);
  if (!row) {
    // Inalcanzable por flujo normal (la baja de una receta usada como
    // sub-receta está bloqueada); si pasa, es un bug → 500.
    throw new Error(`receta no encontrada al costear: ${targetId}`);
  }

  const hasYield = row.yieldQty != null && row.yieldUnit != null;
  const yieldQ: Quantity = hasYield
    ? { value: row.yieldQty as number, unit: row.yieldUnit as Unit }
    : isRoot
      ? { value: 1, unit: "unit" } // ficticio: deja calcular el total; el per-unit se anula
      : { value: 0, unit: "g" }; // sub-receta sin yield → ZERO_YIELD explícito

  const lines: RecipeLine[] = (data.ingredientsByRecipe.get(targetId) ?? []).map(
    (ing) => {
      const supplyRow = data.suppliesById.get(ing.supplyId);
      const priced = supplyRow != null && supplyRow.currentCostCents > 0;
      const supply: Supply = {
        id: ing.supplyId,
        name: supplyRow?.name ?? "(insumo no encontrado)",
        // Sin precio (>0) ⇒ unitCost undefined ⇒ MISSING_PRICE al costear.
        unitCost: priced
          ? {
              cents: cents(supplyRow.currentCostCents),
              per: { value: 1, unit: supplyRow.baseUnit as Unit },
            }
          : undefined,
        defaultWastePct: supplyRow ? supplyRow.defaultWastePct / 100 : 0,
      };
      return {
        supply,
        qty: { value: ing.qty, unit: ing.unit as Unit },
        wastePct: ing.wastePct != null ? ing.wastePct / 100 : undefined,
      };
    },
  );

  const nextPath = [...path, targetId];
  const components: RecipeComponent[] = (
    data.componentsByRecipe.get(targetId) ?? []
  ).map((comp) => ({
    recipe: buildRecipeTree(comp.childRecipeId, nextPath, data, false),
    qty: { value: comp.qty, unit: comp.unit as Unit },
  }));

  return {
    id: row.id,
    name: row.name,
    yield: yieldQ,
    prepMinutes: row.prepMinutes,
    wastePct: row.wastePct / 100,
    lines,
    components,
  };
}

function mapErrorCode(code: CostingErrorCode): CostErrorCode {
  switch (code) {
    case "MISSING_PRICE":
      return "missing_price";
    case "ZERO_YIELD":
      return "zero_yield";
    case "CYCLE_DETECTED":
      return "cycle";
    case "INCOMPATIBLE_UNITS":
      return "incompatible_units";
    case "UNKNOWN_UNIT":
      return "unknown_unit";
    case "NEGATIVE_VALUE":
      return "negative_value";
    default:
      return "error";
  }
}

export interface RecipeCostComputed {
  result: RecipeCostResult;
  /** Costo por id de fila de ingrediente (vacío si el costeo falló). */
  ingredientCostById: Map<string, number>;
  /** Costo prorrateado por id de fila de componente (vacío si falló). */
  componentCostById: Map<string, number>;
}

/**
 * Costea `targetId` con el motor y devuelve el DTO + los costos por línea
 * (alineados por índice con el orden de carga, robusto ante insumos repetidos).
 */
export function computeRecipeCost(
  targetId: string,
  data: RecipeData,
): RecipeCostComputed {
  const out = tryCosting(() => recipeCost(buildRecipeTree(targetId, [], data, true)));
  if (!out.ok) {
    return {
      result: { ok: false, error: mapErrorCode(out.error.code) },
      ingredientCostById: new Map(),
      componentCostById: new Map(),
    };
  }

  const rc = out.value;
  const row = data.recipesById.get(targetId);
  const hasYield = row != null && row.yieldQty != null && row.yieldUnit != null;

  const lines: RecipeCostLine[] = [
    ...rc.ingredients.map((i) => ({
      name: i.name,
      cents: i.cost as number,
      kind: "ingredient" as const,
    })),
    ...rc.components.map((c) => ({
      name: c.name,
      cents: c.cost as number,
      kind: "component" as const,
    })),
  ];

  const breakdown: RecipeCostBreakdown = {
    totalCents: rc.total,
    subtotalCents: rc.subtotal,
    wasteAmountCents: rc.wasteAmount,
    wastePct: row?.wastePct ?? 0,
    ingredientsCents: rc.ingredients.reduce((s, i) => s + i.cost, 0),
    componentsCents: rc.components.reduce((s, c) => s + c.cost, 0),
    costPerYieldUnitCents: hasYield ? rc.costPerYieldUnit : null,
    yieldQty: hasYield ? (row.yieldQty as number) : null,
    yieldUnit: hasYield ? (row.yieldUnit as QuantityUnit) : null,
    lines,
  };

  const ingredientCostById = new Map<string, number>();
  const ingRows = data.ingredientsByRecipe.get(targetId) ?? [];
  rc.ingredients.forEach((lc, i) => {
    const r = ingRows[i];
    if (r) ingredientCostById.set(r.id, lc.cost);
  });

  const componentCostById = new Map<string, number>();
  const compRows = data.componentsByRecipe.get(targetId) ?? [];
  rc.components.forEach((cc, i) => {
    const r = compRows[i];
    if (r) componentCostById.set(r.id, cc.cost);
  });

  return { result: { ok: true, breakdown }, ingredientCostById, componentCostById };
}
