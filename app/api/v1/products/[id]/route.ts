import { updateProductInput } from "@valubakery/shared/contracts/products";
import { requireActiveUser } from "@/lib/auth/guards";
import { jsonError, jsonOk, parseBody } from "@/lib/http";
import {
  getProduct,
  softDeleteProduct,
  updateProduct,
} from "@/lib/products/products";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/v1/products/:id — detalle con presentaciones, costo y precio. */
export async function GET(req: Request, { params }: Ctx) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const detail = await getProduct(auth.user.businessId, id);
  if (!detail) return jsonError("not_found", 404);
  return jsonOk(detail);
}

/** PATCH /api/v1/products/:id — editar (incl. modo/valor de precio, publicado). */
export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const body = await parseBody(req, updateProductInput);
  if (!body.ok) return body.response;

  const { id } = await params;
  const result = await updateProduct(auth.user.businessId, id, body.data);
  if (!result.ok) return jsonError(result.error, 404);
  return jsonOk(result.data);
}

/** DELETE /api/v1/products/:id — baja lógica. */
export async function DELETE(req: Request, { params }: Ctx) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const result = await softDeleteProduct(auth.user.businessId, id);
  if (!result.ok) return jsonError(result.error, 404);
  return jsonOk({ deleted: true });
}
