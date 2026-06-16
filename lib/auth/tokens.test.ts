import { describe, expect, it } from "vitest";
import { generateToken } from "./tokens";

describe("generateToken", () => {
  it("es url-safe (base64url, sin +/=)", () => {
    expect(generateToken()).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("no repite entre llamadas", () => {
    const tokens = new Set(Array.from({ length: 100 }, () => generateToken()));
    expect(tokens.size).toBe(100);
  });
});
