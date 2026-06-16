import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password";

describe("password hashing", () => {
  it("verifica la contraseña correcta y rechaza la incorrecta", async () => {
    const hash = await hashPassword("un-secreto-12345");
    expect(hash).not.toBe("un-secreto-12345"); // nunca en claro
    expect(await verifyPassword("un-secreto-12345", hash)).toBe(true);
    expect(await verifyPassword("otra-cosa", hash)).toBe(false);
  });

  it("genera hashes distintos para la misma contraseña (salt)", async () => {
    const a = await hashPassword("misma-clave");
    const b = await hashPassword("misma-clave");
    expect(a).not.toBe(b);
  });
});
