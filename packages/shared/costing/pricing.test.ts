import { describe, expect, it } from "vitest";
import { CostingError } from "./errors";
import { cents } from "./money";
import { applyRounding, marginStatus, suggestedPrice } from "./pricing";

describe("suggestedPrice — markup", () => {
  it("precio = costo × (1 + markup)", () => {
    const p = suggestedPrice(cents(1000), { mode: "markup", value: 0.5 });
    expect(p.rawPrice).toBe(1500);
    expect(p.price).toBe(1500);
    expect(p.profit).toBe(500);
    expect(p.markupPct).toBeCloseTo(0.5, 10);
    expect(p.marginPct).toBeCloseTo(1 / 3, 10);
  });

  it("lanza INVALID_PRICING con markup negativo", () => {
    try {
      suggestedPrice(cents(1000), { mode: "markup", value: -0.1 });
      expect.unreachable("debía lanzar");
    } catch (e) {
      expect((e as CostingError).code).toBe("INVALID_PRICING");
    }
  });
});

describe("suggestedPrice — margen", () => {
  it("precio = costo / (1 − margen)", () => {
    const p = suggestedPrice(cents(1000), { mode: "margin", value: 0.5 });
    expect(p.rawPrice).toBe(2000);
    expect(p.marginPct).toBeCloseTo(0.5, 10);
    expect(p.markupPct).toBeCloseTo(1, 10);
  });

  it("rechaza margen fuera de [0, 1)", () => {
    expect(() =>
      suggestedPrice(cents(1000), { mode: "margin", value: 1 }),
    ).toThrow(CostingError);
    expect(() =>
      suggestedPrice(cents(1000), { mode: "margin", value: -0.1 }),
    ).toThrow(CostingError);
    // 0,99 es válido
    expect(
      suggestedPrice(cents(1000), { mode: "margin", value: 0.99 }).rawPrice,
    ).toBe(100000);
  });
});

describe("redondeo", () => {
  it("nearest / up / down al paso indicado", () => {
    const base = cents(1250);
    expect(
      suggestedPrice(base, { mode: "markup", value: 0 }, { step: 100 }).price,
    ).toBe(1300); // round(12,5) = 13 (medio arriba)
    expect(
      suggestedPrice(
        base,
        { mode: "markup", value: 0 },
        { step: 100, mode: "up" },
      ).price,
    ).toBe(1300);
    expect(
      suggestedPrice(
        base,
        { mode: "markup", value: 0 },
        { step: 100, mode: "down" },
      ).price,
    ).toBe(1200);
  });

  it("sin rounding (o step ≤ 0) deja el precio crudo", () => {
    expect(applyRounding(cents(1237))).toBe(1237);
    expect(applyRounding(cents(1237), { step: 0 })).toBe(1237);
    expect(applyRounding(cents(1237), { step: -5 })).toBe(1237);
  });

  it("redondea a múltiplos de $50 (5000¢) — número 'lindo'", () => {
    const p = suggestedPrice(
      cents(7810),
      { mode: "markup", value: 0.5 },
      { step: 5000 },
    );
    expect(p.rawPrice).toBe(11715);
    expect(p.price).toBe(10000); // round(11715/5000) = 2 → $100
  });
});

describe("bordes", () => {
  it("costo 0 no rompe los porcentajes (sin NaN)", () => {
    const p = suggestedPrice(cents(0), { mode: "markup", value: 0.5 });
    expect(p.price).toBe(0);
    expect(p.markupPct).toBe(0);
    expect(p.marginPct).toBe(0);
  });

  it("rechaza costo negativo", () => {
    // cents(-1) es entero válido (sin chequeo de signo); el rechazo es en pricing.
    expect(() =>
      suggestedPrice(cents(-1), { mode: "markup", value: 0 }),
    ).toThrow(CostingError);
  });
});

describe("marginStatus — alertas de margen", () => {
  it("'ok' cuando el margen alcanza el umbral", () => {
    const p = suggestedPrice(cents(1000), { mode: "margin", value: 0.5 }); // marginPct 0,5
    expect(marginStatus(p, { lowMarginPct: 0.5 })).toBe("ok"); // 0,5 no es < 0,5
    expect(marginStatus(p, { lowMarginPct: 0.3 })).toBe("ok");
  });

  it("'low' cuando el margen queda por debajo del umbral", () => {
    const p = suggestedPrice(cents(1000), { mode: "markup", value: 0.5 }); // marginPct ≈ 0,333
    expect(marginStatus(p, { lowMarginPct: 0.4 })).toBe("low");
  });

  it("'negative' cuando el precio no cubre el costo (ej. redondeo hacia abajo)", () => {
    const p = suggestedPrice(
      cents(1240),
      { mode: "markup", value: 0 },
      { step: 500, mode: "down" },
    ); // 1240 → 1000, profit −240
    expect(p.profit).toBe(-240);
    expect(marginStatus(p, { lowMarginPct: 0 })).toBe("negative");
  });
});
