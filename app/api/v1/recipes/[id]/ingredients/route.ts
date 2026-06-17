import { addIngredientInput } from "@valubakery/shared/contracts/recipes";
import { requireActiveUser } from "@/lib/auth/guards";
import { jsonError, jsonOk, parseBody } from "@/lib/http";
import { addIngredient } from "@/lib/recipes/lines";

const ERROR_STATUS: Record<string, number> = {
  not_found: 404,
  supply_not_found: 422,
};

/** POST /api/v1/recipes/:id/ingredients — agrega un insumo a la receta. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const body = await parseBody(req, addIngredientInput);
  if (!body.ok) return body.response;

  const { id } = await params;
  const result = await addIngredient(auth.user.businessId, id, body.data);
  if (!result.ok) return jsonError(result.error, ERROR_STATUS[result.error] ?? 400);
  return jsonOk(result.data, { status: 201 });
}
