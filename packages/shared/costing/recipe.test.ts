import { describe, expect, it } from "vitest";
import { CostingError } from "./errors";
import { cents } from "./money";
import { lineCost, recipeCost } from "./recipe";
import type { Recipe, Supply } from "./types";

// Insumos de prueba (costo por unidad base, vía `per`).
const flour: Supply = {
  id: "flour",
  name: "Harina",
  unitCost: { cents: cents(1000), per: { value: 1, unit: "kg" } }, // $10/kg → 1¢/g
};
const sugar: Supply = {
  id: "sugar",
  name: "Azúcar",
  unitCost: { cents: cents(2000), per: { value: 1, unit: "kg" } }, // $20/kg
};
const butter: Supply = {
  id: "butter",
  name: "Manteca",
  unitCost: { cents: cents(5000), per: { value: 1, unit: "kg" } }, // $50/kg
};

describe("lineCost", () => {
  it("costea con conversión de unidad (500 g de harina a $10/kg = $5)", () => {
    const lc = lineCost({ supply: flour, qty: { value: 500, unit: "g" } });
    expect(lc.cost).toBe(500);
    expect(lc.effectiveQty).toEqual({ value: 500, unit: "g" });
    expect(lc.wastePct).toBe(0);
  });

  it("aplica merma como recargo ×(1+merma) y la hereda del insumo", () => {
    const flourConMerma: Supply = { ...flour, defaultWastePct: 0.1 };
    const lc = lineCost({
      supply: flourConMerma,
      qty: { value: 500, unit: "g" },
    });
    expect(lc.effectiveQty).toEqual({ value: 550, unit: "g" });
    expect(lc.cost).toBe(550); // 1000¢/kg × 0,55 kg
  });

  it("el override de merma de la línea pisa el del insumo", () => {
    const flourConMerma: Supply = { ...flour, defaultWastePct: 0.1 };
    const lc = lineCost({
      supply: flourConMerma,
      qty: { value: 500, unit: "g" },
      wastePct: 0,
    });
    expect(lc.cost).toBe(500);
  });

  it("lanza MISSING_PRICE si el insumo no tiene costo", () => {
    const sinPrecio: Supply = { id: "x", name: "Sin precio" };
    try {
      lineCost({ supply: sinPrecio, qty: { value: 1, unit: "g" } });
      expect.unreachable("debía lanzar");
    } catch (e) {
      expect((e as CostingError).code).toBe("MISSING_PRICE");
      expect((e as CostingError).details?.supplyId).toBe("x");
    }
  });

  it("lanza NEGATIVE_VALUE ante cantidad o merma negativa", () => {
    expect(() =>
      lineCost({ supply: flour, qty: { value: -1, unit: "g" } }),
    ).toThrow(CostingError);
    expect(() =>
      lineCost({ supply: flour, qty: { value: 1, unit: "g" }, wastePct: -0.1 }),
    ).toThrow(CostingError);
  });

  it("lanza INCOMPATIBLE_UNITS si la línea no es de la dimensión del costo", () => {
    // harina cotizada por kg (masa); pedirla en ml (volumen) no se puede.
    try {
      lineCost({ supply: flour, qty: { value: 100, unit: "ml" } });
      expect.unreachable("debía lanzar");
    } catch (e) {
      expect((e as CostingError).code).toBe("INCOMPATIBLE_UNITS");
    }
  });
});

