import { requireActiveUser, requireRole } from "@/lib/auth/guards";
import { listMembers } from "@/lib/auth/invitations";
import { jsonOk } from "@/lib/http";

/** GET /api/v1/auth/members — el `owner` lista los miembros de su negocio. */
export async function GET(req: Request) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;
  const owner = requireRole(auth.user, "owner");
  if (!owner.ok) return owner.response;

  const members = await listMembers(auth.user.businessId);
  return jsonOk({ members });
}
