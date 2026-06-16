/**
 * Costeo de productos (E4): capas insumos + packaging + mano de obra + overhead,
 * con un único markup/margen arriba y desglose explicable.
 *
 * Acá vivía el bug ×1000 del viejo: `ProductMaterialDto.GetTotal` sumaba el
 * material al total SIN convertir la unidad. Ahora tanto las recetas
 * (prorrateadas) como el packaging (líneas) convierten unidad sí o sí.
 */

import { addCents, roundCents } from "./money";
import { suggestedPrice } from "./pricing";
import { componentCost, lineCost } from "./recipe";
import { CostingError } from "./errors";
import type { ComponentCost, LineCost, Product, ProductCost, RecipeCost } from "./types";

export function productCost(product: Product): ProductCost {
  // Una sola memo para todo el árbol del producto (sub-recetas compartidas no se
  // recomputan). Cada receta del producto arranca con path vacío: son árboles
  // independientes, pero la memo se comparte.
  const memo = new Map<string, RecipeCost>();

  // Capa 1 — insumos vía recetas, prorrateadas (con conversión de unidad).
  const recipes: ComponentCost[] = product.recipes.map((pr) =>
    componentCost(pr.recipe, pr.qty, [], memo),
  );

  // Capa 2 — packaging: líneas como ingredientes (con conversión de unidad).
  const packaging: LineCost[] = product.packaging.map((p) =>
    lineCost({ supply: p.supply, qty: p.qty }),
  );

  const ingredients = addCents(...recipes.map((r) => r.cost));
  const packagingTotal = addCents(...packaging.map((p) => p.cost));

  // Capa 3 — mano de obra (sólo armado de la presentación).
  if (product.labor.minutes < 0) {
    throw new CostingError(
      "NEGATIVE_VALUE",
      `Minutos de mano de obra negativos (${product.labor.minutes}) en "${product.name}"`,
    );
  }
  const laborCost = roundCents(
    (product.labor.hourlyRateCents * product.labor.minutes) / 60,
  );

  // Capa 4 — overhead: % sobre (insumos + packaging + mano de obra).
  if (product.overhead.pct < 0) {
    throw new CostingError(
      "NEGATIVE_VALUE",
      `Overhead negativo (${product.overhead.pct}) en "${product.name}"`,
    );
  }
  const overheadBase = addCents(ingredients, packagingTotal, laborCost);
  const overheadCost = roundCents(overheadBase * product.overhead.pct);

  const totalCost = addCents(overheadBase, overheadCost);

  const price = suggestedPrice(totalCost, product.pricing, product.rounding);

  return {
    productId: product.id,
    name: product.name,
    recipes,
    packaging,
    labor: {
      minutes: product.labor.minutes,
      hourlyRateCents: product.labor.hourlyRateCents,
      cost: laborCost,
    },
    overhead: {
      pct: product.overhead.pct,
      base: overheadBase,
      cost: overheadCost,
    },
    layers: {
      ingredients,
      packaging: packagingTotal,
      labor: laborCost,
      overhead: overheadCost,
    },
    totalCost,
    price,
  };
}
