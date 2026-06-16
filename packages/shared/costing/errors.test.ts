import { describe, expect, it } from "vitest";
import { CostingError, tryCosting } from "./errors";

describe("CostingError", () => {
  it("lleva code, details y es instanceof Error", () => {
    const e = new CostingError("CYCLE_DETECTED", "ciclo", {
      cyclePath: ["a", "b", "a"],
    });
    expect(e).toBeInstanceOf(Error);
    expect(e).toBeInstanceOf(CostingError);
    expect(e.code).toBe("CYCLE_DETECTED");
    expect(e.details?.cyclePath).toEqual(["a", "b", "a"]);
    expect(e.name).toBe("CostingError");
  });
});

describe("tryCosting", () => {
  it("devuelve { ok: true, value } en éxito", () => {
    expect(tryCosting(() => 42)).toEqual({ ok: true, value: 42 });
  });

  it("captura CostingError como { ok: false, error }", () => {
    const r = tryCosting(() => {
      throw new CostingError("ZERO_YIELD", "rinde 0");
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe("ZERO_YIELD");
  });

  it("re-lanza errores que no son de costeo (bugs reales)", () => {
    expect(() =>
      tryCosting(() => {
        throw new Error("boom");
      }),
    ).toThrow("boom");
  });
});
