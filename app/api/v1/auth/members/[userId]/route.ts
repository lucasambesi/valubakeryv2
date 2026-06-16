import { requireActiveUser, requireRole } from "@/lib/auth/guards";
import { revokeMember } from "@/lib/auth/invitations";
import { jsonError, jsonOk } from "@/lib/http";

const ERROR_STATUS: Record<string, number> = {
  cannot_revoke_self: 400,
  cannot_revoke_owner: 400,
  not_found: 404,
};

/** DELETE /api/v1/auth/members/:userId — el `owner` revoca el acceso de un miembro. */
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;
  const owner = requireRole(auth.user, "owner");
  if (!owner.ok) return owner.response;

  const { userId } = await params;
  const result = await revokeMember(auth.user.businessId, auth.user.userId, userId);
  if (!result.ok) return jsonError(result.error, ERROR_STATUS[result.error] ?? 400);

  return jsonOk({ revoked: true });
}
