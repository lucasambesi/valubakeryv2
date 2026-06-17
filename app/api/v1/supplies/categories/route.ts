import { createCategoryInput } from "@valubakery/shared/contracts/supplies";
import { requireActiveUser } from "@/lib/auth/guards";
import { jsonOk, parseBody } from "@/lib/http";
import { createCategory, listCategories } from "@/lib/supplies/categories";

/** GET /api/v1/supplies/categories — lista (siembra el set predefinido si está vacío). */
export async function GET(req: Request) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const categories = await listCategories(auth.user.businessId);
  return jsonOk({ categories });
}

/** POST /api/v1/supplies/categories — alta de categoría. */
export async function POST(req: Request) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const body = await parseBody(req, createCategoryInput);
  if (!body.ok) return body.response;

  const category = await createCategory(auth.user.businessId, body.data);
  return jsonOk(category, { status: 201 });
}
