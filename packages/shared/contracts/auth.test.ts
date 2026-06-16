import { describe, expect, it } from "vitest";
import {
  acceptInvitationInput,
  inviteMemberInput,
  loginInput,
  registerInput,
} from "./auth";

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

describe("inviteMemberInput", () => {
  it("acepta sólo email (el rol employee es implícito)", () => {
    expect(inviteMemberInput.safeParse({ email: "emp@bakery.com" }).success).toBe(true);
  });

  it("rechaza email inválido", () => {
    expect(inviteMemberInput.safeParse({ email: "no-es-email" }).success).toBe(false);
  });
});

describe("acceptInvitationInput", () => {
  it("acepta token + credenciales (name opcional)", () => {
    const r = acceptInvitationInput.safeParse({
      token: "abc123",
      username: "emp",
      password: "12345678",
    });
    expect(r.success).toBe(true);
  });

  it("rechaza password corto", () => {
    const r = acceptInvitationInput.safeParse({
      token: "abc123",
      username: "emp",
      password: "1",
    });
    expect(r.success).toBe(false);
  });
});
