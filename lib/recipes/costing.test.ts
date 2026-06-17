import { describe, expect, it } from "vitest";
import {
  type ComponentRow,
  type IngredientRow,
  type RecipeData,
  type RecipeRow,
  type SupplyCostRow,
  computeRecipeCost,
} from "./costing";

function groupBy<T>(rows: T[], key: (r: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const r of rows) {
    const k = key(r);
    (m.get(k) ?? m.set(k, []).get(k)!).push(r);
  }
  return m;
}

function mkData(opts: {
  recipes: RecipeRow[];
  ingredients?: IngredientRow[];
  components?: ComponentRow[];
  supplies?: SupplyCostRow[];
}): RecipeData {
  return {
    recipesById: new Map(opts.recipes.map((r) => [r.id, r])),
    ingredientsByRecipe: groupBy(opts.ingredients ?? [], (r) => r.recipeId),
    componentsByRecipe: groupBy(opts.components ?? [], (r) => r.parentRecipeId),
    suppliesById: new Map((opts.supplies ?? []).map((s) => [s.id, s])),
  };
}

const harina: SupplyCostRow = {
  id: "s1",
  name: "Harina",
  baseUnit: "g",
  currentCostCents: 20,
  defaultWastePct: 0,
};
const azucar: SupplyCostRow = {
  id: "s2",
  name: "Azúcar",
  baseUnit: "g",
  currentCostCents: 10,
  defaultWastePct: 0,
};

function recipe(over: Partial<RecipeRow> & { id: string }): RecipeRow {
  return {
    name: over.id,
    kind: "final",
    yieldQty: 1000,
    yieldUnit: "g",
    prepMinutes: 0,
    wastePct: 0,
    ...over,
  };
}

describe("computeRecipeCost — receta simple", () => {
  const data = mkData({
    recipes: [recipe({ id: "r1", name: "Bizcochuelo", yieldQty: 1000, yieldUnit: "g" })],
    ingredients: [
      { id: "i1", recipeId: "r1", supplyId: "s1", qty: 500, unit: "g", wastePct: null },
      { id: "i2", recipeId: "r1", supplyId: "s2", qty: 300, unit: "g", wastePct: null },
    ],
    supplies: [harina, azucar],
  });
  const out = computeRecipeCost("r1", data);

  it("suma los ingredientes y calcula el costo por unidad de rendimiento", () => {
    expect(out.result.ok).toBe(true);
    if (!out.result.ok) return;
    const b = out.result.breakdown;
    expect(b.totalCents).toBe(13000); // 20×500 + 10×300
    expect(b.ingredientsCents).toBe(13000);
    expect(b.componentsCents).toBe(0);
    expect(b.costPerYieldUnitCents).toBe(13); // 13000 / 1000 g
    expect(b.yieldQty).toBe(1000);
    expect(b.yieldUnit).toBe("g");
    expect(b.lines).toHaveLength(2);
  });

  it("expone el costo por línea de ingrediente", () => {
    expect(out.ingredientCostById.get("i1")).toBe(10000);
    expect(out.ingredientCostById.get("i2")).toBe(3000);
  });
});

describe("computeRecipeCost — merma en porcentaje → fracción", () => {
  it("aplica (1 + merma/100) a la cantidad", () => {
    const data = mkData({
      recipes: [recipe({ id: "r1", yieldQty: 1000, yieldUnit: "g" })],
      ingredients: [
        { id: "i1", recipeId: "r1", supplyId: "s1", qty: 500, unit: "g", wastePct: 10 },
      ],
      supplies: [harina],
    });
    const out = computeRecipeCost("r1", data);
    // 20 c/g × (500 × 1.10) = 20 × 550 = 11000
    expect(out.ingredientCostById.get("i1")).toBe(11000);
  });
});

