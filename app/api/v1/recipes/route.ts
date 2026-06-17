import { createRecipeInput } from "@valubakery/shared/contracts/recipes";
import { requireActiveUser } from "@/lib/auth/guards";
import { jsonOk, parseBody } from "@/lib/http";
import { createRecipe, listRecipes } from "@/lib/recipes/recipes";

/** GET /api/v1/recipes — lista del negocio con costo en vivo (filtros: q, category, kind). */
export async function GET(req: Request) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const params = new URL(req.url).searchParams;
  const q = params.get("q") ?? undefined;
  const category = params.get("category") ?? undefined;
  const kindRaw = params.get("kind");
  const kind = kindRaw === "base" || kindRaw === "final" ? kindRaw : undefined;

  const recipes = await listRecipes(auth.user.businessId, { q, category, kind });
  return jsonOk({ recipes });
}

/** POST /api/v1/recipes — alta de receta. */
export async function POST(req: Request) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const body = await parseBody(req, createRecipeInput);
  if (!body.ok) return body.response;

  const detail = await createRecipe(auth.user.businessId, body.data);
  return jsonOk(detail, { status: 201 });
}
