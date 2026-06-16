import { requireActiveUser } from "@/lib/auth/guards";
import { jsonOk } from "@/lib/http";

/** Endpoint de ejemplo del patrón: route → guard → respuesta scopeada. */
export async function GET(req: Request) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  return jsonOk({
    userId: auth.user.userId,
    username: auth.user.username,
    businessId: auth.user.businessId,
    role: auth.user.role,
  });
}
