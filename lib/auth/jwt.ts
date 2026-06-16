import { SignJWT, jwtVerify } from "jose";

const secret = new TextEncoder().encode(
  process.env.AUTH_SECRET ?? "dev-insecure-secret",
);

export interface TokenClaims {
  userId: string;
  businessId: string;
  role: "owner" | "employee";
  username: string;
}

/** Firma un access token (bearer) para la app nativa. */
export async function signAccessToken(
  claims: TokenClaims,
  expiresIn: string | number = "12h",
): Promise<string> {
  return new SignJWT({ ...claims })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(secret);
}

/** Verifica un access token. Devuelve los claims o null. */
export async function verifyAccessToken(
  token: string,
): Promise<TokenClaims | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    return {
      userId: payload.userId as string,
      businessId: payload.businessId as string,
      role: payload.role as "owner" | "employee",
      username: payload.username as string,
    };
  } catch {
    return null;
  }
}
