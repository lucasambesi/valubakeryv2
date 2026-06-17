/**
 * Carga en bloque todo lo que necesita el costeo de productos de un negocio:
 * productos + presentaciones + composición + los datos de recetas (para armar el
 * árbol del motor) + insumos + settings. Lee (read-only) recetas/insumos/settings.
 */
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  businessSettings,
  presentationRecipes,
  presentationSupplies,
  productPresentations,
  products,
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
} from "./recipe-tree";

export interface ProductRow {
  id: string;
  name: string;
  category: string | null;
  description: string | null;
  photo: string | null;
  published: boolean;
  pricingMode: "markup" | "margin";
  /** % objetivo. */
  pricingValue: number;
  updatedAt: Date;
}

export interface PresentationRow {
  id: string;
  productId: string;
  name: string;
  laborMinutes: number;
  /** Override de overhead (%); null = hereda settings. */
  overheadPct: number | null;
  priceCents: number;
  quota: number | null;
}

export interface CompositionLineRow {
  id: string;
  presentationId: string;
  ref: string; // recipeId o supplyId
  qty: number;
  unit: string;
}

export interface Settings {
  hourlyRateCents: number;
  defaultOverheadPct: number;
  roundingStepCents: number;
}

export interface LoadedProducts {
  productsById: Map<string, ProductRow>;
  presentationsByProduct: Map<string, PresentationRow[]>;
  recipesByPresentation: Map<string, CompositionLineRow[]>;
  suppliesByPresentation: Map<string, CompositionLineRow[]>;
  recipeData: RecipeData;
  settings: Settings;
}

function pushTo<T>(map: Map<string, T[]>, key: string, value: T) {
  const arr = map.get(key);
  if (arr) arr.push(value);
  else map.set(key, [value]);
}

/** Datos de recetas/insumos del negocio para armar los árboles del motor. */
async function loadRecipeData(businessId: string): Promise<RecipeData> {
  const recipeRows = await db
    .select({
      id: recipes.id,
      name: recipes.name,
      kind: recipes.kind,
      yieldQty: recipes.yieldQty,
      yieldUnit: recipes.yieldUnit,
      prepMinutes: recipes.prepMinutes,
      wastePct: recipes.wastePct,
    })
    .from(recipes)
    .where(and(eq(recipes.businessId, businessId), isNull(recipes.deletedAt)));
  const recipesById = new Map<string, RecipeRow>(
    recipeRows.map((r) => [
      r.id,
      {
        id: r.id,
        name: r.name,
        kind: r.kind,
        yieldQty: r.yieldQty == null ? null : Number(r.yieldQty),
        yieldUnit: r.yieldUnit,
        prepMinutes: r.prepMinutes,
        wastePct: Number(r.wastePct),
      },
    ]),
  );
  const recipeIds = [...recipesById.keys()];

  const ingredientsByRecipe = new Map<string, IngredientRow[]>();
  const componentsByRecipe = new Map<string, ComponentRow[]>();
  if (recipeIds.length > 0) {
    const ings = await db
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
    for (const r of ings) {
      pushTo(ingredientsByRecipe, r.recipeId, {
        id: r.id,
        recipeId: r.recipeId,
        supplyId: r.supplyId,
        qty: Number(r.qty),
        unit: r.unit,
        wastePct: r.wastePct == null ? null : Number(r.wastePct),
      });
    }
    const comps = await db
      .select({
        id: recipeComponents.id,
        parentRecipeId: recipeComponents.parentRecipeId,
        childRecipeId: recipeComponents.childRecipeId,
        qty: recipeComponents.qty,
        unit: recipeComponents.unit,
      })
      .from(recipeComponents)
      .where(inArray(recipeComponents.parentRecipeId, recipeIds));
    for (const r of comps) {
      pushTo(componentsByRecipe, r.parentRecipeId, {
        id: r.id,
        parentRecipeId: r.parentRecipeId,
        childRecipeId: r.childRecipeId,
        qty: Number(r.qty),
        unit: r.unit,
      });
    }
  }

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
  const suppliesById = new Map<string, SupplyCostRow>(
    supRows.map((s) => [
      s.id,
      {
        id: s.id,
        name: s.name,
        baseUnit: s.baseUnit,
        currentCostCents: s.currentCostCents,
        defaultWastePct: Number(s.defaultWastePct),
      },
    ]),
  );

  return { recipesById, ingredientsByRecipe, componentsByRecipe, suppliesById };
}

