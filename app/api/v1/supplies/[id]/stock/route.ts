import { adjustStockInput } from "@valubakery/shared/contracts/supplies";
import { requireActiveUser } from "@/lib/auth/guards";
import { jsonError, jsonOk, parseBody } from "@/lib/http";
import { adjustStock } from "@/lib/supplies/supplies";

const ERROR_STATUS: Record<string, number> = {
  not_found: 404,
  not_tracked: 409,
  insufficient_stock: 409,
};

/** POST /api/v1/supplies/:id/stock — ajuste manual de stock (solo packaging). */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const body = await parseBody(req, adjustStockInput);
  if (!body.ok) return body.response;

  const { id } = await params;
  const result = await adjustStock(auth.user.businessId, id, body.data);
  if (!result.ok) {
    return jsonError(result.error, ERROR_STATUS[result.error] ?? 400);
  }
  return jsonOk(result.data);
}
