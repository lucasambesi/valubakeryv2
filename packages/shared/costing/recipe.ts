/**
 * Costeo de líneas y recetas (E4).
 *
 * - `lineCost`: costo de un ingrediente, con conversión de unidad obligatoria y
 *   recargo de merma (×(1+merma)).
 * - `recipeCost`: Σ ingredientes + Σ sub-recetas (RECURSIVO), con detección de
 *   ciclos y memoización por id. La merma de receta es un recargo sobre el subtotal.
 */

import { CostingError } from "./errors";
import { addCents, roundCents } from "./money";
import { convert, toBase, type Quantity } from "./units";
import type {
  ComponentCost,
  LineCost,
  Recipe,
  RecipeCost,
  RecipeLine,
} from "./types";

/** Costo de una línea de ingrediente (con conversión de unidad + merma). */
export function lineCost(line: RecipeLine): LineCost {
  const { supply, qty } = line;

  if (!supply.unitCost) {
    throw new CostingError(
      "MISSING_PRICE",
      `El insumo "${supply.name}" no tiene precio cargado`,
      { supplyId: supply.id },
    );
  }
  const wastePct = line.wastePct ?? supply.defaultWastePct ?? 0;
  if (wastePct < 0) {
    throw new CostingError(
      "NEGATIVE_VALUE",
      `Merma negativa (${wastePct}) en "${supply.name}"`,
      { supplyId: supply.id },
    );
  }
  if (qty.value < 0) {
    throw new CostingError(
      "NEGATIVE_VALUE",
      `Cantidad negativa (${qty.value}) en "${supply.name}"`,
      { supplyId: supply.id },
    );
  }

  const effectiveQty: Quantity = {
    value: qty.value * (1 + wastePct),
    unit: qty.unit,
  };

  // convert valida que qty y `per` sean de la misma dimensión (si no, lanza).
  const effInPerUnit = convert(effectiveQty, supply.unitCost.per.unit);
  const perValue = supply.unitCost.per.value;
  if (perValue <= 0) {
    throw new CostingError(
      "NEGATIVE_VALUE",
      `Costo unitario inválido (per ≤ 0) en "${supply.name}"`,
      { supplyId: supply.id },
    );
  }
  const cost = roundCents(
    supply.unitCost.cents * (effInPerUnit.value / perValue),
  );

  return {
    supplyId: supply.id,
    name: supply.name,
    qty,
    effectiveQty,
    wastePct,
    cost,
  };
}

/** Costo total de una receta (recursivo, con detección de ciclos). */
export function recipeCost(recipe: Recipe): RecipeCost {
  return costRecipe(recipe, [], new Map());
}

/**
 * Núcleo recursivo. `path` es la pila de ids en curso (para ciclos); `memo`
 * cachea recetas ya calculadas (los diamantes no se recomputan). Exportado para
 * que `productCost` comparta una sola memo en todo el árbol del producto.
 */
export function costRecipe(
  recipe: Recipe,
  path: string[],
  memo: Map<string, RecipeCost>,
): RecipeCost {
  if (path.includes(recipe.id)) {
    const cyclePath = [...path, recipe.id];
    throw new CostingError(
      "CYCLE_DETECTED",
      `Ciclo de recetas: ${cyclePath.join(" → ")}`,
      { cyclePath, recipeId: recipe.id },
    );
  }

  const cached = memo.get(recipe.id);
  if (cached) return cached;

  if (toBase(recipe.yield) <= 0) {
    throw new CostingError(
      "ZERO_YIELD",
      `La receta "${recipe.name}" tiene rendimiento ≤ 0`,
      { recipeId: recipe.id },
    );
  }
  const wastePct = recipe.wastePct ?? 0;
  if (wastePct < 0) {
    throw new CostingError(
      "NEGATIVE_VALUE",
      `Merma negativa (${wastePct}) en la receta "${recipe.name}"`,
      { recipeId: recipe.id },
    );
  }

  const ingredients = recipe.lines.map(lineCost);

  const nextPath = [...path, recipe.id];
  const components: ComponentCost[] = recipe.components.map((comp) =>
    componentCost(comp.recipe, comp.qty, nextPath, memo),
  );

  const subtotal = addCents(
    ...ingredients.map((i) => i.cost),
    ...components.map((c) => c.cost),
  );
  const wasteAmount = roundCents(subtotal * wastePct);
  const total = addCents(subtotal, wasteAmount);
  const costPerYieldUnit = roundCents(total / recipe.yield.value);

  const result: RecipeCost = {
    recipeId: recipe.id,
    name: recipe.name,
    yield: recipe.yield,
    ingredients,
    components,
    subtotal,
    wastePct,
    wasteAmount,
    total,
    costPerYieldUnit,
  };
  memo.set(recipe.id, result);
  return result;
}

/**
 * Costo de usar `qty` de una sub-receta `child`: costo del batch completo × la
 * fracción usada (qty / yield), con conversión de unidad. Reutilizado por
 * `productCost` para prorratear las recetas del producto.
 */
export function componentCost(
  child: Recipe,
  qty: Quantity,
  path: string[],
  memo: Map<string, RecipeCost>,
): ComponentCost {
  const breakdown = costRecipe(child, path, memo);
  // convert valida dimensión contra el rendimiento de la hija (si no, lanza).
  const used = convert(qty, child.yield.unit);
  if (used.value < 0) {
    throw new CostingError(
      "NEGATIVE_VALUE",
      `Cantidad negativa (${qty.value}) de la sub-receta "${child.name}"`,
      { recipeId: child.id },
    );
  }
  const fraction = used.value / child.yield.value;
  const cost = roundCents(breakdown.total * fraction);

  return {
    recipeId: child.id,
    name: child.name,
    qty,
    fraction,
    childTotal: breakdown.total,
    cost,
    breakdown,
  };
}
