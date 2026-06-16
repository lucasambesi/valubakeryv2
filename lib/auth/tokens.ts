import { randomBytes } from "node:crypto";

/**
 * Token opaco aleatorio (url-safe) para reset de contraseña e invitaciones.
 * 32 bytes → ~43 chars base64url, suficiente entropía para un secreto de un solo uso.
 */
export function generateToken(byteLength = 32): string {
  return randomBytes(byteLength).toString("base64url");
}
