/** Líneas de la receta: ingredientes (insumos) y componentes (sub-recetas). */
import { and, eq, isNull } from "drizzle-orm";
import type {
  AddComponentInput,
  AddIngredientInput,
  RecipeDetail,
  UpdateComponentInput,
  UpdateIngredientInput,
} from "@valubakery/shared/contracts/recipes";
import { db } from "@/lib/db";
import { recipeComponents, recipeIngredients, supplies } from "@/lib/db/schema";
import type { ComponentRow } from "./costing";
import { txDb } from "./db-tx";
import { loadRecipeData } from "./load";
import { getRecipe, ownedRecipeExists } from "./recipes";

async function detailOf(
  businessId: string,
  recipeId: string,
): Promise<RecipeDetail> {
  const d = await getRecipe(businessId, recipeId);
  if (!d) throw new Error("receta no encontrada tras la operación");
  return d;
}

// ─── Ingredientes ────────────────────────────────────────────────────────────

export async function addIngredient(
  businessId: string,
  recipeId: string,
  input: AddIngredientInput,
): Promise<
  | { ok: true; data: RecipeDetail }
  | { ok: false; error: "not_found" | "supply_not_found" }
> {
  if (!(await ownedRecipeExists(businessId, recipeId))) {
    return { ok: false, error: "not_found" };
  }
  const [supply] = await db
    .select({ id: supplies.id })
    .from(supplies)
    .where(
      and(
        eq(supplies.id, input.supplyId),
        eq(supplies.businessId, businessId),
        isNull(supplies.deletedAt),
      ),
    )
    .limit(1);
  if (!supply) return { ok: false, error: "supply_not_found" };

  await txDb.insert(recipeIngredients).values({
    recipeId,
    supplyId: input.supplyId,
    qty: String(input.qty),
    unit: input.unit,
    wastePct: input.wastePct == null ? null : String(input.wastePct),
  });
  return { ok: true, data: await detailOf(businessId, recipeId) };
}

export async function updateIngredient(
  businessId: string,
  recipeId: string,
  ingredientId: string,
  input: UpdateIngredientInput,
): Promise<{ ok: true; data: RecipeDetail } | { ok: false; error: "not_found" }> {
  if (!(await ownedRecipeExists(businessId, recipeId))) {
    return { ok: false, error: "not_found" };
  }
  const [ing] = await db
    .select({ id: recipeIngredients.id })
    .from(recipeIngredients)
    .where(
      and(
        eq(recipeIngredients.id, ingredientId),
        eq(recipeIngredients.recipeId, recipeId),
      ),
    )
    .limit(1);
  if (!ing) return { ok: false, error: "not_found" };

  await txDb
    .update(recipeIngredients)
    .set({
      ...(input.qty !== undefined ? { qty: String(input.qty) } : {}),
      ...(input.unit !== undefined ? { unit: input.unit } : {}),
      ...(input.wastePct !== undefined
        ? { wastePct: input.wastePct == null ? null : String(input.wastePct) }
        : {}),
    })
    .where(eq(recipeIngredients.id, ingredientId));
  return { ok: true, data: await detailOf(businessId, recipeId) };
}

export async function removeIngredient(
  businessId: string,
  recipeId: string,
  ingredientId: string,
): Promise<{ ok: true; data: RecipeDetail } | { ok: false; error: "not_found" }> {
  if (!(await ownedRecipeExists(businessId, recipeId))) {
    return { ok: false, error: "not_found" };
  }
  const [row] = await txDb
    .delete(recipeIngredients)
    .where(
      and(
        eq(recipeIngredients.id, ingredientId),
        eq(recipeIngredients.recipeId, recipeId),
      ),
    )
    .returning({ id: recipeIngredients.id });
  if (!row) return { ok: false, error: "not_found" };
  return { ok: true, data: await detailOf(businessId, recipeId) };
}

// ─── Componentes (sub-recetas) ───────────────────────────────────────────────

/** ¿`from` alcanza a `target` siguiendo aristas parent→child? (para detectar ciclos). */
function reaches(
  from: string,
  target: string,
  edges: ReadonlyMap<string, ComponentRow[]>,
): boolean {
  const stack = [from];
  const seen = new Set<string>();
  while (stack.length > 0) {
    const cur = stack.pop() as string;
    if (cur === target) return true;
    if (seen.has(cur)) continue;
    seen.add(cur);
    for (const e of edges.get(cur) ?? []) stack.push(e.childRecipeId);
  }
  return false;
}

export async function addComponent(
  businessId: string,
  recipeId: string,
  input: AddComponentInput,
): Promise<
  | { ok: true; data: RecipeDetail }
  | { ok: false; error: "not_found" | "child_not_found" | "would_create_cycle" }
> {
  if (!(await ownedRecipeExists(businessId, recipeId))) {
    return { ok: false, error: "not_found" };
  }
  if (input.childRecipeId === recipeId) {
    return { ok: false, error: "would_create_cycle" };
  }
  if (!(await ownedRecipeExists(businessId, input.childRecipeId))) {
    return { ok: false, error: "child_not_found" };
  }
  // Agregar parent→child cierra un ciclo si child ya alcanza a parent.
  const { data } = await loadRecipeData(businessId);
  if (reaches(input.childRecipeId, recipeId, data.componentsByRecipe)) {
    return { ok: false, error: "would_create_cycle" };
  }

  await txDb.insert(recipeComponents).values({
    parentRecipeId: recipeId,
    childRecipeId: input.childRecipeId,
    qty: String(input.qty),
    unit: input.unit,
  });
  return { ok: true, data: await detailOf(businessId, recipeId) };
}

export async function updateComponent(
  businessId: string,
  recipeId: string,
  componentId: string,
  input: UpdateComponentInput,
): Promise<{ ok: true; data: RecipeDetail } | { ok: false; error: "not_found" }> {
  if (!(await ownedRecipeExists(businessId, recipeId))) {
    return { ok: false, error: "not_found" };
  }
  const [comp] = await db
    .select({ id: recipeComponents.id })
    .from(recipeComponents)
    .where(
      and(
        eq(recipeComponents.id, componentId),
        eq(recipeComponents.parentRecipeId, recipeId),
      ),
    )
    .limit(1);
  if (!comp) return { ok: false, error: "not_found" };

  await txDb
    .update(recipeComponents)
    .set({
      ...(input.qty !== undefined ? { qty: String(input.qty) } : {}),
      ...(input.unit !== undefined ? { unit: input.unit } : {}),
    })
    .where(eq(recipeComponents.id, componentId));
  return { ok: true, data: await detailOf(businessId, recipeId) };
}

export async function removeComponent(
  businessId: string,
  recipeId: string,
  componentId: string,
): Promise<{ ok: true; data: RecipeDetail } | { ok: false; error: "not_found" }> {
  if (!(await ownedRecipeExists(businessId, recipeId))) {
    return { ok: false, error: "not_found" };
  }
  const [row] = await txDb
    .delete(recipeComponents)
    .where(
      and(
        eq(recipeComponents.id, componentId),
        eq(recipeComponents.parentRecipeId, recipeId),
      ),
    )
    .returning({ id: recipeComponents.id });
  if (!row) return { ok: false, error: "not_found" };
  return { ok: true, data: await detailOf(businessId, recipeId) };
}
