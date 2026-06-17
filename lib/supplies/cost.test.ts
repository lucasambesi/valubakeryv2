import { describe, expect, it } from "vitest";
import {
  PRICE_ALERT_THRESHOLD,
  costPerBaseUnit,
  isPriceAlert,
  priceVariation,
  toBaseQty,
  weightedAvgCostCents,
} from "./cost";

describe("toBaseQty", () => {
  it("convierte múltiplos a la unidad base (misma dimensión)", () => {
    expect(toBaseQty(25, "kg", "g")).toEqual({ ok: true, baseQty: 25000 });
    expect(toBaseQty(1.2, "l", "ml")).toEqual({ ok: true, baseQty: 1200 });
    expect(toBaseQty(50, "m", "cm")).toEqual({ ok: true, baseQty: 5000 });
    expect(toBaseQty(1, "dozen", "unit")).toEqual({ ok: true, baseQty: 12 });
    expect(toBaseQty(3, "unit", "unit")).toEqual({ ok: true, baseQty: 3 });
  });

  it("falla si las dimensiones no coinciden (no '0 silencioso')", () => {
    expect(toBaseQty(500, "ml", "g")).toEqual({
      ok: false,
      error: "incompatible_unit",
    });
    expect(toBaseQty(1, "unit", "g")).toEqual({
      ok: false,
      error: "incompatible_unit",
    });
  });
});

describe("costPerBaseUnit", () => {
  it("deriva el costo por unidad base (redondeado a centavos)", () => {
    // bolsa de 25 kg a $4400 → 440000c / 25000g = 17.6 → 18 c/g
    expect(costPerBaseUnit(440000, 25000)).toBe(18);
    // docena de huevos a $3600 → 360000c / 12u = 30000 c/u
    expect(costPerBaseUnit(360000, 12)).toBe(30000);
  });

  it("lanza si la cantidad base no es > 0", () => {
    expect(() => costPerBaseUnit(1000, 0)).toThrow();
    expect(() => costPerBaseUnit(1000, -5)).toThrow();
  });
});

describe("weightedAvgCostCents", () => {
  it("pondera por cantidad (Σ pagado / Σ cantidad)", () => {
    // 25kg@440000 + 25kg@500000 → 940000 / 50000 = 18.8 → 19
    expect(
      weightedAvgCostCents([
        { baseQty: 25000, pricePaidCents: 440000 },
        { baseQty: 25000, pricePaidCents: 500000 },
      ]),
    ).toBe(19);
  });

  it("pondera distinto cuando las cantidades difieren", () => {
    // 10000@100000 (10c/u) + 90000@900000 (10c/u) → 1000000/100000 = 10
    expect(
      weightedAvgCostCents([
        { baseQty: 10000, pricePaidCents: 100000 },
        { baseQty: 90000, pricePaidCents: 900000 },
      ]),
    ).toBe(10);
  });

  it("devuelve 0 sin compras", () => {
    expect(weightedAvgCostCents([])).toBe(0);
  });
});

describe("priceVariation / isPriceAlert", () => {
  it("calcula la variación como fracción", () => {
    expect(priceVariation(100, 120)).toBeCloseTo(0.2);
    expect(priceVariation(100, 90)).toBeCloseTo(-0.1);
  });

  it("sin costo previo (> 0) no hay variación", () => {
    expect(priceVariation(0, 120)).toBeNull();
  });

  it("alerta sólo si subió ≥ umbral", () => {
    expect(isPriceAlert(priceVariation(100, 120))).toBe(true); // +20%
    expect(isPriceAlert(priceVariation(100, 115))).toBe(true); // +15% exacto
    expect(isPriceAlert(priceVariation(100, 110))).toBe(false); // +10%
    expect(isPriceAlert(priceVariation(100, 50))).toBe(false); // bajó
    expect(isPriceAlert(null)).toBe(false);
    expect(PRICE_ALERT_THRESHOLD).toBe(0.15);
  });
});