async function loadSettings(businessId: string): Promise<Settings> {
  const [s] = await db
    .select({
      hourlyRateCents: businessSettings.hourlyRateCents,
      defaultOverheadPct: businessSettings.defaultOverheadPct,
      priceRounding: businessSettings.priceRounding,
    })
    .from(businessSettings)
    .where(eq(businessSettings.businessId, businessId))
    .limit(1);
  return {
    hourlyRateCents: s?.hourlyRateCents ?? 0,
    defaultOverheadPct: s?.defaultOverheadPct ?? 0,
    roundingStepCents: s?.priceRounding ?? 0,
  };
}

export async function loadProductData(
  businessId: string,
): Promise<LoadedProducts> {
  const productRows = await db
    .select({
      id: products.id,
      name: products.name,
      category: products.category,
      description: products.description,
      photo: products.photo,
      published: products.published,
      pricingMode: products.pricingMode,
      pricingValue: products.pricingValue,
      updatedAt: products.updatedAt,
    })
    .from(products)
    .where(and(eq(products.businessId, businessId), isNull(products.deletedAt)));
  const productsById = new Map<string, ProductRow>(
    productRows.map((p) => [
      p.id,
      { ...p, pricingValue: Number(p.pricingValue) },
    ]),
  );
  const productIds = [...productsById.keys()];

  const presentationsByProduct = new Map<string, PresentationRow[]>();
  const presentationIds: string[] = [];
  if (productIds.length > 0) {
    const presRows = await db
      .select({
        id: productPresentations.id,
        productId: productPresentations.productId,
        name: productPresentations.name,
        laborMinutes: productPresentations.laborMinutes,
        overheadPct: productPresentations.overheadPct,
        priceCents: productPresentations.priceCents,
        quota: productPresentations.quota,
      })
      .from(productPresentations)
      .where(inArray(productPresentations.productId, productIds));
    for (const p of presRows) {
      presentationIds.push(p.id);
      pushTo(presentationsByProduct, p.productId, {
        id: p.id,
        productId: p.productId,
        name: p.name,
        laborMinutes: p.laborMinutes,
        overheadPct: p.overheadPct == null ? null : Number(p.overheadPct),
        priceCents: p.priceCents,
        quota: p.quota,
      });
    }
  }

  const recipesByPresentation = new Map<string, CompositionLineRow[]>();
  const suppliesByPresentation = new Map<string, CompositionLineRow[]>();
  if (presentationIds.length > 0) {
    const prRows = await db
      .select({
        id: presentationRecipes.id,
        presentationId: presentationRecipes.presentationId,
        recipeId: presentationRecipes.recipeId,
        qty: presentationRecipes.qty,
        unit: presentationRecipes.unit,
      })
      .from(presentationRecipes)
      .where(inArray(presentationRecipes.presentationId, presentationIds));
    for (const r of prRows) {
      pushTo(recipesByPresentation, r.presentationId, {
        id: r.id,
        presentationId: r.presentationId,
        ref: r.recipeId,
        qty: Number(r.qty),
        unit: r.unit,
      });
    }
    const psRows = await db
      .select({
        id: presentationSupplies.id,
        presentationId: presentationSupplies.presentationId,
        supplyId: presentationSupplies.supplyId,
        qty: presentationSupplies.qty,
        unit: presentationSupplies.unit,
      })
      .from(presentationSupplies)
      .where(inArray(presentationSupplies.presentationId, presentationIds));
    for (const s of psRows) {
      pushTo(suppliesByPresentation, s.presentationId, {
        id: s.id,
        presentationId: s.presentationId,
        ref: s.supplyId,
        qty: Number(s.qty),
        unit: s.unit,
      });
    }
  }

  const [recipeData, settings] = await Promise.all([
    loadRecipeData(businessId),
    loadSettings(businessId),
  ]);

  return {
    productsById,
    presentationsByProduct,
    recipesByPresentation,
    suppliesByPresentation,
    recipeData,
    settings,
  };
}
