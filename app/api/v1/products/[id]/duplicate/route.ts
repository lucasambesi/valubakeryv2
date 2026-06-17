import { requireActiveUser } from "@/lib/auth/guards";
import { jsonError, jsonOk } from "@/lib/http";
import { duplicateProduct } from "@/lib/products/products";

/** POST /api/v1/products/:id/duplicate — clona el producto con presentaciones y composición. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const result = await duplicateProduct(auth.user.businessId, id);
  if (!result.ok) return jsonError(result.error, 404);
  return jsonOk(result.data, { status: 201 });
}
