import { and, eq, isNull, ne, sql } from "drizzle-orm";
import type {
  CreateRecipeInput,
  RecipeDetail,
  RecipeKind,
  RecipeSummary,
  UpdateRecipeInput,
} from "@valubakery/shared/contracts/recipes";
import { db } from "@/lib/db";
import { recipeComponents, recipeIngredients, recipes } from "@/lib/db/schema";
import { computeRecipeCost } from "./costing";
import { txDb } from "./db-tx";
import { loadRecipeData } from "./load";
import { toRecipeDetail, toRecipeSummary } from "./map";

export interface ListFilters {
  q?: string;
  category?: string;
  kind?: RecipeKind;
}

/** Lista las recetas del negocio (con costo en vivo), filtrable por nombre/categoría/tipo. */
export async function listRecipes(
  businessId: string,
  filters: ListFilters = {},
): Promise<RecipeSummary[]> {
  const { data, fullById } = await loadRecipeData(businessId);
  const q = filters.q?.trim().toLowerCase();
  const out: RecipeSummary[] = [];
  for (const full of fullById.values()) {
    if (q && !full.name.toLowerCase().includes(q)) continue;
    if (filters.category && full.category !== filters.category) continue;
    if (filters.kind && full.kind !== filters.kind) continue;
    out.push(
      toRecipeSummary(full, data, computeRecipeCost(full.id, data).result),
    );
  }
  out.sort((a, b) => a.name.localeCompare(b.name));
  return out;
}

/** Detalle de una receta (ingredientes + sub-recetas + costo + desglose). */
export async function getRecipe(
  businessId: string,
  id: string,
): Promise<RecipeDetail | null> {
  const { data, fullById, usedInCountById } = await loadRecipeData(businessId);
  const full = fullById.get(id);
  if (!full) return null;
  return toRecipeDetail(
    full,
    data,
    computeRecipeCost(id, data),
    usedInCountById.get(id) ?? 0,
  );
}

/** Existencia + pertenencia al negocio (no borrada). */
export async function ownedRecipeExists(
  businessId: string,
  id: string,
): Promise<boolean> {
  const [r] = await db
    .select({ id: recipes.id })
    .from(recipes)
    .where(
      and(
        eq(recipes.id, id),
        eq(recipes.businessId, businessId),
        isNull(recipes.deletedAt),
      ),
    )
    .limit(1);
  return Boolean(r);
}

export async function createRecipe(
  businessId: string,
  input: CreateRecipeInput,
): Promise<RecipeDetail> {
  const [row] = await txDb
    .insert(recipes)
    .values({
      businessId,
      name: input.name,
      category: input.category ?? null,
      kind: input.kind,
      yieldQty: input.yieldQty == null ? null : String(input.yieldQty),
      yieldUnit: input.yieldUnit ?? null,
      prepMinutes: input.prepMinutes,
      wastePct: String(input.wastePct),
      instructions: input.instructions ?? null,
      photo: input.photo ?? null,
    })
    .returning({ id: recipes.id });
  if (!row) throw new Error("no se pudo crear la receta");
  const detail = await getRecipe(businessId, row.id);
  if (!detail) throw new Error("receta no encontrada tras crearla");
  return detail;
}

export async function updateRecipe(
  businessId: string,
  id: string,
  input: UpdateRecipeInput,
): Promise<{ ok: true; data: RecipeDetail } | { ok: false; error: "not_found" }> {
  if (!(await ownedRecipeExists(businessId, id))) {
    return { ok: false, error: "not_found" };
  }
  await txDb
    .update(recipes)
    .set({
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.kind !== undefined ? { kind: input.kind } : {}),
      ...(input.yieldQty !== undefined
        ? { yieldQty: input.yieldQty == null ? null : String(input.yieldQty) }
        : {}),
      ...(input.yieldUnit !== undefined ? { yieldUnit: input.yieldUnit } : {}),
      ...(input.prepMinutes !== undefined
        ? { prepMinutes: input.prepMinutes }
        : {}),
      ...(input.wastePct !== undefined
        ? { wastePct: String(input.wastePct) }
        : {}),
      ...(input.instructions !== undefined
        ? { instructions: input.instructions }
        : {}),
      ...(input.photo !== undefined ? { photo: input.photo } : {}),
      updatedAt: new Date(),
    })
    .where(eq(recipes.id, id));
  const detail = await getRecipe(businessId, id);
  if (!detail) throw new Error("receta no encontrada tras actualizarla");
  return { ok: true, data: detail };
}

