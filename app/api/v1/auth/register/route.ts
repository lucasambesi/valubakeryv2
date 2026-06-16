import { registerInput } from "@valubakery/shared/contracts/auth";
import { registerOwner } from "@/lib/auth/accounts";
import { jsonError, jsonOk, parseBody } from "@/lib/http";

const ERROR_STATUS: Record<string, number> = {
  username_taken: 409,
  email_taken: 409,
};

/** POST /api/v1/auth/register — registro abierto (crea negocio + owner). */
export async function POST(req: Request) {
  const body = await parseBody(req, registerInput);
  if (!body.ok) return body.response;

  const result = await registerOwner(body.data);
  if (!result.ok) return jsonError(result.error, ERROR_STATUS[result.error] ?? 400);

  return jsonOk(result.data, { status: 201 });
}
