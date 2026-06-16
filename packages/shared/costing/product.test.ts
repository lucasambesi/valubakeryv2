import { describe, expect, it } from "vitest";
import { CostingError, tryCosting } from "./errors";
import { cents } from "./money";
import { productCost } from "./product";
import type { Product, Recipe, Supply } from "./types";

const sugar: Supply = {
  id: "sugar",
  name: "Azúcar",
  unitCost: { cents: cents(2000), per: { value: 1, unit: "kg" } }, // $20/kg
};
const caja: Supply = {
  id: "caja",
  name: "Caja",
  unitCost: { cents: cents(5000), per: { value: 1, unit: "unit" } }, // $50 c/u
};
// Cinta cotizada por kg, usada en gramos: el caso clásico del ×1000.
const cinta: Supply = {
  id: "cinta",
  name: "Cinta",
  unitCost: { cents: cents(50000), per: { value: 1, unit: "kg" } }, // $500/kg
};

const relleno: Recipe = {
  id: "relleno",
  name: "Relleno",
  yield: { value: 1, unit: "kg" }, // total 400 (200 g de azúcar)
  lines: [{ supply: sugar, qty: { value: 200, unit: "g" } }],
  components: [],
};

describe("productCost", () => {
  it("arma las 4 capas (insumos + packaging + mano de obra + overhead) y el precio", () => {
    const torta: Product = {
      id: "torta",
      name: "Torta",
      recipes: [{ recipe: relleno, qty: { value: 250, unit: "g" } }], // 400 × 0,25 = 100
      packaging: [
        { supply: caja, qty: { value: 1, unit: "unit" } }, // 5000
        { supply: cinta, qty: { value: 20, unit: "g" } }, // 50000 × 0,02 = 1000
      ],
      labor: { minutes: 10, hourlyRateCents: cents(6000) }, // $60/h × 10' = 1000
      overhead: { pct: 0.1 }, // 10% sobre 7100 = 710
      pricing: { mode: "markup", value: 0.5 },
      rounding: { step: 5000 },
    };

    const pc = productCost(torta);

    expect(pc.layers.ingredients).toBe(100);
    expect(pc.layers.packaging).toBe(6000);
    expect(pc.layers.labor).toBe(1000);
    expect(pc.layers.overhead).toBe(710);
    expect(pc.totalCost).toBe(7810);

    expect(pc.price?.rawPrice).toBe(11715); // 7810 × 1,5
    expect(pc.price?.price).toBe(10000); // redondeado a $100
    expect(pc.price?.profit).toBe(2190);

    // desglose explicable: la receta trae su árbol anidado
    expect(pc.recipes[0]?.breakdown.total).toBe(400);
  });

  it("FIJA EL BUG ×1000: el material del total SÍ convierte unidad", () => {
    // Packaging: cinta a $500/kg usada en 20 g. Correcto = 50000¢ × 0,02 = 1000¢.
    // El viejo (ProductMaterialDto.GetTotal) hacía 50000 × 20 = 1.000.000¢ → ×1000.
    const soloCinta: Product = {
      id: "p",
      name: "Solo cinta",
      recipes: [],
      packaging: [{ supply: cinta, qty: { value: 20, unit: "g" } }],
      labor: { minutes: 0, hourlyRateCents: cents(0) },
      overhead: { pct: 0 },
      pricing: { mode: "markup", value: 0 },
    };
    expect(productCost(soloCinta).layers.packaging).toBe(1000);

    // Recetas prorrateadas: 250 g de una receta que rinde 1 kg y cuesta $80.
    // Correcto = 8000¢ × 0,25 = 2000¢. Sin convertir: 8000 × 250 = 2.000.000¢ → ×1000.
    const grande: Recipe = {
      id: "grande",
      name: "Grande",
      yield: { value: 1, unit: "kg" },
      lines: [
        {
          supply: {
            id: "m",
            name: "Masa",
            unitCost: { cents: cents(8000), per: { value: 1, unit: "kg" } },
          },
          qty: { value: 1, unit: "kg" },
        },
      ],
      components: [],
    };
    const prod: Product = {
      id: "p2",
      name: "Prorrateo",
      recipes: [{ recipe: grande, qty: { value: 250, unit: "g" } }],
      packaging: [],
      labor: { minutes: 0, hourlyRateCents: cents(0) },
      overhead: { pct: 0 },
      pricing: { mode: "markup", value: 0 },
    };
    expect(productCost(prod).layers.ingredients).toBe(2000);
  });

  it("propaga errores tipados (insumo sin precio) y tryCosting los envuelve", () => {
    const malRelleno: Recipe = {
      id: "mal",
      name: "Mal relleno",
      yield: { value: 1, unit: "kg" },
      lines: [{ supply: { id: "np", name: "Sin precio" }, qty: { value: 1, unit: "g" } }],
      components: [],
    };
    const prod: Product = {
      id: "p3",
      name: "Con insumo sin precio",
      recipes: [{ recipe: malRelleno, qty: { value: 100, unit: "g" } }],
      packaging: [],
      labor: { minutes: 0, hourlyRateCents: cents(0) },
      overhead: { pct: 0 },
      pricing: { mode: "markup", value: 0 },
    };

    expect(() => productCost(prod)).toThrow(CostingError);

    const r = tryCosting(() => productCost(prod));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe("MISSING_PRICE");
  });

  it("rechaza mano de obra y overhead negativos", () => {
    const baseProduct: Product = {
      id: "p4",
      name: "Base",
      recipes: [],
      packaging: [],
      labor: { minutes: 0, hourlyRateCents: cents(6000) },
      overhead: { pct: 0 },
      pricing: { mode: "markup", value: 0 },
    };
    expect(() =>
      productCost({ ...baseProduct, labor: { minutes: -5, hourlyRateCents: cents(6000) } }),
    ).toThrow(CostingError);
    expect(() =>
      productCost({ ...baseProduct, overhead: { pct: -0.1 } }),
    ).toThrow(CostingError);
  });
});