/** Baja lógica. Se bloquea si la receta se usa como sub-receta de otra. */
export async function softDeleteRecipe(
  businessId: string,
  id: string,
): Promise<
  { ok: true } | { ok: false; error: "not_found" | "used_as_component" }
> {
  if (!(await ownedRecipeExists(businessId, id))) {
    return { ok: false, error: "not_found" };
  }
  const [used] = await db
    .select({ id: recipeComponents.id })
    .from(recipeComponents)
    .innerJoin(recipes, eq(recipes.id, recipeComponents.parentRecipeId))
    .where(
      and(
        eq(recipeComponents.childRecipeId, id),
        eq(recipes.businessId, businessId),
        isNull(recipes.deletedAt),
        ne(recipeComponents.parentRecipeId, id),
      ),
    )
    .limit(1);
  if (used) return { ok: false, error: "used_as_component" };

  await txDb
    .update(recipes)
    .set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(eq(recipes.id, id));
  return { ok: true };
}

/** Duplica la receta con sus ingredientes y sub-recetas (mismas hijas). */
export async function duplicateRecipe(
  businessId: string,
  id: string,
): Promise<{ ok: true; data: RecipeDetail } | { ok: false; error: "not_found" }> {
  const [src] = await db
    .select()
    .from(recipes)
    .where(
      and(
        eq(recipes.id, id),
        eq(recipes.businessId, businessId),
        isNull(recipes.deletedAt),
      ),
    )
    .limit(1);
  if (!src) return { ok: false, error: "not_found" };

  const ings = await db
    .select()
    .from(recipeIngredients)
    .where(eq(recipeIngredients.recipeId, id));
  const comps = await db
    .select()
    .from(recipeComponents)
    .where(eq(recipeComponents.parentRecipeId, id));

  const newId = await txDb.transaction(async (tx) => {
    const [n] = await tx
      .insert(recipes)
      .values({
        businessId,
        name: `${src.name} (copia)`,
        category: src.category,
        kind: src.kind,
        yieldQty: src.yieldQty,
        yieldUnit: src.yieldUnit,
        prepMinutes: src.prepMinutes,
        wastePct: src.wastePct,
        instructions: src.instructions,
        photo: src.photo,
      })
      .returning({ id: recipes.id });
    if (!n) throw new Error("no se pudo duplicar la receta");

    if (ings.length > 0) {
      await tx.insert(recipeIngredients).values(
        ings.map((i) => ({
          recipeId: n.id,
          supplyId: i.supplyId,
          qty: i.qty,
          unit: i.unit,
          wastePct: i.wastePct,
        })),
      );
    }
    if (comps.length > 0) {
      await tx.insert(recipeComponents).values(
        comps.map((c) => ({
          parentRecipeId: n.id,
          childRecipeId: c.childRecipeId,
          qty: c.qty,
          unit: c.unit,
        })),
      );
    }
    return n.id;
  });

  const detail = await getRecipe(businessId, newId);
  if (!detail) throw new Error("receta no encontrada tras duplicarla");
  return { ok: true, data: detail };
}

/** Escala el rendimiento y TODAS las cantidades por un factor. */
export async function scaleRecipe(
  businessId: string,
  id: string,
  factor: number,
): Promise<{ ok: true; data: RecipeDetail } | { ok: false; error: "not_found" }> {
  if (!(await ownedRecipeExists(businessId, id))) {
    return { ok: false, error: "not_found" };
  }
  const f = String(factor);
  await txDb.transaction(async (tx) => {
    await tx
      .update(recipes)
      .set({
        yieldQty: sql`${recipes.yieldQty} * ${f}::numeric`,
        updatedAt: new Date(),
      })
      .where(eq(recipes.id, id));
    await tx
      .update(recipeIngredients)
      .set({ qty: sql`${recipeIngredients.qty} * ${f}::numeric` })
      .where(eq(recipeIngredients.recipeId, id));
    await tx
      .update(recipeComponents)
      .set({ qty: sql`${recipeComponents.qty} * ${f}::numeric` })
      .where(eq(recipeComponents.parentRecipeId, id));
  });

  const detail = await getRecipe(businessId, id);
  if (!detail) throw new Error("receta no encontrada tras escalarla");
  return { ok: true, data: detail };
}
