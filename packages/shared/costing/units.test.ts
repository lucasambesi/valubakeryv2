import { describe, expect, it } from "vitest";
import { CostingError } from "./errors";
import { convert, dimensionOf, toBase, unitDef, type Unit } from "./units";

describe("convert", () => {
  it("convierte dentro de masa (kg ↔ g ↔ mg)", () => {
    expect(convert({ value: 1.2, unit: "kg" }, "g")).toEqual({
      value: 1200,
      unit: "g",
    });
    expect(convert({ value: 500, unit: "g" }, "kg")).toEqual({
      value: 0.5,
      unit: "kg",
    });
    expect(convert({ value: 2000, unit: "mg" }, "g")).toEqual({
      value: 2,
      unit: "g",
    });
  });

  it("convierte volumen (l ↔ ml) y longitud (m ↔ cm ↔ mm)", () => {
    expect(convert({ value: 2, unit: "l" }, "ml")).toEqual({
      value: 2000,
      unit: "ml",
    });
    expect(convert({ value: 1.5, unit: "m" }, "cm")).toEqual({
      value: 150,
      unit: "cm",
    });
    expect(convert({ value: 25, unit: "mm" }, "cm")).toEqual({
      value: 2.5,
      unit: "cm",
    });
  });

  it("convierte conteo (dozen → unit)", () => {
    expect(convert({ value: 2, unit: "dozen" }, "unit")).toEqual({
      value: 24,
      unit: "unit",
    });
  });

  it("es identidad cuando la unidad destino es la misma", () => {
    expect(convert({ value: 7, unit: "g" }, "g")).toEqual({
      value: 7,
      unit: "g",
    });
  });

  it("lanza INCOMPATIBLE_UNITS al mezclar dimensiones (g ↔ ml)", () => {
    try {
      convert({ value: 1, unit: "g" }, "ml");
      expect.unreachable("debía lanzar");
    } catch (e) {
      expect(e).toBeInstanceOf(CostingError);
      expect((e as CostingError).code).toBe("INCOMPATIBLE_UNITS");
    }
  });

  it("lanza UNKNOWN_UNIT ante una unidad no registrada", () => {
    expect(() => convert({ value: 1, unit: "foo" as Unit }, "g")).toThrow(
      CostingError,
    );
    try {
      unitDef("nope" as Unit);
    } catch (e) {
      expect((e as CostingError).code).toBe("UNKNOWN_UNIT");
    }
  });
});

describe("toBase / dimensionOf", () => {
  it("toBase lleva a la unidad base de la dimensión", () => {
    expect(toBase({ value: 2, unit: "kg" })).toBe(2000);
    expect(toBase({ value: 3, unit: "dozen" })).toBe(36);
    expect(toBase({ value: 4, unit: "cm" })).toBe(4);
  });

  it("dimensionOf clasifica cada unidad", () => {
    expect(dimensionOf("ml")).toBe("volume");
    expect(dimensionOf("kg")).toBe("mass");
    expect(dimensionOf("cm")).toBe("length");
    expect(dimensionOf("unit")).toBe("count");
  });
});
