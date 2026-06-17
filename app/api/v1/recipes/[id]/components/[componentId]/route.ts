import { updateComponentInput } from "@valubakery/shared/contracts/recipes";
import { requireActiveUser } from "@/lib/auth/guards";
import { jsonError, jsonOk, parseBody } from "@/lib/http";
import { removeComponent, updateComponent } from "@/lib/recipes/lines";

type Ctx = { params: Promise<{ id: string; componentId: string }> };

/** PATCH /api/v1/recipes/:id/components/:componentId — editar cantidad/unidad. */
export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const body = await parseBody(req, updateComponentInput);
  if (!body.ok) return body.response;

  const { id, componentId } = await params;
  const result = await updateComponent(
    auth.user.businessId,
    id,
    componentId,
    body.data,
  );
  if (!result.ok) return jsonError(result.error, 404);
  return jsonOk(result.data);
}

/** DELETE /api/v1/recipes/:id/components/:componentId — quitar la sub-receta. */
export async function DELETE(req: Request, { params }: Ctx) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const { id, componentId } = await params;
  const result = await removeComponent(auth.user.businessId, id, componentId);
  if (!result.ok) return jsonError(result.error, 404);
  return jsonOk(result.data);
}
