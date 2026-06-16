import { resetPasswordInput } from "@valubakery/shared/contracts/auth";
import { resetPassword } from "@/lib/auth/password-reset";
import { jsonError, jsonOk, parseBody } from "@/lib/http";

const ERROR_STATUS: Record<string, number> = {
  invalid_token: 400,
  expired: 410,
  used: 410,
};

/** POST /api/v1/auth/password/reset — confirma el reset con el token. */
export async function POST(req: Request) {
  const body = await parseBody(req, resetPasswordInput);
  if (!body.ok) return body.response;

  const result = await resetPassword(body.data.token, body.data.password);
  if (!result.ok) return jsonError(result.error, ERROR_STATUS[result.error] ?? 400);

  return jsonOk({ reset: true });
}
