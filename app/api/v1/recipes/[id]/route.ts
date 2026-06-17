import { updateRecipeInput } from "@valubakery/shared/contracts/recipes";
import { requireActiveUser } from "@/lib/auth/guards";
import { jsonError, jsonOk, parseBody } from "@/lib/http";
import {
  getRecipe,
  softDeleteRecipe,
  updateRecipe,
} from "@/lib/recipes/recipes";

const ERROR_STATUS: Record<string, number> = {
  not_found: 404,
  used_as_component: 409,
};

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/v1/recipes/:id — detalle + costo + desglose. */
export async function GET(req: Request, { params }: Ctx) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const detail = await getRecipe(auth.user.businessId, id);
  if (!detail) return jsonError("not_found", 404);
  return jsonOk(detail);
}

/** PATCH /api/v1/recipes/:id — editar campos de la receta. */
export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const body = await parseBody(req, updateRecipeInput);
  if (!body.ok) return body.response;

  const { id } = await params;
  const result = await updateRecipe(auth.user.businessId, id, body.data);
  if (!result.ok) return jsonError(result.error, ERROR_STATUS[result.error] ?? 400);
  return jsonOk(result.data);
}

/** DELETE /api/v1/recipes/:id — baja lógica (bloquea si es sub-receta de otra). */
export async function DELETE(req: Request, { params }: Ctx) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const result = await softDeleteRecipe(auth.user.businessId, id);
  if (!result.ok) return jsonError(result.error, ERROR_STATUS[result.error] ?? 400);
  return jsonOk({ deleted: true });
}
