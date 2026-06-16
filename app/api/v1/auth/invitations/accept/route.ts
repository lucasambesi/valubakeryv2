import { acceptInvitationInput } from "@valubakery/shared/contracts/auth";
import { acceptInvitation } from "@/lib/auth/invitations";
import { jsonError, jsonOk, parseBody } from "@/lib/http";

const ERROR_STATUS: Record<string, number> = {
  invalid_token: 400,
  expired: 410,
  used: 410,
  username_taken: 409,
  email_taken: 409,
};

/** POST /api/v1/auth/invitations/accept — el invitado crea su cuenta y entra. */
export async function POST(req: Request) {
  const body = await parseBody(req, acceptInvitationInput);
  if (!body.ok) return body.response;

  const result = await acceptInvitation(body.data);
  if (!result.ok) return jsonError(result.error, ERROR_STATUS[result.error] ?? 400);

  return jsonOk(result.data, { status: 201 });
}
