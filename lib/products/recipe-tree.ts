/**
 * Armado del árbol `Recipe` del motor desde filas planas (las recetas que entran
 * a un producto). Funciones PURAS con detección de ciclos al construir.
 *
 * Es la misma lógica que `lib/recipes/costing.ts`, reimplementada acá: el track
 * sólo edita `lib/products/**` y consume el motor; no importa de `lib/recipes`.
 * Las tablas de recetas/insumos se LEEN (read-only) en `load.ts`.
 */
import {
  CostingError,
  type Quantity,
  type Recipe,
  type RecipeComponent,
  type RecipeLine,
  type Supply,
  type Unit,
  cents,
} from "@valubakery/shared/costing";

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
  /** Override de merma (%); null = hereda la del insumo. */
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

export interface RecipeData {
  recipesById: ReadonlyMap<string, RecipeRow>;
  ingredientsByRecipe: ReadonlyMap<string, IngredientRow[]>;
  componentsByRecipe: ReadonlyMap<string, ComponentRow[]>;
  suppliesById: ReadonlyMap<string, SupplyCostRow>;
}

/** `Supply` del motor para un insumo. `currentCostCents ≤ 0` ⇒ sin precio (MISSING_PRICE). */
export function buildSupply(supplyId: string, data: RecipeData): Supply {
  const row = data.suppliesById.get(supplyId);
  const priced = row != null && row.currentCostCents > 0;
  return {
    id: supplyId,
    name: row?.name ?? "(insumo no encontrado)",
    unitCost: priced
      ? { cents: cents(row.currentCostCents), per: { value: 1, unit: row.baseUnit as Unit } }
      : undefined,
    defaultWastePct: row ? row.defaultWastePct / 100 : 0,
  };
}

/** Construye el `Recipe` del motor para `targetId` (recursivo, anti-ciclos). */
export function buildRecipeTree(
  targetId: string,
  path: string[],
  data: RecipeData,
  isRoot = true,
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
    throw new Error(`receta no encontrada al costear: ${targetId}`);
  }

  const hasYield = row.yieldQty != null && row.yieldUnit != null;
  const yieldQ: Quantity = hasYield
    ? { value: row.yieldQty as number, unit: row.yieldUnit as Unit }
    : isRoot
      ? { value: 1, unit: "unit" }
      : { value: 0, unit: "g" };

  const lines: RecipeLine[] = (data.ingredientsByRecipe.get(targetId) ?? []).map(
    (ing) => ({
      supply: buildSupply(ing.supplyId, data),
      qty: { value: ing.qty, unit: ing.unit as Unit },
      wastePct: ing.wastePct != null ? ing.wastePct / 100 : undefined,
    }),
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
