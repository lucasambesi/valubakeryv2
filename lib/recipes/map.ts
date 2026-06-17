/** Mapeo de filas cargadas + costo → DTOs del contrato. */
import type {
  ComponentDto,
  IngredientDto,
  QuantityUnit,
  RecipeCostResult,
  RecipeDetail,
  RecipeSummary,
} from "@valubakery/shared/contracts/recipes";
import type { ComponentRow, IngredientRow, RecipeData } from "./costing";
import type { RecipeCostComputed } from "./costing";
import type { FullRecipeRow } from "./load";

export function toRecipeSummary(
  full: FullRecipeRow,
  data: RecipeData,
  cost: RecipeCostResult,
): RecipeSummary {
  return {
    id: full.id,
    name: full.name,
    category: full.category,
    kind: full.kind,
    yieldQty: full.yieldQty,
    yieldUnit: full.yieldUnit as QuantityUnit | null,
    prepMinutes: full.prepMinutes,
    wastePct: full.wastePct,
    photo: full.photo,
    ingredientCount: data.ingredientsByRecipe.get(full.id)?.length ?? 0,
    componentCount: data.componentsByRecipe.get(full.id)?.length ?? 0,
    cost,
    updatedAt: full.updatedAt.toISOString(),
  };
}

function toIngredientDto(
  row: IngredientRow,
  data: RecipeData,
  costById: Map<string, number>,
): IngredientDto {
  const supply = data.suppliesById.get(row.supplyId);
  return {
    id: row.id,
    supplyId: row.supplyId,
    supplyName: supply?.name ?? "(insumo no encontrado)",
    supplyBaseUnit: supply?.baseUnit ?? "",
    qty: row.qty,
    unit: row.unit as QuantityUnit,
    wastePct: row.wastePct,
    lineCostCents: costById.get(row.id) ?? null,
  };
}

function toComponentDto(
  row: ComponentRow,
  data: RecipeData,
  costById: Map<string, number>,
): ComponentDto {
  const child = data.recipesById.get(row.childRecipeId);
  return {
    id: row.id,
    childRecipeId: row.childRecipeId,
    childName: child?.name ?? "(receta no encontrada)",
    childKind: child?.kind ?? "final",
    childYieldQty: child?.yieldQty ?? null,
    childYieldUnit: (child?.yieldUnit ?? null) as QuantityUnit | null,
    qty: row.qty,
    unit: row.unit as QuantityUnit,
    costCents: costById.get(row.id) ?? null,
  };
}

export function toRecipeDetail(
  full: FullRecipeRow,
  data: RecipeData,
  computed: RecipeCostComputed,
  usedInCount: number,
): RecipeDetail {
  const ingredients = (data.ingredientsByRecipe.get(full.id) ?? []).map((r) =>
    toIngredientDto(r, data, computed.ingredientCostById),
  );
  const components = (data.componentsByRecipe.get(full.id) ?? []).map((r) =>
    toComponentDto(r, data, computed.componentCostById),
  );
  return {
    ...toRecipeSummary(full, data, computed.result),
    instructions: full.instructions,
    ingredients,
    components,
    usedInCount,
  };
}
