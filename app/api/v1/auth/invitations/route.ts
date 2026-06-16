import { inviteMemberInput } from "@valubakery/shared/contracts/auth";
import { requireActiveUser, requireRole } from "@/lib/auth/guards";
import { inviteMember } from "@/lib/auth/invitations";
import { jsonError, jsonOk, parseBody } from "@/lib/http";

const ERROR_STATUS: Record<string, number> = {
  already_member: 409,
  already_invited: 409,
};

/** POST /api/v1/auth/invitations — el `owner` invita a un employee. */
export async function POST(req: Request) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;
  const owner = requireRole(auth.user, "owner");
  if (!owner.ok) return owner.response;

  const body = await parseBody(req, inviteMemberInput);
  if (!body.ok) return body.response;

  const result = await inviteMember(auth.user.businessId, body.data);
  if (!result.ok) return jsonError(result.error, ERROR_STATUS[result.error] ?? 400);

  // En dev devolvemos el token para poder probar el flujo sin proveedor de email.
  const isDev = process.env.NODE_ENV !== "production";
  return jsonOk(
    {
      email: result.data.email,
      expiresAt: result.data.expiresAt.toISOString(),
      ...(isDev ? { token: result.data.token } : {}),
    },
    { status: 201 },
  );
}
