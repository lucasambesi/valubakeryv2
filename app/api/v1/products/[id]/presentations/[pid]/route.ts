import { updatePresentationInput } from "@valubakery/shared/contracts/products";
import { requireActiveUser } from "@/lib/auth/guards";
import { jsonError, jsonOk, parseBody } from "@/lib/http";
import {
  removePresentation,
  updatePresentation,
} from "@/lib/products/presentations";

type Ctx = { params: Promise<{ id: string; pid: string }> };

/** PATCH …/presentations/:pid — editar (labor, overhead, precio final, cupo, nombre). */
export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const body = await parseBody(req, updatePresentationInput);
  if (!body.ok) return body.response;

  const { id, pid } = await params;
  const result = await updatePresentation(auth.user.businessId, id, pid, body.data);
  if (!result.ok) return jsonError(result.error, 404);
  return jsonOk(result.data);
}

/** DELETE …/presentations/:pid — quitar la presentación. */
export async function DELETE(req: Request, { params }: Ctx) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const { id, pid } = await params;
  const result = await removePresentation(auth.user.businessId, id, pid);
  if (!result.ok) return jsonError(result.error, 404);
  return jsonOk(result.data);
}
