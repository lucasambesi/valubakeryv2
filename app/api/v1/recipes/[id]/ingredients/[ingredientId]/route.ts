import { updateIngredientInput } from "@valubakery/shared/contracts/recipes";
import { requireActiveUser } from "@/lib/auth/guards";
import { jsonError, jsonOk, parseBody } from "@/lib/http";
import { removeIngredient, updateIngredient } from "@/lib/recipes/lines";

type Ctx = { params: Promise<{ id: string; ingredientId: string }> };

/** PATCH /api/v1/recipes/:id/ingredients/:ingredientId — editar cantidad/unidad/merma. */
export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const body = await parseBody(req, updateIngredientInput);
  if (!body.ok) return body.response;

  const { id, ingredientId } = await params;
  const result = await updateIngredient(
    auth.user.businessId,
    id,
    ingredientId,
    body.data,
  );
  if (!result.ok) return jsonError(result.error, 404);
  return jsonOk(result.data);
}

/** DELETE /api/v1/recipes/:id/ingredients/:ingredientId — quitar el insumo. */
export async function DELETE(req: Request, { params }: Ctx) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const { id, ingredientId } = await params;
  const result = await removeIngredient(auth.user.businessId, id, ingredientId);
  if (!result.ok) return jsonError(result.error, 404);
  return jsonOk(result.data);
}
