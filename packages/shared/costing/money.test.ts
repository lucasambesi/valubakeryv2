import { describe, expect, it } from "vitest";
import { CostingError } from "./errors";
import { addCents, cents, roundCents } from "./money";

describe("cents", () => {
  it("acepta enteros", () => {
    expect(cents(150)).toBe(150);
    expect(cents(0)).toBe(0);
  });

  it("rechaza no-enteros con INVALID_MONEY", () => {
    try {
      cents(150.5);
      expect.unreachable("debía lanzar");
    } catch (e) {
      expect(e).toBeInstanceOf(CostingError);
      expect((e as CostingError).code).toBe("INVALID_MONEY");
    }
  });
});

describe("roundCents", () => {
  it("redondea medio-arriba (away from zero)", () => {
    expect(roundCents(150.4)).toBe(150);
    expect(roundCents(150.5)).toBe(151);
    expect(roundCents(150.6)).toBe(151);
    expect(roundCents(2.5)).toBe(3);
    expect(roundCents(-150.5)).toBe(-151);
  });

  it("normaliza el -0 a 0", () => {
    expect(Object.is(roundCents(-0.4), 0)).toBe(true);
  });

  it("lanza INVALID_MONEY ante valores no finitos", () => {
    expect(() => roundCents(Infinity)).toThrow(CostingError);
    expect(() => roundCents(NaN)).toThrow(CostingError);
  });
});

describe("addCents", () => {
  it("suma centavos", () => {
    expect(addCents(cents(100), cents(200), cents(50))).toBe(350);
  });

  it("sin argumentos es 0", () => {
    expect(addCents()).toBe(0);
  });
});
