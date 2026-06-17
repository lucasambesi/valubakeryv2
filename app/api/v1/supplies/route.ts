import { createSupplyInput } from "@valubakery/shared/contracts/supplies";
import { requireActiveUser } from "@/lib/auth/guards";
import { jsonError, jsonOk, parseBody } from "@/lib/http";
import { createSupply, listSupplies } from "@/lib/supplies/supplies";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** GET /api/v1/supplies — lista del negocio (filtros: q, categoryId, kind). */
export async function GET(req: Request) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const params = new URL(req.url).searchParams;
  const q = params.get("q") ?? undefined;
  const categoryIdRaw = params.get("categoryId");
  const categoryId =
    categoryIdRaw && UUID.test(categoryIdRaw) ? categoryIdRaw : undefined;
  const kindRaw = params.get("kind");
  const kind =
    kindRaw === "ingredient" || kindRaw === "packaging" ? kindRaw : undefined;

  const supplies = await listSupplies(auth.user.businessId, {
    q,
    categoryId,
    kind,
  });
  return jsonOk({ supplies });
}

/** POST /api/v1/supplies — alta de insumo. */
export async function POST(req: Request) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const body = await parseBody(req, createSupplyInput);
  if (!body.ok) return body.response;

  const result = await createSupply(auth.user.businessId, body.data);
  if (!result.ok) return jsonError(result.error, 422);
  return jsonOk(result.data, { status: 201 });
}
