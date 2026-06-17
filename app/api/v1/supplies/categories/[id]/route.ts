import { updateCategoryInput } from "@valubakery/shared/contracts/supplies";
import { requireActiveUser } from "@/lib/auth/guards";
import { jsonError, jsonOk, parseBody } from "@/lib/http";
import { deleteCategory, updateCategory } from "@/lib/supplies/categories";

type Ctx = { params: Promise<{ id: string }> };

/** PATCH /api/v1/supplies/categories/:id — renombrar / cambiar tipo. */
export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const body = await parseBody(req, updateCategoryInput);
  if (!body.ok) return body.response;

  const { id } = await params;
  const result = await updateCategory(auth.user.businessId, id, body.data);
  if (!result.ok) return jsonError(result.error, 404);
  return jsonOk(result.data);
}

/** DELETE /api/v1/supplies/categories/:id — borra y reasigna sus insumos a "sin categoría". */
export async function DELETE(req: Request, { params }: Ctx) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const result = await deleteCategory(auth.user.businessId, id);
  if (!result.ok) return jsonError(result.error, 404);
  return jsonOk({ deleted: true });
}
