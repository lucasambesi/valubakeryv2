import { eq } from "drizzle-orm";
import { txDb } from "@/lib/auth/db-tx";
import { sendPasswordResetEmail } from "@/lib/auth/mailer";
import { hashPassword } from "@/lib/auth/password";
import { generateToken } from "@/lib/auth/tokens";
import { db } from "@/lib/db";
import { passwordResetTokens, users } from "@/lib/db/schema";

const RESET_TTL_MS = 60 * 60 * 1000; // 1 hora

/**
 * Pide un reset (E2.5). Siempre responde `ok` aunque el email no exista
 * (no se filtra qué emails están registrados). Si existe, emite token + email.
 */
export async function requestPasswordReset(email: string): Promise<{ ok: true }> {
  const [user] = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (user) {
    const token = generateToken();
    const expiresAt = new Date(Date.now() + RESET_TTL_MS);
    await db
      .insert(passwordResetTokens)
      .values({ userId: user.id, token, expiresAt });
    await sendPasswordResetEmail(user.email, token);
  }

  return { ok: true };
}

type ResetError = "invalid_token" | "expired" | "used";

/**
 * Confirma el reset: valida el token (existe, no vencido, un solo uso), cambia
 * la contraseña y marca el token como usado, todo atómico.
 */
export async function resetPassword(
  token: string,
  password: string,
): Promise<{ ok: true } | { ok: false; error: ResetError }> {
  const [row] = await db
    .select()
    .from(passwordResetTokens)
    .where(eq(passwordResetTokens.token, token))
    .limit(1);
  if (!row) return { ok: false, error: "invalid_token" };
  if (row.usedAt) return { ok: false, error: "used" };
  if (row.expiresAt.getTime() < Date.now()) return { ok: false, error: "expired" };

  const passwordHash = await hashPassword(password);
  await txDb.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(users.id, row.userId));
    await tx
      .update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(eq(passwordResetTokens.id, row.id));
  });

  return { ok: true };
}
