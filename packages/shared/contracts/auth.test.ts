import { describe, expect, it } from "vitest";
import { loginInput, registerInput } from "./auth";

describe("registerInput", () => {
  it("acepta un registro válido", () => {
    const r = registerInput.safeParse({
      username: "valu",
      email: "valu@bakery.com",
      password: "12345678",
      businessName: "Valu Bakery",
    });
    expect(r.success).toBe(true);
  });

  it("rechaza email inválido y password corto", () => {
    const r = registerInput.safeParse({
      username: "v",
      email: "no-es-email",
      password: "1",
      businessName: "X",
    });
    expect(r.success).toBe(false);
  });
});

describe("loginInput", () => {
  it("acepta identifier + password", () => {
    expect(loginInput.safeParse({ identifier: "valu", password: "x" }).success).toBe(true);
  });
});
