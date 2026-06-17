/** Composición de una presentación: recetas y packaging (insumos). */
import { and, eq, isNull } from "drizzle-orm";
import type {
  AddPresentationRecipeInput,
  AddPresentationSupplyInput,
  ProductDetail,
  UpdateCompositionLineInput,
} from "@valubakery/shared/contracts/products";
import { db } from "@/lib/db";
import {
  presentationRecipes,
  presentationSupplies,
  recipes,
  supplies,
} from "@/lib/db/schema";
import { txDb } from "./db-tx";
import { presentationOwned } from "./presentations";
import { productDetailOrThrow } from "./products";

type NotFound = { ok: false; error: "not_found" };
type Ok = { ok: true; data: ProductDetail };

// ─── Recetas ─────────────────────────────────────────────────────────────────

export async function addPresentationRecipe(
  businessId: string,
  productId: string,
  presentationId: string,
  input: AddPresentationRecipeInput,
): Promise<Ok | NotFound | { ok: false; error: "recipe_not_found" }> {
  if (!(await presentationOwned(businessId, productId, presentationId))) {
    return { ok: false, error: "not_found" };
  }
  const [recipe] = await db
    .select({ id: recipes.id })
    .from(recipes)
    .where(
      and(
        eq(recipes.id, input.recipeId),
        eq(recipes.businessId, businessId),
        isNull(recipes.deletedAt),
      ),
    )
    .limit(1);
  if (!recipe) return { ok: false, error: "recipe_not_found" };

  await txDb.insert(presentationRecipes).values({
    presentationId,
    recipeId: input.recipeId,
    qty: String(input.qty),
    unit: input.unit,
  });
  return { ok: true, data: await productDetailOrThrow(businessId, productId) };
}

export async function updatePresentationRecipe(
  businessId: string,
  productId: string,
  presentationId: string,
  lineId: string,
  input: UpdateCompositionLineInput,
): Promise<Ok | NotFound> {
  if (!(await presentationOwned(businessId, productId, presentationId))) {
    return { ok: false, error: "not_found" };
  }
  const [line] = await db
    .select({ id: presentationRecipes.id })
    .from(presentationRecipes)
    .where(
      and(
        eq(presentationRecipes.id, lineId),
        eq(presentationRecipes.presentationId, presentationId),
      ),
    )
    .limit(1);
  if (!line) return { ok: false, error: "not_found" };

  await txDb
    .update(presentationRecipes)
    .set({
      ...(input.qty !== undefined ? { qty: String(input.qty) } : {}),
      ...(input.unit !== undefined ? { unit: input.unit } : {}),
    })
    .where(eq(presentationRecipes.id, lineId));
  return { ok: true, data: await productDetailOrThrow(businessId, productId) };
}

export async function removePresentationRecipe(
  businessId: string,
  productId: string,
  presentationId: string,
  lineId: string,
): Promise<Ok | NotFound> {
  if (!(await presentationOwned(businessId, productId, presentationId))) {
    return { ok: false, error: "not_found" };
  }
  const [row] = await txDb
    .delete(presentationRecipes)
    .where(
      and(
        eq(presentationRecipes.id, lineId),
        eq(presentationRecipes.presentationId, presentationId),
      ),
    )
    .returning({ id: presentationRecipes.id });
  if (!row) return { ok: false, error: "not_found" };
  return { ok: true, data: await productDetailOrThrow(businessId, productId) };
}

// ─── Packaging (insumos) ─────────────────────────────────────────────────────

export async function addPresentationSupply(
  businessId: string,
  productId: string,
  presentationId: string,
  input: AddPresentationSupplyInput,
): Promise<Ok | NotFound | { ok: false; error: "supply_not_found" }> {
  if (!(await presentationOwned(businessId, productId, presentationId))) {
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

  await txDb.insert(presentationSupplies).values({
    presentationId,
    supplyId: input.supplyId,
    qty: String(input.qty),
    unit: input.unit,
  });
  return { ok: true, data: await productDetailOrThrow(businessId, productId) };
}

export async function updatePresentationSupply(
  businessId: string,
  productId: string,
  presentationId: string,
  lineId: string,
  input: UpdateCompositionLineInput,
): Promise<Ok | NotFound> {
  if (!(await presentationOwned(businessId, productId, presentationId))) {
    return { ok: false, error: "not_found" };
  }
  const [line] = await db
    .select({ id: presentationSupplies.id })
    .from(presentationSupplies)
    .where(
      and(
        eq(presentationSupplies.id, lineId),
        eq(presentationSupplies.presentationId, presentationId),
      ),
    )
    .limit(1);
  if (!line) return { ok: false, error: "not_found" };

  await txDb
    .update(presentationSupplies)
    .set({
      ...(input.qty !== undefined ? { qty: String(input.qty) } : {}),
      ...(input.unit !== undefined ? { unit: input.unit } : {}),
    })
    .where(eq(presentationSupplies.id, lineId));
  return { ok: true, data: await productDetailOrThrow(businessId, productId) };
}

export async function removePresentationSupply(
  businessId: string,
  productId: string,
  presentationId: string,
  lineId: string,
): Promise<Ok | NotFound> {
  if (!(await presentationOwned(businessId, productId, presentationId))) {
    return { ok: false, error: "not_found" };
  }
  const [row] = await txDb
    .delete(presentationSupplies)
    .where(
      and(
        eq(presentationSupplies.id, lineId),
        eq(presentationSupplies.presentationId, presentationId),
      ),
    )
    .returning({ id: presentationSupplies.id });
  if (!row) return { ok: false, error: "not_found" };
  return { ok: true, data: await productDetailOrThrow(businessId, productId) };
}
