import bcrypt from "bcryptjs";

const SALT_ROUNDS = 10;

/** Hashea una contraseña en claro (bcryptjs). */
export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

/** Compara una contraseña en claro contra su hash. */
export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