describe("computeRecipeCost — sub-receta prorrateada", () => {
  const data = mkData({
    recipes: [
      recipe({ id: "rc", name: "Relleno", yieldQty: 500, yieldUnit: "g" }),
      recipe({ id: "rp", name: "Torta", yieldQty: 1, yieldUnit: "unit" }),
    ],
    ingredients: [
      { id: "i1", recipeId: "rc", supplyId: "s2", qty: 200, unit: "g", wastePct: null },
    ],
    components: [
      { id: "c1", parentRecipeId: "rp", childRecipeId: "rc", qty: 250, unit: "g" },
    ],
    supplies: [azucar],
  });

  it("cobra la fracción usada del batch de la hija", () => {
    const out = computeRecipeCost("rp", data);
    expect(out.result.ok).toBe(true);
    if (!out.result.ok) return;
    // Relleno total = 10×200 = 2000 ; usa 250/500 = 0.5 → 1000
    expect(out.result.breakdown.componentsCents).toBe(1000);
    expect(out.result.breakdown.totalCents).toBe(1000);
    expect(out.result.breakdown.lines).toEqual([
      { name: "Relleno", cents: 1000, kind: "component" },
    ]);
    expect(out.componentCostById.get("c1")).toBe(1000);
  });
});

describe("computeRecipeCost — errores con elegancia", () => {
  it("ciclo de recetas ⇒ error 'cycle'", () => {
    const data = mkData({
      recipes: [
        recipe({ id: "a", yieldQty: 1, yieldUnit: "unit" }),
        recipe({ id: "b", yieldQty: 1, yieldUnit: "unit" }),
      ],
      components: [
        { id: "c1", parentRecipeId: "a", childRecipeId: "b", qty: 1, unit: "unit" },
        { id: "c2", parentRecipeId: "b", childRecipeId: "a", qty: 1, unit: "unit" },
      ],
    });
    const out = computeRecipeCost("a", data);
    expect(out.result).toEqual({ ok: false, error: "cycle" });
  });

  it("insumo sin precio (≤ 0) ⇒ error 'missing_price'", () => {
    const data = mkData({
      recipes: [recipe({ id: "r1" })],
      ingredients: [
        { id: "i1", recipeId: "r1", supplyId: "s0", qty: 100, unit: "g", wastePct: null },
      ],
      supplies: [
        { id: "s0", name: "Sal", baseUnit: "g", currentCostCents: 0, defaultWastePct: 0 },
      ],
    });
    const out = computeRecipeCost("r1", data);
    expect(out.result).toEqual({ ok: false, error: "missing_price" });
  });

  it("sub-receta sin rendimiento ⇒ error 'zero_yield'", () => {
    const data = mkData({
      recipes: [
        recipe({ id: "rp", yieldQty: 1, yieldUnit: "unit" }),
        recipe({ id: "rc", name: "Relleno", yieldQty: null, yieldUnit: null }),
      ],
      ingredients: [
        { id: "i1", recipeId: "rc", supplyId: "s2", qty: 100, unit: "g", wastePct: null },
      ],
      components: [
        { id: "c1", parentRecipeId: "rp", childRecipeId: "rc", qty: 50, unit: "g" },
      ],
      supplies: [azucar],
    });
    const out = computeRecipeCost("rp", data);
    expect(out.result).toEqual({ ok: false, error: "zero_yield" });
  });
});

describe("computeRecipeCost — root sin yield: total sí, por-unidad no", () => {
  it("calcula el total pero anula el costo por unidad", () => {
    const data = mkData({
      recipes: [recipe({ id: "r1", yieldQty: null, yieldUnit: null })],
      ingredients: [
        { id: "i1", recipeId: "r1", supplyId: "s1", qty: 250, unit: "g", wastePct: null },
      ],
      supplies: [harina],
    });
    const out = computeRecipeCost("r1", data);
    expect(out.result.ok).toBe(true);
    if (!out.result.ok) return;
    expect(out.result.breakdown.totalCents).toBe(5000); // 20 × 250
    expect(out.result.breakdown.costPerYieldUnitCents).toBeNull();
    expect(out.result.breakdown.yieldQty).toBeNull();
    expect(out.result.breakdown.yieldUnit).toBeNull();
  });
});
