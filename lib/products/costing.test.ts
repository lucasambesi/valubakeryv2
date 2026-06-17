import { describe, expect, it } from "vitest";
import {
  type PresentationCostInput,
  type SettingsInput,
  computePresentationCost,
} from "./costing";
import type {
  ComponentRow,
  IngredientRow,
  RecipeData,
  RecipeRow,
  SupplyCostRow,
} from "./recipe-tree";

function groupBy<T>(rows: T[], key: (r: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const r of rows) {
    const k = key(r);
    const arr = m.get(k);
    if (arr) arr.push(r);
    else m.set(k, [r]);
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

const harina: SupplyCostRow = { id: "s1", name: "Harina", baseUnit: "g", currentCostCents: 6, defaultWastePct: 0 };
const caja: SupplyCostRow = { id: "s2", name: "Caja", baseUnit: "unit", currentCostCents: 50000, defaultWastePct: 0 };

const data = mkData({
  recipes: [
    { id: "r1", name: "Bizcochuelo", kind: "base", yieldQty: 1000, yieldUnit: "g", prepMinutes: 0, wastePct: 0 },
  ],
  ingredients: [
    { id: "i1", recipeId: "r1", supplyId: "s1", qty: 500, unit: "g", wastePct: null },
  ],
  supplies: [harina, caja],
});

const settings: SettingsInput = { hourlyRateCents: 100000, roundingStepCents: 0 };

function presentation(over: Partial<PresentationCostInput> = {}): PresentationCostInput {
  return {
    id: "p1",
    laborMinutes: 30,
    overheadPctEffective: 10,
    priceCents: 0,
    recipes: [{ id: "pr1", ref: "r1", qty: 1000, unit: "g" }],
    supplies: [{ id: "ps1", ref: "s2", qty: 1, unit: "unit" }],
    ...over,
  };
}

describe("computePresentationCost — capas y total", () => {
  const out = computePresentationCost(presentation(), { mode: "markup", valuePct: 100 }, settings, data);

  it("calcula las 4 capas", () => {
    expect(out.result.ok).toBe(true);
    if (!out.result.ok) return;
    const b = out.result.breakdown;
    expect(b.layers.ingredientsCents).toBe(3000); // 6×500 × (1000/1000)
    expect(b.layers.packagingCents).toBe(50000);
    expect(b.layers.laborCents).toBe(50000); // 100000 × 30/60
    expect(b.layers.overheadCents).toBe(10300); // 10% de 103000
    expect(b.totalCostCents).toBe(113300);
  });

  it("precio sugerido por markup 100%", () => {
    if (!out.result.ok) return;
    expect(out.result.breakdown.suggestedPriceCents).toBe(226600);
  });

  it("costo por línea (receta y packaging)", () => {
    expect(out.recipeCostById.get("pr1")).toBe(3000);
    expect(out.supplyCostById.get("ps1")).toBe(50000);
  });

  it("líneas de composición (4 capas presentes)", () => {
    if (!out.result.ok) return;
    expect(out.result.breakdown.lines.map((l) => l.kind)).toEqual([
      "recipe",
      "packaging",
      "labor",
      "overhead",
    ]);
  });
});

describe("computePresentationCost — precio sugerido por margen", () => {
  it("margen 40% ⇒ total / (1 − 0.4)", () => {
    const out = computePresentationCost(presentation(), { mode: "margin", valuePct: 40 }, settings, data);
    if (!out.result.ok) return;
    expect(out.result.breakdown.suggestedPriceCents).toBe(188833); // 113300 / 0.6
  });
});

describe("computePresentationCost — alerta de margen (umbral 20%)", () => {
  const price = (priceCents: number) =>
    computePresentationCost(presentation({ priceCents }), { mode: "markup", valuePct: 100 }, settings, data).result;

  it("sin precio ⇒ no_price, sin profit", () => {
    const r = price(0);
    expect(r.ok && r.breakdown.marginAlert).toBe("no_price");
    expect(r.ok && r.breakdown.profitCents).toBeNull();
  });
  it("margen sano ⇒ ok", () => {
    const r = price(226600); // margen 50%
    expect(r.ok && r.breakdown.marginAlert).toBe("ok");
    expect(r.ok && r.breakdown.profitCents).toBe(113300);
  });
  it("margen < 20% ⇒ low", () => {
    const r = price(120000); // profit 6700 → margen ~5.6%
    expect(r.ok && r.breakdown.marginAlert).toBe("low");
  });
  it("precio bajo el costo ⇒ negative", () => {
    const r = price(100000); // profit -13300
    expect(r.ok && r.breakdown.marginAlert).toBe("negative");
  });
});

describe("computePresentationCost — degrada con elegancia", () => {
  it("packaging sin precio ⇒ missing_price", () => {
    const noPriceData = mkData({
      recipes: [{ id: "r1", name: "Biz", kind: "base", yieldQty: 1000, yieldUnit: "g", prepMinutes: 0, wastePct: 0 }],
      ingredients: [{ id: "i1", recipeId: "r1", supplyId: "s1", qty: 500, unit: "g", wastePct: null }],
      supplies: [harina, { id: "s2", name: "Caja", baseUnit: "unit", currentCostCents: 0, defaultWastePct: 0 }],
    });
    const out = computePresentationCost(presentation(), { mode: "markup", valuePct: 100 }, settings, noPriceData);
    expect(out.result).toEqual({ ok: false, error: "missing_price" });
  });

  it("ciclo de recetas ⇒ cycle", () => {
    const cyclic = mkData({
      recipes: [
        { id: "a", name: "A", kind: "final", yieldQty: 1, yieldUnit: "unit", prepMinutes: 0, wastePct: 0 },
        { id: "b", name: "B", kind: "base", yieldQty: 1, yieldUnit: "unit", prepMinutes: 0, wastePct: 0 },
      ],
      components: [
        { id: "c1", parentRecipeId: "a", childRecipeId: "b", qty: 1, unit: "unit" },
        { id: "c2", parentRecipeId: "b", childRecipeId: "a", qty: 1, unit: "unit" },
      ],
    });
    const out = computePresentationCost(
      presentation({ recipes: [{ id: "pr1", ref: "a", qty: 1, unit: "unit" }], supplies: [] }),
      { mode: "markup", valuePct: 0 },
      settings,
      cyclic,
    );
    expect(out.result).toEqual({ ok: false, error: "cycle" });
  });
});