describe("recipeCost", () => {
  it("suma ingredientes y expone costo por unidad de rendimiento", () => {
    const relleno: Recipe = {
      id: "relleno",
      name: "Relleno",
      yield: { value: 1, unit: "kg" },
      lines: [
        { supply: flour, qty: { value: 500, unit: "g" } }, // 500
        { supply: sugar, qty: { value: 200, unit: "g" } }, // 400
      ],
      components: [],
    };
    const rc = recipeCost(relleno);
    expect(rc.subtotal).toBe(900);
    expect(rc.wasteAmount).toBe(0);
    expect(rc.total).toBe(900);
    expect(rc.costPerYieldUnit).toBe(900); // por kg
  });

  it("aplica la merma global de la receta como recargo sobre el subtotal", () => {
    const relleno: Recipe = {
      id: "relleno",
      name: "Relleno",
      yield: { value: 1, unit: "kg" },
      wastePct: 0.1,
      lines: [
        { supply: flour, qty: { value: 500, unit: "g" } },
        { supply: sugar, qty: { value: 200, unit: "g" } },
      ],
      components: [],
    };
    const rc = recipeCost(relleno);
    expect(rc.subtotal).toBe(900);
    expect(rc.wasteAmount).toBe(90);
    expect(rc.total).toBe(990);
  });

  it("costea sub-recetas prorrateando por la fracción usada (recursivo)", () => {
    const relleno: Recipe = {
      id: "relleno",
      name: "Relleno",
      yield: { value: 1, unit: "kg" }, // total 400
      lines: [{ supply: sugar, qty: { value: 200, unit: "g" } }],
      components: [],
    };
    const torta: Recipe = {
      id: "torta",
      name: "Torta",
      yield: { value: 1, unit: "unit" },
      lines: [{ supply: butter, qty: { value: 100, unit: "g" } }], // 500
      components: [{ recipe: relleno, qty: { value: 200, unit: "g" } }], // 400 × 0,2 = 80
    };
    const rc = recipeCost(torta);
    expect(rc.total).toBe(580);
    expect(rc.components).toHaveLength(1);
    expect(rc.components[0]?.cost).toBe(80);
    expect(rc.components[0]?.fraction).toBeCloseTo(0.2, 10);
    // el árbol de la hija viene anidado (desglose explicable)
    expect(rc.components[0]?.breakdown.total).toBe(400);
  });

  it("detecta ciclos directos e indirectos con el path", () => {
    const a: Recipe = {
      id: "a",
      name: "A",
      yield: { value: 1, unit: "unit" },
      lines: [],
      components: [],
    };
    const b: Recipe = {
      id: "b",
      name: "B",
      yield: { value: 1, unit: "unit" },
      lines: [],
      components: [{ recipe: a, qty: { value: 1, unit: "unit" } }],
    };
    a.components = [{ recipe: b, qty: { value: 1, unit: "unit" } }]; // a → b → a
    try {
      recipeCost(a);
      expect.unreachable("debía lanzar");
    } catch (e) {
      expect((e as CostingError).code).toBe("CYCLE_DETECTED");
      expect((e as CostingError).details?.cyclePath).toEqual(["a", "b", "a"]);
    }
  });

  it("detecta auto-referencia directa", () => {
    const a: Recipe = {
      id: "a",
      name: "A",
      yield: { value: 1, unit: "unit" },
      lines: [],
      components: [],
    };
    a.components = [{ recipe: a, qty: { value: 1, unit: "unit" } }];
    expect(() => recipeCost(a)).toThrow(CostingError);
  });

  it("lanza ZERO_YIELD si el rendimiento es 0", () => {
    const r: Recipe = {
      id: "z",
      name: "Z",
      yield: { value: 0, unit: "kg" },
      lines: [{ supply: flour, qty: { value: 100, unit: "g" } }],
      components: [],
    };
    try {
      recipeCost(r);
      expect.unreachable("debía lanzar");
    } catch (e) {
      expect((e as CostingError).code).toBe("ZERO_YIELD");
    }
  });

  it("maneja diamantes (sub-receta compartida) sin falso ciclo ni recomputar mal", () => {
    const base: Recipe = {
      id: "base",
      name: "Base",
      yield: { value: 1, unit: "kg" }, // total 100
      lines: [
        {
          supply: {
            id: "x",
            name: "X",
            unitCost: { cents: cents(100), per: { value: 1, unit: "kg" } },
          },
          qty: { value: 1, unit: "kg" },
        },
      ],
      components: [],
    };
    const b: Recipe = {
      id: "b",
      name: "B",
      yield: { value: 1, unit: "kg" },
      lines: [],
      components: [{ recipe: base, qty: { value: 1, unit: "kg" } }], // 100 × 1
    };
    const c: Recipe = {
      id: "c",
      name: "C",
      yield: { value: 1, unit: "kg" },
      lines: [],
      components: [{ recipe: base, qty: { value: 500, unit: "g" } }], // 100 × 0,5 = 50
    };
    const top: Recipe = {
      id: "top",
      name: "Top",
      yield: { value: 1, unit: "unit" },
      lines: [],
      components: [
        { recipe: b, qty: { value: 1, unit: "kg" } }, // 100
        { recipe: c, qty: { value: 1, unit: "kg" } }, // 50
      ],
    };
    const rc = recipeCost(top);
    expect(rc.total).toBe(150);
  });
});
