import { loginInput } from "@valubakery/shared/contracts/auth";
import { login } from "@/lib/auth/accounts";
import { jsonError, jsonOk, parseBody } from "@/lib/http";

/** POST /api/v1/auth/login — username o email + contraseña → access token. */
export async function POST(req: Request) {
  const body = await parseBody(req, loginInput);
  if (!body.ok) return body.response;

  const result = await login(body.data);
  if (!result.ok) return jsonError(result.error, 401);

  return jsonOk(result.data);
}
