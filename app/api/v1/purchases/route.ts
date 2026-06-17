import { registerPurchaseInput } from "@valubakery/shared/contracts/supplies";
import { requireActiveUser } from "@/lib/auth/guards";
import { jsonError, jsonOk, parseBody } from "@/lib/http";
import { listPurchases, registerPurchase } from "@/lib/supplies/purchases";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function parseDate(raw: string | null): Date | undefined {
  if (!raw) return undefined;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

/** GET /api/v1/purchases — historial (filtros: from, to, supplyId). */
export async function GET(req: Request) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const params = new URL(req.url).searchParams;
  const supplyIdRaw = params.get("supplyId");
  const purchases = await listPurchases(auth.user.businessId, {
    from: parseDate(params.get("from")),
    to: parseDate(params.get("to")),
    supplyId:
      supplyIdRaw && UUID.test(supplyIdRaw) ? supplyIdRaw : undefined,
  });
  return jsonOk({ purchases });
}

/** POST /api/v1/purchases — registrar una compra (deriva costo/stock/gasto + alertas). */
export async function POST(req: Request) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const body = await parseBody(req, registerPurchaseInput);
  if (!body.ok) return body.response;

  const result = await registerPurchase(auth.user.businessId, body.data);
  if (!result.ok) return jsonError(result.error, 422);
  return jsonOk(result.data, { status: 201 });
}
