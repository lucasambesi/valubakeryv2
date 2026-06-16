import { eq, or } from "drizzle-orm";
import type {
  AuthSuccess,
  LoginInput,
  RegisterInput,
  SessionUser,
} from "@valubakery/shared/contracts/auth";
import { txDb } from "@/lib/auth/db-tx";
import { signAccessToken } from "@/lib/auth/jwt";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { db } from "@/lib/db";
import {
  businessMembers,
  businessSettings,
  businesses,
  users,
} from "@/lib/db/schema";

type RegisterError = "username_taken" | "email_taken";
type LoginError = "invalid_credentials";

/**
 * Registro abierto (E2.3): crea `user` + `business` + `business_member(owner)`
 * en una transacción y emite el access token. Valida unicidad de username/email.
 *
 * Nota: la transacción corre nativa en local (postgres-js); en prod sobre
 * neon-http requiere una conexión pooled (ver `lib/db/index.ts`).
 */
export async function registerOwner(
  input: RegisterInput,
): Promise<{ ok: true; data: AuthSuccess } | { ok: false; error: RegisterError }> {
  const clash = await db
    .select({ username: users.username, email: users.email })
    .from(users)
    .where(or(eq(users.username, input.username), eq(users.email, input.email)));
  if (clash.some((u) => u.email === input.email)) {
    return { ok: false, error: "email_taken" };
  }
  if (clash.some((u) => u.username === input.username)) {
    return { ok: false, error: "username_taken" };
  }

  const passwordHash = await hashPassword(input.password);

  const created = await txDb.transaction(async (tx) => {
    const [business] = await tx
      .insert(businesses)
      .values({ name: input.businessName })
      .returning({ id: businesses.id });
    if (!business) throw new Error("no se pudo crear el negocio");

    await tx.insert(businessSettings).values({ businessId: business.id });

    const [user] = await tx
      .insert(users)
      .values({
        email: input.email,
        username: input.username,
        passwordHash,
      })
      .returning({ id: users.id, username: users.username });
    if (!user) throw new Error("no se pudo crear el usuario");

    await tx.insert(businessMembers).values({
      businessId: business.id,
      userId: user.id,
      role: "owner",
    });

    return { businessId: business.id, userId: user.id, username: user.username };
  });

  const user: SessionUser = {
    userId: created.userId,
    businessId: created.businessId,
    role: "owner",
    username: created.username,
  };
  return { ok: true, data: { token: await signAccessToken(user), user } };
}

/**
 * Login por username **o** email + contraseña (E2.4). Resuelve el negocio activo
 * (por ahora la primera membresía; multi-negocio → selector, diferido) y emite token.
 */
export async function login(
  input: LoginInput,
): Promise<{ ok: true; data: AuthSuccess } | { ok: false; error: LoginError }> {
  const [account] = await db
    .select()
    .from(users)
    .where(
      or(eq(users.email, input.identifier), eq(users.username, input.identifier)),
    )
    .limit(1);
  if (!account) return { ok: false, error: "invalid_credentials" };

  const valid = await verifyPassword(input.password, account.passwordHash);
  if (!valid) return { ok: false, error: "invalid_credentials" };

  const [member] = await db
    .select({
      businessId: businessMembers.businessId,
      role: businessMembers.role,
    })
    .from(businessMembers)
    .where(eq(businessMembers.userId, account.id))
    .limit(1);
  if (!member) return { ok: false, error: "invalid_credentials" };

  const user: SessionUser = {
    userId: account.id,
    businessId: member.businessId,
    role: member.role,
    username: account.username,
  };
  return { ok: true, data: { token: await signAccessToken(user), user } };
}
