/**
 * Carga en bloque los datos del Recetario de un negocio y arma los mapas que
 * consume el costeo (`RecipeData`) + las filas "ricas" para los DTOs. Se carga
 * TODO el recetario porque las sub-recetas anidan arbitrariamente (hay que poder
 * resolver el árbol completo). Lee (read-only) la tabla `supplies` para los costos.
 */
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  recipeComponents,
  recipeIngredients,
  recipes,
  supplies,
} from "@/lib/db/schema";
import type {
  ComponentRow,
  IngredientRow,
  RecipeData,
  RecipeRow,
  SupplyCostRow,
} from "./costing";

export interface FullRecipeRow extends RecipeRow {
  category: string | null;
  instructions: string | null;
  photo: string | null;
  updatedAt: Date;
}

export interface LoadedRecipes {
  data: RecipeData;
  fullById: Map<string, FullRecipeRow>;
  /** En cuántas recetas se usa cada receta como sub-receta (por childRecipeId). */
  usedInCountById: Map<string, number>;
}

export async function loadRecipeData(
  businessId: string,
): Promise<LoadedRecipes> {
  const recipeRows = await db
    .select({
      id: recipes.id,
      name: recipes.name,
      kind: recipes.kind,
      category: recipes.category,
      yieldQty: recipes.yieldQty,
      yieldUnit: recipes.yieldUnit,
      prepMinutes: recipes.prepMinutes,
      wastePct: recipes.wastePct,
      instructions: recipes.instructions,
      photo: recipes.photo,
      updatedAt: recipes.updatedAt,
    })
    .from(recipes)
    .where(and(eq(recipes.businessId, businessId), isNull(recipes.deletedAt)));

  const fullById = new Map<string, FullRecipeRow>();
  for (const r of recipeRows) {
    fullById.set(r.id, {
      id: r.id,
      name: r.name,
      kind: r.kind,
      yieldQty: r.yieldQty == null ? null : Number(r.yieldQty),
      yieldUnit: r.yieldUnit,
      prepMinutes: r.prepMinutes,
      wastePct: Number(r.wastePct),
      category: r.category,
      instructions: r.instructions,
      photo: r.photo,
      updatedAt: r.updatedAt,
    });
  }
  const recipeIds = [...fullById.keys()];

  const ingredientsByRecipe = new Map<string, IngredientRow[]>();
  if (recipeIds.length > 0) {
    const ingRows = await db
      .select({
        id: recipeIngredients.id,
        recipeId: recipeIngredients.recipeId,
        supplyId: recipeIngredients.supplyId,
        qty: recipeIngredients.qty,
        unit: recipeIngredients.unit,
        wastePct: recipeIngredients.wastePct,
      })
      .from(recipeIngredients)
      .where(inArray(recipeIngredients.recipeId, recipeIds));
    for (const r of ingRows) {
      const row: IngredientRow = {
        id: r.id,
        recipeId: r.recipeId,
        supplyId: r.supplyId,
        qty: Number(r.qty),
        unit: r.unit,
        wastePct: r.wastePct == null ? null : Number(r.wastePct),
      };
      const arr = ingredientsByRecipe.get(r.recipeId);
      if (arr) arr.push(row);
      else ingredientsByRecipe.set(r.recipeId, [row]);
    }
  }

  const componentsByRecipe = new Map<string, ComponentRow[]>();
  const usedInCountById = new Map<string, number>();
  if (recipeIds.length > 0) {
    const compRows = await db
      .select({
        id: recipeComponents.id,
        parentRecipeId: recipeComponents.parentRecipeId,
        childRecipeId: recipeComponents.childRecipeId,
        qty: recipeComponents.qty,
        unit: recipeComponents.unit,
      })
      .from(recipeComponents)
      .where(inArray(recipeComponents.parentRecipeId, recipeIds));
    for (const r of compRows) {
      const row: ComponentRow = {
        id: r.id,
        parentRecipeId: r.parentRecipeId,
        childRecipeId: r.childRecipeId,
        qty: Number(r.qty),
        unit: r.unit,
      };
      const arr = componentsByRecipe.get(r.parentRecipeId);
      if (arr) arr.push(row);
      else componentsByRecipe.set(r.parentRecipeId, [row]);
      usedInCountById.set(
        r.childRecipeId,
        (usedInCountById.get(r.childRecipeId) ?? 0) + 1,
      );
    }
  }

  const suppliesById = new Map<string, SupplyCostRow>();
  const supRows = await db
    .select({
      id: supplies.id,
      name: supplies.name,
      baseUnit: supplies.baseUnit,
      currentCostCents: supplies.currentCostCents,
      defaultWastePct: supplies.defaultWastePct,
    })
    .from(supplies)
    .where(and(eq(supplies.businessId, businessId), isNull(supplies.deletedAt)));
  for (const s of supRows) {
    suppliesById.set(s.id, {
      id: s.id,
      name: s.name,
      baseUnit: s.baseUnit,
      currentCostCents: s.currentCostCents,
      defaultWastePct: Number(s.defaultWastePct),
    });
  }

  const data: RecipeData = {
    recipesById: fullById,
    ingredientsByRecipe,
    componentsByRecipe,
    suppliesById,
  };
  return { data, fullById, usedInCountById };
}
