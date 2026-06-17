import { scaleRecipeInput } from "@valubakery/shared/contracts/recipes";
import { requireActiveUser } from "@/lib/auth/guards";
import { jsonError, jsonOk, parseBody } from "@/lib/http";
import { scaleRecipe } from "@/lib/recipes/recipes";

/** POST /api/v1/recipes/:id/scale — escala rendimiento + cantidades por un factor. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const body = await parseBody(req, scaleRecipeInput);
  if (!body.ok) return body.response;

  const { id } = await params;
  const result = await scaleRecipe(auth.user.businessId, id, body.data.factor);
  if (!result.ok) return jsonError(result.error, 404);
  return jsonOk(result.data);
}
