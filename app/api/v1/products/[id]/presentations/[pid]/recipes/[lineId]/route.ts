import { updateCompositionLineInput } from "@valubakery/shared/contracts/products";
import { requireActiveUser } from "@/lib/auth/guards";
import { jsonError, jsonOk, parseBody } from "@/lib/http";
import {
  removePresentationRecipe,
  updatePresentationRecipe,
} from "@/lib/products/composition";

type Ctx = { params: Promise<{ id: string; pid: string; lineId: string }> };

/** PATCH …/recipes/:lineId — editar cantidad/unidad de la receta en la composición. */
export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const body = await parseBody(req, updateCompositionLineInput);
  if (!body.ok) return body.response;

  const { id, pid, lineId } = await params;
  const result = await updatePresentationRecipe(
    auth.user.businessId,
    id,
    pid,
    lineId,
    body.data,
  );
  if (!result.ok) return jsonError(result.error, 404);
  return jsonOk(result.data);
}

/** DELETE …/recipes/:lineId — quitar la receta de la composición. */
export async function DELETE(req: Request, { params }: Ctx) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const { id, pid, lineId } = await params;
  const result = await removePresentationRecipe(
    auth.user.businessId,
    id,
    pid,
    lineId,
  );
  if (!result.ok) return jsonError(result.error, 404);
  return jsonOk(result.data);
}
