import { type TokenClaims, verifyAccessToken } from "@/lib/auth/jwt";
import { jsonError } from "@/lib/http";

export type ActiveUser = TokenClaims;

/**
 * Lee el bearer token, lo verifica y devuelve la identidad ya scopeada al
 * negocio (`businessId`/`role`). Todo endpoint protegido arranca con esto.
 */
export async function requireActiveUser(
  req: Request,
): Promise<{ ok: true; user: ActiveUser } | { ok: false; response: Response }> {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return { ok: false, response: jsonError("unauthorized", 401) };

  const claims = await verifyAccessToken(token);
  if (!claims) return { ok: false, response: jsonError("unauthorized", 401) };

  return { ok: true, user: claims };
}

/** Exige un rol específico (ej. `owner`). El `employee` queda acotado por aquí. */
export function requireRole(
  user: ActiveUser,
  role: ActiveUser["role"],
): { ok: true } | { ok: false; response: Response } {
  if (user.role !== role) {
    return { ok: false, response: jsonError("forbidden", 403) };
  }
  return { ok: true };
}
