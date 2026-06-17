import { requireActiveUser } from "@/lib/auth/guards";
import { jsonError, jsonOk } from "@/lib/http";
import { duplicateRecipe } from "@/lib/recipes/recipes";

/** POST /api/v1/recipes/:id/duplicate — clona la receta con sus líneas. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const result = await duplicateRecipe(auth.user.businessId, id);
  if (!result.ok) return jsonError(result.error, 404);
  return jsonOk(result.data, { status: 201 });
}
