import { requireActiveUser } from "@/lib/auth/guards";
import { jsonError, jsonOk } from "@/lib/http";
import { getPurchase } from "@/lib/supplies/purchases";

/** GET /api/v1/purchases/:id — detalle de una compra. */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const purchase = await getPurchase(auth.user.businessId, id);
  if (!purchase) return jsonError("not_found", 404);
  return jsonOk(purchase);
}
