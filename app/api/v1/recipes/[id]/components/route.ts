import { addComponentInput } from "@valubakery/shared/contracts/recipes";
import { requireActiveUser } from "@/lib/auth/guards";
import { jsonError, jsonOk, parseBody } from "@/lib/http";
import { addComponent } from "@/lib/recipes/lines";

const ERROR_STATUS: Record<string, number> = {
  not_found: 404,
  child_not_found: 422,
  would_create_cycle: 409,
};

/** POST /api/v1/recipes/:id/components — agrega una sub-receta (chequea ciclo). */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const body = await parseBody(req, addComponentInput);
  if (!body.ok) return body.response;

  const { id } = await params;
  const result = await addComponent(auth.user.businessId, id, body.data);
  if (!result.ok) return jsonError(result.error, ERROR_STATUS[result.error] ?? 400);
  return jsonOk(result.data, { status: 201 });
}
