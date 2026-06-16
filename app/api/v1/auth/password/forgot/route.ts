import { requestPasswordResetInput } from "@valubakery/shared/contracts/auth";
import { requestPasswordReset } from "@/lib/auth/password-reset";
import { jsonOk, parseBody } from "@/lib/http";

/**
 * POST /api/v1/auth/password/forgot — pide el reset. Responde siempre igual
 * (no revela si el email está registrado). En dev el link va a consola.
 */
export async function POST(req: Request) {
  const body = await parseBody(req, requestPasswordResetInput);
  if (!body.ok) return body.response;

  await requestPasswordReset(body.data.email);
  return jsonOk({ requested: true });
}
