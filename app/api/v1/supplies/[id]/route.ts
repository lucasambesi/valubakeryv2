import { updateSupplyInput } from "@valubakery/shared/contracts/supplies";
import { requireActiveUser } from "@/lib/auth/guards";
import { jsonError, jsonOk, parseBody } from "@/lib/http";
import {
  getSupply,
  softDeleteSupply,
  updateSupply,
} from "@/lib/supplies/supplies";

const ERROR_STATUS: Record<string, number> = {
  not_found: 404,
  category_not_found: 422,
};

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/v1/supplies/:id — detalle + historial de precio. */
export async function GET(req: Request, { params }: Ctx) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const detail = await getSupply(auth.user.businessId, id);
  if (!detail) return jsonError("not_found", 404);
  return jsonOk(detail);
}

/** PATCH /api/v1/supplies/:id — edición (incl. actualización rápida de costo). */
export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const body = await parseBody(req, updateSupplyInput);
  if (!body.ok) return body.response;

  const { id } = await params;
  const result = await updateSupply(auth.user.businessId, id, body.data);
  if (!result.ok) {
    return jsonError(result.error, ERROR_STATUS[result.error] ?? 400);
  }
  return jsonOk(result.data);
}

/** DELETE /api/v1/supplies/:id — baja lógica. */
export async function DELETE(req: Request, { params }: Ctx) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const result = await softDeleteSupply(auth.user.businessId, id);
  if (!result.ok) return jsonError(result.error, 404);
  return jsonOk({ deleted: true });
}
